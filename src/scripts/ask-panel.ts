// The "Ask us" window (components/Ask.astro): sends the questions to the chat's service (functions/index.js, "ask"),
// shows the answers and keeps the conversation for the rest of the visit. ask.ts fetches it when it is first needed.

interface Centre {
  slug: string;
  name: string;
}

/** What a bubble says and the buttons it has: all it takes to draw it again on the next page. */
interface Bubble {
  text: string;
  /** The visitor's own words. */
  mine?: boolean;
  lang?: string;
  /** "Try again". */
  again?: boolean;
  page?: { path: string; title: string };
  /** Call, WhatsApp and Book a visit: for this centre, or for whichever the visitor picks. */
  contact?: boolean;
  centre?: Centre;
  visit?: string;
}

interface Talk {
  /** The service's name for this conversation. */
  id?: string;
  bubbles: Bubble[];
  /** No more questions until it is started again. */
  full?: boolean;
  /** Typed, but not sent yet. */
  draft: string;
}

/** The service's answers (GET: ready; POST: the rest). */
interface Reply {
  ok?: boolean;
  ready?: boolean;
  reason?: string;
  chat?: string;
  answer?: string;
  lang?: string;
  contact?: boolean;
  centre?: Centre | null;
  visit?: string;
  page?: { path: string; title: string } | null;
  left?: number;
}

const RESTING = 'The chat is resting just now. Our team is happy to help:';
const PROBLEMS: Record<string, string> = {
  visitor: 'You’ve asked a lot of questions in a short time. Please try again in a while, or talk to our team:',
  limit: 'I’ve answered all the questions I can today. Our team is happy to help:',
  off: RESTING,
};
const SORRY = 'Sorry, I couldn’t answer just now. Please try again, or talk to our team:';
const FULL = 'That’s all I can answer in one chat. You can start again, or talk to our team.';

const dialog = document.querySelector<HTMLDialogElement>('dialog.ask')!;
const log = dialog.querySelector<HTMLElement>('[data-ask-log]')!;
const field = dialog.querySelector('textarea')!;
const sendButton = dialog.querySelector<HTMLButtonElement>('[type="submit"]')!;
const restart = dialog.querySelector<HTMLButtonElement>('[data-ask-restart]')!;
const copies = dialog.querySelector('template')!.content;
const buttons = document.querySelectorAll<HTMLElement>('[data-ask-open]');

/** The centre whose page this is. */
const here: Centre | undefined = dialog.dataset.centre && JSON.parse(dialog.dataset.centre);
// Where the phones' bar is, the window takes the whole screen (the same sizes as in BaseLayout.astro).
const phone = matchMedia('(max-width: 760px) and (min-height: 481px)');
/** Where a field that gets the cursor brings up a keyboard, which would cover half of what there is to read. */
const keyboardPops = () => phone.matches || matchMedia('(pointer: coarse)').matches;

let talk: Talk = { bubbles: [], draft: '' };
/** The question being answered, if any. */
let waiting: object | undefined;
/** This page has asked the service whether the chat is open. */
let checked = false;
/** The service has said that it takes no questions for now. */
let resting = false;
/** Says so when nothing was asked. It isn't part of the conversation: every page asks for itself. */
let note: HTMLElement | undefined;

// ---------- Kept for the visit

function keep(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Storage blocked: the conversation ends with the page.
  }
}

function kept(): Talk | undefined {
  try {
    const saved = JSON.parse(sessionStorage.getItem('cm-ask') ?? 'null');
    if (Array.isArray(saved?.bubbles)) return saved;
  } catch {
    // Storage blocked, or nothing usable in it.
  }
  return undefined;
}

/** After every change: what can be used now, the height of the field, and the copy for the next page. */
function settle() {
  field.disabled = resting || Boolean(talk.full);
  // A question has a letter or a number in it: the service turns away a lone "?" or a thumbs up.
  sendButton.disabled = field.disabled || Boolean(waiting) || !/[\p{L}\p{N}]/u.test(field.value);
  restart.hidden = !talk.bubbles.some((bubble) => bubble.mine);
  field.style.height = '';
  field.style.height = `${field.scrollHeight}px`;
  talk.draft = field.value;
  keep('cm-ask', JSON.stringify(talk));
}

