// Cloud Functions for www.crossmaze.in
//
//   submit             POST /api/submit (Hosting rewrite). Saves a website form submission
//                      in Firestore (and an attached resume in Cloud Storage) and answers the
//                      visitor straight away. Also records taps on the website's call and WhatsApp
//                      buttons (body.event "contact") for the admin panel's Calls page.
//   forwardSubmission  When a submission is saved, sends it to LITMUS. If LITMUS can't take it, the
//                      full admins get an email with its details (Zoho CPaaS, private/zeptomail).
//   resendSubmissions  Admin panel: send selected (or all unsent) submissions to LITMUS again.
//   testLitmus         Admin panel: send a test payload with the saved LITMUS settings.
//   testEmailAlert     Admin panel: send a test alert email to the admin who asks.
//   publishSite        Admin panel "Publish" (admins and branch admins): starts the GitHub Actions
//                      deploy, which pulls the latest content from Firestore and rebuilds the site.
//   retryLitmus        Every 30 minutes, retries submissions that failed to reach LITMUS (and any
//                      that were never tried).
//   announceDraft      When a blog draft written in the repository reaches Firestore (reviewRequested),
//                      emails the full admins a link to review and publish it (lib/review.js).
//   requestDraft       Admin panel → Blog → "Ask for a draft" (full admins): records what the post should be
//                      about and starts the Claude task that writes it as a hidden draft (lib/blogRequest.js).
//   blogReview         GET/POST /api/blog-review (Hosting rewrite): the page that link opens, and its
//                      "Publish this post" button, which unhides the post and starts the deploy.
//   ask                GET/POST /api/ask (Hosting rewrite): the "Ask us" chat. Answers a visitor's question with
//                      Claude from the website's own content (lib/chat.js, lib/claude.js) and keeps the chat for
//                      the admin panel for 30 days.
//   tryChat            Admin panel → Ask us chat (and the Test on Connections → Claude AI): the same answer for an
//                      admin's question, also from all three AIs side by side, while the chat is still off.
import { createHash, randomUUID } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { onDocumentCreated } from 'firebase-functions/firestore';
import { onCall, onRequest, HttpsError } from 'firebase-functions/https';
import { onSchedule } from 'firebase-functions/scheduler';
import { setGlobalOptions } from 'firebase-functions/options';
import { defineSecret, defineString } from 'firebase-functions/params';
import { logger } from 'firebase-functions';
import { assertAdmin } from './lib/admin.js';
import { litmusFailureEmail, testEmail } from './lib/alerts.js';
import { REVIEW_DAYS, confirmPage, donePage, hashToken, linkState, messagePage, newToken, reviewEmail, validLink, versionOf } from './lib/review.js';
import { cleanConcept, fireText, mayRequest, startProblem, startWriting } from './lib/blogRequest.js';
import { deviceOf, validateCall } from './lib/calls.js';
import {
  ANSWER_SCHEMA,
  CHAT_DAYS,
  CHAT_ID,
  CHAT_QUESTIONS,
  ChatProblem,
  QUESTION_MAX,
  chatSettings,
  cleanPage,
  cleanQuestion,
  corrections,
  dayOf,
  messagesFor,
  quotable,
  readAnswer,
  systemPrompt,
  visitorOf,
  websiteFacts,
} from './lib/chat.js';
import { MODELS, askClaude } from './lib/claude.js';
import { isSpam, validateSubmission } from './lib/forms.js';
import { buildPayload, sendToLitmus } from './lib/litmus.js';
import { sendEmail } from './lib/zeptomail.js';

initializeApp();
const db = getFirestore();
db.settings({ ignoreUndefinedProperties: true });

// Keep in sync with the "region" of the /api/submit rewrite in firebase.json and src/admin/firebase.ts.
setGlobalOptions({ region: 'asia-south1', maxInstances: 10 });

const githubToken = defineSecret('GITHUB_DISPATCH_TOKEN');
const githubRepo = defineString('GITHUB_REPO', { default: 'learn-crossmaze/crossmaze-website' });
const githubWorkflow = defineString('GITHUB_WORKFLOW', { default: 'firebase-hosting.yml' });
const githubRef = defineString('GITHUB_REF', { default: 'main' });
// The Claude scheduled task that writes blog drafts: its API trigger's address and token (README, "Ask for a draft").
const blogWriterToken = defineSecret('BLOG_WRITER_TOKEN');
const blogWriterUrl = defineString('BLOG_WRITER_URL', {
  default: 'https://api.anthropic.com/v1/claude_code/routines/trig_01VVGpXZbDD4tsWPrH9nYUyz/fire',
});

