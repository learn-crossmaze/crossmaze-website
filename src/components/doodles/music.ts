// Music Makers: a happy little concert you can see (a singing radio-robot in headphones, two music notes holding
// hands, maracas, a drum, a spinning record, headphones with a smile, a trumpet, a curved keyboard, a choir of sound
// bars, a microphone and a rainbow xylophone) in rose, tangerine, lemon, turquoise and violet, round and bouncy.
// Clear pastels by day; at night, bright mid-tones that glow like stage lights on the plum page (dimmed pastels
// turn grey).
import { type Doodle, type ThemeDoodles } from './shared';

type Tone = 'rose' | 'tangerine' | 'lemon' | 'aqua' | 'violet';

/**
 * Main colour, a shade for details, and a deep shade of the same hue for faces (eyes, smiles), picked so every
 * face stands out from its body: about 3.5:1 to 4:1 by day and 5:1 or more at night.
 */
type Paints = [string, string, string];

/** Pastel enough to sit quietly behind text, a little bolder than the page's own rose, apricot and lemon. */
const pastel = {
  rose: ['#ffadcc', '#ff86b4', '#ad2866'],
  tangerine: ['#ffc598', '#ffa566', '#b24d12'],
  lemon: ['#ffe27a', '#ffca3d', '#996400'],
  aqua: ['#9be8e1', '#62d5cd', '#0f7877'],
  violet: ['#d1beff', '#b498ff', '#643dc0'],
} satisfies Record<Tone, Paints>;

/** The night versions: more colour, less light, so they glow like stage lights on the dark plum page. */
const night = {
  rose: ['#ff84bd', '#ff529f', '#6f0d3c'],
  tangerine: ['#ff9b52', '#ff7f33', '#702b05'],
  lemon: ['#ffdb3a', '#ffbf24', '#6b4300'],
  aqua: ['#54e8dc', '#29d0c6', '#08494a'],
  violet: ['#b795ff', '#9a74ff', '#2c1488'],
} satisfies Record<Tone, Paints>;

/** All the tones by day or at night, for the colours a doodle borrows (a rainbow of bars, a drum's rims). */
const tones = (atNight: boolean): Record<Tone, Paints> => (atNight ? night : pastel);

/** Draws a doodle from its tone's paints ([main, shade, face]), by day or at night. */
type Draw = (paints: Paints, atNight: boolean) => string;

/** Soft highlights and white keys: white by day, a pale pink tint at night (pure white glares on the dark page). */
const shine = (atNight: boolean) => (atNight ? '#ffdff2' : '#fff');

/** Rosy cheeks: on a rose body, its own deeper rose (the usual pink would not show). */
const blush = (atNight: boolean, body = '') => {
  const { rose } = tones(atNight);
  return body === rose[0] ? rose[1] : atNight ? '#ff6fa8' : '#ff97bd';
};

/** A number rounded to one decimal. */
const r1 = (v: number) => String(Math.round(v * 10) / 10);

/** Two rosy cheeks `gap` apart round (x, y). */
const cheeks = (x: number, y: number, gap: number, color: string, k = 1) =>
  [-1, 1].map((side) => `<ellipse cx="${r1(x + (side * gap) / 2)}" cy="${r1(y)}" rx="${r1(3 * k)}" ry="${r1(2.1 * k)}" fill="${color}"/>`).join('');

/** Two eyes with a glint, `gap` apart round (x, y). */
const eyes = (x: number, y: number, gap: number, face: string, atNight: boolean, k = 1) =>
  [-1, 1]
    .map((side) => {
      const ex = x + (side * gap) / 2;
      return (
        `<ellipse cx="${r1(ex)}" cy="${r1(y)}" rx="${r1(3.1 * k)}" ry="${r1(3.6 * k)}" fill="${face}"/>` +
        `<circle cx="${r1(ex + 1.1 * k)}" cy="${r1(y - 1.4 * k)}" r="${r1(1.2 * k)}" fill="${shine(atNight)}"/>`
      );
    })
    .join('');

/** A happy face: eyes `gap` apart round (x, y), a smile below and rosy cheeks, all scaled by `k`. */
const smiley = (x: number, y: number, gap: number, face: string, atNight: boolean, k = 1, cheek = blush(atNight)) => {
  const w = 4.2 * k;
  return (
    cheeks(x, y + 5.8 * k, gap + 7.4 * k, cheek, k) +
    eyes(x, y, gap, face, atNight, k) +
    `<path d="M${r1(x - w)} ${r1(y + 5.4 * k)}q${r1(w)} ${r1(w * 1.15)} ${r1(2 * w)} 0" fill="none" stroke="${face}" stroke-width="${r1(3 * k)}" stroke-linecap="round"/>`
  );
};

