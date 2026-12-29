// Aurora: a dreamy, shimmering sky set (a smiling crystal, a shooting star, a firefly, soap bubbles, a
// cloud with a rainbow tail, a snowflake, a happy crescent moon, a snowy mountain with the northern
// lights and a kite made of light) in mint, lilac, pink, aqua, butter and periwinkle, with holographic
// sheens. Soft pastels by day; at night, the clear mid-tones of the northern lights (green-teal, violet,
// pink) that glow on the deep indigo page (dimmed pastels turn grey).
import { type Doodle, type ThemeDoodles } from './shared';

type Tone = 'mint' | 'aqua' | 'lilac' | 'pink' | 'butter' | 'peri';

/**
 * Main colour, a shade for details, and a deep shade of the same hue for faces (eyes, smiles), picked
 * so every face stands out from its body by about the same amount: about 2.3:1 by day (as soft as the
 * other themes' faces) and 4:1 or more at night.
 */
type Paints = [string, string, string];

/** Pastel enough to sit quietly behind text. */
const pastel = {
  mint: ['#b8f0dc', '#92e1c6', '#2c9a77'],
  aqua: ['#bce9f6', '#96d9ed', '#2d93b0'],
  lilac: ['#d8cbff', '#c1acff', '#7a5ddf'],
  pink: ['#ffcbe4', '#ffadd3', '#d55e92'],
  butter: ['#ffe394', '#ffd366', '#ad790b'],
  peri: ['#cad4ff', '#adbdff', '#5a70d5'],
} satisfies Record<Tone, Paints>;

/** The night versions: the colours of the northern lights, clear enough to glow on the indigo page. */
const night = {
  mint: ['#52deb5', '#30c49a', '#0f4c3a'],
  aqua: ['#5bd0ee', '#37b3d8', '#124f5e'],
  lilac: ['#a88cff', '#8e6df5', '#2c1b8a'],
  pink: ['#ff8dc4', '#f569ac', '#84174d'],
  butter: ['#ffd35c', '#ffc044', '#6b4705'],
  peri: ['#819cff', '#6483f4', '#1d338f'],
} satisfies Record<Tone, Paints>;

/** All the tones by day or at night, for the colours a doodle borrows (a rainbow, a firefly's lamp). */
const tones = (atNight: boolean): Record<Tone, Paints> => (atNight ? night : pastel);

/** Draws a doodle from its tone's paints ([main, shade, face]), by day or at night. */
type Draw = (paints: Paints, atNight: boolean) => string;

/** Soft highlights: white by day, a pale lilac tint at night (pure white glares on the dark page). */
const shine = (atNight: boolean) => (atNight ? '#ece6ff' : '#fff');

/** Rosy cheeks. */
const blush = (atNight: boolean) => (atNight ? '#ff7fbd' : '#ff9ec9');

/** The holographic sheen: mint, lilac and pink. */
const sheen = (atNight: boolean) => {
  const t = tones(atNight);
  return [t.mint[0], t.lilac[0], t.pink[0]];
};

/** Computed points: one on a circle round (cx, cy) at an angle, and its "x y" rounded to one decimal. */
type Point = [number, number];
const on = (cx: number, cy: number, r: number, deg: number): Point => [
  cx + r * Math.cos((deg * Math.PI) / 180),
  cy + r * Math.sin((deg * Math.PI) / 180),
];
const r1 = (v: number) => String(Math.round(v * 10) / 10);
const xy = ([x, y]: Point) => `${r1(x)} ${r1(y)}`;

/** A gradient along a line, in the drawing's own units, through evenly spaced colours. */
const linear = (id: string, [x1, y1, x2, y2]: number[], colours: string[]) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">` +
  colours.map((c, i) => `<stop offset="${r1(i / (colours.length - 1))}" stop-color="${c}"/>`).join('') +
  `</linearGradient>`;

/** A soft round glow, fading out to nothing at its edge (so it is never clipped by the box). */
const halo = (id: string, colour: string, strength: number) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${colour}" stop-opacity="${strength}"/>` +
  `<stop offset=".45" stop-color="${colour}" stop-opacity="${r1(strength * 0.55)}"/>` +
  `<stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>`;

