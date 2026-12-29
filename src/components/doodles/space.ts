// Space Explorers: a friendly trip into space (rocket, ringed planet, waving alien, flying saucer,
// satellite, crescent moon, astronaut helmet, shooting star, star cluster) in rocket coral, planet gold,
// aqua, violet, mint, sky and pink, all round and chubby. Soft dawn pastels by day; at night, clearer
// mid-tones that glow on the deep night sky (dimmed pastels turn grey).
import { type Doodle, type ThemeDoodles } from './shared';

type Tone = 'coral' | 'gold' | 'aqua' | 'violet' | 'mint' | 'sky' | 'pink';

/**
 * Main colour, a shade for details, and a deep shade of the same hue for faces (eyes, smiles), picked
 * so every face stands out from its body by about the same amount: about 2.5:1 by day and 4.5:1 at
 * night. The helmet's explorer sits behind a visor in the shade, so stands out a little less.
 */
type Paints = [string, string, string];

/** Pastel enough to sit quietly behind text, like a sky at dawn. */
const pastel = {
  coral: ['#ffc8bf', '#ffab9c', '#d6604d'],
  gold: ['#ffe39a', '#ffd06b', '#c48712'],
  aqua: ['#b8ecf4', '#92dde9', '#2f9fb3'],
  violet: ['#dacfff', '#c2b2ff', '#8a74e0'],
  mint: ['#c4f0d5', '#9fe2bb', '#3da266'],
  sky: ['#c7dcff', '#a7c5fd', '#5b84d4'],
  pink: ['#ffcce0', '#ffb0cc', '#d6608e'],
} satisfies Record<Tone, Paints>;

/** The night versions of the pastels: more colour, less light, so they glow like starlight on the dark sky. */
const night = {
  coral: ['#ff8f80', '#f26c60', '#7d1f1a'],
  gold: ['#ffd65e', '#f2b937', '#885500'],
  aqua: ['#5adbea', '#34bfd3', '#11606d'],
  violet: ['#a996ff', '#8b74f5', '#3922a3'],
  mint: ['#68dd9c', '#45c37e', '#185f3f'],
  sky: ['#7aaaff', '#5b8cf0', '#1d3d84'],
  pink: ['#ffa3c7', '#f77fab', '#8f1f4c'],
} satisfies Record<Tone, Paints>;

/** All the tones by day or at night, for the parts a doodle borrows from another tone (the rocket's flame, a planet's ring). */
const tones = (atNight: boolean): Record<Tone, Paints> => (atNight ? night : pastel);

/** Draws a doodle from its tone's paints ([main, shade, face]), by day or at night. */
type Draw = (paints: Paints, atNight: boolean) => string;

/** Soft highlights: white by day, a pale lavender tint at night (pure white glares on the dark sky). */
const shine = (atNight: boolean) => (atNight ? '#e6e3ff' : '#fff');

/** Computed points: one on an oval round (cx, cy) at an angle, and its "x y" rounded to one decimal. */
type Point = [number, number];
const onOval = (cx: number, cy: number, rx: number, ry: number, deg: number): Point => [
  cx + rx * Math.cos((deg * Math.PI) / 180),
  cy + ry * Math.sin((deg * Math.PI) / 180),
];
const r1 = (v: number) => String(Math.round(v * 10) / 10);
const xy = ([x, y]: Point) => `${r1(x)} ${r1(y)}`;

/** A star's outline: five tips `outer` from (cx, cy) and the dips between them `inner` from it, the first tip at `deg`. */
const star = (cx: number, cy: number, outer: number, inner: number, deg = -90) =>
  `M${Array.from({ length: 10 }, (_, i) => xy(onOval(cx, cy, i % 2 ? inner : outer, i % 2 ? inner : outer, deg + 36 * i))).join('L')}z`;

/** A four-point twinkle round (cx, cy), its sides curving in. */
const twinkle = (cx: number, cy: number, r: number) => {
  const k = r * 0.2;
  const tips: Point[] = [
    [cx, cy - r],
    [cx + r, cy],
    [cx, cy + r],
    [cx - r, cy],
  ];
  const bends: Point[] = [
    [cx + k, cy - k],
    [cx + k, cy + k],
    [cx - k, cy + k],
    [cx - k, cy - k],
  ];
  return `M${xy(tips[0])}${tips.map((_, i) => `Q${xy(bends[i])} ${xy(tips[(i + 1) % 4])}`).join('')}z`;
};

