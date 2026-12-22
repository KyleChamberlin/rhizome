// SPDX-License-Identifier: MIT
export function placeParts(plan, gap) {
  const { soil_height, section_length, section_count, reservoir_height, reinforcement } = plan.config,
    x = plan.dimensions.anchor_x;
  const placed = [
    { id: 'anchor', x: 0, z: 0 },
    { id: 'base', x, z: 22 + gap },
  ];
  for (let i = 0; i < section_count; i++) {
    const z = soil_height + i * section_length + (i + 2) * gap;
    placed.push({ id: 'section', x, z });
    if (reinforcement) placed.push({ id: 'rod_guide', x, z: z + section_length + 18 - 3.85 });
  }
  const top = soil_height + section_count * section_length + (section_count + 2) * gap;
  placed.push({ id: 'reservoir', x, z: top });
  placed.push({ id: 'lid', x, z: top + reservoir_height + 2.4 + gap, flipped: true });
  return placed;
}
