// SPDX-License-Identifier: MIT
import type { MixId } from '../growing.ts';
import { keysOf } from '../typed.ts';
import { randomFrom } from './random.ts';

export const TALLEST = 225;
const HUGE_AT = 110;

interface Outline {
  cuts?: number;
  holes?: number;
  colors?: Colors;
}
export type Colors = [light: string, middle: string, dark: string];
export type Heart = Outline & { blade: 'heart'; wide: number; lobe: number };
export type Lance = Outline & { blade: 'lance'; wide: number };
export type Fingers = Outline & { blade: 'fingers'; pairs: number; thick: number; reach: number; sweep: number };
export type LeafLook = Heart | Lance | Fingers;
export type Age = 0 | 1 | 2;
export interface Species {
  leaf: number;
  name: string;
  latin: string;
  story: string;
  mix: MixId;
  colors: Colors;
  vein: string;
  ages: [young: LeafLook, grown: LeafLook, old: LeafLook];
  size: [least: number, most: number];
  wide: number;
  stalk: number;
  rise?: number;
  droop?: number;
  rough?: number;
  sheen?: number;
  under?: string;
  pattern?: 'gold' | 'halo';
  stem: { color: string; radius: number; stalk?: string };
}
export interface Bud {
  y: number;
  turn: number;
  size: number;
  age: Age;
  phase: number;
  roll: number;
  grown: number;
  speed: number;
}

