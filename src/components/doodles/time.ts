// Time Travellers: a trip in a little time machine (a baby triceratops in flying goggles, a smiling time
// machine with a clock for a window, an alarm clock, a pterodactyl, a fossil ammonite, hatching dinosaur
// eggs, an hourglass, a castle, a volcano that puffs a heart, footprints and a compass) in coral,
// turquoise, gold, leaf green, rose and plum, all round and chubby. Soft sunrise pastels by day; at
// night, clearer mid-tones that glow in the wine-red time tunnel (dimmed pastels turn grey).
import { type Doodle, type ThemeDoodles } from './shared';

type Tone = 'coral' | 'turquoise' | 'gold' | 'leaf' | 'rose' | 'plum' | 'cream';

/**
 * Main colour, a shade for details, and a deep shade of the same hue for faces (eyes, smiles), picked
 * so every face stands out clearly from its body: at least 3:1 by day and 4.5:1 at night.
 */
type Paints = [string, string, string];

/** Pastel enough to sit quietly behind text, like a sky at sunrise. */
const pastel = {
  coral: ['#ffb5a3', '#ff917b', '#8f3420'],
  turquoise: ['#aee9e2', '#66ccc2', '#147f7c'],
  gold: ['#ffe08c', '#ffc955', '#b4571c'],
  leaf: ['#cbecb0', '#a3da83', '#477f2e'],
  rose: ['#ffcdd4', '#ffabb9', '#c2476a'],
  plum: ['#dfc0f2', '#c496e1', '#7b3ba3'],
  cream: ['#fff4dc', '#ffcf8c', '#a8432a'],
} satisfies Record<Tone, Paints>;

/** The night versions of the pastels: more colour, less light, so they glow in the dark tunnel. */
const night = {
  coral: ['#ff9079', '#f76d58', '#6e1a1c'],
  turquoise: ['#4fdccf', '#29b9ae', '#0d5652'],
  gold: ['#ffe07a', '#ffca4a', '#7a3a08'],
  leaf: ['#8fdc74', '#67c158', '#235c1f'],
  rose: ['#ff9fb6', '#f77b99', '#86203f'],
  plum: ['#d59cf6', '#b977e6', '#561f7c'],
  cream: ['#fff6da', '#ffdb9c', '#7c2418'],
} satisfies Record<Tone, Paints>;

/** All the tones by day or at night, for the parts a doodle borrows from another tone (goggles, flags, sand…). */
const tones = (atNight: boolean): Record<Tone, Paints> => (atNight ? night : pastel);

/** Draws a doodle from its tone's paints ([main, shade, face]), by day or at night. */
type Draw = (paints: Paints, atNight: boolean) => string;

/** Soft highlights: white by day, a pale blush at night (pure white glares on the dark page). */
const shine = (atNight: boolean) => (atNight ? '#ffeae6' : '#fff');

/** `hex` mixed with white: `k` = 0 keeps the colour, 1 is white. */
const tint = (hex: string, k: number) =>
  `#${[1, 3, 5]
    .map((i) =>
      Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

/** A number rounded to one decimal, and the point at `deg` degrees (0 = right, clockwise) on a circle round (cx, cy) as "x y". */
const r1 = (v: number) => String(Math.round(v * 10) / 10);
const at = (cx: number, cy: number, r: number, deg: number) =>
  `${r1(cx + r * Math.cos((deg * Math.PI) / 180))} ${r1(cy + r * Math.sin((deg * Math.PI) / 180))}`;

/** Two round eyes with a glint in each, `gap` apart and centred on `cx`. */
const eyes = (cx: number, y: number, gap: number, r: number, colour: string, glint: string) =>
  [cx - gap / 2, cx + gap / 2]
    .map(
      (x) =>
        `<circle cx="${r1(x)}" cy="${y}" r="${r}" fill="${colour}"/>` +
        `<circle cx="${r1(x + r * 0.32)}" cy="${r1(y - r * 0.36)}" r="${r1(r * 0.34)}" fill="${glint}"/>`,
    )
    .join('');

/** A smile `w` wide, centred on `cx`. */
const smile = (cx: number, y: number, w: number, colour: string, width = 3) =>
  `<path d="M${r1(cx - w / 2)} ${y}c${r1(w * 0.25)} ${r1(w * 0.36)} ${r1(w * 0.75)} ${r1(w * 0.36)} ${w} 0" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round"/>`;

