// The picture a job is shared with (careers page → "Share this job"): a 1080 × 1350 poster for WhatsApp and
// Instagram, and a 1200 × 630 version that WhatsApp, Facebook and LinkedIn show under the job's link. Both are
// made when the site is built, from the job's details in the admin panel (src/pages/share/jobs/[image].ts), in
// the website's pastel glass look: the logo, "We're hiring", the title, where, three facts, the link and a QR
// code to it. Laid out by satori (flexbox and text in the site's card fonts) and drawn by resvg.
import type { Job } from '../data/jobs';
import { jobFacts, jobUrl, jobWhere } from './jobs';
import { BACKGROUND, CARD, FOOT_RULE, INK, MUTED, TEXT, TITLE, draw, glow, h, icon, img, label, loadLogo, qrBox, star, unbroken, type Picture } from '../share/picture';

const BADGES = [
  ['#e3ecff', '#14307f'],
  ['#dff6ea', '#1f7a3c'],
  ['#fff1d1', '#9a6500'],
];

const hiring = (size: number) => label(size, 'Sparkles', 'We’re hiring');

/** Shrinks a long job title so it stays within about three lines. */
const titleSize = (title: string, base: number) => (title.length > 34 ? base * 0.72 : title.length > 22 ? base * 0.85 : base);

/** The 1080 × 1350 poster. */
async function poster(job: Job): Promise<Picture> {
  const width = 1080;
  const height = 1350;
  const facts = jobFacts(job);
  const size = titleSize(job.title, 104);
  const tree = h(
    'div',
    { width, height, position: 'relative', backgroundImage: BACKGROUND, fontFamily: 'Text', fontWeight: 700, color: INK },
    glow(-80, -60, 300, 'rgba(255, 201, 60, 0.30)'),
    glow(width - 220, height - 260, 340, 'rgba(127, 211, 160, 0.28)'),
    glow(width - 160, 120, 220, 'rgba(184, 167, 255, 0.32)'),
    star(width - 190, 110, 70, '#ffc93c', 12),
    star(width - 120, 230, 34, '#ff8fa3', -10),
    star(38, height - 150, 46, '#7cc4ff', 8),
    h(
      'div',
      {
        position: 'absolute',
        left: 60,
        top: 64,
        right: 60,
        bottom: 64,
        flexDirection: 'column',
        padding: 64,
        ...CARD,
      },
      img(loadLogo(), 492, 64),
      h('div', { marginTop: 56 }, hiring(36)),
      h(
        'div',
        {
          marginTop: 34,
          fontFamily: 'Display',
          fontSize: size,
          lineHeight: 1.04,
          letterSpacing: -1,
          backgroundImage: TITLE,
          backgroundClip: 'text',
          color: 'transparent',
        },
        unbroken(job.title),
      ),
      h('div', { marginTop: 22, alignItems: 'center', gap: 12, fontSize: 34, color: MUTED }, img(icon('MapPin', 34, '#e2543c'), 34, 34), jobWhere(job)),
      h(
        'div',
        { marginTop: 50, flexDirection: 'column', gap: 22 },
        facts.map((f, i) =>
          h(
            'div',
            { alignItems: 'center', gap: 22, fontSize: 34, lineHeight: 1.25, color: TEXT },
            h(
              'div',
              { width: 72, height: 72, flexShrink: 0, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: BADGES[i][0] },
              img(icon(f.icon, 36, BADGES[i][1]), 36, 36),
            ),
            h('div', { flexDirection: 'column' }, f.text.split('\n').map((line) => h('div', {}, line))),
          ),
        ),
      ),
      h(
        'div',
        { marginTop: 'auto', paddingTop: 30, alignItems: 'center', gap: 36, borderTop: FOOT_RULE },
        h(
          'div',
          { flex: 1, flexDirection: 'column' },
          h('div', { fontFamily: 'Display', fontSize: 46 }, 'Apply in 2 minutes'),
          h('div', { marginTop: 6, fontSize: 29, color: MUTED }, jobUrl(job).replace(/^https:\/\/(www\.)?/, '')),
        ),
        await qrBox(jobUrl(job), 162),
      ),
    ),
  );
  return { tree, width, height };
}

/** The 1200 × 630 picture under the job's link in a chat. */
function linkCard(job: Job): Picture {
  const width = 1200;
  const height = 630;
  // One row of chips: where, the work timings, and the experience when it is short enough to fit beside them.
  const experience = job.experience?.trim() ?? '';
  const chips = [
    { icon: 'MapPin', color: '#e2543c', text: jobWhere(job).replace(/, Bengaluru$/, '') },
    job.timings[0] && { icon: 'Clock', color: '#9a6500', text: job.timings[0].replace(/^[^:]*day:\s*/i, '') },
    experience && experience.length <= 26 && { icon: 'Briefcase', color: '#1f7a3c', text: experience },
  ].filter((c): c is { icon: string; color: string; text: string } => !!c);
  // The words sit in a box inset from the edges (satori measures a padded root box wrongly).
  const tree = h(
    'div',
    { width, height, position: 'relative', backgroundImage: BACKGROUND, fontFamily: 'Text', fontWeight: 800, color: INK },
    glow(940, -80, 340, 'rgba(184, 167, 255, 0.34)'),
    glow(1000, 400, 300, 'rgba(127, 211, 160, 0.28)'),
    star(1050, 70, 90, '#ffc93c', 12),
    h(
      'div',
      { position: 'absolute', left: 64, top: 56, right: 64, bottom: 56, flexDirection: 'column' },
      img(loadLogo(), 431, 56),
      h('div', { marginTop: 40 }, hiring(30)),
      h(
        'div',
        { marginTop: 22, fontFamily: 'Display', fontSize: titleSize(job.title, 92), lineHeight: 1.04, backgroundImage: TITLE, backgroundClip: 'text', color: 'transparent' },
        unbroken(job.title),
      ),
      h(
        'div',
        { marginTop: 'auto', gap: 18, flexWrap: 'wrap' },
        chips.map((c) =>
          h(
            'div',
            { alignItems: 'center', gap: 10, padding: '12px 20px', borderRadius: 18, backgroundColor: 'rgba(255, 255, 255, 0.78)', fontSize: 27, color: TEXT },
            img(icon(c.icon, 28, c.color), 28, 28),
            c.text,
          ),
        ),
      ),
    ),
  );
  return { tree, width, height };
}

export const posterPng = async (job: Job) => draw(await poster(job));
export const linkCardPng = (job: Job) => draw(linkCard(job));