/**
 * A crescent: the circle round (cx, cy) with the circle round (bx, by) cut out of it. It starts where
 * the two circles meet nearer the top, goes the long way round the first circle to where they meet
 * again, then back along the edge of the cut.
 */
const crescent = (cx: number, cy: number, r: number, bx: number, by: number, br: number) => {
  const [dx, dy] = [bx - cx, by - cy];
  const d = Math.hypot(dx, dy);
  const a = (r * r - br * br + d * d) / (2 * d);
  const h = Math.sqrt(r * r - a * a);
  const [mx, my] = [cx + (a * dx) / d, cy + (a * dy) / d];
  const p1: Point = [mx + (h * dy) / d, my - (h * dx) / d];
  const p2: Point = [mx - (h * dy) / d, my + (h * dx) / d];
  return `M${xy(p1)}A${r} ${r} 0 1 0 ${xy(p2)}A${br} ${br} 0 0 1 ${xy(p1)}z`;
};

/**
 * The hero: a chubby rocket blasting off up to the right, with a smiling passenger at its round
 * window, coral fins and a golden flame, leaving a lavender puff behind it. It is drawn upright, then
 * turned and shrunk a little so that, like the other themes' big doodles, it keeps to the middle of
 * its box (the banner's title runs close to its left side).
 */
const rocket: Draw = ([main, shade], atNight) => {
  const t = tones(atNight);
  const [glass, , passenger] = t.aqua;
  const body = 'M50 9C61.5 17 67 31 66.5 47 66 58 64 66 62 72H38C36 66 34 58 33.5 47 33 31 38.5 17 50 9z';
  return (
    `<g fill="${t.violet[0]}"><circle cx="16" cy="72" r="6"/><circle cx="24" cy="75.5" r="4.5"/><circle cx="10.5" cy="66.5" r="4"/></g>` +
    `<path d="${twinkle(22, 22, 7.5)}" fill="${t.gold[1]}"/><circle cx="86" cy="61" r="2.5" fill="${t.gold[1]}"/>` +
    `<g transform="translate(53 43) scale(.84) rotate(48) translate(-50 -50)">` +
    `<path d="M42 76C41 85 45 92 50 99 55 92 59 85 58 76z" fill="${t.gold[1]}"/>` +
    `<path d="M45.5 76C45 82 47 87 50 91 53 87 55 82 54.5 76z" fill="${t.gold[0]}"/>` +
    `<path d="M35.5 52C25 56 21 66 22 79 27 75 32 73 38.5 72zM64.5 52C75 56 79 66 78 79 73 75 68 73 61.5 72z" fill="${shade}"/>` +
    `<path d="M40 70h20l-3 7.5H43z" fill="${shade}"/>` +
    `<clipPath id="body"><path d="${body}"/></clipPath>` +
    `<path d="${body}" fill="${main}"/>` +
    `<path d="M28 0H72V25Q50 32 28 25z" fill="${shade}" clip-path="url(#body)"/>` +
    `<ellipse cx="39.5" cy="59" rx="2.6" ry="7" fill="${shine(atNight)}" fill-opacity=".55"/>` +
    `<circle cx="50" cy="44" r="12.5" fill="${shade}"/><circle cx="50" cy="44" r="9.5" fill="${glass}"/>` +
    `<circle cx="46.5" cy="43" r="1.8" fill="${passenger}"/><circle cx="53.5" cy="43" r="1.8" fill="${passenger}"/>` +
    `<path d="M46.2 47.2c2.2 2.4 5.4 2.4 7.6 0" fill="none" stroke="${passenger}" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M43 40.5a7.5 7.5 0 0 1 4.2-4" fill="none" stroke="${shine(atNight)}" stroke-width="2" stroke-linecap="round" stroke-opacity=".8"/>` +
    `</g>`
  );
};

