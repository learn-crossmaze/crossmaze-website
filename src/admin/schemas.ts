// Describes every editable piece of content. The admin panel builds its forms from these schemas,
// and the field keys match content/*.json (which the website is built from).
import { amenityList, defaultIcon, iconChoices } from '../data/amenities';
import { darkModes, themes, themeModes, weekdays } from '../data/themes';
import { categories, templates } from '../data/blogOptions';
import { endsAfterStart, formatTime, seatLabels } from '../data/batches';
import { aboutHeadingMax, aboutParagraph, aboutProblem, aboutText } from '../data/about';

export interface Option {
  value: string;
  label: string;
  /** A program hidden from the website. */
  hidden?: boolean;
}

interface Base {
  key: string;
  label: string;
  help?: string;
  required?: boolean;
}

export type Field =
  | (Base & { type: 'text' | 'email' | 'tel' | 'url'; placeholder?: string; maxLength?: number })
  /** A branch's map: search Google Maps for its listing, or paste a link (components/MapPlace.tsx). */
  | (Base & { type: 'mapPlace' })
  /** `suggestMax`: a soft length guide; the form shows the count against it, and never stops a save. */
  | (Base & { type: 'textarea'; rows?: number; suggestMax?: number })
  | (Base & { type: 'number' })
  | (Base & { type: 'date' })
  /** A time of day, stored as "09:00". */
  | (Base & { type: 'time' })
  /** The blog post design picker (src/data/blogOptions.ts). */
  | (Base & { type: 'template' })
  /** A switch, saved as true or false. */
  | (Base & { type: 'boolean' })
  /**
   * `emptyLabel` names the empty choice (default "Choose…"); `optionsFrom: 'programs'` lists the programs,
   * and with `offeredOnly` just those the branch being edited offers (its `programs`) and the website shows.
   */
  | (Base & { type: 'select'; options?: Option[]; optionsFrom?: 'programs'; offeredOnly?: boolean; emptyLabel?: string })
  | (Base & { type: 'icon' })
  | (Base & { type: 'checkboxes'; options?: Option[]; optionsFrom?: 'programs' })
  | (Base & { type: 'list'; itemLabel: string; multiline?: boolean })
  | (Base & { type: 'image'; folder: string })
  | (Base & { type: 'images'; folder: string })
  | (Base & { type: 'group'; fields: Field[] })
  /**
   * `summary` is the field shown on each collapsed item, or a function of the item (`text(key)` gives a
   * field's value as shown); `check` returns what is wrong with an item, which stops it being saved;
   * `fromText` reads an item stored as text into its fields; with `toText`, the items are saved as text,
   * and without it, items read from text are saved as objects.
   */
  | (Base & {
      type: 'objects';
      itemLabel: string;
      fields: Field[];
      summary?: string | ((item: Record<string, unknown>, text: (key: string) => string) => string);
      check?: (item: Record<string, unknown>) => string | undefined;
      fromText?: (text: string) => Record<string, unknown>;
      toText?: (item: Record<string, unknown>) => string;
    })
  /** `previews`: website links to show under the heading, each in its light and dark version (`?mode=`) unless `bothModes` is false. */
  | { type: 'heading'; label: string; help?: string; previews?: { label: string; path: string; bothModes?: false }[]; key?: undefined };

export const iconOptions: Option[] = iconChoices.map((name) => ({ value: name, label: name }));
const colorOptions: Option[] = [
  { value: 'navy', label: 'Navy' },
  { value: 'sun', label: 'Yellow' },
  { value: 'coral', label: 'Red' },
  { value: 'green', label: 'Green' },
  { value: 'sky', label: 'Blue' },
];
const amenityOptions: Option[] = Object.entries(amenityList).map(([value, a]) => ({ value, label: a.label }));
const themeOptions: Option[] = themes.map((t) => ({ value: t.id, label: t.label }));

/** `help`: what kind of photo works best there. */
const photoFields = (folder: string, help?: string): Field[] => [
  { key: 'image', label: 'Photo', type: 'image', folder, required: true, help },
  { key: 'alt', label: 'Description', type: 'text', help: 'Describes the photo for screen readers and Google.' },
];

export type ObjectsField = Extract<Field, { type: 'objects' }>;

const iconItem = (itemLabel: string): ObjectsField => ({
  key: '',
  label: '',
  type: 'objects',
  itemLabel,
  summary: 'title',
  fields: [
    { key: 'icon', label: 'Icon', type: 'icon' },
    { key: 'title', label: 'Title', type: 'text', required: true },
    { key: 'text', label: 'Text', type: 'textarea', rows: 2 },
  ],
});

