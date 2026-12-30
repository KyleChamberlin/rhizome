// SPDX-License-Identifier: MIT

import { howTo } from './how-to.ts';
import type { Part, PartId, Plan } from './model.ts';
import { PLASTIC, WHICH_PLASTIC } from './plastic.ts';
import { type Area, HOW_TO_PRINT, type Plate } from './plates.ts';
import { supplies } from './supplies.ts';
import { keysOf, sure } from './typed.ts';

export const GUIDE = 'Start here.html';
export const LAYOUT = 'rhizome.3mf';
export const STANDS: Readonly<Record<PartId, string>> = {
  test_female: 'The edge with the small grooves on the outside goes down.',
  test_male: 'Flat rim down, narrow ring up.',
  anchor: 'Flat plate down, open ring up.',
  base: 'Wide end down, narrow ring up.',
  section: 'Wide end down, narrow ring up.',
  reservoir: 'Narrow end down, the open top goes up.',
  lid: 'Smooth side down, rim up.',
  rod_guide: 'Wide side down.',
};
const JOB: Readonly<Record<PartId, string>> = {
  test_female: 'Shows whether the pieces will click together.',
  test_male: 'Shows whether the pieces will click together.',
  anchor: 'Lies on the floor of the pot and holds everything.',
  base: 'Stands in the soil. Turn it over when you put it in: narrow end down.',
  section: 'The part your plant climbs. Filled with moss. Turn it over when you put it in: narrow end down.',
  reservoir: 'Holds the water and lets it drip into the moss.',
  lid: 'Keeps dirt out of the water.',
  rod_guide: 'Keeps the stick in the middle. One at the bottom of each section.',
};
export const ORDER = keysOf(HOW_TO_PRINT);
export interface KitFacts {
  plan: Plan;
  plates: Plate[] | null;
  area: Area;
  names: Readonly<Record<PartId, string>>;
  printer: string;
  hasLayout: boolean;
  notes: string[];
}

