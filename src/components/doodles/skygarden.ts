// Sky Garden: a bright, green future for little ones (an airship with a garden on top, a wind turbine,
// a sunflower with a solar-panel face, a hot-air balloon, a monorail with a green roof, a delivery
// drone, a rain cloud watering a sprout, a pinwheel and a smiling sun) in sky blue, leaf green,
// sunflower and coral, with clean, round shapes. Soft pastels by day; at night, clearer mid-tones that
// glow on the twilight garden (dimmed pastels turn grey).
import { type Doodle, type ThemeDoodles } from './shared';

type Tone = 'sky' | 'leaf' | 'sun' | 'coral' | 'aqua' | 'blush';

/**
 * Main colour, a shade for details, and a deep shade of the same hue for faces (eyes, smiles), picked
 * so every face stands out from its body by about the same amount: about 2.4:1 by day (as soft as the
 * other themes' faces) and 4.2:1 at night.
 */
type Paints = [string, string, string];

/** Pastel enough to sit quietly behind text. */
const pastel = {
  sky: ['#bfe2ff', '#9ccdf8', '#5393d2'],
  leaf: ['#c8edb2', '#a5dc8a', '#54a341'],
  sun: ['#ffe68c', '#ffd35a', '#c28c00'],
  coral: ['#ffc8b8', '#ffab94', '#d8654b'],
  aqua: ['#b6eee4', '#8fdfd1', '#2ca392'],
  blush: ['#ffd1dc', '#ffb4c6', '#d76c8a'],
} satisfies Record<Tone, Paints>;

/**
 * The night versions of the pastels: more colour, less light, so they glow on the twilight garden.
 * The sunflower leans golden rather than lemon, because lemon turns mustard on the green night page.
 */
const night = {
  sky: ['#70c2ff', '#4ba6f2', '#185189'],
  leaf: ['#8bdc70', '#67c455', '#25651e'],
  sun: ['#ffcf4a', '#f6b12c', '#875700'],
  coral: ['#ff9478', '#f7765c', '#852819'],
  aqua: ['#4fdac6', '#2fbfaa', '#136156'],
  blush: ['#ffaac3', '#fb8aab', '#982b4d'],
} satisfies Record<Tone, Paints>;

/** All the tones by day or at night, for a doodle's fixed details (leaves, baskets, letters…). */
const tones = (atNight: boolean): Record<Tone, Paints> => (atNight ? night : pastel);

/** Draws a doodle from its tone's paints ([main, shade, face]), by day or at night. */
type Draw = (paints: Paints, atNight: boolean) => string;

/** Soft highlights and windows: white by day, a pale sky tint at night (pure white glares on the dark page). */
const shine = (atNight: boolean) => (atNight ? '#dcf1f6' : '#fff');

/** Computed points: one on a circle round (cx, cy) at an angle (0 = right, clockwise), and its "x y". */
type Point = [number, number];
const onCircle = (cx: number, cy: number, r: number, deg: number): Point => [
  cx + r * Math.cos((deg * Math.PI) / 180),
  cy + r * Math.sin((deg * Math.PI) / 180),
];
const r1 = (v: number) => String(Math.round(v * 10) / 10);
const xy = ([x, y]: Point) => `${r1(x)} ${r1(y)}`;

/** `count` angles evenly round a circle, starting at `start` degrees. */
const around = (count: number, start: number) => Array.from({ length: count }, (_, i) => start + (i * 360) / count);

