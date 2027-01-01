import { useEffect, useState } from 'react';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  documentId,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
  type Firestore,
  type FirestoreError,
} from 'firebase/firestore';
import type { SiteContent } from '../../data/content';
import { indiaToday } from '../../greetings/calendar';
import { markChanged, same, useDoc, type WithId } from '../data';
import { pageOf } from './Calls';
import { AIS, tryChat, type Ai, type Tried } from './Claude';
import { Icon } from './fields';
import { ErrorBox, PageHeader, SITE_URL, Spinner, errorText, formatDate, useSession, useToast, useUnsavedWarning } from './ui';

/** The chat's settings (private/chat), read by its service (functions/lib/chat.js) within half a minute. */
interface ChatSettings {
  model: Ai;
  dailyLimit: number;
  extra: string;
}
const DEFAULTS: ChatSettings = { model: 'opus', dailyLimit: 150, extra: '' };
const MAX_DAILY = 2000;
const MAX_EXTRA = 6000;
const MAX_QUESTION = 500;

/** A conversation on the website, written by the chat's service and deleted after 30 days. */
interface Chat {
  updatedAt: Timestamp;
  /** Where it started ("/branch/crossmaze-neotown"). */
  page: string;
  device: string;
  questions: number;
  unanswered: number;
  turns: { q: string; a: string; known: boolean; topic: string; lang: string }[];
}

/** One day of the chat (its id is the date in India): what counts towards the day's limit, what it cost, and how the last answer went. */
interface ChatDay {
  questions?: number;
  usd?: number;
  okAt?: Timestamp;
  errorAt?: Timestamp;
  error?: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_CHATS = 500;
const NO_RULES =
  'What parents asked needs the latest database rules. Run “npx firebase-tools deploy --only firestore,storage,functions” (README, step 3), then reload this page.';

/** The last 30 days' conversations, newest first, and the last month of days, oldest first; both follow along live. */
function useActivity(db: Firestore) {
  const [chats, setChats] = useState<WithId<Chat>[]>();
  const [days, setDays] = useState<WithId<ChatDay>[]>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    const failed = (e: FirestoreError) => setError(e.code === 'permission-denied' ? NO_RULES : errorText(e));
    const since = Timestamp.fromMillis(Date.now() - 30 * DAY_MS);
    const stop = [
      onSnapshot(
        query(collection(db, 'chats'), where('updatedAt', '>=', since), orderBy('updatedAt', 'desc'), limit(MAX_CHATS)),
        (snap) => setChats(snap.docs.map((d) => ({ ...(d.data() as Chat), id: d.id }))),
        failed,
      ),
      // 31 days back reaches the 1st of any month, for this month's cost.
      onSnapshot(
        query(collection(db, 'chatDays'), where(documentId(), '>=', indiaToday(new Date(Date.now() - 31 * DAY_MS)))),
        (snap) => setDays(snap.docs.map((d) => ({ ...(d.data() as ChatDay), id: d.id }))),
        failed,
      ),
    ];
    return () => stop.forEach((fn) => fn());
  }, [db]);
  return { chats, days, error };
}

/**
 * The “Ask us” chat: where the school switches it on, sets what it may cost and say, tries it out, and reads what
 * parents asked (full admins). Its key is under Connections (components/Claude.tsx).
 */
