// The areas the “Ask us” chat can name a nearest centre for. areas.json only says where each area is; which centre is
// near is worked out here with every publish from the centres' own map positions (admin panel → Branches → Google Maps
// location), so a new or moved centre needs nothing but its exact pin there. To add an area: its name, other names
// (`also`; spaces, dots and capitals make no other name) and the position of its middle on OpenStreetMap; a long road
// goes without one, and the chat asks which part. Leave out a name that another part of Bengaluru has too, unless that
// one is far from every centre.
// Positions © OpenStreetMap contributors, ODbL (README, Credits).
import { kmBetween } from '../scripts/distance';
import list from './areas.json';
import { branches, branchPlace, shortName } from './branches';
import { mapLocation } from './maps';

export interface Area {
  name: string;
  also: string[];
  /** The centres (slugs) that may be called near, the nearest first. */
  centres: string[];
  /** The same in words. */
  says: string;
}

const letters = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const and = (names: string[]) => [names.slice(0, -1).join(', '), names.at(-1)].filter(Boolean).join(' and ');

/**
 * The nearest centre to each area, with a second one when it is about as near. Distances are in a straight line, as in
 * NearestCentre.astro; in January 2027 the nearest by road was one of those named for all but two of the 172 areas. An
 * area that a centre has in its own address gets that centre first; when several centres do (Electronic City), all of them.
 */
export const areas: Area[] = (list as { name: string; also?: string[]; lat?: number; lng?: number }[]).flatMap(({ name, also = [], lat, lng }) => {
  if (lat === undefined || lng === undefined) return { name, also, centres: [], says: 'a long road, ask which part' };
  const near = branches
    .map((b) => {
      const at = mapLocation(b.mapQuery).coords;
      const km = at && kmBetween({ lat, lng }, at);
      // "Hosur Road" and "Anekal Taluk" in an address don't put a centre in the towns of Hosur and Anekal.
      const here = (km ?? 0) < 5 && [branchPlace(b), ...b.address].some((part) => letters(part).includes(letters(name)));
      return { slug: b.slug, name: shortName(b), here, km: km ?? (here ? 0 : Infinity) };
    })
    .filter((c) => c.km < Infinity)
    .sort((a, b) => Number(b.here) - Number(a.here) || a.km - b.km);
  const here = near.filter((c) => c.here);
  const [first, second] = near;
  if (!first) return [];
  if (here.length > 1) return { name, also, centres: here.map((c) => c.slug), says: `${and(here.map((c) => c.name))} are all in it, ask which part` };
  const tie = second && second.km <= first.km * 1.2 + 0.5 ? second : undefined;
  const far = first.km > 10 ? ' (more than 10 km away)' : first.km > 5 ? ' (more than 5 km away)' : '';
  return { name, also, centres: tie ? [first.slug, tie.slug] : [first.slug], says: `${tie ? `${first.name} or ${tie.name}` : first.name}${far}` };
});
