// SPDX-License-Identifier: MIT
import { entriesOf, isFields, keysOf } from './typed.ts';

export const CAD_VERSION = '0.10.0';
const READABLE = ['0.2.0', '0.3.0', '0.4.0', '0.5.0', '0.6.0', '0.7.0', '0.8.0', '0.9.0', CAD_VERSION];
const SAME_STACK = ['0.9.0', CAD_VERSION];
export const CONNECTOR = 'twist-lock-3';
export interface Config {
  pot_bottom_d: number;
  pot_path_min_d: number;
  anchor_d_override: number;
  anchor_bias: number;
  soil_height: number;
  pole_d: number;
  section_length: number;
  section_count: number;
  reservoir_height: number;
  reinforcement: boolean;
  rod_d: number;
  closed_back_deg: number;
  wall_pattern: number;
  gap_width: number;
  branch_width: number;
  organic_seed: number;
  leaf_shape: number;
  lock_radial_gap: number;
  lock_squeeze: number;
  bark_relief: number;
  bed_x: number;
  bed_y: number;
  bed_z: number;
}
export type Measurement = Exclude<keyof Config, 'reinforcement'>;
export type CadKey = Exclude<keyof Config, 'section_count' | 'bed_x' | 'bed_y' | 'bed_z'>;
export type PartId = (typeof PARTS)[number];
export type PresetName = keyof typeof PRESETS;
export type Size = [x: number, y: number, z: number];
export interface Part {
  id: PartId;
  qty: number;
  size: Size;
  fits: boolean;
}
export interface Dimensions {
  anchor_d: number;
  anchor_x: number;
  base_h: number;
  connector_engagement: number;
  guide_rest: number;
  total_h: number;
  capacity_ml: number;
  usable_ml: number;
  min_soil_h: number;
  min_section_h: number;
  min_reservoir_h: number;
}
export interface Plan {
  config: Config;
  errors: string[];
  warnings: string[];
  dimensions: Dimensions;
  parts: Part[];
}
export type Planner = (config: Config) => Plan;

