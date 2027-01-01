// Security rules tests. Run with the emulators:
//   npx firebase-tools emulators:exec --only firestore,storage --project demo-crossmaze "node --test tests/rules.test.mjs"
import { after, before, beforeEach, test } from 'node:test';
import fs from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, getDocs, collection, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { deleteObject, ref, uploadBytes, getBytes } from 'firebase/storage';

const [fsHost, fsPort] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080').split(':');
const [stHost, stPort] = (process.env.FIREBASE_STORAGE_EMULATOR_HOST ?? '127.0.0.1:9199').split(':');

let env;
const ADMIN = 'admin@crossmaze.test';
const HEAD = 'neotown@crossmaze.test';

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-crossmaze-rules',
    firestore: { rules: fs.readFileSync('firestore.rules', 'utf8'), host: fsHost, port: Number(fsPort) },
    storage: { rules: fs.readFileSync('storage.rules', 'utf8'), host: stHost, port: Number(stPort) },
  });
});
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, `admins/${ADMIN}`), { email: ADMIN });
    await setDoc(doc(db, 'admins/other@crossmaze.test'), { email: 'other@crossmaze.test' });
    await setDoc(doc(db, 'content/site'), { name: 'Crossmaze' });
    await setDoc(doc(db, 'submissions/s1'), { type: 'admission_enquiry', data: { phone: '1' } });
    await setDoc(doc(db, 'calls/c1'), { channel: 'phone', number: '7338045201', branch: 'Neotown' });
    await setDoc(doc(db, 'chats/k1'), { questions: 1, turns: [{ q: 'Timings?', a: '9 to 12:30' }] });
    await setDoc(doc(db, 'chatDays/2027-01-01'), { questions: 1, usd: 0.02 });
    await setDoc(doc(db, 'private/claude'), { key: 'secret' });
    await setDoc(doc(db, 'private/litmus'), { url: 'https://x', headerValue: 'secret' });
    await setDoc(doc(db, 'private/zeptomail'), { enabled: true, token: 'secret', fromAddress: 'noreply@crossmaze.test' });
    await setDoc(doc(db, 'meta/publish'), { status: 'live' });
    await setDoc(doc(db, 'meta/content'), { seededCollections: ['branches'] });
    await setDoc(doc(db, `branchAdmins/${HEAD}`), { email: HEAD, branches: ['crossmaze-neotown'] });
    await setDoc(doc(db, 'branches/crossmaze-neotown'), { name: 'Neotown', phone: '1', centerHead: { name: 'A', bio: [], photo: '' } });
    await setDoc(doc(db, 'branches/crossmaze-the-hub'), { name: 'The Hub', centerHead: { name: 'B', bio: [], photo: '' } });
    await setDoc(doc(db, 'posts/school-post'), { title: 'By the school', hidden: false });
    await setDoc(doc(db, 'posts/neotown-post'), { title: 'By Neotown', hidden: true, createdBy: HEAD });
    const hoursAgo = (h) => new Date(Date.now() - h * 3600000);
    await setDoc(doc(db, 'blogRequests/writing'), { concept: 'A', status: 'writing', createdAt: hoursAgo(0.2) });
    await setDoc(doc(db, 'blogRequests/ready-today'), { concept: 'B', status: 'ready', createdAt: hoursAgo(5) });
    await setDoc(doc(db, 'blogRequests/failed'), { concept: 'C', status: 'failed', createdAt: hoursAgo(1) });
    await setDoc(doc(db, 'blogRequests/ready-old'), { concept: 'D', status: 'ready', createdAt: hoursAgo(30) });
  });
});

const admin = () => env.authenticatedContext('admin-uid', { email: ADMIN, email_verified: true });
const adminUnverified = () => env.authenticatedContext('admin-uid2', { email: ADMIN, email_verified: false });
const stranger = () => env.authenticatedContext('stranger', { email: 'parent@example.test', email_verified: true });
const anon = () => env.unauthenticatedContext();
const head = () => env.authenticatedContext('head-uid', { email: HEAD, email_verified: true });
const headUnverified = () => env.authenticatedContext('head-uid2', { email: HEAD, email_verified: false });

