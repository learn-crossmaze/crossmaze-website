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

const GOOD = { lang: 'en', children: [], nearby: [], answer: 'Nursery starts at 9:00 am.', known: true, contact: false, centre: null, program: null, page: null, topic: 'timings' };
let says; // what the stand-in for Claude answers: some of these fields, or an HTTP status; a list goes answer by answer
let asked; // the questions it got
let website;
let tryChat;

before(async () => {
  const outside = express().use(express.json({ limit: '1mb' }));
  outside.get('/facts', (req, res) =>
    res.json({
      facts: 'Nursery starts at 9:00 am.',
      centres: [],
      programs: [],
      pages: [],
      births: [{ from: '2022-06-02', to: '2023-06-01', classes: { 2026: 'Nursery', 2027: 'Junior KG' }, says: 'Nursery in 2026–27, Junior KG in 2027–28' }],
      areas: [],
    }),
  );
  outside.post('/v1/messages', (req, res) => {
    asked.push(req.body.messages.at(-1).content);
    const reply = Array.isArray(says) ? says[asked.length - 1] : says;
    if (reply.status) return res.status(reply.status).json({ type: 'error', error: { type: 'authentication_error', message: 'invalid key' } });
    return res.json({
      type: 'message',
      role: 'assistant',
      model: req.body.model,
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: JSON.stringify({ ...GOOD, ...reply }) }],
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
  asked = [];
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
  assert.equal(asked.length, 0);
});

test('a wrong class isn’t shown: Claude is asked again with the right one', async () => {
  const gives = (name) => ({ children: [{ born: '2023-05-26', year: '2027–28', class: name }], answer: `${name} fits.` });
  says = [gives('Nursery'), gives('Junior KG')];
  const reply = await ask('Born 26 May 2023, which class?');
  assert.equal(reply.answer, 'Junior KG fits.');
  assert.doesNotMatch(asked[0], /looked this up/);
  assert.match(asked[1], /looked this up.*Born 2023-05-26: Nursery in 2026–27, Junior KG in 2027–28\..*<\/context>\n\nBorn 26 May 2023, which class\?$/);
  const { questions, usd } = await today();
  assert.equal(questions, 1);
  assert.ok(Math.abs(usd - (2 * (9000 * 4 + 100 * 20)) / 1e6) < 1e-9, 'both answers are paid for');
  assert.equal((await db.doc(`chats/${reply.chat}`).get()).data().turns[0].a, 'Junior KG fits.');

  says = gives('Nursery');
  assert.equal(await refused('Born 26 May 2023, which class?'), '503 busy');
  assert.equal(asked.length, 4);
  const now = await today();
  assert.ok(Math.abs(now.usd - 2 * usd) < 1e-9, 'also when neither can be shown');
  assert.match(now.error, /class or the nearest centre wrong twice/);

  // The school's office may know better than the website.
  await db.doc('private/chat').set({ extra: 'In 2027–28, children born in May 2023 may still join Nursery.' });
  mock.timers.tick(31_000);
  assert.equal((await ask('Born 26 May 2023, which class?')).answer, 'Nursery fits.');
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
  // The made-up price was asked about twice.
  assert.equal(asked.length, 4);
  assert.equal((await today()).questions, 3);
});

test('one visitor can ask 30 questions an hour', async () => {
  for (let i = 0; i < 30; i += 1) assert.equal((await ask('Hi')).ok, true);
  assert.equal(await refused('Hi'), '429 visitor');
  assert.equal((await ask('Hi', { ip: '49.207.1.2' })).ok, true);
  assert.equal(asked.length, 31);
});

test('only full admins can try it out', async () => {
  await db.doc('admins/admin@crossmaze.test').set({ email: 'admin@crossmaze.test' });
  await db.doc('branchAdmins/neotown@crossmaze.test').set({ email: 'neotown@crossmaze.test', branches: ['crossmaze-neotown'] });
  const tryAs = (email) => tryChat.run({ data: { question: 'Hi' }, ...(email && { auth: { uid: 'x', token: { email, email_verified: true } } }) });
  await assert.rejects(tryAs(), { code: 'unauthenticated' });
  for (const other of ['parent@example.com', 'neotown@crossmaze.test']) await assert.rejects(tryAs(other), { code: 'permission-denied' }, other);
  assert.equal(asked.length, 0);
  assert.equal((await tryAs('admin@crossmaze.test')).results[0].answer, GOOD.answer);
});