/** A smile from (x, y), `w` wide. */
const smile = (x: number, y: number, w: number, color: string, width = 3) =>
  `<path d="M${x} ${y}c${r1(w * 0.3)} ${r1(w * 0.33)} ${r1(w * 0.7)} ${r1(w * 0.33)} ${w} 0" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;

/** Two round eyes. */
const eyes = (x1: number, x2: number, y: number, r: number, color: string) =>
  `<circle cx="${x1}" cy="${y}" r="${r}" fill="${color}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${color}"/>`;

/**
 * A smiling airship floating to the right, with a little garden on top: a fluffy tree, round bushes
 * and a sunflower in a planter. Wide and low, like a cloud.
 */
const airship: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const [leaf, leafShade] = t.leaf;
  const [planter, planterShade] = t.coral;
  const [petal, petalShade] = t.sun;
  return (
    // Tail fins (top, bottom and the side one seen edge-on), tucked behind the balloon.
    `<g fill="${shade}" stroke="${shade}" stroke-width="4" stroke-linejoin="round">` +
    `<path d="M38 46C33 41 28 36 21 34c-4-1-6 2-5 5l3 13zM38 72C33 77 28 82 21 84c-4 1-6-2-5-5l3-13zM22 57.5L13 56c-2 0-3 1-3 3s1 3 3 3l9-1.5z"/></g>` +
    // The garden, growing out of the planter: tree, bushes and a sunflower on a stem.
    `<path d="M51 38V22" stroke="${planterShade}" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M66 38c0-6 1-11 3-14" fill="none" stroke="${leafShade}" stroke-width="2.5" stroke-linecap="round"/>` +
    `<g fill="${leafShade}"><circle cx="37" cy="35" r="7"/><circle cx="61" cy="36" r="5.5"/></g>` +
    `<g fill="${leaf}"><circle cx="51" cy="17" r="9"/><circle cx="44" cy="24" r="7"/><circle cx="58" cy="24" r="7"/><circle cx="31" cy="37" r="5"/></g>` +
    `<g fill="${petalShade}">${around(6, -90)
      .map((deg) => {
        const [x, y] = onCircle(69, 22, 4.2, deg);
        return `<circle cx="${r1(x)}" cy="${r1(y)}" r="2.6"/>`;
      })
      .join('')}</g><circle cx="69" cy="22" r="2.8" fill="${petal}"/>` +
    `<ellipse cx="47" cy="13" rx="3.5" ry="2.2" transform="rotate(-25 47 13)" fill="${s}" fill-opacity=".5"/>` +
    // The balloon: round at the front, tapering to the tail, with a soft shine.
    `<path d="M14 59C14 51 30 42 54 42 76 42 91 50 91 59S76 76 54 76C30 76 14 67 14 59z" fill="${main}"/>` +
    `<path d="M40 47.5c8-2.5 17-2.8 25-1.5" fill="none" stroke="${s}" stroke-width="3.5" stroke-linecap="round" stroke-opacity=".6"/>` +
    `<path d="M24 66c11 5 31 7 47 4" fill="none" stroke="${s}" stroke-width="3" stroke-linecap="round" stroke-opacity=".35"/>` +
    // The planter on top.
    `<rect x="28" y="37" width="46" height="7" rx="3.5" fill="${planter}"/>` +
    // Face, at the front.
    eyes(70, 81, 55, 3, face) +
    smile(70.5, 62, 10, face) +
    // The cabin underneath, with round windows.
    `<path d="M47 74v5M61 74v5" stroke="${shade}" stroke-width="3" stroke-linecap="round"/>` +
    `<rect x="41" y="78" width="26" height="11" rx="5.5" fill="${shade}"/>` +
    `<g fill="${s}" fill-opacity=".85"><circle cx="48" cy="83.5" r="2.2"/><circle cx="54" cy="83.5" r="2.2"/><circle cx="60" cy="83.5" r="2.2"/></g>`
  );
};