test('visitors and strangers cannot read or change anything', async () => {
  for (const ctx of [anon(), stranger(), adminUnverified()]) {
    const db = ctx.firestore();
    await assertFails(getDoc(doc(db, 'content/site')));
    await assertFails(setDoc(doc(db, 'content/site'), { name: 'Hacked' }));
    await assertFails(setDoc(doc(db, 'posts/hacked'), { title: 'Hacked' }));
    await assertFails(getDoc(doc(db, 'submissions/s1')));
    await assertFails(getDoc(doc(db, 'calls/c1')));
    await assertFails(getDoc(doc(db, 'chats/k1')));
    await assertFails(getDoc(doc(db, 'chatDays/2027-01-01')));
    await assertFails(getDoc(doc(db, 'private/claude')));
    await assertFails(getDoc(doc(db, 'private/litmus')));
    await assertFails(getDoc(doc(db, 'private/zeptomail')));
    await assertFails(setDoc(doc(db, 'private/zeptomail'), { enabled: true, token: 'mine' }));
    await assertFails(getDocs(collection(db, 'admins')));
    await assertFails(setDoc(doc(db, 'admins/parent@example.test'), { email: 'x' }));
  }
});

test('nobody can create submissions or calls directly (only the submit function can)', async () => {
  for (const ctx of [anon(), stranger(), admin()]) {
    await assertFails(setDoc(doc(ctx.firestore(), 'submissions/new'), { type: 'admission_enquiry' }));
    await assertFails(setDoc(doc(ctx.firestore(), 'calls/new'), { channel: 'phone', number: '1234567890' }));
  }
});

test('admins can read and delete the call log but not change it', async () => {
  const db = admin().firestore();
  await assertSucceeds(getDocs(collection(db, 'calls')));
  await assertFails(updateDoc(doc(db, 'calls/c1'), { branch: 'Somewhere else' }));
  await assertSucceeds(deleteDoc(doc(db, 'calls/c1')));
});

test('admins can read the chats and delete one, but only the chat itself writes them and counts', async () => {
  const db = admin().firestore();
  await assertSucceeds(getDocs(collection(db, 'chats')));
  await assertSucceeds(getDocs(collection(db, 'chatDays')));
  await assertFails(setDoc(doc(db, 'chats/new'), { questions: 1 }));
  await assertFails(updateDoc(doc(db, 'chats/k1'), { questions: 2 }));
  await assertFails(setDoc(doc(db, 'chatDays/2027-01-01'), { questions: 0 }));
  await assertFails(deleteDoc(doc(db, 'chatDays/2027-01-01')));
  await assertSucceeds(deleteDoc(doc(db, 'chats/k1')));
  // The website's Claude key and the chat's settings are the full admins'.
  await assertSucceeds(setDoc(doc(db, 'private/claude'), { key: 'new' }));
  await assertSucceeds(setDoc(doc(db, 'private/chat'), { model: 'opus', dailyLimit: 150, extra: '' }));
  for (const ctx of [anon(), stranger(), head()]) {
    await assertFails(setDoc(doc(ctx.firestore(), 'chats/new'), { questions: 1 }));
    await assertFails(setDoc(doc(ctx.firestore(), 'private/chat'), { extra: 'mine' }));
  }
});

test('admins can edit content, submissions, LITMUS and email settings', async () => {
  const db = admin().firestore();
  await assertSucceeds(setDoc(doc(db, 'content/site'), { name: 'Crossmaze' }));
  await assertSucceeds(setDoc(doc(db, 'branches/crossmaze-test'), { name: 'Test' }));
  await assertSucceeds(setDoc(doc(db, 'posts/test-post'), { title: 'Test', hidden: true }));
  await assertSucceeds(updateDoc(doc(db, 'submissions/s1'), { handled: true }));
  await assertSucceeds(getDoc(doc(db, 'private/litmus')));
  await assertSucceeds(getDoc(doc(db, 'private/zeptomail')));
  await assertSucceeds(setDoc(doc(db, 'private/zeptomail'), { enabled: false, token: 'new', fromAddress: 'noreply@crossmaze.test' }));
  await assertSucceeds(setDoc(doc(db, 'meta/content'), { updatedBy: ADMIN }));
  await assertSucceeds(getDoc(doc(db, 'meta/publish')));
  await assertFails(setDoc(doc(db, 'meta/publish'), { status: 'live' }));
  await assertFails(getDoc(doc(db, 'ratelimits/x')));
  await assertFails(getDoc(doc(db, 'reviews/x')));
  // "Ask for a draft" requests: read and cleared by admins, written only by the function and the deploy.
  await assertSucceeds(getDocs(collection(db, 'blogRequests')));
  await assertFails(setDoc(doc(db, 'blogRequests/r1'), { concept: 'A post about sharing', status: 'writing' }));
  // Only requests that no longer count towards the day's limit can be cleared.
  await assertFails(deleteDoc(doc(db, 'blogRequests/writing')));
  await assertFails(deleteDoc(doc(db, 'blogRequests/ready-today')));
  await assertSucceeds(deleteDoc(doc(db, 'blogRequests/failed')));
  await assertSucceeds(deleteDoc(doc(db, 'blogRequests/ready-old')));
});