/** A little quaver with its head at (x, y), scaled by `k` and leaning by `tilt` degrees. */
const quaver = (x: number, y: number, k: number, color: string, tilt = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${k})">` +
  `<ellipse rx="5.2" ry="4.2" transform="rotate(-20)" fill="${color}"/>` +
  `<path d="M4-1V-15.5C5-11 10.5-11 9.8-5" fill="none" stroke="${color}" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/></g>`;

/**
 * The hero: a singing radio-robot in big headphones, with a radio antenna, dancing equaliser bars on its tummy
 * and notes floating off to both sides. Wide and low, so it keeps clear of the banner's title.
 */
const radioRobot: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const [phones, phonesShade] = t.aqua;
  const bars: [number, Tone][] = [
    [6, 'rose'],
    [9.5, 'tangerine'],
    [12, 'lemon'],
    [7.5, 'aqua'],
    [11, 'violet'],
    [8.5, 'rose'],
    [5, 'tangerine'],
  ];
  return (
    quaver(8, 27, 1, t.violet[1], -10) +
    quaver(88.5, 25, 0.85, t.tangerine[1], 12) +
    `<path d="M69 17l7-10.5" stroke="${phonesShade}" stroke-width="3.5" stroke-linecap="round"/><circle cx="77" cy="6" r="4.7" fill="${t.lemon[1]}"/>` +
    `<path d="M17 46C15 7 85 7 83 46" fill="none" stroke="${phonesShade}" stroke-width="6.5" stroke-linecap="round"/>` +
    `<g fill="${shade}"><rect x="30" y="70" width="13" height="10" rx="4.5"/><rect x="57" y="70" width="13" height="10" rx="4.5"/></g>` +
    // The head and tummy in one round box, the tummy a shade deeper.
    `<rect x="17" y="25" width="66" height="50" rx="18" fill="${main}"/>` +
    `<path d="M17 53.5H83V57A18 18 0 0 1 65 75H35A18 18 0 0 1 17 57z" fill="${shade}" fill-opacity=".7"/>` +
    `<ellipse cx="30" cy="32" rx="3" ry="6" transform="rotate(54 30 32)" fill="${s}" fill-opacity=".6"/>` +
    `<g fill="${phonesShade}"><rect x="4" y="37" width="12" height="22" rx="6"/><rect x="84" y="37" width="12" height="22" rx="6"/></g>` +
    `<g fill="${phones}"><rect x="11" y="33.5" width="11" height="29" rx="5.5"/><rect x="78" y="33.5" width="11" height="29" rx="5.5"/></g>` +
    cheeks(50, 46.3, 37, shade, 1.35) +
    eyes(50, 39.3, 21, face, atNight, 1.2) +
    // Singing: an open mouth with a little tongue.
    `<path d="M43.5 44.2h13a6.5 6.5 0 0 1-13 0z" fill="${face}" stroke="${face}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<ellipse cx="50" cy="48.6" rx="3.4" ry="1.9" fill="${t.tangerine[0]}"/>` +
    // The equaliser's screen: white by day, deep raspberry with glowing bars at night.
    `<rect x="29" y="56.5" width="42" height="15.5" rx="6" fill="${atNight ? '#8c1558' : '#fff'}" fill-opacity=".92"/>` +
    bars.map(([h, tone], i) => `<rect x="${r1(32 + 5.35 * i)}" y="${r1(70.2 - h)}" width="3.9" height="${h}" rx="1.9" fill="${t[tone][atNight ? 0 : 1]}"/>`).join('') +
    `<g fill="${t.lemon[1]}"><circle cx="23.5" cy="66" r="3.3"/><circle cx="76.5" cy="66" r="3.3"/></g>`
  );
};

