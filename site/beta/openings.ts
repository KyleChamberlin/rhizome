// SPDX-License-Identifier: MIT
import type { Config } from '../model.ts';
import { sure } from '../typed.ts';

type Lobes = { lobes: 0 } | { lobes: 3 | 4 | 6; depth: number; hold: number; step: number };
type Form = Lobes & { slender: number; base: number; widest: number; taper: number; notch: number };

export const MIXED = 8;
const CLASSIC_SHARE = 1;
const ROW_SHARES = [CLASSIC_SHARE, 0.76, 1, 1, 1, 0.72, 0.72, 0.76, 0.85];
const LEAF_SHARE = 0.78;
const LOBES_END = 0.9;
const FORMS: Form[] = [
  { slender: 0.64, base: 0.7, widest: 0.24, taper: 1, notch: 0.13, lobes: 3, depth: 0.3, hold: 0.35, step: 0.12 },
  { slender: 0.46, base: 0.55, widest: 0.25, taper: 0.85, notch: 0, lobes: 4, depth: 0.42, hold: 0.05, step: 0.3 },
  { slender: 0.46, base: 0.5, widest: 0.35, taper: 0.8, notch: 0, lobes: 6, depth: 0.3, hold: 0, step: 0.3 },
  { slender: 0.46, base: 0.2, widest: 0.4, taper: 1.05, notch: 0, lobes: 0 },
  { slender: 0.68, base: 0.62, widest: 0.27, taper: 1, notch: 0.09, lobes: 0 },
  { slender: 0.74, base: 0.78, widest: 0.2, taper: 1, notch: 0.18, lobes: 0 },
  { slender: 0.7, base: 0.7, widest: 0.22, taper: 1.35, notch: 0.16, lobes: 0 },
];
const wave = (degrees: number) => Math.sin((degrees * Math.PI) / 180);
const cowave = (degrees: number) => Math.cos((degrees * Math.PI) / 180);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const lobeWidth = (form: Form, t: number) => {
  if (!form.lobes || t >= LOBES_END) return 1;
  const { lobes, depth, hold, step } = form,
    f = (step + (t / LOBES_END) * (lobes - step)) % 1,
    flat = step + hold;
  if (f < step) return mix(1 - depth, 1, wave((90 * f) / step));
  return f < flat ? 1 : mix(1, 1 - depth, (f - flat) / (1 - flat));
};
const leafWidth = (form: Form, t: number) =>
  lobeWidth(form, t) *
  (t < form.widest
    ? mix(form.base, 1, wave((90 * t) / form.widest))
    : Math.max(0.06, Math.max(0, cowave((90 * (t - form.widest)) / (1 - form.widest))) ** form.taper));
const leafLift = ({ notch }: Form, s: number) => {
  if (!notch) return -0.05 * cowave(90 * s);
  return s < 0.55 ? mix(notch, -0.05, wave((90 * s) / 0.55)) : -0.05 * cowave((90 * (s - 0.55)) / 0.45);
};

export const LEAVES = 0;
export const WILD_ROOTS = 1;
export type Spot = [degrees: number, z: number];
export interface Cell {
  edge: Spot[];
  hole: Spot[];
  centre: Spot | null;
}
interface Samples {
  across: number;
  up: number;
}
const ROUND = 360;
const CELL_PITCH = 25;
const CELL_WEB = 5.5;
const ROOT = { steep: 1.25, rise: 1, row: 1.42, round: 0.46, bough: 0.7 };
const CALMER = [1, 0.85, 0.7, 0.55, 0.4, 0.2];
const wrap = (x: number, n: number) => ((x % n) + n) % n;
const between = ([ax, az]: Spot, [bx, bz]: Spot, t: number): Spot => [mix(ax, bx, t), mix(az, bz, t)];