const RATE_LIMIT = { max: 8, windowMs: 60 * 60 * 1000 };
const CALL_RATE_LIMIT = { max: 30, windowMs: 60 * 60 * 1000 };
const REVIEW_RATE_LIMIT = { max: 20, windowMs: 60 * 60 * 1000 };
const REVIEW_RETRY_MS = 60 * 60 * 1000;
const CHAT_RATE_LIMIT = { max: 30, windowMs: 60 * 60 * 1000 };
// The chat's settings are read again after this long, so switching it off works at once.
const CHAT_CONFIG_MS = 30 * 1000;
// How long a visitor waits for an answer: Firebase Hosting hangs up after 60 seconds.
const CHAT_WAIT_MS = 45 * 1000;
const MAX_LITMUS_ATTEMPTS = 6;
// Nobody waits for the background sends (forwardSubmission, retryLitmus), so a slow LITMUS gets longer.
const BACKGROUND_LITMUS_TIMEOUT_MS = 20 * 1000;
// A submission still "pending" after this long was never tried (its forwardSubmission didn't run).
const PENDING_GRACE_MS = 10 * 60 * 1000;

const litmusConfig = async () => (await db.doc('private/litmus').get()).data();
const emailConfig = async () => (await db.doc('private/zeptomail').get()).data();

/**
 * Sends one stored submission to LITMUS and records the outcome on the document.
 * @param {FirebaseFirestore.DocumentSnapshot} snap
 * @param {Awaited<ReturnType<typeof litmusConfig>>} config
 * @param {number} [timeoutMs] how long to wait for LITMUS
 */
async function forward(snap, config, timeoutMs) {
  const doc = snap.data();
  if (!doc) return 'missing';
  const payload = buildPayload(snap.id, {
    type: doc.type,
    data: doc.data,
    page: doc.page,
    visit: doc.visit,
    createdAt: doc.createdAt?.toDate?.(),
  });
  const result = await sendToLitmus(config, payload, fetch, timeoutMs);
  await snap.ref.update({
    'litmus.status': result.status,
    'litmus.lastAttemptAt': FieldValue.serverTimestamp(),
    'litmus.attempts': result.status === 'not_configured' ? FieldValue.increment(0) : FieldValue.increment(1),
    'litmus.httpStatus': result.httpStatus ?? FieldValue.delete(),
    'litmus.lastError': result.error ?? FieldValue.delete(),
    ...(result.status === 'sent' ? { 'litmus.sentAt': FieldValue.serverTimestamp() } : {}),
  });
  if (result.status === 'failed') {
    logger.warn('LITMUS delivery failed', { id: snap.id, error: result.error });
    // A problem with the email never stops the forwarding (or the retry of the next submission).
    await alertAdmins(snap, result.error).catch((err) => logger.error('Alert email crashed', err, { id: snap.id }));
  }
  return result.status;
}

/**
 * Emails the full admins that a submission couldn't be sent to LITMUS, with its details, once per
 * submission (again on a later failure only if that email didn't go out).
 * @param {FirebaseFirestore.DocumentSnapshot} snap
 * @param {string | undefined} error
 */
async function alertAdmins(snap, error) {
  // Claimed first, so retries running at the same time don't send it twice (a claim left "sending"
  // by a crash is taken over after PENDING_GRACE_MS).
  const claimed = await db.runTransaction(async (tx) => {
    const current = await tx.get(snap.ref);
    const status = current.get('alert.status');
    const stuck = status === 'sending' && Date.now() - (current.get('alert.at')?.toMillis?.() ?? 0) > PENDING_GRACE_MS;
    if (status && status !== 'failed' && !stuck) return false;
    tx.update(snap.ref, { 'alert.status': 'sending', 'alert.at': FieldValue.serverTimestamp() });
    return true;
  });
  if (!claimed) return;
  const [config, admins] = await Promise.all([emailConfig(), db.collection('admins').get()]);
  const doc = snap.data() ?? {};
  const message = litmusFailureEmail({ id: snap.id, type: doc.type, data: doc.data, page: doc.page, visit: doc.visit, error });
  const result = await sendEmail(config, { to: admins.docs.map((admin) => admin.id), ...message });
  await snap.ref.update({
    'alert.status': result.status,
    'alert.at': FieldValue.serverTimestamp(),
    'alert.error': result.error ?? FieldValue.delete(),
  });
  if (result.status === 'failed') logger.error('Alert email failed', { id: snap.id, error: result.error });
}

