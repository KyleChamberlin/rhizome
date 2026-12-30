import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { strFromU8, unzipSync } from 'fflate';
import { BRIEF } from '../site/agent-brief.ts';
import { listed, PRINTERS, type Printer } from '../site/beta/printers.ts';
import { additions, change, shapeOf, withPrinter } from '../site/beta/shape.ts';
import { howTo } from '../site/how-to.ts';
import type { Files } from '../site/kit.ts';
import { type Config, DEFAULT, type Plan, PRESETS, referencePlan, type Size } from '../site/model.ts';
import { ORCA_PROFILES } from '../site/orca-profiles.ts';
import { HOW_TO_PRINT } from '../site/plates.ts';
import { GUIDE, LAYOUT } from '../site/print-guide.ts';
import { supplies } from '../site/supplies.ts';
import { isFields, keysOf, sure } from '../site/typed.ts';
import { layOut, wholeKit } from '../site/whole-kit.ts';

const all = Object.entries(PRINTERS).flatMap(([brand, models]) =>
  Object.entries(models).map(([model, size]) => ({ printer: { brand, model }, size })),
);
const listedSize = (brand: string, model: string) => sure(listed({ brand, model }), `${brand} ${model}`);
const on = (config: Config, size: Size) => {
  const { shape, stopped } = withPrinter(shapeOf(config), size, referencePlan);
  assert.equal(stopped, '');
  return shape;
};
const planOn = (config: Config, size: Size) => referencePlan(on(config, size).config);
const countOf = (ids: string[]) =>
  Object.fromEntries([...new Set(ids)].map((id) => [id, ids.filter((other) => other === id).length]));
const wanted = ({ parts }: Plan) => Object.fromEntries(parts.map(({ id, qty }) => [id, qty]));
const stls = new Map(
  keysOf(HOW_TO_PRINT).map((id) => [
    id,
    new Uint8Array(readFileSync(new URL(`../cad/stl/${id}.stl`, import.meta.url))),
  ]),
);
const neptune = { brand: 'Elegoo', model: 'Neptune 4 Plus' };
const standard = planOn(DEFAULT, listedSize('Elegoo', 'Neptune 4 Plus'));
const kit = wholeKit(standard, stls, {}, { printer: neptune, color: '#d9774f' });
const project = Object.fromEntries(
  Object.entries(unzipSync(sure(kit[LAYOUT]))).map(([name, bytes]) => [name, strFromU8(bytes)]),
);
const values = (text: string, key: string) =>
  [...text.matchAll(new RegExp(`key="${key}" value="([^"]*)"`, 'g'))].map(([, value]) => value);
const inside = (name: string) => sure(project[name], name);