// ------------------------------------------------------------------- site settings

export const siteSchema: Field[] = [
  { type: 'heading', label: 'School' },
  { key: 'name', label: 'Short name', type: 'text', required: true },
  { key: 'fullName', label: 'Full name', type: 'text', required: true },
  { key: 'legalName', label: 'Company name', type: 'text', help: 'Shown in the footer copyright.' },
  { key: 'tagline', label: 'Tagline', type: 'text' },
  { key: 'description', label: 'Description for Google', type: 'textarea', rows: 3, help: 'About 150 characters. Shown in search results.' },
  { key: 'logo', label: 'Logo', type: 'image', folder: 'brand', required: true, help: 'A wide PNG with a transparent background works best.' },

  { type: 'heading', label: 'Contact details' },
  { key: 'phone', label: 'Phone number', type: 'tel', required: true },
  { key: 'admissionsEmail', label: 'Admissions email', type: 'email' },
  { key: 'careEmail', label: 'Parent support email', type: 'email' },
  { key: 'careersEmail', label: 'Careers email', type: 'email' },
  { key: 'address', label: 'Main address', type: 'list', itemLabel: 'Line' },
  { key: 'addressPincode', label: 'Main address PIN code', type: 'text' },
  {
    key: 'social',
    label: 'Social media links',
    type: 'objects',
    itemLabel: 'Link',
    summary: 'label',
    fields: [
      { key: 'label', label: 'Name', type: 'text', required: true },
      { key: 'href', label: 'Link', type: 'url', required: true },
    ],
  },
  {
    key: 'parents',
    label: 'For parents at Crossmaze',
    type: 'group',
    help: 'A “Parent login” button at the bottom of every page, for families already at Crossmaze, with the app’s links beside it. Leave an app link empty to leave that app out. Changes show after you publish.',
    fields: [
      { key: 'portal', label: 'Parents’ page in LITMUS', type: 'url', placeholder: 'https://parent.crossmaze.in/' },
      { key: 'appAndroid', label: 'Crossmaze Care app on Google Play', type: 'url', placeholder: 'https://play.google.com/store/apps/details?id=…' },
      { key: 'appIos', label: 'Crossmaze Care app on the App Store', type: 'url', placeholder: 'https://apps.apple.com/in/app/…' },
    ],
  },

  { type: 'heading', label: 'Event banner' },
  {
    key: 'events',
    label: 'Events and announcements',
    type: 'objects',
    itemLabel: 'Event',
    summary: (item, text) => [text('title'), item.from && item.to ? `${text('from')} – ${text('to')}` : ''].filter(Boolean).join(' · '),
    help: 'An open house, an admission drive or a holiday notice: a slim bar under the menu on every page, from the first day to the last (both included, India time). One shows at a time, the first in this list whose dates include today; visitors can close it. Add it a few days ahead and publish: it appears and goes by itself on its dates.',
    check: (item) => {
      const from = String(item.from ?? '');
      const to = String(item.to ?? '');
      if (from && to && to < from) return 'The last day is before the first day.';
      const link = String(item.link ?? '').trim();
      if (link && !/^\/(?!\/)/.test(link) && !/^https:\/\/\S+$/.test(link)) return 'The link must be a page of the website (starting with /) or a web address starting with https://.';
      return undefined;
    },
    fields: [
      { key: 'title', label: 'What', type: 'text', required: true, placeholder: 'Open house at Neotown', help: 'A few words, in bold. Keep it short.' },
      { key: 'text', label: 'More', type: 'text', placeholder: 'Saturday 10 January, 10 am to 1 pm', help: 'Optional: when and where, shown after it.' },
      { key: 'from', label: 'First day', type: 'date', required: true },
      { key: 'to', label: 'Last day', type: 'date', required: true },
      { key: 'link', label: 'Button link', type: 'text', placeholder: '/branch/crossmaze-neotown#enquire', help: 'Optional: a page of the website (like /contact#enquire) or a web address.' },
      { key: 'linkLabel', label: 'Button text', type: 'text', placeholder: 'Book a visit', help: 'Shown when there is a link; “Find out more” if empty.' },
    ],
  },

  { type: 'heading', label: 'Look and feel' },
  {
    key: 'theme',
    label: 'Colour theme',
    type: 'group',
    help: `Preview any theme on the website by adding ?theme=${themes[0].id} (or ${themes.slice(1).map((t) => t.id).join(', ')}) to the address; ?theme=auto goes back to this setting. Changes show after you publish.`,
    fields: [
      {
        type: 'heading',
        label: 'Preview each theme',
        help: 'Opens the website in that theme, for this visit only (other visitors still see the setting below). The last link goes back to the setting.',
        previews: [
          ...themes.map((t) => ({ label: t.label, path: `/?theme=${t.id}` })),
          { label: 'Back to the live setting', path: '/?theme=auto&mode=auto', bothModes: false },
        ],
      },
      { key: 'mode', label: 'Which theme visitors see', type: 'select', options: themeModes.map((m) => ({ value: m.value, label: m.label })) },
      { key: 'fixed', label: 'Theme', type: 'select', options: themeOptions, help: 'For “The same theme every day”, and the fallback for the other choices.' },
      {
        key: 'rotation',
        label: 'Themes to rotate',
        type: 'checkboxes',
        options: themeOptions,
        help: 'For “A different theme each day” and the random choices. A visit keeps one theme from page to page.',
      },
      {
        key: 'weekdays',
        label: 'Theme for each day of the week',
        type: 'group',
        help: 'For “A set theme for each day of the week”.',
        fields: weekdays.map(([key, label]) => ({ key, label, type: 'select', options: themeOptions }) as Field),
      },
      {
        key: 'dark',
        label: 'Dark mode',
        type: 'select',
        options: darkModes.map((m) => ({ value: m.value, label: m.label })),
        help: 'Every theme has a dark version. With the first three choices a sun/moon button in the menu bar lets visitors switch, and the site remembers their choice. Preview it with ?mode=dark (or ?mode=light; ?mode=auto goes back to this setting).',
      },
      {
        key: 'daylight',
        label: 'Light that follows the time of day',
        type: 'boolean',
        help: 'A soft, fresh light in the morning, a warm golden glow in the afternoon and a rosy one at dusk, by each visitor’s clock. The colours of the theme stay the same. Preview with ?daypart=morning, afternoon or evening.',
      },
      {
        key: 'seasons',
        label: 'Festive touches in festival seasons',
        type: 'boolean',
        help: 'A string of lights or marigolds under the menu bar and warmer colours for a few days around Diwali, Holi, Christmas and New Year, Independence Day and Republic Day; the dates come from the same calendar as the festival greetings. Preview with ?season=diwali, holi, winter or tricolour.',
      },
    ],
  },
  {
    key: 'greetings',
    label: 'Festival greetings',
    type: 'group',
    help: 'On 31 festivals and special days (Diwali, Children’s Day, Independence Day…) the website shows a greeting bar with a card to share, a few words about the day and an activity to try at home. Everything is automatic: the dates of festivals that move each year come from Google’s calendar of Indian holidays, and each year gets a new card. Changes show after you publish.',
    fields: [
      {
        type: 'heading',
        label: 'See every greeting',
        help: 'Each year’s cards and words, in the website’s colour themes, on the Festival greetings page of this admin panel. Untick a day there to skip it.',
        previews: [{ label: 'Every greeting, by year', path: '#/greetings', bothModes: false }],
      },
      { key: 'enabled', label: 'Show greetings on the website', type: 'boolean' },
      {
        key: 'admissions',
        label: 'Show “Admissions are open” in the greeting',
        type: 'boolean',
        help: 'With a “Book a school visit” button. The academic year is worked out by itself (from November it is the next one). Never shown on Good Friday.',
      },
      {
        key: 'popup',
        label: 'Open the card by itself on the home page',
        type: 'boolean',
        help: 'Once a day for each visitor, a few seconds after the home page opens (not while they are typing in a form, or if they closed the greeting bar). On other pages the card opens from the bar’s “See our card”.',
      },
      { key: 'popupDelay', label: 'Seconds before it opens', type: 'number', help: '5 is a good wait: long enough to see the page first.' },
    ],
  },

  { type: 'heading', label: 'Home page' },
  {
    key: 'hero',
    label: 'Top banner',
    type: 'group',
    fields: [
      { key: 'titleStart', label: 'Heading', type: 'text' },
      { key: 'titleHighlight', label: 'Underlined part of the heading', type: 'text' },
      { key: 'lead', label: 'Introduction', type: 'textarea', rows: 3, suggestMax: 300 },
      { key: 'badgeValue', label: 'Badge number', type: 'text', help: 'E.g. 1000+. Leave empty to hide the badge.' },
      { key: 'badgeLabel', label: 'Badge text', type: 'text' },
      { key: 'photos', label: 'Photos', type: 'objects', itemLabel: 'Photo', summary: 'alt', fields: photoFields('home', 'A landscape photo at least 1280 pixels wide looks sharp.'), help: 'The first is the large photo; the next two appear beside or below it.' },
    ],
  },
  {
    key: 'stats',
    label: 'Numbers strip',
    type: 'objects',
    itemLabel: 'Number',
    summary: 'value',
    fields: [
      { key: 'value', label: 'Number', type: 'text', required: true },
      { key: 'label', label: 'Label', type: 'text', required: true },
    ],
  },
  { key: 'promise', label: 'Our promise', type: 'textarea', rows: 4, suggestMax: 550, help: 'Also used as the About page introduction.' },
  {
    key: 'about',
    label: 'About us paragraphs',
    type: 'objects',
    itemLabel: 'Paragraph',
    summary: (_, text) => text('heading') || text('text'),
    // Stored as text ("Subheading:", a blank line, the paragraph) so every version of the site reads it.
    fromText: (text) => ({ ...aboutParagraph(text) }),
    toText: (item) => aboutText(aboutParagraph(item)),
    check: (item) => aboutProblem(aboutParagraph(item)),
    help: 'Home and About pages.',
    fields: [
      { key: 'heading', label: 'Subheading', type: 'text', maxLength: aboutHeadingMax, help: 'Shown above the paragraph. Leave empty for none.' },
      { key: 'text', label: 'Paragraph', type: 'textarea', rows: 6, required: true, suggestMax: 700, help: 'Leave a blank line to start a new paragraph.' },
    ],
  },
  { key: 'aboutPhoto', label: 'About us photo', type: 'group', fields: photoFields('home', 'A landscape photo at least 1200 pixels wide looks sharp.') },
  {
    key: 'quote',
    label: 'Quote',
    type: 'group',
    fields: [
      { key: 'text', label: 'Quote', type: 'textarea', rows: 2 },
      { key: 'author', label: 'Author', type: 'text' },
    ],
  },
  { key: 'daycarePhoto', label: 'Day care photo', type: 'group', fields: photoFields('home', 'A landscape photo at least 1200 pixels wide looks sharp.') },

  { type: 'heading', label: 'About page' },
  { key: 'moments', label: '“Life at Crossmaze” photos', type: 'objects', itemLabel: 'Photo', summary: 'alt', fields: photoFields('about', 'Landscape photos (3:2 or 4:3) at least 1000 pixels wide look sharp. A portrait photo is cropped to the same shape, near its top.') },
  {
    key: 'showFounders',
    label: 'Show the founders on the About page',
    type: 'boolean',
    help: 'While this is off, the founders are left out of the website entirely, including what search engines read. Fill them in below, then switch this on and publish.',
  },
  {
    key: 'founders',
    label: 'Founders',
    type: 'objects',
    itemLabel: 'Founder',
    summary: 'name',
    // Founders used to be stored as just a name: they open with that name, and are saved with their details.
    fromText: (name) => ({ name: name.trim() }),
    help: 'In the order the About page shows them.',
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'role', label: 'Role', type: 'text', placeholder: 'Co-founder', help: 'Shown under the name. Leave empty for none.' },
      { key: 'photo', label: 'Photo', type: 'image', folder: 'about', help: 'A square portrait at least 300 pixels wide looks sharp. Without a photo, their initials are shown.' },
      { key: 'photoAlt', label: 'Photo description', type: 'text', help: 'Describes the photo for screen readers and Google. Leave empty to use their name.' },
      { key: 'about', label: 'About', type: 'textarea', rows: 5, suggestMax: 400, help: 'A few lines about them. Leave a blank line to start a new paragraph.' },
    ],
  },
  { key: 'foundedYear', label: 'Year founded', type: 'number' },
];