test('people can check their own admin entry; only admins manage the list', async () => {
  await assertSucceeds(getDoc(doc(stranger().firestore(), 'admins/parent@example.test')));
  await assertFails(getDoc(doc(stranger().firestore(), `admins/${ADMIN}`)));
  const db = admin().firestore();
  await assertSucceeds(getDocs(collection(db, 'admins')));
  await assertSucceeds(setDoc(doc(db, 'admins/new@crossmaze.test'), { email: 'new@crossmaze.test' }));
  await assertSucceeds(deleteDoc(doc(db, 'admins/other@crossmaze.test')));
  await assertFails(deleteDoc(doc(db, `admins/${ADMIN}`)));
});

test('branch admins change only their own centre head and batches', async () => {
  const db = head().firestore();
  await assertSucceeds(getDoc(doc(db, 'branches/crossmaze-neotown')));
  await assertSucceeds(updateDoc(doc(db, 'branches/crossmaze-neotown'), { centerHead: { name: 'New head', bio: ['Hello'], photo: 'site/uploads/heads/x.jpg' } }));
  const batch = { program: 'nursery', name: 'Morning', from: '09:00', to: '12:30', days: ['mon', 'tue'], seats: '' };
  await assertSucceeds(updateDoc(doc(db, 'branches/crossmaze-neotown'), { batches: [batch] }));
  await assertSucceeds(
    updateDoc(doc(db, 'branches/crossmaze-neotown'), { centerHead: { name: 'New head', bio: [], photo: '' }, batches: [batch, { ...batch, name: 'Afternoon' }] }),
  );
  await assertFails(updateDoc(doc(db, 'branches/crossmaze-neotown'), { batches: 'Morning' }));
  await assertFails(updateDoc(doc(db, 'branches/crossmaze-neotown'), { batches: Array.from({ length: 61 }, () => batch) }));
  await assertFails(updateDoc(doc(db, 'branches/crossmaze-neotown'), { batches: [batch], programs: ['nursery'] }));
  await assertFails(updateDoc(doc(db, 'branches/crossmaze-the-hub'), { batches: [batch] }));
  await assertFails(updateDoc(doc(db, 'branches/crossmaze-neotown'), { phone: '999' }));
  // The page's title in Google (Branches → Title in Google) is for full admins only.
  await assertFails(updateDoc(doc(db, 'branches/crossmaze-neotown'), { seoTitle: 'Preschool in Neotown | Crossmaze' }));
  await assertFails(updateDoc(doc(db, 'branches/crossmaze-neotown'), { centerHead: { name: 'X', bio: [], photo: '', extra: 1 } }));
  await assertFails(updateDoc(doc(db, 'branches/crossmaze-neotown'), { centerHead: 'X' }));
  await assertFails(setDoc(doc(db, 'branches/crossmaze-neotown'), { name: 'Neotown', centerHead: { name: 'X', bio: [], photo: '' } }));
  await assertFails(deleteDoc(doc(db, 'branches/crossmaze-neotown')));
  await assertFails(getDoc(doc(db, 'branches/crossmaze-the-hub')));
  await assertFails(updateDoc(doc(db, 'branches/crossmaze-the-hub'), { centerHead: { name: 'X', bio: [], photo: '' } }));
  await assertFails(getDocs(collection(db, 'branches')));
  await assertFails(setDoc(doc(db, 'branches/crossmaze-new'), { name: 'New' }));
  await assertFails(getDoc(doc(headUnverified().firestore(), 'branches/crossmaze-neotown')));
});

