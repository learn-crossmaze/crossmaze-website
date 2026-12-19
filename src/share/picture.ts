// What the share pictures have in common (a job's poster, src/careers/poster.ts, and a centre's admissions
// poster, src/share/centre.ts): the fonts, the logo, lucide icons, the pastel background with its glows and
// stars, the yellow label, and drawing. Laid out by satori (flexbox and text in the site's card fonts) and
// drawn by resvg, when the site is built.
import fs from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import QRCode from 'qrcode';
import * as icons from 'lucide-static';

const root = process.cwd();
const read = (file: string) => fs.readFileSync(path.join(root, file));
// Fredoka 700 and Nunito 700/800, cut to the Latin letters (with – · ₹ ’ and digits) the pictures use.
let fonts: { name: string; data: Buffer; weight: 700 | 800; style: 'normal' }[] | undefined;
const loadFonts = () =>
  (fonts ??= [
    { name: 'Display', data: read('src/careers/fonts/fredoka-700.ttf'), weight: 700, style: 'normal' },
    { name: 'Text', data: read('src/careers/fonts/nunito-700.ttf'), weight: 700, style: 'normal' },
    { name: 'Text', data: read('src/careers/fonts/nunito-800.ttf'), weight: 800, style: 'normal' },
  ]);
let logo: string | undefined;
export const loadLogo = () => (logo ??= `data:image/png;base64,${read('public/logo.png').toString('base64')}`);

export const svgUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
export function icon(name: string, size: number, color: string) {
  const svg = (icons as Record<string, unknown>)[name];
  if (typeof svg !== 'string') throw new Error(`Unknown lucide icon "${name}"`);
  return svgUri(
    svg
      .replace(/width="24"/, `width="${size}"`)
      .replace(/height="24"/, `height="${size}"`)
      .replace(/stroke="currentColor"/, `stroke="${color}"`)
      .replace(/stroke-width="2"/, 'stroke-width="2.2"'),
  );
}
/** Whether lucide has an icon of that name (program icons are typed in the admin panel). */
export const hasIcon = (name: string) => typeof (icons as Record<string, unknown>)[name] === 'string';

// A tiny element builder for satori (it takes React-like objects).
export type Node = { type: string; props: Record<string, unknown> };
export const h = (type: string, style: Record<string, unknown>, ...children: unknown[]): Node => ({
  type,
  props: { style: { display: 'flex', ...style }, children: children.flat().filter((c) => c !== false && c != null) },
});
export const img = (src: string, width: number, height: number, style: Record<string, unknown> = {}): Node => ({
  type: 'img',
  props: { src, width, height, style },
});
export const star = (x: number, y: number, size: number, color: string, turn = 0) =>
  img(
    svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="${color}" d="M12 1.5l2.9 6.6 7.1.7-5.4 4.8 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 8.8l7.1-.7z"/></svg>`),
    size,
    size,
    { position: 'absolute', left: x, top: y, transform: `rotate(${turn}deg)` },
  );
export const glow = (x: number, y: number, size: number, color: string) =>
  h('div', { position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: size, backgroundColor: color });

export const INK = '#14307f';
export const TEXT = '#1d2b5c';
export const MUTED = '#4a5578';
export const BACKGROUND = 'linear-gradient(160deg, #ffe9d6 0%, #fde3f1 38%, #e6e4ff 68%, #dff6ec 100%)';
export const TITLE = 'linear-gradient(120deg, #14307f 0%, #4b3fb5 55%, #c2387a 100%)';
/** The frosted white card the poster's words sit on. */
export const CARD = {
  borderRadius: 56,
  backgroundColor: 'rgba(255, 255, 255, 0.74)',
  border: '2px solid rgba(255, 255, 255, 0.92)',
  boxShadow: '0 30px 80px -30px rgba(20, 48, 127, 0.35)',
};
/** A dashed line above the poster's foot (the link and the QR code). */
export const FOOT_RULE = '2px dashed rgba(20, 48, 127, 0.18)';

/** The yellow label at the top: "We’re hiring", "Admissions open 2027–28". */
export const label = (size: number, iconName: string, text: string) =>
  h(
    'div',
    {
      alignSelf: 'flex-start',
      alignItems: 'center',
      gap: Math.round(size * 0.35),
      padding: `${Math.round(size * 0.33)}px ${Math.round(size * 0.72)}px`,
      borderRadius: 999,
      backgroundImage: 'linear-gradient(135deg, #ffde75 0%, #ffc93c 50%, #ffb224 100%)',
      color: '#131a3a',
      fontFamily: 'Display',
      fontSize: size,
    },
    img(icon(iconName, size, '#131a3a'), size, size),
    text,
  );

/** The QR code to a link, framed in white. */
export async function qrBox(url: string, size: number) {
  const qr = await QRCode.toString(url, { type: 'svg', margin: 0, color: { dark: INK, light: '#ffffff' } });
  return h(
    'div',
    { flexShrink: 0, padding: Math.round(size * 0.086), borderRadius: 22, backgroundColor: '#ffffff', boxShadow: '0 10px 30px -16px rgba(20, 48, 127, 0.4)' },
    img(svgUri(qr), size, size),
  );
}

/** A title never breaks at its hyphen ("In-Charge"): a word joiner after each one keeps the word whole. */
export const unbroken = (title: string) => title.replace(/-/g, '-\u2060');

export type Picture = { tree: Node; width: number; height: number };

export async function draw({ tree, width, height }: Picture) {
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], { width, height, fonts: loadFonts() });
  return new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng();
}

/** How tall a tree comes out at a given width (satori lays it out at its natural height), to fit words to a picture. */
export async function measure(tree: Node, width: number) {
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], { width, fonts: loadFonts() });
  return Number(/height="([\d.]+)"/.exec(svg)?.[1] ?? Infinity);
}
