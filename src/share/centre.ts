// A centre's admissions poster (branch page → "Share this centre"): a 1080 × 1350 picture for WhatsApp groups
// that also prints as a flyer. Made when the site is built (src/pages/share/centres/[image].ts), from the
// centre's details and batches in the admin panel, in the same pastel glass look as a job's poster
// (src/careers/poster.ts): the logo, "Admissions open 2027–28", the centre and its area, each program it runs
// with its ages and its batch times there, the address and phone, and a QR code to the centre's "Book a visit"
// form, tagged so that enquiries from the poster show up as coming from it.
import { branchPlace, branchUrl, shortName, type Branch } from '../data/branches';
import { defaultIcon } from '../data/amenities';
import { formatDays, formatTime, type Batch } from '../data/batches';
import { programs } from '../data/programs';
import { admissionsYear } from '../greetings/calendar';
import { BACKGROUND, CARD, FOOT_RULE, INK, MUTED, TEXT, TITLE, glow, h, hasIcon, icon, img, label, loadLogo, measure, qrBox, star, unbroken, type Picture } from './picture';

/** Where the poster's QR code goes: the centre's page, at its enquiry form, with the poster's campaign tags. */
export const centreQrUrl = (branch: Branch) => {
  const url = new URL(branchUrl(branch));
  url.search = new URLSearchParams({ utm_source: 'poster', utm_medium: 'qr', utm_campaign: branch.slug }).toString();
  url.hash = 'enquire';
  return url.href;
};
/** The centre's link as printed beside the QR code: "crossmaze.in/branch/crossmaze-neotown". */
export const centreShortLink = (branch: Branch) => branchUrl(branch).replace(/^https?:\/\/(www\.)?/, '');

/**
 * The words sent with the centre's picture, ending with its link: "Admissions are open at Crossmaze – Neotown
 * (Thirupalya, Electronic City). …". The place leaves out the parts that repeat the centre's name.
 */
export function centreShareText(branch: Branch) {
  const name = shortName(branch).toLowerCase();
  const where = branchPlace(branch)
    .split(', ')
    .filter((part) => !part.toLowerCase().includes(name))
    .join(', ');
  return `Admissions are open at ${branch.name}${where ? ` (${where})` : ''}. See the programs and timings, and book a visit: ${branchUrl(branch)}`;
}

/** Today in India, as the admissions year on the site counts it (AdmissionsYear.astro). */
const todayInIndia = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

// Each program's colour on the poster (the site's tone colours in its light pastel look).
const TONES: Record<string, [string, string]> = {
  sun: ['#fff1d1', '#9a6500'],
  green: ['#dff6ea', '#1f7a3c'],
  coral: ['#fde4e1', '#c42b22'],
  sky: ['#e2eefe', '#1f66cc'],
  navy: ['#e3ecff', '#14307f'],
};

/** A time range as the site shows it ("9:00 am – 12:30 pm"), kept on one line. */
const timeText = (b: Batch) => [b.from, b.to].map((t) => formatTime(t).replace(' ', '\u00a0')).join('\u00a0– ');

const MAX_LINES = 4;
const NOTE_CHARS = 18;
const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

/**
 * A program's times at the centre, one line per different time: batches at the same times are one line. When
 * there is more than one line, each says which batch it is (its name) and, when their days differ, its days.
 * At most four lines; past that the last says how many more there are.
 */
function timeLines(batches: Batch[]) {
  const groups = new Map<string, Batch[]>();
  for (const b of batches) {
    const key = `${b.from}-${b.to}`;
    groups.set(key, [...(groups.get(key) ?? []), b]);
  }
  const lines = [...groups.values()].map((group) => {
    const days = [...new Set(group.flatMap((b) => b.days ?? []))];
    const names = [...new Set(group.map((b) => b.name?.trim()).filter(Boolean))];
    return { time: timeText(group[0]!), names: names.join(' / '), days: group.every((b) => b.days?.length) ? formatDays(days) : '' };
  });
  const sameDays = lines.every((l) => l.days === lines[0]!.days);
  const shown = lines.map((l) => ({
    time: l.time,
    note: lines.length > 1 ? [clip(l.names, NOTE_CHARS), sameDays ? '' : l.days].filter(Boolean).join(' · ') : '',
  }));
  if (shown.length <= MAX_LINES) return shown;
  return [...shown.slice(0, MAX_LINES - 1), { time: '', note: `and ${shown.length - MAX_LINES + 1} more times` }];
}

/** A long centre name gets a smaller title, so it stays within two lines. */
const titleSize = (name: string) => (name.length > 28 ? 58 : name.length > 20 ? 68 : name.length > 14 ? 82 : 96);

// The card's inside: 1080 less the card's 60px margins, 2px border and 58px padding each side, and the same
// down from 1350 with 64px margins.
const INNER_WIDTH = 1080 - 2 * (60 + 2 + 58);
const INNER_HEIGHT = 1350 - 2 * (64 + 2 + 58);
// How much the poster shrinks, a step at a time, until it fits: first the programs (p), then the rest (r).
const STEPS = [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7].map((p) => ({ p, r: 1 })).concat([0.97, 0.94, 0.91, 0.88, 0.85, 0.82, 0.8].map((r) => ({ p: 0.7 * r, r })));