test('branch admins write and publish only their own blog posts', async () => {
  const db = head().firestore();
  await assertSucceeds(getDoc(doc(db, 'posts/neotown-post')));
  await assertSucceeds(getDoc(doc(db, 'posts/unused-address')));
  await assertFails(getDoc(doc(db, 'posts/school-post')));
  await assertSucceeds(getDocs(query(collection(db, 'posts'), where('createdBy', '==', HEAD))));
  await assertFails(getDocs(collection(db, 'posts')));
  await assertSucceeds(setDoc(doc(db, 'posts/sports-day'), { title: 'Sports day', hidden: true, createdBy: HEAD }));
  await assertFails(setDoc(doc(db, 'posts/as-someone-else'), { title: 'X', hidden: true, createdBy: ADMIN }));
  await assertFails(setDoc(doc(db, 'posts/no-owner'), { title: 'X', hidden: true }));
  await assertFails(setDoc(doc(db, 'posts/Bad Address'), { title: 'X', hidden: true, createdBy: HEAD }));
  await assertFails(setDoc(doc(db, 'posts/review-me'), { title: 'X', hidden: true, createdBy: HEAD, reviewRequested: true }));
  await assertFails(updateDoc(doc(db, 'posts/neotown-post'), { reviewRequested: true }));
  await assertSucceeds(setDoc(doc(db, 'posts/neotown-post'), { title: 'By Neotown', hidden: false, createdBy: HEAD }));
  await assertFails(updateDoc(doc(db, 'posts/neotown-post'), { createdBy: ADMIN }));
  await assertFails(updateDoc(doc(db, 'posts/school-post'), { title: 'Changed' }));
  await assertFails(setDoc(doc(db, 'posts/school-post'), { title: 'Taken over', createdBy: HEAD }));
  await assertFails(deleteDoc(doc(db, 'posts/school-post')));
  await assertSucceeds(deleteDoc(doc(db, 'posts/neotown-post')));
  for (const ctx of [headUnverified(), stranger()]) {
    await assertFails(setDoc(doc(ctx.firestore(), 'posts/sneaky'), { title: 'X', hidden: true, createdBy: 'parent@example.test' }));
  }
});

test('branch admins can see publish status and mark a change, and nothing else', async () => {
  const db = head().firestore();
  await assertSucceeds(getDoc(doc(db, 'meta/publish')));
  await assertSucceeds(getDoc(doc(db, 'meta/content')));
  await assertSucceeds(setDoc(doc(db, 'meta/content'), { updatedAt: serverTimestamp(), updatedBy: HEAD }, { merge: true }));
  await assertFails(setDoc(doc(db, 'meta/content'), { updatedAt: serverTimestamp(), updatedBy: ADMIN }, { merge: true }));
  await assertFails(setDoc(doc(db, 'meta/content'), { seededCollections: [] }, { merge: true }));
  await assertFails(setDoc(doc(db, 'meta/content'), { updatedAt: serverTimestamp(), updatedBy: HEAD }));
  await assertFails(setDoc(doc(db, 'meta/publish'), { status: 'live' }));
  await assertFails(getDoc(doc(db, 'content/site')));
  await assertFails(setDoc(doc(db, 'content/site'), { name: 'X' }));
  // The program list is readable, for choosing each batch's program; nothing else is.
  await assertSucceeds(getDocs(collection(db, 'programs')));
  for (const name of ['jobs', 'testimonials', 'submissions', 'calls', 'chats', 'chatDays', 'private', 'admins', 'branchAdmins']) {
    await assertFails(getDocs(collection(db, name)));
  }
  await assertFails(getDocs(collection(headUnverified().firestore(), 'programs')));
  await assertFails(getDoc(doc(db, 'submissions/s1')));
  await assertFails(getDoc(doc(db, 'private/litmus')));
  await assertFails(getDoc(doc(db, 'private/zeptomail')));
  await assertFails(setDoc(doc(db, 'private/zeptomail'), { enabled: true, token: 'mine' }));
  await assertFails(setDoc(doc(db, 'programs/x'), { name: 'X' }));
  await assertFails(setDoc(doc(db, 'testimonials/x'), { quote: 'X' }));
  await assertFails(updateDoc(doc(db, 'submissions/s1'), { handled: true }));
  await assertFails(getDocs(collection(db, 'blogRequests')));
  await assertFails(deleteDoc(doc(db, 'blogRequests/failed')));
});