/** A smiling sun with happy closed eyes and rosy cheeks, its rays long and short in turn. */
const sun: Draw = ([main, shade, face], atNight) => {
  const cheek = tones(atNight).coral[1];
  const rays = around(12, -90)
    .map((deg, i) => `M${xy(onCircle(50, 50, 31, deg))}L${xy(onCircle(50, 50, i % 2 ? 39 : 44, deg))}`)
    .join('');
  return (
    `<path d="${rays}" stroke="${shade}" stroke-width="7" stroke-linecap="round"/>` +
    `<circle cx="50" cy="50" r="27" fill="${main}"/>` +
    `<ellipse cx="38" cy="35" rx="7" ry="4" transform="rotate(-35 38 35)" fill="${shine(atNight)}" fill-opacity=".55"/>` +
    `<path d="M36 48q4.5-5.5 9 0M55 48q4.5-5.5 9 0" fill="none" stroke="${face}" stroke-width="3" stroke-linecap="round"/>` +
    `<circle cx="34" cy="57" r="4" fill="${cheek}" fill-opacity=".7"/><circle cx="66" cy="57" r="4" fill="${cheek}" fill-opacity=".7"/>` +
    smile(41, 56, 18, face)
  );
};

/** A two-tone hot-air balloon with a smile, ropes and a little basket: tall and narrow. */
const balloon: Draw = ([main, shade, face], atNight) => {
  const [basket, basketShade] = tones(atNight).sun;
  return (
    `<path d="M50 7C68 7 82 20 82 37 82 51 70 59 61 68H39C30 59 18 51 18 37 18 20 32 7 50 7z" fill="${shade}"/>` +
    `<path d="M50 7C35 12 31 44 42 68H58C69 44 65 12 50 7z" fill="${main}"/>` +
    `<ellipse cx="38" cy="22" rx="4" ry="8" transform="rotate(30 38 22)" fill="${shine(atNight)}" fill-opacity=".5"/>` +
    `<path d="M41 70l3 10M59 70l-3 10" stroke="${shade}" stroke-width="3" stroke-linecap="round"/>` +
    `<rect x="38" y="64" width="24" height="7" rx="3.5" fill="${shade}"/>` +
    `<rect x="41" y="79" width="18" height="13" rx="4" fill="${basket}"/>` +
    `<path d="M41 84h18" stroke="${basketShade}" stroke-width="3"/>` +
    eyes(44, 56, 38, 3, face) +
    smile(45, 46, 10, face)
  );
};

/**
 * A monorail car gliding along its beam, with a little green roof: a long bullet nose with a smile,
 * a band of windows, and a skirt hugging the beam, which stands on a T-shaped pillar.
 */
const monorail: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const [beam, beamShade] = t.sky;
  const [leaf, leafShade] = t.leaf;
  return (
    `<path d="M45 82h10v15H45zM38 79h24l-5 7H43z" fill="${beamShade}" stroke="${beamShade}" stroke-width="2" stroke-linejoin="round"/>` +
    `<rect x="3" y="70" width="94" height="10" rx="5" fill="${beam}"/>` +
    `<g fill="${leafShade}"><circle cx="21" cy="37" r="4.5"/><circle cx="39" cy="36" r="4.5"/><circle cx="57" cy="37" r="4"/></g>` +
    `<g fill="${leaf}"><circle cx="30" cy="35" r="5.5"/><circle cx="48" cy="35" r="5"/></g>` +
    `<path d="M8 50a12 12 0 0 1 12-12h42c16 0 28 11 32 25 1.5 5-1 9-6 9H14a6 6 0 0 1-6-6z" fill="${main}"/>` +
    `<rect x="10" y="66" width="80" height="9" rx="4.5" fill="${shade}"/>` +
    `<rect x="15" y="45" width="50" height="11" rx="5.5" fill="${s}" fill-opacity=".85"/>` +
    `<path d="M32 45v11M48 45v11" stroke="${main}" stroke-width="3"/>` +
    eyes(74, 83, 51, 2.6, face) +
    smile(74.5, 57, 8, face, 2.6)
  );
};

