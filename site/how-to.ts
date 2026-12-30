// SPDX-License-Identifier: MIT
import { liking, pebblesFit, stonesFit } from './growing.ts';
import type { Config, PartId, Plan } from './model.ts';

export type StepId =
  | 'rings'
  | 'off'
  | 'longer'
  | 'foot'
  | 'tube'
  | 'stick'
  | 'stones'
  | 'filling'
  | 'soil'
  | 'section'
  | 'moss'
  | 'guide'
  | 'again'
  | 'wick'
  | 'glass'
  | 'tank'
  | 'water'
  | 'tie'
  | 'climb';
export interface Step {
  id: StepId;
  title: string;
  text: string;
}

const cm = (mm: number) => (mm / 10).toFixed(1);
export const asMeasured = (mm: number) => String(Number((mm / 10).toFixed(2)));
export const stickLength = ({ soil_height, section_count, section_length }: Config) =>
  soil_height + section_count * section_length - 6;
export const wickLength = ({ reservoir_height, pole_d }: Config) =>
  Math.ceil((reservoir_height * 2 + pole_d * 0.3) / 10);

const newSections = ({ parts }: Plan) => parts.find(({ id }) => id === 'section')?.qty ?? 0;
export const standingSections = (plan: Plan) =>
  plan.parts.some(({ id }) => id === 'anchor') ? 0 : plan.config.section_count - newSections(plan);

