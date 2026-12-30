// SPDX-License-Identifier: MIT
import { PLASTIC, WHICH_PLASTIC } from './plastic.ts';
import type { Plate } from './plates.ts';
import { type KitFacts, LAYOUT, ORDER, ringPlates, STANDS, settings, some } from './print-guide.ts';
import { supplies } from './supplies.ts';

export const BRIEF = 'AGENTS.md';
const DESIGNER = 'https://kylechamberlin.github.io/rhizome/';
const mm = (value: number) => String(Number(value.toFixed(1)));
const row = (cells: (string | number)[]) => `| ${cells.join(' | ')} |`;

const plateText = ({ name, items }: Plate, i: number, names: KitFacts['names']) =>
  [
    `### Plate ${i + 1}: ${name}`,
    '',
    ...items.map(({ id, x, y }) => `- ${names[id]} (\`stl/${id}.stl\`), centre at x ${mm(x)}, y ${mm(y)}`),
  ].join('\n');

export function agentBrief({ plan, plates, area, names, printer, hasLayout, notes }: KitFacts) {
  const { pole_d, bed_z, lock_radial_gap, lock_squeeze, pot_bottom_d, soil_height } = plan.config,
    parts = plan.parts.toSorted((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id)),
    total = parts.reduce((sum, { qty }) => sum + qty, 0),
    rings = parts.some(({ id }) => id.startsWith('test_')),
    room = `${mm(area.width)} × ${mm(area.depth)} × ${mm(bed_z)} mm`,
    count = plates?.length ?? 0,
    apart = ringPlates(plates) > 1;
  const table = [
    row(['Piece', 'File', 'Copies', 'Size in mm', 'Which way up', 'Settings']),
    row(Array<string>(6).fill('---')),
    ...parts.map(({ id, qty, size }) =>
      row([names[id], `\`stl/${id}.stl\``, qty, size.map(mm).join(' × '), STANDS[id], settings(id)]),
    ),
  ];
  const start = hasLayout
    ? `**In OrcaSlicer:** open \`${LAYOUT}\` as a project. It already has the ${some(count, 'plate')} below, every copy in place and the
settings per piece. Do not arrange or orient it again. It names OrcaSlicer's own preset for the printer; if the user has
a preset of their own for it, ask which one they want. If the printer is missing in OrcaSlicer, it has to be added first.

**In any other program:** build the plates from the files in \`stl/\`. PrusaSlicer, Cura and others may open
\`${LAYOUT}\`, but do not count on them to keep its plates and settings. If the program has only one plate, save one
project per plate.`
    : `There is no ready-made project in this kit, because no printer with a known OrcaSlicer preset was chosen. Build the
plates from the files in \`stl/\`, in the program the user has.`;
  const layout = plates
    ? `Positions are in millimetres from the front left corner of a plate of ${mm(area.width)} × ${mm(area.depth)}, to the middle of the piece
seen from above (the middle of its bounding box, not the origin of the file). If the plate in the program is larger,
keep the layout together and centre it.

${plates.map((plate, i) => plateText(plate, i, names)).join('\n\n')}`
    : 'The pieces could not be arranged automatically on this printer. Use the rules below.';
  return `# Printing this moss pole

You are helping someone print the pieces in this folder. They may never have used a 3D printer. Use plain words, and the
names of the pieces from the table.

## What the user needs

${rings ? 'All pieces of one moss pole, a support for a climbing plant in a pot.' : 'New pieces for a moss pole they already have. Only what is new is in this kit.'} The pole is ${mm(pole_d)} mm thick. That is ${some(total, 'piece')} from
${some(parts.length, 'file')}.${notes.map((note) => ` ${note}`).join('')}

${table.join('\n')}

Made for a pot with a floor of ${mm(pot_bottom_d)} mm and ${mm(soil_height)} mm of soil.

Not printed, but needed:

${supplies(plan)
  .map(({ name, amount }) => `- ${name}${amount ? `: ${amount.charAt(0).toLowerCase()}${amount.slice(1)}` : ''}`)
  .join('\n')}

The same list is in \`print-manifest.json\`, for programs. \`Start here.html\` explains it to the user, with pictures.
It describes the printer below. If theirs is different, tell them to follow you for the plates.

## What the user wants

A layout that is ready to look at, in the program they use and for the printer they have: every copy on a plate, the
right way up, with the settings above.
**Stop there.** Slice, export or send something to the printer only when they ask for it.

Find out before you start, and ask only what you cannot see for yourself:

1. Which program do they use to prepare prints?
2. Which printer? ${printer ? `This kit was laid out for the ${printer}` : 'This kit was laid out for a printer of unknown make'}, with room for ${room}.
3. Which plastic? ${PLASTIC}
   ${WHICH_PLASTIC}
   All pieces need the same plastic. If they only have PLA, tell them this before you go on.

## How to lay it out

${start}

${layout}

### Rules for every program

- Import in millimetres, at 100%. **Never scale, mirror or cut a piece.** The joints stop fitting.
- The files already stand the right way up. Turn off automatic orientation. Turning around the upright axis is fine.
- The buried tube and the sections are printed the other way up than they stand in the pole. That is right: they are
  turned over when the pole is put together.
- Supports off, for every piece. The shapes are made to print without them.
- 0.4 mm nozzle, layers of 0.2 mm. Take temperatures and speeds from the presets of the printer and the plastic.
- Use the walls, infill and brim from the table per piece. If the program cannot do that, use the highest number of walls
  and the highest infill for the whole plate. A brim goes on the outside only, never inside a piece.
- Other programs use other names. Walls: wall loops, perimeters, wall line count. Infill: sparse infill density, fill
  density. Bottom layers: bottom shell layers, bottom solid layers.
- With another nozzle, or a smooth plate and PETG, ask the user before you go on. PETG can stick to a smooth plate so
  well that it damages it.
- These settings are starting points. Nobody has tested them yet.

### If the printer or its plate is different

Arrange the pieces again, by these rules:

- ${rings ? (apart ? 'The two test rings come first, on the first two plates.' : 'The two test rings are alone on the first plate.') : 'Flat pieces and tall pieces go on separate plates.'}
- ${rings ? 'Then the foot, lid and stick guides. Then the tubes and the water tank, at most four of them on a plate.' : 'At most four tubes or water tanks go on a plate.'}
- Leave at least 4 mm from brim to brim, or from piece to piece where there is no brim, and 5 mm to the edge if there is
  room. Some printers keep a corner free. The program shows it.
- Fewer tall pieces on a plate is safer: one that comes loose can spoil the others. It means more prints.
- If a piece does not fit, say so. Do not shrink it. The user can choose the printer in the designer and make a new kit:
  ${DESIGNER}

## Check before you say it is ready

- The number of copies of every piece matches the table, ${total} in total.
- Every piece lies on the plate, inside the printable area, with the distances above.
- The sizes in the program match the table.
- Supports are off, and nothing was scaled or turned over.
${rings ? `- The test rings are on ${apart ? 'the first two plates' : 'a plate of their own'}, and the user knows to print ${apart ? 'those' : 'that one'} first.\n` : ''}
Then tell the user what is on each plate, what you changed, and what you could not check.

## ${rings ? 'After the test rings' : 'Fit with the old pieces'}

${
  rings
    ? `The rings should go together by hand and click when turned. **If they do not, the user should print nothing else yet.**
If they are hard to push together, the radial gap has to be larger. It is ${lock_radial_gap} mm in this kit. If only the end of the
turn is too stiff, or they still wobble after the click, change the lock tightness, now ${lock_squeeze} mm: less is easier,
more is tighter. Never scale a piece instead. Change one of them by 0.05 mm at a time at ${DESIGNER} with the Beta switch
off, under "Organic surface & fit", and make a new kit. All pieces have to come from the same kit.`
    : `New pieces only fit pieces with the same pole thickness and the same lock. Use the same plastic, printer and settings as
last time. If they bind or wobble, do not scale anything. Compare those three first.`
}

This is a prototype. Do not promise that it holds a certain weight, or that the tank is watertight.
`;
}
