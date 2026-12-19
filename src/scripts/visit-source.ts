// Where the visitor came from, for the enquiry form (scripts/forms.ts sends it; functions/lib/visit.js checks
// and labels it, and LITMUS shows it on the enquiry). Kept in this browser for 90 days: the first page of the
// visit that brought them, the site they came from (its name only), the campaign tags on the link (utm_…) and
// which ad network's click id was on it (never the id). A later visit from a link, an ad or another site
// replaces it; coming back by typing the address or a bookmark doesn't. Nothing here says who the visitor is.
const KEY = 'cm-visit';
const DAYS = 90;
const UTM = ['source', 'medium', 'campaign', 'term', 'content'] as const;
const CLICK_IDS: Record<string, string> = { gclid: 'google', gbraid: 'google', wbraid: 'google', fbclid: 'facebook', msclkid: 'microsoft' };

export interface Visit {
  landing: string;
  referrer?: string;
  utm?: Partial<Record<(typeof UTM)[number], string>>;
  clickId?: string;
  firstSeenAt: string;
}

function note() {
  const params = new URLSearchParams(location.search);
  const utm: Visit['utm'] = {};
  for (const key of UTM) {
    const value = params.get(`utm_${key}`)?.trim();
    if (value) utm[key] = value.slice(0, 100);
  }
  const clickId = Object.keys(CLICK_IDS).find((key) => params.has(key));
  let referrer = '';
  try {
    const host = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : '';
    if (host && host !== location.hostname && !/(^|\.)crossmaze\.in$/.test(host)) referrer = host;
  } catch {
    // An unreadable referrer is no referrer.
  }
  if (!Object.keys(utm).length && !clickId && !referrer) return;
  // The page without the click ids' values.
  for (const key of Object.keys(CLICK_IDS)) params.delete(key);
  const query = params.toString();
  const visit: Visit = {
    landing: `${location.pathname}${query ? `?${query}` : ''}`.slice(0, 500),
    ...(referrer && { referrer }),
    ...(Object.keys(utm).length && { utm }),
    ...(clickId && { clickId: CLICK_IDS[clickId] }),
    firstSeenAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(visit));
  } catch {
    // Storage blocked (private mode): the enquiry just goes without it.
  }
}

/** The visit that brought this visitor, if it is known and recent. */
export function visitSource(): Visit | undefined {
  try {
    const visit = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Visit | null;
    if (visit && Date.now() - Date.parse(visit.firstSeenAt) < DAYS * 24 * 3600e3) return visit;
  } catch {
    // Nothing usable.
  }
  return undefined;
}

note();