const safe = (text: unknown) => String(text).replace(/[&<>"]/g, (sign) => `&#${sign.charCodeAt(0)};`);
const image = (bytes: Uint8Array) =>
  `data:image/png;base64,${btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))}`;
const cm = (mm: number) => (mm / 10).toFixed(1).replace(/\.0$/, '');
export const some = (count: number, thing: string) => `${count} ${thing}${count === 1 ? '' : 's'}`;
export const ringPlates = (plates: Plate[] | null) =>
  plates?.filter(({ items }) => items.some(({ id }) => id.startsWith('test_'))).length ?? 0;
const firstPlates = (plates: Plate[] | null) => {
  const slice = 'Choose plate 1, press “Slice plate” and print it';
  if (ringPlates(plates) > 1)
    return `The test rings are on plates 1 and 2. ${slice}, then plate 2. Try the rings before you go on.`;
  if (ringPlates(plates)) return `${slice}. Try the rings before you go on.`;
  return plates && plates.length > 1 ? `${slice}. Then do the next plate.` : `${slice}.`;
};

export const settings = (id: PartId) => {
  const { walls, infill, brim, bottom } = HOW_TO_PRINT[id];
  return `${walls} walls, ${infill}% infill, ${brim ? `${brim} mm brim on the outside` : 'no brim'}${bottom ? `, ${bottom} bottom layers` : ''}`;
};

const plateDrawing = (
  { name, items }: Plate,
  i: number,
  { width, depth }: Area,
  parts: Part[],
  names: KitFacts['names'],
) => {
  const drawn = items.map(({ id, x, y }) => {
    const { size } = sure(
        parts.find((part) => part.id === id),
        id,
      ),
      r = Math.max(size[0], size[1]) / 2;
    return `<circle cx="${x.toFixed(1)}" cy="${(depth - y).toFixed(1)}" r="${r.toFixed(1)}"/><text x="${x.toFixed(1)}" y="${(depth - y).toFixed(1)}">${ORDER.indexOf(id) + 1}</text>`;
  });
  const counted = new Map<PartId, number>();
  for (const { id } of items) counted.set(id, (counted.get(id) ?? 0) + 1);
  const words = [...counted].map(([id, count]) => `${count} × ${names[id]}`).join(', ');
  return `<figure><svg viewBox="-2 -2 ${width + 4} ${depth + 4}" role="img" aria-label="Plate ${i + 1}: ${safe(words)}"><rect width="${width}" height="${depth}" rx="8"/>${drawn.join('')}</svg><figcaption><b>Plate ${i + 1}. ${safe(name)}</b><br>${safe(words)}</figcaption></figure>`;
};

export function printGuide({
  plan,
  plates,
  area,
  names,
  pictures,
  printer,
  hasLayout,
  notes,
}: KitFacts & { pictures: Map<PartId, Uint8Array> }) {
  const parts = plan.parts.toSorted((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id)),
    total = parts.reduce((sum, { qty }) => sum + qty, 0),
    rings = parts.some(({ id }) => id.startsWith('test_')),
    room = `${cm(area.width)} × ${cm(area.depth)} cm`,
    count = plates?.length ?? 0;
  const rows = parts.map(
    ({ id, qty }) =>
      `<li><img src="${image(sure(pictures.get(id), id))}" alt="${safe(names[id])}, standing the way it is printed" width="150" height="150"><div><h3><span>${ORDER.indexOf(id) + 1}</span> ${safe(names[id])}</h3><p class="many">Print ${qty}</p><p>${JOB[id]}</p><p><b>Which way up:</b> ${STANDS[id]}</p><p class="small">${settings(id)}. File: stl/${id}.stl</p></div></li>`,
  );
  const withLayout = `<ol>
<li>Open OrcaSlicer. If you have never used it with your <b>${safe(printer)}</b>, add that printer first.</li>
<li>Open <b>${LAYOUT}</b> from this folder. If Orca asks, open it as a project.</li>
<li>You see ${some(count, 'plate')} with every piece in place. Check that Orca shows your printer. The layout is set to PETG, so choose your own plastic if it is another one.</li>
<li>${firstPlates(plates)}</li>
</ol>
<p>The layout file holds the pieces, the plates and how strong each piece should be. It is not sliced, so nothing prints before you say so.</p>`;
  const withoutLayout = `<ol>
<li>Open the program that prepares prints for your printer.</li>
<li>Add the files from the <b>stl</b> folder, as many of each as it says below.</li>
<li>${plates ? 'Arrange them as in the drawings, one plate after the other.' : 'Put as many on the plate as fit with 1.5 cm between them.'}</li>
</ol>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Print your moss pole</title>
<style>
body{margin:0;background:#fffaf0;color:#17301f;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:820px;margin:0 auto;padding:32px 24px 64px}
h1,h2,h3{font-family:Georgia,serif;line-height:1.1;margin:0}
h1{font-size:36px}h1 em{color:#c24a22}h2{font-size:26px;margin:40px 0 12px}h3{font-size:20px}
p{margin:8px 0}.small{font-size:14px;color:#4d6552}.many{font-weight:700}
.note{padding:12px 16px;border-radius:16px;background:#cfe6b4}
ol{padding-left:24px}ol li{margin:8px 0}
.pieces{list-style:none;padding:0}
.pieces li{display:flex;gap:16px;align-items:center;padding:16px 0;border-top:1px solid #cfe6b4;break-inside:avoid}
.pieces img{flex:none}.pieces p{margin:4px 0}
h3 span{display:inline-block;min-width:28px;line-height:28px;border-radius:99px;text-align:center;font:700 14px/28px system-ui;color:#fffaf0;background:#2f7a3f}
.plates{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
figure{margin:0;break-inside:avoid}figcaption{font-size:14px}
svg{display:block;width:100%;margin-bottom:8px}rect{fill:#17301f}circle{fill:#cfe6b4}
text{font:700 20px system-ui;text-anchor:middle;dominant-baseline:central;fill:#17301f}
</style>
</head>
<body><main>
<h1>Print your <em>moss pole</em></h1>
<p>${some(total, 'piece')} for a pole ${cm(plan.config.pole_d)} cm thick.${printer ? ` Laid out for your ${safe(printer)}.` : ` Laid out for a printer with a plate of ${room}.`}</p>
<p class="note">This is a prototype that nobody has tested with a plant yet.${rings ? ' <b>Print the two test rings first.</b> They should twist together by hand and click. If they do not, print nothing else yet.' : ' Use the same plastic and printer as last time if you can, so the new pieces click in just like the old ones.'}</p>
${notes.map((note) => `<p class="note">${safe(note)}</p>\n`).join('')}<h2>How to start</h2>
${hasLayout ? withLayout : withoutLayout}
${plates ? `<h2>What goes on each plate</h2>\n<div class="plates">${plates.map((plate, i) => plateDrawing(plate, i, area, parts, names)).join('')}</div>\n<p class="small">Seen from above, the front of the printer at the bottom. The numbers are those of the pieces below.</p>` : ''}
<h2>For every piece</h2>
<ul>
<li>The files already stand the right way up. Do not tip, scale or mirror them.</li>
<li>Leave supports off. The pieces are shaped to print without them.</li>
<li>${PLASTIC} ${WHICH_PLASTIC}</li>
<li>Use the same plastic for every piece${rings ? ', the test rings too' : ''}.</li>
<li>Use a 0.4 mm nozzle and layers of 0.2 mm.</li>
</ul>
<h2>The pieces</h2>
<ul class="pieces">${rows.join('')}</ul>
<h2>What else you need</h2>
<ul>
${supplies(plan)
  .map(({ name, amount, use }) => `<li><b>${safe(name)}.</b> ${amount ? `${safe(amount)}. ` : ''}${safe(use)}</li>`)
  .join('\n')}
</ul>
<h2>Put it together</h2>
<p>The page where you made this kit shows every step in motion, under “Build”.</p>
<ol>
${howTo(plan)
  .map(({ title, text }) => `<li><b>${safe(title)}.</b> ${safe(text)}</li>`)
  .join('\n')}
</ol>
</main></body>
</html>
`;
}
