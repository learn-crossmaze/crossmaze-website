import { after, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import {
  ANSWER_SCHEMA,
  ChatProblem,
  QUESTION_MAX,
  chatSettings,
  cleanPage,
  cleanQuestion,
  dayOf,
  madeUp,
  maskPersonal,
  messagesFor,
  quotable,
  readAnswer,
  systemPrompt,
  visitorOf,
  websiteFacts,
} from '../lib/chat.js';
import { MODELS } from '../lib/claude.js';

const facts = {
  facts: 'Phone: +91 73380 45201. Email: admission@crossmaze.in. Facebook https://www.facebook.com/crossmaze.care.',
  centres: [{ slug: 'crossmaze-neotown', name: 'Neotown', branch: 'Crossmaze – Neotown' }],
  programs: ['Play Group', 'Day Care'],
  pages: [
    { path: '/our-programs#day-care', title: 'Day Care' },
    { path: '/contact', title: 'Contact us' },
  ],
};
const reply = (fields = {}) =>
  JSON.stringify({ lang: 'en', answer: 'Yes.', known: true, contact: false, centre: null, program: null, page: null, topic: 'other', ...fields });

test('tidies a question and refuses empty and long ones', () => {
  assert.deepEqual(cleanQuestion('  Do you \u200b have\r\n\r\n\r\n transport? '), { ok: true, question: 'Do you have\n\ntransport?' });
  for (const empty of [undefined, 42, '', ' \n ', '???', '\u200b']) assert.deepEqual(cleanQuestion(empty), { ok: false, reason: 'empty' });
  assert.deepEqual(cleanQuestion('a'.repeat(QUESTION_MAX + 1)), { ok: false, reason: 'long' });
  assert.deepEqual(cleanQuestion(' '.repeat(5_000_000)), { ok: false, reason: 'long' });
  assert.equal(cleanQuestion('a'.repeat(QUESTION_MAX)).ok, true);
  // Kannada and Hindi words keep the joiner they are written with.
  assert.equal(cleanQuestion('ಕ್‍ಷ क्‍ष').question, 'ಕ್‍ಷ क्‍ष');
});

test('takes phone numbers and email addresses out of a question', () => {
  for (const number of ['9876543210', '+91 98765 43210', '098765-43210', '(+91) 98765 43210', '९८७६५ ४३२१०', '೯೮೭೬೫೪೩೨೧೦', '1234 5678 9012'])
    assert.equal(maskPersonal(`Call me on ${number} please`), 'Call me on [phone] please', number);
  assert.equal(maskPersonal('I am priya.k+1@example.co.in, call'), 'I am [email], call');
  // Dates, ages, money and years are what the chat is for.
  for (const fine of ['born 14-08-2023', 'born 14.08.2023 12.05.2021', '14/08/2023 or 12/05/2021', '14-08-2023 (28 months)', 'visit on 05-01-2027 10 am', '2 years 6 months, 3000 to 5000', '10000-15000', '560099', '2027–28'])
    assert.equal(maskPersonal(fine), fine);
});

test('keeps only pages of this site, and counts an IPv6 household as one visitor', () => {
  assert.equal(cleanPage('/branch/crossmaze-neotown'), '/branch/crossmaze-neotown');
  for (const odd of ['//evil.example', 'https://evil.example', '/a b', '/<script>', undefined]) assert.equal(cleanPage(odd), '/');
  assert.equal(visitorOf('2401:4900:1c2b:3d4e:1:2:3:4'), visitorOf('2401:4900:1c2b:3d4e:9:8:7:6'));
  assert.equal(visitorOf('49.207.1.2'), '49.207.1.2');
  assert.equal(visitorOf(undefined), 'unknown');
});

test('days and school years go by the time in India', () => {
  assert.equal(dayOf(new Date('2027-01-01T18:29:00Z')), '2027-01-01');
  assert.equal(dayOf(new Date('2027-01-01T18:30:00Z')), '2027-01-02');
  const [{ content }] = messagesFor([], { at: new Date('2026-10-31T18:30:00Z'), page: '/', q: 'Hi' });
  assert.match(content, /Today is Sunday,? 1 November 2026\. Admissions are open for the school year 2027–28\./);
  assert.match(messagesFor([], { at: new Date('2026-10-31T18:29:00Z'), page: '/', q: 'Hi' })[0].content, /school year 2026–27/);
});

test('settings fall back to the defaults', () => {
  assert.deepEqual(chatSettings(undefined, MODELS), { model: 'opus', dailyLimit: 150, extra: '' });
  assert.deepEqual(chatSettings({ model: 'toString', dailyLimit: 0, extra: 5 }, MODELS), { model: 'opus', dailyLimit: 150, extra: '' });
  assert.deepEqual(chatSettings({ model: 'haiku', dailyLimit: 9999, extra: ` ${'a'.repeat(7000)}` }, MODELS), { model: 'haiku', dailyLimit: 2000, extra: 'a'.repeat(6000) });
});

test('a chat is sent the same way each time, so Anthropic can reuse what it has read', () => {
  const first = { at: new Date('2027-01-01T05:00:00Z'), page: '/', q: 'Timings?' };
  const second = { at: new Date('2027-01-02T05:00:00Z'), page: '/branch', q: 'And fees?' };
  const one = messagesFor([], first);
  const two = messagesFor([{ ...first, a: '9 to 12:30.' }], second);
  assert.deepEqual(two.slice(0, 1), one);
  assert.deepEqual(two[1], { role: 'assistant', content: '9 to 12:30.' });
  assert.deepEqual(two.map((m) => m.role), ['user', 'assistant', 'user']);
  const now = systemPrompt(facts);
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 25 * 60 * 60 * 1000 });
  assert.equal(systemPrompt(facts), now, 'the same tomorrow');
  mock.timers.reset();
  assert.doesNotMatch(systemPrompt(facts), /Notes from the school's office\n/);
  assert.ok(systemPrompt(facts, 'Fees: ₹5,000').endsWith("# Notes from the school's office\n\nFees: ₹5,000\n</facts>"));
});

