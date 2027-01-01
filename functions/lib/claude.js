// The call to Claude, Anthropic's AI, for the website's “Ask us” chat (chat.js), with the website's own API key
// (admin panel → Connections → Claude AI, kept in Firestore at private/claude).
import { setTimeout as later } from 'node:timers/promises';
import { ChatProblem } from './chat.js';

/**
 * The AIs the admin can choose from. Prices are in US dollars per million tokens (Anthropic's list, December
 * 2026), for the estimate in the admin panel; `effort` is how long it may think before it answers.
 */
export const MODELS = {
  opus: { id: 'claude-opus-5-6', effort: 'low', fallback: true, usd: { input: 4, write: 5, read: 0.2, output: 20 } },
  sonnet: { id: 'claude-sonnet-5-6', effort: 'low', fallback: true, usd: { input: 2, write: 2.5, read: 0.1, output: 10 } },
  haiku: { id: 'claude-haiku-5-5', effort: 'medium', fallback: false, usd: { input: 0.1, write: 0.125, read: 0.01, output: 0.5 } },
};

// Thinking counts as output, so this is far more than an answer needs; the length is set in the instructions.
const MAX_TOKENS = 4000;

/** What a reply cost in US dollars, from its token counts. */
export function costOf(usage, { usd }) {
  const count = (n) => (Number.isFinite(n) ? n : 0);
  return (
    (count(usage?.input_tokens) * usd.input +
      count(usage?.cache_creation_input_tokens) * usd.write +
      count(usage?.cache_read_input_tokens) * usd.read +
      count(usage?.output_tokens) * usd.output) /
    1e6
  );
}

/** Anthropic's own words for an error, without anything that looks like a key. */
const reason = (err) => String(err.apiMessage ?? err.message ?? '').replace(/sk-ant-[\w-]+/g, 'sk-ant-…').slice(0, 300);

/** Why Claude couldn't be asked, in words for the admin panel. */
function problemWith(err, sdk) {
  if (err instanceof sdk.APIUserAbortError || err instanceof sdk.APIConnectionTimeoutError) return 'Claude took too long to answer.';
  if (err instanceof sdk.APIConnectionError) return 'Anthropic couldn’t be reached.';
  if (err instanceof sdk.AuthenticationError) return 'Anthropic didn’t accept the API key. Copy it again, or create a new one (Connections → Claude AI).';
  if (err instanceof sdk.RateLimitError) return `Too many questions at once, or a limit of the Anthropic account is reached. Anthropic says: ${reason(err)}`;
  if (err instanceof sdk.InternalServerError) return 'Anthropic is overloaded or has a problem just now. It usually passes within minutes.';
  // The workspace's spend limit, an empty balance, an AI the account may not use…: Anthropic's words say which.
  if (err instanceof sdk.APIError) return `Anthropic refused the question: ${reason(err)}`;
  return `The chat’s code failed: ${reason(err)}`;
}

/**
 * Asks Claude and returns its reply as JSON text, with what it cost. Fallbacks are on for Opus and Sonnet: when
 * the AI declines a question by mistake, Anthropic asks another of its AIs in the same call.
 * @param {{ key: string, model: keyof typeof MODELS, system: string, messages: object[], schema: object, ms: number }} question
 *   ms: how long the visitor waits at most
 * @returns {Promise<{ json: string, usd: number }>}
 */
export async function askClaude({ key, model, system, messages, schema, ms }) {
  // Loaded when it is needed: it is big, and the other functions never use it.
  const sdk = await import('@anthropic-ai/sdk');
  const about = MODELS[model];
  const client = new sdk.Anthropic({ apiKey: key, authToken: null, timeout: 22_000, maxRetries: 0, logLevel: 'off' });
  const signal = AbortSignal.timeout(ms);
  const request = {
    model: about.id,
    max_tokens: MAX_TOKENS,
    output_config: { effort: about.effort, format: { type: 'json_schema', schema } },
    // The rules and the facts are the same for every visitor, and a chat repeats its own beginning: both are read
    // from Anthropic's cache at a fraction of the price when the last question was under five minutes ago.
    system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
    cache_control: { type: 'ephemeral' },
    messages,
    ...(about.fallback && { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }),
  };
  let usd = 0;
  // Asked twice at most: again when a reply doesn't keep to the form (it is paid for but useless) and when Anthropic
  // is overloaded or the line drops. Not at a limit: the wait Anthropic asks for then can outlast the visitor's.
  for (let attempt = 1; ; attempt += 1) {
    let reply;
    try {
      reply = await client.beta.messages.create(request, { signal });
    } catch (err) {
      if (attempt === 2 || !(err instanceof sdk.InternalServerError || err instanceof sdk.APIConnectionError)) throw new ChatProblem(problemWith(err, sdk), usd);
      await later(500);
      continue;
    }
    usd += costOf(reply.usage, about);
    if (reply.stop_reason === 'end_turn') return { json: reply.content.findLast((block) => block.type === 'text')?.text ?? '', usd };
    if (reply.stop_reason === 'refusal') throw new ChatProblem('Claude declined to answer the question.', usd);
    if (reply.stop_reason !== 'schema_enforcement_failed' || attempt === 2) throw new ChatProblem(`Claude’s reply was cut short (${reply.stop_reason}).`, usd);
  }
}