/**
 * Allows at most `limit.max` requests per IP address per window.
 * @param {string} ip the visitor's IP address, prefixed with a scope for limits other than forms
 */
async function withinRateLimit(ip, limit = RATE_LIMIT) {
  const key = createHash('sha256').update(`crossmaze:${ip}`).digest('hex').slice(0, 32);
  const ref = db.doc(`ratelimits/${key}`);
  return db.runTransaction(async (tx) => {
    const now = Date.now();
    const current = (await tx.get(ref)).data();
    const fresh = !current || now - current.windowStart > limit.windowMs;
    const count = fresh ? 1 : current.count + 1;
    tx.set(ref, {
      windowStart: fresh ? now : current.windowStart,
      count,
      expireAt: new Date(now + 2 * limit.windowMs),
    });
    return count <= limit.max;
  });
}

export const submit = onRequest({ cors: true, memory: '256MiB', timeoutSeconds: 30 }, async (req, res) => {
  if (req.method !== 'POST') {
    res.set('Allow', 'POST').status(405).json({ ok: false, error: 'Use POST' });
    return;
  }
  const body = typeof req.body === 'string' ? safeJson(req.body) : req.body;
  if (body?.event === 'contact') {
    await logCall(req, res, body);
    return;
  }
  if (isSpam(body)) {
    res.json({ ok: true });
    return;
  }
  const result = validateSubmission(body);
  if (!result.ok) {
    res.status(400).json({ ok: false, errors: result.errors });
    return;
  }
  if (!(await withinRateLimit(req.ip ?? 'unknown'))) {
    res.status(429).json({ ok: false, error: 'Too many submissions. Please call us instead.' });
    return;
  }

  const ref = db.collection('submissions').doc();
  let files;
  try {
    files = await storeFiles(ref.id, result.files, result.data);
  } catch (err) {
    // The website then offers to send the application by email instead.
    logger.error('Saving an uploaded file failed', err, { id: ref.id });
    res.status(500).json({ ok: false, error: 'Could not save the file' });
    return;
  }
  await ref.set({
    type: result.type,
    data: result.data,
    page: result.page,
    // Where the visitor came from (lib/visit.js), when the browser knew.
    visit: result.visit,
    files,
    userAgent: String(req.get('user-agent') ?? '').slice(0, 300),
    createdAt: FieldValue.serverTimestamp(),
    handled: false,
    litmus: { status: 'pending', attempts: 0 },
  });

  // Saved, so the visitor is thanked now; forwardSubmission sends it on to LITMUS.
  // `files` tells the website which uploads were saved (older versions of this function ignored them).
  res.json({ ok: true, id: ref.id, files: files.map((f) => f.field) });
});

export const forwardSubmission = onDocumentCreated({ document: 'submissions/{id}', timeoutSeconds: 60 }, async (event) => {
  if (!event.data) return;
  try {
    await forward(event.data, await litmusConfig(), BACKGROUND_LITMUS_TIMEOUT_MS);
  } catch (err) {
    // The submission stays "pending"; retryLitmus tries it again.
    logger.error('Forwarding to LITMUS crashed', err, { id: event.params.id });
  }
});

/**
 * Records a tap on a call or WhatsApp button (sent by src/scripts/call-log.ts with sendBeacon,
 * which ignores the answer).
 * @param {import('firebase-functions/https').Request} req
 * @param {import('express').Response} res
 * @param {unknown} body
 */
async function logCall(req, res, body) {
  const result = validateCall(body);
  if (!result.ok) {
    res.status(400).json({ ok: false });
    return;
  }
  if (!(await withinRateLimit(`calls:${req.ip ?? 'unknown'}`, CALL_RATE_LIMIT))) {
    res.status(429).json({ ok: false });
    return;
  }
  const { call } = result;
  await db.collection('calls').add({
    ...call,
    device: call.device || deviceOf(req.get('user-agent')),
    createdAt: FieldValue.serverTimestamp(),
  });
  res.status(204).end();
}