/** Rosy cheeks, `gap` apart and centred on `cx`. */
const cheeks = (cx: number, y: number, gap: number, r: number, colour: string) =>
  `<g fill="${colour}" fill-opacity=".8">${[cx - gap / 2, cx + gap / 2]
    .map((x) => `<ellipse cx="${r1(x)}" cy="${y}" rx="${r}" ry="${r1(r * 0.75)}"/>`)
    .join('')}</g>`;

/** Little rounded spikes round the edge of a baby triceratops's frill (a circle of radius `r`), one at each of `degs`. */
const spikes = (cx: number, cy: number, r: number, degs: number[], fill: string) =>
  `<path d="${degs
    .map((deg) => `M${at(cx, cy, r - 2, deg - 8.5)}L${at(cx, cy, r + 3.6, deg)}L${at(cx, cy, r - 2, deg + 8.5)}z`)
    .join('')}" fill="${fill}" stroke="${fill}" stroke-width="3" stroke-linejoin="round"/>`;

/**
 * The hero: a chubby baby triceratops in round flying goggles, waving a paw hello. Wide and low, with its
 * tail tapering up at the left, so it keeps clear of the home page title.
 */
const triceratops: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const [horn, spike] = t.gold;
  const [glass, rim] = t.turquoise;
  const toes = (x: number) => [0, 4.2, 8.4].map((dx) => `<circle cx="${r1(x + dx)}" cy="81.2" r="1.9"/>`).join('');
  const goggle = (x: number) =>
    `<circle cx="${x}" cy="38" r="8.7" fill="${tint(glass, atNight ? 0.72 : 0.82)}" stroke="${rim}" stroke-width="3.6"/>` +
    `<circle cx="${x}" cy="38.6" r="5" fill="${face}"/><circle cx="${r1(x + 1.8)}" cy="36.6" r="1.9" fill="${s}"/>` +
    `<circle cx="${r1(x - 1.7)}" cy="40.8" r=".9" fill="${s}" fill-opacity=".8"/>`;
  return (
    // The far back leg and the waving paw, then the body with its tail, two sturdy legs and some spots.
    `<path d="M33 66h11.5v13.5a4 4 0 0 1-4 4H37a4 4 0 0 1-4-4z" fill="${shade}"/>` +
    `<path d="M70 66C80 67.5 90 63 92 50.5" fill="none" stroke="${main}" stroke-width="10.6" stroke-linecap="round"/>` +
    `<g fill="${horn}"><circle cx="87.6" cy="46.2" r="2"/><circle cx="92.3" cy="44.8" r="2"/><circle cx="96.7" cy="46.7" r="2"/></g>` +
    `<path d="M3.5 41C3 36.8 7.5 36 9 39.8 12 47 17 49.5 23 47.5 33 40.5 50 41 64 47 71 52 74 60 72 68 71 73 68 75 64 75H24C13 74.5 7.5 67 5.6 58.5 4.5 52.5 4 46.5 3.5 41z" fill="${main}"/>` +
    `<path d="M17 60h15.5v18.5a5 5 0 0 1-5 5H22a5 5 0 0 1-5-5zM54 62h15.5v16.5a5 5 0 0 1-5 5H59a5 5 0 0 1-5-5z" fill="${main}"/>` +
    `<g fill="${horn}">${toes(20.6)}${toes(57.6)}</g>` +
    `<g fill="${shade}"><circle cx="25" cy="55" r="3.8"/><circle cx="16" cy="58.5" r="2.4"/><circle cx="33.5" cy="62" r="2.6"/></g>` +
    // The spiky frill, the brow horns and the head with its paler snout.
    spikes(56, 37, 26.5, [128, 160, 192, 224, 256, 288, 320, 352, 384], spike) +
    `<circle cx="56" cy="37" r="26.5" fill="${shade}"/>` +
    `<path d="M44.5 27C44.5 19 43 13 40 8 47.5 10 53.5 16 55 24zM75.5 27C75.5 19 77 13 80 8 72.5 10 66.5 16 65 24z" fill="${horn}" stroke="${horn}" stroke-width="2.6" stroke-linejoin="round"/>` +
    `<path d="M38.5 39C38.5 26 48 19 60 19S81.5 26 81.5 39C81.5 42.5 84 44.5 84 49.5 84 58 73.5 62.5 60 62.5S36 58 36 49.5C36 44.5 38.5 42.5 38.5 39z" fill="${main}"/>` +
    `<ellipse cx="60" cy="53.5" rx="15.5" ry="7.8" fill="${tint(main, atNight ? 0.25 : 0.45)}"/>` +
    // The third horn, standing up behind the goggles (on the snout it looked like a beak), then the goggles and
    // their strap, the nostrils, cheeks and smile.
    `<path d="M55.8 32C57 27 58.3 23.5 60 20.5 61.7 23.5 63 27 64.2 32z" fill="${horn}" stroke="${horn}" stroke-width="2.4" stroke-linejoin="round"/>` +
    `<path d="M38.3 35h5v6h-5.5zM76.5 35h5.2l.5 6h-5.7z" fill="${rim}"/>` +
    goggle(50.3) +
    goggle(69.7) +
    `<g fill="${face}" fill-opacity=".7"><circle cx="56.6" cy="50" r="1.25"/><circle cx="63.4" cy="50" r="1.25"/></g>` +
    cheeks(60, 52, 36, 3.6, t.rose[1]) +
    smile(60, 53.5, 12, face, 2.9)
  );
};