export function lattice({ pole_d, section_length, leaf_shape, wall_pattern, closed_back_deg, ...config }: Config) {
  const bottom = 20.65,
    top = section_length - 9 + 0.35,
    tall = top - bottom,
    round = Math.PI * pole_d,
    open = (round * (ROUND - closed_back_deg)) / ROUND,
    roots = wall_pattern === WILD_ROOTS,
    aim = roots
      ? Math.min(config.gap_width + config.branch_width, (tall - 1) / (ROOT.rise + 0.45))
      : round / Math.max(5, Math.round(round / CELL_PITCH)),
    branch = Math.min(config.branch_width, 0.4 * aim),
    least = roots ? branch + Math.min(5, 0.4 * aim) : CELL_WEB + 6,
    wanted = roots
      ? Math.max(closed_back_deg ? 1 : 4, Math.ceil(open / aim - (closed_back_deg ? 0.15 : 0.4)))
      : Math.max(1, Math.round(open / aim)),
    openColumns = Math.min(wanted, Math.floor(open / least)),
    shut = openColumns ? closed_back_deg : ROUND,
    shutColumns = !openColumns ? 8 : shut ? Math.max(2, Math.round((round - open) / aim)) : 0,
    columns = openColumns + shutColumns,
    pitch = openColumns ? open / openColumns : round / shutColumns,
    ceiling = top - 1 + 0.6 * branch - ROOT.rise * pitch,
    rows = Math.max(
      1,
      roots
        ? Math.floor((ceiling - bottom) / (ROOT.row * pitch) + 0.12)
        : Math.round(tall / (45 * sure(ROW_SHARES[leaf_shape], 'A leaf shape'))),
    );
  const column = (x: number) => {
    const turns = Math.floor(x / columns),
      c = x - turns * columns;
    if (!shutColumns) return ROUND * turns + ((c - 0.5) * ROUND) / columns;
    return (
      ROUND * turns +
      (c < shutColumns ? (c / shutColumns - 0.5) * shut : shut / 2 + ((c - shutColumns) * (ROUND - shut)) / openColumns)
    );
  };
  return {
    bottom,
    top,
    tall,
    columns,
    rows,
    pitch,
    branch,
    openColumns,
    shutColumns,
    rowTall: tall / rows,
    rootStep: (ceiling - bottom) / rows,
    column,
    isOpen: (c: number) => wrap(c, columns) >= shutColumns,
  };
}
type Lattice = ReturnType<typeof lattice>;

const formOf = ({ leaf_shape, organic_seed }: Config, row: number, column: number) =>
  sure(
    FORMS[
      leaf_shape < MIXED
        ? leaf_shape - 1
        : Math.floor(Math.abs(wave(127 * row + 311 * column + 53 * organic_seed + 19)) * 9973) % FORMS.length
    ],
    'A leaf shape',
  );

const border = ({ across, up }: Samples): Spot[] => [
  ...Array.from({ length: across }, (_, i): Spot => [i / across, 0]),
  ...Array.from({ length: up }, (_, i): Spot => [1, i / up]),
  ...Array.from({ length: across }, (_, i): Spot => [1 - i / across, 1]),
  ...Array.from({ length: up }, (_, i): Spot => [0, 1 - i / up]),
];

function classicCell({ organic_seed }: Config, grid: Lattice, row: number, column: number, samples: Samples): Cell {
  const { bottom, pitch, rowTall } = grid,
    v = wave(73 * row + 109 * column + organic_seed),
    w = wave(151 * row - 67 * column + organic_seed),
    h = rowTall * (0.78 + 0.035 * v),
    wide = Math.min(pitch - CELL_WEB - 1.8, h * 0.46) * (0.88 + 0.05 * (1 + w)),
    at = (x: number, z: number): Spot => [grid.column(column + x), z],
    around = border(samples);
  return {
    edge: around.map(([x, y]) => at(x, bottom + (row + y) * rowTall)),
    hole: around.map(([x, y]) => {
      const phi = Math.atan2(y - 0.5, x - 0.5),
        up = (1 + Math.sin(phi)) / 2,
        sway = Math.min(1, h / 50) * (0.55 * wave(360 * up + 90 * v) + 0.4 * v * (2 * up - 1)),
        half = (wide / 2) * Math.max(0, wave(180 * up)) ** 1.06;
      return at(
        0.5 + (sway + (Math.cos(phi) >= 0 ? 1 : -1) * half) / pitch,
        bottom + (row + 0.5) * rowTall + (up - 0.5) * h + 0.55 * v,
      );
    }),
    centre: null,
  };
}

