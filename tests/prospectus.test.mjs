// The prospectus follows the website (prospectus/site.mjs). The website here is made from the prospectus's own words,
// so each test changes one thing on it, as an admin would, and looks at what the prospectus then says.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as base from '../prospectus/content.mjs';
import { changes, excerpt, fromSite } from '../prospectus/site.mjs';

const time = (t) => { const [, h, m, half] = /(\d+):(\d+) (am|pm)/.exec(t); return `${String((h % 12) + (half === 'pm' ? 12 : 0)).padStart(2, '0')}:${m}`; };
const SLUG = { 'Play Group': 'play-group', Nursery: 'nursery', 'Junior KG': 'junior-kg', 'Senior KG': 'senior-kg', 'Day Care': 'day-care' };
const AMENITY = { 'Montessori area': 'montessori', 'Indoor play space': 'indoorPlay', 'Outdoor play area': 'outdoorPlay', 'CCTV surveillance': 'cctv', 'Sleeping room': 'sleeping', 'Mobile app for parents': 'app', 'Fire safety': 'fire', 'In-house transport': 'transport', 'Dry pantry': 'pantry' };
const items = (list) => list.map(([icon, title, text]) => ({ icon, title, text }));
function website() {
  const { welcome: w, approach, daycare } = base;
  return {
    site: { about: [w.title, w.lead, w.parts.flat().join(' '), w.statement, base.lines.approach], stats: w.stats.map(([value, label]) => ({ value, label })), admissionsEmail: base.contact.email, phone: base.contact.phone, legalName: base.contact.legal, photos: Object.values(base.photos).map((p) => `cms/uploads/${p}`) },
    sections: { coreValues: items(base.values), approach: items(approach.items), dayRoutine: items(base.day), facilities: items(base.facilities), admissionSteps: items(base.steps), extracurricular: base.extras.map(([icon, label]) => ({ icon, label })), daycareHighlights: ['1:6 adult-to-child ratio'], faqs: base.faqs.map(([q, a]) => ({ q, a })) },
    programs: [
      ...base.programs.map((p) => ({ slug: SLUG[p.name], name: p.name, alsoCalled: p.also ?? '', headline: p.headline, joining: p.joining, focusTitle: p.focusTitle, focus: [...p.focus], paragraphs: [p.lead, ...p.text, approach.lead] })),
      { slug: 'day-care', name: 'Day Care', headline: daycare.headline, joining: daycare.joining, focus: ['One adult for every six children', ...daycare.includes], paragraphs: [daycare.lead, daycare.ways.map((x) => x[2]).join('. ')] },
    ],
    branches: base.centres.map((c) => ({
      slug: c.slug, name: `Crossmaze – ${c.name}`, area: c.area, intro: '', description: [c.lead, c.text], address: c.address, pincode: c.pin, mapQuery: c.at.join(','), phone: c.phone, carpetArea: c.size, daycareRatio: c.ratio,
      amenities: c.amenities.map((a) => AMENITY[a[1]]), programs: Object.values(SLUG),
      batches: c.batches.map(([n, t]) => ({ program: SLUG[n.replace(/ \(.*/, '')], name: /\((.*)\)/.exec(n)?.[1] ?? '', from: time(t.split('–')[0]), to: time(t.split('–')[1]), days: [] })),
    })),
    testimonials: base.testimonials.map(([quote, name, detail]) => ({ quote, name, detail })),
  };
}
/** What the prospectus says differently after `edit`. */
const after = (edit) => {
  const site = website();
  edit(site);
  const result = fromSite(site);
  return { ...result, changed: changes(fromSite(website()).content, result.content) };
};

test('an unchanged website leaves the prospectus as it was chosen', () => {
  const { content, notes, problems } = fromSite(website());
  assert.deepEqual([notes, problems], [[], []]);
  assert.deepEqual(changes({ ...base }, content), []);
});

test('facts follow the website', () => {
  const { content, changed, notes, problems } = after(({ branches, programs, site }) => {
    branches[0].phone = '+91 90000 00000';
    branches[0].batches[0].to = '12:00';
    branches[1].daycareRatio = '1:5';
    branches[2].amenities.pop();
    programs[0].joining = '18 months or older on 1 June';
    site.stats[0].value = '1500+';
  });
  assert.deepEqual([notes, problems], [[], []]);
  assert.equal(content.centres[0].batches[0][1], '9:00 am – 12:00 pm');
  assert.equal(changed.length, 6, changed.join('\n'));
  assert.ok(changed.includes('Neotown, phone: +91 73380 45201 → +91 90000 00000'), changed.join('\n'));
});

test('a centre whose day care ratio is left empty shows none', () => {
  const { content, changed, problems } = after(({ branches }) => delete branches[0].daycareRatio);
  assert.deepEqual([content.centres[0].ratio, problems], ['', []]);
  assert.deepEqual(changed, ['Neotown, day care ratio: 1:6 → nothing']);
});

test('a reworded sentence follows, a removed one goes, and an addition elsewhere changes nothing', () => {
  const text = 'Hello there, little one. We sing and dance every morning. Lunch is at noon.';
  assert.equal(excerpt('We sing and dance every morning.', text), 'We sing and dance every morning.');
  assert.equal(excerpt('We sing and dance every day.', text), 'We sing and dance every morning.');
  assert.equal(excerpt('Hello there, little one. Children paint on the big wall.', text), 'Hello there, little one.');
  assert.deepEqual(after(({ programs }) => programs[1].paragraphs.push('Nursery children also visit a farm.')).changed, []);
});

test('a question, quote or facility taken off the website leaves the prospectus', () => {
  const { content, problems } = after(({ sections, testimonials }) => {
    sections.faqs.pop();
    sections.facilities.shift();
    testimonials.splice(1, 1);
    testimonials.push({ quote: 'A lovely school.', name: 'New Parent', detail: '' });
  });
  assert.deepEqual(problems, []);
  assert.equal(content.faqs.length, 5);
  assert.ok(!content.facilities.some((f) => f[1] === 'CCTV surveillance'));
  assert.equal(content.testimonials[1][1], 'New Parent');
});

test('a new centre, a photo taken down or wording that is gone is pointed out; a centre that closed stops the update', () => {
  const extra = after(({ branches, site }) => {
    branches.push({ ...branches[0], slug: 'crossmaze-new', name: 'Crossmaze – New Place' });
    site.photos.shift();
    site.about.splice(3, 1);
  });
  assert.deepEqual(extra.problems, []);
  assert.equal(extra.notes.length, 3, extra.notes.join('\n'));
  assert.match(after(({ branches }) => branches.pop()).problems.join(), /Ananth Nagar is no longer on the website/);
  assert.match(after(({ branches }) => (branches[0].batches = [])).problems.join(), /timings of Neotown/);
});

test('no centre heads, years or birth dates reach the prospectus', () => {
  const site = website();
  site.branches[0].centerHead = { name: 'Somebody Special' };
  site.programs[0].ages = '2 – 3 years';
  const all = JSON.stringify(fromSite(site).content);
  assert.ok(!all.includes('Somebody') && !all.includes('2 – 3 years'));
});