/**
 * Saves uploaded files under <folder>/<submission id>/ (readable only by admins and by whoever has
 * the link), and adds "<field>_link" and "<field>_file" to the submission data for LITMUS.
 * @param {string} id submission id
 * @param {Record<string, { name: string, contentType: string, buffer: Buffer, folder: string }>} uploads
 * @param {Record<string, string>} data
 */
async function storeFiles(id, uploads, data) {
  const files = [];
  for (const [field, upload] of Object.entries(uploads)) {
    const path = `${upload.folder}/${id}/${upload.name}`;
    const bucket = getStorage().bucket();
    const token = randomUUID();
    await bucket.file(path).save(upload.buffer, {
      resumable: false,
      contentType: upload.contentType,
      metadata: {
        contentDisposition: `inline; filename="${upload.name}"`,
        cacheControl: 'private, max-age=0',
        metadata: { firebaseStorageDownloadTokens: token, submissionId: id },
      },
    });
    // A Firebase download link: works with its secret token, without signing in.
    data[`${field}_link`] = `${storageOrigin()}/v0/b/${bucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
    data[`${field}_file`] = upload.name;
    files.push({ field, path, name: upload.name, contentType: upload.contentType, size: upload.buffer.length });
  }
  return files;
}

export const resendSubmissions = onCall({ timeoutSeconds: 300 }, async (request) => {
  await assertAdmin(db, request);
  const ids = Array.isArray(request.data?.ids) ? request.data.ids.filter((id) => typeof id === 'string').slice(0, 100) : [];
  let snaps;
  if (ids.length) {
    snaps = await Promise.all(ids.map((id) => db.doc(`submissions/${id}`).get()));
  } else {
    const query = await db
      .collection('submissions')
      .where('litmus.status', 'in', ['pending', 'failed', 'not_configured'])
      .limit(100)
      .get();
    snaps = query.docs;
  }
  const config = await litmusConfig();
  const counts = { sent: 0, failed: 0, not_configured: 0, missing: 0 };
  for (const snap of snaps) counts[await forward(snap, config)] += 1;
  return counts;
});

export const testLitmus = onCall(async (request) => {
  const email = await assertAdmin(db, request);
  const config = await litmusConfig();
  if (!config?.url) throw new HttpsError('failed-precondition', 'Save a LITMUS URL first.');
  const payload = buildPayload(`test-${Date.now()}`, {
    type: 'test',
    data: { message: `Test from the Crossmaze admin panel by ${email}` },
    page: '/admin',
  });
  return sendToLitmus({ ...config, enabled: true }, payload);
});

export const testEmailAlert = onCall(async (request) => {
  const email = await assertAdmin(db, request);
  const config = await emailConfig();
  if (!config?.token || !config.fromAddress) throw new HttpsError('failed-precondition', 'Save an API key and a From address first.');
  return sendEmail({ ...config, enabled: true }, { to: [email], ...testEmail(email) });
});

/**
 * Starts the GitHub Actions deploy (which pulls the latest content from Firestore and rebuilds the site) and
 * records it in meta/publish. Throws an HttpsError GitHub refuses.
 * @param {string} requestedBy who asked (an admin's email, or how it was asked)
 */
async function startDeploy(requestedBy) {
  const repo = githubRepo.value();
  const res = await fetch(
    `https://api.github.com/repos/${repo}/actions/workflows/${githubWorkflow.value()}/dispatches`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${githubToken.value()}`,
        'User-Agent': 'Crossmaze-Admin',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      body: JSON.stringify({ ref: githubRef.value() }),
    },
  );
  if (res.status !== 204) {
    const detail = (await res.text().catch(() => '')).slice(0, 300);
    logger.error('GitHub dispatch failed', { status: res.status, detail });
    throw new HttpsError(
      'failed-precondition',
      res.status === 401 || res.status === 403 || res.status === 404
        ? 'GitHub refused the publish request. Check the GITHUB_DISPATCH_TOKEN secret (see README).'
        : `GitHub answered HTTP ${res.status}.`,
    );
  }
  const actionsUrl = `https://github.com/${repo}/actions/workflows/${githubWorkflow.value()}`;
  await db.doc('meta/publish').set(
    { status: 'building', requestedAt: FieldValue.serverTimestamp(), requestedBy, actionsUrl },
    { merge: true },
  );
  return actionsUrl;
}

