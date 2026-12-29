// Glow Forest: a friendly forest that lights up at night (an owl with a lantern, a jar of fireflies, a smiling
// mushroom, a snail with a glowing shell, a sleepy fox, a lucky clover, an acorn, a fawn with buds of light on its
// antlers, a moth, a hedgehog with lights on its leaves, little mushrooms on a mossy mound, bluebells that are
// lamps, and a fern) in periwinkle, orchid, amber, apricot, berry and leaf green, all round and chubby. Soft
// pastels by day; at night, clearer mid-tones that glow on the deep green page (dimmed pastels turn grey).
import { type Doodle, type ThemeDoodles } from './shared';

type Tone = 'peri' | 'orchid' | 'amber' | 'apricot' | 'berry' | 'leaf' | 'mint' | 'cream';

/** Main colour, a shade for details, and a deep shade of the same hue for faces (eyes, smiles). */
type Paints = [string, string, string];

/** Pastel enough to sit quietly behind text. */
const pastel = {
  peri: ['#ccd3ff', '#adb7fb', '#4f59b8'],
  orchid: ['#ecd2fb', '#d8aef3', '#8f4cba'],
  amber: ['#ffe39c', '#ffcd66', '#a86c0a'],
  apricot: ['#ffd0ae', '#ffb486', '#b85a26'],
  berry: ['#ffc9d5', '#ffa5ba', '#c04a70'],
  leaf: ['#b6e497', '#87cb67', '#3a8429'],
  mint: ['#b9f0d3', '#8bdfb6', '#23865d'],
  cream: ['#fff8e6', '#ffe6b4', '#b07a2e'],
} satisfies Record<Tone, Paints>;

/** The night versions of the pastels: more colour, less light, so they glow in the dark forest. */
const night = {
  peri: ['#93a0ff', '#7484f5', '#1f2a7c'],
  orchid: ['#d294ff', '#b86ef2', '#521a80'],
  amber: ['#ffd25e', '#ffb936', '#6f4504'],
  apricot: ['#ffa066', '#f78148', '#76300f'],
  berry: ['#ff8dac', '#f56a91', '#7f1a3b'],
  leaf: ['#93e069', '#68c84f', '#1f5a1a'],
  mint: ['#62e3aa', '#38c78b', '#0f5038'],
  cream: ['#fff1d2', '#ffdc9a', '#7a5316'],
} satisfies Record<Tone, Paints>;

/** All the tones by day or at night, for the parts a doodle borrows from another tone (a lantern, a cheek, a leaf). */
const tones = (atNight: boolean): Record<Tone, Paints> => (atNight ? night : pastel);

/** Draws a doodle from its tone's paints ([main, shade, face]), by day or at night. */
type Draw = (paints: Paints, atNight: boolean) => string;

/** Soft highlights: white by day, a pale mint tint at night (pure white glares on the dark page). */
const shine = (atNight: boolean) => (atNight ? '#e8ffee' : '#fff');

/** Computed points: one on a circle round (cx, cy) at an angle (0 = right, clockwise), and its "x y". */
type Point = [number, number];
const on = (cx: number, cy: number, r: number, deg: number): Point => [
  cx + r * Math.cos((deg * Math.PI) / 180),
  cy + r * Math.sin((deg * Math.PI) / 180),
];
const r1 = (v: number) => String(Math.round(v * 10) / 10);
const xy = ([x, y]: Point) => `${r1(x)} ${r1(y)}`;

