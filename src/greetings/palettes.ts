// Card colours for each website theme (src/data/themes.ts), so a greeting card matches the site that day.
// Cards are pictures people save and share, so they keep these light colours in dark mode too.
import { defaultTheme, type ThemeId } from '../data/themes';
import type { Palette, Rng } from './types';

export const palettes: Record<ThemeId, Palette> = {
  space: { bg: ['#ece6ff', '#ffede2', '#e3f0ff'], ink: '#3a2494', head: ['#3a2494', '#7d45d6'], acc: ['#ff6b5a', '#ffc23d', '#2ec5d8', '#8b6cf0', '#4fcf8f'] },
  tinker: { bg: ['#e3f8f1', '#e8f0fa', '#fdf7d8'], ink: '#074e5b', head: ['#074e5b', '#4a3ab8'], acc: ['#1fb5c9', '#ff8a3d', '#ffc93c', '#8a6cf2', '#3fc79a'] },
  music: { bg: ['#ffe3ec', '#ffefdf', '#fff8d8'], ink: '#7c0f46', head: ['#8f1250', '#6f2bb5'], acc: ['#ff5fa2', '#ff8a3d', '#ffc93a', '#2ec9c0', '#9a6cf2'] },
  skygarden: { bg: ['#e3f3ff', '#e8f8e2', '#fff8d8'], ink: '#0d4f94', head: ['#0d4f94', '#1f8a4c'], acc: ['#3ea6f5', '#5cc04a', '#ffc93a', '#ff7a59', '#2ec4b0'] },
  time: { bg: ['#ffead8', '#ffe6df', '#e0f6f2'], ink: '#7a2110', head: ['#9c2f17', '#0a686f'], acc: ['#ff7f63', '#2ec4b6', '#ffc23d', '#7cc65a', '#b56bd6'] },
  aurora: { bg: ['#e6fbf3', '#f0ebff', '#ffe9f4'], ink: '#46209f', head: ['#0a6672', '#5b26b4'], acc: ['#a98bff', '#3fd0a8', '#ff7fbd', '#ffc93c', '#5cb8f0'] },
  forest: { bg: ['#e4f5d8', '#fdf6de', '#f6ecfb'], ink: '#0d4c30', head: ['#0d4c30', '#7a35ad'], acc: ['#5fc46a', '#ffc53d', '#c07af0', '#f2648c', '#3fcf9a'] },
};

/** Quiet colours for solemn days (Good Friday), whatever the theme. */
export const solemnPalette: Palette = {
  bg: ['#f3f1f7', '#eef1f6', '#f6f3ee'],
  ink: '#3d3a5c',
  head: ['#3d3a5c', '#6b6496'],
  acc: ['#b9a7d6', '#e8d9a8', '#a9c2d6', '#d6c3b0', '#c9d6b4'],
};

export const paletteFor = (theme: string | undefined, solemn = false): Palette => (solemn ? solemnPalette : (palettes[theme as ThemeId] ?? palettes[defaultTheme]));

/** The same occasion and year always give the same numbers (FNV-1a seed, then mulberry32). */
export function rng(seedText: string): Rng {
  let h = 2166136261;
  for (const c of seedText) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = <T>(r: Rng, list: readonly T[]): T => list[Math.floor(r() * list.length)];
export const between = (r: Rng, a: number, b: number) => a + r() * (b - a);
export const whole = (r: Rng, a: number, b: number) => Math.floor(between(r, a, b + 1));