export function ChatPage() {
  const { services } = useSession();
  const site = useDoc<SiteContent>(services.db, 'content/site');
  const claude = useDoc<{ key?: string }>(services.db, 'private/claude');
  const settings = useDoc<Partial<ChatSettings>>(services.db, 'private/chat');
  const { chats, days, error } = useActivity(services.db);

  const problem = site.error ?? claude.error ?? settings.error;
  if (problem) return <ErrorBox>{errorText(problem)}</ErrorBox>;
  if (site.loading || claude.loading || settings.loading) return <Spinner />;

  const saved = { ...DEFAULTS, ...settings.data };
  const hasKey = Boolean(claude.data?.key);
  const last = days?.findLast((d) => d.okAt || d.errorAt);
  const failed = last?.errorAt && (!last.okAt || last.errorAt.toMillis() > last.okAt.toMillis()) ? last : undefined;

  return (
    <div className="chat-page">
      <PageHeader
        title="Ask us chat"
        intro="Parents ask a question on the website, in any language, and an AI answers from what the website says. When it doesn’t know, it says so and offers Call, WhatsApp and Book a visit."
      />
      {!hasKey && (
        <div className="error-box notice">
          <Icon name="CircleAlert" />
          <div>
            The chat has no key yet, so it can’t answer anyone. Add it under <a href="#/connections/claude">Connections → Claude AI</a>.
          </div>
        </div>
      )}
      {failed && (
        <ErrorBox>
          The chat couldn’t answer the last question ({formatDate(failed.errorAt)}): {failed.error}
        </ErrorBox>
      )}
      <ShowCard show={site.data?.chat?.show ?? 'off'} />
      <SettingsCard saved={saved} />
      <TryCard hasKey={hasKey} chosen={saved.model} />
      {error ? (
        <ErrorBox>{error}</ErrorBox>
      ) : !chats || !days ? (
        <Spinner />
      ) : (
        <>
          <Numbers chats={chats} days={days} dailyLimit={saved.dailyLimit} />
          <Asked chats={chats} />
        </>
      )}
    </div>
  );
}

const SHOW = [
  { value: 'off', label: 'Off', text: 'Nobody can use it, and it costs nothing.', saved: 'Switched off: the answers stop within a minute.' },
  { value: 'link', label: 'Only with the private link', text: 'Try it on your phone first; visitors don’t see it.', saved: 'Saved: the private link works within a minute.' },
  { value: 'on', label: 'On', text: 'Every visitor sees the “Ask us” button.', saved: 'Saved. Press Publish to show the button to every visitor.' },
] as const;
const TRY_LINK = `${SITE_URL}/?chat=try`;

/**
 * Who can use the chat (content/site `chat.show`). Pages are built with the button or without it, so that changes
 * with a Publish; the answers and the private link follow the setting by themselves.
 */
function ShowCard({ show }: { show: (typeof SHOW)[number]['value'] }) {
  const { services, email } = useSession();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  useUnsavedWarning(saving);

  const pick = async (choice: (typeof SHOW)[number]) => {
    setSaving(true);
    try {
      await setDoc(doc(services.db, 'content/site'), { chat: { show: choice.value } }, { merge: true });
      await markChanged(services.db, email);
      toast('ok', show === 'on' ? `${choice.saved} Press Publish to take the button off the website.` : choice.saved);
    } catch (e) {
      toast('error', errorText(e));
    } finally {
      setSaving(false);
    }
  };
  const copy = () =>
    navigator.clipboard.writeText(TRY_LINK).then(
      () => toast('ok', 'Link copied.'),
      () => toast('error', 'The link couldn’t be copied. Press and hold it to copy it.'),
    );

  return (
    <section className="card">
      <h2 id="chat-show">On the website{saving && ' (saving…)'}</h2>
      <div className="choices" role="radiogroup" aria-labelledby="chat-show">
        {SHOW.map((choice) => (
          <div key={choice.value} className={`choice ${show === choice.value ? 'on' : ''}`}>
            <label>
              <input type="radio" name="chat-show" value={choice.value} checked={show === choice.value} onChange={() => pick(choice)} />
              <span>
                <b>{choice.label}</b>
                <small>{choice.text}</small>
              </span>
            </label>
            {choice.value === 'link' && show === 'link' && (
              <p className="choice__link">
                <a href={TRY_LINK} target="_blank" rel="noopener">
                  {TRY_LINK}
                </a>
                <button type="button" className="btn btn-light btn-sm" onClick={copy}>
                  <Icon name="Copy" size={16} /> Copy
                </button>
              </p>
            )}
          </div>
        ))}
      </div>
      <p className="help">
        The button appears on the website, or goes from it, with the next <b>Publish</b>. Switching the chat off stops its answers within a minute,
        even before you publish.
      </p>
    </section>
  );
}

const AI_NOTES: Record<Ai, string> = {
  opus: 'the most capable (recommended)',
  sonnet: 'about half the cost of Opus',
  haiku: 'the cheapest, about one fortieth of Opus',
};
const ALL_AIS = Object.keys(AIS) as Ai[];

/** What was changed but not saved yet: still there after a look at another page of the panel. */
let unsaved: Partial<ChatSettings> = {};

