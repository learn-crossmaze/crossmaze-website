// Where an enquiry came from: the visit that brought the visitor to the website (src/scripts/visit-source.ts
// keeps it in their browser: the first page, the site they came from, the campaign tags on the link and which
// ad network's click id was on it, never the id itself). It is checked here, given a plain label (`channel`),
// stored with the submission (`visit`), shown in the admin panel and sent to LITMUS with the enquiry
// (lib/litmus.js, `source`). Nothing in it says who the visitor is.

const CLICK_IDS = new Set(['google', 'facebook', 'microsoft']);
const UTM_KEYS = ['source', 'medium', 'campaign', 'term', 'content'];
const HOST = /^(?=.{1,200}$)[a-z0-9-]+(\.[a-z0-9-]+)+$/;
// Control characters and characters that don't show.
// eslint-disable-next-line no-control-regex
const HIDDEN = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;

const text = (value, max) => (typeof value === 'string' ? value.replace(HIDDEN, '').trim().slice(0, max) : '');

const PAID = /^(cpc|ppc|paid|paid[-_ ]?(search|social|ads?)|ads?|display|cpm|sponsored)$/;
const META = /^(facebook|fb|instagram|ig|meta|messenger)$|facebook|instagram/;
const SOCIAL_SOURCE = /^(facebook|fb|instagram|ig|meta|messenger|whatsapp|wa|linkedin|youtube|yt|twitter|x|threads|pinterest)$/;
const SOCIAL_HOST = /(^|\.)(facebook\.com|fb\.com|fb\.me|instagram\.com|messenger\.com|whatsapp\.com|wa\.me|linkedin\.com|lnkd\.in|youtube\.com|youtu\.be|t\.co|x\.com|twitter\.com|threads\.net|pinterest\.[a-z.]+)$/;
const GOOGLE_HOST = /(^|\.)google\.[a-z.]+$|^(www\.)?googleadservices\.com$/;
const SEARCH_HOST = /(^|\.)(bing\.com|duckduckgo\.com|yahoo\.com|ecosia\.org|yandex\.[a-z.]+)$/;

/**
 * The plain label staff see ("Google ads", "Google search", "Facebook or Instagram ads", "Social media",
 * "Poster (QR code)", "Online ads", "A link the school shared", "Another search engine", "Another website",
 * "Direct or unknown"). LITMUS fills in "How did you hear about us?" from the first four.
 * @param {{ referrer?: string, utm?: Record<string, string>, clickId?: string }} visit
 */
export function channelOf(visit) {
  const source = (visit.utm?.source ?? '').toLowerCase();
  const medium = (visit.utm?.medium ?? '').toLowerCase();
  const host = visit.referrer ?? '';
  const paid = PAID.test(medium);
  if (visit.clickId === 'google' || (paid && /google|adwords/.test(source))) return 'Google ads';
  if ((paid && META.test(source)) || (visit.clickId === 'facebook' && paid)) return 'Facebook or Instagram ads';
  if (medium === 'qr' || source === 'poster' || source === 'qr') return 'Poster (QR code)';
  if (paid || visit.clickId === 'microsoft') return 'Online ads';
  if (source === 'google') return 'Google search';
  if (SOCIAL_SOURCE.test(source) || (!source && (visit.clickId === 'facebook' || SOCIAL_HOST.test(host)))) return 'Social media';
  if (source) return 'A link the school shared';
  if (GOOGLE_HOST.test(host)) return 'Google search';
  if (SEARCH_HOST.test(host)) return 'Another search engine';
  if (host) return 'Another website';
  return 'Direct or unknown';
}

/**
 * The visit as the website sent it, checked and cut to size, with its label; undefined when there is nothing
 * usable. Anything wrong in it is dropped, never a reason to refuse the enquiry.
 * @param {unknown} raw
 * @param {number} [now]
 */
export function cleanVisit(raw, now = Date.now()) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const input = /** @type {Record<string, unknown>} */ (raw);
  /** @type {{ landing?: string, referrer?: string, utm?: Record<string, string>, clickId?: string, firstSeenAt?: string, channel?: string }} */
  const visit = {};
  const landing = text(input.landing, 500);
  if (landing.startsWith('/') && !landing.startsWith('//')) visit.landing = landing;
  const referrer = text(input.referrer, 200).toLowerCase();
  if (HOST.test(referrer)) visit.referrer = referrer;
  if (input.utm && typeof input.utm === 'object' && !Array.isArray(input.utm)) {
    /** @type {Record<string, string>} */
    const utm = {};
    for (const key of UTM_KEYS) {
      const value = text(/** @type {Record<string, unknown>} */ (input.utm)[key], 100);
      if (value) utm[key] = value;
    }
    if (Object.keys(utm).length) visit.utm = utm;
  }
  if (typeof input.clickId === 'string' && CLICK_IDS.has(input.clickId)) visit.clickId = input.clickId;
  const seen = typeof input.firstSeenAt === 'string' ? Date.parse(input.firstSeenAt) : NaN;
  // Within the last 90 days (as the browser keeps it), allowing for a clock a little ahead.
  if (Number.isFinite(seen) && seen <= now + 24 * 3600e3 && seen >= now - 91 * 24 * 3600e3) visit.firstSeenAt = new Date(seen).toISOString();
  if (!visit.landing && !visit.referrer && !visit.utm && !visit.clickId) return undefined;
  visit.channel = channelOf(visit);
  return visit;
}

/** One line for people: "Google ads (campaign: admissions-2027; first page: /branch/neotown)". */
export function visitText(visit) {
  if (!visit?.channel) return '';
  const extra = [
    visit.utm?.campaign ? `campaign: ${visit.utm.campaign}` : '',
    visit.referrer && !/search|Google/.test(visit.channel) ? `from ${visit.referrer}` : '',
    visit.landing ? `first page: ${visit.landing}` : '',
  ].filter(Boolean);
  return extra.length ? `${visit.channel} (${extra.join('; ')})` : visit.channel;
}