export async function centrePoster(branch: Branch, today = todayInIndia()): Promise<Picture> {
  const width = 1080;
  const height = 1350;
  const name = shortName(branch);
  const offered = programs
    .filter((p) => branch.programs.includes(p.slug))
    .map((p) => ({ program: p, lines: timeLines((branch.batches ?? []).filter((b) => b.program === p.slug)) }));
  const address = [...branch.address.slice(0, -1), [branch.address.at(-1), branch.pincode].filter(Boolean).join(' ')];
  const qr = await qrBox(centreQrUrl(branch), 196);

  const content = ({ p, r }: { p: number; r: number }) => {
    const s = (n: number) => Math.round(n * p);
    const t = (n: number) => Math.round(n * r);
    const programRows = offered.map(({ program, lines }) => {
      const [bg, fg] = TONES[program.color] ?? TONES.navy!;
      return h(
        'div',
        { alignItems: 'center', gap: s(20) },
        h(
          'div',
          { width: s(68), height: s(68), flexShrink: 0, borderRadius: s(22), alignItems: 'center', justifyContent: 'center', backgroundColor: bg },
          img(icon(hasIcon(program.icon) ? program.icon : defaultIcon, s(34), fg), s(34), s(34)),
        ),
        h(
          'div',
          { flex: 1, minWidth: 0, flexDirection: 'column' },
          h('div', { fontFamily: 'Display', fontSize: s(36), lineHeight: 1.1, color: INK }, program.name),
          program.ages && h('div', { marginTop: s(2), fontSize: s(25), lineHeight: 1.25, color: MUTED }, program.ages),
        ),
        h(
          'div',
          { flexShrink: 0, flexDirection: 'column', alignItems: 'flex-end', gap: s(4) },
          lines.length
            ? lines.map((l) =>
                h(
                  'div',
                  { alignItems: 'baseline', gap: s(12), whiteSpace: 'nowrap' },
                  l.note && h('div', { fontSize: s(23), color: MUTED }, l.note),
                  l.time && h('div', { fontSize: s(30), fontWeight: 800, color: TEXT }, l.time),
                ),
              )
            : h('div', { fontSize: s(25), color: MUTED }, 'Call us for timings'),
        ),
      );
    });
    return [
      img(loadLogo(), t(400), t(52), { flexShrink: 0 }),
      h('div', { marginTop: t(36), flexShrink: 0 }, label(t(32), 'Sparkles', `Admissions open ${admissionsYear(today)}`)),
      h(
        'div',
        {
          marginTop: t(22),
          flexShrink: 0,
          fontFamily: 'Display',
          fontSize: t(titleSize(name)),
          lineHeight: 1.04,
          letterSpacing: -1,
          backgroundImage: TITLE,
          backgroundClip: 'text',
          color: 'transparent',
        },
        unbroken(name),
      ),
      h(
        'div',
        { marginTop: t(14), flexShrink: 0, alignItems: 'flex-start', gap: t(12), fontSize: t(31), lineHeight: 1.3, color: MUTED },
        img(icon('MapPin', t(32), '#e2543c'), t(32), t(32), { flexShrink: 0, marginTop: t(4) }),
        branchPlace(branch),
      ),
      // The programs fill the room between the place and the foot, in its middle when they need less.
      h(
        'div',
        { flexGrow: 1, flexShrink: 0, flexDirection: 'column', justifyContent: 'center', paddingTop: t(40), paddingBottom: t(30) },
        h('div', { flexDirection: 'column', gap: s(16) }, programRows),
      ),
      h(
        'div',
        { flexShrink: 0, paddingTop: t(30), alignItems: 'center', gap: 34, borderTop: FOOT_RULE },
        h(
          'div',
          { flex: 1, minWidth: 0, flexDirection: 'column' },
          h(
            'div',
            { alignItems: 'flex-start', gap: 12, fontSize: t(23), lineHeight: 1.3, color: TEXT },
            img(icon('MapPin', t(28), '#e2543c'), t(28), t(28), { flexShrink: 0, marginTop: 1 }),
            h('div', { flexDirection: 'column' }, address.map((line) => h('div', {}, line))),
          ),
          branch.phone &&
            h(
              'div',
              { marginTop: t(16), alignItems: 'center', gap: 12, fontSize: t(30), fontWeight: 800, color: INK },
              img(icon('Phone', t(28), '#1f7a3c'), t(28), t(28)),
              branch.phone,
            ),
          h('div', { marginTop: t(22), fontFamily: 'Display', fontSize: t(40), lineHeight: 1.1 }, 'Scan to book a visit'),
          h('div', { marginTop: 4, fontSize: t(23), color: MUTED }, centreShortLink(branch)),
        ),
        qr,
      ),
    ];
  };

  // The programs share the room the rest leaves: with more programs or more times, the poster is laid out
  // smaller, a step at a time, until everything fits on the card.
  let step = STEPS.at(-1)!;
  for (const k of STEPS) {
    if ((await measure(h('div', { width: INNER_WIDTH, flexDirection: 'column' }, content(k)), INNER_WIDTH)) <= INNER_HEIGHT) {
      step = k;
      break;
    }
  }

  const tree = h(
    'div',
    { width, height, position: 'relative', backgroundImage: BACKGROUND, fontFamily: 'Text', fontWeight: 700, color: INK },
    glow(-80, -60, 300, 'rgba(255, 201, 60, 0.30)'),
    glow(width - 220, height - 260, 340, 'rgba(127, 211, 160, 0.28)'),
    glow(width - 160, 120, 220, 'rgba(184, 167, 255, 0.32)'),
    star(width - 190, 110, 70, '#ffc93c', 12),
    star(width - 120, 230, 34, '#ff8fa3', -10),
    star(38, height - 150, 46, '#7cc4ff', 8),
    // The words sit in a box inset from the edges (satori measures a padded root box wrongly).
    h('div', { position: 'absolute', left: 60, top: 64, right: 60, bottom: 64, flexDirection: 'column', padding: 58, ...CARD }, content(step)),
  );
  return { tree, width, height };
}
