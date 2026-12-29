// Tinker Lab: a little inventors' set (a friendly robot, meshed gears, a light bulb, a horseshoe magnet, a
// bubbling science flask, a flower on a circuit-line stem, a magnifying glass, a block tower and a helper robot arm)
// in cyan, tangerine, sunny yellow and a touch of violet, round and chunky. Soft pastels by day; at night,
// clearer mid-tones that glow on the graphite control-panel page (dimmed pastels turn grey).
import { type Doodle, type ThemeDoodles } from './shared';

type Tone = 'aqua' | 'tangerine' | 'sunny' | 'violet' | 'mint' | 'sky';

/**
 * Main colour, a shade for details, and a deep shade of the same hue for faces (eyes, smiles), picked
 * so every face stands out from its body: at least 2.3:1 by day (as soft as the other themes' faces) and
 * 4:1 at night.
 */
type Paints = [string, string, string];

/** Pastel enough to sit quietly behind text. */
const pastel = {
  aqua: ['#b3ecf1', '#8adbe3', '#2a9aa6'],
  tangerine: ['#ffd0ad', '#ffb889', '#d4733a'],
  sunny: ['#ffe79a', '#ffd660', '#c08a12'],
  violet: ['#dad2ff', '#c2b6ff', '#7a66dc'],
  mint: ['#bdf0da', '#95e2c3', '#2a9a70'],
  sky: ['#c3dbff', '#a5c6fd', '#5a84d4'],
} satisfies Record<Tone, Paints>;

/** The night versions of the pastels: more colour, less light, so they glow on the dark control panel. */
const night = {
  aqua: ['#5cd9e6', '#35bccb', '#145a63'],
  tangerine: ['#ff9d52', '#f57d33', '#7a3210'],
  sunny: ['#ffd257', '#f2b72c', '#6b4705'],
  violet: ['#a596ff', '#8875f4', '#2c2190'],
  mint: ['#4fd6a9', '#2dbb8c', '#104a39'],
  sky: ['#70a7f8', '#5088e8', '#1c3e7c'],
} satisfies Record<Tone, Paints>;

/** All the tones by day or at night, for a doodle's fixed details (the robot's heart, the bulb's base…). */
const tones = (atNight: boolean): Record<Tone, Paints> => (atNight ? night : pastel);

/** Draws a doodle from its tone's paints ([main, shade, face]), by day or at night. */
type Draw = (paints: Paints, atNight: boolean) => string;

/** Soft highlights: white by day, a pale cyan tint at night (pure white glares on the dark page). */
const shine = (atNight: boolean) => (atNight ? '#dff6f8' : '#fff');

/** A number rounded to one decimal, and the point at `deg` degrees on a circle round (cx, cy) as "x y". */
const r1 = (v: number) => String(Math.round(v * 10) / 10);
const at = (cx: number, cy: number, r: number, deg: number) =>
  `${r1(cx + r * Math.cos((deg * Math.PI) / 180))} ${r1(cy + r * Math.sin((deg * Math.PI) / 180))}`;

