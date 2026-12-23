// SPDX-License-Identifier: MIT
import type { PartId, Plan } from './model.ts';

export interface Placed {
  id: PartId;
  x: number;
  z: number;
  flipped?: boolean;
}

export function placeParts(plan: Plan, gap: number) {
  const { soil_height, section_length, section_count, reservoir_height, reinforcement } = plan.config,
    { anchor_x: x, connector_engagement, guide_rest } = plan.dimensions;
  const placed: Placed[] = [
    { id: 'anchor', x: 0, z: 0 },
    { id: 'base', x, z: soil_height + gap, flipped: true },
  ];
  for (let i = 0; i < section_count; i++) {
    const z = soil_height + i * section_length + (i + 2) * gap;
    placed.push({ id: 'section', x, z: z + section_length, flipped: true });
    if (reinforcement) placed.push({ id: 'rod_guide', x, z: z + guide_rest, flipped: true });
  }
  const top = soil_height + section_count * section_length + (section_count + 2) * gap;
  placed.push({ id: 'reservoir', x, z: top - connector_engagement });
  placed.push({ id: 'lid', x, z: top + reservoir_height + 2.4 + gap, flipped: true });
  return placed;
}