// ------------------------------------------------------------------- shared page sections

export const sectionsSchema: Field[] = [
  { ...iconItem('Value'), key: 'coreValues', label: 'Core values', help: 'Home and About pages.' },
  { ...iconItem('Point'), key: 'approach', label: 'How we teach', help: 'Programs and About pages.' },
  { key: 'daycareHighlights', label: 'Day care highlights', type: 'list', itemLabel: 'Highlight' },
  {
    key: 'extracurricular',
    label: 'Extra-curricular activities',
    type: 'objects',
    itemLabel: 'Activity',
    summary: 'label',
    fields: [
      { key: 'icon', label: 'Icon', type: 'icon' },
      { key: 'label', label: 'Activity', type: 'text', required: true },
    ],
  },
  {
    ...iconItem('Facility'),
    key: 'facilities',
    label: 'Facilities',
    help: 'Home and Branches pages. The photos fill the scrolling strip on the home page; a facility without one shows its icon.',
    fields: [...iconItem('Facility').fields, { key: 'image', label: 'Photo', type: 'image', folder: 'facilities', help: 'A landscape photo works best.' }],
  },
  { ...iconItem('Perk'), key: 'perks', label: 'Why work with us', help: 'Careers page.' },
  {
    ...iconItem('Part of the day'),
    key: 'dayRoutine',
    label: 'A day at Crossmaze',
    help: 'Home and Programs pages, in order. Remove every entry to hide the section.',
  },
  {
    ...iconItem('Step'),
    key: 'admissionSteps',
    label: 'How admission works',
    help: 'Contact page, and numbered beside the enquiry form on the Home page, in order. Remove every entry to hide them.',
  },
  {
    key: 'faqs',
    label: 'Frequently asked questions',
    type: 'objects',
    itemLabel: 'Question',
    summary: 'q',
    help: 'Programs page.',
    fields: [
      { key: 'q', label: 'Question', type: 'text', required: true },
      { key: 'a', label: 'Answer', type: 'textarea', rows: 3, required: true },
    ],
  },
];

