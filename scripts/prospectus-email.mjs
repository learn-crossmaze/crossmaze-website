// The email the full admins get when the prospectus changed or needs a look (scripts/prospectus.mjs).
const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** @param {{ changed: string[], notes: string[], problems: string[] }} what */
export function prospectusEmail({ changed, notes, problems }) {
  const subject = problems.length
    ? 'The prospectus needs attention'
    : changed.length
      ? 'The prospectus was updated: printed copies are out of date'
      : 'The prospectus: something to look at';
  const parts = [];
  if (problems.length)
    parts.push(['The website is published, but the prospectus could not be updated. Parents still see the last good version. Ask Claude to fix this:', problems]);
  if (changed.length)
    parts.push(['The prospectus now matches the website. Printed copies at the centres still have the old details. What changed:', changed.slice(0, 40)]);
  if (notes.length) parts.push([changed.length || problems.length ? 'Also worth a look:' : 'The prospectus is online as before, but this needs a look:', notes]);
  const end = 'The latest copy for the printer is in the admin panel, on the Dashboard under Prospectus: www.crossmaze.in/admin';
  return {
    subject,
    // The links in it are public pages only, but tracking would rewrite them.
    noTracking: true,
    text: [...parts.map(([intro, lines]) => `${intro}\n${lines.map((l) => `- ${l}`).join('\n')}`), end].join('\n\n'),
    html: `<div style="font-family:Arial,sans-serif;color:#222;line-height:1.5">${parts
      .map(([intro, lines]) => `<p>${escape(intro)}</p><ul>${lines.map((l) => `<li>${escape(l)}</li>`).join('')}</ul>`)
      .join('')}<p>${escape(end)}</p></div>`,
  };
}
