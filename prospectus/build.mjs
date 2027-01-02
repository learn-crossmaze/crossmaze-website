// Builds the Crossmaze prospectus (24 A4 pages). See README.md in this folder.
//   node prospectus/build.mjs            both PDFs and the pages for the website, in prospectus/out/
//   node prospectus/build.mjs --check    lists words and facts of content.mjs that are no longer on the website
// A publish uses make() through scripts/prospectus.mjs, with the words and facts the website has that day.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import * as base from './content.mjs';
import { circularMaze } from './maze.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const STORAGE = 'https://firebasestorage.googleapis.com/v0/b/crossmaze-website.firebasestorage.app/o/';
let C = base;

/* ---------- photos, fonts, icons ---------- */
const get = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return Buffer.from(await res.arrayBuffer());
};
const jpg = (name) => join(here, 'photos', name);
const photoFile = (name) => jpg(name === 'cover' ? 'cover.jpg' : C.photos[name].split('/').pop());
/** Downloads the photos (once) and makes the cover's, and the lighter copies the screen version uses. */
async function preparePhotos() {
  mkdirSync(join(here, 'photos'), { recursive: true });
  await Promise.all(Object.values(C.photos).map(async (path) => {
    const file = jpg(path.split('/').pop());
    if (!existsSync(file)) writeFileSync(file, await get(STORAGE + encodeURIComponent(`site/uploads/${path}`) + '?alt=media'));
  }));
  // The cover's circle needs a little more wall above the raised hands: 170 pixels of the wall's own yellow,
  // which fades into the top of the photo.
  const fade = '<svg xmlns="http://www.w3.org/2000/svg" width="1700" height="1700"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1c165"/><stop offset="1" stop-color="#f1c165" stop-opacity="0"/></linearGradient></defs><rect y="169" width="1700" height="150" fill="url(#g)"/></svg>';
  const wall = await sharp(photoFile('hands')).extract({ left: 560, top: 0, width: 1700, height: 1530 }).extend({ top: 170, background: '#f1c165' }).toBuffer();
  await sharp(wall).composite([{ input: Buffer.from(fade) }]).jpeg({ quality: 92 }).toFile(photoFile('cover'));
  await Promise.all([...Object.keys(C.photos).filter((n) => n !== 'logo'), 'cover'].map((name) =>
    sharp(photoFile(name)).resize(1500, 1500, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 80 }).toFile(jpg(`small-${name}.jpg`))));
}
let small = false; // lighter photos for the screen
const photo = (name) => pathToFileURL(small && name !== 'logo' ? jpg(`small-${name}.jpg`) : photoFile(name)).href;