// ---------- The conversation on screen

const copy = (kind: 'mine' | 'answer' | 'writing') => copies.querySelector(`.ask__bubble--${kind}`)!.cloneNode(true) as HTMLElement;

/** Call or WhatsApp for one centre: its own link, as in the list of centres (if it is in there). */
function reach(button: HTMLAnchorElement, list: 'call-picker' | 'whatsapp-picker', centre: Centre) {
  const link = document.querySelector(`#${list} li[data-slug="${CSS.escape(centre.slug)}"] a`);
  if (!link) return;
  button.removeAttribute(`data-${list}`);
  for (const name of ['href', 'data-branch', 'target', 'rel']) {
    const value = link.getAttribute(name);
    if (value) button.setAttribute(name, value);
  }
  button.querySelector('span')!.append(` ${centre.name}`);
}

/** Draws a bubble. Its words go in as text, never as HTML. */
function draw({ text, mine, lang, again, page, contact, centre, visit }: Bubble) {
  const bubble = copy(mine ? 'mine' : 'answer');
  const words = bubble.querySelector('p')!;
  words.textContent = text;
  if (lang) words.lang = lang;
  if (!mine) {
    const button = (name: string) => bubble.querySelector<HTMLAnchorElement>(`[data-${name}]`)!;
    if (!again) button('ask-again').remove();
    if (page) {
      button('ask-page').href = page.path;
      button('ask-page').querySelector('span')!.textContent = page.title;
    } else {
      button('ask-page').remove();
    }
    if (contact) {
      // On the contact page it stays with the form there (#enquire): another address would load the page again and empty it.
      if (visit && location.pathname !== '/contact') button('ask-visit').href = visit;
      if (centre) {
        reach(button('call-picker'), 'call-picker', centre);
        reach(button('whatsapp-picker'), 'whatsapp-picker', centre);
      }
    } else {
      for (const name of ['call-picker', 'whatsapp-picker', 'ask-visit']) button(name).remove();
    }
    const row = bubble.querySelector('.ask__row')!;
    if (!row.children.length) row.remove();
  }
  log.append(bubble);
  return bubble;
}

function add(bubble: Bubble) {
  talk.bubbles.push(bubble);
  return draw(bubble);
}

/** Moves the conversation to a bubble: to its beginning, when all of it doesn't fit. */
function reveal(bubble: HTMLElement) {
  log.scrollTo({ top: bubble.offsetTop - 12, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

/** Shows another conversation in place of the one on screen: the last page's, or a new one. */
function show(other: Talk) {
  talk = other;
  waiting = undefined;
  // Whether the chat still rests is asked anew (check).
  if (resting) checked = resting = false;
  while (log.children.length > 1) log.lastElementChild!.remove();
  talk.bubbles.forEach(draw);
  field.value = talk.draft;
  settle();
}

/** After a question the cursor is in the field for the next one, except where the keyboard would cover the answer. */
const cursor = () => (keyboardPops() ? field.blur() : field.focus({ preventScroll: true }));

// ---------- Questions and answers

/** What the service says: nothing when it can't be reached, takes too long or sends something else, like a web page. */
async function call(seconds: number, init?: RequestInit): Promise<Reply | undefined> {
  const stop = new AbortController();
  setTimeout(() => stop.abort(), seconds * 1000);
  try {
    const reply = await fetch('/api/ask', { ...init, signal: stop.signal, cache: 'no-store' });
    // The website can be published before its functions are: then there is no service yet. (Firebase Hosting lets
    // browsers keep that answer for ten minutes, hence no-store: the chat opens as soon as the service is there.)
    return reply.status === 404 ? { ok: false, ready: false, reason: 'off' } : await reply.json();
  } catch {
    return undefined;
  }
}

/** Only to a page of this website. */
const ownPath = (path: unknown): path is string => typeof path === 'string' && /^\/(?!\/)[^\s\\]*$/.test(path);

/** Sends a question and shows the answer. `again`: it is on screen already. */
async function ask(question: string, again = false) {
  note?.remove();
  if (!again) add({ text: question, mine: true });
  const writing = copy('writing');
  log.append(writing);
  const asking = (waiting = {});
  settle();
  reveal(writing);

  const reply = await call(55, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, chat: talk.id, page: location.pathname }),
  });
  // Started again, or gone on with on another page, in the meantime.
  if (waiting !== asking) return;
  waiting = undefined;
  writing.remove();
  resting = reply?.reason === 'limit' || reply?.reason === 'off';

  let answer: HTMLElement;
  if (reply?.ok && reply.answer) {
    const { page, visit } = reply;
    talk.id = reply.chat;
    talk.full = reply.left === 0;
    answer = add({
      text: reply.answer,
      lang: reply.lang,
      page: page && ownPath(page.path) ? page : undefined,
      contact: reply.contact,
      centre: reply.centre ?? here,
      visit: ownPath(visit) ? visit : undefined,
    });
    if (talk.full) add({ text: FULL, contact: !reply.contact, centre: here });
  } else {
    const problem = PROBLEMS[reply?.reason ?? ''];
    answer = add({ text: problem ?? SORRY, again: !problem, contact: true, centre: here });
    // For when they may ask again.
    if (reply?.reason === 'visitor') field.value ||= question;
  }
  settle();
  reveal(answer);
}