/** A smiling ringed planet with a few craters, its tilted ring passing behind it and round the front. */
const planet =
  (ringTone: Tone): Draw =>
  ([main, shade, face], atNight) => {
    const ring = tones(atNight)[ringTone][1];
    const tilt = 'rotate(-18 50 50)';
    return (
      `<ellipse cx="50" cy="50" rx="43" ry="12" transform="${tilt}" fill="none" stroke="${ring}" stroke-width="6"/>` +
      `<circle cx="50" cy="50" r="27" fill="${main}"/>` +
      `<g fill="${shade}"><circle cx="63" cy="34" r="4"/><circle cx="70.5" cy="44" r="2.3"/><circle cx="54" cy="28.5" r="2"/></g>` +
      `<ellipse cx="36" cy="36" rx="4" ry="7.5" transform="rotate(40 36 36)" fill="${shine(atNight)}" fill-opacity=".55"/>` +
      `<circle cx="43" cy="45" r="3.2" fill="${face}"/><circle cx="57" cy="45" r="3.2" fill="${face}"/>` +
      `<path d="M44.5 51.5c3 3.5 8 3.5 11 0" fill="none" stroke="${face}" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M7 50A43 12 0 0 0 93 50" transform="${tilt}" fill="none" stroke="${ring}" stroke-width="6" stroke-linecap="round"/>`
    );
  };

/** A gumdrop-shaped alien waving hello, with two wide eyes, rosy cheeks and a pair of bobbly antennae. */
const alien: Draw = ([main, shade, face], atNight) => {
  const eyeWhite = atNight ? '#effff6' : '#fff';
  const { gold, pink } = tones(atNight);
  const eye = (x: number) =>
    `<circle cx="${x}" cy="52" r="8.2" fill="${eyeWhite}"/>` +
    `<circle cx="${x + 0.8}" cy="53" r="4.7" fill="${face}"/><circle cx="${x + 2.6}" cy="51" r="1.7" fill="${eyeWhite}"/>`;
  return (
    `<path d="M41 34C39 27 36 22 31.5 18.5M59 34C61 27 64 22 68.5 18.5" fill="none" stroke="${shade}" stroke-width="3.8" stroke-linecap="round"/>` +
    `<circle cx="29.5" cy="16" r="5.4" fill="${gold[1]}"/><circle cx="70.5" cy="16" r="5.4" fill="${gold[1]}"/>` +
    `<ellipse cx="38" cy="86.5" rx="9.5" ry="5.5" fill="${shade}"/><ellipse cx="62" cy="86.5" rx="9.5" ry="5.5" fill="${shade}"/>` +
    `<path d="M25 62C17 59 12.5 52.5 11.5 45M76 66c5.5 1.5 9.5 5 11.5 10" fill="none" stroke="${main}" stroke-width="8" stroke-linecap="round"/>` +
    `<path d="M50 29c17 0 26 15 28.5 33C81 79 70 86 50 86S19 79 21.5 62C24 44 33 29 50 29z" fill="${main}"/>` +
    `<ellipse cx="35" cy="40" rx="3.6" ry="7" transform="rotate(32 35 40)" fill="${shine(atNight)}" fill-opacity=".55"/>` +
    `<g fill="${shade}"><circle cx="29" cy="75" r="3"/><circle cx="37" cy="79.5" r="2"/><circle cx="71" cy="74" r="2.6"/></g>` +
    eye(39) +
    eye(61) +
    `<g fill="${pink[1]}" fill-opacity=".9"><ellipse cx="30.5" cy="64" rx="4.4" ry="3"/><ellipse cx="69.5" cy="64" rx="4.4" ry="3"/></g>` +
    `<path d="M43 66c4 4.4 10 4.4 14 0" fill="none" stroke="${face}" stroke-width="3" stroke-linecap="round"/>`
  );
};