// ------------------------------------------------------------------- collections

/** Monday to Sunday, for the days a batch runs. */
const dayOptions: Option[] = weekdays.map(([value, label]) => ({ value, label: label.slice(0, 3) }));

/** One batch of a program at a branch (src/data/batches.ts), for the branch page's "Programs and timings". */
export const batchesField: Field = {
  key: 'batches',
  label: 'Batches',
  type: 'objects',
  itemLabel: 'Batch',
  help: 'One entry per batch of each program this branch offers. They are shown on the branch page only, earliest first, and parents can pick a batch when they enquire there.',
  summary: (item, text) =>
    [
      text('program') || 'Choose a program',
      item.from && item.to ? `${formatTime(String(item.from))} – ${formatTime(String(item.to))}` : '',
      text('name'),
      text('seats'),
    ]
      .filter(Boolean)
      .join(' · '),
  check: (item) =>
    item.from && item.to && !endsAfterStart(item.from, item.to)
      ? 'Ends at must be after Starts at'
      : String(item.name ?? '').trim().length > 40
        ? 'Batch name must be 40 characters or fewer'
        : undefined,
  fields: [
    { key: 'program', label: 'Program', type: 'select', optionsFrom: 'programs', offeredOnly: true, required: true },
    { key: 'name', label: 'Batch name', type: 'text', placeholder: 'Morning', maxLength: 40, help: 'A short name. Leave it empty when the program has just one batch here.' },
    { key: 'from', label: 'Starts at', type: 'time', required: true },
    { key: 'to', label: 'Ends at', type: 'time', required: true },
    {
      key: 'days',
      label: 'Days',
      type: 'checkboxes',
      options: dayOptions,
      help: 'Tick the days for every batch here: once they all have days, the branch page shows the opening days, and Google gets the opening hours too.',
    },
    {
      key: 'seats',
      label: 'Seats',
      type: 'select',
      emptyLabel: 'Don’t show',
      options: Object.entries(seatLabels).map(([value, label]) => ({ value, label })),
      help: 'An optional label on the branch page. Keep it up to date, or leave it off.',
    },
  ],
};