/** A soft round light, fading out to nothing at its edge (so it is never clipped by the box). */
const halo = (id: string, color: string, strength: number) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${strength}"/>` +
  `<stop offset=".5" stop-color="${color}" stop-opacity="${r1(strength * 0.5)}"/>` +
  `<stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;

/**
 * A happy face round (x, y): two eyes `gap` apart, each with a glint, a smile below them and rosy cheeks, all
 * scaled by `k`.
 */
const smiley = (x: number, y: number, gap: number, color: string, atNight: boolean, k = 1, cheeks = true) => {
  const { berry } = tones(atNight);
  const eye = (ex: number) =>
    `<circle cx="${r1(ex)}" cy="${r1(y)}" r="${r1(3.3 * k)}" fill="${color}"/>` +
    `<circle cx="${r1(ex + 1.1 * k)}" cy="${r1(y - 1.2 * k)}" r="${r1(1.1 * k)}" fill="${shine(atNight)}"/>`;
  const cheek = (cx: number) => `<ellipse cx="${r1(cx)}" cy="${r1(y + 5.4 * k)}" rx="${r1(3 * k)}" ry="${r1(2.1 * k)}"/>`;
  const w = 4 * k;
  return (
    (cheeks ? `<g fill="${berry[1]}" fill-opacity=".75">${cheek(x - gap / 2 - 3.6 * k)}${cheek(x + gap / 2 + 3.6 * k)}</g>` : '') +
    eye(x - gap / 2) +
    eye(x + gap / 2) +
    `<path d="M${r1(x - w)} ${r1(y + 5.2 * k)}q${r1(w)} ${r1(w * 1.1)} ${r1(2 * w)} 0" fill="none" stroke="${color}" stroke-width="${r1(2.9 * k)}" stroke-linecap="round"/>`
  );
};

/**
 * The hero: a round, big-eyed owl with its wings open wide, showing the way with a little glowing lantern. Wide
 * and low, like the other themes' big banner doodles, so it keeps clear of the title.
 */
const owl: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const [cream, creamShade] = t.cream;
  const [lamp, lampShade] = t.amber;
  const frame = t.apricot[1];
  const eye = (x: number, look: number) =>
    `<circle cx="${x}" cy="45" r="12" fill="${cream}"/>` +
    `<circle cx="${x + look}" cy="46" r="7" fill="${face}"/><circle cx="${x + look + 2.4}" cy="43.4" r="2.5" fill="${s}"/>` +
    `<circle cx="${x + look - 2.6}" cy="48.8" r="1.2" fill="${s}"/>`;
  return (
    `<defs>${halo('owl-glow', lamp, 0.95)}</defs>` +
    // Wings: three round feathers on each side.
    `<path d="M34 52L10 29M32 56L9 42M33 61L14 54.5M66 52L90 29M68 56L91 42M67 61L84 54.5" stroke="${shade}" stroke-width="12.5" stroke-linecap="round"/>` +
    `<circle cx="85.5" cy="65" r="14.5" fill="url(#owl-glow)"/>` +
    `<g fill="${lampShade}"><ellipse cx="41.5" cy="81.5" rx="6" ry="3.6"/><ellipse cx="58.5" cy="81.5" rx="6" ry="3.6"/></g>` +
    // Body with two ear tufts, a darker brow and a cream tummy.
    `<path d="M28 19C36 20 41 24 50 24S64 20 72 19C76 27 76.5 38 76.5 50 76.5 70 66 81 50 81S23.5 70 23.5 50C23.5 38 24 27 28 19z" fill="${main}" stroke="${main}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M28 19C36 20 41 24 50 24S64 20 72 19C69 29 60 32 50 41 40 32 31 29 28 19z" fill="${shade}" stroke="${shade}" stroke-width="3" stroke-linejoin="round"/>` +
    `<ellipse cx="50" cy="69.5" rx="16.5" ry="11" fill="${cream}"/>` +
    `<path d="M38 66.5q2.7 3 5.4 0M47.3 66.5q2.7 3 5.4 0M56.6 66.5q2.7 3 5.4 0M42.7 73q2.7 3 5.4 0M52 73q2.7 3 5.4 0" fill="none" stroke="${creamShade}" stroke-width="2.4" stroke-linecap="round"/>` +
    eye(38.5, 0.8) +
    eye(61.5, -0.8) +
    `<g fill="${t.berry[1]}" fill-opacity=".75"><ellipse cx="30" cy="59" rx="4" ry="2.7"/><ellipse cx="70" cy="59" rx="4" ry="2.7"/></g>` +
    `<path d="M45.5 51.5Q50 48.5 54.5 51.5 53.5 57.5 50 60 46.5 57.5 45.5 51.5z" fill="${lampShade}" stroke="${lampShade}" stroke-width="1.5" stroke-linejoin="round"/>` +
    // The lantern, hanging from a wing.
    `<path d="M80 57C80 44.5 91 44.5 91 57" fill="none" stroke="${frame}" stroke-width="2.6"/>` +
    `<rect x="78.5" y="58" width="14" height="14" rx="3" fill="${lamp}"/><ellipse cx="85.5" cy="65.5" rx="3.2" ry="4.6" fill="${s}"/>` +
    `<rect x="76.5" y="54" width="18" height="5" rx="2.5" fill="${frame}"/><rect x="76.5" y="71" width="18" height="5" rx="2.5" fill="${frame}"/>`
  );
};

/** A firefly at (x, y), `r` big and tipped by `tilt` degrees: a bright dot under two little wings. */
const firefly = (x: number, y: number, r: number, tilt: number, light: string, wings: string) =>
  `<g transform="translate(${x} ${y}) rotate(${tilt})"><g fill="${wings}">` +
  [-1, 1].map((k) => `<ellipse cx="${r1(k * r * 1.05)}" cy="${r1(-r * 1.1)}" rx="${r1(r * 1.15)}" ry="${r1(r * 0.62)}" transform="rotate(${k * -48} ${r1(k * r * 1.05)} ${r1(-r * 1.1)})"/>`).join('') +
  `</g><circle r="${r}" fill="${light}"/></g>`;

/** A smiling jar of fireflies: little lights with wings, dancing in a warm glow. */
const jar: Draw = ([lamp, lampShade, face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const rim = t.mint[1];
  // At night the jar is a lamp: light all the way through (a see-through amber turns khaki on the green page), with
  // a leaf-green glow round it.
  const light = atNight ? ['#fff0a0', '#ffd95e', '#ffb82e'] : ['#fffdf0', '#fff3cb', '#ffe9b0'];
  const glass = 'M34 28H66C66 35 81 36 81 48V79C81 88 75 94 66 94H34C25 94 19 88 19 79V48C19 36 34 35 34 28z';
  const fly = (x: number, y: number, r: number, tilt: number) => firefly(x, y, r, tilt, atNight ? t.berry[1] : lampShade, atNight ? '#fffdf0' : t.peri[1]);
  return (
    `<defs>${halo('jar-glow', atNight ? '#a4f590' : lamp, atNight ? 0.5 : 0.9)}<radialGradient id="jar-light" cx=".5" cy=".6" r=".62">` +
    light.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join('') +
    `</radialGradient></defs>` +
    `<circle cx="50" cy="57" r="43" fill="url(#jar-glow)"/>` +
    `<path d="${glass}" fill="url(#jar-light)" stroke="${rim}" stroke-width="4.5" stroke-linejoin="round"/>` +
    `<rect x="28" y="11" width="44" height="14" rx="5.5" fill="${t.berry[1]}"/><rect x="33" y="24" width="34" height="6.5" rx="3" fill="${rim}"/>` +
    `<path d="M28 58V50c0-4 2-7 6-8.5" fill="none" stroke="${s}" stroke-width="4" stroke-linecap="round" stroke-opacity=".9"/>` +
    fly(44, 51, 4.2, -14) +
    fly(65, 48, 3.6, 16) +
    smiley(50, 69, 16, face, atNight, 1.25)
  );
};

/** A smiling mushroom with spots of light: the face is on its cap, and a soft light shines out from under it. */
const mushroom: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const [cream, creamShade] = t.cream;
  const light = atNight ? '#fff0a8' : '#fffdf2';
  return (
    `<defs>${halo('cap-glow', atNight ? '#a4f590' : t.amber[0], atNight ? 0.55 : 0.9)}</defs>` +
    `<ellipse cx="50" cy="66" rx="44" ry="26" fill="url(#cap-glow)"/>` +
    `<path d="M41 60C42 72 40 79 36 86 34 90 37 93 41 93H59C63 93 66 90 64 86 60 79 58 72 59 60z" fill="${atNight ? cream : creamShade}"/>` +
    `<path d="M59 60C58 72 60 79 64 86 66 90 63 93 59 93H52C56 84 53 70 53 60z" fill="${atNight ? creamShade : t.amber[1]}" fill-opacity=".55"/>` +
    `<path d="M11 52C11 29 28 13 50 13S89 29 89 52C89 60 84 64 77 64H23C16 64 11 60 11 52z" fill="${main}"/>` +
    `<path d="M11 52C11 60 16 64 23 64H77C84 64 89 60 89 52 84 57 78 58.5 70 58.5H30C22 58.5 16 57 11 52z" fill="${shade}"/>` +
    `<g fill="${light}"><circle cx="50" cy="22.5" r="5"/><circle cx="29.5" cy="30" r="5.5"/><circle cx="70.5" cy="30" r="5.5"/><circle cx="19" cy="45" r="3.6"/><circle cx="81" cy="45" r="3.6"/></g>` +
    smiley(50, 42, 17, face, atNight, 1.25)
  );
};

/** A happy snail whose spiral shell glows, with a light at the tip of each feeler. */
const snail: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const [shell, shellShade] = t.berry;
  const [, lampShade] = t.amber;
  return (
    `<path d="M74 41L69 25M86 41L91 25" stroke="${shade}" stroke-width="4.5" stroke-linecap="round"/><circle cx="68.5" cy="22" r="5.4" fill="${lampShade}"/><circle cx="91.5" cy="22" r="5.4" fill="${lampShade}"/>` +
    `<path d="M5 83.5C5 78.5 10 76 16 76H54C61 76 63 72 63 65V54C63 44 70 37 79.5 37S96 44 96 54V68C96 81 87 89 73 89H11C7 89 5 87 5 83.5z" fill="${main}"/>` +
    `<path d="M5 83.5C5 87 7 89 11 89H73C87 89 96 81 96 68 91 78 83 82 72 82H12C9 82 6 82 5 83.5z" fill="${shade}"/>` +
    `<circle cx="36" cy="51" r="28" fill="${shell}"/>` +
    `<path d="M36 52a5 5 0 0 1 10 0a10 10 0 0 1-20 0a15 15 0 0 1 30 0a20 20 0 0 1-32 16" fill="none" stroke="${atNight ? '#ffe37e' : shellShade}" stroke-width="5.5" stroke-linecap="round"/>` +
    `<path d="M15 47a21 21 0 0 1 9-14" fill="none" stroke="${shine(atNight)}" stroke-width="3.5" stroke-linecap="round" stroke-opacity=".7"/>` +
    smiley(79.5, 54, 13, face, atNight, 1.2)
  );
};

/** A sleepy fox, curled up with its chin on its tail and a firefly keeping it company. */
const fox: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const [cream, creamShade] = t.cream;
  const [, lampShade] = t.amber;
  return (
    `<defs>${halo('fox-glow', t.amber[0], 0.95)}</defs>` +
    `<circle cx="76" cy="18" r="12" fill="url(#fox-glow)"/>` +
    firefly(76, 19, 4, 8, lampShade, atNight ? '#e8ffee' : t.peri[1]) +
    // The body, then the tail wrapped round it to the front, its cream tip under the chin.
    `<path d="M20 62C20 42 38 31 58 31S94 45 94 63 80 86 58 86 20 80 20 62z" fill="${main}"/>` +
    `<path d="M87 58C88 74 72 82 52 82 34 82 20 80 13 72" fill="none" stroke="${shade}" stroke-width="16" stroke-linecap="round"/>` +
    `<path d="M29 80C22 79 17 76 13 72" fill="none" stroke="${creamShade}" stroke-width="16" stroke-linecap="round"/>` +
    // The head.
    `<path d="M18 42L17 23 33 33zM54 42L55 23 39 33z" fill="${shade}" stroke="${shade}" stroke-width="5" stroke-linejoin="round"/>` +
    `<path d="M12 48C12 38 22 32 36 32S60 38 60 48C60 60 47 71 36 74 25 71 12 60 12 48z" fill="${main}"/>` +
    `<path d="M12 49C20 47 31 53 36 63 41 53 52 47 60 49 59 60 47 71 36 74 25 71 13 60 12 49z" fill="${cream}"/>` +
    `<g fill="${t.berry[1]}" fill-opacity=".7"><ellipse cx="20" cy="59" rx="3.2" ry="2.2"/><ellipse cx="52" cy="59" rx="3.2" ry="2.2"/></g>` +
    `<path d="M20.5 50.5q4 4.5 8 0M43.5 50.5q4 4.5 8 0" fill="none" stroke="${face}" stroke-width="3.2" stroke-linecap="round"/>` +
    `<ellipse cx="36" cy="69.5" rx="4.2" ry="3.2" fill="${face}"/>`
  );
};

/** A lucky clover with a light in its middle, bold enough to read while it spins. */
const clover: Draw = ([main, shade], atNight) => {
  const { amber } = tones(atNight);
  const heart = 'M50 50C38 45 27 38 27 25 27 14 40 11 50 21 60 11 73 14 73 25 73 38 62 45 50 50z';
  return (
    [0, 90, 180, 270]
      .map((deg) => `<g transform="rotate(${deg} 50 50)"><path d="${heart}" fill="${main}" stroke="${shade}" stroke-width="3"/><path d="M50 44V31" stroke="${shade}" stroke-width="4" stroke-linecap="round"/></g>`)
      .join('') + `<circle cx="50" cy="50" r="8" fill="${amber[1]}"/><circle cx="50" cy="50" r="3.5" fill="${shine(atNight)}"/>`
  );
};

/** A smiling acorn in a mossy cap, with a leaf on its stalk. */
const acorn: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const [cap, capShade] = t.leaf;
  return (
    `<path d="M49 20C49 14 47 10 43 7" fill="none" stroke="${capShade}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M50 16C55 6 68 4 78 9 73 18 60 22 50 16z" fill="${t.mint[1]}"/>` +
    `<path d="M17 45H83C83 66 69 83 55 92 52 94 48 94 45 92 31 83 17 66 17 45z" fill="${main}"/>` +
    `<path d="M83 45C83 66 69 83 55 92 52 94 48 94 45 92 62 82 72 66 73 45z" fill="${shade}" fill-opacity=".7"/>` +
    `<path d="M11 40C11 26 28 17 50 17S89 26 89 40C89 47 85 50 78 50H22C15 50 11 47 11 40z" fill="${cap}"/>` +
    `<path d="M26 31q6 6 12 0t12 0 12 0 12 0M20 41q6 6 12 0t12 0 12 0 12 0 12 0" fill="none" stroke="${capShade}" stroke-width="3.4" stroke-linecap="round"/>` +
    smiley(49, 63, 18, face, atNight, 1.35)
  );
};

/** A smiling moth with bright spots of light on its wings. */
const moth: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const s = shine(atNight);
  const [cream] = t.cream;
  const [lamp, lampShade] = t.amber;
  const wing =
    `<path d="M50 50C36 54 22 60 21 71 21 79 28 82 34 79 34 86 31 91 27 95 38 93 46 84 50 70z" fill="${shade}"/>` +
    `<path d="M50 44C46 26 30 13 13 15 6 16 4 23 6 32 10 48 28 58 50 56z" fill="${main}"/>` +
    `<circle cx="23" cy="32" r="8" fill="${lampShade}"/><circle cx="23" cy="32" r="4" fill="${s}"/><circle cx="34" cy="69" r="4.5" fill="${lamp}"/>`;
  return (
    `<path d="M46 27C44 19 40 14 34 11M54 27C56 19 60 14 66 11" fill="none" stroke="${shade}" stroke-width="3.5" stroke-linecap="round"/>` +
    wing +
    `<g transform="translate(100 0) scale(-1 1)">${wing}</g>` +
    `<ellipse cx="50" cy="60" rx="7" ry="17" fill="${cream}"/><circle cx="50" cy="38" r="13" fill="${cream}"/>` +
    smiley(50, 37, 10, face, atNight, 0.85)
  );
};

/** A little hedgehog with leaves for prickles and a light at the tip of the longest ones. */
const hedgehog: Draw = ([main, shade], atNight) => {
  const t = tones(atNight);
  const [cream, creamShade] = t.cream;
  const face = t.apricot[2];
  // Leaves in rows, fanned out from behind the face: each row lies over the longer one behind it.
  const [cx, cy] = [60, 70];
  const leaf = (from: number, to: number, w: number, deg: number, fill: string) => {
    const len = to - from;
    return (
      `<path d="M0 0C${r1(len * 0.2)} ${-w} ${r1(len * 0.7)} ${-w} ${len} 0 ${r1(len * 0.7)} ${w} ${r1(len * 0.2)} ${w} 0 0z" ` +
      `transform="translate(${xy(on(cx, cy, from, deg))}) rotate(${deg})" fill="${fill}"/>`
    );
  };
  const long = [176, 194, 212, 230, 248, 266, 284, 302];
  return (
    `<g fill="${t.apricot[1]}"><ellipse cx="38" cy="86" rx="6.5" ry="4"/><ellipse cx="66" cy="87" rx="6.5" ry="4"/></g>` +
    long.map((deg) => leaf(20, 49, 9.5, deg, shade)).join('') +
    `<g fill="${t.amber[1]}">${long.map((deg) => `<circle cx="${r1(on(cx, cy, 50, deg)[0])}" cy="${r1(on(cx, cy, 50, deg)[1])}" r="3.2"/>`).join('')}</g>` +
    `<path d="M22 78C22 54 38 36 58 36S86 52 86 70 74 86 58 86H32C26 86 22 84 22 78z" fill="${main}"/>` +
    [178, 201, 224, 247, 270].map((deg) => leaf(12, 34, 7, deg, shade)).join('') +
    `<circle cx="61" cy="52" r="6" fill="${creamShade}"/>` +
    `<path d="M58 87C49 84 47 69 54 60 60 52 71 52 77 58 84 65 90 68 95 73 98 77 96 81 91 82.5 81 86 68 89 58 87z" fill="${cream}"/>` +
    `<circle cx="94" cy="74.5" r="4.4" fill="${face}"/>` +
    smiley(71, 68, 12, face, atNight, 1.05)
  );
};

/** A family of little lamp mushrooms on a mossy mound, tall bells on thin stalks, with sparks of light above. */
const mushrooms: Draw = ([main, shade, face], atNight) => {
  const t = tones(atNight);
  const [cream, creamShade] = t.cream;
  const [moss, mossShade] = t.leaf;
  const light = atNight ? '#fff0a8' : '#fffdf2';
  /** A bell-shaped cap `w` to each side and `h` high, standing on (x, y), its frilly edge in the shade. */
  const bell = (x: number, y: number, w: number, h: number, [fill, edge]: Paints, tilt: number) =>
    `<g transform="rotate(${tilt} ${x} ${y})"><path d="M${x - w} ${y}C${r1(x - w * 0.9)} ${r1(y - h * 0.65)} ${r1(x - w * 0.5)} ${y - h} ${x} ${y - h}S${r1(x + w * 0.9)} ${r1(y - h * 0.65)} ${x + w} ${y}z" fill="${fill}" stroke="${fill}" stroke-width="5" stroke-linejoin="round"/>` +
    `<path d="M${x - w} ${y}${[0, 1, 2, 3].map(() => `q${r1(w / 4)} ${r1(w / 4)} ${r1(w / 2)} 0`).join('')}" fill="none" stroke="${edge}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const stalk = atNight ? cream : creamShade;
  return (
    `<path d="M25 88C27 78 24 72 19 66M76 88C74 80 77 74 82 70" fill="none" stroke="${stalk}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M50 88C52 74 49 64 50 54" fill="none" stroke="${stalk}" stroke-width="10" stroke-linecap="round"/>` +
    bell(18, 65, 13, 24, t.orchid, -14) +
    bell(83, 69, 11, 20, t.apricot, 12) +
    bell(50, 52, 25, 42, [main, shade, face], 0) +
    `<g fill="${light}"><circle cx="50" cy="18" r="3.4"/><circle cx="39" cy="25" r="2.8"/><circle cx="61" cy="25" r="2.8"/><circle cx="17" cy="49" r="2.4"/><circle cx="83" cy="56" r="2.2"/></g>` +
    smiley(50, 38, 16, face, atNight, 1.15) +
    `<g fill="${t.amber[1]}"><circle cx="20" cy="22" r="3"/><circle cx="80" cy="30" r="3.4"/><circle cx="88" cy="16" r="2.2"/></g>` +
    `<path d="M5 94C10 85 28 81 50 81S90 85 95 94z" fill="${moss}"/><path d="M28 89h7M62 88h8" stroke="${mossShade}" stroke-width="3" stroke-linecap="round"/>`
  );
};