/** A swirl of `halves` half circles round (cx, cy), each `step` wider than the one before. */
const swirl = (cx: number, cy: number, step: number, halves: number) => {
  let x = cx;
  const arcs = Array.from({ length: halves }, (_, i) => {
    const r = step * (i + 1);
    x += (i % 2 ? -2 : 2) * r;
    return `A${r1(r)} ${r1(r)} 0 0 1 ${r1(x)} ${cy}`;
  });
  return `M${cx} ${cy}${arcs.join('')}`;
};

/**
 * The time machine: a smiling round capsule with a clock for a window and a propeller on top, whirling out
 * of a golden swirl of time.
 */
const timeMachine: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const dots = [0, 90, 180, 270]
    .map((deg) => {
      const [x, y] = at(57, 48, 9.2, deg).split(' ');
      return `<circle cx="${x}" cy="${y}" r="1.5"/>`;
    })
    .join('');
  return (
    `<path d="${swirl(27, 68, 4.3, 5)}" fill="none" stroke="${t.gold[1]}" stroke-width="4.6" stroke-linecap="round"/>` +
    `<path d="M10 38a30 30 0 0 1 9-13M24 18h.1" fill="none" stroke="${t.coral[1]}" stroke-width="4.4" stroke-linecap="round"/>` +
    `<g transform="rotate(9 57 55)">` +
    `<path d="M57 30V17" stroke="${shade}" stroke-width="4.6" stroke-linecap="round"/>` +
    `<g fill="${t.coral[1]}"><ellipse cx="44.5" cy="14" rx="12.5" ry="4.4"/><ellipse cx="69.5" cy="14" rx="12.5" ry="4.4"/></g>` +
    `<circle cx="57" cy="14" r="4.4" fill="${t.gold[1]}"/>` +
    `<path d="M44 79l-4 8M70 79l4 8" stroke="${t.coral[1]}" stroke-width="7" stroke-linecap="round"/>` +
    `<circle cx="57" cy="55" r="27" fill="${main}"/>` +
    `<path d="M36 46a22 22 0 0 1 8-9.5" fill="none" stroke="${s}" stroke-width="3" stroke-linecap="round" stroke-opacity=".75"/>` +
    `<circle cx="57" cy="48" r="14" fill="${t.cream[0]}" stroke="${t.gold[1]}" stroke-width="4.4"/><g fill="${shade}">${dots}</g>` +
    `<path d="M57 48l-5-4.6M57 48l6.5-5.6" stroke="${face}" stroke-width="3" stroke-linecap="round"/><circle cx="57" cy="48" r="2.4" fill="${t.coral[1]}"/>` +
    eyes(57, 69, 15, 3, face, s) +
    cheeks(57, 73.5, 25, 2.9, t.rose[1]) +
    smile(57, 73, 9, face, 2.6) +
    `</g>`
  );
};

