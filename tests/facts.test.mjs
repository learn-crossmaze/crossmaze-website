// The two lists the “Ask us” chat goes by (src/data/chatFacts.ts, areas.ts). The chat's service holds every answer
// against them, so a slip in them would make right answers wrong. `npm test` runs this on the repository's content.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Node reads the website's TypeScript by itself. What Vite adds is filled in here: imports without an ending, JSON
// files and the list of photos (any photo is there).
registerHooks({
  resolve: (name, context, next) => next(/^\.[./]*\/[^.]+$/.test(name) ? `${name}.ts` : name, context),
  load(url, context, next) {
    if (url.endsWith('.json')) return { format: 'module', shortCircuit: true, source: `export default ${readFileSync(new URL(url), 'utf8')}` };
    const file = next(url, context);
    if (url.endsWith('/content.ts')) file.source = String(file.source).replace(/import\.meta\.glob<.*?>\(/, '(() => new Proxy({}, { get: () => ({ default: {} }) }))(');
    return file;
  },
});
const { chatFacts } = await import('../src/data/chatFacts.ts');
const { findClass } = await import('../src/scripts/classFinder.ts');
const { programs } = await import('../src/data/programs.ts');
const rules = readFileSync(new URL('../functions/lib/chat.js', import.meta.url), 'utf8');

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const days = function* (from, to) {
  for (let t = Date.parse(from); t <= Date.parse(to); t += 86_400_000) yield new Date(t).toISOString().slice(0, 10);
};

test('every birthday has the class finder’s class, in the list the AI reads and in the one the service checks', () => {
  for (const today of ['2027-01-02', '2027-05-31', '2027-06-01', '2027-12-31', '2028-02-29']) {
    const { facts, births } = chatFacts(today);
    const lines = facts.split('\n').filter((line) => line.startsWith('- Born '));
    assert.equal(lines.length, births.length);
    const running = Number(today.slice(0, 4)) - (today.slice(5) < '06-01' ? 1 : 0);
    assert.equal(Math.min(...births.flatMap(({ classes }) => Object.keys(classes))), running);
    for (const born of days(`${running - 8}-01-01`, today)) {
      const at = births.findIndex(({ from, to }) => from <= born && born <= to);
      const [year, month, day] = born.split('-').map(Number);
      const named = `${MONTHS[month - 1]} ${year}`;
      const line = lines.findIndex((text) => (month === 6 && day === 1 ? text.includes(`or on 1 ${named}:`) : new RegExp(`(in|,) ${named}( \\(the 2nd or later\\))?[,: ]`).test(text)));
      for (let start = running; start < running + 5; start += 1) {
        const name = findClass(born, programs, `${start}-06-01`).fit?.name;
        assert.equal(births[at].classes[start], name, `${born} in ${start}, on ${today}`);
        // Before the list begins, one line says that they are older than the classes.
        if (at > 0 && name) assert.match(lines[line] ?? '', new RegExp(`[:,] ${name} in ${start}–`), `${born} in ${start}, on ${today}`);
      }
      assert.equal(line > 0 ? line : 0, at, `${born} on ${today}`);
    }
  }
});

test('the nearest centres come from the map', () => {
  const { facts, areas, centres } = chatFacts('2027-01-02');
  const says = Object.fromEntries(areas.map((a) => [a.name, a.says]));
  // The area the chat got wrong in January 2027: these two are under 3 km away, Ananth Nagar, which it gave, over 6.
  assert.equal(says.Hulimangala, 'Neeladri Nagar or Neotown');
  assert.equal(says.Begur, 'The Hub');
  assert.equal(says['Ananth Nagar'], 'Ananth Nagar');
  assert.match(says['Electronic City'], /^SNN Greenbay, .*ask which part$/);
  assert.match(says['HSR Layout'], /more than 5 km away/);
  assert.equal(says['Hosur Road'], 'a long road, ask which part');
  for (const a of areas) {
    assert.ok(a.centres.every((slug) => centres.some((c) => c.slug === slug)), a.name);
    assert.ok(facts.includes(`- ${a.name}${a.also.length ? ` (also ${a.also.join(', ')})` : ''}: ${a.says}`), a.name);
  }
  const names = areas.flatMap((a) => [a.name, ...a.also]).map((name) => name.toLowerCase().replace(/[^a-z0-9]/g, ''));
  assert.deepEqual(names.filter((name, i) => names.indexOf(name) !== i), [], 'the same name twice');
});

test('the chat’s rules find the lists and the centres under the names the website writes', () => {
  const { facts, centres } = chatFacts('2027-01-02');
  for (const heading of ['Which class, by month of birth', 'Nearest centre, by area']) {
    assert.ok(facts.includes(`\n# ${heading}\n`), heading);
    assert.ok(rules.includes(`"${heading}"`), heading);
  }
  for (const { slug } of centres) assert.ok(facts.includes(`\nid: ${slug}.`), slug);
});