/** The centre head's profile on a branch page (branch admins edit it, and the batches, on "Your branch"). */
export const centerHeadFields: Field[] = [
  { key: 'name', label: 'Name', type: 'text' },
  { key: 'photo', label: 'Photo', type: 'image', folder: 'heads', help: 'A square portrait works best.' },
  { key: 'bio', label: 'Biography', type: 'list', itemLabel: 'Paragraph', multiline: true },
];

export const branchSchema: Field[] = [
  { type: 'heading', label: 'Branch' },
  { key: 'name', label: 'Branch name', type: 'text', required: true, placeholder: 'Crossmaze – Neotown' },
  { key: 'area', label: 'Area', type: 'text', placeholder: 'Neotown, Thirupalya' },
  { key: 'intro', label: 'Short introduction', type: 'textarea', rows: 2, help: 'Shown at the top of the branch page and on the Branches page.' },
  {
    key: 'seoTitle',
    label: 'Title in Google',
    type: 'text',
    help: 'The page’s title in Google results and on browser tabs, about 60 characters. Leave it empty for “Preschool & Day Care in <area> | Crossmaze”, made from the Area and the address.',
  },
  { key: 'description', label: 'About this centre', type: 'list', itemLabel: 'Paragraph', multiline: true },
  { key: 'photos', label: 'Photos', type: 'images', folder: 'branches', help: 'The first photo is the cover; up to nine more fill the gallery, and every photo opens in the album. Use the arrows to reorder.' },

  { type: 'heading', label: 'Contact and location' },
  { key: 'address', label: 'Address', type: 'list', itemLabel: 'Line' },
  { key: 'pincode', label: 'PIN code', type: 'text' },
  {
    key: 'mapQuery',
    label: 'Google Maps location',
    type: 'mapPlace',
    help: 'Search for the centre and pick its Google listing: the map on its page shows the listing’s name card, and “Directions” opens it. You can also paste a link from Google Maps (Share → Copy link) or coordinates (12.8187,77.6641). Without the exact spot, the “Ask us” chat names this centre only for its own area, not for those around it.',
  },
  { key: 'phone', label: 'Phone', type: 'tel' },
  {
    key: 'whatsapp',
    label: 'WhatsApp number',
    type: 'tel',
    help: 'With the country code, e.g. +91 73380 45201. The website’s WhatsApp buttons open a chat with this number. Leave it empty to use the phone number above.',
  },
  { key: 'email', label: 'Email', type: 'email' },

  { type: 'heading', label: 'Facts and facilities' },
  { key: 'carpetArea', label: 'Carpet area', type: 'text', placeholder: '4,200 sq ft' },
  {
    key: 'daycareRatio',
    label: 'Day care ratio',
    type: 'text',
    placeholder: '1:6',
    maxLength: 6,
    help: 'Adults to children: 1:6 is one adult for every six children. Shown on this centre’s page and card, and in the prospectus. Leave it empty to show nothing.',
  },
  { key: 'amenities', label: 'Amenities', type: 'checkboxes', options: amenityOptions },
  { key: 'programs', label: 'Programs offered', type: 'checkboxes', optionsFrom: 'programs' },

  { type: 'heading', label: 'Timings and batches' },
  batchesField,

  { type: 'heading', label: 'Centre head' },
  { key: 'centerHead', label: '', type: 'group', fields: centerHeadFields },
];