/** A smiling alarm clock with two bells, its hands raised over its eyes like happy eyebrows. */
const alarmClock: Draw = ([main, shade], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const [dial, , face] = t.cream;
  return (
    `<path d="M33 82l-6 8.5M67 82l6 8.5" stroke="${shade}" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M41 20a9 8 0 0 1 18 0" fill="none" stroke="${shade}" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M13.5 35a14 14 0 0 1 23.5-14.5zM86.5 35A14 14 0 0 0 63 20.5z" fill="${t.coral[1]}"/>` +
    `<circle cx="50" cy="55" r="32.5" fill="${main}"/><circle cx="50" cy="55" r="25" fill="${dial}"/>` +
    `<g fill="${shade}"><circle cx="50" cy="34.5" r="1.8"/><circle cx="70.5" cy="55" r="1.8"/><circle cx="29.5" cy="55" r="1.8"/></g>` +
    `<path d="M50 49l-7-7M50 49l9-6" stroke="${t.turquoise[1]}" stroke-width="3.6" stroke-linecap="round"/><circle cx="50" cy="49" r="2.6" fill="${t.coral[1]}"/>` +
    eyes(50, 57, 17, 3.7, face, s) +
    cheeks(50, 64, 28, 3.8, t.coral[1]) +
    smile(50, 64, 12, face, 3.2) +
    `<path d="M23 48a28 28 0 0 1 9-14" fill="none" stroke="${s}" stroke-width="3.2" stroke-linecap="round" stroke-opacity=".75"/>`
  );
};

/** A round little pterodactyl gliding along with a long smile, a coral crest and a cream tummy. */
const pterodactyl: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const wing = 'M47 52C40 39 25 26 5 23.5 9 31 12 37 12.5 46 19 43.5 25.5 46 29 53.5 34 51.5 39 56 41.5 64z';
  return (
    `<g fill="${shade}" stroke="${shade}" stroke-width="4" stroke-linejoin="round"><path d="${wing}"/><path d="${wing}" transform="matrix(-1 0 0 1 100 0)"/></g>` +
    `<g fill="${shade}"><ellipse cx="44" cy="77" rx="4" ry="5.5" transform="rotate(14 44 77)"/><ellipse cx="56" cy="77" rx="4" ry="5.5" transform="rotate(-14 56 77)"/></g>` +
    `<ellipse cx="50" cy="62" rx="13" ry="15.5" fill="${main}"/><ellipse cx="50" cy="66" rx="8" ry="9.5" fill="${t.cream[0]}" fill-opacity=".9"/>` +
    `<path d="M40 34C34 26 27 20 17 17 30 11.5 46 14 55 27z" fill="${t.coral[1]}" stroke="${t.coral[1]}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M60 34.5C71 35 81 38.5 90 44.5 80 47.5 68 48.5 58 47.5z" fill="${main}" stroke="${main}" stroke-width="3" stroke-linejoin="round"/>` +
    `<circle cx="50" cy="39" r="15" fill="${main}"/>` +
    eyes(51.5, 37, 12.5, 3.7, face, s) +
    `<path d="M52 45.5c7 2.2 15 2.2 24-.2" fill="none" stroke="${face}" stroke-width="2.7" stroke-linecap="round"/>` +
    `<ellipse cx="42.5" cy="44" rx="3.4" ry="2.6" fill="${t.rose[1]}" fill-opacity=".85"/>`
  );
};

