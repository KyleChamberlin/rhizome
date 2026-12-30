// SPDX-License-Identifier: MIT
import { type StepId, standingSections } from '../how-to.ts';
import type { Config, Plan } from '../model.ts';

const NOTHING = {
  rings: 0,
  foot: 0,
  tube: 0,
  stick: 0,
  reach: 0,
  stones: 0,
  filling: 0,
  soil: 0,
  plant: 0,
  sections: 0,
  moss: 0,
  guides: 0,
  thread: 0,
  glass: 0,
  cap: 0,
  wick: 0,
  tank: 0,
  water: 0,
  lid: 0,
  ties: 0,
  climb: 0,
  cut: 1,
};
export type BuildState = typeof NOTHING;
interface Act {
  time: number;
  to: Partial<BuildState>;
}
const STANDING = {
  foot: 1,
  tube: 1,
  stick: 1,
  stones: 1,
  filling: 1,
  soil: 1,
  plant: 1,
  cap: 1,
  wick: 1,
  tank: 1,
  water: 1,
  lid: 1,
  ties: 1,
};
export const startOf = (plan: Plan): BuildState => {
  const sections = standingSections(plan);
  return plan.parts.some(({ id }) => id === 'anchor')
    ? { ...NOTHING, reach: plan.config.section_count }
    : { ...NOTHING, ...STANDING, sections, moss: sections, guides: sections, reach: sections, cut: 0 };
};

const level = ({ sections }: Pick<BuildState, 'sections'>, { reinforcement }: Config, pace = 1): Act[] => [
  { time: 1300 * pace, to: { sections: sections + 1 } },
  ...(reinforcement ? [{ time: 800 * pace, to: { guides: sections + 1 } }] : []),
  { time: 1500 * pace, to: { moss: sections + 1 } },
];
export const ACTS: Record<StepId, (state: BuildState, config: Config) => Act[]> = {
  rings: () => [{ time: 2600, to: { rings: 1 } }],
  off: () => [
    { time: 900, to: { lid: 0, water: 0 } },
    { time: 1400, to: { tank: 0 } },
    { time: 1, to: { cap: 0, wick: 0 } },
  ],
  longer: (_, { section_count }) => [
    { time: 1200, to: { stick: 0 } },
    { time: 1, to: { reach: section_count } },
    { time: 1500, to: { stick: 1 } },
  ],
  foot: () => [{ time: 1200, to: { foot: 1 } }],
  tube: () => [{ time: 1500, to: { tube: 1 } }],
  stick: () => [{ time: 1500, to: { stick: 1 } }],
  stones: () => [{ time: 2200, to: { stones: 1 } }],
  filling: () => [{ time: 2200, to: { filling: 1 } }],
  soil: () => [
    { time: 2400, to: { soil: 1 } },
    { time: 900, to: { plant: 1, cut: 0 } },
  ],
  section: ({ sections }) => [{ time: 1500, to: { sections: sections + 1 } }],
  moss: ({ sections }) => [{ time: 2200, to: { moss: sections } }],
  guide: ({ sections }) => [{ time: 1200, to: { guides: sections } }],
  again: ({ sections }, config) =>
    Array.from({ length: config.section_count - sections }, (_, i) =>
      level({ sections: sections + i }, config, 0.7),
    ).flat(),
  wick: () => [{ time: 2400, to: { thread: 1 } }],
  glass: () => [{ time: 7000, to: { glass: 1 } }],
  tank: () => [
    { time: 900, to: { cap: 1 } },
    { time: 1, to: { wick: 1 } },
    { time: 1700, to: { tank: 1 } },
  ],
  water: () => [
    { time: 2600, to: { water: 1 } },
    { time: 900, to: { lid: 1 } },
  ],
  tie: () => [{ time: 1400, to: { ties: 1 } }],
  climb: () => [{ time: 2600, to: { climb: 1 } }],
};
