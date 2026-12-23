import assert from 'node:assert/strict';
import test from 'node:test';
import { OTHER, PRINTERS, readPrinter, sizeOf } from '../site/beta/printers.ts';
import { shapeOf, withPrinter } from '../site/beta/shape.ts';
import { DEFAULT, referencePlan } from '../site/model.ts';
import { sure } from '../site/typed.ts';

const all = Object.entries(PRINTERS).flatMap(([brand, models]) =>
  Object.keys(models).map((model) => ({ brand, model })),
);

test('the standard pole can be made on every printer in the list', () => {
  for (const printer of all) {
    const { stopped } = withPrinter(shapeOf(DEFAULT), sure(sizeOf(printer)), referencePlan);
    assert.equal(stopped, '', `${printer.brand} ${printer.model}`);
  }
});
test('a remembered printer gets the size from the list, not the one that was stored', () => {
  const kept = { brand: 'Elegoo', model: 'Neptune 4 Max', size: [220, 220, 250] };
  assert.deepEqual(sizeOf(readPrinter(kept)), [420, 420, 480]);
});
test('a remembered printer that left the list keeps its brand and size', () => {
  const kept = { brand: 'Elegoo', model: 'Neptune 9', size: [300, 300, 400] };
  assert.deepEqual(readPrinter(kept), { brand: 'Elegoo', model: OTHER, size: [300, 300, 400] });
});
test('a damaged note about the printer is ignored', () => {
  for (const kept of [null, {}, 'Elegoo', { brand: 'Elegoo' }, { size: [1, 2] }, { size: ['a', 2, 3] }])
    assert.equal(readPrinter(kept), null);
  assert.deepEqual(sure(readPrinter({ size: [9999, 1, 200] })).size, [500, 60, 200]);
});
