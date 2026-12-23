// SPDX-License-Identifier: MIT
import type { Part, PartId } from './model.ts';

export interface PrintSettings {
  walls: number;
  infill: number;
  brim: number;
  bottom?: number;
}
export type Corner = [left: number, front: number, right: number, back: number];
export interface Area {
  width: number;
  depth: number;
  avoid?: Corner | undefined;
}
export interface Item {
  id: PartId;
  x: number;
  y: number;
  r: number;
}
export interface Plate {
  name: string;
  items: Item[];
}

const BRIM = 5;
const GAP = 4;
const EDGE = 5;
const GRID = 2;
const TALL_ON_ONE_PLATE = 4;

export const HOW_TO_PRINT: Readonly<Record<PartId, PrintSettings>> = Object.freeze({
  test_female: { walls: 5, infill: 40, brim: 0 },
  test_male: { walls: 5, infill: 40, brim: 0 },
  anchor: { walls: 6, infill: 40, brim: 0 },
  lid: { walls: 4, infill: 25, brim: 0 },
  rod_guide: { walls: 5, infill: 40, brim: 0 },
  base: { walls: 6, infill: 40, brim: BRIM },
  section: { walls: 5, infill: 40, brim: BRIM },
  reservoir: { walls: 6, infill: 40, brim: BRIM, bottom: 6 },
});

const ROUNDS: { name: string; ids: PartId[]; most: number }[] = [
  { name: 'Test rings, print first', ids: ['test_female', 'test_male'], most: Infinity },
  { name: 'Foot and small pieces', ids: ['anchor', 'rod_guide', 'lid'], most: Infinity },
  { name: 'Tubes and water tank', ids: ['base', 'section', 'reservoir'], most: TALL_ON_ONE_PLATE },
];

const reach = ({ id, size }: Part) => Math.max(size[0], size[1]) / 2 + HOW_TO_PRINT[id].brim;
const clearOf = ([left, front, right, back]: Corner, x: number, y: number, r: number) =>
  Math.hypot(x - Math.min(right, Math.max(left, x)), y - Math.min(back, Math.max(front, y))) >= r;

function findPlace(items: Item[], part: Part, { width, depth, avoid }: Area) {
  const r = reach(part),
    edge = Math.min(EDGE, width / 2 - r, depth / 2 - r);
  if (edge < 0) return null;
  const free = (x: number, y: number) =>
    (!avoid || clearOf(avoid, x, y, r)) &&
    items.every((other) => Math.hypot(x - other.x, y - other.y) >= r + other.r + GAP);
  const [low, right, back] = [r + edge, width - r - edge, depth - r - edge];
  for (let y = low; y <= back + 1e-6; y += GRID)
    for (let x = low; x <= right + 1e-6; x += GRID) if (free(x, y)) return { x, y, r };
  return null;
}

function centre(items: Item[], { width, depth, avoid }: Area) {
  const shift = (key: 'x' | 'y', room: number) => {
      const low = Math.min(...items.map((item) => item[key] - item.r)),
        high = Math.max(...items.map((item) => item[key] + item.r));
      return room / 2 - (low + high) / 2;
    },
    [dx, dy] = [shift('x', width), shift('y', depth)],
    moved = items.map((item) => ({ ...item, x: item.x + dx, y: item.y + dy }));
  return !avoid || moved.every(({ x, y, r }) => clearOf(avoid, x, y, r)) ? moved : items;
}

export function layPlates(parts: Part[], bed: Area) {
  const plates: Plate[] = [];
  for (const { name, ids, most } of ROUNDS) {
    const copies = ids
      .flatMap((id) => parts.filter((part) => part.id === id))
      .flatMap((part) => Array.from({ length: part.qty }, () => part));
    const round: Plate[] = [];
    for (const part of copies) {
      let plate = round.find(({ items }) => items.length < most && findPlace(items, part, bed));
      if (!plate) {
        plate = { name, items: [] };
        round.push(plate);
      }
      const place = findPlace(plate.items, part, bed);
      if (!place) return null;
      plate.items.push({ id: part.id, ...place });
    }
    plates.push(...round.map((plate) => ({ ...plate, items: centre(plate.items, bed) })));
  }
  return plates;
}