export const DEFAULT: Readonly<Config> = Object.freeze({
  pot_bottom_d: 180,
  pot_path_min_d: 0,
  anchor_d_override: 0,
  anchor_bias: 1,
  soil_height: 120,
  pole_d: 65,
  section_length: 180,
  section_count: 2,
  reservoir_height: 105,
  reinforcement: true,
  rod_d: 25.4,
  closed_back_deg: 0,
  wall_pattern: 0,
  gap_width: 22,
  branch_width: 5,
  organic_seed: 17,
  leaf_shape: 0,
  lock_radial_gap: 0.35,
  lock_squeeze: 0.1,
  bark_relief: 1.15,
  bed_x: 220,
  bed_y: 220,
  bed_z: 250,
});
export const CAD_KEYS: readonly CadKey[] = Object.freeze(
  keysOf(DEFAULT).filter((k): k is CadKey => !['section_count', 'bed_x', 'bed_y', 'bed_z'].includes(k)),
);
export const PARTS = Object.freeze([
  'anchor',
  'base',
  'section',
  'reservoir',
  'lid',
  'rod_guide',
  'test_male',
  'test_female',
] as const);
export const isPart = (id: string): id is PartId => PARTS.some((part) => part === id);
export const LABELS: Readonly<Record<PartId, string>> = Object.freeze({
  anchor: 'Foundation anchor',
  base: 'Buried base',
  section: 'Rooting section',
  reservoir: 'Water reservoir',
  lid: 'Vented lid',
  rod_guide: 'Rod guide',
  test_male: 'Male fit coupon',
  test_female: 'Female fit coupon',
});
export const PRESETS = Object.freeze({
  test: {
    ...DEFAULT,
    pot_bottom_d: 50,
    soil_height: 56,
    pole_d: 30,
    section_length: 40,
    section_count: 1,
    reservoir_height: 45,
    reinforcement: false,
  },
  standard: { ...DEFAULT },
  small: {
    ...DEFAULT,
    pot_bottom_d: 120,
    soil_height: 80,
    pole_d: 40,
    section_length: 100,
    reservoir_height: 100,
    reinforcement: false,
    rod_d: 10,
  },
  compact: {
    ...DEFAULT,
    pot_bottom_d: 140,
    soil_height: 90,
    pole_d: 50,
    section_length: 85,
    reservoir_height: 90,
    reinforcement: false,
    rod_d: 16,
  },
  large: {
    ...DEFAULT,
    pot_bottom_d: 220,
    soil_height: 150,
    pole_d: 80,
    section_length: 100,
    reservoir_height: 130,
    closed_back_deg: 135,
  },
});
export function normalize(raw: unknown = {}): Config {
  if (!isFields(raw)) throw Error('Expected a design object');
  const c = { ...DEFAULT };
  for (const k of keysOf(DEFAULT)) {
    const x = Object.hasOwn(raw, k) ? raw[k] : DEFAULT[k];
    if (k === 'reinforcement') {
      if (typeof x !== 'boolean') throw Error(`${k} must be true or false`);
      c[k] = x;
    } else {
      if (typeof x !== 'number' || !Number.isFinite(x)) throw Error(`${k} must be a finite number`);
      c[k] = x;
    }
  }
  return c;
}
export function cadParams(c: Config): Record<string, number | boolean> {
  return Object.fromEntries(CAD_KEYS.map((k) => [k, c[k]]));
}
export function cadKey(c: Config) {
  return JSON.stringify(cadParams(c));
}
export function stockMatch(c: Config) {
  return cadKey(c) === cadKey(DEFAULT);
}
export function scadArgs(c: unknown, part: string) {
  if (!isPart(part)) throw Error('Unsupported part');
  const safe = normalize(c);
  return [...CAD_KEYS.flatMap((k) => ['-D', `${k}=${safe[k]}`]), '-D', `part="${part}"`];
}
const MOSTLY_CLOSED_DEG = 324;
const ROUNDING_MM = 1e-6;
const reachable = (limit: number) => Math.ceil((limit + ROUNDING_MM) * 10) / 10;
export function referencePlan(raw: unknown): Plan {
  const c = normalize(raw),
    errors: string[] = [],
    warnings: string[] = [];
  const bounds: Record<Measurement, [least: number, most: number]> = {
    pot_bottom_d: [40, 400],
    pot_path_min_d: [0, 400],
    anchor_d_override: [0, 400],
    anchor_bias: [0, 1],
    soil_height: [40, 400],
    pole_d: [30, 120],
    section_length: [30, 400],
    section_count: [1, 12],
    reservoir_height: [40, 250],
    rod_d: [5, 50],
    closed_back_deg: [0, 360],
    wall_pattern: [0, 1],
    gap_width: [10, 35],
    branch_width: [3, 8],
    organic_seed: [0, 999999],
    leaf_shape: [0, 8],
    lock_radial_gap: [0.15, 0.8],
    lock_squeeze: [-0.2, 0.3],
    bark_relief: [0, 2],
    bed_x: [60, 500],
    bed_y: [60, 500],
    bed_z: [60, 500],
  };
  for (const [k, [min, max]] of entriesOf(bounds))
    if (c[k] < min || c[k] > max) errors.push(`${k}: enter ${min}–${max}.`);
  if (![c.section_count, c.organic_seed, c.leaf_shape, c.wall_pattern, c.anchor_bias].every(Number.isInteger))
    errors.push('Section count, organic seed, leaf shape, wall pattern and pole position must be integers.');
  const r = c.pole_d / 2,
    a = c.anchor_d_override > 0 ? c.anchor_d_override / 2 : c.pot_bottom_d / 2 - 1.5;
  const pathR = Math.min(c.pot_path_min_d || c.pot_bottom_d, c.pot_bottom_d) / 2;
  const offset = c.anchor_bias * Math.max(0, Math.min(a - r - 2, pathR - r - 5));
  const pilot = r - 5.2,
    bore = pilot - 3,
    rod = c.rod_d / 2 + 0.6,
    sectionInner = r - 2.8,
    resInner = r - 3.5;
  const slope = 0.92,
    floorRise = 3 * Math.sqrt(1 + 1 / slope ** 2),
    cone = resInner - 5,
    chimney = 5;
  const trough = 0.25 + floorRise + (bore - cone) / slope,
    chimneyFoot = trough + (cone - chimney) / slope,
    chimneyTop = c.reservoir_height - 10;
  const soilMin = reachable(24 + 18.65 + 13.3);
  const topCollar = Math.max(9, sectionInner - (c.reinforcement ? bore - 1.2 : bore) + 2.4),
    collars = 20.65 + topCollar - 0.35,
    sectionMin = reachable(10 + collars),
    rootingMin = reachable(22 + collars);
  const resMin = Math.max(40, reachable(0.25 + bore / slope + floorRise + 8));
  const chamberArea = Math.PI * resInner ** 2,
    belowWater =
      (Math.PI * (cone ** 3 - chimney ** 3)) / slope / 3 + Math.PI * chimney ** 2 * (chimneyTop - chimneyFoot),
    usable = Math.max(0, (chamberArea * (chimneyTop - trough) - belowWater) / 1000),
    capacity = usable + (chamberArea * 10) / 1000;
  if (a < r + 2 || a > c.pot_bottom_d / 2 - 1.5 || pathR < r + 5)
    errors.push('Anchor/pole does not fit the measured pot and buried path.');
  if (c.reinforcement && rod + 5.75 > bore - ROUNDING_MM)
    errors.push('Rod is too large for this connector; reduce shaft diameter or disable reinforcement.');
  if (c.soil_height < soilMin) errors.push(`Soil depth must be at least ${soilMin.toFixed(1)} mm.`);
  if (c.section_length < sectionMin) errors.push(`Section length must be at least ${sectionMin.toFixed(1)} mm.`);
  if (c.reservoir_height < resMin) errors.push(`Reservoir height must be at least ${resMin.toFixed(1)} mm.`);
  const part = (id: PartId, qty: number, x: number, y: number, z: number): Part => ({
    id,
    qty,
    size: [x, y, z],
    fits: x <= c.bed_x && y <= c.bed_y && z <= c.bed_z,
  });
  const d = c.pole_d,
    n = Math.min(12, Math.max(1, Math.round(c.section_count)));
  const parts = [
    part('anchor', 1, 2 * a, 2 * a, 24),
    part('base', 1, d, d, c.soil_height - 6),
    part('section', n, d, d, c.section_length + 18),
    part('reservoir', 1, d, d, c.reservoir_height + 18),
    part('lid', 1, d + 2.5, d, 6.8),
    ...(c.reinforcement ? [part('rod_guide', n, 2 * (bore - 0.25), 2 * (bore - 0.25), 6)] : []),
    part('test_male', 1, d, d, 21),
    part('test_female', 1, d, d, 21),
  ];
  for (const p of parts) if (!p.fits) errors.push(`${LABELS[p.id]} exceeds the printer envelope.`);
  if (parts.some((p) => p.fits && (c.bed_x - p.size[0] < 5 || c.bed_y - p.size[1] < 5)))
    warnings.push('Little XY margin for brim or skirt on at least one part.');
  if (c.pot_path_min_d === 0)
    warnings.push('Verify the pot opening and buried path: bottom diameter alone does not guarantee insertion.');
  if (c.section_count * c.section_length > 600)
    warnings.push('Tall wet assemblies need a physical stability/load test; no safe maximum is established.');
  if (c.pole_d < 40)
    warnings.push(
      'Poles under 40 mm are for test prints, not for holding a plant. Print the fit coupons again at the real diameter.',
    );
  if (c.section_length < rootingMin)
    warnings.push('The openings in a section this short are too small for roots. Use it for test prints.');
  if (c.closed_back_deg > MOSTLY_CLOSED_DEG)
    warnings.push('Less than 10% of the circumference is open, so a plant can hardly root into this pole.');
  return {
    config: c,
    errors,
    warnings,
    dimensions: {
      anchor_d: 2 * a,
      anchor_x: offset,
      base_h: c.soil_height - 24,
      connector_engagement: 18,
      guide_rest: 4.85,
      total_h: c.soil_height + c.section_count * c.section_length + c.reservoir_height + 2.4,
      capacity_ml: capacity,
      usable_ml: usable,
      min_soil_h: soilMin,
      min_section_h: sectionMin,
      min_reservoir_h: resMin,
    },
    parts,
  };
}
export function presetFile(c: Config) {
  return {
    fileFormatVersion: '1',
    parameterSets: {
      'RHIZOME web design': {
        part: 'section',
        ...Object.fromEntries(Object.entries(cadParams(c)).map(([k, v]) => [k, String(v)])),
        preview_sections: String(c.section_count),
      },
    },
  };
}
export function designFile(c: Config) {
  return { schema_version: 1, cad_version: CAD_VERSION, config: normalize(c) };
}
export const isSameStack = (file: unknown) =>
  isFields(file) && SAME_STACK.some((version) => version === file.cad_version);
export function readDesign(file: unknown): Config {
  const { schema_version, cad_version, config } = isFields(file) ? file : {};
  if (cad_version === '0.1.0')
    throw Error(
      'This design is for the older screw-together parts, which do not fit twist-lock parts. Enter your measurements again.',
    );
  if (schema_version !== 1 || typeof cad_version !== 'string' || !READABLE.includes(cad_version))
    throw Error('Unsupported design or CAD version.');
  if (!isFields(config)) throw Error('Missing design configuration.');
  return normalize(config);
}