export const programSchema: Field[] = [
  { key: 'name', label: 'Program name', type: 'text', required: true },
  {
    key: 'alsoCalled',
    label: 'Also called',
    type: 'text',
    placeholder: 'LKG',
    maxLength: 30,
    help: 'Another name parents know it by, shown in brackets after the name on Our Programs and the program cards. It also takes the name’s place in the Our Programs title in Google (Junior KG is “LKG” there), so use one parents search for. Leave it empty for none.',
  },
  {
    key: 'ages',
    label: 'Age group',
    type: 'text',
    required: true,
    placeholder: '2 – 3 years',
    help: 'Two whole numbers of years: the class finder and the “Ask us” chat work out a child’s class from them.',
  },
  { key: 'joining', label: 'Who can join', type: 'text', placeholder: '2 years or older on 1 June', help: 'Shown on Our Programs, next to the timings at each centre.' },
  { key: 'icon', label: 'Icon', type: 'icon' },
  { key: 'color', label: 'Colour', type: 'select', options: colorOptions },
  { key: 'photo', label: 'Photo', type: 'image', folder: 'programs', required: true },
  { key: 'photoAlt', label: 'Photo description', type: 'text' },
  { key: 'headline', label: 'Headline', type: 'text' },
  { key: 'summary', label: 'Summary', type: 'textarea', rows: 2, help: 'Shown on the program cards.' },
  { key: 'paragraphs', label: 'Description', type: 'list', itemLabel: 'Paragraph', multiline: true },
  { key: 'focusTitle', label: 'List title', type: 'text', placeholder: 'Focus areas' },
  { key: 'focus', label: 'List items', type: 'list', itemLabel: 'Item' },
];

