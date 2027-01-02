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
  corrections,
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
  JSON.stringify({ lang: 'en', children: [], nearby: [], answer: 'Yes.', known: true, contact: false, centre: null, program: null, page: null, topic: 'other', ...fields });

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
  // What it looks up comes before the answer, and the service checks it (corrections).
  assert.deepEqual(Object.keys(ANSWER_SCHEMA.properties).slice(1, 4), ['children', 'nearby', 'answer']);
  for (const { items } of [ANSWER_SCHEMA.properties.children, ANSWER_SCHEMA.properties.nearby]) {
    assert.equal(items.additionalProperties, false);
    assert.deepEqual(items.required, Object.keys(items.properties));
  }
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

test('looks up the class and the nearest centre an answer gives in the website’s own lists', () => {
  const lists = {
    ...facts,
    facts: '# Centres\n\n### Neotown\nid: crossmaze-neotown. Area: Neotown.\nAddress: beside Smondoville.\n\n### The Hub\nid: crossmaze-the-hub. Area: Begur.',
    centres: [...facts.centres, { slug: 'crossmaze-the-hub', name: 'The Hub', branch: 'Crossmaze – The Hub' }],
    births: [
      { from: '1900-01-01', to: '2022-06-01', classes: {}, says: 'older than our classes' },
      { from: '2022-06-02', to: '2023-06-01', classes: { 2026: 'Nursery', 2027: 'Junior KG' }, says: 'Nursery in 2026–27, Junior KG in 2027–28' },
      { from: '2023-06-02', to: '2024-06-01', classes: { 2026: 'Play Group', 2027: 'Nursery' }, says: 'Play Group in 2026–27, Nursery in 2027–28' },
    ],
    areas: [
      { name: 'Hebbagodi', also: ['Hebba Gudi'], centres: ['crossmaze-neotown'], says: 'Neotown' },
      { name: 'Hosur Road', also: [], centres: [], says: 'a long road, ask which part' },
    ],
  };
  const wrong = (fields, notes = '') => corrections(reply(fields), lists, lists.facts, notes);
  const born = (date, name, year = '2027–28') => wrong({ children: [{ born: date, year, class: name }] });
  const near = (area, centre, notes) => wrong({ nearby: [{ area, centre }] }, notes);
  assert.deepEqual(wrong({}), []);

  // The slip a visitor saw in January 2027: a birthday five days before the limit.
  assert.deepEqual(born('2023-05-26', 'Nursery'), ['Born 2023-05-26: Nursery in 2026–27, Junior KG in 2027–28.']);
  assert.deepEqual(born('2023-05-26', 'Junior KG'), []);
  assert.deepEqual(born('2023-05-26', 'Nursery', '2026-27'), []);
  assert.equal(born('2023-05-26', 'Junior KG', '2026–27').length, 1);
  assert.deepEqual(born('2023-06-01', 'Junior KG'), []);
  assert.equal(born('2023-06-01', 'Nursery').length, 1);
  assert.deepEqual(born('2023-06-02', 'Nursery'), []);
  assert.equal(born('2023-06-02', 'Junior KG').length, 1);
  // With the month alone, June is nearly always after the 1st.
  assert.deepEqual(born('2023-06', 'nursery'), []);
  assert.equal(born('2023-06', 'Junior KG').length, 1);
  assert.deepEqual(born('2020-03-01', null), []);
  assert.equal(born('2020-03-01', 'Junior KG').length, 1);
  for (const none of [null, '']) assert.equal(born('2023-05-26', none).length, 1);
  assert.deepEqual(born('2023-05-26', 'Junior KG (also called LKG)'), []);
  assert.equal(born('2023-05-26', 'Nursery (3 – 4 years)').length, 1);
  assert.deepEqual(born('2023-05-26', 'Day Care'), []);
  // Nothing to compare with: a school year that is over, a child not born yet, a date it couldn't read.
  for (const [date, year] of [['2023-05-26', '2025–26'], ['2028-05-26', '2031–32'], ['', '2027–28'], ['2023-05-26', '']]) assert.deepEqual(born(date, 'Play Group', year), []);

  assert.deepEqual(near('hebbagudi', 'crossmaze-neotown'), []);
  assert.deepEqual(near('Hebbagodi', 'Neotown'), []);
  assert.deepEqual(near('Hebbagodi', 'crossmaze-the-hub'), ['Nearest to Hebbagodi: Neotown.']);
  assert.equal(near('Hebbagodi', 'nowhere').length, 1);
  assert.deepEqual(near('Hosur Road', 'crossmaze-the-hub'), ['Nearest to Hosur Road: a long road, ask which part.']);
  // The school's office may send an area elsewhere, under any of its names. Naming it in passing isn't that.
  for (const name of ['Hebbagodi', 'Hebba Gudi']) assert.deepEqual(near('Hebbagodi', 'crossmaze-the-hub', `Admissions are open. For families in ${name}, suggest our Hub branch.`), []);
  assert.equal(near('Hebbagodi', 'crossmaze-the-hub', 'The van of Neotown goes to Hebbagodi. The Hub has none.').length, 1);
  // An area that isn't in the list: only a centre's own address or the office can say what is near it.
  assert.match(near('Vasudeva Layout', 'crossmaze-the-hub')[0], /^“Vasudeva Layout” isn't in the list/);
  assert.deepEqual(near('Smondoville', 'crossmaze-neotown'), []);
  assert.equal(near('Smondoville', 'crossmaze-the-hub').length, 1);
  assert.equal(near('', 'crossmaze-neotown', 'Neotown is open.').length, 1);
  // "I can't tell which centre is near": right only when the list can't either.
  for (const area of ['Vasudeva Layout', 'Hosur Road']) assert.deepEqual(near(area, ''), []);
  assert.deepEqual(near('Hebbagodi', ''), ['Nearest to Hebbagodi: Neotown.']);
  assert.deepEqual(near('Vasudeva Layout', 'crossmaze-the-hub', 'Vasudeva layout is beside The Hub.'), []);

  // Each mistake once, and what was made up with them.
  const twice = { born: '2023-05-26', year: '2027–28', class: 'Nursery' };
  assert.deepEqual(wrong({ children: [twice, twice], answer: 'Nursery. Call 98765 43210.' }), [
    'Born 2023-05-26: Nursery in 2026–27, Junior KG in 2027–28.',
    "“98765 43210” isn't in the facts, so leave it out.",
  ]);
  // A link is shown as its words, so its address isn't made up.
  assert.deepEqual(wrong({ answer: 'See [Our branches](https://www.crossmaze.in/branch).' }), []);
  // A class whose name holds another's.
  const renamed = { ...lists, births: [{ from: '2023-06-02', to: '2024-06-01', classes: { 2026: 'Nursery', 2027: 'Pre-Nursery' }, says: 'Nursery in 2026–27, Pre-Nursery in 2027–28' }] };
  for (const [name, count] of [['Pre-Nursery', 0], ['Nursery', 1]])
    assert.equal(corrections(reply({ children: [{ born: '2023-08-10', year: '2027–28', class: name }] }), renamed, '', '').length, count, name);
  // Before the website is published with the lists, or with a reply that leaves them out, there is nothing to compare.
  assert.deepEqual(corrections(reply({ children: [twice], nearby: [{ area: 'Hebbagodi', centre: 'crossmaze-the-hub' }] }), facts, facts.facts, ''), []);
  assert.deepEqual(corrections('{"answer":"Yes."}', lists, '', ''), []);
  assert.throws(() => corrections('{"answer":', lists, '', ''), ChatProblem);

  // Claude gets them with the question, in front of the visitor's words; the rest stays as it was.
  const question = { at: new Date('2027-01-02T05:00:00Z'), page: '/', q: 'Born 26 May 2023' };
  const [[first], [again]] = [messagesFor([], question), messagesFor([], question, ['Born 2023-05-26: Junior KG in 2027–28.'])];
  assert.equal(again.content.replace(/ The website has looked this up.*2027–28\.(?=<)/, ''), first.content);
  assert.match(again.content, /Junior KG in 2027–28\.<\/context>\n\nBorn 26 May 2023$/);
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
