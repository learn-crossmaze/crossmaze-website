#!/usr/bin/env node
// Keeps the prospectus (prospectus/) in step with the website. Runs in every deploy, after sync-content.mjs has pulled
// the admin panel's content and before the site is built:
//
//   node scripts/prospectus.mjs            a preview: makes it for this build only
//   node scripts/prospectus.mjs --publish  the live site: also saves it, records the result and emails the admins
//
// When nothing in it changed, the saved copy is used (a few seconds). When something did, it is made again; if it can't
// be (a text no longer fits its page, a centre with its own page is gone), the last good copy stays on the website and
// the admins get an email saying what needs attention. A problem here never stops the website from publishing.
//
// Saved in Cloud Storage under prospectus/, which nobody can open without a private link: both PDFs, and the pages as
// pictures (web/). The website only gets the pictures (public/prospectus-pages/, shown by src/pages/prospectus.astro);
// the links to the PDFs are in Firestore at private/prospectus, which only full admins can read.
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FieldValue } from 'firebase-admin/firestore';
import { sendEmail } from '../functions/lib/zeptomail.js';
import { changes, fromSite } from '../prospectus/site.mjs';
import { connect, hasCredentials } from './firebase.mjs';
import { prospectusEmail } from './prospectus-email.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'prospectus', 'out');
const web = path.join(out, 'web');
const publicDir = path.join(root, 'public', 'prospectus-pages');
const PDFS = { pdf: 'crossmaze-prospectus.pdf', print: 'crossmaze-prospectus-print.pdf' };
const publish = process.argv.includes('--publish');

if (!hasCredentials()) {
  console.log('No Firebase credentials found; the website is built without the prospectus.');
  process.exit(0);
}

// The Storage client attaches a listener per request to a shared stream; dozens of files is expected.
EventEmitter.defaultMaxListeners = 100;

const { db, bucket } = connect();
const file = (name) => bucket.file(`prospectus/${name}`);
const record = db.doc('private/prospectus');

/** Everything that decides what the prospectus looks like: its words and facts, and the code that draws it. */
function versionOf(content) {
  const hash = createHash('sha256').update(JSON.stringify(content));
  for (const f of ['prospectus/build.mjs', 'prospectus/maze.mjs', 'prospectus/style.css', 'prospectus/package-lock.json', 'src/components/doodles/space.ts']) hash.update(fs.readFileSync(path.join(root, f)));
  return hash.digest('hex').slice(0, 12);
}

/** Puts the pages where the website's build finds them. */
function usePages(version) {
  const dir = path.join(publicDir, version);
  fs.mkdirSync(dir, { recursive: true });
  for (const name of fs.readdirSync(web)) if (name.endsWith('.webp')) fs.copyFileSync(path.join(web, name), path.join(dir, name));
  const pages = JSON.parse(fs.readFileSync(path.join(web, 'pages.json'), 'utf8'));
  fs.writeFileSync(path.join(out, 'live.json'), JSON.stringify({ version, pages }));
  return pages.length;
}

/** The last good copy: its pages, in prospectus/out/web/. */
async function download(saved) {
  fs.mkdirSync(web, { recursive: true });
  const names = ['pages.json', ...Array.from({ length: saved.pages }, (_, i) => [`${i + 1}.webp`, `${i + 1}-s.webp`]).flat()];
  await Promise.all(names.map((n) => file(`${saved.version}/web/${n}`).download({ destination: path.join(web, n) })));
}

