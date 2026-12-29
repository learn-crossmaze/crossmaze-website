// Colour themes and how the site rotates between them. The colours live in src/styles/global.css
// (the default theme, the first in this list) and src/styles/themes.css; the choice of theme is made in the
// admin panel (Site settings → Look and feel) and applied in the browser by layouts/BaseLayout.astro.
// Every theme has a light and a dark version: `color` and `dark` are the browser bar colours.
// "A different theme each day" goes down this list, so neighbours are colours that look different.

export const themes = [
  { id: 'space', label: 'Space Explorers', fonts: 'family=Comfortaa:wght@600;700&family=Nunito:wght@400;600;700;800', color: '#3a2494', dark: '#0f1030' },
  { id: 'tinker', label: 'Tinker Lab', fonts: 'family=Exo+2:wght@600;700&family=Nunito:wght@400;600;700;800', color: '#074e5b', dark: '#0c1d24' },
  { id: 'music', label: 'Music Makers', fonts: 'family=Gabarito:wght@600;700&family=Nunito:wght@400;600;700;800', color: '#7c0f46', dark: '#2b0a34' },
  { id: 'skygarden', label: 'Sky Garden', fonts: 'family=Sora:wght@600;700&family=Nunito:wght@400;600;700;800', color: '#0d4f94', dark: '#0a1c30' },
  { id: 'time', label: 'Time Travellers', fonts: 'family=Rubik:wght@600;700&family=Nunito:wght@400;600;700;800', color: '#7a2110', dark: '#450c28' },
  { id: 'aurora', label: 'Aurora', fonts: 'family=Nunito:wght@400;600;700;800', color: '#46209f', dark: '#071b24' },
  { id: 'forest', label: 'Glow Forest', fonts: 'family=Winky+Sans:wght@600;700&family=Nunito:wght@400;600;700;800', color: '#0d4c30', dark: '#0a2018' },
] as const;

export type ThemeId = (typeof themes)[number]['id'];

/** The theme whose colours, doodles and fonts are the site's own when nothing else is chosen. */
export const defaultTheme: ThemeId = themes[0].id;

export const themeModes = [
  { value: 'fixed', label: 'The same theme every day' },
  { value: 'weekday', label: 'A set theme for each day of the week' },
  { value: 'daily', label: 'A different theme each day, in turn' },
  { value: 'visit', label: 'A random theme on every visit' },
  { value: 'returning', label: 'A random theme for each new visitor, kept on their repeat visits' },
] as const;

export type ThemeMode = (typeof themeModes)[number]['value'];

/** Who sees the dark version of the theme. */
export const darkModes = [
  { value: 'device', label: 'Follow each visitor’s phone or computer, with a light/dark button' },
  { value: 'time', label: 'Dark in the evening (7 pm to 6 am, by the visitor’s clock), with a light/dark button' },
  { value: 'button', label: 'Light, with a button to switch to dark' },
  { value: 'off', label: 'Light only' },
] as const;

export type DarkMode = (typeof darkModes)[number]['value'];

export const weekdays = [
  ['mon', 'Monday'],
  ['tue', 'Tuesday'],
  ['wed', 'Wednesday'],
  ['thu', 'Thursday'],
  ['fri', 'Friday'],
  ['sat', 'Saturday'],
  ['sun', 'Sunday'],
] as const;

export interface ThemeSettings {
  mode: ThemeMode;
  /** The theme for "fixed", and the fallback for everything else. */
  fixed: ThemeId;
  /** The themes "daily", "visit" and "returning" choose from, in this order. */
  rotation: ThemeId[];
  /** One theme per day of the week, for "weekday". */
  weekdays: Record<(typeof weekdays)[number][0], ThemeId>;
  /** Dark mode: follow the visitor's device or the time of day, only by the button, or never. */
  dark: DarkMode;
  /** Festive touches in festival seasons (src/styles/seasons.css). On unless switched off. */
  seasons: boolean;
  /** The page's light follows the time of day: fresh in the morning, golden in the afternoon, rosy at dusk. */
  daylight: boolean;
}

export const fontsHref = (fonts: string) => `https://fonts.googleapis.com/css2?${fonts}&display=swap`;

const ids = themes.map((t) => t.id) as string[];
const isTheme = (value: unknown): value is ThemeId => typeof value === 'string' && ids.includes(value);

/** Cleans up the settings from the admin panel, so a half-filled form still gives a working site. */
export function themeSettings(raw: Partial<Record<keyof ThemeSettings, unknown>> | undefined): ThemeSettings {
  const mode = themeModes.some((m) => m.value === raw?.mode) ? (raw!.mode as ThemeMode) : 'fixed';
  const fixed = isTheme(raw?.fixed) ? raw.fixed : defaultTheme;
  // Settings saved before the themes were replaced name only themes that are gone: then all the new ones take turns.
  const saved = Array.isArray(raw?.rotation) ? (raw.rotation as unknown[]) : [];
  const picked = saved.length ? ids.filter((id) => saved.includes(id)) : [fixed];
  const days = (raw?.weekdays ?? {}) as Record<string, unknown>;
  const dark = darkModes.some((m) => m.value === raw?.dark) ? (raw!.dark as DarkMode) : 'device';
  return {
    mode,
    fixed,
    dark,
    seasons: raw?.seasons !== false,
    daylight: raw?.daylight !== false,
    rotation: (picked.length ? picked : ids) as ThemeId[],
    weekdays: Object.fromEntries(
      weekdays.map(([day], i) => [day, isTheme(days[day]) ? days[day] : days[day] ? ids[i % ids.length] : fixed]),
    ) as ThemeSettings['weekdays'],
  };
}
