// Brings the prospectus (content.mjs) up to date with the website's content (content/*.json, which a publish pulls
// from the admin panel first). Facts are taken as they are. Longer texts are excerpts chosen for the page: a sentence
// that is still on the website stays, one that was reworded follows its new wording, and one that is gone is left out.
//   fromSite(site) → { content, notes, problems }
//   notes: for the school to look at (the prospectus can still be updated); problems: it can't be made without a change here.
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import * as base from './content.mjs';

// The website's TypeScript, read as the website reads it (imports there have no ending).
const SRC = new URL('../src/', import.meta.url).href;
registerHooks({ resolve: (name, context, next) => next(context.parentURL?.startsWith(SRC) && /^\.[./]*\/[^.]+$/.test(name) ? `${name}.ts` : name, context) });
const { amenityList } = await import('../src/data/amenities.ts');
const { cleanBatches, formatRange } = await import('../src/data/batches.ts');
const { mapLocation } = await import('../src/data/maps.ts');

const letters = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const words = (s) => new Set(s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
const sentences = (s) => s.split(/(?<=[.!?])\s+(?=\p{Lu})/u).map((x) => x.trim()).filter(Boolean);
// Plain words: no **bold**, [links](…) or anything HTML could trip over.
const clean = (s) => String(s ?? '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*|[<>]/g, '').replaceAll('\'', '’').replace(/\s+/g, ' ').trim();
const cleanAll = (v) => (typeof v === 'string' ? v.replace(/[<>]/g, '') : Array.isArray(v) ? v.map(cleanAll) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, cleanAll(x)])) : v);
const kebab = (icon) => String(icon || 'Star').replace(/([a-z])([A-Z0-9])/g, '$1-$2').toLowerCase();
const alike = (a, b) => {
  const [x, y] = [words(a), words(b)];
  return [...x].filter((w) => y.has(w)).length / Math.max(x.size, y.size, 1);
};
const ICONS = { fire: 'flame' };
// What a centre's page lists first; there is room for eight.
const AMENITIES = ['montessori', 'indoorPlay', 'outdoorPlay', 'cctv', 'sleeping', 'app', 'fire', 'transport', 'pantry', 'classrooms', 'infra'];