/** `hex` mixed with white: `k` = 0 keeps the colour, 1 is white. */
const tint = (hex: string, k: number) =>
  `#${[1, 3, 5]
    .map((i) =>
      Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

/**
 * Two round eyes of radius `r`, `gap` apart at height `y` and centred on x = `cx`, and a smile `drop` below
 * them, a little narrower than the eyes are apart.
 */
const smiley = (cx: number, y: number, gap: number, drop: number, r: number, face: string) => {
  const width = gap - 2;
  const dip = r1(gap * 0.3);
  return (
    `<circle cx="${r1(cx - gap / 2)}" cy="${y}" r="${r}" fill="${face}"/><circle cx="${r1(cx + gap / 2)}" cy="${y}" r="${r}" fill="${face}"/>` +
    `<path d="M${r1(cx - width / 2)} ${r1(y + drop)}c${r1(width * 0.25)} ${dip} ${r1(width * 0.75)} ${dip} ${r1(width)} 0" fill="none" stroke="${face}" stroke-width="${r1(r * 0.9)}" stroke-linecap="round"/>`
  );
};

/**
 * A gear's outline: `teeth` flat-topped teeth reaching from radius `root` to `tip`, the first one
 * pointing at `phase` degrees. Drawn with a stroke of its own colour, so every corner comes out round
 * (the stroke adds 2 to both radii).
 */
const gearPath = (cx: number, cy: number, teeth: number, root: number, tip: number, phase: number) => {
  const step = 360 / teeth;
  const points = Array.from({ length: teeth }, (_, i) => {
    const a = phase + step * i;
    return [at(cx, cy, root, a - step * 0.3), at(cx, cy, tip, a - step * 0.15), at(cx, cy, tip, a + step * 0.15), at(cx, cy, root, a + step * 0.3)];
  }).flat();
  return `M${points.join('L')}z`;
};
const gear = (d: string, fill: string) => `<path d="${d}" fill="${fill}" stroke="${fill}" stroke-width="4" stroke-linejoin="round"/>`;

/**
 * The hero: a smiling round robot with its arms out to say hello, a glowing bulb on its antenna and a heart on
 * its chest. Wide and low (a big head on a short body), like the other themes' big banner doodles, so it keeps
 * the same distance from the title.
 */
const robot: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const light = shine(atNight);
  return (
    `<path d="M40.5 12c-2.6 2.6-2.6 7.4 0 10M59.5 12c2.6 2.6 2.6 7.4 0 10" fill="none" stroke="${t.sunny[1]}" stroke-width="2.8" stroke-linecap="round"/>` +
    `<path d="M50 26v-6" stroke="${shade}" stroke-width="3.5" stroke-linecap="round"/>` +
    `<circle cx="50" cy="17" r="5" fill="${t.tangerine[0]}"/>` +
    `<path d="M37 67c-9 0-18-2-23-8M63 67c9 0 18-2 23-8" fill="none" stroke="${shade}" stroke-width="5.5" stroke-linecap="round"/>` +
    `<circle cx="12" cy="56" r="5" fill="${main}"/><circle cx="88" cy="56" r="5" fill="${main}"/>` +
    `<rect x="37" y="71" width="10" height="7" rx="3.5" fill="${shade}"/><rect x="53" y="71" width="10" height="7" rx="3.5" fill="${shade}"/>` +
    `<rect x="34" y="56" width="32" height="19" rx="8" fill="${main}"/>` +
    `<path d="M50 72c-4.2-2.8-6-5-6-7.2a3 3 0 0 1 6-.9 3 3 0 0 1 6 .9c0 2.2-1.8 4.4-6 7.2z" fill="${t.tangerine[0]}"/>` +
    `<circle cx="19.5" cy="42" r="5" fill="${shade}"/><circle cx="80.5" cy="42" r="5" fill="${shade}"/>` +
    `<rect x="20" y="24" width="60" height="36" rx="17" fill="${main}"/>` +
    `<rect x="27" y="30" width="46" height="24" rx="12" fill="${light}" fill-opacity=".85"/>` +
    `<ellipse cx="40.5" cy="40.5" rx="3.5" ry="4.2" fill="${face}"/><ellipse cx="59.5" cy="40.5" rx="3.5" ry="4.2" fill="${face}"/>` +
    `<circle cx="41.7" cy="39" r="1.25" fill="${light}"/><circle cx="60.7" cy="39" r="1.25" fill="${light}"/>` +
    `<path d="M44 46.5c3.2 3.4 8.8 3.4 12 0" fill="none" stroke="${face}" stroke-width="3" stroke-linecap="round"/>` +
    `<circle cx="33.5" cy="46" r="3" fill="${t.tangerine[0]}"/><circle cx="66.5" cy="46" r="3" fill="${t.tangerine[0]}"/>`
  );
};

/** A smiling light bulb with a bright idea: little rays above it and a screw base below. */
const bulb: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const rays = [-155, -122, -90, -58, -25].map((deg) => `M${at(50, 45, 29, deg)}L${at(50, 45, 36, deg)}`).join('');
  return (
    `<path d="${rays}" stroke="${shade}" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M50 23A22 22 0 0 1 62.6 63L61 70H39l-1.6-7A22 22 0 0 1 50 23z" fill="${main}" stroke="${main}" stroke-width="3" stroke-linejoin="round"/>` +
    `<rect x="37.5" y="70" width="25" height="7" rx="3.5" fill="${t.sky[1]}"/>` +
    `<rect x="39" y="77.5" width="22" height="6.5" rx="3.25" fill="${t.sky[0]}"/>` +
    `<path d="M44 84.5h12c0 3.6-2.7 6-6 6s-6-2.4-6-6z" fill="${t.sky[1]}"/>` +
    `<ellipse cx="38.5" cy="34" rx="4" ry="7.5" transform="rotate(35 38.5 34)" fill="${shine(atNight)}" fill-opacity=".55"/>` +
    smiley(50, 44, 14, 7, 3.3, face)
  );
};