/** Two smiling music notes under one beam, holding hands. They sit high in the box, clear of the photo below. */
const notes: Draw = ([main, shade, face], atNight) => {
  const [friend, friendShade, friendFace] = tones(atNight).aqua;
  return (
    `<defs><linearGradient id="beam" gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="92" y2="0"><stop offset=".25" stop-color="${friendShade}"/><stop offset=".75" stop-color="${shade}"/></linearGradient></defs>` +
    `<path d="M40.5 65V21" stroke="${friendShade}" stroke-width="5.5" stroke-linecap="round"/><path d="M92 56V10" stroke="${shade}" stroke-width="5.5" stroke-linecap="round"/>` +
    `<path d="M40.5 18.5L92 7V12.5L40.5 24z" fill="url(#beam)" stroke="url(#beam)" stroke-width="5.5" stroke-linejoin="round"/>` +
    // Hand in hand: each note's arm in its own colour.
    `<path d="M37 75q6 6 12.5 3" fill="none" stroke="${friendShade}" stroke-width="4.5" stroke-linecap="round"/><path d="M61 70q-4 7.5-11.5 8" fill="none" stroke="${shade}" stroke-width="4.5" stroke-linecap="round"/>` +
    `<ellipse cx="23" cy="67" rx="20" ry="17.5" transform="rotate(-14 23 67)" fill="${friend}"/>` +
    `<ellipse cx="74.5" cy="57.5" rx="20" ry="17.5" transform="rotate(-14 74.5 57.5)" fill="${main}"/>` +
    smiley(23, 65, 14, friendFace, atNight, 1.15) +
    smiley(74.5, 55.5, 14, face, atNight, 1.15)
  );
};

/** A smiling drum with bright rims: one stick taps it, the other swings up for the next beat. */
const drum: Draw = ([main, , face], atNight) => {
  const t = tones(atNight);
  const [rim, rimShade] = t.lemon;
  const wood = t.violet[1];
  return (
    `<path d="M92 34L66 12" stroke="${wood}" stroke-width="5" stroke-linecap="round"/><circle cx="64" cy="10.5" r="5.5" fill="${wood}"/>` +
    `<path d="M15 47V78A35 12.5 0 0 0 85 78V47z" fill="${main}"/>` +
    `<path d="M15 74v6a35 12.5 0 0 0 70 0v-6a35 12.5 0 0 1-70 0z" fill="${rimShade}"/>` +
    `<path d="M15 46v6a35 12.5 0 0 0 70 0v-6z" fill="${rim}"/>` +
    `<ellipse cx="50" cy="46" rx="35" ry="12.5" fill="${rimShade}"/><ellipse cx="50" cy="45.5" rx="29.5" ry="8.8" fill="${shine(atNight)}"/>` +
    `<path d="M10 12L37 40" stroke="${wood}" stroke-width="5" stroke-linecap="round"/><circle cx="38.5" cy="41.5" r="5.5" fill="${wood}"/>` +
    `<path d="M50 33l3-6M57 36l6-4" stroke="${t.rose[1]}" stroke-width="3" stroke-linecap="round"/>` +
    smiley(50, 67.5, 16, face, atNight, 1.15)
  );
};

/** A pair of smiling maracas, crossed and shaking. */
const maracas: Draw = (paints, atNight) => {
  const t = tones(atNight);
  const maraca = (tilt: number, [body, shade, face]: Paints, grip: string) =>
    `<g transform="translate(50 63) rotate(${tilt})">` +
    `<path d="M0-14V29" stroke="${grip}" stroke-width="7.5" stroke-linecap="round"/>` +
    `<ellipse cy="-32" rx="17.5" ry="20.5" fill="${body}"/>` +
    `<path d="M-14.5-20.5a17.5 20.5 0 0 0 29 0z" fill="${shade}"/>` +
    `<ellipse cx="-9" cy="-43" rx="2.6" ry="5" transform="rotate(35 -9 -43)" fill="${shine(atNight)}" fill-opacity=".6"/>` +
    smiley(0, -34.5, 12, face, atNight, 0.95, blush(atNight, body)) +
    `</g>`;
  return (
    maraca(37, t.violet, t.aqua[1]) +
    maraca(-37, paints, t.lemon[1]) +
    `<path d="M50 5v7M40.5 8l2 6M59.5 8l-2 6" stroke="${t.lemon[1]}" stroke-width="3.2" stroke-linecap="round"/>`
  );
};

/** A record with a big smile on its label: bold enough to read while it spins. */
const record: Draw = ([main, shade], atNight) => {
  const [label, , face] = tones(atNight).lemon;
  return (
    `<circle cx="50" cy="50" r="46" fill="${main}"/>` +
    `<path d="M50 50L20.5 14.8A46 46 0 0 1 36 6.2zM50 50L79.5 85.2A46 46 0 0 1 64 93.8z" fill="${shine(atNight)}" fill-opacity=".5"/>` +
    `<g fill="none" stroke="${shade}" stroke-width="2.6"><circle cx="50" cy="50" r="39.5"/><circle cx="50" cy="50" r="33"/></g>` +
    `<circle cx="50" cy="50" r="26.5" fill="${label}"/>` +
    smiley(50, 46, 18, face, atNight, 1.4)
  );
};

