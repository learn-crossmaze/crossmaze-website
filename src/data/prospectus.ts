// The school's prospectus, made from the website's own content at each publish (scripts/prospectus.mjs).
import fs from 'node:fs';
import path from 'node:path';

export interface ProspectusPage {
  name: string;
  /** Everything the page says, for screen readers. */
  text: string;
  /** Where it can be tapped: address (or "#p16" for a page), label, then left, top, width and height in %. */
  links: [string, string, number, number, number, number][];
}

const file = path.join(process.cwd(), 'prospectus', 'out', 'live.json');
/** None when the website is built without it (on a developer's computer, say). */
export const prospectus: { version: string; pages: ProspectusPage[] } | undefined = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : undefined;
export const PROSPECTUS_URL = '/prospectus';
