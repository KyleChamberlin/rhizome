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
    { anchor_x: x, base_h, connector_engagement, guide_seat_depth } = plan.dimensions;
  const placed: Placed[] = [
    { id: 'anchor', x: 0, z: 0 },
    { id: 'base', x, z: soil_height - base_h + gap },
  ];
  for (let i = 0; i < section_count; i++) {
    const z = soil_height + i * section_length + (i + 2) * gap;
    placed.push({ id: 'section', x, z });
    if (reinforcement)
      placed.push({ id: 'rod_guide', x, z: z + section_length + connector_engagement - guide_seat_depth });
  }
  const top = soil_height + section_count * section_length + (section_count + 2) * gap;
  placed.push({ id: 'reservoir', x, z: top });
  placed.push({ id: 'lid', x, z: top + reservoir_height + 2.4 + gap, flipped: true });
  return placed;
}