/** An ammonite, a spiral fossil with ribs: bold enough to read while it spins like time itself. */
const ammonite: Draw = ([main, shade]) => {
  // The shell is half circles, each about two thirds of the one before; the ribs lean across its outer turn.
  const rib = (outer: [number, number], inner: [number, number], deg: number) =>
    `M${at(inner[0], 57, inner[1] + 5, deg)}Q${at((outer[0] + inner[0]) / 2, 57, (outer[1] + inner[1]) / 2 + 1, deg - 3)} ${at(outer[0], 57, outer[1] - 4, deg + 7)}`;
  const ribs =
    [-165, -143, -121, -99, -77, -55, -33, -11].map((deg) => rib([50, 42], [54.4, 19.4], deg)).join('') +
    [16, 42, 68, 94, 120].map((deg) => rib([63.4, 28.6], [60.6, 13.2], deg)).join('');
  return (
    `<path d="M8 57A42 42 0 0 1 92 57A28.6 28.6 0 0 1 35 57c.4 6-1 10-4 13C26 75 15 74 11 68 8.8 64.7 8 61 8 57z" fill="${main}"/>` +
    `<g fill="none" stroke="${shade}" stroke-linecap="round"><path d="${ribs}" stroke-width="4"/>` +
    `<path d="M35 57A19.4 19.4 0 0 1 73.8 57A13.2 13.2 0 0 1 47.4 57A9 9 0 0 1 65.4 57A5 5 0 0 1 56 57" stroke-width="4.6"/></g>`
  );
};

/** A baby triceratops hatching from a spotted egg, the top of the shell still on its head like a hat. */
const hatchling =
  (spotTone: Tone): Draw =>
  ([main, shade, face], atNight) => {
    const t = tones(atNight);
    const s = shine(atNight);
    const [shell, edge] = t.cream;
    const spot = t[spotTone][1];
    return (
      spikes(50, 45, 27.5, [158, 186, 214, 326, 354, 382], t.gold[1]) +
      `<ellipse cx="50" cy="45" rx="27.5" ry="24" fill="${shade}"/>` +
      `<path d="M29 42C29 29 38 21 50 21S71 29 71 42C71 45 73 47 73 51 73 59 63 65 50 65S27 59 27 51C27 47 29 45 29 42z" fill="${main}"/>` +
      `<ellipse cx="50" cy="53" rx="15" ry="7.5" fill="${tint(main, atNight ? 0.28 : 0.45)}"/>` +
      `<g transform="rotate(-9 50 24)"><path d="M32 27.5C34 14 41 6.5 50 6.5S66 14 68 27.5L62 23 56 29 50 23 44 29 38 23z" fill="${shell}" stroke="${edge}" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="14.5" r="2.8" fill="${spot}"/></g>` +
      eyes(50, 42, 20, 4.2, face, s) +
      `<g fill="${face}" fill-opacity=".7"><circle cx="47" cy="49.5" r="1.3"/><circle cx="53" cy="49.5" r="1.3"/></g>` +
      cheeks(50, 50.5, 36, 3.4, t.rose[1]) +
      smile(50, 53, 11, face, 2.9) +
      `<path d="M20 63l8.5 5.5L37 61l8.5 7.5L54 61l8.5 7.5L71 61l9 2C81 81 68 93 50 93S19 81 20 63z" fill="${shell}" stroke="${edge}" stroke-width="3.4" stroke-linejoin="round"/>` +
      `<g fill="${spot}"><circle cx="35.5" cy="78" r="4.2"/><circle cx="52" cy="84.5" r="3.2"/><circle cx="66" cy="76" r="3.8"/></g>` +
      `<g fill="${main}"><ellipse cx="32" cy="64.5" rx="5" ry="4.6"/><ellipse cx="68" cy="64.5" rx="5" ry="4.6"/></g>`
    );
  };

