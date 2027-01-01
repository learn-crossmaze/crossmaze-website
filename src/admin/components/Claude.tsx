import { useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useDoc } from '../data';
import type { FirebaseServices } from '../firebase';
import { Icon } from './fields';
import { ErrorBox, PageHeader, Spinner, errorText, useSession, useToast } from './ui';

/** The AIs that can write the “Ask us” chat's answers, by the names its service uses (functions/lib/chat.js). */
export const AIS = { opus: 'Claude Opus 5.6', sonnet: 'Claude Sonnet 5.6', haiku: 'Claude Haiku 5.5' };
export type Ai = keyof typeof AIS;

/** One AI's answer to a question tried from the admin panel. */
export interface Tried {
  model: Ai;
  ok: boolean;
  answer?: string;
  lang?: string;
  /** False when the AI said it doesn't know. */
  known?: boolean;
  seconds: number;
  /** An estimate in US dollars. */
  usd: number;
  error?: string;
}

/** Asks the chat a question from the admin panel, even while it is off: the AI chosen in its settings, or each of `models`. */
export async function tryChat(services: FirebaseServices, question: string, models?: Ai[]) {
  try {
    const ask = httpsCallable<{ question: string; models?: Ai[] }, { results: Tried[] }>(services.functions, 'tryChat');
    return (await ask(models ? { question, models } : { question })).data.results;
  } catch (e) {
    // No words of its own: the service took too long, or isn't there yet (the browser only sees a failed request).
    if (/^functions\/(internal|not-found|deadline-exceeded)$/.test((e as { code?: string }).code ?? ''))
      throw new Error('The chat’s service didn’t answer. Try again in a minute. If it has never worked, whoever looks after the website can switch it on (README, “Ask us chat”).');
    throw e;
  }
}

/** The website's own Claude key (private/claude; only admins can read it), which the chat's service uses. */
export function ClaudePage() {
  const { services } = useSession();
  const toast = useToast();
  const { data, loading, error } = useDoc<{ key?: string }>(services.db, 'private/claude');
  const saved = data?.key ?? '';
  const [draft, setDraft] = useState<string>();
  const [reveal, setReveal] = useState(false);
  const [busy, setBusy] = useState<'save' | 'test' | null>(null);
  const [test, setTest] = useState<Partial<Tried>>();
  // A key copied from an email or a chat can bring spaces and line breaks along.
  const key = (draft ?? saved).replace(/\s+/g, '');
  const dirty = key !== saved;

  const save = async () => {
    if (key && !key.startsWith('sk-ant-')) return toast('error', 'That doesn’t look like a Claude key: they start with sk-ant-. Copy it again from Anthropic’s page (step 4).');
    if (!key && !confirm('Remove the key? The “Ask us” chat stops answering until you save a new one.')) return;
    setBusy('save');
    try {
      await setDoc(doc(services.db, 'private/claude'), { key });
      setDraft(undefined);
      setTest(undefined);
      toast('ok', key ? 'Saved. Press Test to check that it works.' : 'Key removed. The “Ask us” chat no longer answers.');
    } catch (e) {
      toast('error', errorText(e));
    } finally {
      setBusy(null);
    }
  };

  const runTest = async () => {
    setBusy('test');
    setTest(undefined);
    try {
      setTest((await tryChat(services, 'Which classes do you have?'))[0]);
    } catch (e) {
      setTest({ ok: false, error: errorText(e) });
    } finally {
      setBusy(null);
    }
  };

  if (error) return <ErrorBox>{errorText(error)}</ErrorBox>;
  if (loading) return <Spinner />;

  return (
    <>
      <PageHeader
        title="Claude AI"
        intro={
          <>
            Claude, an AI from Anthropic, writes the answers of the website’s “Ask us” chat. It needs a key from the school’s own Anthropic
            account, which pays for the answers. Everything else about the chat is on <a href="#/chat">Ask us chat</a>.
          </>
        }
        actions={
          <>
            <button className="btn btn-light" onClick={runTest} disabled={busy !== null || dirty || !saved}>
              <Icon name="Send" /> {busy === 'test' ? 'Testing…' : 'Test'}
            </button>
            <button className="btn" onClick={save} disabled={busy !== null || !dirty}>
              <Icon name="Save" /> {busy === 'save' ? 'Saving…' : 'Save'}
            </button>
          </>
        }
      />
      <div className="detail-grid">
        <div className="card">
          <p className="maps-key-status">
            <Icon name={saved ? 'CircleCheck' : 'CircleAlert'} /> {saved ? 'A key is saved.' : 'No key yet, so the chat can’t answer.'}
          </p>
          <div className="field">
            <label htmlFor="claude-key">API key</label>
            <div className="input-with-btn">
              <input
                id="claude-key"
                type={reveal ? 'text' : 'password'}
                autoComplete="off"
                placeholder="sk-ant-…"
                value={draft ?? saved}
                onChange={(e) => setDraft(e.target.value)}
              />
              <button type="button" className="icon-btn" aria-label={reveal ? 'Hide API key' : 'Show API key'} onClick={() => setReveal(!reveal)}>
                <Icon name={reveal ? 'EyeOff' : 'Eye'} />
              </button>
            </div>
            <p className="help">The website’s own key from the school’s Anthropic account. Only admins can see this. It is never sent to website visitors.</p>
            {saved && <p className="help">To remove the key, empty the box and press Save. The chat then stops answering.</p>}
          </div>
          {dirty && key && <p className="muted">Save first, then test.</p>}
          {test && (
            <div className={`test-result ${test.ok ? 'ok' : 'bad'}`} role="status">
              <strong>{test.ok ? `It works. Claude answered in ${test.seconds?.toFixed(1)} seconds:` : (test.error ?? 'The test failed.')}</strong>
              {test.ok && <p lang={test.lang}>{test.answer}</p>}
            </div>
          )}
        </div>
        <div className="card">
          <h3>How to get the key</h3>
          <ol className="maps-key-steps">
            <li>Sign in to platform.claude.com with the school’s Anthropic account (you need to be an admin of it).</li>
            <li>
              <ConsoleLink path="/settings/workspaces">Settings → Workspaces</ConsoleLink> → <b>Create workspace</b>, and name it “Crossmaze website”.
            </li>
            <li>
              <ConsoleLink path="/spending/spend-limits">Spend limits</ConsoleLink> → under <b>Workspace limits</b> choose “Crossmaze website” →{' '}
              <b>Set limit</b> next to Monthly spend limit, e.g. $50. When it is reached, the chat rests until the next month and parents still get
              Call, WhatsApp and Book a visit.
            </li>
            <li>
              <ConsoleLink path="/keys/api-keys">API keys</ConsoleLink> → <b>Create key</b> (if it first offers other ways to connect, choose{' '}
              <b>Somewhere else</b>): name “Crossmaze website”, Expires “Never”, Linked account: your own name, Scope: the “Crossmaze website”
              workspace. Copy the key: Anthropic shows it only once.
            </li>
            <li>
              Paste it here, press <b>Save</b>, then <b>Test</b>.
            </li>
          </ol>
          <p className="muted">
            LITMUS has its own key, so the costs stay apart and each can be stopped alone. Both are paid from the same Anthropic account: when its
            credit, or a monthly limit set for the whole account, is used up, both stop.
          </p>
        </div>
      </div>
    </>
  );
}

const ConsoleLink = ({ path, children }: { path: string; children: string }) => (
  <a href={`https://platform.claude.com${path}`} target="_blank" rel="noopener">
    {children}
  </a>
);