const strings = (v) => (typeof v === 'string' ? [clean(v)] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
// Sentences written into the website's pages themselves.
const PAGES = letters(['index', 'our-programs', 'about'].map((p) => readFileSync(new URL(`../src/pages/${p}.astro`, import.meta.url), 'utf8')).join(' '));

/** The picked text, sentence by sentence, as the website now has it. */
export function excerpt(picked, source) {
  const text = clean(Array.isArray(source) ? source.join(' ') : source);
  const all = letters(text);
  const taken = new Set();
  return sentences(picked)
    .map((s) => {
      if (all.includes(letters(s))) return s;
      const [best, score] = sentences(text).filter((x) => !taken.has(x)).map((x) => [x, alike(s, x)]).sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
      if (score < 0.5) return '';
      taken.add(best);
      return best;
    })
    .filter(Boolean)
    .join(' ');
}
/** The website's whole text when there is room for it, else the picked part of it. */
const fitted = (picked, source) => (clean(source).length <= Math.max(picked.length * 1.25, 125) ? clean(source) : excerpt(picked, source) || clean(source));

export function fromSite({ site, sections, programs, branches, testimonials }) {
  const notes = [];
  const problems = [];
  const C = structuredClone({ ...base });
  const everything = letters(strings([site, sections, programs, branches]).join(' ')) + PAGES;
  const need = (value, what) => {
    if (!value || (Array.isArray(value) && !value.length)) problems.push(`${what} is empty on the website.`);
    return value;
  };

  /* A list of [icon, title, text]: the ones picked, with others from the website in place of any that are gone. */
  const list = (picked, items, what) => {
    const key = (x) => letters(x.title ?? x.label ?? '');
    const live = (items ?? []).filter((x) => key(x));
    const spare = live.filter((x) => !picked.some((p) => letters(p[1]) === key(x)));
    return need(picked.map((p) => {
      const same = live.find((x) => key(x) === letters(p[1]));
      const x = same ?? spare.shift();
      if (!x) return null;
      const row = [same ? p[0] : kebab(x.icon), clean(x.title ?? x.label)];
      return p.length > 2 ? [...row, same ? fitted(p[2], x.text) : clean(x.text)] : row;
    }).filter(Boolean), what);
  };
  C.values = list(base.values, sections.coreValues, 'The list of core values');
  C.approach.items = list(base.approach.items, sections.approach, 'The teaching approach');
  C.day = list(base.day, sections.dayRoutine, 'The day’s routine');
  C.extras = list(base.extras, sections.extracurricular, 'The list of activities');
  C.facilities = list(base.facilities, sections.facilities, 'The list of facilities');
  C.steps = list(base.steps, sections.admissionSteps, 'How admission works');

  /* Questions and quotes */
  const faqs = (sections.faqs ?? []).filter((f) => f.q && f.a);
  C.faqs = need(base.faqs.map(([q, a]) => {
    const live = faqs.find((f) => letters(f.q) === letters(q)) ?? faqs.map((f) => [f, alike(f.q, q)]).filter((x) => x[1] >= 0.6).sort((x, y) => y[1] - x[1])[0]?.[0];
    return live && [clean(live.q), fitted(a, live.a.replace(/^Yes\.\s+/, ''))];
  }).filter(Boolean), 'The list of questions');
  const said = (testimonials ?? []).filter((t) => t.quote && t.name);
  const unused = said.filter((t) => !base.testimonials.some((b) => letters(b[1]) === letters(t.name)));
  C.testimonials = base.testimonials.map(([quote, name, detail, more]) => {
    let live = said.find((t) => letters(t.name) === letters(name));
    let text = live && excerpt(quote, live.quote);
    if (!text) {
      live = unused.find((t) => t.quote.length <= 200);
      if (!live) return null;
      unused.splice(unused.indexOf(live), 1);
      text = clean(live.quote);
    }
    return [text, live.name, live.detail ?? '', ...(more ? [more] : [])];
  }).filter(Boolean);
  if (C.testimonials.length < 3) problems.push('Fewer than three parents’ quotes are left.');

  /* Programs: by their place, as each has its own page */
  const SLUGS = { play: 'play-group', nursery: 'nursery', junior: 'junior-kg', senior: 'senior-kg' };
  const program = (slug, what) => {
    const p = programs.find((x) => x.slug === slug);
    if (!p) problems.push(`${what} is no longer on the website, and it has a page of its own in the prospectus.`);
    return p;
  };
  C.programs = base.programs.map((b) => {
    const p = program(SLUGS[b.id], b.name);
    if (!p) return b;
    const joining = clean(p.joining);
    return {
      ...b, name: p.name, also: p.alsoCalled || undefined, headline: clean(p.headline), joining: need(joining, `“Who can join” of ${p.name}`),
      years: Number(/\d+/.exec(joining)?.[0]) || b.years, focusTitle: p.focusTitle || b.focusTitle, focus: need(p.focus.map(clean), `The list of skills of ${p.name}`),
      lead: need(excerpt(b.lead, p.paragraphs) || sentences(clean(p.paragraphs[0]))[0], `The description of ${p.name}`), text: b.text.map((t) => excerpt(t, p.paragraphs)).filter(Boolean),
    };
  });
  const care = program('day-care', base.daycare.name);
  if (care) {
    const joining = clean(care.joining);
    Object.assign(C.daycare, {
      name: care.name, headline: clean(care.headline), joining: need(joining, `“Who can join” of ${care.name}`), ages: joining.split(',')[0],
      lead: need(excerpt(base.daycare.lead, care.paragraphs) || sentences(clean(care.paragraphs[0]))[0], `The description of ${care.name}`),
      includes: need(care.focus.map(clean).filter((x) => !/adult/i.test(x)), 'What day care includes'),
    });
  }
  for (const p of programs) if (![...Object.values(SLUGS), 'day-care'].includes(p.slug)) notes.push(`“${p.name}” is a new program on the website. It isn’t in the prospectus yet: it needs a page of its own.`);

  /* Centres */
  const nameOf = (slug) => (slug === 'day-care' ? C.daycare.name : C.programs.find((p) => SLUGS[p.id] === slug)?.name);
  const rank = [...Object.values(SLUGS), 'day-care'];
  C.centres = base.centres.map((b) => {
    const live = branches.find((x) => x.slug === b.slug);
    if (!live) {
      problems.push(`${b.name} is no longer on the website, and it has a page of its own in the prospectus.`);
      return b;
    }
    const name = live.name.replace(/^Crossmaze\s*[–-]\s*/, '');
    const about = [live.intro, ...live.description];
    const pin = mapLocation(live.mapQuery).coords;
    const ticked = [...live.amenities, ...(b.confirmed ?? [])];
    return {
      ...b, name, area: live.area, size: need(live.carpetArea, `The size of ${name}`) || b.size, capacity: `${need(live.capacity, `The capacity of ${name}`)} children`,
      phone: need(live.phone, `The phone number of ${name}`) || b.phone, pin: live.pincode, address: need(live.address, `The address of ${name}`),
      at: pin ? [pin.lat, pin.lng] : b.at, lead: need(excerpt(b.lead, about) || sentences(clean(live.description[0]))[0], `The description of ${name}`), text: excerpt(b.text, about),
      amenities: AMENITIES.filter((k) => ticked.includes(k)).slice(0, 8).map((k) => [ICONS[k] ?? kebab(amenityList[k].icon), amenityList[k].label]),
      batches: need(cleanBatches(live.batches).filter((x) => live.programs.includes(x.program) && nameOf(x.program))
        .sort((x, y) => rank.indexOf(x.program) - rank.indexOf(y.program))
        .map((x) => [nameOf(x.program) + (x.name ? ` (${x.name})` : ''), formatRange(x.from, x.to)]), `The timings of ${name}`),
    };
  });
  for (const x of branches) if (!base.centres.some((b) => b.slug === x.slug)) notes.push(`${x.name} is a new centre on the website. It isn’t in the prospectus yet: it needs a page of its own.`);

  /* The school */
  C.welcome.stats = need((site.stats ?? []).slice(0, 4).map((s) => [s.value, s.label]), 'The numbers strip');
  C.welcome.lead = excerpt(base.welcome.lead, site.about) || base.welcome.lead;
  C.contact = { email: site.admissionsEmail, phone: site.phone, legal: site.legalName };

  /* Wording with no field of its own on the website: kept, and pointed out when it is no longer there. */
  const { welcome: w, approach, daycare, lines } = base;
  const said2 = { 'page 2': [w.statement], 'page 3': [w.title, w.lead, ...w.parts.flat()], 'page 4': [lines.values], 'page 5': [approach.lead, lines.approach], 'page 11': [...daycare.ways.flatMap((x) => x[2]), ...(everything.includes('16adulttochild') ? [] : ['1:6 adult-to-child ratio'])], 'page 12': [lines.day], 'page 13': [lines.stage], 'page 14': [lines.safe] };
  for (const [page, texts] of Object.entries(said2)) for (const t of texts) for (const s of sentences(t)) if (!everything.includes(letters(s))) notes.push(`${page[0].toUpperCase()}${page.slice(1)} says “${s}”, which is no longer on the website in these words.`);

  /* Photos that were taken off the website */
  const used = new Set([...JSON.stringify([site, sections, programs, branches]).matchAll(/uploads\/([^"\\]+)/g)].map((m) => m[1]));
  for (const [name, path] of Object.entries(base.photos)) if (!used.has(path)) notes.push(`${base.photoPlaces[name] ?? 'A photo'} is no longer on the website. If it was taken down for a reason (a family asked, say), ask Claude to replace it in the prospectus.`);

  return { content: cleanAll(C), notes: [...new Set(notes)], problems: [...new Set(problems)] };
}

/** What changed between two versions, in words: ["Neotown, phone: +91 1 → +91 2", …]. */
export function changes(before, after) {
  const out = [];
  const NAMES = { centres: '', programs: '', faqs: 'Questions', testimonials: 'Parents’ quotes', daycare: 'Day care', stats: 'numbers', batches: 'timings', at: 'place on the map', pin: 'pincode', joining: 'who can join', text: 'text', lead: 'description', focus: 'skills', amenities: 'facilities', size: 'carpet area', contact: 'School contact', facilities: 'Facilities', values: 'Our values', steps: 'How admission works', day: 'A day at Crossmaze', extras: 'Activities', photos: 'Photos', approach: 'How children learn', welcome: 'Welcome' };
  const say = (k) => NAMES[k] ?? k;
  const short = (v) => { const s = (Array.isArray(v) ? v.map((x) => (Array.isArray(x) ? x.slice(x.length > 1 && /^[a-z]+(-[a-z0-9]+)*$/.test(x[0]) ? 1 : 0).join(': ') : x)).join('; ') : String(v ?? '')).trim(); return s.length > 70 ? `${s.slice(0, 67)}…` : s || 'nothing'; };
  const SKIP = ['tone', 'photo', 'photos', 'slug', 'id', 'years', 'confirmed', 'SITE', 'photoPlaces', 'lines', 'default'];
  const walk = (a, b, where) => {
    if (JSON.stringify(a) === JSON.stringify(b)) return;
    if (Array.isArray(a) && Array.isArray(b) && a[0]?.name) return a.forEach((x, i) => walk(x, b[i] ?? {}, [...where, x.name]));
    if (Array.isArray(a) && Array.isArray(b)) {
      const gone = a.filter((x) => !b.some((y) => JSON.stringify(x) === JSON.stringify(y)));
      const come = b.filter((y) => !a.some((x) => JSON.stringify(x) === JSON.stringify(y)));
      if (gone.length || come.length) out.push(`${where.filter(Boolean).join(', ')}: ${short(gone)} → ${short(come)}`);
      return;
    }
    if (a && b && typeof a === 'object' && typeof b === 'object') return [...new Set([...Object.keys(a), ...Object.keys(b)])].forEach((k) => SKIP.includes(k) || walk(a[k], b[k], [...where, say(k)]));
    out.push(`${where.filter(Boolean).join(', ')}: ${short(a)} → ${short(b)}`);
  };
  walk(JSON.parse(JSON.stringify(before)), JSON.parse(JSON.stringify(after)), []);
  return out;
}
