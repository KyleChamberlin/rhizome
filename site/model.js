// SPDX-License-Identifier: MIT
export const CAD_VERSION = '0.1.0';
export const DEFAULT = Object.freeze({
  pot_bottom_d: 180,
  pot_path_min_d: 0,
  anchor_d_override: 0,
  soil_height: 120,
  pole_d: 65,
  section_length: 180,
  section_count: 2,
  reservoir_height: 105,
  reinforcement: true,
  rod_d: 25.4,
  closed_back_deg: 0,
  organic_seed: 17,
  thread_radial_gap: 0.35,
  thread_axial_gap: 0.25,
  bark_relief: 1.15,
  bed_x: 220,
  bed_y: 220,
  bed_z: 250,
});
export const CAD_KEYS = Object.freeze(
  Object.keys(DEFAULT).filter((k) => !['section_count', 'bed_x', 'bed_y', 'bed_z'].includes(k)),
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
]);
export const LABELS = Object.freeze({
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
  compact: {
    ...DEFAULT,
    pot_bottom_d: 140,
    soil_height: 90,
    pole_d: 50,
    section_length: 85,
    reservoir_height: 90,
    reinforcement: false,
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
export function normalize(raw = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Expected a design object');
  const c = {};
  for (const [k, v] of Object.entries(DEFAULT)) {
    const x = Object.hasOwn(raw, k) ? raw[k] : v;
    if (typeof v === 'boolean') {
      if (typeof x !== 'boolean') throw Error(`${k} must be true or false`);
    } else if (typeof x !== 'number' || !Number.isFinite(x)) throw Error(`${k} must be a finite number`);
    c[k] = x;
  }
  return c;
}
export function cadParams(c) {
  return Object.fromEntries(CAD_KEYS.map((k) => [k, c[k]]));
}
export function cadKey(c) {
  return JSON.stringify(cadParams(c));
}
export function stockMatch(c) {
  return cadKey(c) === cadKey(DEFAULT);
}
export function scadArgs(c, part) {
  if (!PARTS.includes(part)) throw Error('Unsupported part');
  const safe = normalize(c);
  return [...CAD_KEYS.flatMap((k) => ['-D', `${k}=${safe[k]}`]), '-D', `part="${part}"`];
}
const ROUNDING_MM = 1e-6;
const reachable = (limit) => Math.ceil((limit + ROUNDING_MM) * 10) / 10;
export function referencePlan(raw) {
  const c = normalize(raw),
    errors = [],
    warnings = [];
  const bounds = {
    pot_bottom_d: [40, 400],
    pot_path_min_d: [0, 400],
    anchor_d_override: [0, 400],
    soil_height: [40, 400],
    pole_d: [30, 120],
    section_length: [30, 400],
    section_count: [1, 12],
    reservoir_height: [40, 250],
    rod_d: [5, 50],
    closed_back_deg: [0, 180],
    organic_seed: [0, 999999],
    thread_radial_gap: [0.15, 0.8],
    thread_axial_gap: [0.1, 0.65],
    bark_relief: [0, 2],
    bed_x: [60, 500],
    bed_y: [60, 500],
    bed_z: [60, 500],
  };
  for (const [k, [min, max]] of Object.entries(bounds))
    if (c[k] < min || c[k] > max) errors.push(`${k}: enter ${min}–${max}.`);
  if (!Number.isInteger(c.section_count) || !Number.isInteger(c.organic_seed))
    errors.push('Section count and organic seed must be integers.');
  const r = c.pole_d / 2,
    a = c.anchor_d_override > 0 ? c.anchor_d_override / 2 : c.pot_bottom_d / 2 - 1.5;
  const pathR = Math.min(c.pot_path_min_d || c.pot_bottom_d, c.pot_bottom_d) / 2;
  const offset = Math.max(0, Math.min(a - r - 2, pathR - r - 5));
  const minor = r - 6.4,
    bore = minor - 3.3,
    rod = c.rod_d / 2 + 0.6,
    baseInner = r - 3.8;
  const vault = minor + c.thread_radial_gap,
    vaultH = vault / 0.92,
    resInner = r - 3.5;
  const soilMin = reachable(22 + 18.65 + 4 + Math.max(0, baseInner - (c.reinforcement ? rod : bore)) + 1.2 + 4);
  const topCollar = Math.max(9, r - 2.8 - bore + 1.3),
    collars = 20.65 + topCollar - 0.35,
    sectionMin = reachable(10 + collars),
    rootingMin = reachable(22 + collars);
  const resMin = reachable(24 + vaultH + 8);
  const capacity = Math.max(
    0,
    (Math.PI * resInner ** 2 * (c.reservoir_height - 24) - (Math.PI * vault ** 2 * vaultH) / 3) / 1000,
  );
  if (a < r + 2 || a > c.pot_bottom_d / 2 - 1.5 || pathR < r + 5)
    errors.push('Anchor/pole does not fit the measured pot and buried path.');
  if (c.reinforcement && rod + 3.2 > bore - ROUNDING_MM)
    errors.push('Rod is too large for this connector; reduce shaft diameter or disable reinforcement.');
  if (c.soil_height < soilMin) errors.push(`Soil depth must be at least ${soilMin.toFixed(1)} mm.`);
  if (c.section_length < sectionMin) errors.push(`Section length must be at least ${sectionMin.toFixed(1)} mm.`);
  if (c.reservoir_height < resMin) errors.push(`Reservoir height must be at least ${resMin.toFixed(1)} mm.`);
  if (6 < 1.1 + 3.6 + 2 * c.thread_axial_gap + 0.3 - 1e-9)
    errors.push('Thread axial clearance overlaps adjacent grooves.');
  if (4.6 - c.thread_radial_gap < 3 || baseInner < vault || r - 2.8 < vault || resInner < vault + 1.4)
    errors.push('Connector/collar wall clearance is too small.');
  const part = (id, qty, x, y, z) => ({ id, qty, size: [x, y, z], fits: x <= c.bed_x && y <= c.bed_y && z <= c.bed_z });
  const d = c.pole_d,
    n = Math.min(12, Math.max(1, Math.round(c.section_count)));
  const parts = [
    part('anchor', 1, 2 * a, 2 * a, 40),
    part('base', 1, d, d, c.soil_height - 4),
    part('section', n, d, d, c.section_length + 18),
    part('reservoir', 1, d, d, c.reservoir_height),
    part('lid', 1, d + 2.5, d, 6.8),
    ...(c.reinforcement ? [part('rod_guide', n, 2 * (bore + 0.65), 2 * (bore + 0.65), 3.4)] : []),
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
  if (c.pole_d < 48)
    warnings.push(
      'Poles under 48 mm are for test prints, not for holding a plant. Print the fit coupons again at the real diameter.',
    );
  if (c.section_length < rootingMin)
    warnings.push('The openings in a section this short are too small for roots. Use it for test prints.');
  return {
    config: c,
    errors,
    warnings,
    dimensions: {
      anchor_d: 2 * a,
      anchor_x: offset,
      base_h: c.soil_height - 22,
      thread_engagement: 18,
      guide_seat_depth: 3.85,
      total_h: c.soil_height + c.section_count * c.section_length + c.reservoir_height + 2.4,
      capacity_ml: capacity,
      min_soil_h: soilMin,
      min_section_h: sectionMin,
      min_reservoir_h: resMin,
    },
    parts,
  };
}
export function presetFile(c) {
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
export function designFile(c) {
  return { schema_version: 1, cad_version: CAD_VERSION, config: normalize(c) };
}
export function readDesign(obj) {
  if (obj?.schema_version !== 1 || obj?.cad_version !== CAD_VERSION) throw Error('Unsupported design or CAD version.');
  if (!obj.config || typeof obj.config !== 'object' || Array.isArray(obj.config))
    throw Error('Missing design configuration.');
  return normalize(obj.config);
}