function leafCell(config: Config, grid: Lattice, row: number, column: number, samples: Samples): Cell {
  const { bottom, pitch, rowTall } = grid,
    form = formOf(config, row, column),
    seed = config.organic_seed,
    h = rowTall * LEAF_SHARE,
    v = wave(73 * row + 109 * column + seed),
    w = wave(151 * row - 67 * column + seed),
    half = (Math.min(pitch - 7.7, h * form.slender) * (0.88 + 0.05 * (1 + w))) / 2,
    around = border(samples);
  return {
    edge: leafEdge(grid, row, column, around),
    hole: around.map(([u, t], k) => {
      const s = 2 * u - 1,
        flat = isFlat(k, samples),
        x = (flat ? s : Math.sign(s)) * half * leafWidth(form, t),
        sway = Math.min(1, h / 50) * 0.3 * wave(180 * t + 90 * v);
      let lift = 0;
      if (flat) lift = t ? half * leafWidth(form, 1) * (1 - Math.abs(s)) * 1.2 : h * leafLift(form, Math.abs(s));
      return [
        grid.column(column + 0.5 + (sway + x) / pitch),
        bottom + rowTall * (row + 0.5 + (t - 0.5) * LEAF_SHARE) + lift,
      ];
    }),
    centre: null,
  };
}
const isFlat = (k: number, { across, up }: Samples) => k <= across || (k >= across + up && k <= 2 * across + up);
const leafEdge = ({ bottom, pitch, rowTall, column: at }: Lattice, row: number, column: number, around: Spot[]) => {
  const reach = (Math.min(pitch - 7.7, rowTall * LEAF_SHARE * 0.66) / pitch) * 0.33;
  return around.map(([u, t]): Spot => {
    const corner = u === 0 || u === 1,
      level = t === 0 || t === 1 ? row + t : row + 0.5 + (t - 0.5) * LEAF_SHARE;
    return [at(column + (corner ? u : 0.5 + (2 * u - 1) * reach)), bottom + rowTall * level];
  });
};
function shutCell(config: Config, grid: Lattice, row: number, column: number, samples: Samples): Cell {
  const { bottom, rowTall } = grid,
    around = border(samples),
    share = config.leaf_shape ? LEAF_SHARE : 1;
  return {
    edge: config.leaf_shape
      ? leafEdge(grid, row, column, around)
      : around.map(([x, y]) => [grid.column(column + x), bottom + (row + y) * rowTall]),
    hole: around.map(([u, t]) => [
      grid.column(column + mix(0.25, 0.75, u)),
      bottom + rowTall * (row + 0.5 + (t - 0.5) * 0.5 * share),
    ]),
    centre: [grid.column(column + 0.5), bottom + rowTall * (row + 0.5)],
  };
}

const minus = ([ax, az]: Spot, [bx, bz]: Spot): Spot => [ax - bx, az - bz];
const climbs = (low: Spot, high: Spot, least: number) =>
  high[1] - low[1] >= Math.max(least, ROOT.steep * Math.abs(high[0] - low[0]));
const scatter = (degrees: number) => {
  const v = Math.abs(wave(degrees)) * 9973;
  return v - Math.floor(v);
};