test('branch admins can check their own entry but not change the list', async () => {
  const db = head().firestore();
  await assertSucceeds(getDoc(doc(db, `branchAdmins/${HEAD}`)));
  await assertFails(updateDoc(doc(db, `branchAdmins/${HEAD}`), { branches: ['crossmaze-neotown', 'crossmaze-the-hub'] }));
  await assertFails(setDoc(doc(db, 'branchAdmins/friend@crossmaze.test'), { email: 'friend@crossmaze.test', branches: [] }));
  await assertFails(setDoc(doc(db, `admins/${HEAD}`), { email: HEAD }));
  await assertFails(getDoc(doc(stranger().firestore(), `branchAdmins/${HEAD}`)));
  const adminDb = admin().firestore();
  await assertSucceeds(getDocs(collection(adminDb, 'branchAdmins')));
  await assertSucceeds(setDoc(doc(adminDb, 'branchAdmins/friend@crossmaze.test'), { email: 'friend@crossmaze.test', branches: [] }));
  await assertSucceeds(deleteDoc(doc(adminDb, `branchAdmins/${HEAD}`)));
});

test('photos: public can view, only admins can upload images', async () => {
  const jpeg = new Uint8Array(5000);
  const path = 'site/uploads/branches/test.jpg';
  await assertSucceeds(uploadBytes(ref(admin().storage(), path), jpeg, { contentType: 'image/jpeg' }));
  await assertSucceeds(getBytes(ref(anon().storage(), path)));
  await assertFails(uploadBytes(ref(admin().storage(), 'site/uploads/branches/x.html'), jpeg, { contentType: 'text/html' }));
  await assertFails(uploadBytes(ref(stranger().storage(), 'site/uploads/branches/y.jpg'), jpeg, { contentType: 'image/jpeg' }));
  await assertFails(uploadBytes(ref(anon().storage(), 'site/uploads/branches/z.jpg'), jpeg, { contentType: 'image/jpeg' }));
  await assertFails(uploadBytes(ref(admin().storage(), 'other/place.jpg'), jpeg, { contentType: 'image/jpeg' }));
});

test('photos: branch admins add new blog and centre head photos only', async () => {
  const jpeg = new Uint8Array(5000);
  const st = head().storage();
  await assertSucceeds(uploadBytes(ref(st, 'site/uploads/blog/1-sports.jpg'), jpeg, { contentType: 'image/jpeg' }));
  await assertSucceeds(uploadBytes(ref(st, 'site/uploads/heads/1-portrait.jpg'), jpeg, { contentType: 'image/jpeg' }));
  await assertFails(uploadBytes(ref(st, 'site/uploads/blog/1-sports.jpg'), jpeg, { contentType: 'image/jpeg' }));
  await assertFails(uploadBytes(ref(st, 'site/uploads/blog/x.html'), jpeg, { contentType: 'text/html' }));
  await assertFails(uploadBytes(ref(st, 'site/uploads/branches/x.jpg'), jpeg, { contentType: 'image/jpeg' }));
  await assertFails(uploadBytes(ref(st, 'site/uploads/brand/logo.png'), jpeg, { contentType: 'image/png' }));
  await assertFails(uploadBytes(ref(st, 'site/logo.png'), jpeg, { contentType: 'image/png' }));
  await assertFails(uploadBytes(ref(st, 'site/uploads/blog/deep/x.jpg'), jpeg, { contentType: 'image/jpeg' }));
  await assertFails(deleteObject(ref(st, 'site/uploads/blog/1-sports.jpg')));
  await assertFails(uploadBytes(ref(headUnverified().storage(), 'site/uploads/blog/2.jpg'), jpeg, { contentType: 'image/jpeg' }));
  await assertFails(getBytes(ref(st, 'resumes/s1/cv.pdf')));
});

test('resumes: only admins can open or delete them, and nobody uploads them directly', async () => {
  const path = 'resumes/s1/Meera-CV.pdf';
  await env.withSecurityRulesDisabled((ctx) =>
    uploadBytes(ref(ctx.storage(), path), new TextEncoder().encode('%PDF-1.7'), { contentType: 'application/pdf' }),
  );
  await assertFails(getBytes(ref(anon().storage(), path)));
  await assertFails(getBytes(ref(stranger().storage(), path)));
  await assertFails(getBytes(ref(adminUnverified().storage(), path)));
  await assertSucceeds(getBytes(ref(admin().storage(), path)));
  const pdf = new TextEncoder().encode('%PDF-1.7');
  await assertFails(uploadBytes(ref(anon().storage(), 'resumes/s2/cv.pdf'), pdf, { contentType: 'application/pdf' }));
  await assertFails(uploadBytes(ref(admin().storage(), 'resumes/s2/cv.pdf'), pdf, { contentType: 'application/pdf' }));
  await assertFails(deleteObject(ref(stranger().storage(), path)));
  await assertSucceeds(deleteObject(ref(admin().storage(), path)));
});
