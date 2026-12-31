// A real, solvable circular maze, drawn as SVG paths. The same seed always gives the same maze.
const TAU = Math.PI * 2;
const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const f = (v) => v.toFixed(2);

/**
 * core: radius of the empty middle; rings × width: the passages round it. `entry` is the angle (degrees, 0 = right,
 * clockwise) of the way in from outside. Returns the walls by ring (0 = round the middle) and the solution.
 */
export function circularMaze({ core, rings, width, seed = 1, entry = 90 }) {
  const rnd = random(seed);
  const counts = [];
  for (let r = 0, n = 0; r < rings; r++) {
    const arc = (c) => (TAU * (core + r * width)) / c;
    if (!n) n = Math.max(6, Math.round((TAU * core) / (width * 2.1)));
    else if (arc(n) > width * 2.9) n *= 2;
    counts.push(n);
  }
  const key = (r, c) => r * 10000 + c;
  const near = (r, c) => {
    const n = counts[r];
    const list = [[r, (c + 1) % n], [r, (c + n - 1) % n]];
    if (r > 0) list.push([r - 1, counts[r - 1] === n ? c : c >> 1]);
    if (r < rings - 1) counts[r + 1] === n ? list.push([r + 1, c]) : list.push([r + 1, c * 2], [r + 1, c * 2 + 1]);
    return list;
  };
  const links = new Map();
  const link = (a, b) => {
    for (const [x, y] of [[a, b], [b, a]]) links.set(key(...x), (links.get(key(...x)) ?? new Set()).add(key(...y)));
  };
  const open = (a, b) => links.get(key(...a))?.has(key(...b));
  const angleCell = (r, deg) => Math.floor((((deg % 360) + 360) % 360) / (360 / counts[r]));
  const start = [rings - 1, angleCell(rings - 1, entry)];
  const seen = new Set([key(...start)]);
  const stack = [start];
  const from = new Map();
  while (stack.length) {
    const here = stack.at(-1);
    const next = near(...here).filter((p) => !seen.has(key(...p)));
    if (!next.length) { stack.pop(); continue; }
    const to = next[Math.floor(rnd() * next.length)];
    link(here, to);
    seen.add(key(...to));
    from.set(key(...to), here);
    stack.push(to);
  }
  // The door to the middle: the inner cell furthest from the way in.
  const steps = (cell) => { let n = 0; for (let p = cell; from.get(key(...p)); p = from.get(key(...p))) n++; return n; };
  let door = 0;
  for (let c = 1; c < counts[0]; c++) if (steps([0, c]) > steps([0, door])) door = c;

  const xy = (rad, a) => `${f(rad * Math.cos(a))} ${f(rad * Math.sin(a))}`;
  const arcs = (rad, n, closed) => {
    // Joins neighbouring wall pieces into one line, so the round ends only show at real openings.
    if (closed.every(Boolean)) return `M${xy(rad, 0)}A${rad} ${rad} 0 1 1 ${xy(rad, Math.PI)}A${rad} ${rad} 0 1 1 ${xy(rad, 0)}`;
    let d = '';
    const gap = closed.indexOf(false);
    for (let i = 1; i <= n; ) {
      if (!closed[(gap + i) % n]) { i++; continue; }
      let j = i;
      while (j + 1 <= n && closed[(gap + j + 1) % n]) j++;
      const [a, b] = [((gap + i) * TAU) / n, ((gap + j + 1) * TAU) / n];
      d += `M${xy(rad, a)}A${rad} ${rad} 0 ${b - a > Math.PI ? 1 : 0} 1 ${xy(rad, b)}`;
      i = j + 1;
    }
    return d;
  };
  const walls = [];
  for (let r = 0; r <= rings; r++) {
    const rad = core + r * width;
    const n = r === rings ? counts[r - 1] : counts[r];
    const closed = Array.from({ length: n }, (_, c) =>
      r === 0 ? c !== door : r === rings ? c !== start[1] : !open([r, c], [r - 1, counts[r - 1] === n ? c : c >> 1]));
    let d = arcs(rad, n, closed);
    if (r < rings) for (let c = 0; c < n; c++) if (!open([r, c], [r, (c + 1) % n])) {
      const a = ((c + 1) * TAU) / n;
      d += `M${xy(rad, a)}L${xy(rad + width, a)}`;
    }
    walls.push(d);
  }
  const mid = ([r, c]) => [core + (r + 0.5) * width, ((c + 0.5) * TAU) / counts[r]];
  const cells = [[0, door]];
  while (from.get(key(...cells.at(-1)))) cells.push(from.get(key(...cells.at(-1))));
  return { walls, radius: core + rings * width, cells: cells.length, solution: cells.map((p) => mid(p)), entryAngle: mid(start)[1], doorAngle: mid([0, door])[1] };
}
