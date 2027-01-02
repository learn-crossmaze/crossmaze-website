// "Which class is right for my child?" (Our Programs, ClassFinder.astro) and the date-of-birth helper on the
// enquiry form (EnquiryForm.astro): the class for the school year admissions are open for, from the child's
// date of birth. Classes go by the child's age on 1 June, the start of the school year (confirmed by the
// school, README "Confirmed by the school"). Each program's age range is read from its Age group in the
// admin panel ("2 – 3 years": 2 or older and under 3 on 1 June); day care ("2 – 8 years") goes by the age today.
import { admissionsYear } from '../greetings/calendar';

export interface FinderProgram {
  name: string;
  slug: string;
  ages: string;
}

export interface Age {
  years: number;
  months: number;
}

export interface ClassAnswer {
  /** The school year admissions are open for, "2027–28". */
  year: string;
  /** 1 June of that year, "2027-06-01". */
  on: string;
  /** The child's age on that day. */
  age: Age;
  /** The class that fits, if one does. */
  fit?: FinderProgram;
  /** Too young for that year: the first later year a class fits, and which. */
  later?: { year: string; fit: FinderProgram };
  /** Older than every class on 1 June. */
  tooOld: boolean;
  /** Day care fits the child's age today. */
  care?: FinderProgram;
}

/** The two whole numbers of an age group in years ("2 – 3 years"), or null when it has none. */
export function ageRange(ages: string): [number, number] | null {
  const m = ages.match(/(?:^|[^.\d])(\d+)\s*(?:–|—|-|to)\s*(\d+)(?![.\d])/i);
  return m && Number(m[1]) < Number(m[2]) && !/month/i.test(ages) ? [Number(m[1]), Number(m[2])] : null;
}

const parse = (iso: string) => iso.split('-').map(Number) as [number, number, number];

/** Full years and months from a date of birth to a day (both YYYY-MM-DD). */
export function ageOn(dob: string, day: string): Age {
  const [by, bm, bd] = parse(dob);
  const [y, m, d] = parse(day);
  let months = (y - by) * 12 + (m - bm) - (d < bd ? 1 : 0);
  if (months < 0) months = 0;
  return { years: Math.floor(months / 12), months: months % 12 };
}

export const ageText = ({ years, months }: Age) =>
  [years ? `${years} year${years === 1 ? '' : 's'}` : '', months ? `${months} month${months === 1 ? '' : 's'}` : '']
    .filter(Boolean)
    .join(' ') || 'under a month';

const yearLabel = (start: number) => `${start}–${String((start + 1) % 100).padStart(2, '0')}`;

/** Today in India, YYYY-MM-DD. */
export const todayInIndia = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** Whether a date is still being typed: a keyboard fills in the year digit by digit ("0002", "0020", "0202"). */
export const unfinished = (dob: string) => Number(dob.slice(0, 4)) < 1000;

/** Whether a typed date of birth can be used: a real date, not in the future, at most 12 years ago. */
export function validBirthDate(dob: string, today: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return false;
  const [y, m, d] = parse(dob);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return false;
  return dob <= today && ageOn(dob, today).years <= 12;
}

export function findClass(dob: string, programs: FinderProgram[], today: string): ClassAnswer {
  const start = Number(admissionsYear(today).slice(0, 4));
  const classes = programs
    .filter((p) => p.slug !== 'day-care')
    .map((p) => ({ p, range: ageRange(p.ages) }))
    .filter((c): c is { p: FinderProgram; range: [number, number] } => c.range !== null);
  const fitIn = (year: number) => {
    const age = ageOn(dob, `${year}-06-01`);
    return { age, fit: classes.find(({ range: [lo, hi] }) => age.years >= lo && age.years < hi)?.p };
  };
  const { age, fit } = fitIn(start);
  const youngest = Math.min(...classes.map((c) => c.range[0]));
  const oldest = Math.max(...classes.map((c) => c.range[1]));
  let later: ClassAnswer['later'];
  if (!fit && age.years < youngest) {
    for (let year = start + 1; year <= start + 4 && !later; year++) {
      const next = fitIn(year).fit;
      if (next) later = { year: yearLabel(year), fit: next };
    }
  }
  const careProgram = programs.find((p) => p.slug === 'day-care');
  const careRange = careProgram && ageRange(careProgram.ages);
  const now = ageOn(dob, today).years;
  const care = careRange && now >= careRange[0] && now <= careRange[1] ? careProgram : undefined;
  return {
    year: yearLabel(start),
    on: `${start}-06-01`,
    age,
    fit,
    later,
    tooOld: !fit && classes.length > 0 && age.years >= oldest,
    care,
  };
}

/** "12 March 2024" */
export function shortDate(iso: string) {
  const [y, m, d] = parse(iso);
  const month = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1];
  return `${d} ${month} ${y}`;
}
