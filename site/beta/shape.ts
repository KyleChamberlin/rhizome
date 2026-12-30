// SPDX-License-Identifier: MIT
import type { Config, Measurement, PartId, Plan, Planner, Size } from '../model.ts';
import { sure } from '../typed.ts';
import { plainError } from './words.ts';

export interface Shape {
  config: Config;
  opening: number;
}
export interface Change {
  shape: Shape;
  stopped: string;
}
export type KnobName = keyof typeof KNOBS;
interface Knob {
  span: [least: number, most: number];
  step: number;
  read: (shape: Shape) => number;
  write: (shape: Shape, value: number) => Shape;
}

const FOOT_CLEARANCE = 3;
const CONNECTOR = 18;
const LONGEST_SECTION = 180;
const SHORTEST_SECTION = 52;
const MOST_SECTIONS = 12;

const edit = (shape: Shape, changes: Partial<Config>): Shape => ({ ...shape, config: { ...shape.config, ...changes } });
const fitThrough = (shape: Shape) => {
  const narrow = shape.opening < shape.config.pot_bottom_d;
  return edit(shape, {
    anchor_d_override: narrow ? shape.opening - FOOT_CLEARANCE : 0,
    pot_path_min_d: narrow ? shape.opening : 0,
  });
};
const longestSection = ({ bed_z }: Config) => Math.min(LONGEST_SECTION, bed_z - CONNECTOR);
const climb = (shape: Shape, height: number) => {
  const longest = longestSection(shape.config),
    section_count = Math.min(MOST_SECTIONS, Math.max(1, Math.ceil(height / longest)));
  return edit(shape, { section_count, section_length: Math.min(longest, Math.round(height / section_count)) });
};
const plain = (key: Measurement, span: Knob['span'], step = 1): Knob => ({
  span,
  step,
  read: (shape) => shape.config[key],
  write: (shape, value) => edit(shape, { [key]: value }),
});

const knobs = <K extends string>(all: Record<K, Knob>): Readonly<Record<K, Knob>> => Object.freeze(all);
export const KNOBS = knobs({
  floor: { ...plain('pot_bottom_d', [40, 400]), write: (s, v) => fitThrough(edit(s, { pot_bottom_d: v })) },
  opening: {
    span: [40, 500],
    step: 1,
    read: (shape) => shape.opening,
    write: (shape, opening) => fitThrough({ ...shape, opening }),
  },
  soil: plain('soil_height', [40, 400]),
  height: {
    span: [SHORTEST_SECTION, MOST_SECTIONS * LONGEST_SECTION],
    step: 1,
    read: ({ config }) => config.section_count * config.section_length,
    write: climb,
  },
  place: plain('anchor_bias', [0, 1]),
  pole: plain('pole_d', [30, 120]),
  water: plain('reservoir_height', [40, 250]),
  back: plain('closed_back_deg', [0, 360], 3.6),
  wall: plain('wall_pattern', [0, 1]),
  space: plain('gap_width', [10, 35]),
  support: plain('branch_width', [3, 8]),
  pattern: plain('organic_seed', [0, 999]),
  stick: {
    span: [0, 50],
    step: 0.1,
    read: ({ config }) => (config.reinforcement ? config.rod_d : 0),
    write: (shape, rod) => edit(shape, rod < 5 ? { reinforcement: false } : { reinforcement: true, rod_d: rod }),
  },
});

export const shapeOf = (config: Config): Shape => ({
  config: { ...config },
  opening:
    config.pot_path_min_d ||
    (config.anchor_d_override ? config.anchor_d_override + FOOT_CLEARANCE : Math.round(config.pot_bottom_d * 1.22)),
});

const onStep = (value: number, step: number) => Number((Math.round(value / step) * step).toFixed(1));

export function change(shape: Shape, name: KnobName, wanted: number, planner: Planner): Change {
  const { span, step, read, write } = KNOBS[name];
  const target = onStep(Math.min(span[1], Math.max(span[0], wanted)), step),
    current = read(shape),
    stepBack = Math.sign(current - target) * step;
  const [refusal] = planner(write(shape, target).config).errors;
  if (refusal === undefined) return { shape: write(shape, target), stopped: '' };
  const stopped = plainError(refusal);
  for (
    let value = onStep(target + stepBack, step);
    (current - value) * stepBack > 0;
    value = onStep(value + stepBack, step)
  ) {
    const next = write(shape, value);
    if (!planner(next.config).errors.length) return { shape: next, stopped };
  }
  return { shape, stopped };
}

const unless = ([refusal]: string[], shape: Shape, next: Shape): Change =>
  refusal === undefined ? { shape: next, stopped: '' } : { shape, stopped: plainError(refusal) };

export function withPrinter(shape: Shape, [bed_x, bed_y, bed_z]: Size, planner: Planner) {
  const next = climb(edit(shape, { bed_x, bed_y, bed_z }), KNOBS.height.read(shape));
  return unless(planner(next.config).errors, shape, next);
}

export function extend(shape: Shape, owned: Config, name: KnobName, wanted: number, planner: Planner): Change {
  if (name === 'water') return change(shape, name, wanted, planner);
  if (name !== 'height') return { shape, stopped: '' };
  const { section_count, section_length } = owned,
    count = Math.round(wanted / section_length),
    next = edit(shape, { section_count: Math.min(MOST_SECTIONS, Math.max(section_count, count)) }),
    [refusal] = planner(next.config).errors;
  if (refusal !== undefined) return { shape, stopped: plainError(refusal) };
  if (count < section_count)
    return { shape: next, stopped: 'You already have these sections, so this pole can only get taller.' };
  return { shape: next, stopped: count > MOST_SECTIONS ? plainError('') : '' };
}

export function onPrinter(shape: Shape, [bed_x, bed_y, bed_z]: Size, planner: Planner) {
  const next = edit(shape, { bed_x, bed_y, bed_z });
  return unless(planner(next.config).errors, shape, next);
}

export function additions(plan: Plan, owned: Config): Plan {
  const { section_count, reservoir_height, reinforcement } = plan.config,
    sections = section_count - owned.section_count;
  const extra: Partial<Record<PartId, number>> = {
    section: sections,
    rod_guide: reinforcement ? sections : 0,
    reservoir: reservoir_height === owned.reservoir_height ? 0 : 1,
  };
  return {
    ...plan,
    parts: plan.parts.filter(({ id }) => extra[id]).map((part) => ({ ...part, qty: sure(extra[part.id]) })),
  };
}
