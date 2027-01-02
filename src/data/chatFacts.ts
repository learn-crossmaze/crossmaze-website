// What the “Ask us” chat knows about the school: the website's own content as plain text, made with the pages, so
// every publish updates it. pages/chat-facts.json.ts puts it on the website and the chat's service reads it there
// (functions/lib/chat.js), adding the “Extra facts” from the admin panel.
//
// Only what the pages show goes in, and two lists worked out from it that are on no page: the class by month of birth
// and the nearest centre by area. Left out on purpose: the founders while the About page hides them, parents'
// testimonials (they name children), drafts, and old fields no page uses (site.hours, a program's timing).
import { ageRange, findClass } from '../scripts/classFinder';
import { amenityList } from './amenities';
import { areas } from './areas';
import { batchLabel, formatDays, openingTimes, formatRange, seatLabels } from './batches';
import { posts, postUrl } from './blog';
import { branches, branchPlace, facilities, shortName, whatsappLabel, type Branch } from './branches';
import { jobs, perks } from './jobs';
import { approach, daycareHighlights, extracurricular, programs } from './programs';
import { plain } from './richText';
import { admissionSteps, coreValues, dayRoutine, faqs, parents, site } from './site';

/** A page the chat can point to with a button. */
export interface ChatPage {
  path: string;
  title: string;
}

