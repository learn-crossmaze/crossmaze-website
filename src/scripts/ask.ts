// The "Ask us" buttons (components/Ask.astro, layouts/BaseLayout.astro). The window's own code, ask-panel.ts, is
// fetched when someone reaches for a button, so a page is no heavier for everyone else. Without it, and in browsers
// too old for the window, the buttons are links to the contact page.
const buttons = document.querySelectorAll<HTMLAnchorElement>('[data-ask-open]');
const panel = () => import('./ask-panel');

/** On computers, a window left open on the last page is open on this one too. */
function carryOn() {
  let open: string | null = null;
  try {
    open = sessionStorage.getItem('cm-ask-open');
  } catch {
    // Storage blocked: closed on every new page.
  }
  if (open && matchMedia('(min-width: 761px) and (min-height: 561px)').matches) panel().then((window) => window.carryOn()).catch(() => {});
}

if ('ask' in document.documentElement.dataset && CSS.supports('selector(:modal)')) {
  let opening = false;
  for (const button of buttons) {
    button.setAttribute('role', 'button');
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-expanded', 'false');
    for (const sign of ['pointerenter', 'pointerdown', 'focus']) button.addEventListener(sign, () => void panel().catch(() => {}), { once: true });

    button.addEventListener('click', async (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      // A second tap while the code is on its way.
      if (opening) return;
      opening = true;
      // As it looked when it was tapped: the window may be about to open by itself (carryOn).
      const open = button.getAttribute('aria-expanded') !== 'true';
      try {
        (await panel()).toggle(open);
      } catch {
        location.assign(button.href);
      }
      opening = false;
    });
    button.addEventListener('keydown', (event) => {
      if (event.key !== ' ') return;
      event.preventDefault();
      button.click();
    });
  }

  carryOn();
  // Back to a page the browser kept as it was left.
  addEventListener('pageshow', (event) => event.persisted && carryOn());
}