/** A four-pointed twinkle centred on (x, y), reaching `r` to each point. */
const twinkle = (x: number, y: number, r: number, colour: string) => {
  const c = `${r1(x)} ${r1(y)}`;
  return (
    `<path d="M${r1(x)} ${r1(y - r)}Q${c} ${r1(x + r)} ${r1(y)}Q${c} ${r1(x)} ${r1(y + r)}` +
    `Q${c} ${r1(x - r)} ${r1(y)}Q${c} ${r1(x)} ${r1(y - r)}z" fill="${colour}"/>`
  );
};

/**
 * A happy face: two eyes `gap` apart on a line through (x, y), each with a glint, a smile below and
 * rosy cheeks, all scaled by `k`.
 */
const smiley = (x: number, y: number, gap: number, colour: string, atNight: boolean, k = 1, cheeks = true) => {
  const eye = (ex: number) =>
    `<circle cx="${r1(ex)}" cy="${r1(y)}" r="${r1(3.2 * k)}" fill="${colour}"/>` +
    `<circle cx="${r1(ex + 1 * k)}" cy="${r1(y - 1.1 * k)}" r="${r1(1.1 * k)}" fill="${shine(atNight)}"/>`;
  const w = 4 * k;
  return (
    (cheeks
      ? `<g fill="${blush(atNight)}" fill-opacity="${atNight ? '.6' : '.75'}">` +
        `<ellipse cx="${r1(x - gap / 2 - 3.2 * k)}" cy="${r1(y + 5.2 * k)}" rx="${r1(2.8 * k)}" ry="${r1(1.9 * k)}"/>` +
        `<ellipse cx="${r1(x + gap / 2 + 3.2 * k)}" cy="${r1(y + 5.2 * k)}" rx="${r1(2.8 * k)}" ry="${r1(1.9 * k)}"/></g>`
      : '') +
    eye(x - gap / 2) +
    eye(x + gap / 2) +
    `<path d="M${r1(x - w)} ${r1(y + 5.5 * k)}q${r1(w)} ${r1(w)} ${r1(2 * w)} 0" fill="none" stroke="${colour}" stroke-width="${r1(3 * k)}" stroke-linecap="round"/>`
  );
};

/**
 * A smiling crystal: a chubby cut gem whose facets shimmer mint, lilac and pink, with twinkles round it.
 * One wide facet at the front holds the face, so no cut line crosses it.
 */
const gem: Draw = ([, shade, face], atNight) => {
  const s = shine(atNight);
  const star = tones(atNight).butter[1];
  return (
    `<defs>${linear('gem-sheen', [14, 20, 86, 88], sheen(atNight))}</defs>` +
    // The table (top edge), the girdle (widest line) and the point; a thick round stroke makes it chubby.
    `<path d="M32 26H68L86 44L50 82L14 44Z" fill="url(#gem-sheen)" stroke="url(#gem-sheen)" stroke-width="14" stroke-linejoin="round"/>` +
    // The crown's upward facets catch the light; the sides of the point are in shade.
    `<path d="M14 44L32 26L27 44ZM27 44L50 26L73 44ZM73 44L68 26L86 44Z" fill="${s}" fill-opacity=".5"/>` +
    `<path d="M14 44H27L50 82ZM73 44H86L50 82Z" fill="${shade}" fill-opacity=".4"/>` +
    `<path d="M14 44H86M32 26L27 44L50 26L73 44L68 26" fill="none" stroke="${s}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".85"/>` +
    smiley(50, 55, 17, face, atNight, 1.3) +
    twinkle(88, 14, 9, star) +
    twinkle(11, 73, 6, star) +
    twinkle(87, 72, 4.5, star)
  );
};

