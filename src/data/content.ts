// Loads the site content from /content/*.json.
//
// Those JSON files are the snapshot the site is built from. The admin panel (/admin) edits
// the same content in Firestore; scripts/sync-content.mjs pulls it into these files (and the
// photos into src/assets/cms/) before every deploy, so the site always reflects the admin panel.
//
// Image fields hold a path relative to src/assets/, e.g. "branches/crossmaze-neotown/01.jpg".
import type { ImageMetadata } from 'astro';
import { aboutParagraphs, type AboutParagraph } from './about';
import type { Batch } from './batches';
import { founders, type Founder } from './founders';
import type { CardPick } from '../greetings/types';
import type { ThemeSettings } from './themes';

const images = import.meta.glob<{ default: ImageMetadata }>('../assets/**/*.{jpg,jpeg,png,webp,gif,avif}', {
  eager: true,
});

/** Resolves an image path from the content files to an optimisable Astro image. */
export function image(path: string): ImageMetadata {
  const found = images[`../assets/${path}`];
  if (!found) throw new Error(`Content refers to a missing image: src/assets/${path}`);
  return found.default;
}

export const hasImage = (path: string | undefined | null): path is string =>
  Boolean(path && images[`../assets/${path}`]);

export interface Photo {
  image: string;
  alt: string;
}

export interface SiteContent {
  name: string;
  fullName: string;
  legalName: string;
  tagline: string;
  description: string;
  url: string;
  logo: string;
  phone: string;
  admissionsEmail: string;
  careEmail: string;
  careersEmail: string;
  address: string[];
  addressPincode: string;
  hero: {
    titleStart: string;
    titleHighlight: string;
    lead: string;
    photos: Photo[];
    badgeValue: string;
    badgeLabel: string;
  };
  promise: string;
  about: AboutParagraph[];
  aboutPhoto: Photo;
  quote: { text: string; author: string };
  stats: { value: string; label: string }[];
  daycarePhoto: Photo;
  moments: Photo[];
  /** Every founder with a name; legacy entries (just a name) are read as founders (src/data/founders.ts). */
  founders: Founder[];
  /** Whether the About page (and what search engines read) shows the founders. Off unless set. */
  showFounders: boolean;
  foundedYear: number;
  social: { label: string; href: string }[];
  /** Colour theme settings; see src/data/themes.ts. */
  theme?: Partial<ThemeSettings>;
  /**
   * Festival and special-day greetings (src/greetings); on unless switched off. `popup`: the pop-up opens by
   * itself on the home page, once a day, `popupDelay` seconds after the page loads. `off`: the days (occasion
   * ids) switched off in the admin panel's Festival greetings page; `picks`: the cards changed there, by
   * "<id>-<year>" (src/greetings/types.ts).
   */
  greetings?: { enabled?: boolean; admissions?: boolean; popup?: boolean; popupDelay?: number; off?: string[]; picks?: Record<string, CardPick> };
  /**
   * Event banners (open house, admission drive…): a slim glass bar under the menu on every page from `from` to
   * `to` (YYYY-MM-DD, India time, both days included), one at a time (the first in the list), until the visitor
   * closes it (components/EventBar.astro).
   */
  events?: SiteEvent[];
  /**
   * The “Ask us” chat (components/Ask.astro): "off" unless set; "link" shows it only to whoever opens ?chat=try;
   * "on" shows it to everyone. Set on the admin panel's Ask us chat page; the service (functions/lib/chat.js)
   * reads it too, so switching it off stops the answers at once.
   */
  chat?: { show?: 'off' | 'link' | 'on' };
  /** For parents already at Crossmaze (the footer's Parent login): the LITMUS parents' page and the parents' app. */
  parents?: { portal?: string; appAndroid?: string; appIos?: string };
}

export interface SiteEvent {
  title: string;
  text?: string;
  from: string;
  to: string;
  /** A page of the site ("/branch/crossmaze-neotown#enquire") or a web address. */
  link?: string;
  linkLabel?: string;
}

export interface IconItem {
  icon: string;
  title: string;
  text: string;
}

