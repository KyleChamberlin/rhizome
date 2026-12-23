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

export function lattice({ pole_d, section_length, leaf_shape }: Config) {
  const bottom = 20.65,
    tall = section_length - 9 + 0.35 - bottom,
    round = Math.PI * pole_d,
    columns = Math.max(5, Math.round(round / 25)),
    rows = Math.max(1, Math.round(tall / (45 * sure(ROW_SHARES[leaf_shape], 'A leaf shape'))));
  return { bottom, tall, columns, rows, pitch: round / columns, rowTall: tall / rows };
}

const formOf = ({ leaf_shape, organic_seed }: Config, row: number, column: number) =>
  sure(
    FORMS[
      leaf_shape < MIXED
        ? leaf_shape - 1
        : Math.floor(Math.abs(wave(127 * row + 311 * column + 53 * organic_seed + 19)) * 9973) % FORMS.length
    ],
    'A leaf shape',
  );

export function plantOpening(config: Config, row: number, column: number, closed: boolean, across: number, up: number) {
  const { bottom, pitch, rowTall } = lattice(config),
    form = formOf(config, row, column),
    seed = config.organic_seed,
    h = rowTall * LEAF_SHARE,
    v = wave(73 * row + 109 * column + seed),
    w = wave(151 * row - 67 * column + seed),
    half = (Math.min(pitch - 7.7, h * form.slender) * (0.88 + 0.05 * (1 + w))) / 2,
    reach = (Math.min(pitch - 7.7, h * 0.66) / pitch) * 0.33,
    level = (t: number) => bottom + rowTall * (row + 0.5 + (t - 0.5) * LEAF_SHARE),
    edge: [x: number, z: number][] = [],
    leaf: [x: number, z: number][] = [];
  const add = (u: number, t: number, flat: boolean) => {
    const s = 2 * u - 1,
      corner = u === 0 || u === 1,
      z = level(t);
    edge.push([column + (corner ? u : 0.5 + s * reach), flat && t !== 0.5 ? bottom + rowTall * (row + t) : z]);
    if (closed) {
      leaf.push([column + mix(0.25, 0.75, u), level(mix(0.25, 0.75, t))]);
      return;
    }
    const x = (flat ? s : Math.sign(s)) * half * leafWidth(form, t),
      sway = Math.min(1, h / 50) * 0.3 * wave(180 * t + 90 * v);
    let lift = 0;
    if (flat) lift = t ? half * leafWidth(form, 1) * (1 - Math.abs(s)) * 1.2 : h * leafLift(form, Math.abs(s));
    leaf.push([column + 0.5 + (sway + x) / pitch, z + lift]);
  };
  for (let i = 0; i < across; i++) add(i / across, 0, true);
  for (let i = 0; i < up; i++) add(1, i / up, i === 0);
  for (let i = 0; i < across; i++) add(1 - i / across, 1, true);
  for (let i = 0; i < up; i++) add(0, 1 - i / up, i === 0);
  return { edge, leaf };
}