/** A little flying saucer with a green pilot under its glass dome and a row of lights round its rim. */
const saucer: Draw = ([main, shade], atNight) => {
  const t = tones(atNight);
  const [pilot, , pilotFace] = t.mint;
  return (
    `<path d="M28 53a22 22 0 0 1 44 0z" fill="${t.violet[0]}"/>` +
    `<circle cx="50" cy="43.5" r="9.5" fill="${pilot}"/>` +
    `<circle cx="46.5" cy="42.5" r="1.9" fill="${pilotFace}"/><circle cx="53.5" cy="42.5" r="1.9" fill="${pilotFace}"/>` +
    `<path d="M47 46.5c1.8 1.8 4.2 1.8 6 0" fill="none" stroke="${pilotFace}" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M34 47.2A17 17 0 0 1 41.5 38.3" fill="none" stroke="${shine(atNight)}" stroke-width="3" stroke-linecap="round" stroke-opacity=".75"/>` +
    `<ellipse cx="50" cy="66" rx="42" ry="12.5" fill="${shade}"/>` +
    `<ellipse cx="50" cy="61.5" rx="42" ry="11" fill="${main}"/>` +
    `<g fill="${t.gold[1]}"><circle cx="27" cy="73.6" r="2.6"/><circle cx="50" cy="75.5" r="2.6"/><circle cx="73" cy="73.6" r="2.6"/></g>` +
    `<ellipse cx="30" cy="58" rx="8" ry="2.5" transform="rotate(-8 30 58)" fill="${shine(atNight)}" fill-opacity=".55"/>`
  );
};

/** A smiling satellite with two solar panels and a little dish, tumbling gently through space. */
const satellite: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const panel = (x: number) =>
    `<rect x="${x}" y="38" width="25" height="24" rx="4" fill="${t.sky[1]}"/>` +
    `<path d="M${x + 12.5} 38v24M${x} 50h25" stroke="${shine(atNight)}" stroke-width="2.4" stroke-opacity=".8"/>`;
  return (
    `<g transform="rotate(-25 50 50)">` +
    `<path d="M28 50h44" stroke="${shade}" stroke-width="4"/>` +
    panel(6) +
    panel(69) +
    `<path d="M50 36v-8" stroke="${shade}" stroke-width="3.5" stroke-linecap="round"/>` +
    `<path d="M39 27a11 7 0 0 0 22 0z" fill="${shade}"/><circle cx="50" cy="21" r="3" fill="${t.gold[1]}"/>` +
    `<rect x="36" y="35" width="28" height="31" rx="9" fill="${main}"/>` +
    `<circle cx="45" cy="48" r="2.6" fill="${face}"/><circle cx="55" cy="48" r="2.6" fill="${face}"/>` +
    `<path d="M45 55c2.8 3 7.2 3 10 0" fill="none" stroke="${face}" stroke-width="2.8" stroke-linecap="round"/>` +
    `<path d="M40 41c0-2 1-3.5 3-4" fill="none" stroke="${shine(atNight)}" stroke-width="2.4" stroke-linecap="round" stroke-opacity=".7"/>` +
    `</g>`
  );
};

/** A smiling crescent moon with a rosy cheek, a crater or two and a violet twinkle below its tip (a gold one ran into it). */
const moon: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  return (
    `<path d="${crescent(46, 52, 38, 66, 38, 32)}" fill="${main}" stroke="${main}" stroke-width="6" stroke-linejoin="round"/>` +
    `<g fill="${shade}"><circle cx="26" cy="78" r="3"/><circle cx="40" cy="85" r="2.2"/></g>` +
    `<circle cx="30.5" cy="56.5" r="3.2" fill="${face}"/>` +
    `<path d="M27.5 67c3.5 2.5 8 2 10.5-1.5" fill="none" stroke="${face}" stroke-width="3" stroke-linecap="round"/>` +
    `<circle cx="40" cy="61.5" r="3.6" fill="${t.pink[1]}" fill-opacity=".7"/>` +
    `<path d="${twinkle(89, 82, 9)}" fill="${t.violet[1]}"/><circle cx="75" cy="94" r="2.6" fill="${t.aqua[1]}"/>`
  );
};

