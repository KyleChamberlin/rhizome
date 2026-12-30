// SPDX-License-Identifier: MIT
import { PLANTS, SPECIES } from './beta/species.ts';
import type { Config, Plan } from './model.ts';

interface Medium {
  name: string;
  search: string;
}
const media = <K extends string>(all: Record<K, Medium>): Readonly<Record<K, Medium>> => Object.freeze(all);
export const MEDIA = media({
  bark: { name: 'orchid bark', search: 'medium orchid bark potting medium' },
  perlite: { name: 'perlite', search: 'coarse perlite for plants' },
  coir: { name: 'coco coir', search: 'coco coir for potting plants' },
  sphagnum: { name: 'sphagnum moss', search: 'long fiber sphagnum moss' },
  charcoal: { name: 'horticultural charcoal', search: 'horticultural charcoal for potting mix' },
  potting: { name: 'houseplant potting mix', search: 'indoor houseplant potting mix' },
  acid: { name: 'potting mix for acid-loving plants', search: 'potting mix for acid loving plants' },
  grit: { name: 'horticultural grit', search: 'horticultural grit for potting' },
});
export type MediumId = keyof typeof MEDIA;

export interface Mix {
  parts: [first: [MediumId, number], ...others: [MediumId, number][]];
  bagged: boolean;
  source: { name: string; url: string };
}
const mixes = <K extends string>(all: Record<K, Mix>): Readonly<Record<K, Mix>> => Object.freeze(all);
export const MIXES = mixes({
  chunky: {
    parts: [
      ['bark', 1],
      ['perlite', 1],
      ['coir', 1],
    ],
    bagged: true,
    source: {
      name: 'the Cornell mix for plants that grow on trees, with coarser bark, and coir instead of peat',
      url: 'https://hgic.clemson.edu/factsheet/indoor-plants-soil-mixes/',
    },
  },
  airy: {
    parts: [
      ['bark', 1],
      ['perlite', 1],
      ['charcoal', 1],
      ['sphagnum', 1],
    ],
    bagged: true,
    source: {
      name: 'Viriar, a grower of rare aroids',
      url: 'https://www.viriar.com/blogs/aroid-encyclopedia/philodendron-verrucosum',
    },
  },
  barky: {
    parts: [
      ['potting', 2],
      ['bark', 2],
      ['perlite', 1],
    ],
    bagged: true,
    source: {
      name: 'Folia Collective, a plant shop',
      url: 'https://foliacollective.com/blogs/plant-care/plant-know-how-rhaphidophora-decursiva/',
    },
  },
  gritty: {
    parts: [
      ['potting', 3],
      ['grit', 1],
      ['bark', 1],
    ],
    bagged: true,
    source: {
      name: 'the Royal Horticultural Society',
      url: 'https://www.rhs.org.uk/plants/epipremnum/growing-guide',
    },
  },
  ferny: {
    parts: [
      ['acid', 2],
      ['perlite', 1],
      ['bark', 1],
    ],
    bagged: false,
    source: {
      name: 'the Royal Horticultural Society',
      url: 'https://www.rhs.org.uk/plants/epiphytic-ferns/how-to-grow-epiphytic-ferns',
    },
  },
});
export type MixId = keyof typeof MIXES;

export const plantOf = (leaf_shape: number) => PLANTS.find((id) => SPECIES[id].leaf === leaf_shape);
export const mixFor = (leaf_shape: number): Mix => {
  const plant = plantOf(leaf_shape);
  return MIXES[plant ? SPECIES[plant].mix : 'chunky'];
};
const and = (words: string[]) => `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
export function recipe({ parts }: Mix) {
  if (parts.every(([, share]) => share === 1)) return `equal parts of ${and(parts.map(([id]) => MEDIA[id].name))}`;
  return and(parts.map(([id, share]) => `${share} ${share === 1 ? 'part' : 'parts'} ${MEDIA[id].name}`));
}
export const liking = (leaf_shape: number) => {
  const plant = plantOf(leaf_shape);
  return `${plant ? `${SPECIES[plant].name} likes` : 'Most climbers like'} ${recipe(mixFor(leaf_shape))}`;
};

export const BASE_WALL = 3.8;
const PEBBLE = 16;
const ROUNDING = 0.1;
const STONES_NEED = 40;
export const pebblesFit = ({ pole_d, rod_d, reinforcement }: Config) =>
  !reinforcement || pole_d / 2 - BASE_WALL - rod_d / 2 >= PEBBLE - ROUNDING;
export const stonesFit = ({ config, dimensions }: Plan) =>
  config.pot_bottom_d / 2 + dimensions.anchor_x - config.pole_d / 2 >= STONES_NEED;