test('the form Claude fills in is one Anthropic accepts', () => {
  assert.equal(ANSWER_SCHEMA.additionalProperties, false);
  assert.deepEqual(Object.keys(ANSWER_SCHEMA.properties).sort(), [...ANSWER_SCHEMA.required].sort());
  // Limits on length and number aren't supported and fail the whole question.
  assert.doesNotMatch(JSON.stringify(ANSWER_SCHEMA), /minLength|maxLength|minimum|maximum|nullable|pattern/);
});

test('numbers, addresses and prices must come from the facts or the chat', () => {
  const source = quotable(facts.facts, 'School bus 1.5 lakh, Play Group 45000 a year. Transport: 98450 12345 (9 am to 5 pm)', [{ role: 'user', content: 'Is it ₹5,000 a month?' }]);
  for (const fine of [
    'Call +91 73380 45201 or 7338045201.',
    'Call +91 73380 45201 (9:00 am – 6:00 pm), or 98450 12345 for transport.',
    'Bengaluru 560100. 73380 45201 (9 am to 6 pm)',
    'कॉल करें: +९१ ७३३८० ४५२०१',
    'Write to admission@crossmaze.in.',
    'We are at facebook.com/crossmaze.care!',
    'I can’t confirm Rs. 5000 (5,000.00 rupees).',
    'It is ₹1.5 lakh.',
    'Play Group is ₹45,000, or रु. 45,000.',
    '1. Rs 45,000 for Play Group in 2027–28 ₹45,000',
    'Born 14-08-2023 (28 months)? That is Play Group.',
    'Born 2 June 2024 to 1 June 2025, 1:6, 1000+ children, 9:00 am – 12:30 pm.',
    'That is at the centre.In the morning…',
  ])
    assert.equal(madeUp(fine, source), '', fine);
  assert.equal(madeUp('Call 98765 43210.', source), '98765 43210');
  assert.equal(madeUp('Write to fees@crossmaze.in', source), 'fees@crossmaze.in');
  assert.equal(madeUp('See www.crossmaze-fees.com', source), 'www.crossmaze-fees.com');
  for (const price of ['₹6,000', 'K1 ₹6,000', '1. Rs 6000', '6000 rs', '6000/-', '6,000 rupees', '2 lakh', '₹६,०००', '६००० रुपये', 'रु. 6,000', 'ರೂ. 6,000', 'ரூ. 6,000', '6,000 ரூபாய்'])
    assert.notEqual(madeUp(`It costs ${price} here`, source), '', price);
});