function rootCells({ pole_d, organic_seed: seed }: Config, grid: Lattice, { across, up }: Samples): Cell[] {
  const { bottom, top, rows, columns, pitch, branch, shutColumns, rootStep, isOpen } = grid,
    mm = (Math.PI * pole_d) / ROUND,
    twice = 2 * columns,
    flat = (m: number) => grid.column(m / 2) * mm,
    forks = (j: number, m: number) => m % 2 === j % 2;
  const node = (j: number, m: number, calm: number): Spot => {
    const k = wrap(m, twice),
      wild = j > 0 && (k > 2 * shutColumns || !shutColumns) ? pitch * calm : 0;
    return [
      flat(m) +
        wild *
          (0.17 * wave(ROUND * scatter(127 * k + 53 * seed + 19) + 62 * j) +
            0.1 * wave((ROUND * k) / columns + 41 * j + 31 * seed)),
      j === 0
        ? bottom + 1 - 0.4 * branch
        : bottom +
          rootStep * j +
          (forks(j, m) ? ROOT.rise * pitch : 0) +
          wild *
            wave((180 * j) / rows) *
            (0.22 * wave((180 * k) / columns + 97 * seed) + 0.06 * wave(127.1 * j + 311.7 * k + 149.4 + 53.3 * seed)),
    ];
  };
  const netOf = (calm: number) =>
    Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: twice + 3 }, (_, m) => node(j, m, calm)));
  type Net = ReturnType<typeof netOf>;
  const knot = (net: Net, j: number, m: number) => sure(sure(net[j], 'A row')[m], 'A fork');
  const holds = (net: Net) =>
    net.every((row, j) =>
      row.slice(0, twice).every((here, m) => {
        const high = forks(j, m),
          next = knot(net, j, m + 1);
        if (j > 0 && isOpen(Math.floor(m / 2)) && !(high ? climbs(next, here, 0) : climbs(here, next, 0))) return false;
        return j === rows || !high || climbs(here, knot(net, j + 1, m), 0.1 * pitch + branch / 2);
      }),
    );
  const calmest = Math.min(1, 1.35 * (1 - branch / pitch));
  let net = netOf(0);
  for (const share of CALMER) {
    const wilder = netOf(calmest * share);
    if (!holds(wilder)) continue;
    net = wilder;
    break;
  }
  const at = (j: number, m: number) => knot(net, j, m);
  const ring = (j: number, half: number): Spot => {
    const m = Math.floor(half),
      f = half - m;
    if (j === 0) return [flat(half), bottom];
    const spot = between(at(j, m), at(j, m + 1), f);
    return j === rows ? [spot[0], top] : spot;
  };
  const side = (j: number, m: number, t: number) => {
    const low = ring(j, m),
      high = ring(j + 1, m),
      fork = at(j + 1, m);
    if (j < rows - 1) return between(low, high, t);
    return t < ROOT.bough
      ? between(low, fork, t / ROOT.bough)
      : between(fork, high, (t - ROOT.bough) / (1 - ROOT.bough));
  };
  const inset = (j: number, m: number) =>
    (branch / 2) * (1 + 0.16 * wave(127.1 * j + 311.7 * wrap(m, twice) + 298.8 + 53.3 * seed));
  const corners = (j: number, c: number) => {
    const m = 2 * c + (j % 2),
      left = isOpen(c),
      right = isOpen(c + (j % 2)),
      foot = at(j, m + 1),
      tip = at(j + 1, m + 1);
    if (!left && !right) return null;
    const p: Spot[] = [
      left ? at(j, m) : between(foot, tip, 1 / 3),
      foot,
      right ? at(j, m + 2) : between(foot, tip, 1 / 3),
      right ? at(j + 1, m + 2) : between(foot, tip, 2 / 3),
      tip,
      left ? at(j + 1, m) : between(foot, tip, 2 / 3),
    ];
    const corner = (i: number) => sure(p[wrap(i, 6)], 'A corner'),
      room = Math.min(
        (right ? corner(2) : foot)[0] - (left ? corner(0) : foot)[0],
        (right ? corner(3) : tip)[0] - (left ? corner(5) : tip)[0],
      );
    if (room < 1.25 * branch + Math.min(2.5, 0.15 * pitch)) return null;
    const normal = (i: number): Spot => {
      const [dx, dz] = minus(corner(i + 1), corner(i)),
        long = Math.hypot(dx, dz);
      return [-dz / long, dx / long];
    };
    const insets = [
      inset(j, left ? m : m + 1),
      inset(j, m + 1),
      inset(j, right ? m + 2 : m + 1),
      inset(j + 1, right ? m + 2 : m + 1),
      inset(j + 1, m + 1),
      inset(j + 1, left ? m : m + 1),
    ];
    return insets.map((deep, i): Spot => {
      const [ax, az] = normal(i - 1),
        [bx, bz] = normal(i),
        [x, z] = corner(i),
        push = deep / (1 + ax * bx + az * bz);
      return [x + (ax + bx) * push, z + (az + bz) * push];
    });
  };
  const outline = (q: Spot[]) => {
    const corner = (i: number) => sure(q[wrap(i, 6)], 'A corner');
    const bend = (i: number, t: number) => {
      const from = between(corner(i), corner(i - 1), ROOT.round),
        to = between(corner(i), corner(i + 1), ROOT.round);
      return between(between(from, corner(i), t), between(corner(i), to, t), t);
    };
    const along = (i: number, f: number) => {
      if (f < ROOT.round && i !== 4) return bend(i, 0.5 + f / 2 / ROOT.round);
      if (f > 1 - ROOT.round && i !== 3) return bend(i + 1, 0.5 - (1 - f) / 2 / ROOT.round);
      return between(corner(i), corner(i + 1), f);
    };
    const pair = (first: number) =>
      Array.from({ length: across }, (_, k) => {
        const p = (2 * k) / across;
        return along(first + Math.floor(p), p % 1);
      });
    const single = (i: number) => Array.from({ length: up }, (_, k) => along(i, k / up));
    return [...pair(0), ...single(2), ...pair(3), ...single(5)];
  };
  const onWall = ([x, z]: Spot): Spot => [x / mm, z];
  return Array.from({ length: rows * columns }, (_, i) => {
    const j = Math.floor(i / columns),
      c = i % columns,
      m = 2 * c + (j % 2),
      open = corners(j, c),
      centre = between(ring(j, m + 1), ring(j + 1, m + 1), 0.5);
    const edge = [
      ...Array.from({ length: across }, (_, k) => ring(j, m + (2 * k) / across)),
      ...Array.from({ length: up }, (_, k) => side(j, m + 2, k / up)),
      ...Array.from({ length: across }, (_, k) => ring(j + 1, m + 2 - (2 * k) / across)),
      ...Array.from({ length: up }, (_, k) => side(j, m, 1 - k / up)),
    ];
    const hole = open ? outline(open) : edge.map((spot) => between(spot, centre, 0.5));
    return { edge: edge.map(onWall), hole: hole.map(onWall), centre: open ? null : onWall(centre) };
  });
}