const WORDS: Record<StepId, (plan: Plan) => [title: string, text: string]> = {
  rings: () => [
    'Try the lock',
    'Take the two test rings. Lay the smooth one down with its small marks up. Hold the other one above it, narrow end down, with its mark over the short mark. Push them together and turn the upper ring clockwise until it clicks. It gets a little tighter just before the click, and then nothing should wobble. All pieces go together like this, always with the narrow end down. If the rings do not, stop here and print nothing else yet.',
  ],
  off: () => [
    'Take off the tank',
    'Take off the lid and pour out the water. Hold the pole with one hand, turn the tank anticlockwise and lift it off.',
  ],
  longer: ({ config }) => [
    'Put in a longer stick',
    `The new stick has to be ${cm(stickLength(config))} cm long. Pull out the old one and push in the new one until it stands on the foot. If roots hold the old stick, do not force it. Nobody has tried yet how well a taller pole stands without a longer stick.`,
  ],
  foot: ({ config }) => [
    'Lay the foot in the pot',
    `Flat side down, ${config.anchor_d_override ? 'in the middle of the floor. It is smaller than the floor, so that it fits through the opening.' : 'on the floor of the empty pot, with the open ring up.'} The pot needs a hole in the bottom, so that water can get out.`,
  ],
  tube: () => [
    'Click in the buried tube',
    'Narrow end down. Push it into the ring of the foot and turn it clockwise until it clicks. In a narrow pot it is easier to do this first and put both in together.',
  ],
  stick: ({ config }) => [
    'Put in the stick',
    `Cut a straight stick of ${asMeasured(config.rod_d)} cm thick so that it is ${cm(stickLength(config))} cm long. Varnish it if it is bare wood, because it stays damp. Push it down through the tube until it stands between the four posts of the foot.`,
  ],
  stones: () => [
    'Weigh down the foot',
    'Lay heavy stones on the foot, all around the tube. The more weight lies on it, the steadier the pole stands. Rinse them first, and take stones of 2 to 4 cm, so that they do not block the small holes. One layer is enough, because the roots need the rest of the room. Lava rock or other coarse pieces help too, but weigh less.',
  ],
  filling: ({ config }) =>
    pebblesFit(config)
      ? [
          'Fill the tube with clay pebbles',
          `Take clay pebbles, also called LECA, of 8 to 16 mm. Rinse them until the water stays clear, and let them soak. ${config.reinforcement ? 'Pour' : 'First put a small handful of moss in the tube, so that no pebble falls through. Then pour'} them in, up to 2 cm below the rim. They let water through and carry the moss above them. Damp moss, pushed in loosely, works too.`,
        ]
      : [
          'Put moss in the tube',
          'There is too little room beside the stick for clay pebbles, so use sphagnum moss. Soak it in water and squeeze it, so that it is damp but no longer drips. Push it into the tube loosely, up to 2 cm below the rim. It carries the moss above it.',
        ],
  soil: ({ config }) => [
    'Add the mix and your plant',
    `Use a chunky mix that lets air reach the roots, not plain potting soil. ${liking(config.leaf_shape)}, measured with the same cup. Fill the pot with it to 1 cm below the rim of the tube. Keep the inside of the rim clean, because the next piece clicks in there. Set your plant close to the pole, ${config.anchor_bias ? 'on the side of the middle of the pot' : 'in front of the marks'}.`,
  ],
  section: ({ config, parts }) => [
    parts.some(({ id }) => id === 'anchor') ? 'Click in the first section' : 'Click in the new section',
    `Narrow end down, so that water runs into the piece below and the leaves hang the right way. ${config.reinforcement ? 'Slide it over the stick, push' : 'Push'} it down and turn it clockwise until it clicks.`,
  ],
  moss: () => [
    'Fill it with damp moss',
    'Soak sphagnum moss in water and squeeze it, so that it is damp but no longer drips. Push it in from above, up to 2 cm below the rim. Not too tight, so that water and roots can get through. Keep the inside of the rim clean.',
  ],
  guide: () => [
    'Drop in the stick guide',
    'Slide the small wheel over the stick, flat side up, and let it drop to the bottom of the section. If it gets stuck, push it down with the handle of a spoon. It keeps the stick in the middle.',
  ],
  again: (plan) => {
    const more = newSections(plan) - 1;
    return [
      more === 1 ? 'Do the same once more' : `Do the same ${more} more times`,
      `${plan.config.reinforcement ? 'Section, stick guide, moss.' : 'Section, then moss.'} Listen for the click each time.`,
    ];
  },
  wick: ({ config }) => [
    'Hang the wick in the tank',
    `Take about ${wickLength(config)} cm of braided nylon or polyester cord, 3 to 4 mm thick. Wash it, and leave it wet. Push one end down through the chimney in the middle of the tank until it hangs out below. The other end lies on the bottom of the tank.`,
  ],
  glass: () => [
    'Try it over a glass',
    'Stand the tank on a glass, fill it to just below the top of the chimney and look again after an hour. The water should come in slow drops. Too fast? Take a thinner cord. Nothing at all? Try another cord. Nobody has measured this yet, so trust your glass. Look for leaks too.',
  ],
  tank: () => [
    'Click in the water tank',
    'Pour out the water. Lay a little damp moss in the top of the pole, so that the wick has something to lie on. Then push the narrow end of the tank in and turn it clockwise until it clicks.',
  ],
  water: ({ dimensions }) => [
    'Fill the tank',
    `Pour in about ${Math.round(dimensions.usable_ml)} ml of water, to just below the top of the chimney. A little too much does no harm, it runs into the moss. Then put on the lid.`,
  ],
  tie: () => [
    'Tie your plant to the pole',
    'Use soft ties and leave room for the stem to grow. Lead the air roots to the openings, but do not push them in.',
  ],
  climb: () => [
    'Let it climb',
    'Feel the moss and look into the tank every few days, until you know how fast yours drinks. If the moss stays dry, hang a second wick next to the first.',
  ],
};

export function howTo(plan: Plan): Step[] {
  const { reinforcement } = plan.config,
    has = (part: PartId) => plan.parts.some(({ id }) => id === part),
    more = newSections(plan);
  const when = (needed: boolean, ...ids: StepId[]) => (needed ? ids : []);
  const ids: StepId[] = [
    ...when(
      has('anchor'),
      'rings',
      'foot',
      'tube',
      ...when(reinforcement, 'stick'),
      ...when(stonesFit(plan), 'stones'),
      'filling',
      'soil',
    ),
    ...when(!has('anchor'), 'off', ...when(more > 0 && reinforcement, 'longer')),
    ...when(more > 0, 'section', ...when(reinforcement, 'guide'), 'moss', ...when(more > 1, 'again')),
    'wick',
    ...when(has('reservoir'), 'glass'),
    'tank',
    'water',
    ...when(has('anchor'), 'tie'),
    'climb',
  ];
  return ids.map((id) => {
    const [title, text] = WORDS[id](plan);
    return { id, title, text };
  });
}