/** A chubby three-bladed pinwheel (a little wind turbine's rotor): bold and round enough to read while it spins. */
const pinwheel: Draw = ([main, shade], atNight) => {
  const blade = 'M50 50C37 42 36 19 50 6 64 19 63 42 50 50z';
  const half = 'M50 50C37 42 36 19 50 6z';
  const turn = (deg: number, d: string, fill: string) => `<path d="${d}" transform="rotate(${deg} 50 50)" fill="${fill}"/>`;
  return (
    [0, 120, 240].map((deg) => turn(deg, blade, main) + turn(deg, half, shade)).join('') +
    `<circle cx="50" cy="50" r="8" fill="${shade}"/><circle cx="50" cy="50" r="3.5" fill="${shine(atNight)}"/>`
  );
};

/** A wind turbine on a round green hill, with a smaller one behind it. */
const turbine: Draw = ([main, shade], atNight) => {
  const [hill, hillShade] = tones(atNight).leaf;
  const tower = (x: number, top: number, bottom: number, w: number) =>
    `<path d="M${x - w} ${bottom}L${x - w / 3} ${top}h${r1((w * 2) / 3)}L${x + w} ${bottom}z" fill="${shade}"/>`;
  const blades = (cx: number, cy: number, len: number, width: number, spin: number) =>
    `<path d="${[0, 120, 240]
      .map((deg) => `M${xy([cx, cy])}L${xy(onCircle(cx, cy, len, -90 + spin + deg))}`)
      .join('')}" stroke="${main}" stroke-width="${width}" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r1(width * 0.9)}" fill="${shade}"/>`;
  return (
    // The far one's blades are turned so they clear the near one's (joined up, the two read as a zigzag).
    tower(74, 50, 84, 2.6) +
    blades(74, 50, 17, 4.5, 95) +
    `<path d="M4 96C10 80 28 72 50 72S90 80 96 96z" fill="${hillShade}"/>` +
    `<path d="M4 96C12 84 30 78 50 78S88 84 96 96z" fill="${hill}"/>` +
    tower(40, 34, 86, 3.6) +
    blades(40, 34, 28, 6.5, 8) +
    `<circle cx="40" cy="34" r="2.2" fill="${shine(atNight)}"/>`
  );
};

/** A sunflower whose smiling face is a solar panel, on a leafy stem. */
const solarFlower: Draw = ([main, shade], atNight) => {
  const t = tones(atNight);
  const [panel, cells, face] = t.sky;
  const [leaf, leafShade] = t.leaf;
  const petal = 'M50 40C45 33 45 21 50 13 55 21 55 33 50 40z';
  const petals = (start: number, fill: string) =>
    `<g fill="${fill}">${around(12, start)
      .map((deg) => `<path d="${petal}" transform="rotate(${deg} 50 40)"/>`)
      .join('')}</g>`;
  const grid = [36.5, 46, 55.5]
    .flatMap((x) => [26.5, 36, 45.5].map((y) => `<rect x="${x}" y="${y}" width="8" height="8" rx="2"/>`))
    .join('');
  return (
    `<path d="M50 56V95" stroke="${leafShade}" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M50 82c-4-9-13-13-22-11 3 9 12 13 22 11zM50 74c4-9 13-13 22-11-3 9-12 13-22 11z" fill="${leaf}"/>` +
    petals(15, shade) +
    petals(0, main) +
    `<clipPath id="sg-panel"><circle cx="50" cy="40" r="15"/></clipPath>` +
    `<circle cx="50" cy="40" r="16.5" fill="${panel}"/>` +
    `<g fill="${cells}" clip-path="url(#sg-panel)">${grid}</g>` +
    eyes(44.5, 55.5, 37, 2.8, face) +
    smile(45, 44, 10, face)
  );
};