/** An hourglass, its golden sand trickling down on to a smiling heap. */
const hourglass: Draw = ([main, shade, face], atNight) => {
  const s = shine(atNight);
  const sand = tones(atNight).gold[1];
  const glass = 'M31 16C31 33 45 41 45 50S31 67 31 84H69C69 67 55 59 55 50S69 33 69 16z';
  return (
    `<path d="M27 16v68M73 16v68" stroke="${shade}" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="${glass}" fill="${atNight ? shade : tint(main, 0.7)}" fill-opacity="${atNight ? '.45' : '.9'}"/>` +
    `<clipPath id="time-glass"><path d="${glass}"/></clipPath>` +
    `<path d="M28 30c8 3.5 14-2.5 22 0s14 2.5 22-1v20H28zM28 86V72c6-7 14-10 22-10s16 3 22 10v14z" clip-path="url(#time-glass)" fill="${sand}"/>` +
    `<path d="M50 48v16" stroke="${sand}" stroke-width="3.4"/>` +
    `<path d="${glass}" fill="none" stroke="${main}" stroke-width="4" stroke-linejoin="round"/>` +
    `<g fill="${main}"><rect x="19" y="8" width="62" height="11" rx="5.5"/><rect x="19" y="81" width="62" height="11" rx="5.5"/></g>` +
    `<path d="M26 11.6h14M26 84.6h14" stroke="${s}" stroke-width="2.6" stroke-linecap="round" stroke-opacity=".7"/>` +
    eyes(50, 70, 14, 3.2, face, s) +
    smile(50, 75, 9, face, 2.8)
  );
};

/** A smiling castle with an arched door, two pointed towers and flags flying; at night a light shines in its windows. */
const castle: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const flag = (x: number, colour: string) =>
    `<path d="M${x} 20V6" stroke="${shade}" stroke-width="3" stroke-linecap="round"/><path d="M${x + 1} 5.5l12 4-12 4z" fill="${colour}" stroke="${colour}" stroke-width="2.4" stroke-linejoin="round"/>`;
  const tower = (x: number) =>
    `<rect x="${x}" y="40" width="23" height="51" rx="4" fill="${shade}"/>` +
    `<path d="M${x - 2} 41L${x + 11.5} 19 ${x + 25} 41z" fill="${t.coral[1]}" stroke="${t.coral[1]}" stroke-width="5" stroke-linejoin="round"/>` +
    `<path d="M${x + 7.5} 62v-6a4 4 0 0 1 8 0v6z" fill="${atNight ? t.gold[0] : s}" fill-opacity="${atNight ? 1 : '.85'}"/>`;
  return (
    flag(20.5, t.plum[1]) +
    flag(79.5, t.gold[1]) +
    `<path d="M30 91V49a2 2 0 0 1 2-2h6.5a2 2 0 0 1 2 2v4h5v-4a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v4h5v-4a2 2 0 0 1 2-2H68a2 2 0 0 1 2 2v42z" fill="${main}"/>` +
    tower(9) +
    tower(68) +
    `<path d="M41 91V82a9 9 0 0 1 18 0v9z" fill="${face}" fill-opacity=".75"/>` +
    eyes(50, 61, 14, 3.2, face, s) +
    smile(50, 66, 10, face, 2.8)
  );
};

/** A smiling volcano, puffing out a heart. */
const volcano: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  return (
    `<path d="M50 29C40 22 36.5 17.5 36.5 12.5A6.8 6.8 0 0 1 50 10a6.8 6.8 0 0 1 13.5 2.5C63.5 17.5 60 22 50 29z" fill="${t.rose[1]}"/>` +
    `<g fill="${t.rose[0]}"><circle cx="30" cy="30" r="4.5"/><circle cx="70" cy="27" r="3.6"/><circle cx="73" cy="37" r="2.4"/></g>` +
    `<path d="M9 90C5 90 4.5 86 8 84 21 77 28 60 34 45 36.5 38 63.5 38 66 45 72 60 79 77 92 84 95.5 86 95 90 91 90z" fill="${main}"/>` +
    `<path d="M34 45C36.5 37 63.5 37 66 45L71.5 57.5C71 63.5 64.5 64 63 58.5 61.5 53.5 57 54 56.5 58.5 55.5 67 46.5 67 45.5 59 45 54.5 41 54 39.5 57.5 37.5 62.5 30.5 62 29.5 56.5z" fill="${t.coral[1]}"/>` +
    `<path d="M42 44.5c5-1.5 11-1.5 16 0" fill="none" stroke="${t.gold[1]}" stroke-width="3.5" stroke-linecap="round"/>` +
    `<g fill="${shade}"><circle cx="22" cy="82" r="3.4"/><circle cx="79" cy="80" r="2.8"/></g>` +
    eyes(50, 72, 17, 3.6, face, shine(atNight)) +
    cheeks(50, 78, 28, 3.6, t.rose[1]) +
    smile(50, 77, 11, face)
  );
};

