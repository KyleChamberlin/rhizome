// SPDX-License-Identifier: MIT
import { plainError } from './words.js';

const FOOT_CLEARANCE = 3;
const CONNECTOR = 18;
const LONGEST_SECTION = 180;
const SHORTEST_SECTION = 52;
const MOST_SECTIONS = 12;

const edit = (shape, changes) => ({ ...shape, config: { ...shape.config, ...changes } });
const fitThrough = (shape) => {
  const narrow = shape.opening < shape.config.pot_bottom_d;
  return edit(shape, {
    anchor_d_override: narrow ? shape.opening - FOOT_CLEARANCE : 0,
    pot_path_min_d: narrow ? shape.opening : 0,
  });
};
const longestSection = ({ bed_z }) => Math.min(LONGEST_SECTION, bed_z - CONNECTOR);
const climb = (shape, height) => {
  const longest = longestSection(shape.config),
    section_count = Math.min(MOST_SECTIONS, Math.max(1, Math.ceil(height / longest)));
  return edit(shape, { section_count, section_length: Math.min(longest, Math.round(height / section_count)) });
};
const plain = (key, span, step = 1) => ({
  span,
  step,
  read: (shape) => shape.config[key],
  write: (shape, value) => edit(shape, { [key]: value }),
});

export const KNOBS = Object.freeze({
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
  back: plain('closed_back_deg', [0, 180], 15),
  pattern: plain('organic_seed', [0, 999]),
  stick: {
    span: [0, 50],
    step: 0.1,
    read: ({ config }) => (config.reinforcement ? config.rod_d : 0),
    write: (shape, rod) => edit(shape, rod < 5 ? { reinforcement: false } : { reinforcement: true, rod_d: rod }),
  },
});

export const shapeOf = (config) => ({
  config: { ...config },
  opening:
    config.pot_path_min_d ||
    (config.anchor_d_override ? config.anchor_d_override + FOOT_CLEARANCE : Math.round(config.pot_bottom_d * 1.22)),
});

const onStep = (value, step) => Number((Math.round(value / step) * step).toFixed(1));

export function change(shape, name, wanted, planner) {
  const { span, step, read, write } = KNOBS[name];
  const target = onStep(Math.min(span[1], Math.max(span[0], wanted)), step),
    current = read(shape),
    stepBack = Math.sign(current - target) * step;
  const first = planner(write(shape, target).config);
  if (!first.errors.length) return { shape: write(shape, target), stopped: '' };
  const stopped = plainError(first.errors[0]);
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

export function withPrinter(shape, [bed_x, bed_y, bed_z], planner) {
  const height = KNOBS.height.read(shape),
    next = climb(edit(shape, { bed_x, bed_y, bed_z }), height),
    { errors } = planner(next.config);
  return errors.length ? { shape, stopped: plainError(errors[0]) } : { shape: next, stopped: '' };
}

export function extend(shape, owned, name, wanted, planner) {
  if (name === 'water') return change(shape, name, wanted, planner);
  if (name !== 'height') return { shape, stopped: '' };
  const { section_count, section_length } = owned,
    count = Math.round(wanted / section_length),
    next = edit(shape, { section_count: Math.min(MOST_SECTIONS, Math.max(section_count, count)) }),
    { errors } = planner(next.config);
  if (errors.length) return { shape, stopped: plainError(errors[0]) };
  if (count < section_count)
    return { shape: next, stopped: 'You already have these sections, so this pole can only get taller.' };
  return { shape: next, stopped: count > MOST_SECTIONS ? plainError('') : '' };
}

export function onPrinter(shape, [bed_x, bed_y, bed_z], planner) {
  const next = edit(shape, { bed_x, bed_y, bed_z }),
    { errors } = planner(next.config);
  return errors.length ? { shape, stopped: plainError(errors[0]) } : { shape: next, stopped: '' };
}

export function additions(plan, owned) {
  const { section_count, reservoir_height, reinforcement } = plan.config,
    sections = section_count - owned.section_count,
    extra = {
      section: sections,
      rod_guide: reinforcement ? sections : 0,
      reservoir: reservoir_height === owned.reservoir_height ? 0 : 1,
    };
  return { ...plan, parts: plan.parts.filter(({ id }) => extra[id]).map((part) => ({ ...part, qty: extra[part.id] })) };
}