/** A smiling rain cloud watering a sprout in a little mound of earth. */
const rainCloud: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const [leaf, leafShade] = t.leaf;
  const [earth, earthShade] = t.coral;
  const drop = (x: number, y: number) => `M${x} ${y}c2.6 3.6 4 5.6 4 7.6a4 4 0 0 1-8 0c0-2 1.4-4 4-7.6z`;
  return (
    `<path d="${drop(34, 54)}${drop(50, 58)}${drop(66, 54)}" fill="${shade}"/>` +
    `<g fill="${shade}"><circle cx="30" cy="38" r="14"/><circle cx="70" cy="38" r="14"/><rect x="24" y="36" width="52" height="16" rx="8"/></g>` +
    `<g fill="${main}"><circle cx="30" cy="35" r="13"/><circle cx="51" cy="27" r="18"/><circle cx="70" cy="35" r="13"/><rect x="22" y="34" width="56" height="14" rx="7"/></g>` +
    `<ellipse cx="42" cy="18" rx="6" ry="3.5" transform="rotate(-25 42 18)" fill="${shine(atNight)}" fill-opacity=".55"/>` +
    eyes(43, 57, 33, 3, face) +
    smile(45, 39, 10, face) +
    `<path d="M50 88V75" stroke="${leafShade}" stroke-width="3.5" stroke-linecap="round"/>` +
    `<path d="M50 79c-3-6-10-8-15-5 3 6 10 8 15 5zM50 77c3-7 11-9 16-6-3 7-11 9-16 6z" fill="${leaf}"/>` +
    `<path d="M28 95c3-7 12-10 22-10s19 3 22 10z" fill="${earth}"/>` +
    `<path d="M40 91h4M55 90h3" stroke="${earthShade}" stroke-width="2.5" stroke-linecap="round"/>`
  );
};

/** A friendly delivery drone with spinning rotors, carrying a letter sealed with a leaf. */
const drone: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const [rotor, rotorShade] = t.sky;
  const [paper, paperShade] = t.sun;
  const [leaf] = t.leaf;
  return (
    `<path d="M50 32H18M50 32h32M18 32v-6M82 32v-6" stroke="${shade}" stroke-width="4.5" stroke-linecap="round"/>` +
    `<g fill="${rotor}"><ellipse cx="18" cy="23" rx="14" ry="4"/><ellipse cx="82" cy="23" rx="14" ry="4"/></g>` +
    `<g fill="${rotorShade}"><circle cx="18" cy="23" r="3"/><circle cx="82" cy="23" r="3"/></g>` +
    `<path d="M44 52l-5 10M56 52l5 10" stroke="${shade}" stroke-width="3.5" stroke-linecap="round"/>` +
    `<rect x="31" y="26" width="38" height="28" rx="14" fill="${main}"/>` +
    `<ellipse cx="40" cy="32" rx="5" ry="2.5" transform="rotate(-20 40 32)" fill="${shine(atNight)}" fill-opacity=".55"/>` +
    eyes(43, 57, 39, 3, face) +
    smile(45, 45.5, 10, face) +
    `<rect x="29" y="61" width="42" height="28" rx="4" fill="${paper}"/>` +
    `<path d="M31 63l19 14 19-14" fill="none" stroke="${paperShade}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M45 81c1-6 7-9 12-8-1 6-7 9-12 8z" fill="${leaf}"/>`
  );
};

/** A doodle in one tone, by day and at night. */
const make = (draw: Draw, tone: Tone): Doodle => ({ day: draw(pastel[tone], false), night: draw(night[tone], true) });

/**
 * Rolling hills under the title, like the garden's horizon: four gentle hills, big and small. Every
 * point stays inside the 2.5–9.5 band, so the stroke is never clipped.
 */
const hills = 'M2 8.5 C 12 3, 26 3, 36 7.5 C 44 4, 56 3.5, 64 7.5 C 72 4, 86 3, 96 7 C 103 4.8, 112 4.5, 118 6';

export const skygardenDoodles: ThemeDoodles = {
  home: [make(airship, 'sky'), make(sun, 'sun'), make(balloon, 'coral'), make(monorail, 'aqua')],
  page: [make(airship, 'sky'), make(pinwheel, 'leaf'), make(balloon, 'coral')],
  sections: [make(turbine, 'aqua'), make(solarFlower, 'sun'), make(rainCloud, 'sky'), make(drone, 'coral'), make(balloon, 'leaf'), make(monorail, 'blush')],
  underline: hills,
};