/** Two meshed gears: a big one with a happy face, turning a small one. */
const gears: Draw = ([main, , face], atNight) => {
  const [small, smallShade] = tones(atNight).aqua;
  // The small gear sits up and to the right; a tooth of each points into a gap of the other.
  const theta = -42;
  const [bx, by] = [37, 62];
  const sx = bx + 44 * Math.cos((theta * Math.PI) / 180);
  const sy = by + 44 * Math.sin((theta * Math.PI) / 180);
  return (
    gear(gearPath(sx, sy, 7, 12.5, 19, theta + 180), small) +
    `<circle cx="${r1(sx)}" cy="${r1(sy)}" r="6" fill="${smallShade}"/><circle cx="${r1(sx)}" cy="${r1(sy)}" r="2.4" fill="${small}"/>` +
    gear(gearPath(bx, by, 10, 20, 27, theta + 18), main) +
    `<ellipse cx="26" cy="50" rx="4" ry="6.5" transform="rotate(40 26 50)" fill="${shine(atNight)}" fill-opacity=".5"/>` +
    smiley(bx, 59, 11, 6.5, 3.2, face)
  );
};

/** A single chunky gear with a hub, bold enough to read while it spins. */
const cog: Draw = ([main, shade], atNight) =>
  gear(gearPath(50, 50, 8, 31, 44, -90), main) +
  `<circle cx="50" cy="50" r="14" fill="${shade}"/><circle cx="50" cy="50" r="6" fill="${main}"/>` +
  `<ellipse cx="33" cy="33" rx="4.5" ry="8" transform="rotate(45 33 33)" fill="${shine(atNight)}" fill-opacity=".5"/>`;

/**
 * A smiling round-bottomed science flask: the face is on the potion in its bulb, bubbles rise out of its
 * neck, up and away to the right, and a little sunny twinkle balances them on the left.
 */