export const jobSchema: Field[] = [
  { key: 'title', label: 'Job title', type: 'text', required: true },
  { key: 'overview', label: 'Overview', type: 'textarea', rows: 3 },
  { key: 'qualification', label: 'Qualification', type: 'textarea', rows: 3 },
  { key: 'experience', label: 'Experience', type: 'text' },
  { key: 'timings', label: 'Work timings', type: 'list', itemLabel: 'Timing' },
  { key: 'ageLimit', label: 'Age limit', type: 'text', help: 'Optional.' },
  {
    key: 'shortQualification',
    label: 'Qualification in a few words',
    type: 'text',
    maxLength: 60,
    placeholder: 'Graduate with NTT, Montessori, ECE or CIDTT',
    help: 'For the picture the job is shared with (Careers → Share this job), where the full qualification is too long. Empty: a qualification of up to 60 characters is used as it is, a longer one is left off the picture.',
  },
  {
    key: 'location',
    label: 'Where',
    type: 'text',
    maxLength: 50,
    placeholder: 'Electronic City & Begur, Bengaluru',
    help: 'The centre or area the job is at, on the share picture and the job’s own page. Empty: Electronic City & Begur, Bengaluru.',
  },
  {
    key: 'responsibilities',
    label: 'Responsibilities',
    type: 'objects',
    itemLabel: 'Responsibility',
    summary: 'text',
    fields: [
      { key: 'title', label: 'Heading (optional)', type: 'text' },
      { key: 'text', label: 'Responsibility', type: 'textarea', rows: 2, required: true },
    ],
  },
  {
    key: 'extra',
    label: 'Extra note',
    type: 'group',
    fields: [
      { key: 'title', label: 'Heading', type: 'text' },
      { key: 'text', label: 'Text', type: 'textarea', rows: 2 },
    ],
  },
];

export const testimonialSchema: Field[] = [
  { key: 'quote', label: 'Quote', type: 'textarea', rows: 5, required: true, suggestMax: 400 },
  { key: 'name', label: 'Parent names', type: 'text', required: true },
  { key: 'detail', label: 'Detail', type: 'text', placeholder: 'Parents of …' },
];

// ------------------------------------------------------------------- blog

const TEXT_HELP =
  'Leave a blank line between paragraphs. Start a line with “- ” for a bullet point or “1. ” for a numbered list. ' +
  'Use **double stars** for bold, _underscores_ for italic and [link text](https://… or /page) for a link.';

export const categoryOptions: Option[] = Object.entries(categories).map(([value, label]) => ({ value, label }));

export const postSchema: Field[] = [
  { key: 'title', label: 'Title', type: 'text', required: true },
  { key: 'date', label: 'Date', type: 'date', required: true, help: 'The blog lists posts newest first.' },
  { key: 'category', label: 'Category', type: 'select', options: categoryOptions, required: true },
  { key: 'summary', label: 'Summary', type: 'textarea', rows: 2, required: true, help: 'One or two sentences, shown on the blog page and in Google.' },
  { key: 'template', label: 'Design', type: 'template', required: true, help: 'Every design uses the same text and photos, so you can switch at any time.' },

  { type: 'heading', label: 'Cover photo' },
  { key: 'cover', label: 'Cover photo', type: 'image', folder: 'blog', help: 'Shown at the top of the post, on the blog page and when the post is shared. Landscape photos work best.' },
  { key: 'coverAlt', label: 'Photo description', type: 'text', help: 'Describes the photo for screen readers and Google.' },

  { type: 'heading', label: 'Text', help: TEXT_HELP },
  { key: 'intro', label: 'Opening paragraph', type: 'textarea', rows: 4 },
  {
    key: 'sections',
    label: 'Sections',
    type: 'objects',
    itemLabel: 'Section',
    summary: 'heading',
    help: 'Each section has a heading, text and an optional photo. In Tips each section becomes a numbered card; in a Photo story each sits beside its photo.',
    fields: [
      { key: 'heading', label: 'Heading', type: 'text' },
      { key: 'text', label: 'Text', type: 'textarea', rows: 6 },
      { key: 'photo', label: 'Photo', type: 'image', folder: 'blog' },
      { key: 'caption', label: 'Photo caption', type: 'text' },
    ],
  },
  {
    key: 'quote',
    label: 'Highlighted quote',
    type: 'group',
    help: 'Optional: a sentence to make stand out. In Tips it becomes “Good to know”.',
    fields: [
      { key: 'text', label: 'Quote', type: 'textarea', rows: 2 },
      { key: 'by', label: 'Said by', type: 'text' },
    ],
  },
  { key: 'takeaways', label: 'Key points', type: 'list', itemLabel: 'Point', help: 'Optional: a short check list at the end.' },

  { type: 'heading', label: 'Author and button' },
  {
    key: 'author',
    label: 'Author',
    type: 'group',
    help: 'Optional. A Letter is signed with this name.',
    fields: [
      { key: 'name', label: 'Name', type: 'text' },
      { key: 'role', label: 'Role', type: 'text', placeholder: 'Centre head, Crossmaze Neotown' },
      { key: 'photo', label: 'Photo', type: 'image', folder: 'blog' },
    ],
  },
  {
    key: 'cta',
    label: 'Button',
    type: 'group',
    help: 'Used by the Notice design. Leave empty for “Book a school visit”.',
    fields: [
      { key: 'label', label: 'Button text', type: 'text', placeholder: 'Book a school visit' },
      { key: 'link', label: 'Link', type: 'text', placeholder: '/contact#enquire' },
    ],
  },
];

