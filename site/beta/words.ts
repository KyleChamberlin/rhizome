// SPDX-License-Identifier: MIT
import type { PartId, Plan, Size } from '../model.ts';
import { sure } from '../typed.ts';

export const PART_NAMES: Readonly<Record<PartId, string>> = Object.freeze({
  anchor: 'Foot',
  base: 'Buried tube',
  section: 'Climbing section',
  reservoir: 'Water tank',
  lid: 'Lid',
  rod_guide: 'Stick guide',
  test_male: 'Test ring, inside',
  test_female: 'Test ring, outside',
});

export const cm = (mm: number) => `${(mm / 10).toFixed(1)} cm`;
const atLeast = (text: string) =>
  (Math.ceil(Number(sure(text.match(/at least ([\d.]+)/)?.[1], 'A limit'))) / 10).toFixed(1);

export const footing = ({ dimensions: { anchor_d } }: Plan, opening: number) =>
  anchor_d > opening
    ? `The foot is ${cm(anchor_d)} across and does not fit through the opening of your pot. Change the opening, and the foot is made to fit.`
    : `The foot will be ${cm(anchor_d)} across and fits through the opening of your pot.`;
export const standing = ({ config, dimensions: { anchor_x } }: Plan, opening: number) => {
  const narrowest = Math.min(config.pot_bottom_d, opening),
    room = Math.floor(narrowest / 2 - anchor_x - config.pole_d / 2 + 1e-6) / 10;
  if (!config.anchor_bias) return 'The pole stands in the middle.';
  if (anchor_x < 1) return 'This pot is so narrow that the pole can only stand in the middle.';
  return `The pole stands near the edge and stays at least ${room.toFixed(1)} cm clear of the wall and the lip.`;
};

const ERRORS: [pattern: RegExp, words: (text: string) => string][] = [
  [/^Anchor\/pole/, () => 'Any further and the pole would touch the side of the pot.'],
  [/^Rod is too large/, () => 'That stick is too thick for this pole.'],
  [/^Soil depth/, (text) => `The soil has to be at least ${atLeast(text)} cm deep to hold the pole.`],
  [/^Reservoir height/, (text) => `The water tank has to be at least ${atLeast(text)} cm tall.`],
  [/^Section length/, (text) => `A section has to be at least ${atLeast(text)} cm long.`],
  [
    /exceeds the printer envelope/,
    () => 'That is as big as your printer can make it. You can choose another printer under “3D printer”.',
  ],
];
export const plainError = (text: string) =>
  ERRORS.find(([pattern]) => pattern.test(text))?.[1](text) ?? 'That is as far as it goes.';

const WARNINGS: [pattern: RegExp, words: string][] = [
  [/^Verify the pot opening/, ''],
  [/^Tall wet/, 'A pole this tall gets heavy when wet, and nobody has tested one yet.'],
  [/^Little XY margin/, 'One part nearly fills the plate of your printer.'],
  [/^Poles under/, 'A pole this thin is only for test prints. It is not made to hold a plant.'],
  [
    /^Less than 10%/,
    'Less than a tenth of the way round is open, so it is hard to root into this pole. Open it a little more, unless you want it like this.',
  ],
  [/^The openings/, 'The openings are too small for roots, so this one is only for test prints.'],
];
export const plainWarnings = ({ warnings }: Plan) =>
  warnings.map((text) => WARNINGS.find(([pattern]) => pattern.test(text))?.[1] ?? text).filter(Boolean);

export const plateWarning = (size: Size) =>
  `The pieces are sized for a printer that makes things up to ${size.map((mm) => mm / 10).join(' × ')} cm. Choose yours to be sure they fit.`;
