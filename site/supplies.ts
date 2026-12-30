// SPDX-License-Identifier: MIT

import { BASE_WALL, MEDIA, mixFor, pebblesFit, stonesFit } from './growing.ts';
import { asMeasured, stickLength, wickLength } from './how-to.ts';
import { type Config, DEFAULT, normalize, type PartId, type Plan, referencePlan } from './model.ts';
import { PLASTIC, WHICH_PLASTIC } from './plastic.ts';

export const AMAZON_TAG: string = '';
export const amazon = (search: string, tag = AMAZON_TAG) =>
  `https://www.amazon.com/s?${new URLSearchParams({ k: search, ...(tag && { tag }) })}`;
export const disclosure = (tag = AMAZON_TAG) => (tag ? 'As an Amazon Associate I earn from qualifying purchases.' : '');

export interface Supply {
  name: string;
  amount: string;
  use: string;
  search: string;
}
const SECTION_WALL = 2.8;
const FOOT = 24;
const RIM = 20;
const area = (radius: number) => Math.PI * radius ** 2;
const litres = (mm3: number, step: number) => {
  const amount = Math.ceil(mm3 / 1e6 / step) * step;
  return `About ${Number(amount.toFixed(1))} ${amount === 1 ? 'litre' : 'litres'}`;
};
const inches = (mm: number) => `${Number((mm / 25.4).toFixed(2))} inch`;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function supplies(plan: Plan): Supply[] {
  const { config } = plan,
    { pole_d, pot_bottom_d, soil_height, section_length, rod_d, reinforcement } = config,
    has = (part: PartId) => plan.parts.some(({ id }) => id === part),
    whole = has('anchor'),
    added = plan.parts.find(({ id }) => id === 'section')?.qty ?? 0,
    stick = reinforcement ? area(rod_d / 2) : 0,
    tube = (area(pole_d / 2 - BASE_WALL) - stick) * (soil_height - FOOT - RIM),
    inside = (area(pole_d / 2 - SECTION_WALL) - stick) * section_length * added,
    pot = (area(pot_bottom_d / 2) - area(pole_d / 2)) * soil_height,
    pebbles = pebblesFit(config),
    { parts, bagged } = mixFor(config.leaf_shape),
    shares = parts.reduce((sum, [, share]) => sum + share, 0);
  const when = (needed: boolean, ...things: Supply[]) => (needed ? things : []);
  return [
    ...when(
      whole,
      {
        name: 'Pot with a hole in the bottom',
        amount: 'Only if you have none yet',
        use: 'Get it before you print, because the pole is made to measure. A heavy one stands best.',
        search: 'heavy ceramic plant pot with drainage hole',
      },
      ...parts.map(([id, share]) => ({
        name: capital(MEDIA[id].name),
        amount: litres((pot * share) / shares, 0.5),
        use: 'For the potting mix. A pot that gets wider at the top needs more.',
        search: MEDIA[id].search,
      })),
      ...when(bagged, {
        name: 'Ready-made chunky mix',
        amount: litres(pot, 0.5),
        use: 'Instead of mixing it yourself. Look for bark and perlite you can see.',
        search: 'chunky aroid potting mix',
      }),
      ...when(stonesFit(plan), {
        name: 'Heavy stones',
        amount: '2 to 4 cm, one layer on the foot',
        use: 'They hold the foot down, so the pole stands steadier.',
        search: 'natural river rocks for plants 1 to 2 inch',
      }),
      ...when(pebbles, {
        name: 'Clay pebbles (LECA)',
        amount: `${litres(tube, 0.1)}, 8 to 16 mm`,
        use: 'For the buried tube.',
        search: 'LECA clay pebbles 8-16mm',
      }),
    ),
    {
      name: `${parts.some(([id]) => id === 'sphagnum') && whole ? 'More sphagnum' : 'Sphagnum'} moss`,
      amount: `${litres(inside + (whole && !pebbles ? tube : 0), 0.1)} when it is damp`,
      use: whole && !pebbles ? 'For the buried tube and the climbing sections.' : 'For the climbing sections.',
      search: MEDIA.sphagnum.search,
    },
    ...when(reinforcement && (whole || added > 0), {
      name: 'Straight stick',
      amount: `${asMeasured(rod_d)} cm thick, ${(stickLength(config) / 10).toFixed(1)} cm long`,
      use: 'It stands inside the pole. Measure it before you print, and cut it to length.',
      search: `round wooden dowel rod ${inches(rod_d)}`,
    }),
    {
      name: 'Cord for the wick',
      amount: `About ${wickLength(config)} cm, 3 to 4 mm thick`,
      use: 'Braided nylon or polyester. It brings the water from the tank to the moss.',
      search: 'braided nylon cord 3mm',
    },
    {
      name: 'Soft plant ties',
      amount: '',
      use: 'To hold the stem until the roots do.',
      search: 'soft plant ties',
    },
    {
      name: 'Plastic for the printer',
      amount: '',
      use: `${PLASTIC} ${WHICH_PLASTIC} Use the same for every piece.`,
      search: 'PETG filament 1.75mm',
    },
  ];
}

export const shoppingLink = (config: Config) =>
  `./supplies.html?${new URLSearchParams(Object.entries(config).map(([key, value]) => [key, String(value)]))}`;
const ANY_PRINTER = { bed_x: 500, bed_y: 500, bed_z: 500 };
const fromText = (text: string) => (text === 'true' || text === 'false' ? text === 'true' : Number(text));
export function designFrom(search: string): Config {
  try {
    const config = normalize(
      Object.fromEntries([...new URLSearchParams(search)].map(([key, value]) => [key, fromText(value)])),
    );
    return referencePlan({ ...config, ...ANY_PRINTER }).errors.length ? DEFAULT : config;
  } catch {
    return DEFAULT;
  }
}