/** A gentle fawn whose antlers are twigs with glowing buds. */
const fawn: Draw = ([main, , face], atNight) => {
  const t = tones(atNight);
  const [cream] = t.cream;
  const [, bud] = t.amber;
  const side = (flip: boolean) =>
    `<g${flip ? ' transform="translate(100 0) scale(-1 1)"' : ''}>` +
    `<path d="M41 40C35 31 32 23 34 11M34 26C28 24 23 19 22 12M37 33C30 34 24 32 19 27" fill="none" stroke="${t.leaf[1]}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<g fill="${bud}"><circle cx="34.5" cy="9" r="4.2"/><circle cx="21.5" cy="10" r="3.6"/><circle cx="17" cy="25.5" r="3.6"/></g>` +
    `<path d="M32 58C20 60 9 55 4 44 15 40 27 43 34 51z" fill="${main}" stroke="${main}" stroke-width="3" stroke-linejoin="round"/><path d="M28 54C20 55 13 52 9 46 17 45 24 47 28 54z" fill="${t.berry[0]}"/></g>`;
  return (
    side(false) +
    side(true) +
    `<path d="M50 36C62 36 72 43 73 54 73 61 70 66 69 73 67 85 60 93 50 93S33 85 31 73C30 66 27 61 27 54 28 43 38 36 50 36z" fill="${main}"/>` +
    `<ellipse cx="50" cy="81" rx="13" ry="11" fill="${cream}"/>` +
    `<g fill="${cream}"><circle cx="50" cy="43" r="2.6"/><circle cx="42.5" cy="46.5" r="2"/><circle cx="57.5" cy="46.5" r="2"/></g>` +
    `<circle cx="38" cy="60" r="4.2" fill="${face}"/><circle cx="62" cy="60" r="4.2" fill="${face}"/><circle cx="39.4" cy="58.5" r="1.4" fill="${shine(atNight)}"/><circle cx="63.4" cy="58.5" r="1.4" fill="${shine(atNight)}"/>` +
    `<g fill="${t.berry[1]}" fill-opacity=".75"><ellipse cx="34" cy="68.5" rx="3.6" ry="2.5"/><ellipse cx="66" cy="68.5" rx="3.6" ry="2.5"/></g>` +
    `<path d="M45 75Q50 72.5 55 75 54 79 50 80 46 79 45 75z" fill="${face}"/><path d="M45.5 84q4.5 3.5 9 0" fill="none" stroke="${face}" stroke-width="2.6" stroke-linecap="round"/>`
  );
};