function send() {
  if (sendButton.disabled) return;
  const question = field.value.trim();
  field.value = '';
  void ask(question);
  cursor();
}

/** Asks the question that the last page didn't wait for. */
function catchUp() {
  const last = talk.bubbles.at(-1);
  if (last?.mine && !waiting) void ask(last.text, true);
}

/**
 * Is the chat open? Asked once per page, and every time the window is opened while the chat rests. (This also wakes the
 * service up, so the first answer comes sooner.)
 */
async function check() {
  if (checked && !resting) return;
  checked = true;
  const reply = await call(8);
  if (waiting || typeof reply?.ready !== 'boolean') return;
  resting = !reply.ready;
  const wasOff = field.disabled;
  // The last answer may have said so already.
  const said = [RESTING, PROBLEMS.limit].includes(talk.bubbles.at(-1)?.text ?? '');
  if (resting && !said && !note?.isConnected) {
    const fresh = (note = draw({ text: RESTING, contact: true, centre: here }));
    // It comes where the suggestions were: not for a tap that was meant for them.
    fresh.style.pointerEvents = 'none';
    setTimeout(() => (fresh.style.pointerEvents = ''), 500);
    reveal(fresh);
  }
  if (!resting) {
    note?.remove();
    // The question it couldn't take then is asked now.
    if (said) {
      talk.bubbles.pop();
      log.lastElementChild!.remove();
    }
  }
  settle();
  if (resting) return;
  // Opened while the field was off, the window has the cursor on its cross: a space would close it.
  if (wasOff && document.activeElement?.matches('[data-ask-close]') && !keyboardPops()) field.focus({ preventScroll: true });
  if (dialog.open) catchUp();
}

// ---------- The window

function opened() {
  for (const button of buttons) button.setAttribute('aria-expanded', 'true');
  keep('cm-ask-open', '1');
  settle();
  catchUp();
  void check();
}

/** What the "Ask us" buttons do. On computers the page beside the window stays usable; on phones there is no room. */
export function toggle(open: boolean) {
  if (!open) return dialog.close();
  if (!dialog.open) {
    if (phone.matches) dialog.showModal();
    else dialog.show();
    opened();
  }
  if (!keyboardPops()) field.focus({ preventScroll: true });
}

/** Open on the next page as on the last: without taking the cursor, and without rising again. */
export function carryOn() {
  if (dialog.open) return;
  dialog.open = true;
  for (const animation of dialog.getAnimations()) animation.finish();
  opened();
}