export const publishSite = onCall({ secrets: [githubToken] }, async (request) => {
  // Branch admins publish too, so their blog posts and centre head changes reach the website.
  const email = await assertAdmin(db, request, { branchAdmins: true });
  return { ok: true, actionsUrl: await startDeploy(email) };
});

export const requestDraft = onCall({ secrets: [blogWriterToken], timeoutSeconds: 60 }, async (request) => {
  const email = await assertAdmin(db, request);
  const cleaned = cleanConcept(request.data?.concept);
  if (!cleaned.ok) throw new HttpsError('invalid-argument', cleaned.error);
  const requests = db.collection('blogRequests');
  const ref = requests.doc();
  // The limits are checked and the request recorded together, so two admins asking at once can't both start.
  const allowed = await db.runTransaction(async (tx) => {
    const recent = await tx.get(requests.where('createdAt', '>=', new Date(Date.now() - 24 * 60 * 60 * 1000)));
    const check = mayRequest(recent.docs.map((d) => ({ status: d.get('status'), at: d.get('createdAt')?.toMillis?.() ?? 0 })));
    if (check.ok) tx.create(ref, { concept: cleaned.concept, requestedBy: email, createdAt: FieldValue.serverTimestamp(), status: 'writing' });
    return check;
  });
  if (!allowed.ok) throw new HttpsError('resource-exhausted', allowed.error);
  const started = await startWriting({ url: blogWriterUrl.value(), token: blogWriterToken.value() }, fireText(ref.id, cleaned.concept));
  if (!started.ok) {
    logger.error('Blog draft request could not be started', { id: ref.id, error: started.error, started: started.started });
    // A request that may have started stays "writing", so the limits hold and nobody asks for the same post twice.
    await ref.update(started.started === 'maybe' ? { error: started.error } : { status: 'failed', error: started.error });
    throw new HttpsError(started.started === 'maybe' ? 'unavailable' : 'failed-precondition', startProblem(started.error, started.started));
  }
  await ref.update({ sessionUrl: started.sessionUrl });
  return { ok: true, id: ref.id };
});

export const announceDraft = onDocumentCreated(
  { document: 'posts/{slug}', timeoutSeconds: 60, retry: true },
  async (event) => {
    const post = event.data?.data();
    // Only drafts the deploy added from the repository: posts written in the admin panel start hidden too, and a
    // branch admin's own post (createdBy) never sends one.
    if (!post || post.hidden !== true || post.reviewRequested !== true || post.createdBy) return;
    const slug = event.params.slug;
    // A failed send is retried (retry: true) for up to an hour, then left in the logs and on reviews/{slug}.
    if (Date.now() - Date.parse(event.time) > REVIEW_RETRY_MS) {
      logger.error('Blog review email given up', { slug });
      return;
    }
    const version = versionOf(event.data.updateTime);
    const ref = db.doc(`reviews/${slug}`);
    const token = newToken();
    // One email per post even if the trigger runs twice; a record left by an earlier post with this address is
    // replaced (its link no longer matches anything).
    const claimed = await db.runTransaction(async (tx) => {
      const current = (await tx.get(ref)).data();
      if (current?.postVersion === version) {
        const stuck = current.status === 'emailing' && Date.now() - (current.claimedAt?.toMillis?.() ?? 0) > PENDING_GRACE_MS;
        if (current.status !== 'email_failed' && !stuck) return false;
      }
      tx.set(ref, {
        tokenHash: hashToken(token),
        postVersion: version,
        status: 'emailing',
        claimedAt: FieldValue.serverTimestamp(),
        expiresAt: new Date(Date.now() + REVIEW_DAYS * 24 * 60 * 60 * 1000),
      });
      return true;
    });
    if (!claimed) return;
    const [config, admins] = await Promise.all([emailConfig(), db.collection('admins').get()]);
    const result = await sendEmail(config, { to: admins.docs.map((admin) => admin.id), ...reviewEmail({ ...post, slug }, token) });
    await ref.update({ status: result.status === 'sent' ? 'emailed' : `email_${result.status}`, emailError: result.error ?? FieldValue.delete() });
    // Not set up (or no admins): nothing to retry. A failed send is retried with a new link.
    if (result.status === 'not_configured') logger.warn('Blog review email not sent: Email alerts are not set up', { slug });
    if (result.status === 'failed') throw new Error(`Blog review email for ${slug} failed: ${result.error}`);
  },
);