test('on every printer all copies get a place, apart from each other and inside the plate', () => {
  const tall = change(shapeOf(DEFAULT), 'height', 1500, referencePlan).shape.config;
  for (const { printer, size } of all)
    for (const config of [DEFAULT, PRESETS.small, PRESETS.test, tall]) {
      const plan = planOn(config, size),
        { plates, area } = layOut(plan, printer),
        name = `${printer.brand} ${printer.model}`;
      assert(plates, name);
      assert.deepEqual(countOf(plates.flatMap(({ items }) => items.map(({ id }) => id))), wanted(plan), name);
      for (const { items } of plates)
        for (const [i, { x, y, r }] of items.entries()) {
          assert(x - r > -0.01 && y - r > -0.01 && x + r < area.width + 0.01 && y + r < area.depth + 0.01, name);
          for (const other of items.slice(0, i))
            assert(Math.hypot(x - other.x, y - other.y) >= r + other.r + 3.99, name);
          if (!area.avoid) continue;
          const [left, front, right, back] = area.avoid,
            gap = Math.hypot(x - Math.min(right, Math.max(left, x)), y - Math.min(back, Math.max(front, y)));
          assert(gap >= r - 0.01, `${name}: in the corner the printer keeps free`);
        }
    }
});
test('the test rings are alone on the first plate', () => {
  const [first, ...rest] = sure(layOut(standard, neptune).plates);
  assert.deepEqual(
    sure(first)
      .items.map(({ id }) => id)
      .sort(),
    ['test_female', 'test_male'],
  );
  assert(rest.every(({ items }) => items.every(({ id }) => !id.startsWith('test_'))));
});
test('a bigger printer never needs more plates', () => {
  const tall = change(shapeOf(DEFAULT), 'height', 700, referencePlan).shape.config,
    count = (model: string) =>
      sure(layOut(planOn(tall, listedSize('Elegoo', model)), { brand: 'Elegoo', model }).plates).length;
  assert(count('Neptune 4 Max') <= count('Neptune 4 Plus') && count('Neptune 4 Plus') <= count('Neptune 4 Pro'));
});
test('the layout names the printer and leaves its settings to OrcaSlicer', () => {
  const settings = JSON.parse(inside('Metadata/project_settings.config')),
    { printer, process, filament } = sure(ORCA_PROFILES['Elegoo Neptune 4 Plus']);
  assert(isFields(settings));
  assert.equal(settings.printer_settings_id, printer);
  assert.equal(settings.print_settings_id, process);
  assert.deepEqual(settings.filament_settings_id, [filament]);
  assert.deepEqual(settings.filament_colour, ['#d9774f']);
  assert.deepEqual(settings.different_settings_to_system, ['', '', '']);
  assert(!Object.keys(settings).some((key) => key.includes('gcode')));
});
test('the layout is not sliced', () => {
  assert(!Object.keys(project).some((name) => /gcode|slice_info/.test(name)));
});
test('every copy in the layout stands on its own plate in OrcaSlicer', () => {
  const [wide, deep] = sure(ORCA_PROFILES['Elegoo Neptune 4 Plus']).bed,
    model = inside('3D/3dmodel.model'),
    settings = inside('Metadata/model_settings.config'),
    build = [...model.matchAll(/<item objectid="(\d+)" transform="1 0 0 0 1 0 0 0 1 ([^ ]+) ([^ ]+) ([^"]+)"/g)],
    plates = settings.split('<plate>').slice(1),
    laid = sure(layOut(standard, neptune).plates);
  assert.deepEqual(
    values(settings, 'plater_name'),
    laid.map(({ name }) => name),
  );
  assert.equal(build.length, 10);
  let at = 0;
  for (const [i, plate] of plates.entries()) {
    const [left, front] = [(i % 2) * wide * 1.2, -Math.floor(i / 2) * deep * 1.2];
    for (const object of values(plate, 'object_id')) {
      const [, id, x, y, z] = sure(build[at++]);
      assert.equal(id, object);
      assert(Number(x) > left && Number(x) < left + wide && Number(y) > front && Number(y) < front + deep);
      assert.equal(Number(z), 0);
    }
  }
  assert.equal(at, build.length);
});
test('no piece in the layout asks for supports', () => {
  const settings = inside('Metadata/model_settings.config');
  assert.deepEqual(new Set(values(settings, 'enable_support')), new Set(['0']));
  assert.equal(values(settings, 'enable_support').length, 8);
});
test('the guide tells how many of each piece and shows a picture of it', () => {
  const guide = kit[GUIDE];
  for (const { id, qty } of standard.parts) {
    const row = sure(guide.split('<li><img').find((part) => part.includes(`stl/${id}.stl`)));
    assert(row.includes(`Print ${qty}<`), id);
    assert(row.includes('data:image/png;base64,iVBOR'), id);
    assert(row.includes('Which way up'), id);
  }
  assert.match(guide, /Elegoo Neptune 4 Plus/);
  assert.match(guide, /Plate 3\. Tubes and water tank/);
  assert(!/<script|https?:/.test(guide));
});
test('without a printer from the list there is a guide but no layout', () => {
  for (const printer of [
    null,
    { brand: 'Elegoo', model: 'other', size: [220, 220, 250] },
    { brand: 'Bambu Lab', model: 'H2D' },
  ] satisfies (Printer | null)[]) {
    const files = wholeKit(referencePlan(DEFAULT), stls, {}, { printer });
    assert.equal(files[LAYOUT], undefined);
    assert(!files[GUIDE].includes(LAYOUT));
    assert.match(files[GUIDE], /stl<\/b> folder/);
  }
});
test('a kit for a pole that grows has only the new pieces and no test rings', () => {
  const owned = { ...standard.config, section_count: 1 },
    plan = additions(standard, owned),
    files = wholeKit(plan, stls, {}, { printer: neptune });
  assert.deepEqual(
    countOf(sure(layOut(plan, neptune).plates).flatMap(({ items }) => items.map(({ id }) => id))),
    wanted(plan),
  );
  assert(!files[GUIDE].includes('test rings first'));
  assert.match(files[GUIDE], /new pieces click in/);
});
test('the guide in the kit explains the same steps as the app', () => {
  for (const { title } of howTo(standard)) assert(kit['Start here.html'].includes(title), title);
});
test('an agent can rebuild the layout from its brief alone', () => {
  const brief = kit[BRIEF],
    plates = sure(layOut(standard, neptune).plates),
    sections = brief.split('### Plate ').slice(1);
  assert.equal(sections.length, plates.length);
  for (const [i, { name, items }] of plates.entries()) {
    assert(sure(sections[i]).startsWith(`${i + 1}: ${name}\n`));
    const placed = [...sure(sections[i]).matchAll(/`stl\/(\w+)\.stl`\), centre at x ([\d.]+), y ([\d.]+)/g)];
    assert.deepEqual(
      placed.map(([, id]) => id),
      items.map(({ id }) => id),
    );
    for (const [k, [, , x, y]] of placed.entries())
      assert(Math.abs(Number(x) - sure(items[k]).x) < 0.06 && Math.abs(Number(y) - sure(items[k]).y) < 0.06);
  }
  for (const { id, qty, size } of standard.parts) {
    const row = sure(brief.split('\n').find((line) => line.startsWith('|') && line.includes(`stl/${id}.stl`)));
    assert(row.includes(`| ${qty} | ${size.map((value) => Number(value.toFixed(1))).join(' × ')} |`), id);
  }
  assert.match(brief, /laid out for the Elegoo Neptune 4 Plus/);
  assert.match(brief, /Straight stick: 2\.54 cm thick/);
});
test('the brief only speaks of files that are in the kit', () => {
  const owned = { ...standard.config, section_count: 1 };
  for (const files of [
    { ...kit },
    wholeKit(referencePlan(DEFAULT), stls, {}, {}),
    wholeKit(additions(standard, owned), stls, {}, { printer: neptune }),
  ]) {
    const named = [...files[BRIEF].matchAll(/`([^`\n]+\.(?:stl|3mf|html|json|md))`/g)].map(([, name]) => name);
    assert(named.length > 3);
    const all: Files = files;
    for (const name of named) assert(all[sure(name)], name);
    assert.equal(all['README.md'], undefined);
    assert(!/undefined|null|NaN/.test(files[BRIEF]));
  }
});
test('the brief tells an agent to leave slicing and printing to the user', () => {
  assert.match(kit[BRIEF], /Slice, export or send something to the printer only when they ask/);
});
const manifestOf = (files: Files) => String(files['print-manifest.json']);
const textsOf = (plan: Plan, printer: Printer) => {
  const files = wholeKit(plan, stls, {}, { printer });
  return { files, guide: files[GUIDE], brief: files[BRIEF] };
};
test('no layout is offered for a piece taller than OrcaSlicer lets the printer make', () => {
  const printer = { brand: 'Bambu Lab', model: 'P1S' },
    size = listedSize('Bambu Lab', 'P1S'),
    { files, brief } = textsOf(planOn({ ...DEFAULT, soil_height: 257 }, size), printer);
  assert(planOn({ ...DEFAULT, soil_height: 257 }, size).parts.some((part) => part.size[2] > 250));
  assert.equal(files[LAYOUT], undefined);
  assert.match(brief, /no ready-made project/);
  assert(textsOf(planOn(DEFAULT, size), printer).files[LAYOUT]);
});
test('when each test ring needs a plate of its own, both are printed before trying them', () => {
  const printer = { brand: 'Bambu Lab', model: 'A1 mini' },
    wide = { ...PRESETS.small, pole_d: 120, pot_bottom_d: 170, reinforcement: false, reservoir_height: 120 },
    plan = planOn(wide, listedSize('Bambu Lab', 'A1 mini')),
    { guide, brief } = textsOf(plan, printer),
    plates = sure(layOut(plan, printer).plates);
  assert.equal(plates.filter(({ items }) => items.some(({ id }) => id.startsWith('test_'))).length, 2);
  assert.match(guide, /plates 1 and 2/);
  assert(!brief.includes('alone on the first plate'));
  assert.match(brief, /first two plates/);
});
test('a kit with one new tank speaks of one piece and of no test rings', () => {
  const plan = additions(standard, { ...standard.config, reservoir_height: 90 }),
    { files, guide, brief } = textsOf(plan, neptune);
  assert.match(brief, /That is 1 piece from\s+1 file\./);
  assert(!/\b1 (pieces|plates|files)\b/.test(brief + guide));
  assert(!/coupons|test rings/i.test(manifestOf(files) + guide));
  assert(!guide.includes('next plate'));
  assert.match(manifestOf(kit), /coupons first/);
});
test('the kit lists what to get besides the pieces, but links to no shop', () => {
  for (const text of [kit[GUIDE], kit[BRIEF]]) {
    for (const { name } of supplies(standard)) assert(text.includes(name), name);
    assert(!/amazon/i.test(text));
  }
});
test('the kit advises against PLA and says what the other plastics ask for', () => {
  for (const text of [kit[GUIDE], kit[BRIEF]].map((each) => String(each).replace(/\s+/g, ' '))) {
    assert.match(text, /PETG, ASA or ABS, not PLA/);
    assert.match(text, /PLA is brittle and goes soft in heat/);
    assert.match(text, /ASA and ABS need a closed printer and a well-aired room/);
  }
});
test('a kit that is only for test prints says so in the guide and the brief', () => {
  const { guide, brief } = textsOf(planOn(PRESETS.test, listedSize('Elegoo', 'Neptune 4 Plus')), neptune);
  for (const text of [guide, brief]) assert.match(text, /only for test prints/);
  assert(!/only for test prints/.test(kit[GUIDE] + kit[BRIEF]));
});
