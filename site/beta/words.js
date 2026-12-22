// SPDX-License-Identifier: MIT
export const PART_NAMES = Object.freeze({
  anchor: 'Foot',
  base: 'Buried tube',
  section: 'Climbing section',
  reservoir: 'Water tank',
  lid: 'Lid',
  rod_guide: 'Stick guide',
  test_male: 'Test ring, inside',
  test_female: 'Test ring, outside',
});

export const cm = (mm) => `${(mm / 10).toFixed(1)} cm`;
const atLeast = (text) => (Math.ceil(Number(text.match(/at least ([\d.]+)/)[1])) / 10).toFixed(1);

const ERRORS = [
  [/^Anchor\/pole/, () => 'Any further and the pole would touch the side of the pot.'],
  [/^Rod is too large/, () => 'That stick is too thick for this pole.'],
  [/^Soil depth/, (text) => `The soil has to be at least ${atLeast(text)} cm deep to hold the pole.`],
  [/^Reservoir height/, (text) => `The water tank has to be at least ${atLeast(text)} cm tall.`],
  [/^Section length/, (text) => `A section has to be at least ${atLeast(text)} cm long.`],
  [
    /exceeds the printer envelope/,
    () => 'That is as big as your printer can make it. You can pick another printer in step 3.',
  ],
];
export const plainError = (text) =>
  ERRORS.find(([pattern]) => pattern.test(text))?.[1](text) ?? 'That is as far as it goes.';

const WARNINGS = [
  [/^Verify the pot opening/, ''],
  [/^Tall wet/, 'A pole this tall gets heavy when wet, and nobody has tested one yet.'],
  [/^Little XY margin/, 'One part nearly fills the plate of your printer.'],
  [/^Poles under/, 'A pole this thin is only for test prints. It is not made to hold a plant.'],
  [/^The openings/, 'The openings are too small for roots, so this one is only for test prints.'],
];
export const plainWarnings = ({ warnings }) =>
  warnings.map((text) => WARNINGS.find(([pattern]) => pattern.test(text))?.[1] ?? text).filter(Boolean);

export const PRINTERS = Object.freeze({
  'Bambu Lab A1 mini': [180, 180, 180],
  'Bambu Lab A1, P1S or X1': [256, 256, 256],
  'Creality Ender-3 V3 SE': [220, 220, 250],
  'Prusa MINI+': [180, 180, 180],
  'Prusa MK4S': [250, 210, 220],
});