test('reads an answer and makes its buttons from the website’s own pages', () => {
  const answer = readAnswer(
    reply({ answer: '**Day care** runs:\n- 9 to 6', lang: 'hi-Latn', centre: 'crossmaze-neotown', program: 'day care', page: '/our-programs#day-care', topic: 'day care' }),
    facts,
    facts.facts,
  );
  assert.deepEqual(answer, {
    answer: 'Day care runs:\n• 9 to 6',
    lang: 'hi-Latn',
    known: true,
    contact: false,
    centre: { slug: 'crossmaze-neotown', name: 'Neotown' },
    program: 'Day Care',
    page: { path: '/our-programs#day-care', title: 'Day Care' },
    visit: `/contact?${new URLSearchParams({ program: 'Day Care', branch: 'Crossmaze – Neotown' })}#enquire`,
    topic: 'day care',
  });
});

test('anything odd in an answer is left out', () => {
  const answer = readAnswer(reply({ lang: '<b>', known: false, centre: 'nowhere', program: 'School', page: 'https://evil.example', topic: 'secrets' }), facts, '');
  assert.deepEqual(answer, { answer: 'Yes.', lang: 'en', known: false, contact: true, centre: null, program: null, page: null, visit: '/contact#enquire', topic: 'other' });
  // No button to the page the visitor is on, nor to the contact page next to “Book a visit”.
  assert.equal(readAnswer(reply({ page: '/our-programs#day-care' }), facts, '', '/our-programs#day-care').page, null);
  assert.equal(readAnswer(reply({ page: '/contact', contact: true }), facts, '').page, null);
  assert.equal(readAnswer(reply({ page: '/contact' }), facts, '').page.title, 'Contact us');
});

test('an answer that can’t be shown is a problem for the admin panel', () => {
  for (const bad of ['', '{"answer":', 'null', reply({ answer: ' ' }), reply({ answer: 'Call 98765 43210' })]) assert.throws(() => readAnswer(bad, facts, facts.facts), ChatProblem);
});

test('reads the website’s facts, keeps them, and goes on with the last copy when the website is down', async () => {
  let answer = { status: 500, body: '' };
  let asked = 0;
  const server = createServer((req, res) => {
    asked += 1;
    res.writeHead(answer.status, { 'Content-Type': 'application/json' }).end(answer.body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/`;
  await assert.rejects(websiteFacts({ url }), /couldn’t be read: HTTP 500/);
  answer = { status: 200, body: '<!doctype html>' };
  await assert.rejects(websiteFacts({ url }), ChatProblem);
  answer = { status: 200, body: JSON.stringify(facts) };
  assert.deepEqual(await websiteFacts({ url }), facts);
  assert.deepEqual(await websiteFacts({ url }), facts);
  assert.equal(asked, 3);
  answer = { status: 500, body: '' };
  assert.deepEqual(await websiteFacts({ url, fresh: true }), facts);
  assert.equal(asked, 4);
  // It waits a minute before it tries again.
  assert.deepEqual(await websiteFacts({ url }), facts);
  assert.equal(asked, 4);
});
