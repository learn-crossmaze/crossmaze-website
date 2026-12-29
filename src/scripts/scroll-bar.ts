// The width of the window's scroll bar (0 on phones and most Macs, where it lies over the page). While a pop-up or the
// menu is open the page behind it can't scroll and its scroll bar goes: global.css keeps this much room free on the
// right, so nothing jumps sideways.
const root = document.documentElement;
const measure = () => {
  if (document.body.classList.contains('no-scroll') || document.querySelector('dialog[open]')) return;
  root.style.setProperty('--scroll-bar', `${innerWidth - root.clientWidth}px`);
};
measure();
addEventListener('resize', measure);

export {};