const icon = (name) => readFileSync(require.resolve(`lucide-static/icons/${name}.svg`), 'utf8').replace(/<!--.*?-->/s, '').replace(/\s(width|height)="24"/g, '').trim();
const QRCode = require('qrcode');
const qr = async (path) => (await QRCode.toString(`${C.SITE}${path}?utm_source=prospectus&utm_medium=qr`, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#0a2463', light: '#0000' } })).trim();

// The website's own doodles (Space Explorers)
registerHooks({ resolve: (spec, ctx, next) => next(spec === './shared' ? './shared.ts' : spec, ctx) });
const { spaceDoodles: D } = await import('../src/components/doodles/space.ts');
const doodles = { rocket: D.home[0], planet: D.home[1], alien: D.home[2], saucer: D.home[3], stars: D.page[1], helmet: D.sections[0], comet: D.sections[1], satellite: D.sections[2], moon: D.sections[5] };
const doodle = (name, x, y, size, turn = 0) => `<svg class="abs" viewBox="0 0 100 100" style="left:${x}mm;top:${y}mm;width:${size}mm;height:${size}mm;transform:rotate(${turn}deg)">${doodles[name].day}</svg>`;

/* ---------- small pieces ---------- */
const BEADS = ['#ee4136', '#169fe0', '#6dbb45', '#ffc21a', '#f7931e', '#7b5bd6'];
const bead = (i, inner, size = 12) => `<span class="bead b${i}" style="width:${size}mm;height:${size}mm">${inner}</span>`;
const iconBead = (i, name, size) => bead(i, icon(name), size);
const item = (i, [ic, title, text], size) => `<div class="item">${iconBead(i, ic, size)}<div><h3>${title}</h3><p>${text}</p></div></div>`;
const pic = (name, x, y, w, h, extra = '', cls = '') => `<div class="abs photo ${cls}" style="left:${x}mm;top:${y}mm;width:${w}mm;height:${h}mm;background-image:url(${photo(name)});${extra}"></div>`;
const box = (x, y, w, inner, extra = '', cls = '') => `<div class="abs ${cls}" style="left:${x}mm;top:${y}mm;width:${w}mm;${extra}">${inner}</div>`;
const svg = (inner) => `<svg class="over" viewBox="0 0 210 297">${inner}</svg>`;
const tel = (n) => `<a href="tel:${n.replaceAll(' ', '')}" class="nw">${n}</a>`;

/** The maze round (x, y): one colour, or a colour per ring. */
const maze = ({ x, y, stroke = 2.4, colors, opacity = 1, turn = 0, ...opts }) => {
  const m = circularMaze(opts);
  return `<g transform="translate(${x} ${y}) rotate(${turn})" fill="none" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}">${m.walls
    .map((d, i) => `<path d="${d}" stroke="${Array.isArray(colors) ? colors[i % colors.length] : colors}"/>`).join('')}</g>`;
};

const pages = [];
const page = (tone, inner, { folio = true, name = '' } = {}) => {
  const n = pages.length + 1;
  const side = n % 2 ? 'r' : 'l';
  pages.push(`<section class="page t-${tone}" id="p${n}"><div class="sheet"><div class="bg"></div>${inner}${folio ? `<div class="folio ${side}"><b>${n}</b>${name}</div>` : ''}</div></section>`);
};

/* ---------- the pages ---------- */
export async function build() {
  pages.length = 0;
  const { welcome: W, programs: P, daycare: DC } = C;

  /* 1 Cover */
  page('sun', `
    <div class="bg" style="background:linear-gradient(175deg,#ffe07a,#ffcb35 45%,#ffb52e)"></div>
    ${svg(`<defs><linearGradient id="fade" x1="0" y1="84" x2="0" y2="122" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="top" maskUnits="userSpaceOnUse" x="-3" y="-3" width="216" height="303"><rect x="-3" y="-3" width="216" height="303" fill="url(#fade)"/></mask></defs><g mask="url(#top)">${maze({ x: 110, y: 184, core: 76, rings: 6, width: 12.5, seed: 9, entry: 215, stroke: 3.4, colors: ['#fff'] })}</g>`)}
    ${pic('cover', 37, 111, 146, 146, '', 'round')}
    <img class="abs" src="${photo('logo')}" style="left:15mm;top:15mm;width:128mm">
    ${box(16, 34.5, 130, `<span class="display" style="font-size:15pt;font-weight:500">Preschool and Day Care, Bengaluru</span>`)}
    ${box(15, 48, 185, `<h1 style="font-size:60pt;line-height:.96">A safe place to<br>grow and learn</h1>`)}
    ${box(15, 263, 180, `<div style="display:flex;align-items:center;justify-content:space-between;background:var(--navy);color:#fff;border-radius:12mm;padding:4mm 9mm">
      <span style="font:600 19pt/1.1 Fredoka">Prospectus</span><span style="font:500 12pt/1.3 Fredoka">Ages ${DC.ages.replace(' to ', ' – ').replace(' years', '')} &nbsp;·&nbsp; Five centres</span></div>`)}
  `, { folio: false });

  /* 2 Statement and contents */
  const inside = [['Welcome', 3], ['Our values', 4], ['How children learn', 5], ['Find your child’s class', 6], ['Our programs', 7], ['A day at Crossmaze', 12], ['Life on stage', 13], ['Safe and secure', 14], ['Our five centres', 15], ['What parents say', 21], ['Questions parents ask', 22], ['Admissions', 23]];
  page('coral', `
    ${pic('dream', -3, -3, 216, 124, 'border-radius:0 0 0 40mm')}
    ${box(15, 139, 180, `<p class="display" style="font-size:37pt;line-height:1.12">${W.statement}</p>`)}
    ${box(15, 218, 180, `<h3 style="margin-bottom:4mm;font-size:16pt">Inside</h3><div style="columns:3;column-gap:8mm">${inside.map(([t, n], i) => `<a href="#p${n}" style="display:flex;align-items:center;gap:3mm;break-inside:avoid;margin-bottom:3mm;font-weight:700">${bead(i % 6, n, 9)}${t}</a>`).join('')}</div>`)}
  `, { folio: false });

  /* 3 Welcome */
  page('sky', `
    ${svg(maze({ x: 205, y: 20, core: 16, rings: 5, width: 10, seed: 4, stroke: 2.6, colors: '#fff', opacity: .9 }))}
    ${doodle('rocket', 166, 14, 34)}
    ${box(15, 20, 142, `<h2>${W.title}</h2>`)}
    ${box(15, 63, 158, `<p class="lead">${W.lead}</p>`)}
    ${pic('kind', 15, 95, 180, 101)}
    ${box(15, 186, 180, `<div style="display:flex;justify-content:space-around">${W.stats.map(([n, l], i) => `<div class="bead b${[0, 1, 2, 3][i]}" style="width:36mm;height:36mm;border-width:1.6mm;align-content:center;text-align:center"><span style="font-size:19pt">${n}</span><span style="font:700 8.8pt/1.2 Nunito;margin-top:1.2mm;width:25mm">${l}</span></div>`).join('')}</div>`)}
    ${box(15, 232, 180, `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10mm">${W.parts.map(([t, x]) => `<div><h3 style="margin-bottom:1.6mm">${t}</h3><p class="muted">${x}</p></div>`).join('')}</div>`)}
  `, { name: 'Welcome' });

  /* 4 Values */
  page('green', `
    ${svg(maze({ x: 12, y: 290, core: 20, rings: 6, width: 11, seed: 12, stroke: 2.6, colors: '#fff', opacity: .9 }))}
    ${box(15, 20, 130, `<h2>The foundation of everything we do</h2>`)}
    ${box(15, 52, 120, `<p class="lead">${C.lines.values}</p>`)}
    ${doodle('stars', 156, 22, 36, 8)}
    ${box(15, 86, 180, `<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm">${C.values.map((v, i) => `<div class="glass" style="padding:6.5mm 6.5mm 6mm;min-height:55mm">${iconBead(i, v[0], 15)}<h3 style="margin:3mm 0 1.2mm;font-size:16pt">${v[1]}</h3><p class="muted" style="font-size:10.8pt">${v[2]}</p></div>`).join('')}</div>`)}
  `, { name: 'Our values' });

  /* 5 Approach */
  page('violet', `
    ${svg(maze({ x: 168, y: 70, core: 63, rings: 4, width: 10, seed: 6, entry: 150, stroke: 2.8, colors: '#fff' }))}
    ${pic('neelMountains', 108, 10, 120, 120, 'background-position:22% 50%', 'round')}
    ${box(15, 24, 88, `<h2>How children learn at Crossmaze</h2>`)}
    ${box(15, 70, 78, `<p class="lead">${C.approach.lead}</p>`)}
    ${box(15, 158, 180, `<div style="display:grid;grid-template-columns:1fr 1fr;gap:9mm 10mm">${C.approach.items.map((v, i) => item([0, 2, 4, 1][i], v, 15)).join('')}</div>`)}
    ${box(15, 241, 180, `<p class="display" style="font-size:15.5pt;line-height:1.3;font-weight:500">${C.lines.approach}</p>`)}
  `, { name: 'How children learn' });

  /* 6 Find your class */
  const stops = [[42, 98], [150, 122], [55, 158], [138, 186]];
  page('sun', `
    ${svg(`<path d="M-6 72C10 100 24 98 42 98C90 98 104 122 150 122C214 122 190 158 150 157C118 156 92 158 55 158C8 158 6 186 52 187C92 188 116 186 157 186C186 186 196 194 216 190" fill="none" stroke="#fff" stroke-width="17" stroke-linecap="round"/><path d="M-6 72C10 100 24 98 42 98C90 98 104 122 150 122C214 122 190 158 150 157C118 156 92 158 55 158C8 158 6 186 52 187C92 188 116 186 157 186C186 186 196 194 216 190" fill="none" stroke="#ffc21a" stroke-width="1.2" stroke-dasharray="0 4" stroke-linecap="round"/>`)}
    ${box(15, 20, 150, `<h2>Which class is right for my child?</h2>`)}
    ${box(15, 50, 150, `<p class="lead">Classes go by your child’s age on 1 June, when the school year starts.</p>`)}
    ${doodle('planet', 168, 22, 28)}
    ${P.map((p, i) => { const [x, y] = stops[i]; return `<a href="#p${7 + i}">${box(x - 13, y - 13, 26, `<span class="bead b${[3, 2, 0, 1][i]}" style="width:26mm;height:26mm;border-width:1.6mm;font-size:23pt">${p.years}+</span>`)}${box(x + 15, y - 6.5, 50, `<h3 style="font-size:16pt;background:#fff;border-radius:8mm;padding:1mm 4mm;display:inline-block" class="nw">${p.name}</h3>`)}</a>`; }).join('')}
    ${box(15, 212, 180, `<table style="font-size:11pt"><tr><th>Class</th><th>Age requirement</th></tr>${P.map((p, i) => `<tr><td><b>${p.name}${p.also ? ` (${p.also})` : ''}</b></td><td>${p.joining}</td></tr>`).join('')}<tr><td><b>${DC.name}</b></td><td>${DC.joining}</td></tr></table>`, 'padding:3mm 5mm', 'glass')}
  `, { name: 'Find your child’s class' });

  /* 7–10 Programs */
  P.forEach((p, i) => {
    const left = i % 2 === 1; // even pages: the photo hangs off the left edge
    const cx = left ? 68 : 142;
    page(p.tone, `
      ${svg(maze({ x: cx, y: 58, core: 76, rings: 3, width: 9.5, seed: 20 + i, entry: left ? 60 : 120, stroke: 3, colors: 'var(--c)' }))}
      ${pic(p.photo, cx - 73, -15, 146, 146, `background-size:auto 100%;background-position:${p.at}`, 'round')}
      ${box(15, 166, 180, `<div style="display:flex;align-items:center;gap:5mm"><h2 style="font-size:46pt" class="nw">${p.name}</h2>${p.also ? `<span class="display" style="font-size:22pt;font-weight:500;color:var(--d);padding-top:3mm">${p.also}</span>` : ''}<span class="pill nw" style="margin-left:auto;font-size:13pt">${p.joining}</span></div><p class="display" style="font-size:16pt;font-weight:500;color:var(--d);margin-top:1mm">${p.headline}</p>`)}
      ${box(15, 201, 90, `<p style="font-size:11.5pt;font-weight:600">${p.lead}</p>${p.text.map((t) => `<p class="muted" style="margin-top:3mm">${t}</p>`).join('')}`)}
      ${box(115, 201, 80, `<h3 style="margin-bottom:2.4mm;font-size:15pt">${p.focusTitle}</h3><ul class="ticks">${p.focus.map((t) => `<li>${icon('check')}${t}</li>`).join('')}</ul>`)}
    `, { name: p.name });
  });

  /* 11 Day care */
  page('violet', `
    ${pic('tunnel', -3, -3, 216, 122, 'border-radius:0 0 40mm 0;background-position:50% 40%')}
    ${box(15, 110, 60, `<span class="pill">${DC.ages}</span>`)}
    ${box(15, 126, 180, `<h2 style="font-size:44pt">${DC.name}</h2><p class="display" style="font-size:16pt;font-weight:500;color:var(--d);margin-top:1mm">${DC.headline}</p>`)}
    ${box(15, 157, 180, `<p style="font-size:11pt;font-weight:600;width:172mm">${DC.lead}</p>`)}
    ${box(15, 172, 180, `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4mm">${DC.ways.map(([ic, t, x], i) => `<div class="glass" style="padding:4.5mm">${iconBead([3, 4, 0, 1][i], ic, 12)}<h3 style="margin:2mm 0 1mm">${t}</h3><p class="muted" style="font-size:9.2pt;line-height:1.4">${x[0].toUpperCase() + x.slice(1)}.</p></div>`).join('')}</div>`)}
    ${box(15, 229, 48, `<div class="bead b2" style="width:46mm;height:46mm;border-width:1.8mm;align-content:center;text-align:center"><span style="font-size:36pt">1:6</span><span style="font:700 10pt/1.2 Nunito;width:32mm">adult-to-child ratio</span></div>`)}
    ${box(70, 226, 125, `<h3 style="margin-bottom:2mm;font-size:15pt">What’s included</h3><ul class="ticks">${DC.includes.map((t) => `<li>${icon('check')}${t}</li>`).join('')}</ul>`)}
  `, { name: DC.name });

  /* 12 A day */
  const dayStops = [[29, 84], [121, 108], [29, 148], [121, 172], [29, 212], [121, 236]];
  const road = 'M-8 74C4 82 14 84 29 84C74 84 80 108 121 108C214 108 216 144 160 145C120 147 80 148 29 148C-14 150 -12 172 40 172L121 172C214 172 216 208 160 209C120 211 80 212 29 212C-14 214 -12 236 40 236L121 236C164 236 196 246 218 240';
  page('sky', `
    ${svg(`<path d="${road}" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/><path d="${road}" fill="none" stroke="#169fe0" stroke-width="1.1" stroke-dasharray="0 4" stroke-linecap="round"/>`)}
    ${box(15, 20, 140, `<h2>Busy, happy little days</h2>`)}
    ${box(15, 36, 140, `<p class="lead">${C.lines.day}</p>`)}
    ${doodle('alien', 166, 18, 30)}
    ${C.day.map((d, i) => { const [x, y] = dayStops[i]; return box(x - 10, y - 10, 20, iconBead([3, 1, 0, 5, 2, 6][i], d[0], 20)) + box(x + 13, y - 11, 63, `<h3 style="font-size:14.5pt" class="nw">${d[1]}</h3><p style="font-size:10pt;line-height:1.4;margin-top:.6mm">${d[2]}</p>`, 'background:#fff;border-radius:5mm;padding:3mm 4.4mm 3.4mm'); }).join('')}
  `, { name: 'A day at Crossmaze' });

  /* 13 Stage */
  page('navy', `
    ${pic('stageDance', -3, -3, 216, 118, 'border-radius:0;background-position:50% 62%')}
    ${pic('stageGarlands', 15, 121, 87, 62, 'background-position:80% 40%')}
    ${pic('stageFloor', 108, 121, 108, 62, 'border-radius:6mm 0 0 6mm;background-position:50% 60%')}
    ${pic('stageSpeech', 108, 189, 108, 84, 'border-radius:6mm 0 0 6mm;background-position:60% 40%')}
    ${box(15, 194, 86, `<h2>Moments that build confidence</h2><p style="margin:4mm 0">${C.lines.stage}</p><div class="chips">${C.extras.map(([ic, t]) => `<span class="chip">${icon(ic)}${t}</span>`).join('')}</div>`)}
  `, { name: 'Life on stage' });

  /* 14 Facilities */
  page('coral', `
    ${svg(maze({ x: 200, y: 10, core: 14, rings: 6, width: 10, seed: 15, stroke: 2.6, colors: '#fff', opacity: .9 }))}
    ${box(15, 20, 150, `<h2>Safe, secure and creative</h2>`)}
    ${box(15, 36, 130, `<p class="lead">${C.lines.safe}</p>`)}
    ${pic('ananthSlide', 15, 66, 118, 76)}
    ${pic('nap', 138, 66, 57, 76, 'background-position:30% 50%')}
    ${box(15, 154, 180, `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8mm 10mm">${C.facilities.map((v, i) => item(i % 6, v, 13)).join('')}</div>`)}
  `, { name: 'Safe and secure' });

  /* 15 Map and table */
  const km = 17.2;
  const [lat0, lng0] = [12.8394, 77.6535];
  const at = ([lat, lng]) => [105 + (lng - lng0) * 108.55 * km, 116 - (lat - lat0) * 110.6 * km];
  const tones = { coral: 0, sun: 3, green: 2, sky: 1, violet: 5 };
  const centrePage = (slug) => 16 + C.centres.findIndex((c) => c.slug === slug);
  const label = { 'crossmaze-snn-greenbay': 1, 'crossmaze-neeladri': 1, 'crossmaze-ananth-nagar': 1 }; // names on the pin's left
  page('green', `
    ${box(15, 20, 150, `<h2>Five centres, one near you</h2>`)}
    ${box(15, 36, 160, `<p class="lead">Across Electronic City and Begur. Book a visit to the centre closest to home or work.</p>`)}
    ${box(15, 64, 180, '', 'height:104mm', 'glass')}
    <svg class="over" viewBox="0 0 210 297"><defs><clipPath id="m"><rect x="15" y="64" width="180" height="104" rx="6"/></clipPath></defs><g clip-path="url(#m)">${maze({ x: 105, y: 116, core: 10, rings: 10, width: 10.5, seed: 31, stroke: 2.2, colors: '#dcefd2' })}</g>
      <g stroke="#0a2463" stroke-width=".7" stroke-linecap="round"><path d="M22 160h${2 * km}M22 158.4v3.2M${22 + 2 * km} 158.4v3.2"/></g><path d="M72 160.5l-3.4-8-3.4 8 3.4-2z" fill="#0a2463"/></svg>
    ${box(22, 153, 40, '2 km', 'font:600 9pt/1 Fredoka')}${box(71.5, 155, 10, 'N', 'font:600 9pt/1 Fredoka;text-align:center')}
    ${C.centres.map((c) => { const [x, y] = at(c.at); const [dx, dy, al] = label[c.slug] ? [-58, -4.6, 'right'] : [8, -4.6, 'left']; return `<a href="#p${centrePage(c.slug)}">${box(x - 8, y - 8, 16, iconBead(tones[c.tone], 'map-pin', 16))}${box(x + dx, y + dy, 50, `<div style="text-align:${al}"><span class="display" style="background:#fff;border-radius:6mm;padding:1.4mm 3.4mm;font-size:13pt;display:inline-block">${c.name}</span></div>`)}</a>`; }).join('')}
    ${box(15, 177, 180, `<table><tr><th>Centre</th><th>Carpet area</th><th>Day care ratio</th><th>Call</th><th>Page</th></tr>${C.centres.map((c) => `<tr><td><a href="#p${centrePage(c.slug)}"><b style="font-size:11.5pt">${c.name}</b><br><span class="muted" style="font-size:9pt">${c.area}</span></a></td><td class="nw">${c.size}</td><td class="nw">${c.ratio && `${c.ratio} adult-to-child`}</td><td><b>${tel(c.phone)}</b></td><td>${centrePage(c.slug)}</td></tr>`).join('')}</table>`, 'padding:3mm 5mm', 'glass')}
  `, { name: 'Our five centres' });

  /* 16–20 Centres */
  for (const [i, c] of C.centres.entries()) {
    const flip = i % 2 === 1;
    const url = `/branch/${c.slug}`;
    // A centre with more than five classes (two Play Groups, say) gets a taller box.
    const boxes = 49 + Math.max(0, c.batches.length - 5) * 4;
    page(c.tone, `
      ${pic(c.photos[0], -3, -3, 216, 108, flip ? 'border-radius:0 0 0 40mm' : 'border-radius:0 0 40mm 0')}
      ${box(15, 109, 118, `<h2 style="font-size:38pt" class="nw">${c.name}</h2><p class="display" style="font-size:13pt;font-weight:500;color:var(--d);margin-top:1mm">${c.area}</p>`)}
      ${box(137, 111, 58, `<div style="display:flex;gap:3mm">${[[c.size.split(' ')[0], 'sq ft<br>carpet area'], ...(c.ratio ? [[c.ratio, 'adult-to-child<br>ratio in day care']] : [])].map(([n, t]) => `<div style="text-align:center;flex:1;padding:2.6mm 1mm" class="glass"><span class="display" style="font-size:18pt">${n}</span><br><span style="font-weight:700;font-size:8.4pt;line-height:1.2;display:block">${t}</span></div>`).join('')}</div>`)}
      ${box(15, 136, 100, `<p style="font-size:11pt;font-weight:600">${c.lead}</p><p class="muted" style="margin-top:2mm">${c.text}</p>`)}
      ${pic(c.photos[1], 121, 137, 74, 46)}
      ${pic(c.photos[2], 121, 186, 35.5, 31)}
      ${pic(c.photos[3], 159.5, 186, 35.5, 31)}
      ${box(15, 181, 101, `<h3 style="font-size:15pt;margin-bottom:1.6mm">At this centre</h3><ul class="ticks" style="columns:2;column-gap:4mm">${c.amenities.map(([ic, t]) => `<li class="nw">${icon('check')}${t}</li>`).join('')}</ul>`)}
      ${box(15, 223, 78, `<h3 style="margin:.6mm 0 .4mm 2mm">Timings</h3><table class="tight">${c.batches.map(([n, t]) => `<tr><td><b class="nw">${n}</b></td><td style="text-align:right" class="nw">${t}</td></tr>`).join('')}</table>`, `padding:2mm 2.4mm;height:${boxes}mm`, 'glass')}
      ${box(97, 223, 98, `<div style="display:flex;gap:4mm;height:100%"><div style="flex:1"><h3>Visit us</h3><p style="font-size:9.4pt;line-height:1.4;margin:1mm 0 2mm">${c.address.join('<br>')} ${c.pin}</p><p class="display" style="font-size:15pt">${tel(c.phone)}</p></div><a href="${C.SITE}${url}?utm_source=prospectus&utm_medium=pdf" style="width:31mm;flex:none;text-align:center;font-weight:700;font-size:8.8pt;line-height:1.25">${await qr(url)}<span style="display:block;margin-top:1.4mm">Scan to book a visit</span></a></div>`, `padding:4mm 5mm;height:${boxes}mm`, 'glass')}
    `, { name: c.name });
  }

  /* 21 Testimonials */
  const T = C.testimonials;
  const quote = ([q, n, d], i, size = 11) => `<div class="glass" style="padding:6mm 7mm;break-inside:avoid;margin-bottom:6mm"><p style="font-size:${size}pt;font-weight:600;line-height:1.45">“${q}”</p><div style="display:flex;align-items:center;gap:3mm;margin-top:3mm">${iconBead([0, 1, 2, 4, 5][i], 'heart', 9)}<div><p style="font:600 11pt/1.2 Fredoka;color:var(--navy)">${n}</p><p class="muted" style="font-size:9pt;line-height:1.3">${d}</p></div></div></div>`;
  page('coral', `
    ${svg(maze({ x: 150, y: 58, core: 58, rings: 4, width: 11, seed: 41, entry: 140, stroke: 2.8, colors: '#fff' }))}
    ${pic('stageJungle', 95, 3, 110, 110, 'background-size:auto 116%;background-position:52% 10%', 'round')}
    ${box(15, 24, 78, `<h2 style="font-size:36pt">What parents say</h2>`)}
    ${box(15, 124, 180, `<p class="display" style="font-size:22pt;line-height:1.22">“${T[0][0]}”</p><p style="margin-top:2.4mm;font-weight:700">${T[0][1]} <span class="muted" style="font-weight:400">${T[0][2]}</span></p>`)}
    ${box(15, 163, 180, `<div style="columns:2;column-gap:7mm">${T.slice(1).map((t, i) => quote(t, i, 10)).join('')}</div>`)}
  `, { name: 'What parents say' });

  /* 22 FAQs */
  page('violet', `
    ${svg(maze({ x: 205, y: 285, core: 18, rings: 6, width: 11, seed: 8, stroke: 2.6, colors: '#fff', opacity: .9 }))}
    ${box(15, 20, 140, `<h2>Questions parents ask us</h2>`)}
    ${doodle('saucer', 164, 16, 32)}
    ${box(15, 50, 180, C.faqs.map(([q, a], i) => `<div class="item glass" style="padding:6mm 6mm;margin-bottom:5.4mm;align-items:center">${bead(i % 6, '?', 13)}<div><h3>${q}</h3><p style="font-size:10.6pt">${a}</p></div></div>`).join(''))}
  `, { name: 'Questions parents ask' });

  /* 23 Admissions */
  page('sun', `
    ${doodle('comet', 162, 16, 34)}
    ${box(15, 20, 150, `<h2>Admissions are open</h2>`)}
    ${box(15, 36, 150, `<p class="lead">From your first question to your child’s first day, we are with you at every step.</p>`)}
    ${box(15, 61, 180, `<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm">${C.steps.map(([ic, t, x], i) => `<div class="glass" style="padding:8mm 8mm;min-height:47mm">${`<div style="display:flex;align-items:center;gap:4mm">${bead([0, 1, 2, 5][i], i + 1, 16)}<h3 style="font-size:17pt">${t}</h3></div>`}<p class="muted" style="margin-top:3.4mm;font-size:11.5pt">${x}</p></div>`).join('')}</div>`)}
    ${box(15, 184, 180, `<div style="display:flex;gap:9mm;align-items:center"><div style="flex:1"><h3 style="font-size:17pt;margin-bottom:2mm">Call the centre nearest you</h3><table style="font-size:11.5pt">${C.centres.map((c) => `<tr><td><b>${c.name}</b></td><td style="text-align:right"><b>${tel(c.phone)}</b></td></tr>`).join('')}</table><p style="margin-top:3mm">Or write to <a class="strong" href="mailto:${C.contact.email}">${C.contact.email}</a></p></div><a href="${C.SITE}/contact?utm_source=prospectus&utm_medium=pdf" style="width:56mm;text-align:center;font:600 12pt/1.3 Fredoka;color:var(--navy)">${await qr('/contact')}<span style="display:block;margin-top:2.5mm">Scan to send an enquiry</span></a></div>`, 'padding:7mm 8mm', 'glass')}
  `, { name: 'Admissions' });

  /* 24 Back cover: the maze to solve */
  page('sky', `
    <div class="bg" style="background:linear-gradient(175deg,#3bb4ee,#169fe0 50%,#0d7fc4)"></div>
    ${box(15, 18, 180, `<h2 style="color:#fff;text-align:center">Can you find the way<br>to the stars?</h2><p style="color:#fff;text-align:center;font-weight:700;font-size:12pt;margin-top:2mm">Start at the rocket and follow the path with your finger.</p>`)}
    ${svg(`<circle cx="105" cy="146" r="78" fill="#fff"/>` + maze({ x: 105, y: 146, core: 16, rings: 6, width: 9.8, seed: 12, entry: 215, stroke: 2.2, colors: BEADS }))}
    ${doodle('stars', 93, 134, 24)}
    ${doodle('rocket', 14, 72, 32, 80)}
    <img class="abs" src="${photo('logo')}" style="left:45mm;top:236mm;width:120mm">
    ${box(15, 257, 180, `<p style="color:#fff;text-align:center;font:500 13pt/1.45 Fredoka">Preschool and Day Care, Bengaluru<br><a href="${C.SITE}/?utm_source=prospectus&utm_medium=pdf">www.crossmaze.in</a> &nbsp;·&nbsp; ${tel(C.contact.phone)} &nbsp;·&nbsp; ${C.contact.email}</p><p style="color:#fff;text-align:center;font-size:8.6pt;margin-top:2.4mm">© ${C.contact.legal}</p>`)}
  `, { folio: false });

  const font = (pkg, file) => pathToFileURL(require.resolve(`@fontsource-variable/${pkg}/files/${file}`)).href;
  return `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><title>Crossmaze Preschool and Day Care: Prospectus</title><style>
    @font-face{font-family:Fredoka;font-weight:300 700;src:url(${font('fredoka', 'fredoka-latin-wght-normal.woff2')})}
    @font-face{font-family:Nunito;font-weight:200 1000;src:url(${font('nunito', 'nunito-latin-wght-normal.woff2')})}
    ${readFileSync(join(here, 'style.css'), 'utf8')}</style></head><body>${pages.join('')}</body></html>`;
}

/* ---------- PDFs and pages ---------- */
/**
 * Makes the prospectus in `out`: crossmaze-prospectus.pdf, crossmaze-prospectus-print.pdf and, for the website,
 * web/<page>.webp and web/<page>-s.webp with each page's name, words and links in web/pages.json.
 * Returns what doesn't fit on its page: when there is anything, the result shouldn't be used.
 */
export async function make(content = base, out = join(here, 'out')) {
  C = content;
  await preparePhotos();
  mkdirSync(join(out, 'web'), { recursive: true });
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const wrong = new Set();
  try {
    for (const kind of ['digital', 'print']) {
      small = kind === 'digital';
      writeFileSync(join(out, `${kind}.html`), (await build()).replace('<body>', `<body class="${kind}">`));
    }
    await Promise.all(['digital', 'print'].map(async (kind) => {
      const file = join(out, `${kind}.html`);
      const tab = await browser.newPage({ deviceScaleFactor: 1.75 });
      await tab.goto(pathToFileURL(file).href);
      await tab.evaluate(() => document.fonts.ready);
      // Anything that spills out of its page, or text boxes that run into each other, is a mistake.
      for (const line of await tab.evaluate(overlaps)) wrong.add(line);
      const [width, height] = kind === 'print' ? ['216mm', '303mm'] : ['210mm', '297mm'];
      await tab.pdf({ path: join(out, `crossmaze-prospectus${kind === 'print' ? '-print' : ''}.pdf`), width, height, printBackground: true, tagged: true, outline: false });
      if (kind === 'digital') writeFileSync(join(out, 'web', 'pages.json'), JSON.stringify(await webPages(tab, join(out, 'web'))));
      await tab.close();
    }));
  } finally {
    await browser.close();
  }
  return [...wrong];
}

/** Saves each page as a picture in two sizes. Links: [address or #p<page>, label, left, top, width, height in %]. */
async function webPages(tab, dir) {
  const list = [];
  const saving = [];
  for (const [i, el] of (await tab.$$('.page')).entries()) {
    const png = await el.screenshot();
    saving.push(sharp(png).resize(1390).webp({ quality: 84 }).toFile(join(dir, `${i + 1}.webp`)),
      sharp(png).resize(780).webp({ quality: 80 }).toFile(join(dir, `${i + 1}-s.webp`)));
    list.push(await el.evaluate((page) => {
      const p = page.getBoundingClientRect();
      const pc = (n, of) => Number(((n / of) * 100).toFixed(2));
      const words = (el) => el.innerText.replace(/\s+/g, ' ').trim();
      return {
        name: words(page.querySelector('h1, h2, .display')),
        text: words(page),
        links: [...page.querySelectorAll('a[href]')].map((a) => {
          const range = document.createRange(); range.selectNodeContents(a);
          const r = range.getBoundingClientRect();
          return [a.getAttribute('href'), words(a), pc(r.left - p.left, p.width), pc(r.top - p.top, p.height), pc(r.width, p.width), pc(r.height, p.height)];
        }),
      };
    }));
  }
  await Promise.all(saving);
  list[0].name = 'Cover';
  return list;
}

function overlaps() {
  const out = [];
  for (const page of document.querySelectorAll('.page')) {
    const sheet = page.querySelector('.sheet').getBoundingClientRect();
    const mm = sheet.width / 210;
    const boxes = [...page.querySelectorAll('.sheet > .abs, .sheet > a > .abs, .folio')].filter((b) => b.textContent.trim() && b.tagName !== 'svg').map((b) => {
      const range = document.createRange(); range.selectNodeContents(b);
      const [a, r] = [range.getBoundingClientRect(), b.classList.contains('glass') ? b.getBoundingClientRect() : range.getBoundingClientRect()];
      if (b.classList.contains('glass') && a.bottom > r.bottom + 1) out.push(`${page.id}: text spills out of its box by ${((a.bottom - r.bottom) / mm).toFixed(1)}mm: ${b.textContent.trim().slice(0, 40)}`);
      return [r, b.textContent.trim().slice(0, 40)];
    });
    for (const [r, t] of boxes) if (r.bottom > sheet.bottom - 6 * mm || r.right > sheet.right - 8 * mm || r.left < sheet.left + 8 * mm) out.push(`${page.id}: too close to the edge: ${t}`);
    boxes.forEach(([a, s], i) => boxes.slice(i + 1).forEach(([b, t]) => {
      const [w, h] = [Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)];
      if (w > mm && h > mm) out.push(`${page.id}: "${s}" and "${t}" overlap by ${(h / mm).toFixed(1)}mm`);
    }));
  }
  return out;
}

/* ---------- is it all still on the website? ---------- */
async function check() {
  C = base;
  const paths = ['/', '/about', '/our-programs', '/contact', ...C.centres.map((c) => `/branch/${c.slug}`)];
  const plain = (s) => s.replace(/<(script|style)\b.*?<\/\1>/gs, ' ').replace(/<[^>]+>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const web = Object.fromEntries(await Promise.all(paths.map(async (p) => [p, plain(await (await fetch(C.SITE + p)).text())])));
  const all = Object.values(web).join('|');
  let missing = 0;
  const look = (value, where, text) => {
    if (Array.isArray(value)) return value.forEach((v, i) => look(v, `${where}[${i}]`, text));
    if (value && typeof value === 'object') return Object.entries(value).forEach(([k, v]) => /^(id|slug|tone|photos?|at|years|confirmed)$/.test(k) || look(v, `${where}.${k}`, text));
    if (typeof value !== 'string' || (where.endsWith('[0]') && /^[a-z]+(-[a-z0-9]+)*$/.test(value))) return; // an icon's name
    for (const part of value.split(/(?<=[.!?])\s+(?=[A-Z])/)) if (!part.split(/ \(|\)/).every((bit) => text.includes(plain(bit)))) { missing++; console.log(`${where}: ${part}`); }
  };
  for (const [name, value] of Object.entries(C)) if (!['SITE', 'photos', 'photoPlaces', 'centres'].includes(name)) look(value, name, all);
  for (const c of C.centres) look(c, c.name, web[`/branch/${c.slug}`]);
  console.log(missing ? `\n${missing} not found on the website: update content.mjs.` : 'Everything is on the website.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) await check();
  else {
    for (const line of await make()) console.warn(line);
    console.log(`Saved in ${join(here, 'out')}`);
  }
}