/** A chubby shooting star with a smile, trailing three streaks of light (mint, lilac and pink). */
const shootingStar: Draw = ([main, , face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  // Five points round (62, 38), tipped a little to the left; a thick round-joined stroke makes them chubby.
  const points = [0, 1, 2, 3, 4].flatMap((i) => [xy(on(62, 38, 25, -102 + 72 * i)), xy(on(62, 38, 12, -66 + 72 * i))]);
  return (
    `<g fill="none" stroke-width="6" stroke-linecap="round">` +
    `<path d="M50 45C38 49 24 51 9 51" stroke="${t.mint[1]}"/>` +
    `<path d="M52 53C40 61 27 67 13 71" stroke="${t.lilac[1]}"/>` +
    `<path d="M56 59C48 70 38 80 26 88" stroke="${t.pink[1]}"/></g>` +
    `<path d="M${points.join('L')}z" fill="${main}" stroke="${main}" stroke-width="9" stroke-linejoin="round"/>` +
    `<ellipse cx="55" cy="24" rx="3.5" ry="6" transform="rotate(35 55 24)" fill="${s}" fill-opacity=".6"/>` +
    smiley(62, 38, 12, face, atNight, 0.9) +
    twinkle(14, 34, 4.5, t.lilac[1]) +
    twinkle(40, 92, 4, t.mint[1])
  );
};

/** A little firefly: a round, smiling bug with see-through wings and a glowing lamp. */
const firefly: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const [lamp, lampShade] = t.butter;
  return (
    `<defs>${halo('firefly-glow', lamp, atNight ? 0.7 : 0.9)}` +
    `<radialGradient id="firefly-lamp" cx=".45" cy=".55" r=".6"><stop offset="0" stop-color="${atNight ? '#fff4c2' : '#fffbe8'}"/><stop offset="1" stop-color="${lamp}"/></radialGradient></defs>` +
    `<circle cx="50" cy="68" r="31" fill="url(#firefly-glow)"/>` +
    `<path d="M45 28C43 20 38 15 31 14M55 28C57 20 62 15 69 14" fill="none" stroke="${shade}" stroke-width="3" stroke-linecap="round"/>` +
    `<circle cx="31" cy="14" r="3.6" fill="${lampShade}"/><circle cx="69" cy="14" r="3.6" fill="${lampShade}"/>` +
    `<g fill="${atNight ? t.aqua[0] : s}" fill-opacity="${atNight ? '.5' : '.85'}" stroke="${t.aqua[1]}" stroke-width="2.5">` +
    `<ellipse cx="29" cy="49" rx="15" ry="9.5" transform="rotate(-30 29 49)"/>` +
    `<ellipse cx="71" cy="49" rx="15" ry="9.5" transform="rotate(30 71 49)"/></g>` +
    `<circle cx="50" cy="68" r="15" fill="url(#firefly-lamp)" stroke="${lampShade}" stroke-width="2"/>` +
    `<ellipse cx="45" cy="72" rx="3.5" ry="5.5" transform="rotate(30 45 72)" fill="${s}" fill-opacity=".7"/>` +
    `<circle cx="50" cy="42" r="16" fill="${main}"/>` +
    `<ellipse cx="43" cy="33" rx="3.5" ry="5.5" transform="rotate(45 43 33)" fill="${s}" fill-opacity=".5"/>` +
    smiley(50, 42, 12, face, atNight, 0.9)
  );
};

/**
 * A cluster of soap bubbles with a rainbow sheen round their rims; the biggest one smiles. At night the
 * bubbles are see-through on the dark page, so the face is drawn in the pale highlight colour instead.
 */