/** Headphones with a smile: an eye on each ear cup, and the cable for a grin. */
const headphones: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const cups = [22, 78].map((x) => `<rect x="${x - 14}" y="41" width="28" height="38" rx="13" fill="${main}"/>`).join('');
  return (
    `<path d="M22 50C18 1 82 1 78 50" fill="none" stroke="${shade}" stroke-width="9" stroke-linecap="round"/>` +
    `<path d="M35 18.5C43.5 12.5 56.5 12.5 65 18.5" fill="none" stroke="${t.rose[1]}" stroke-width="8" stroke-linecap="round"/>` +
    `<path d="M27 80C33 97 67 97 73 80" fill="none" stroke="${t.tangerine[1]}" stroke-width="5.5" stroke-linecap="round"/>` +
    cups +
    eyes(50, 57, 56, face, atNight, 1.45) +
    cheeks(50, 68.5, 56, blush(atNight), 1.5)
  );
};

/** A shiny little trumpet with notes flying out of its bell. */
const trumpet: Draw = ([main, shade], atNight) => {
  const t = tones(atNight);
  const valves = [35, 44.5, 54]
    .map((x) => `<path d="M${x} 50V71" stroke="${t.rose[0]}" stroke-width="7" stroke-linecap="round"/><path d="M${x} 46v-6M${x - 2.5} 39h5" stroke="${t.violet[1]}" stroke-width="4" stroke-linecap="round"/>`)
    .join('');
  return (
    `<g transform="translate(-3.5 10) rotate(-20 50 56) scale(1.04)">` +
    `<rect x="26" y="56" width="37" height="21" rx="10.5" fill="none" stroke="${shade}" stroke-width="6.5"/>` +
    `<path d="M12 56H62" stroke="${main}" stroke-width="7.5" stroke-linecap="round"/><path d="M10 50.5v11" stroke="${shade}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M57 53.5C69 53 77 46 82 34V78C77 66 69 59 57 58.5z" fill="${main}" stroke="${main}" stroke-width="4" stroke-linejoin="round"/>` +
    `<ellipse cx="83" cy="56" rx="6.5" ry="24.5" fill="${shade}"/><ellipse cx="84" cy="56" rx="3.6" ry="18" fill="${t.tangerine[1]}"/>` +
    `<path d="M66 50q6-2 10-8" fill="none" stroke="${shine(atNight)}" stroke-width="3" stroke-linecap="round" stroke-opacity=".75"/>` +
    valves +
    `</g>` +
    quaver(52, 20, 1.1, t.aqua[1], -8) +
    quaver(83, 17.5, 1, t.rose[1], 12)
  );
};

/** A curved little keyboard, bent like a rainbow, with notes hopping off its keys. */
const keyboard: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const [cx, cy] = [50, 84];
  const [from, to] = [-174, -6];
  const at = (r: number, deg: number) => `${r1(cx + r * Math.cos((deg * Math.PI) / 180))} ${r1(cy + r * Math.sin((deg * Math.PI) / 180))}`;
  /** A slice of the ring between two radii. */
  const slice = (inner: number, outer: number, a: number, b: number) =>
    `M${at(outer, a)}A${outer} ${outer} 0 0 1 ${at(outer, b)}L${at(inner, b)}A${inner} ${inner} 0 0 0 ${at(inner, a)}z`;
  /** Lines along the edges between the seven white keys (`keys`), from one radius to another. */
  const edges = (keys: number[], inner: number, outer: number) =>
    keys.map((i) => `M${at(outer, from + ((to - from) / 7) * i)}L${at(inner, from + ((to - from) / 7) * i)}`).join('');
  return (
    `<path d="${slice(16, 43, from, to)}" fill="${main}" stroke="${main}" stroke-width="6" stroke-linejoin="round"/>` +
    `<path d="${slice(18.5, 36.5, from + 1, to - 1)}" fill="${s}" stroke="${s}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="${edges([1, 2, 3, 4, 5, 6], 17, 38)}" stroke="${main}" stroke-width="1.8"/>` +
    `<path d="${edges([1, 2, 4, 5, 6], 28.5, 34.5)}" stroke="${face}" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M${at(42.5, -132)}A42.5 42.5 0 0 1 ${at(42.5, -108)}" fill="none" stroke="${s}" stroke-width="2.6" stroke-linecap="round" stroke-opacity=".6"/>` +
    quaver(25, 27, 1.15, t.rose[1], -12) +
    quaver(49, 21, 1.15, t.tangerine[1]) +
    quaver(74, 27, 1.15, shade, 10)
  );
};