/** Saves a new copy beside the last one, so a failure halfway leaves that one whole. Returns the PDFs' private links. */
async function save(version) {
  const upload = (local, name, metadata = {}) => bucket.upload(local, { destination: `prospectus/${version}/${name}`, metadata });
  await Promise.all(fs.readdirSync(web).map((n) => upload(path.join(web, n), `web/${n}`)));
  const links = {};
  for (const [key, name] of Object.entries(PDFS)) {
    const token = randomUUID();
    await upload(path.join(out, name), name, { contentDisposition: `attachment; filename="${name}"`, metadata: { firebaseStorageDownloadTokens: token } });
    links[key] = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(`prospectus/${version}/${name}`)}?alt=media&token=${token}`;
  }
  return links;
}

const read = (name) => JSON.parse(fs.readFileSync(path.join(root, 'content', `${name}.json`), 'utf8'));
const { content, notes, problems } = fromSite(Object.fromEntries(['site', 'sections', 'programs', 'branches', 'testimonials'].map((n) => [n, read(n)])));
const before = (await record.get()).data() ?? {};
const last = before.version ? JSON.parse(String((await file(`${before.version}/content.json`).download())[0])) : undefined;
const version = versionOf(content);

let made;
if (!problems.length && version !== before.version) {
  try {
    // Chromium and the prospectus's own packages are only needed when there is something to make.
    if (process.env.CI) {
      execFileSync('npm', ['ci', '--prefix', 'prospectus'], { cwd: root, stdio: 'inherit' });
      execFileSync('npx', ['playwright', 'install', '--with-deps', 'chromium'], { cwd: path.join(root, 'prospectus'), stdio: 'inherit' });
    }
    const { make } = await import('../prospectus/build.mjs');
    const wrong = await make(content, out);
    problems.push(...wrong.map((w) => `The new text doesn’t fit its page: ${w.replace(/^p(\d+): /, 'page $1, ')}.`));
    made = !wrong.length;
  } catch (err) {
    console.error(err);
    problems.push(`The prospectus could not be made: ${err instanceof Error ? err.message.split('\n')[0] : err}`);
  }
}

const changed = made && last ? changes(last, content) : [];
let current = { version: before.version, pages: before.pages };
let links = {};
if (made) {
  if (publish) {
    fs.writeFileSync(path.join(out, 'content.json'), JSON.stringify(content));
    links = await save(version);
    await bucket.upload(path.join(out, 'content.json'), { destination: `prospectus/${version}/content.json` });
  }
  current = { version, pages: usePages(version) };
} else if (before.version) {
  await download(before);
  usePages(before.version);
}

for (const line of problems) console.warn(`::warning::Prospectus: ${line}`);
for (const line of notes) console.log(`To look at: ${line}`);
console.log(made ? `Prospectus ${version} made${changed.length ? `:\n  ${changed.join('\n  ')}` : '.'}` : before.version ? `Prospectus ${before.version} is used${problems.length ? ' (the last good one)' : '; nothing changed'}.` : 'There is no prospectus yet.');

if (publish) {
  await record.set({
    ...(current.version ? current : {}),
    ...links,
    ...(made ? { madeAt: FieldValue.serverTimestamp() } : {}),
    ...(changed.length ? { changes: changed.slice(0, 60), changedAt: FieldValue.serverTimestamp() } : {}),
    checkedAt: FieldValue.serverTimestamp(),
    notes,
    problems,
  }, { merge: true });

  // One email when something in it changed, or when there is something new to look at; not on every publish.
  const known = new Set([...(before.notes ?? []), ...(before.problems ?? [])]);
  const fresh = [...problems, ...notes].some((line) => !known.has(line));
  if (changed.length || fresh) {
    const [config, admins] = await Promise.all([db.doc('private/zeptomail').get(), db.collection('admins').get()]);
    const result = await sendEmail(config.data(), { to: admins.docs.map((d) => d.id), ...prospectusEmail({ changed, notes: notes.filter((line) => !known.has(line)), problems }) });
    console.log(`Email to the admins: ${result.status}${result.error ? ` (${result.error})` : ''}.`);
  }
  // Copies older than the last two are no longer needed (a page still open may be showing the one before).
  if (made) {
    const [files] = await bucket.getFiles({ prefix: 'prospectus/' });
    await Promise.all(files.filter((f) => ![version, before.version].includes(f.name.split('/')[1])).map((f) => f.delete({ ignoreNotFound: true })));
  }
}
process.exit(0);