/** A link was followed: the page it leads to gets the focus, not the button. */
let leaving = false;
dialog.addEventListener('close', () => {
  // Unless the keyboard is on the page by now: it stays there.
  const at = document.activeElement;
  const back = !leaving && (!at || at === document.body || dialog.contains(at));
  for (const button of buttons) {
    button.setAttribute('aria-expanded', 'false');
    // Only the one on screen takes it.
    if (back) button.focus({ preventScroll: true });
  }
  leaving = false;
  keep('cm-ask-open', '');
});

dialog.addEventListener('click', (event) => {
  const target = event.target as Element;
  const suggestion = target.closest<HTMLElement>('[data-ask-say]');
  const link = target.closest('a');
  if (suggestion) {
    void ask(suggestion.dataset.askSay!);
    cursor();
  } else if (target.closest('[data-ask-again]')) {
    talk.bubbles.pop();
    log.lastElementChild!.remove();
    void ask(talk.bubbles.at(-1)!.text, true);
    cursor();
  } else if (target.closest('[data-ask-restart]')) {
    // A chat can be full by the time the next question is typed: it goes along into the new one.
    show({ bubbles: [], draft: talk.full ? field.value : '' });
    void check();
    cursor();
  } else if (link) {
    // Out of the way of the form it leads to; on phones, of every place on this page. (WhatsApp opens the list of centres.)
    const samePage = link.pathname === location.pathname && link.search === location.search && !link.matches('[data-whatsapp-picker]');
    if (link.matches('[data-ask-visit]') || (samePage && dialog.matches(':modal'))) {
      leaving = true;
      dialog.close();
      // Now: the next page can be there before the browser says that the window has closed.
      keep('cm-ask-open', '');
    }
  } else if (target.closest('[data-ask-close]')) {
    dialog.close();
  } else if (target === dialog && dialog.matches(':modal')) {
    // Beside the window (the spaces between its parts are the dialog's own, too).
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  }
});

// The browser does this for phones, where the window is modal. Here it may be meant for another pop-up or for the menu.
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || event.isComposing || !dialog.open || document.querySelector('dialog:modal')) return;
  if (!document.activeElement?.closest('.site-header')) dialog.close();
});

// Out of the way of the page's own fields, which the window may lie over.
document.addEventListener('focusin', (event) => {
  if (dialog.open && (event.target as Element).matches('input, select, textarea:not(.ask__field)')) dialog.close();
});

field.addEventListener('input', settle);
field.addEventListener('keydown', (event) => {
  // 229: the Enter that only finishes a word, on keyboards for Hindi, Kannada and others. (Not isComposing: on Android
  // the last word is still open when someone taps "Send" on the keyboard.)
  if (event.key !== 'Enter' || event.shiftKey || event.keyCode === 229) return;
  event.preventDefault();
  send();
});
dialog.querySelector('form')!.addEventListener('submit', (event) => {
  event.preventDefault();
  send();
});

// The newest message stays in view when the window gets lower, or the field higher.
let atEnd = true;
log.addEventListener('scroll', () => (atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 24));
new ResizeObserver(() => {
  if (atEnd) log.scrollTop = log.scrollHeight;
}).observe(log);

// A phone's keyboard covers the page without making it smaller: fit the window into the part that still shows.
const view = window.visualViewport;
function fit() {
  const typing = view!.scale < 1.05 && document.documentElement.clientHeight - view!.height > 120 && dialog.contains(document.activeElement);
  dialog.toggleAttribute('data-typing', typing);
  dialog.style.setProperty('--seen-top', `${view!.offsetTop}px`);
  dialog.style.setProperty('--seen-height', `${view!.height}px`);
}
view?.addEventListener('resize', fit);
view?.addEventListener('scroll', fit);

// Back to a page the browser kept as it was left: the conversation may have gone on since.
addEventListener('pageshow', (event) => {
  const last = event.persisted && kept();
  if (!last) return;
  show(last);
  if (!dialog.open) return;
  catchUp();
  void check();
});

show(kept() ?? talk);