const bubbles: Draw = ([, , face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const rim = atNight ? [t.mint[0], t.lilac[0], t.pink[0]] : [t.mint[1], t.lilac[1], t.pink[1]];
  const film = atNight
    ? `<radialGradient id="bubble-film" cx=".42" cy=".4" r=".62"><stop offset="0" stop-color="${t.aqua[0]}" stop-opacity=".12"/><stop offset=".7" stop-color="${t.lilac[0]}" stop-opacity=".3"/><stop offset="1" stop-color="${t.pink[0]}" stop-opacity=".5"/></radialGradient>`
    : `<radialGradient id="bubble-film" cx=".42" cy=".4" r=".62"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".7" stop-color="${t.lilac[0]}" stop-opacity=".45"/><stop offset="1" stop-color="${t.pink[0]}" stop-opacity=".7"/></radialGradient>`;
  const bubble = (cx: number, cy: number, r: number, w: number) => {
    const g = r * 0.68;
    return (
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#bubble-film)" stroke="url(#bubble-rim)" stroke-width="${w}"/>` +
      `<path d="M${xy(on(cx, cy, g, 195))}A${r1(g)} ${r1(g)} 0 0 1 ${xy(on(cx, cy, g, 245))}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-opacity=".85"/>` +
      `<circle cx="${r1(on(cx, cy, g, 268)[0])}" cy="${r1(on(cx, cy, g, 268)[1])}" r="${r1(w * 0.55)}" fill="${s}" fill-opacity=".85"/>`
    );
  };
  return (
    `<defs><linearGradient id="bubble-rim" x1="0" y1="0" x2="1" y2="1">` +
    rim.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join('') +
    `</linearGradient>${film}</defs>` +
    bubble(40, 58, 27, 4.5) +
    bubble(74, 30, 15, 3.5) +
    bubble(79, 71, 10, 3) +
    bubble(19, 20, 6.5, 2.5) +
    smiley(40, 60, 14, atNight ? s : face, atNight, 1, false)
  );
};

/** A smiling cloud zooming along with a rainbow streaming out behind it. */
const rainbowCloud: Draw = ([main, , face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const tail = [t.pink[1], t.butter[1], t.mint[1], t.aqua[1]]
    .map((colour, i) => {
      const y = 42 + 7.5 * i;
      return `<path d="M64 ${y}C46 ${y - 9} 30 ${y + 9} 10 ${y}" stroke="${colour}"/>`;
    })
    .join('');
  return (
    `<g fill="none" stroke-width="7.5" stroke-linecap="round">${tail}</g>` +
    `<g fill="${main}"><circle cx="50" cy="61" r="14"/><circle cx="67" cy="47" r="19"/><circle cx="83" cy="62" r="13"/><rect x="50" y="56" width="33" height="19"/></g>` +
    `<path d="M57 36a15 15 0 0 1 14-6" fill="none" stroke="${s}" stroke-width="4" stroke-linecap="round" stroke-opacity=".7"/>` +
    smiley(68, 56, 13, face, atNight, 0.95)
  );
};

/** A sparkly snowflake: six chunky, forked arms and twinkles between them. Bold enough to read while it spins. */
const snowflake: Draw = ([main, shade], atNight) => {
  const s = shine(atNight);
  const arm = (deg: number) => {
    const fork = on(50, 50, 23, deg);
    return (
      `M50 50L${xy(on(50, 50, 38, deg))}` +
      `M${xy(fork)}L${xy(on(fork[0], fork[1], 12, deg - 48))}M${xy(fork)}L${xy(on(fork[0], fork[1], 12, deg + 48))}`
    );
  };
  const arms = [0, 1, 2, 3, 4, 5].map((i) => -90 + 60 * i);
  return (
    `<path d="${arms.map(arm).join('')}" fill="none" stroke="${shade}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${arms.map((deg) => `M${xy(on(50, 50, 14, deg))}L${xy(on(50, 50, 35, deg))}`).join('')}" stroke="${s}" stroke-width="2.5" stroke-linecap="round" stroke-opacity=".7"/>` +
    `<circle cx="50" cy="50" r="11" fill="${main}" stroke="${shade}" stroke-width="3"/>` +
    `<circle cx="47" cy="47" r="3" fill="${s}" fill-opacity=".85"/>` +
    arms.map((deg) => twinkle(...on(50, 50, 37, deg + 30), 4.5, main)).join('')
  );
};

/** Where two circles cross: going clockwise round the first, the point where it enters the second and the point where it leaves. */
const crossings = (ax: number, ay: number, ar: number, bx: number, by: number, br: number): [Point, Point] => {
  const d = Math.hypot(bx - ax, by - ay);
  const a = (ar * ar - br * br + d * d) / (2 * d);
  const h = Math.sqrt(ar * ar - a * a);
  const [ux, uy] = [(bx - ax) / d, (by - ay) / d];
  const [px, py] = [ax + a * ux, ay + a * uy];
  return [
    [px + h * uy, py - h * ux],
    [px - h * uy, py + h * ux],
  ];
};

/** A happy crescent moon with a rosy cheek, gazing at two twinkles in the crook of its curve. */
const moon: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  // A full moon (46, 54, r 36) with a round bite (64, 40, r 30) taken out of its top right.
  const [from, to] = crossings(46, 54, 36, 64, 40, 30);
  return (
    `<path d="M${xy(from)}A36 36 0 1 0 ${xy(to)}A30 30 0 0 1 ${xy(from)}z" fill="${main}"/>` +
    `<path d="M${xy(on(46, 54, 29, 200))}A29 29 0 0 1 ${xy(on(46, 54, 29, 235))}" fill="none" stroke="${s}" stroke-width="4" stroke-linecap="round" stroke-opacity=".7"/>` +
    `<g fill="${shade}"><circle cx="42" cy="79" r="3.6"/><circle cx="53" cy="81.5" r="2.2"/></g>` +
    `<ellipse cx="22.5" cy="62" rx="3.4" ry="2.3" fill="${blush(atNight)}" fill-opacity="${atNight ? '.6' : '.75'}"/>` +
    // A happy closed eye (an arch) and a smile, looking into the crook of the moon.
    `<path d="M25.5 53.5q3.5-4.5 7 0M28 64.5q4.5 4.5 9.5.5" fill="none" stroke="${face}" stroke-width="3" stroke-linecap="round"/>` +
    twinkle(76, 25, 9, t.pink[1]) +
    twinkle(88, 47, 5, t.lilac[1])
  );
};

/** A smiling, snow-capped mountain with three ribbons of northern lights sweeping up behind its peak. */
const mountain: Draw = ([main, , face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const lights = [t.pink[1], t.lilac[1], t.mint[1]]
    .map((colour, i) => {
      const y = 7.5 * i;
      return `<path d="M7 ${40 + y}C18 ${26 + y} 32 ${34 + y} 50 ${22 + y}S80 ${3 + y} 93 ${14 + y}" stroke="${colour}"/>`;
    })
    .join('');
  return (
    `<g fill="none" stroke-width="7.5" stroke-linecap="round">${lights}</g>` +
    `<path d="M50 29L82 83H18Z" fill="${main}" stroke="${main}" stroke-width="14" stroke-linejoin="round"/>` +
    `<path d="M50 28L62 49Q58 54 54 49Q50 55 46 49Q42 54 38 49Z" fill="${s}" stroke="${s}" stroke-width="8" stroke-linejoin="round"/>` +
    smiley(50, 67, 16, face, atNight, 1.2)
  );
};

/** A kite made of light: four shimmering panes round a glowing middle, with a tail of twinkles. */
const kite: Draw = ([, shade, face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const panes: [string, string][] = [
    ['M50 7L21 36H50z', t.pink[0]],
    ['M50 7L79 36H50z', t.lilac[0]],
    ['M21 36L50 71V36z', t.mint[0]],
    ['M79 36L50 71V36z', t.aqua[0]],
  ];
  return (
    `<defs>${halo('kite-glow', s, atNight ? 0.55 : 0.9)}</defs>` +
    `<g transform="rotate(-10 50 50)">` +
    `<path d="M50 71c-5 7 5 10 0 15s-6 6-9 7" fill="none" stroke="${shade}" stroke-width="2.5" stroke-linecap="round"/>` +
    twinkle(50, 80, 5.5, t.pink[1]) +
    twinkle(41, 91, 4.5, t.butter[1]) +
    panes.map(([d, c]) => `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`).join('') +
    `<circle cx="50" cy="36" r="19" fill="url(#kite-glow)"/>` +
    `<path d="M50 6.5L79.5 36L50 71.5L20.5 36z" fill="none" stroke="${shade}" stroke-width="2.5" stroke-linejoin="round"/>` +
    smiley(50, 35, 13, face, atNight, 0.9) +
    `</g>`
  );
};

/** A doodle in one tone, by day and at night. */
const make = (draw: Draw, tone: Tone): Doodle => ({ day: draw(pastel[tone], false), night: draw(night[tone], true) });

/**
 * A ribbon of light under the title: two long, lazy swells whose control points stay inside the
 * 2.5–9.5 band, so the stroke is never clipped.
 */
const ribbon = 'M2 8 C 18 2.5, 34 2.5, 48 6 S 78 9.5, 92 6 S 112 2.5, 118 4';

export const auroraDoodles: ThemeDoodles = {
  home: [make(gem, 'lilac'), make(shootingStar, 'butter'), make(firefly, 'lilac'), make(bubbles, 'lilac')],
  page: [make(rainbowCloud, 'peri'), make(snowflake, 'peri'), make(moon, 'butter')],
  sections: [
    make(mountain, 'aqua'),
    make(kite, 'lilac'),
    make(moon, 'butter'),
    make(bubbles, 'lilac'),
    make(firefly, 'mint'),
    make(gem, 'pink'),
  ],
  underline: ribbon,
};