const flask: Draw = ([main, shade, face], atNight) => {
  const light = shine(atNight);
  const glassTint = tint(main, atNight ? 0.6 : 0.75);
  // The bulb is a circle of radius 25 round (48, 66); the neck (x 40 to 56) meets it at y 42.3.
  const glass = 'M40 26V42.3A25 25 0 1 0 56 42.3V26z';
  // A four-pointed twinkle round (x, y), its points `s` from the middle and its sides curving in.
  const twinkle = (x: number, y: number, s: number) =>
    `M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}z`;
  return (
    `<path d="${twinkle(24, 21, 7)}" fill="${tones(atNight).sunny[1]}"/>` +
    `<g fill="${glassTint}" stroke="${shade}" stroke-width="2.8"><circle cx="55" cy="14.5" r="4"/><circle cx="65.5" cy="9.5" r="5.6"/><circle cx="77.5" cy="17" r="4.4"/></g>` +
    `<circle cx="63.6" cy="7.6" r="1.7" fill="${light}"/>` +
    `<path d="${glass}" fill="${glassTint}"/>` +
    `<path d="M23.3 62q6.2-3.2 12.3 0t12.4 0 12.3 0 12.4 0A25 25 0 1 1 23.3 62z" fill="${main}"/>` +
    `<path d="${glass}" fill="none" stroke="${shade}" stroke-width="4.5" stroke-linejoin="round"/>` +
    `<rect x="36" y="21" width="24" height="7" rx="3.5" fill="${shade}"/>` +
    `<path d="M31.5 56a18 18 0 0 1 5-7.5" fill="none" stroke="${light}" stroke-width="3.5" stroke-linecap="round" stroke-opacity=".8"/>` +
    `<g fill="${light}" fill-opacity=".55"><circle cx="34" cy="79" r="2.4"/><circle cx="60" cy="83" r="1.7"/></g>` +
    smiley(48, 72.5, 14, 6.5, 3.6, face)
  );
};

/** A horseshoe magnet with a happy face, sparks jumping from its poles. */
const magnet: Draw = ([main, , face], atNight) => {
  const t = tones(atNight);
  return (
    `<g transform="rotate(20 50 50)">` +
    `<path d="M24 25l-4-7M31 23v-8M38 25l4-7M62 25l-4-7M69 23v-8M76 25l4-7" stroke="${t.sunny[1]}" stroke-width="3.5" stroke-linecap="round"/>` +
    `<path d="M31 30v28a19 19 0 0 0 38 0V30" fill="none" stroke="${main}" stroke-width="17"/>` +
    `<path d="M31 30v11M69 30v11" stroke="${t.sky[0]}" stroke-width="17"/>` +
    `<path d="M26.5 46v12" stroke="${shine(atNight)}" stroke-width="3.5" stroke-linecap="round" stroke-opacity=".6"/>` +
    smiley(50, 73, 10, 5.5, 2.6, face) +
    `</g>`
  );
};

/** A flower on a circuit-line stem, with round solder pads for leaves. */
const circuitFlower: Draw = ([main], atNight) => {
  const t = tones(atNight);
  const [pad, line] = t.mint;
  const petals = [-90, -30, 30, 90, 150, 210]
    .map((deg) => {
      const [x, y] = at(50, 30, 13.5, deg).split(' ');
      return `<ellipse cx="${x}" cy="${y}" rx="8.5" ry="11.5" transform="rotate(${deg + 90} ${x} ${y})"/>`;
    })
    .join('');
  return (
    `<path d="M50 40v16l-9 9v19M50 52l8 8h8M41 72h-9" fill="none" stroke="${line}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<g fill="${pad}" stroke="${line}" stroke-width="3"><circle cx="70" cy="60" r="4.5"/><circle cx="28" cy="72" r="4.5"/><circle cx="41" cy="88" r="5"/></g>` +
    `<g fill="${main}">${petals}</g>` +
    `<circle cx="50" cy="30" r="11.5" fill="${t.sunny[0]}"/>` +
    smiley(50, 28, 9, 5, 2.4, t.sunny[2])
  );
};

/** A curious magnifying glass with a smile in its lens. */
const magnifier: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  return (
    `<path d="M64 64l20 20" stroke="${t.tangerine[1]}" stroke-width="12" stroke-linecap="round"/>` +
    `<path d="M59.5 59.5l7.5 7.5" stroke="${shade}" stroke-width="15"/>` +
    `<circle cx="41" cy="41" r="24" fill="${tint(main, atNight ? 0.45 : 0.6)}" stroke="${shade}" stroke-width="10"/>` +
    `<path d="M26 38a16 16 0 0 1 9-12.5" fill="none" stroke="${shine(atNight)}" stroke-width="4" stroke-linecap="round" stroke-opacity=".9"/>` +
    smiley(41, 41, 13, 7, 3.4, face)
  );
};