/** Bluebells that are little lamps, hanging from an arching stalk. */
const bluebells: Draw = ([main, , face], atNight) => {
  const t = tones(atNight);
  const [leaf, stalk] = t.leaf;
  const [lamp, lampShade] = t.amber;
  /** A bell hanging from (x, y), `k` times the size, with a light shining out of it. */
  const bell = (x: number, y: number, k: number, tilt: number, inside = '') =>
    `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${k})"><circle cx="0" cy="27" r="13" fill="url(#bell-glow)"/><circle cx="0" cy="26" r="4.6" fill="${lampShade}"/>` +
    `<path d="M0 0C9 0 12 7 12.5 14 13 19 15 21 18 23 14 27 9 26 6 23 4 26-4 26-6 23-9 26-14 27-18 23-15 21-13 19-12.5 14-12 7-9 0 0 0z" fill="${main}"/>` +
    `<path d="M-6 0C-6-4 6-4 6 0 4 3-4 3-6 0z" fill="${stalk}"/>${inside}</g>`;
  return (
    `<defs>${halo('bell-glow', lamp, 0.95)}</defs>` +
    `<path d="M40 95C28 86 20 72 18 54 30 62 40 76 43 95zM43 95C46 82 54 73 66 68 66 82 57 92 45 95z" fill="${leaf}"/>` +
    `<path d="M42 95C38 66 32 28 50 16 62 9 78 13 83 26M43 22C34 18 23 21 18 31" fill="none" stroke="${stalk}" stroke-width="4.5" stroke-linecap="round"/>` +
    bell(17.5, 33, 0.76, 6) +
    bell(83, 27, 0.8, -4) +
    bell(50, 22, 1, 0, smiley(0, 11, 9.5, face, atNight, 0.85))
  );
};

