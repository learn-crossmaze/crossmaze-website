import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { ANSWER_SCHEMA, ChatProblem } from '../lib/chat.js';
import { MODELS, askClaude, costOf } from '../lib/claude.js';

// A stand-in for Anthropic's service: answers with what each test sets, and keeps what it was sent.
const KEY = 'sk-ant-test-0123456789';
let server;
let answers;
let requests;
const usage = { input_tokens: 100, cache_creation_input_tokens: 2000, cache_read_input_tokens: 5000, output_tokens: 300 };
const message = (fields = {}) => ({
  id: 'msg_1',
  type: 'message',
  role: 'assistant',
  model: 'claude-opus-5-6',
  content: [
    { type: 'thinking', thinking: '', signature: 'x' },
    { type: 'text', text: '{"answer":"Yes."}' },
  ],
  stop_reason: 'end_turn',
  stop_sequence: null,
  usage,
  ...fields,
});
const error = (status, type, text) => ({ status, body: { type: 'error', error: { type, message: text } } });

before(async () => {
  server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      requests.push({ url: req.url, headers: req.headers, body: JSON.parse(body) });
      const next = answers.length > 1 ? answers.shift() : answers[0];
      if (next === 'silence') return;
      // The wait Anthropic can ask for at a limit, which no visitor has the patience for.
      res.writeHead(next.status ?? 200, { 'Content-Type': 'application/json', 'retry-after': '60' }).end(JSON.stringify(next.body ?? next));
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.closeAllConnections());
after(() => server.close());
beforeEach(() => {
  answers = [message()];
  requests = [];
});

const question = { key: KEY, model: 'opus', system: 'Rules and facts', messages: [{ role: 'user', content: 'Hi' }], schema: ANSWER_SCHEMA, ms: 5000 };
const problem = async (fields = {}) => {
  try {
    await askClaude({ ...question, ...fields });
  } catch (err) {
    assert.ok(err instanceof ChatProblem, String(err.stack));
    assert.doesNotMatch(err.message, /0123456789/);
    return err;
  }
  throw new Error('It answered');
};

test('asks the chosen AI with the website’s key, and adds up what it cost', async () => {
  const { json, usd } = await askClaude(question);
  assert.equal(json, '{"answer":"Yes."}');
  assert.equal(usd.toFixed(6), ((100 * 4 + 2000 * 5 + 5000 * 0.2 + 300 * 20) / 1e6).toFixed(6));
  const [{ url, headers, body }] = requests;
  assert.match(url, /^\/v1\/messages/);
  assert.equal(headers.authorization, `Bearer ${KEY}`);
  assert.equal(headers['anthropic-beta'], 'server-side-fallback-2026-07-01');
  assert.deepEqual(body, {
    model: 'claude-opus-5-6',
    max_tokens: 4000,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: ANSWER_SCHEMA } },
    system: [{ type: 'text', text: 'Rules and facts', cache_control: { type: 'ephemeral' } }],
    cache_control: { type: 'ephemeral' },
    messages: question.messages,
    fallbacks: 'default',
  });
});

test('Haiku is asked without the fallback, which it doesn’t have', async () => {
  await askClaude({ ...question, model: 'haiku' });
  const [{ headers, body }] = requests;
  assert.equal(body.model, 'claude-haiku-5-5');
  assert.equal(headers['anthropic-beta'], undefined);
  assert.equal('fallbacks' in body, false);
});

test('a reply that doesn’t keep to the form is asked for once more, and both are paid for', async () => {
  answers = [message({ stop_reason: 'schema_enforcement_failed', content: [] }), message()];
  const { json, usd } = await askClaude(question);
  assert.equal(json, '{"answer":"Yes."}');
  assert.equal(requests.length, 2);
  assert.equal(usd.toFixed(6), (2 * costOf(usage, MODELS.opus)).toFixed(6));
  answers = [message({ stop_reason: 'schema_enforcement_failed', content: [] })];
  const err = await problem();
  assert.match(err.message, /cut short/);
  assert.ok(err.usd > 0);
});

test('a declined or cut-off reply is never shown', async () => {
  answers = [message({ stop_reason: 'refusal', content: [] })];
  assert.match((await problem()).message, /declined/);
  answers = [message({ stop_reason: 'max_tokens' })];
  assert.match((await problem()).message, /cut short \(max_tokens\)/);
  assert.equal(requests.length, 2);
});

test('says in plain words why Anthropic refused', async () => {
  answers = [error(401, 'authentication_error', `invalid x-api-key ${KEY}`)];
  assert.match((await problem()).message, /didn’t accept the API key/);
  const limit = 'You have reached your specified workspace API usage limits. You will regain access on 2027-02-01 at 00:00 UTC.';
  answers = [error(400, 'invalid_request_error', limit)];
  assert.equal((await problem()).message, `Anthropic refused the question: ${limit}`);
  answers = [error(402, 'billing_error', 'Your credit balance is too low')];
  assert.match((await problem()).message, /credit balance is too low/);
  answers = [error(400, 'invalid_request_error', `Bad ${KEY}`)];
  assert.match((await problem()).message, /Bad sk-ant-…/);
  assert.equal(requests.length, 4);
});

test('a busy service is tried twice, a silent one is given up in time', async () => {
  answers = [error(529, 'overloaded_error', 'Overloaded'), message()];
  assert.equal((await askClaude(question)).json, '{"answer":"Yes."}');
  answers = [error(529, 'overloaded_error', 'Overloaded')];
  assert.match((await problem()).message, /overloaded/);
  answers = [error(429, 'rate_limit_error', 'Slow down')];
  const start = Date.now();
  assert.match((await problem()).message, /limit of the Anthropic account is reached.*Slow down/);
  answers = ['silence'];
  assert.match((await problem({ ms: 300 })).message, /took too long/);
  assert.ok(Date.now() - start < 2000);
});

test('says so when Anthropic can’t be reached', async () => {
  const address = process.env.ANTHROPIC_BASE_URL;
  process.env.ANTHROPIC_BASE_URL = 'http://127.0.0.1:1';
  try {
    assert.match((await problem()).message, /couldn’t be reached/);
  } finally {
    process.env.ANTHROPIC_BASE_URL = address;
  }
});