export function wall(config: Config, samples: Samples): Cell[] {
  const grid = lattice(config);
  if (config.wall_pattern === WILD_ROOTS) return rootCells(config, grid, samples);
  const cut = config.leaf_shape ? leafCell : classicCell;
  return Array.from({ length: grid.rows * grid.columns }, (_, i) => {
    const row = Math.floor(i / grid.columns),
      column = i % grid.columns;
    return (grid.isOpen(column) ? cut : shutCell)(config, grid, row, column, samples);
  });
}

const PICTURE = { wide: 90, tall: 60 };
export function wallPicture(config: Config) {
  const design = { ...config, closed_back_deg: 0 },
    mm = (Math.PI * design.pole_d) / ROUND,
    { bottom, tall } = lattice(design),
    low = bottom + (tall - PICTURE.tall) / 2;
  return wall(design, { across: 6, up: 16 })
    .map(({ hole }) =>
      hole.map(([x, z]) => `${((x - ROUND / 2) * mm + PICTURE.wide / 2).toFixed(1)} ${(z - low).toFixed(1)}`),
    )
    .map((spots) => `M${spots.join('L')}Z`)
    .join('');
}

export function openShare(config: Config) {
  const mm = (Math.PI * config.pole_d) / ROUND;
  let open = 0;
  for (const { hole, centre } of wall(config, { across: 6, up: 16 })) {
    if (centre) continue;
    for (const [i, [ax, az]] of hole.entries()) {
      const [bx, bz] = sure(hole[(i + 1) % hole.length], 'A corner');
      open += ((ax * bz - bx * az) * mm) / 2;
    }
  }
  return open / (ROUND * mm * config.section_length);
}