/** Three dinosaur footprints walking up the page, in gold and the two tones beside it. */
const footprints: Draw = ([, shade], atNight) => {
  const t = tones(atNight);
  // Three long, pointed toes on a rounded heel.
  const toe = (deg: number, length: number) =>
    `<path d="M-4 0C-4.6 ${r1(-length * 0.45)} -2.8 ${r1(-length * 0.8)} 0 ${-length} 2.8 ${r1(-length * 0.8)} 4.6 ${r1(-length * 0.45)} 4 0z" transform="rotate(${deg} 0 5)"/>`;
  const print = (x: number, y: number, deg: number, colour: string) =>
    `<g transform="translate(${x} ${y}) rotate(${deg}) scale(1.1)" fill="${colour}" stroke="${colour}" stroke-width="1.6" stroke-linejoin="round">` +
    `${toe(-46, 17)}${toe(0, 20)}${toe(46, 17)}<path d="M-6.4-1C-9 5-7 13 0 13S9 5 6.4-1z"/></g>`;
  return print(26, 74, 22, t.coral[1]) + print(74, 60, 26, shade) + print(42, 25, 18, t.turquoise[1]);
};

/** A round compass, its needle pointing the way back to the dinosaurs. */
const compass: Draw = ([main, shade], atNight) => {
  const t = tones(atNight);
  const marks = [0, 90, 180, 270].map((deg) => `M${at(50, 57, 22.5, deg)}L${at(50, 57, 19.5, deg)}`).join('');
  const half = (d: string, colour: string) =>
    `<path d="${d}" fill="${colour}" stroke="${colour}" stroke-width="2.4" stroke-linejoin="round"/>`;
  return (
    `<circle cx="50" cy="13" r="6.5" fill="none" stroke="${shade}" stroke-width="4.5"/><rect x="45" y="18" width="10" height="9" rx="3" fill="${shade}"/>` +
    `<circle cx="50" cy="57" r="35" fill="${main}"/><circle cx="50" cy="57" r="27" fill="${t.cream[0]}" stroke="${shade}" stroke-width="3"/>` +
    `<path d="${marks}" stroke="${shade}" stroke-width="3.5" stroke-linecap="round"/>` +
    `<g transform="rotate(38 50 57)">${half('M43.5 57L50 35.5 56.5 57z', t.coral[1])}${half('M43.5 57L50 78.5 56.5 57z', t.turquoise[1])}</g>` +
    `<circle cx="50" cy="57" r="4" fill="${main}"/>` +
    `<path d="M20.5 47a31 31 0 0 1 10-14.5" fill="none" stroke="${shine(atNight)}" stroke-width="3.5" stroke-linecap="round" stroke-opacity=".75"/>`
  );
};

/** A doodle in one tone, by day and at night. */
const make = (draw: Draw, tone: Tone): Doodle => ({ day: draw(pastel[tone], false), night: draw(night[tone], true) });

/** A dinosaur's tail under the title: one long, low line that flicks up at its tip, clear of the letters above it. */
const tail = 'M3 8.4C38 10.2 76 10.4 96 8.6 105 7.8 112 5.8 117 2.8';

export const timeDoodles: ThemeDoodles = {
  home: [make(triceratops, 'coral'), make(timeMachine, 'plum'), make(alarmClock, 'gold'), make(pterodactyl, 'leaf')],
  page: [make(triceratops, 'coral'), make(ammonite, 'plum'), make(hatchling('coral'), 'turquoise')],
  sections: [
    make(hourglass, 'plum'),
    make(castle, 'turquoise'),
    make(volcano, 'plum'),
    make(footprints, 'gold'),
    make(compass, 'leaf'),
    make(hatchling('turquoise'), 'coral'),
  ],
  underline: tail,
};