/** A fern frond with a light at the tip of every leaf. */
const fern: Draw = ([main, shade], atNight) => {
  const { amber } = tones(atNight);
  // Down the stalk: where each pair of leaves grows, how long they are, and the stalk's direction there.
  const pairs: [number, number, number, number][] = [
    [36, 76, 27, -72],
    [40, 62, 25, -68],
    [46, 49, 21, -62],
    [53, 37, 17, -56],
    [61, 27, 12, -48],
  ];
  const leaves = pairs.flatMap(([x, y, len, dir]) => [dir - 62, dir + 62].map((deg) => ({ x, y, len, deg })));
  return (
    `<path d="M32 94C34 66 46 36 74 14" fill="none" stroke="${shade}" stroke-width="5" stroke-linecap="round"/>` +
    leaves
      .map(({ x, y, len, deg }) => {
        const w = len * 0.3;
        return `<path d="M0 0C${r1(len * 0.25)} ${r1(-w)} ${r1(len * 0.75)} ${r1(-w)} ${len} 0C${r1(len * 0.75)} ${r1(w)} ${r1(len * 0.25)} ${r1(w)} 0 0z" transform="translate(${x} ${y}) rotate(${deg})" fill="${main}"/>`;
      })
      .join('') +
    `<g fill="${amber[1]}">${leaves.map(({ x, y, len, deg }) => { const [cx, cy] = on(x, y, len, deg); return `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="3.2"/>`; }).join('')}<circle cx="76" cy="12" r="4"/></g>`
  );
};

/** A doodle in one tone, by day and at night. */
const make = (draw: Draw, tone: Tone): Doodle => ({ day: draw(pastel[tone], false), night: draw(night[tone], true) });

/** A blade of grass under the title: one long, gentle bend. */
const grass = 'M3 9.4C24 9 62 5.6 117 8';

export const forestDoodles: ThemeDoodles = {
  home: [make(owl, 'peri'), make(jar, 'amber'), make(mushroom, 'orchid'), make(snail, 'mint')],
  page: [make(fox, 'apricot'), make(clover, 'leaf'), make(acorn, 'amber')],
  sections: [make(fawn, 'apricot'), make(moth, 'orchid'), make(hedgehog, 'leaf'), make(mushrooms, 'mint'), make(bluebells, 'peri'), make(fern, 'leaf')],
  underline: grass,
};