export interface SectionsContent {
  coreValues: IconItem[];
  approach: IconItem[];
  daycareHighlights: string[];
  extracurricular: { icon: string; label: string }[];
  facilities: (IconItem & { /** Photo for the home page strip; the icon shows when there is none. */ image?: string })[];
  perks: IconItem[];
  faqs: { q: string; a: string }[];
  dayRoutine: IconItem[];
  admissionSteps: IconItem[];
}

export type ToneColor = 'sun' | 'coral' | 'green' | 'sky' | 'navy';

export interface ProgramContent {
  slug: string;
  name: string;
  /** Another name parents know the program by ("LKG" for Junior KG), shown next to its name; empty for none. */
  alsoCalled?: string;
  ages: string;
  /** Who can join, e.g. "2 years or older on 1 June"; shown on Our Programs. */
  joining?: string;
  icon: string;
  color: ToneColor;
  headline: string;
  summary: string;
  paragraphs: string[];
  focusTitle: string;
  focus: string[];
  photo: string;
  photoAlt: string;
}

export interface BranchContent {
  slug: string;
  name: string;
  area: string;
  intro: string;
  /** The page's title in Google and on browser tabs; empty for "Preschool & Day Care in <area> | Crossmaze". */
  seoTitle?: string;
  description: string[];
  address: string[];
  pincode: string;
  mapQuery: string;
  phone: string;
  /** The centre's WhatsApp number with country code; empty to use its phone number. */
  whatsapp?: string;
  email: string;
  centerHead?: { name: string; bio: string[]; photo?: string };
  carpetArea?: string;
  /** Adults to children in day care ("1:6"), shown on the centre's page and cards. */
  daycareRatio?: string;
  amenities: string[];
  programs: string[];
  /** Each program's batches and timings at this branch (src/data/batches.ts). */
  batches?: Batch[];
  photos: string[];
}

export interface JobContent {
  slug: string;
  title: string;
  qualification: string;
  experience: string;
  timings: string[];
  ageLimit?: string;
  /** The qualification in a few words, for the job's share picture (src/careers/poster.ts). */
  shortQualification?: string;
  /** Which centre or area the job is at, on the share picture and the job's own page. */
  location?: string;
  overview: string;
  responsibilities: { title?: string; text: string }[];
  extra?: { title: string; text: string };
}

export interface TestimonialContent {
  quote: string;
  name: string;
  detail: string;
}

/** A blog post (src/data/blog.ts). Text fields use the light formatting in src/data/richText.ts. */
export interface PostContent {
  slug: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  category: string;
  /** Which of the six designs the post uses; see src/data/blog.ts. */
  template: string;
  summary: string;
  cover: string;
  coverAlt: string;
  intro: string;
  sections: { heading: string; text: string; photo: string; caption: string }[];
  quote: { text: string; by: string };
  takeaways: string[];
  author: { name: string; role: string; photo: string };
  cta: { label: string; link: string };
  /** Drafts are only built at /blog/preview/<previewKey>, for checking before they go live. */
  hidden?: boolean;
  previewKey?: string;
}

import siteJson from '../../content/site.json';
import sectionsJson from '../../content/sections.json';
import programsJson from '../../content/programs.json';
import branchesJson from '../../content/branches.json';
import jobsJson from '../../content/jobs.json';
import testimonialsJson from '../../content/testimonials.json';
import postsJson from '../../content/posts.json';

// The About paragraphs are stored as text, each with its subheading (src/data/about.ts); the founders may be
// names or objects (src/data/founders.ts), and showFounders is missing from older copies.
const siteRaw = siteJson as unknown as Omit<SiteContent, 'about' | 'founders' | 'showFounders'> & { about?: unknown; founders?: unknown; showFounders?: unknown };
export const siteContent: SiteContent = {
  ...siteRaw,
  about: aboutParagraphs(siteRaw.about),
  founders: founders(siteRaw.founders),
  showFounders: siteRaw.showFounders === true,
};
// `unknown` first: an item may lack a field nobody filled in, such as its icon, and the type-check (part of every
// publish) can refuse a list in which no item has it.
export const sectionsContent = sectionsJson as unknown as SectionsContent;
export const programsContent = programsJson as ProgramContent[];
export const branchesContent = branchesJson as BranchContent[];
export const jobsContent = jobsJson as JobContent[];
export const testimonialsContent = testimonialsJson as TestimonialContent[];
export const postsContent = postsJson as PostContent[];