/** Sends an HTML page that is never cached, indexed or used as a referrer (its address holds the secret). */
function sendPage(res, status, html) {
  res
    .set({
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    })
    .status(status)
    .type('html')
    .send(html);
}

export const blogReview = onRequest({ secrets: [githubToken], memory: '256MiB', timeoutSeconds: 30 }, async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.set('Allow', 'GET, POST').status(405).send('Use GET or POST');
    return;
  }
  const source = req.method === 'POST' ? (req.body ?? {}) : req.query;
  const slug = typeof source.post === 'string' ? source.post : '';
  const token = typeof source.t === 'string' ? source.t : '';
  if (!(await withinRateLimit(`review:${req.ip ?? 'unknown'}`, REVIEW_RATE_LIMIT))) return sendPage(res, 429, messagePage('busy'));
  if (!validLink(slug, token)) return sendPage(res, 400, messagePage('invalid'));

  const reviewRef = db.doc(`reviews/${slug}`);
  const postRef = db.doc(`posts/${slug}`);
  if (req.method === 'GET') {
    const [review, post] = await Promise.all([reviewRef.get(), postRef.get()]);
    const state = linkState(review.data(), post.data(), token, versionOf(post.updateTime));
    return state === 'ok' ? sendPage(res, 200, confirmPage(post.data(), slug, token)) : sendPage(res, state === 'invalid' ? 404 : 200, messagePage(state));
  }

  // POST: check again and unhide in one transaction, so a link is used once.
  const outcome = await db.runTransaction(async (tx) => {
    const [review, post] = await Promise.all([tx.get(reviewRef), tx.get(postRef)]);
    const state = linkState(review.data(), post.data(), token, versionOf(post.updateTime));
    if (state !== 'ok') return { state };
    tx.update(postRef, { hidden: false });
    tx.update(reviewRef, { status: 'approved', approvedAt: FieldValue.serverTimestamp() });
    tx.set(db.doc('meta/content'), { updatedAt: FieldValue.serverTimestamp(), updatedBy: 'email approval' }, { merge: true });
    return { state, post: post.data() };
  });
  if (outcome.state !== 'ok') return sendPage(res, outcome.state === 'invalid' ? 404 : 200, messagePage(outcome.state));
  logger.info('Blog post approved by email', { slug });
  try {
    await startDeploy(`email approval (${slug})`);
  } catch (err) {
    logger.error('Deploy after email approval failed', err, { slug });
    return sendPage(res, 200, messagePage('failed'));
  }
  return sendPage(res, 200, donePage(outcome.post));
});

export const retryLitmus = onSchedule({ schedule: 'every 30 minutes', timeoutSeconds: 900 }, async () => {
  const config = await litmusConfig();
  if (!config?.enabled || !config.url) return;
  const failed = await db.collection('submissions').where('litmus.status', '==', 'failed').limit(50).get();
  for (const snap of failed.docs) {
    if ((snap.get('litmus.attempts') ?? 0) < MAX_LITMUS_ATTEMPTS) await forward(snap, config, BACKGROUND_LITMUS_TIMEOUT_MS);
  }
  // Ones saved a while ago but never tried.
  const pending = await db.collection('submissions').where('litmus.status', '==', 'pending').limit(50).get();
  for (const snap of pending.docs) {
    const created = snap.get('createdAt')?.toMillis?.() ?? 0;
    if (Date.now() - created > PENDING_GRACE_MS) await forward(snap, config, BACKGROUND_LITMUS_TIMEOUT_MS);
  }
});

function storageOrigin() {
  const emulator = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
  return emulator ? `http://${emulator.replace(/^https?:\/\//, '')}` : 'https://firebasestorage.googleapis.com';
}

function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

let chatConfigKept = { at: 0, config: undefined };

/** Whether the chat is on, the website's Claude API key and the admin's settings. */
async function chatConfig({ fresh = false } = {}) {
  if (!fresh && Date.now() - chatConfigKept.at < CHAT_CONFIG_MS) return chatConfigKept.config;
  const [site, claude, chat] = await db.getAll(db.doc('content/site'), db.doc('private/claude'), db.doc('private/chat'));
  const key = claude.get('key');
  const config = {
    on: ['on', 'link'].includes(site.get('chat.show')),
    key: typeof key === 'string' ? key.replace(/\s/g, '') : '',
    ...chatSettings(chat.data(), MODELS),
  };
  chatConfigKept = { at: Date.now(), config };
  return config;
}