/** A dancing sound wave: five round bars, short and tall, each a smiling singer in its own colour. */
const soundBars: Draw = (_, atNight) => {
  const t = tones(atNight);
  const bars: [number, Tone][] = [
    [42, 'rose'],
    [66, 'tangerine'],
    [90, 'lemon'],
    [58, 'aqua'],
    [44, 'violet'],
  ];
  return bars
    .map(([height, tone], i) => {
      const [body, , face] = t[tone];
      const x = 13 + 18.5 * i;
      const y = 50 - height / 2;
      return (
        `<rect x="${r1(x - 8.4)}" y="${y}" width="16.8" height="${height}" rx="8.4" fill="${body}"/>` +
        cheeks(x, 52.4, 10.6, blush(atNight, body), 0.62) +
        eyes(x, 47.5, 7, face, atNight, 0.68) +
        `<path d="M${r1(x - 2.7)} 51.8q2.7 3.3 5.4 0" fill="none" stroke="${face}" stroke-width="2" stroke-linecap="round"/>`
      );
    })
    .join('');
};

/** A round, old-time microphone on its stand, with sound rings. */
const microphone: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const stand = t.lemon[1];
  return (
    `<path d="M50 74V90" stroke="${stand}" stroke-width="6.5"/><path d="M34 92.5H66" stroke="${stand}" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M25 42v7a25 25 0 0 0 50 0v-7" fill="none" stroke="${stand}" stroke-width="5.5" stroke-linecap="round"/>` +
    `<rect x="32" y="6" width="36" height="60" rx="18" fill="${main}"/>` +
    `<path d="M32 47h36v1a18 18 0 0 1-36 0z" fill="${shade}"/>` +
    `<path d="M42 14.5H58M37.5 22H62.5" stroke="${shade}" stroke-width="3.2" stroke-linecap="round"/>` +
    smiley(50, 33, 15, face, atNight, 1.05, blush(atNight, main)) +
    `<path d="M15 22q-6 10 0 20M85 22q6 10 0 20" fill="none" stroke="${t.aqua[1]}" stroke-width="4.2" stroke-linecap="round"/>`
  );
};

/** A toy xylophone with rainbow bars and a mallet. */
const xylophone: Draw = (_, atNight) => {
  const t = tones(atNight);
  const bars = (['rose', 'tangerine', 'lemon', 'aqua', 'violet', 'rose'] as const)
    .map((tone, i) => {
      const x = 9 + 14.2 * i;
      const half = 34 - 3.6 * i;
      return (
        `<rect x="${r1(x)}" y="${r1(46 - half)}" width="11.5" height="${r1(2 * half)}" rx="5" fill="${t[tone][i === 5 ? 1 : 0]}"/>` +
        `<g fill="${shine(atNight)}"><circle cx="${r1(x + 5.75)}" cy="${r1(27.4 + 1.7 * i)}" r="2"/><circle cx="${r1(x + 5.75)}" cy="${r1(64.6 - 1.7 * i)}" r="2"/></g>`
      );
    })
    .join('');
  return (
    `<path d="M5 26L95 37M5 66L95 55" stroke="${t.lemon[1]}" stroke-width="5" stroke-linecap="round"/>` +
    bars +
    `<path d="M92 92L62 68" stroke="${t.violet[1]}" stroke-width="4.5" stroke-linecap="round"/><circle cx="60" cy="66.5" r="7" fill="${t.rose[1]}"/>`
  );
};

/** A doodle in one tone, by day and at night. */
const make = (draw: Draw, tone: Tone): Doodle => ({ day: draw(pastel[tone], false), night: draw(night[tone], true) });

/** A sound wave under the title: soft, even ripples that start low, clear of the tail of the "g" above. */
const ripples = 'M3 9.4H9C17 9.4 19 7 27 7S38 9.4 45 9.4 56 7 63 7 74 9.4 81 9.4 92 7 99 7 110 8.6 117 8.6';

export const musicDoodles: ThemeDoodles = {
  home: [make(radioRobot, 'rose'), make(notes, 'violet'), make(maracas, 'rose'), make(drum, 'aqua')],
  page: [make(radioRobot, 'rose'), make(record, 'violet'), make(drum, 'tangerine')],
  sections: [
    make(headphones, 'aqua'),
    make(trumpet, 'lemon'),
    make(keyboard, 'violet'),
    make(soundBars, 'rose'),
    make(microphone, 'rose'),
    make(xylophone, 'lemon'),
  ],
  underline: ripples,
};