const species = <K extends string>(all: Record<K, Species>): Readonly<Record<K, Species>> => Object.freeze(all);
export const SPECIES = species({
  monstera: {
    leaf: 1,
    name: 'Monstera',
    latin: 'Monstera deliciosa',
    story: 'Young leaves are whole. The higher it climbs, the bigger and more split they get.',
    mix: 'chunky',
    colors: ['#4a9a41', '#23692f', '#0f4423'],
    vein: '#9fd078',
    ages: [
      { blade: 'heart', wide: 196, lobe: 62 },
      { blade: 'heart', wide: 224, lobe: 84, cuts: 3, holes: 0 },
      { blade: 'heart', wide: 238, lobe: 92, cuts: 5, holes: 4 },
    ],
    size: [8, 38],
    wide: 1,
    stalk: 0.55,
    stem: { color: '#5d8a3e', radius: 0.42 },
  },
  phlebodium: {
    leaf: 2,
    name: 'Blue star fern',
    latin: 'Phlebodium aureum',
    story: 'A golden, furry rhizome creeps up the pole and sends out blue-green fronds.',
    mix: 'ferny',
    colors: ['#8cc0b4', '#5b9a97', '#3a7378'],
    vein: '#c4e0cf',
    ages: [
      { blade: 'fingers', pairs: 1, thick: 118, reach: 150, sweep: 66 },
      { blade: 'fingers', pairs: 3, thick: 92, reach: 196, sweep: 74 },
      { blade: 'fingers', pairs: 5, thick: 72, reach: 232, sweep: 70 },
    ],
    size: [16, 36],
    wide: 0.92,
    stalk: 0.32,
    rise: 1.2,
    droop: 0.5,
    stem: { color: '#b98a3e', radius: 0.75 },
  },
  decursiva: {
    leaf: 3,
    name: 'Dragon tail',
    latin: 'Rhaphidophora decursiva',
    story: 'It starts with plain narrow leaves and ends with long ones, cut like a feather.',
    mix: 'barky',
    colors: ['#5aa64a', '#2c7a37', '#14502a'],
    vein: '#a9d987',
    ages: [
      { blade: 'lance', wide: 150 },
      { blade: 'fingers', pairs: 5, thick: 88, reach: 210, sweep: 84 },
      { blade: 'fingers', pairs: 10, thick: 45, reach: 238, sweep: 88 },
    ],
    size: [9, 40],
    wide: 0.8,
    stalk: 0.45,
    stem: { color: '#5b8c42', radius: 0.4 },
  },
  siltepecana: {
    leaf: 4,
    name: 'Silver monstera',
    latin: 'Monstera siltepecana',
    story: 'Silver leaves with dark veins. Higher up they turn greener and get holes.',
    mix: 'chunky',
    colors: ['#c3d6cb', '#9dbbad', '#6f9685'],
    vein: '#2f5f4a',
    pattern: 'halo',
    ages: [
      { blade: 'lance', wide: 196 },
      { blade: 'lance', wide: 212 },
      { blade: 'lance', wide: 226, holes: 4, colors: ['#8fb59b', '#5d8f72', '#3c6b52'] },
    ],
    size: [7, 22],
    wide: 0.78,
    stalk: 0.45,
    stem: { color: '#7d9a74', radius: 0.28 },
  },
  pothos: {
    leaf: 5,
    name: 'Golden pothos',
    latin: 'Epipremnum aureum',
    story: 'The little hearts from the windowsill turn into giant golden ones once they climb.',
    mix: 'gritty',
    colors: ['#7cbf45', '#4c9a35', '#2c7430'],
    vein: '#cfe88a',
    pattern: 'gold',
    ages: [
      { blade: 'heart', wide: 206, lobe: 58 },
      { blade: 'heart', wide: 224, lobe: 70 },
      { blade: 'heart', wide: 234, lobe: 78, cuts: 2, holes: 0 },
    ],
    size: [7, 33],
    wide: 0.9,
    stalk: 0.5,
    stem: { color: '#8fae4a', radius: 0.38 },
  },
  giganteum: {
    leaf: 6,
    name: 'Elephant ear philodendron',
    latin: 'Philodendron giganteum',
    story: 'Huge glossy hearts. Give it a tall pole and the top leaves get enormous.',
    mix: 'chunky',
    colors: ['#6cc04c', '#3a9440', '#1d6a33'],
    vein: '#d3efa6',
    ages: [
      { blade: 'heart', wide: 214, lobe: 88 },
      { blade: 'heart', wide: 234, lobe: 104 },
      { blade: 'heart', wide: 246, lobe: 112 },
    ],
    size: [10, 50],
    wide: 1.05,
    stalk: 0.5,
    stem: { color: '#6a9a48', radius: 0.62 },
  },
  verrucosum: {
    leaf: 7,
    name: 'Verrucosum',
    latin: 'Philodendron verrucosum',
    story: 'Dark velvet hearts with glowing veins, on fuzzy red stalks. Peek underneath: wine red.',
    mix: 'airy',
    colors: ['#2f6b38', '#143f26', '#08261a'],
    vein: '#cdeb9a',
    pattern: 'halo',
    under: '#8c1f45',
    ages: [
      { blade: 'heart', wide: 210, lobe: 84 },
      { blade: 'heart', wide: 226, lobe: 100 },
      { blade: 'heart', wide: 238, lobe: 110 },
    ],
    size: [9, 38],
    wide: 0.98,
    stalk: 0.55,
    rough: 0.85,
    sheen: 0.08,
    stem: { color: '#7a6a3c', radius: 0.4, stalk: '#a8443a' },
  },
});

export type SpeciesId = keyof typeof SPECIES;
export const PLANTS = keysOf(SPECIES);
export const isSpecies = (id: string | null | undefined): id is SpeciesId => PLANTS.some((known) => known === id);

const maturity = (y: number) => Math.min(1, y / HUGE_AT) ** 0.75;

export function budsOf(id: SpeciesId): Bud[] {
  const { size } = SPECIES[id],
    random = randomFrom(29),
    buds: Bud[] = [];
  for (let y = 5; y < TALLEST - 5; y += 3.4 + maturity(y) * 6.2) {
    const grown = maturity(y);
    buds.push({
      y: y + random(),
      turn: (buds.length % 2 ? 1 : -1) * (0.95 + random() * 0.85),
      size: (size[0] + (size[1] - size[0]) * grown) * (0.9 + random() * 0.2),
      age: grown < 0.18 ? 0 : grown < 0.35 ? 1 : 2,
      phase: random() * 6.283,
      roll: random() * 0.7 - 0.35,
      grown: 0,
      speed: 0,
    });
  }
  return buds;
}