export const templateOptions = templates;

/** A random code for a draft's private preview address. */
function previewKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const postDate = (value: unknown) => {
  const d = typeof value === 'string' ? new Date(`${value}T00:00:00`) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'No date';
};

export interface CollectionConfig {
  name: 'branches' | 'programs' | 'jobs' | 'testimonials' | 'posts';
  title: string;
  singular: string;
  schema: Field[];
  titleField: string;
  subtitleField?: string;
  /** A line under each item's name in the list (instead of subtitleField). */
  subtitle?: (item: Record<string, unknown>) => string;
  /** Explains the list page. */
  listIntro?: string;
  /** "date": newest first, by the date field, instead of a hand-made order. */
  sort?: 'date';
  /** Collections whose items have a web address (slug) that becomes the document id. */
  slug?: { prefix: string; urlPrefix?: string };
  /** The private address where a hidden item can be checked (blog drafts). */
  previewPath?: (item: Record<string, unknown>) => string | undefined;
  /** Items record who created them (createdBy); branch admins see and edit only their own. */
  owned?: boolean;
  blank: () => Record<string, unknown>;
}

export const collections: Record<CollectionConfig['name'], CollectionConfig> = {
  branches: {
    name: 'branches',
    title: 'Branches',
    singular: 'branch',
    schema: branchSchema,
    titleField: 'name',
    subtitleField: 'area',
    slug: { prefix: 'crossmaze-', urlPrefix: '/branch/' },
    blank: () => ({
      name: '',
      area: '',
      intro: '',
      seoTitle: '',
      description: [],
      address: [],
      pincode: '',
      mapQuery: '',
      phone: '',
      whatsapp: '',
      email: '',
      amenities: Object.keys(amenityList).filter((k) => k !== 'outdoorPlay' && k !== 'transport'),
      programs: [],
      batches: [],
      photos: [],
      centerHead: { name: '', bio: [], photo: '' },
    }),
  },
  programs: {
    name: 'programs',
    title: 'Programs',
    singular: 'program',
    schema: programSchema,
    titleField: 'name',
    subtitleField: 'ages',
    slug: { prefix: '', urlPrefix: '/our-programs#' },
    blank: () => ({ name: '', alsoCalled: '', ages: '', joining: '', icon: defaultIcon, color: 'navy', photo: '', photoAlt: '', headline: '', summary: '', paragraphs: [], focusTitle: 'Focus areas', focus: [] }),
  },
  jobs: {
    name: 'jobs',
    title: 'Jobs',
    singular: 'job',
    schema: jobSchema,
    titleField: 'title',
    subtitleField: 'experience',
    slug: { prefix: '' },
    blank: () => ({ title: '', overview: '', qualification: '', experience: '', timings: [], responsibilities: [] }),
  },
  testimonials: {
    name: 'testimonials',
    title: 'Testimonials',
    singular: 'testimonial',
    schema: testimonialSchema,
    titleField: 'name',
    subtitleField: 'detail',
    blank: () => ({ quote: '', name: '', detail: '' }),
  },
  posts: {
    name: 'posts',
    title: 'Blog',
    singular: 'blog post',
    schema: postSchema,
    titleField: 'title',
    subtitle: (p) => `${postDate(p.date)} · ${categories[String(p.category)] ?? 'News'} · ${templates.find((t) => t.id === p.template)?.label ?? 'Classic'}`,
    listIntro:
      'Newest first. New posts stay hidden until you untick “Hide from website” and press Publish; until then each has a private preview link.',
    sort: 'date',
    slug: { prefix: '', urlPrefix: '/blog/' },
    previewPath: (p) => (typeof p.previewKey === 'string' && p.previewKey ? `/blog/preview/${p.previewKey}` : undefined),
    owned: true,
    blank: () => ({
      title: '',
      date: today(),
      category: 'news',
      template: 'classic',
      summary: '',
      cover: '',
      coverAlt: '',
      intro: '',
      sections: [],
      quote: { text: '', by: '' },
      takeaways: [],
      author: { name: '', role: '', photo: '' },
      cta: { label: '', link: '' },
      previewKey: previewKey(),
    }),
  },
};

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