/** What one day's questions add up to, for the limit and the admin panel. */
const chatDay = (date) => db.doc(`chatDays/${dayOf(date)}`);

/**
 * One question, answered by Claude from the website's facts and the admin's extra ones. When an answer differs from the
 * website's own lists (the class for a date of birth, the centre near an area) or makes something up, Claude is asked
 * once more, with what is right; an answer that is wrong again isn't shown, unless the extra facts may be the reason.
 * @param {Awaited<ReturnType<typeof chatConfig>>} config
 * @param {{ at: Date, page: string, q: string }} question
 * @param {{ at: Date, page: string, q: string, a: string }[]} turns the chat so far
 * @param {Awaited<ReturnType<typeof websiteFacts>>} facts
 */
async function answerQuestion({ key, model, extra }, question, turns, facts) {
  const system = systemPrompt(facts, extra);
  const source = quotable(system, extra, messagesFor(turns, question));
  const until = Date.now() + CHAT_WAIT_MS;
  let usd = 0;
  const reply = async (right) => {
    const { json, usd: cost } = await askClaude({ key, model, system, messages: messagesFor(turns, question, right), schema: ANSWER_SCHEMA, ms: Math.max(0, until - Date.now()) });
    usd += cost;
    return { json, wrong: corrections(json, facts, source, extra) };
  };
  try {
    let { json, wrong } = await reply([]);
    if (wrong.length) {
      logger.info('The chat got something wrong and was asked again', { points: wrong.length });
      ({ json, wrong } = await reply(wrong));
    }
    const answer = readAnswer(json, facts, source, question.page);
    // Notes from the school's office come before the website's lists, so with them it may know better.
    if (wrong.length && !extra) throw new ChatProblem('The AI got the class or the nearest centre wrong twice, so its answer wasn’t shown.');
    return { ...answer, usd };
  } catch (err) {
    err.usd = (err.usd ?? 0) + usd;
    throw err;
  }
}

/** Why the chat couldn't answer, for the admin panel. Anything unexpected is for the logs. */
function chatError(err) {
  if (err instanceof ChatProblem) return err.message;
  logger.error('The chat crashed', err);
  return 'The chat’s code failed. The details are in the function’s logs.';
}

/** The chat a visitor is in (its id comes back from their browser); none when it is unknown, deleted or full. */
async function chatSoFar(id) {
  if (typeof id !== 'string' || !CHAT_ID.test(id)) return undefined;
  const snap = await db.doc(`chats/${id}`).get();
  const turns = snap.get('turns');
  if (!Array.isArray(turns) || !turns.length || turns.length >= CHAT_QUESTIONS) return undefined;
  return { ref: snap.ref, turns: turns.map(({ at, page, q, a }) => ({ at: at.toDate(), page, q, a })) };
}

/**
 * @param {import('firebase-functions/https').Request} req
 * @param {import('express').Response} res
 */