/** A round astronaut helmet with a smiling explorer behind the visor, ear pods and a little antenna. */
const helmet =
  (visorTone: Tone): Draw =>
  ([main, shade], atNight) => {
    const t = tones(atNight);
    const [, visor, visorFace] = t[visorTone];
    return (
      `<path d="M65 20l6.5-10.5" stroke="${shade}" stroke-width="3.5" stroke-linecap="round"/>` +
      `<circle cx="72.5" cy="8" r="4.5" fill="${t.gold[1]}"/>` +
      `<rect x="25" y="72" width="50" height="17" rx="8.5" fill="${shade}"/>` +
      `<circle cx="16.5" cy="49" r="7.5" fill="${t.coral[1]}"/><circle cx="83.5" cy="49" r="7.5" fill="${t.coral[1]}"/>` +
      `<circle cx="50" cy="47" r="33" fill="${main}"/>` +
      `<rect x="27" y="31" width="46" height="33" rx="16.5" fill="${visor}"/>` +
      `<circle cx="43" cy="47" r="3" fill="${visorFace}"/><circle cx="57" cy="47" r="3" fill="${visorFace}"/>` +
      `<path d="M44.5 53.5c3 3.2 8 3.2 11 0" fill="none" stroke="${visorFace}" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M32.5 43c.5-4.5 3.5-7.5 8-8.5" fill="none" stroke="${shine(atNight)}" stroke-width="3" stroke-linecap="round" stroke-opacity=".85"/>` +
      `<ellipse cx="29" cy="26" rx="3.5" ry="6" transform="rotate(45 29 26)" fill="${shine(atNight)}" fill-opacity=".55"/>`
    );
  };

/** A smiling shooting star trailing a three-colour streak. */
const comet: Draw = ([main, , face], atNight) => {
  const t = tones(atNight);
  return (
    `<g fill="none" stroke-width="5.5" stroke-linecap="round">` +
    `<path d="M47 41C36 44 24 47 9 46" stroke="${t.coral[1]}"/>` +
    `<path d="M50 51C39 58 27 64 12 67" stroke="${t.violet[1]}"/>` +
    `<path d="M57 58C49 68 39 77 26 84" stroke="${t.aqua[1]}"/>` +
    `</g>` +
    `<path d="${star(64, 37, 22, 10, -100)}" fill="${main}" stroke="${main}" stroke-width="7" stroke-linejoin="round"/>` +
    `<ellipse cx="57" cy="27" rx="2.5" ry="4.5" transform="rotate(30 57 27)" fill="${shine(atNight)}" fill-opacity=".55"/>` +
    `<circle cx="59.5" cy="36.5" r="2.5" fill="${face}"/><circle cx="68.5" cy="36.5" r="2.5" fill="${face}"/>` +
    `<path d="M60 43c2.5 2.8 6.5 2.8 9 0" fill="none" stroke="${face}" stroke-width="2.6" stroke-linecap="round"/>`
  );
};

/** A cluster of stars: a big chubby one, a little one, a twinkle and a dot (it spins on the page banners). */
const cluster: Draw = ([main], atNight) => {
  const t = tones(atNight);
  return (
    `<path d="${star(44, 56, 28, 13)}" fill="${main}" stroke="${main}" stroke-width="8" stroke-linejoin="round"/>` +
    `<ellipse cx="38" cy="46" rx="3" ry="6" transform="rotate(30 38 46)" fill="${shine(atNight)}" fill-opacity=".55"/>` +
    `<path d="${star(79, 22, 12, 5.5, -80)}" fill="${t.aqua[1]}" stroke="${t.aqua[1]}" stroke-width="4" stroke-linejoin="round"/>` +
    `<path d="${twinkle(80, 78, 10)}" fill="${t.violet[1]}"/>` +
    `<circle cx="18" cy="17" r="4" fill="${t.coral[1]}"/>`
  );
};

/** A doodle in one tone, by day and at night. */
const make = (draw: Draw, tone: Tone): Doodle => ({ day: draw(pastel[tone], false), night: draw(night[tone], true) });

/** A rocket's trail under the title: a long swoosh that lifts off and breaks into two little puffs. */
const launchTrail = 'M3 6.6C30 10 68 9.8 95 6.4M104.5 5h.1M114 3.4h.1';

export const spaceDoodles: ThemeDoodles = {
  home: [make(rocket, 'coral'), make(planet('violet'), 'gold'), make(alien, 'mint'), make(saucer, 'aqua')],
  page: [make(rocket, 'coral'), make(cluster, 'gold'), make(alien, 'mint')],
  sections: [
    make(helmet('violet'), 'sky'),
    make(comet, 'gold'),
    make(satellite, 'violet'),
    make(planet('gold'), 'pink'),
    make(saucer, 'aqua'),
    make(moon, 'gold'),
  ],
  underline: launchTrail,
};