const list = (items: (string | false | undefined)[]) => items.filter(Boolean).map((item) => `- ${item}`).join('\n');
const sentence = (text: string) => (/[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);
/** Only the title is required in the admin panel. */
const titled = (items: { title: string; text?: string }[]) => list(items.map((item) => [item.title, item.text].filter(Boolean).join(': ')));

const programName = (p: { name: string; alsoCalled?: string }) => (p.alsoCalled ? `${p.name} (also called ${p.alsoCalled})` : p.name);

const schoolYear = (start: number) => `${start}–${String((start + 1) % 100).padStart(2, '0')}`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** The children who go through the classes together: born from 2 June to the next 1 June. */
interface BirthRow {
  /** YYYY-MM-DD */
  from: string;
  to: string;
  /** The class in each school year it fits, by the year it starts in: { 2027: 'Junior KG' }. */
  classes: Record<number, string>;
  /** The same in words. */
  says: string;
}

/**
 * The class for every month of birth, from the school year that is running on, as the class finder gives it (the age on
 * 1 June): sums with dates are where an AI slips. It reads the rows as text, and the chat's service looks the class it
 * names up in them (corrections in functions/lib/chat.js).
 */
function birthRows(today: string): { rows: BirthRow[]; text: string } {
  const [year, month] = today.split('-').map(Number) as [number, number];
  const running = month >= 6 ? year : year - 1;
  const classes = programs.filter((p) => p.slug !== 'day-care');
  // An age group that isn't two numbers of years ("18 months – 3 years") can't be worked out.
  const unread = classes.filter((p) => !ageRange(p.ages)).map((p) => `${p.name} (${p.ages})`);
  const tooOld = Math.max(0, ...classes.map((p) => ageRange(p.ages)?.[1] ?? 0));
  if (!tooOld) return { rows: [], text: 'The list is empty just now: say that the team will tell them the class.' };
  const before = `2 June ${running - tooOld}`;
  const rows: BirthRow[] = [{ from: '1900-01-01', to: `${running - tooOld}-06-01`, classes: {}, says: 'older than our classes' }];
  const lines = [`Born before ${before}: older than our classes.`];
  for (let born = running - tooOld; born <= running; born += 1) {
    const years = Array.from({ length: tooOld }, (_, i) => born + 1 + i)
      .filter((start) => start >= running)
      .flatMap((start) => {
        const { fit, age } = findClass(`${born}-06-02`, programs, `${start}-06-01`);
        return fit ? [{ start, name: fit.name, age: age.years }] : [];
      });
    if (!years.length) continue;
    const says = [
      years[0]!.start > running && `too young for a class before ${schoolYear(years[0]!.start)}`,
      ...years.map(({ start, name, age }) => `${name} in ${schoolYear(start)} (aged ${age} on 1 June)`),
      'after that older than our classes',
    ]
      .filter(Boolean)
      .join(', ');
    const months = Array.from({ length: 12 }, (_, i) => ({ y: born + (i > 6 ? 1 : 0), m: (i + 5) % 12 }))
      .filter(({ y, m }) => y < year || (y === year && m < month))
      .map(({ y, m }, i) => (i === 0 ? `June ${y} (the 2nd or later)` : `${MONTHS[m]} ${y}`));
    if (!months.length) continue;
    rows.push({ from: `${born}-06-02`, to: `${born + 1}-06-01`, classes: Object.fromEntries(years.map(({ start, name }) => [start, name])), says });
    lines.push(`Born in ${months.join(', ')}${months.length === 12 ? ` or on 1 June ${born + 1}` : ''}: ${says}.`);
  }
  if (unread.length) lines.push(`Not in this list, so a child may fit there too: ${unread.join(', ')}. The team can tell.`);
  return { rows, text: list(lines) };
}

function timings(branch: Branch) {
  const batches = branch.batches ?? [];
  const offered = programs.filter((p) => branch.programs.includes(p.slug));
  const rows = offered.map((p) => {
    const own = batches.filter((b) => b.program === p.slug);
    if (!own.length) return `${p.name}: offered here, timings not listed`;
    const each = own.map((b) => {
      const days = formatDays(b.days);
      return [batchLabel(b), days && `(${days})`, b.seats && `[${seatLabels[b.seats]}]`].filter(Boolean).join(' ');
    });
    return `${p.name}: ${each.join('; ')}`;
  });
  const open = openingTimes(batches).map((t) => `${t.days ? `${t.days} ` : ''}${formatRange(t.from, t.to)}`);
  return [
    `Classes and timings:\n${list(rows)}`,
    open.length > 0 && `Open: ${open.join(', ')}.`,
    batches.some((b) => !b.days?.length) && 'Where no days are given, the website doesn’t say on which days.',
  ];
}

function centre(branch: Branch) {
  const name = shortName(branch);
  return [
    `### ${name}`,
    `id: ${branch.slug}. Full name: ${branch.name}. Area: ${branchPlace(branch)}.`,
    `Address: ${[...branch.address, branch.pincode].filter(Boolean).join(', ')}.`,
    `Phone: ${branch.phone || site.phone}.${whatsappLabel(branch) ? ` WhatsApp: ${whatsappLabel(branch)}.` : ''}`,
    ...timings(branch),
    branch.amenities.length > 0 && `Facilities listed for this centre: ${branch.amenities.map((key) => amenityList[key]!.label).join(', ')}.`,
    (branch.carpetArea || branch.capacity) &&
      `Size: ${[branch.carpetArea, branch.capacity && `room for ${branch.capacity} children`].filter(Boolean).join(', ')}.`,
    [branch.intro, ...branch.description].filter(Boolean).map(sentence).join(' '),
    branch.centerHead?.name && `Centre head: ${branch.centerHead.name} (profile on the centre’s page).`,
  ]
    .filter(Boolean)
    .join('\n');
}

const program = (p: (typeof programs)[number]) =>
  [
    `### ${programName(p)}`,
    `Age group: ${p.ages}.${p.joining ? ` Who can join: ${p.joining}.` : ''}`,
    [p.headline, p.summary, ...p.paragraphs].filter(Boolean).map(sentence).join(' '),
    p.focus.length > 0 && `${p.focusTitle}: ${p.focus.join('; ')}.`,
  ]
    .filter(Boolean)
    .join('\n');

const pages: (ChatPage & { about: string })[] = [
  { path: '/our-programs', title: 'Our Programs', about: 'the classes and day care, a day at Crossmaze, questions parents ask' },
  ...programs.map((p) => ({ path: `/our-programs#${p.slug}`, title: p.name, about: `${p.name} in detail` })),
  { path: '/our-programs#which-class', title: 'Find the right class', about: 'works out the class from a date of birth' },
  { path: '/branch', title: 'Our branches', about: 'every centre, with the button “Find the nearest centre”, which measures from where the visitor is' },
  ...branches.map((b) => ({ path: `/branch/${b.slug}`, title: shortName(b), about: `${shortName(b)}: timings, photos, map and directions, centre head` })),
  { path: '/about', title: 'About Crossmaze', about: 'the school, its values and how it teaches' },
  { path: '/careers', title: 'Careers', about: 'open jobs and how to apply' },
  ...jobs.map((j) => ({ path: `/careers/${j.slug}`, title: j.title, about: 'this job in detail, with the application form' })),
  { path: '/contact', title: 'Contact us', about: 'the enquiry form (also to book a visit), phone numbers and addresses' },
  ...(posts.length ? [{ path: '/blog', title: 'Blog', about: 'parenting tips, stories and news' }] : []),
  ...posts.map((p) => ({ path: postUrl(p), title: p.title, about: `blog post: ${plain(p.summary)}` })),
  { path: '/privacy-policy', title: 'Privacy Policy', about: 'how the school uses personal information' },
];

/** Everything the chat's service needs from the website; `today` is YYYY-MM-DD in India. */
export function chatFacts(today: string) {
  const births = birthRows(today);
  const text = [
    `# ${site.fullName}`,
    `${site.description} ${site.promise}`,
    `Main phone: ${site.phone}. Admissions email: ${site.admissionsEmail}. Parents’ feedback and concerns: ${site.careEmail}. Jobs: ${site.careersEmail}.`,
    `Main address: ${[...site.address, site.addressPincode].filter(Boolean).join(', ')}.`,
    `In numbers: ${site.stats.map((s) => `${s.value} ${s.label}`).join(', ')}.`,
    site.social.length > 0 && `Social pages: ${site.social.map((s) => `${s.label} ${s.href}`).join(', ')}.`,
    site.founders.length > 0 && `Founders: ${site.founders.map((f) => [f.name, f.role, f.about].filter(Boolean).join(', ')).join('; ')}.`,
    site.about.map((p) => p.text).join(' '),

    `# Classes and day care`,
    ...programs.map(program),

    `# Which class, by month of birth`,
    `Find the child’s month of birth in this list and read the class off its line; don’t work it out from the age. It goes by the age on 1 June, when the school year starts: a child born on 1 June belongs to the line that ends with that day. Day care goes by the child’s age today.`,
    births.text,
    `Admissions are open: from November to May for the school year that starts next June, from June to October for the one that is running. The website doesn’t say whether a child can still join the running year after October, or how soon day care can start: the team knows.`,

    `# Centres`,
    `Timings and facilities differ from centre to centre.`,
    ...branches.map(centre),

    `# Nearest centre, by area`,
    `Measured on the map in a straight line from the middle of each area, so say “probably”: for their own address, a visitor’s own map knows better. Two centres on a line are about equally near: name both. A road, phase, gate or metro station without a line of its own counts as the area it is named after (“Haralur Road”: Haralur). Go by this list and by what a centre’s own section says is close to it, not by what you know about Bengaluru. For an area that is in neither, under another spelling either, don’t call any centre near: ask which larger area it is near, or point to the button “Find the nearest centre” on the page Our branches (/branch).`,
    list(areas.map((a) => `${a.name}${a.also.length ? ` (also ${a.also.join(', ')})` : ''}: ${a.says}`)),

    `# Facilities in general`,
    `Go by a centre’s own list above. When it leaves out In-house transport, say that the website doesn’t list it for that centre and that the centre can confirm.`,
    titled(facilities),
    `Day care: ${daycareHighlights.join('; ')}.`,
    `Activities: ${extracurricular.map((e) => e.label).join(', ')}.`,

    dayRoutine.length > 0 && `# A day at Crossmaze\n${titled(dayRoutine)}`,
    `# How we teach\n${titled(approach)}`,
    `# Our values\n${titled(coreValues)}`,
    admissionSteps.length > 0 && `# How admission works\n${titled(admissionSteps)}`,
    `The enquiry form (the “Book a visit” button) asks for the parent’s and child’s names, a phone number, the class, the centre and a time to visit; the team then calls back.`,
    `# Questions parents ask\n${list(faqs.map((f) => `${f.q} ${f.a}`))}`,

    jobs.length > 0 &&
      `# Jobs: current openings\n${list(jobs.map((j) => `${j.title}: ${[j.qualification && sentence(j.qualification), j.experience && sentence(j.experience), j.timings.length > 0 && `Hours: ${j.timings.join('; ')}.`, j.ageLimit && `Age limit: ${j.ageLimit}.`, j.location && `Where: ${j.location}.`].filter(Boolean).join(' ')}`))}\nPeople apply with the form on the Careers page. Working here:\n${titled(perks)}`,

    `# For parents already at Crossmaze`,
    [
      parents.portal && 'The “Parent login” link is at the bottom of every page of the website.',
      (parents.appAndroid || parents.appIos) && 'The links to the Crossmaze Care app are at the bottom of every page too.',
      `Feedback and concerns can go to ${site.careEmail}. Questions about one child go to the child’s centre.`,
    ]
      .filter(Boolean)
      .join(' '),

    (site.events ?? []).length > 0 &&
      `# Notices at the top of the website\nThe dates in brackets are the days the website shows a notice, not the day of the event. Mention a notice only on those days.\n${list(site.events!.map((e) => `${e.title}${e.text ? `: ${e.text}` : ''} (${e.from} to ${e.to})`))}`,

    `# Pages of this website\n${list(pages.map((p) => `${p.path} (${p.title}): ${p.about}`))}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  return {
    facts: text,
    births: births.rows,
    areas,
    credits: 'Where the areas are: © OpenStreetMap contributors, ODbL, https://www.openstreetmap.org/copyright',
    centres: branches.map((b) => ({ slug: b.slug, name: shortName(b), branch: b.name })),
    programs: programs.map((p) => p.name),
    pages: pages.map(({ path, title }): ChatPage => ({ path, title })),
  };
}