async function answerVisitor(req, res) {
  const refuse = (status, reason) => void res.status(status).json({ ok: false, reason });
  const cleaned = cleanQuestion(req.body?.question);
  if (!cleaned.ok) return refuse(400, cleaned.reason);
  const config = await chatConfig();
  if (!config.on || !config.key) return refuse(503, 'off');
  if (!(await withinRateLimit(`chat:${visitorOf(req.ip)}`, CHAT_RATE_LIMIT))) return refuse(429, 'visitor');
  const at = new Date();
  const day = chatDay(at);
  // Counted before it is asked, so a rush of questions can't run past the day's limit.
  const counted = await db.runTransaction(async (tx) => {
    const questions = (await tx.get(day)).get('questions') ?? 0;
    if (questions >= config.dailyLimit) return false;
    tx.set(day, { questions: questions + 1 }, { merge: true });
    return true;
  });
  if (!counted) return refuse(429, 'limit');

  const question = { at, page: cleanPage(req.body.page), q: cleaned.question };
  let chat;
  let answer;
  try {
    const [soFar, facts] = await Promise.all([chatSoFar(req.body.chat), websiteFacts()]);
    chat = soFar;
    answer = await answerQuestion(config, question, chat?.turns ?? [], facts);
  } catch (err) {
    const error = chatError(err);
    logger.warn('The chat could not answer', { error });
    // It still counts towards the day's limit: Anthropic charges for most answers that can't be shown.
    await day.set({ usd: FieldValue.increment(err.usd ?? 0), error, errorAt: FieldValue.serverTimestamp() }, { merge: true });
    return refuse(503, 'busy');
  }

  const ref = chat?.ref ?? db.collection('chats').doc();
  const { usd, known, contact, lang, centre, program, page, topic, visit } = answer;
  await Promise.all([
    ref.set(
      {
        ...(!chat && { createdAt: FieldValue.serverTimestamp(), page: question.page, device: deviceOf(req.get('user-agent')) }),
        updatedAt: FieldValue.serverTimestamp(),
        expireAt: new Date(at.getTime() + CHAT_DAYS * 24 * 60 * 60 * 1000),
        questions: FieldValue.increment(1),
        unanswered: FieldValue.increment(known ? 0 : 1),
        lang,
        turns: FieldValue.arrayUnion({
          ...question,
          a: answer.answer,
          known,
          contact,
          centre: centre?.slug ?? null,
          program,
          link: page?.path ?? null,
          topic,
          lang,
          model: config.model,
        }),
      },
      { merge: true },
    ),
    day.set({ usd: FieldValue.increment(usd), okAt: FieldValue.serverTimestamp() }, { merge: true }),
  ]).catch((err) => logger.error('Saving a chat failed', err));
  res.json({ ok: true, chat: ref.id, answer: answer.answer, lang, contact, centre, visit, page, left: CHAT_QUESTIONS - (chat?.turns.length ?? 0) - 1 });
}

export const ask = onRequest({ memory: '512MiB', timeoutSeconds: 60 }, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    if (req.method === 'GET') {
      // Sent when a visitor opens the chat. It wakes this function up, too, so the first answer comes sooner.
      const [config, day] = await Promise.all([chatConfig(), chatDay(new Date()).get(), websiteFacts().catch(() => {}), import('@anthropic-ai/sdk')]);
      res.json({ ok: true, ready: config.on && Boolean(config.key) && (day.get('questions') ?? 0) < config.dailyLimit });
    } else if (req.method !== 'POST') {
      res.set('Allow', 'GET, POST').status(405).json({ ok: false, reason: 'busy' });
    } else if (!req.is('json')) {
      // Only JSON, which another website can't make its visitors' browsers send here (there is no CORS).
      res.status(415).json({ ok: false, reason: 'busy' });
    } else {
      await answerVisitor(req, res);
    }
  } catch (err) {
    logger.error('The chat crashed', err);
    res.status(503).json({ ok: false, reason: 'busy' });
  }
});

export const tryChat = onCall({ memory: '512MiB', timeoutSeconds: 60 }, async (request) => {
  await assertAdmin(db, request);
  const cleaned = cleanQuestion(request.data?.question);
  if (!cleaned.ok) throw new HttpsError('invalid-argument', cleaned.reason === 'long' ? `Keep the question under ${QUESTION_MAX} characters.` : 'Type a question first.');
  // Read now, not from the last half a minute: the admin has often just saved something and wants to see it work.
  const config = await chatConfig({ fresh: true });
  if (!config.key) throw new HttpsError('failed-precondition', 'Save the API key first (Connections → Claude AI).');
  const facts = await websiteFacts({ fresh: true }).catch((err) => {
    throw new HttpsError('unavailable', chatError(err));
  });
  const wanted = Array.isArray(request.data.models) ? Object.keys(MODELS).filter((model) => request.data.models.includes(model)) : [];
  const question = { at: new Date(), page: '/', q: cleaned.question };
  const results = await Promise.all(
    (wanted.length ? wanted : [config.model]).map(async (model) => {
      const start = Date.now();
      const took = () => Math.round((Date.now() - start) / 100) / 10;
      try {
        const { answer, lang, known, contact, centre, page, usd } = await answerQuestion({ ...config, model }, question, [], facts);
        return { model, ok: true, answer, lang, known, contact, centre, page, seconds: took(), usd };
      } catch (err) {
        return { model, ok: false, error: chatError(err), seconds: took(), usd: err.usd ?? 0 };
      }
    }),
  );
  await chatDay(question.at).set(
    {
      usd: FieldValue.increment(results.reduce((sum, result) => sum + result.usd, 0)),
      ...(results.some((result) => result.ok) && { okAt: FieldValue.serverTimestamp() }),
    },
    { merge: true },
  );
  return { results };
});
