// The switch, the limits and the privacy of the “Ask us” chat: the real functions/index.js with the Firestore
// emulator and a stand-in for Anthropic and for the website's facts. Runs with the rules tests (npm run test:rules).
import { after, before, beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const express = createRequire(new URL('../functions/package.json', import.meta.url))('express');
const db = getFirestore(initializeApp({ projectId: process.env.GCLOUD_PROJECT }));
const servers = [];
const listen = (app) =>
  new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`));
    servers.push(server);
  });

const GOOD = { lang: 'en', answer: 'Nursery starts at 9:00 am.', known: true, contact: false, centre: null, program: null, page: null, topic: 'timings' };
let says; // what the stand-in for Claude answers: some of these fields, or an HTTP status
let asked;
let website;
let tryChat;

before(async () => {
  const outside = express().use(express.json({ limit: '1mb' }));
  outside.get('/facts', (req, res) => res.json({ facts: 'Nursery starts at 9:00 am.', centres: [], programs: [], pages: [] }));
  outside.post('/v1/messages', (req, res) => {
    asked += 1;
    if (says.status) return res.status(says.status).json({ type: 'error', error: { type: 'authentication_error', message: 'invalid key' } });
    return res.json({
      type: 'message',
      role: 'assistant',
      model: req.body.model,
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: JSON.stringify({ ...GOOD, ...says }) }],
      usage: { input_tokens: 9000, output_tokens: 100 },
    });
  });
  process.env.ANTHROPIC_BASE_URL = await listen(outside);
  process.env.CHAT_FACTS_URL = `${process.env.ANTHROPIC_BASE_URL}/facts`;
  const functions = await import('../functions/index.js');
  tryChat = functions.tryChat;
  // As in Firebase: the visitor's address is the first in X-Forwarded-For.
  website = await listen(express().set('trust proxy', true).use(express.json()).use('/api/ask', functions.ask));
  mock.timers.enable({ apis: ['Date'], now: Date.now() });
});
after(() => servers.forEach((server) => server.close()));
after(() => db.terminate());

beforeEach(async () => {
  says = {};
  asked = 0;
  await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.GCLOUD_PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
  await db.doc('content/site').set({ chat: { show: 'on' } });
  await db.doc('private/claude').set({ key: 'sk-ant-test' });
  mock.timers.tick(31_000); // the settings are read again after half a minute
});

const ask = async (question, { ip = '49.207.1.1', ...more } = {}) => {
  const res = await fetch(`${website}/api/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
    body: JSON.stringify({ question, page: '/', ...more }),
  });
  return { status: res.status, ...(await res.json()) };
};
const refused = async (...args) => {
  const { status, reason } = await ask(...args);
  return `${status} ${reason}`;
};
const today = async () => (await db.collection('chatDays').get()).docs[0]?.data();

test('answers, and keeps the chat for 30 days without a phone number or an address', async () => {
  const reply = await ask('When does Nursery start? Call me on 98765 43210');
  assert.equal(reply.answer, GOOD.answer);
  const stored = (await db.doc(`chats/${reply.chat}`).get()).data();
  assert.equal(stored.turns[0].q, 'When does Nursery start? Call me on [phone]');
  assert.doesNotMatch(JSON.stringify(stored), /98765|49\.207/);
  assert.equal(Math.round((stored.expireAt.toMillis() - Date.now()) / 86_400_000), 30);
  assert.equal((await today()).questions, 1);
});

test('asks nothing while it is off or has no key', async () => {
  await db.doc('content/site').set({ chat: { show: 'off' } });
  assert.equal(await refused('Hi'), '503 off');
  await db.doc('content/site').set({ chat: { show: 'link' } });
  await db.doc('private/claude').delete();
  mock.timers.tick(31_000);
  assert.equal(await refused('Hi'), '503 off');
  assert.equal(asked, 0);
});

test('the day’s limit counts every question, answered or not', async () => {
  await db.doc('private/chat').set({ dailyLimit: 3 });
  says = { answer: 'Nursery costs ₹9,999.' };
  assert.equal(await refused('Fees?'), '503 busy');
  says = { status: 401 };
  assert.equal(await refused('Fees?'), '503 busy');
  says = {};
  assert.equal((await ask('Hi')).ok, true);
  assert.equal(await refused('Hi'), '429 limit');
  assert.equal(asked, 3);
  assert.equal((await today()).questions, 3);
});

test('one visitor can ask 30 questions an hour', async () => {
  for (let i = 0; i < 30; i += 1) assert.equal((await ask('Hi')).ok, true);
  assert.equal(await refused('Hi'), '429 visitor');
  assert.equal((await ask('Hi', { ip: '49.207.1.2' })).ok, true);
  assert.equal(asked, 31);
});

test('only full admins can try it out', async () => {
  await db.doc('admins/admin@crossmaze.test').set({ email: 'admin@crossmaze.test' });
  await db.doc('branchAdmins/neotown@crossmaze.test').set({ email: 'neotown@crossmaze.test', branches: ['crossmaze-neotown'] });
  const tryAs = (email) => tryChat.run({ data: { question: 'Hi' }, ...(email && { auth: { uid: 'x', token: { email, email_verified: true } } }) });
  await assert.rejects(tryAs(), { code: 'unauthenticated' });
  for (const other of ['parent@example.com', 'neotown@crossmaze.test']) await assert.rejects(tryAs(other), { code: 'permission-denied' }, other);
  assert.equal(asked, 0);
  assert.equal((await tryAs('admin@crossmaze.test')).results[0].answer, GOOD.answer);
});