/** A tower of building blocks: two at the bottom, a smiling one on top and a triangle for a roof. */
const blocks: Draw = ([main, , face], atNight) => {
  const t = tones(atNight);
  const light = shine(atNight);
  return (
    `<rect x="12" y="60" width="36" height="33" rx="7" fill="${t.tangerine[0]}"/>` +
    `<circle cx="30" cy="76.5" r="7.5" fill="${t.tangerine[1]}"/>` +
    `<rect x="52" y="60" width="36" height="33" rx="7" fill="${t.aqua[0]}"/>` +
    `<path d="M70 69.5l8 13H62z" fill="${t.aqua[1]}" stroke="${t.aqua[1]}" stroke-width="3" stroke-linejoin="round"/>` +
    `<rect x="32" y="25" width="36" height="35" rx="7" fill="${main}"/>` +
    `<path d="M50 7l17 15H33z" fill="${t.violet[0]}" stroke="${t.violet[0]}" stroke-width="4" stroke-linejoin="round"/>` +
    `<path d="M17 65h7M57 65h7M37 30h7" stroke="${light}" stroke-width="3" stroke-linecap="round" stroke-opacity=".6"/>` +
    smiley(50, 39, 14, 7.5, 3.3, face)
  );
};

/** A little helper robot arm on a smiling base, holding up a ball in its claw. */
const robotArm: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const [joint, bolt] = t.sunny;
  return (
    `<path d="M77 29c-4 2-6.5 5.5-6.5 10M77 29c5 0 10 3 12.5 7.5" fill="none" stroke="${shade}" stroke-width="4.5" stroke-linecap="round"/>` +
    `<circle cx="80" cy="43" r="8.5" fill="${t.tangerine[0]}"/>` +
    `<ellipse cx="77" cy="39.5" rx="2.6" ry="1.8" transform="rotate(-30 77 39.5)" fill="${shine(atNight)}" fill-opacity=".6"/>` +
    `<path d="M44 64l6-30 24-10" fill="none" stroke="${main}" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M74 24l3.5 5" stroke="${shade}" stroke-width="7" stroke-linecap="round"/>` +
    `<g fill="${joint}"><circle cx="50" cy="34" r="6.5"/><circle cx="74" cy="24" r="5.5"/></g>` +
    `<g fill="${bolt}"><circle cx="50" cy="34" r="2.4"/><circle cx="74" cy="24" r="2"/></g>` +
    `<rect x="9" y="87" width="46" height="8" rx="4" fill="${shade}"/>` +
    `<rect x="12" y="62" width="40" height="29" rx="10" fill="${main}"/>` +
    `<path d="M17 67.5h8" stroke="${shine(atNight)}" stroke-width="3" stroke-linecap="round" stroke-opacity=".6"/>` +
    `<circle cx="44" cy="62" r="6.5" fill="${joint}"/><circle cx="44" cy="62" r="2.4" fill="${bolt}"/>` +
    smiley(30, 75, 12, 5.5, 3, face)
  );
};

/** A doodle in one tone, by day and at night. */
const make = (draw: Draw, tone: Tone): Doodle => ({ day: draw(pastel[tone], false), night: draw(night[tone], true) });

/** A circuit line under the title: one long trace that steps down and back up, as a circuit board's do. */
const circuit = 'M3 5H38L46 8.5H76L84 5H117';

export const tinkerDoodles: ThemeDoodles = {
  home: [make(robot, 'aqua'), make(bulb, 'sunny'), make(flask, 'violet'), make(gears, 'tangerine')],
  page: [make(robot, 'aqua'), make(cog, 'tangerine'), make(bulb, 'sunny')],
  sections: [
    make(magnet, 'tangerine'),
    make(circuitFlower, 'violet'),
    make(blocks, 'sunny'),
    make(magnifier, 'mint'),
    make(robotArm, 'sky'),
    make(flask, 'aqua'),
  ],
  underline: circuit,
};