function SettingsCard({ saved }: { saved: ChatSettings }) {
  const { services } = useSession();
  const toast = useToast();
  // Only what was changed here, so the rest follows what is stored.
  const [changes, setChanges] = useState(unsaved);
  const [saving, setSaving] = useState(false);
  const draft = { ...saved, ...changes };
  const dirty = !same(draft, saved);
  const change = (next: Partial<ChatSettings>) => setChanges((unsaved = { ...unsaved, ...next }));
  useUnsavedWarning(dirty || saving);

  const save = async () => {
    const { model, dailyLimit } = draft;
    const extra = draft.extra.trim();
    if (!Number.isInteger(dailyLimit) || dailyLimit < 1 || dailyLimit > MAX_DAILY) return toast('error', `Questions a day must be a whole number from 1 to ${MAX_DAILY}.`);
    if (extra.length > MAX_EXTRA) return toast('error', `Extra facts can have ${MAX_EXTRA} characters at most. Make them shorter, then save.`);
    setSaving(true);
    try {
      await setDoc(doc(services.db, 'private/chat'), { model, dailyLimit, extra });
      // What was typed in the meantime stays, not saved yet.
      setChanges((unsaved = Object.fromEntries(Object.entries(unsaved).filter(([key, value]) => value !== draft[key as keyof ChatSettings]))));
      toast('ok', 'Saved. The chat works with it within a minute.');
    } catch (e) {
      toast('error', errorText(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card">
      <h2>Settings</h2>
      <div className="field-row">
        <div className="field">
          <label htmlFor="chat-limit">Questions a day</label>
          <input
            id="chat-limit"
            type="number"
            min={1}
            max={MAX_DAILY}
            value={Number.isNaN(draft.dailyLimit) ? '' : draft.dailyLimit}
            onChange={(e) => change({ dailyLimit: e.target.valueAsNumber })}
          />
          <p className="help">For the whole school. When it is reached, the chat says so and offers Call, WhatsApp and Book a visit. It resets at midnight.</p>
        </div>
        <div className="field">
          <label htmlFor="chat-ai">Which AI answers</label>
          <select id="chat-ai" value={draft.model} onChange={(e) => change({ model: e.target.value as Ai })}>
            {ALL_AIS.map((ai) => (
              <option key={ai} value={ai}>{`${AIS[ai]}: ${AI_NOTES[ai]}`}</option>
            ))}
          </select>
          <p className="help">You can compare their answers below, under “Try it”.</p>
        </div>
      </div>
      <div className="field">
        <label htmlFor="chat-extra">Extra facts</label>
        <textarea
          id="chat-extra"
          rows={10}
          value={draft.extra}
          placeholder={'For example:\nAdmissions for the next school year open on [date].\nThe centres are closed on [dates].'}
          onChange={(e) => change({ extra: e.target.value })}
        />
        <p className={`help ${draft.extra.length > MAX_EXTRA - 300 ? 'length--over' : ''}`}>
          {draft.extra.length} of {MAX_EXTRA} characters
        </p>
        <p className="help">
          Things parents ask that aren’t on the website, such as fees, holidays or admission dates. The chat tells them to parents as you write them,
          so only write what everyone may know, and amounts in full (₹45,000, not 45k). Changes work within a minute, without Publish.
        </p>
      </div>
      <div className="card-actions">
        <button className="btn" onClick={save} disabled={saving || !dirty}>
          <Icon name="Save" /> {saving ? 'Saving…' : 'Save'}
        </button>
        {dirty && <span className="muted">Not saved yet</span>}
      </div>
    </section>
  );
}

const EXAMPLES = [
  { text: 'What are the fees?' },
  { text: 'My son was born on 14 August 2023. Which class is right for him?' },
  { text: 'Do you pick up children from other schools?' },
  { text: 'क्या आप ट्रांसपोर्ट देते हैं?', lang: 'hi' },
  { text: 'ನಿಮ್ಮ ಡೇ ಕೇರ್ ಸಮಯ ಏನು?', lang: 'kn' },
  { text: 'Is there CCTV I can watch?' },
];
/** Small amounts with enough decimals to compare them: $0.0132, $0.000331. */
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumSignificantDigits: 3 });

/** Asks the chat a question, as a parent would, and shows each AI's answer with what it took. */
function TryCard({ hasKey, chosen }: { hasKey: boolean; chosen: Ai }) {
  const { services } = useSession();
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState<{ question: string; results: Tried[]; error?: string }>();

  const ask = async (models?: Ai[]) => {
    const asked = question.trim();
    setBusy(true);
    setTried(undefined);
    try {
      setTried({ question: asked, results: await tryChat(services, asked, models) });
    } catch (e) {
      setTried({ question: asked, results: [], error: errorText(e) });
    } finally {
      setBusy(false);
    }
  };
  const blocked = busy || !hasKey || !question.trim();

  return (
    <section className="card">
      <h2>Try it</h2>
      <div className="field">
        <label htmlFor="chat-question">Ask as a parent would</label>
        <textarea id="chat-question" rows={2} maxLength={MAX_QUESTION} value={question} placeholder="Type a question, or pick one below" onChange={(e) => setQuestion(e.target.value)} />
      </div>
      <div className="chat-examples">
        {EXAMPLES.map((e) => (
          <button key={e.text} type="button" lang={e.lang} onClick={() => setQuestion(e.text)}>
            {e.text}
          </button>
        ))}
      </div>
      <div className="card-actions">
        <button className="btn" onClick={() => ask()} disabled={blocked}>
          <Icon name="Send" /> Ask
        </button>
        <button className="btn btn-light" onClick={() => ask(ALL_AIS)} disabled={blocked}>
          Ask all three AIs
        </button>
      </div>
      <p className="help">
        {hasKey
          ? `“Ask” uses the AI saved above (${AIS[chosen]}), also while the chat is off. Trying it uses the school’s Claude credit, a few rupees at most.`
          : 'This works once the key is saved (Connections → Claude AI).'}
      </p>
      <div aria-live="polite">
        {busy && <Spinner label="Asking… it takes a few seconds." />}
        {tried && (
          <>
            <p className="chat-tried">“{tried.question}”</p>
            {tried.error && <div className="test-result bad">{tried.error}</div>}
            <div className="chat-answers">
              {tried.results.map((r) => (
                <article key={r.model}>
                  <h3>
                    {AIS[r.model]}
                    {r.ok && !r.known && <span className="chip chip-pending">Didn’t know</span>}
                  </h3>
                  {r.ok ? (
                    <>
                      <p lang={r.lang}>{r.answer}</p>
                      <p className="help">
                        {r.seconds.toFixed(1)} seconds · {dollars.format(r.usd)}
                      </p>
                    </>
                  ) : (
                    <p className="error-text">{r.error}</p>
                  )}
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

const sum = (values: (number | undefined)[]) => values.reduce<number>((total, v) => total + (v ?? 0), 0);

function Numbers({ chats, days, dailyLimit }: { chats: Chat[]; days: WithId<ChatDay>[]; dailyLimit: number }) {
  const today = indiaToday();
  const asked = sum(chats.map((c) => c.questions));
  const unanswered = sum(chats.map((c) => c.unanswered));
  const askedToday = days.find((d) => d.id === today)?.questions ?? 0;
  const cost = sum(days.filter((d) => d.id.startsWith(today.slice(0, 7))).map((d) => d.usd));
  return (
    <section>
      <h2 className="section-title">Last 30 days</h2>
      <div className="stat-row">
        <div className="card stat">
          <span className="stat-value">{asked}</span>
          <span>questions asked</span>
        </div>
        <div className="card stat">
          <span className="stat-value">{unanswered}</span>
          <span>not answered ({asked ? Math.round((unanswered / asked) * 100) : 0}%)</span>
        </div>
        <div className="card stat">
          <span className={`stat-value ${askedToday >= dailyLimit ? 'warn' : ''}`}>{askedToday}</span>
          <span>questions today (of&nbsp;{dailyLimit})</span>
        </div>
        <div className="card stat">
          <span className="stat-value">{cost > 0 && cost < 0.01 ? '<$0.01' : `$${cost.toFixed(2)}`}</span>
          <span>estimated cost this month</span>
        </div>
      </div>
      <p className="muted small">
        {chats.length >= MAX_CHATS && `The first two numbers are for the latest ${MAX_CHATS} conversations. `}
        The cost is an estimate, with the questions tried here included. The exact bill is on{' '}
        <a href="https://platform.claude.com/" target="_blank" rel="noopener">
          Anthropic’s own page
        </a>
        .
      </p>
    </section>
  );
}

const topicName = (topic: string) => topic.charAt(0).toUpperCase() + topic.slice(1);

/** What parents asked, newest first, with the questions the chat couldn't answer marked. */
function Asked({ chats }: { chats: WithId<Chat>[] }) {
  const { services } = useSession();
  const toast = useToast();
  const [show, setShow] = useState<'all' | 'unanswered'>('all');
  const [topic, setTopic] = useState('');

  const wanted = (t: { known: boolean }) => show === 'all' || !t.known;
  // Each topic with how many of the questions are about it, the most first.
  const counts = new Map<string, number>();
  for (const t of chats.flatMap((c) => c.turns)) counts.set(t.topic, (counts.get(t.topic) ?? 0) + Number(wanted(t)));
  const topics = [...counts].sort((a, b) => b[1] - a[1]);
  // A topic goes from the list with its last conversation.
  const chosen = counts.has(topic) ? topic : '';
  const shown = chats.filter((c) => c.turns.some((t) => wanted(t) && (!chosen || t.topic === chosen)));

  const remove = async (id: string) => {
    if (!confirm('Delete this conversation? This can’t be undone.')) return;
    try {
      await deleteDoc(doc(services.db, 'chats', id));
    } catch (e) {
      toast('error', errorText(e));
    }
  };

  return (
    <section>
      <h2 className="section-title">What parents asked</h2>
      <p className="muted chat-note">
        The questions marked “Not answered” are the useful part: what parents often ask can be added under Extra facts, above. Conversations are
        deleted by themselves after 30 days. Phone numbers and email addresses are taken out where the chat recognises them.
      </p>
      <div className="filters">
        <div className="segmented" role="group" aria-label="Show">
          {(['all', 'unanswered'] as const).map((s) => (
            <button key={s} className={show === s ? 'on' : ''} aria-pressed={show === s} onClick={() => setShow(s)}>
              {s === 'all' ? 'All' : 'Not answered'}
            </button>
          ))}
        </div>
        <select aria-label="Topic" value={chosen} onChange={(e) => setTopic(e.target.value)}>
          <option value="">All topics</option>
          {topics.map(([name, count]) => (
            <option key={name} value={name}>{`${topicName(name)} (${count})`}</option>
          ))}
        </select>
      </div>
      {shown.length === 0 ? (
        <div className="card empty">{chats.length ? 'No conversations like that in the last 30 days.' : 'No questions yet. They show here as soon as parents use the chat.'}</div>
      ) : (
        <ul className="chat-list">
          {shown.map((c) => (
            <li key={c.id} className="card">
              <div className="chat-list__head">
                <p>
                  {[formatDate(c.updatedAt), pageOf(c), c.device].filter(Boolean).join(' · ')}
                  {[...new Set(c.turns.map((t) => t.topic))].map((t) => (
                    <span key={t} className="chip">
                      {topicName(t)}
                    </span>
                  ))}
                </p>
                <button type="button" className="icon-btn danger" title="Delete" aria-label="Delete this conversation" onClick={() => remove(c.id)}>
                  <Icon name="Trash2" size={16} />
                </button>
              </div>
              {c.turns.map((t, i) => (
                <div key={i} className="chat-turn">
                  <p className="chat-turn__q">
                    <span lang={t.lang}>{t.q}</span> {!t.known && <span className="chip chip-pending">Not answered</span>}
                  </p>
                  <Answer text={t.a} lang={t.lang} />
                </div>
              ))}
            </li>
          ))}
        </ul>
      )}
      {chats.length >= MAX_CHATS && <p className="muted small">Showing the latest {MAX_CHATS} conversations.</p>}
    </section>
  );
}

/** About this many characters of an answer show until it is opened, so the list stays easy to look through. */
const FOLD = 180;

function Answer({ text, lang }: { text: string; lang: string }) {
  const [open, setOpen] = useState(false);
  const line = text.replace(/\s+/g, ' ');
  if (line.length <= FOLD + 40) return <p className="chat-turn__a" lang={lang}>{text}</p>;
  return (
    <p className="chat-turn__a">
      <span lang={lang}>{open ? text : `${line.slice(0, FOLD).replace(/ [^ ]*$/, '')}…`}</span>{' '}
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Show less' : 'Show all'}
      </button>
    </p>
  );
}
