import { sure } from '../../site/typed.ts';
import { expect, test } from './designer.ts';

test.describe('Being kept away from a kit that will not work', () => {
  test.beforeEach(({ designer }) => designer.open());

  for (const [mistake, measurements, advice] of [
    ['soil too shallow for the base', { 'Soil depth': 50 }, 'Soil depth must be at least 67.3 mm.'],
    ['a rod too thick for the pole', { 'Pole diameter': 50 }, 'Rod is too large for this connector'],
    ['a rod that leaves no room to spare', { 'Measured shaft diameter': 35.9 }, 'Rod is too large for this connector'],
    ['a section taller than the printer', { Z: 150 }, 'Rooting section exceeds the printer envelope.'],
    ['a pot too narrow for the pole', { 'Floor diameter': 60 }, 'does not fit the measured pot'],
    ['a missing measurement', { 'Floor diameter': '' }, 'must be a finite number'],
  ] as const) {
    test(`${mistake} is explained and cannot be generated`, async ({ designer }) => {
      await designer.measure(measurements);
      await expect(designer.checks).toContainText('Design needs attention');
      await expect(designer.checks).toContainText(advice);
      await expect(designer.generateButton).toBeDisabled();
    });
  }

  test('entering the smallest size the app names settles the problem', async ({ designer }) => {
    await designer.measure({ 'Pole diameter': 67, 'Reservoir height': 50 });
    await expect(designer.checks).toContainText('Reservoir height must be at least');
    const [, smallest] = sure(
      sure(await designer.checks.textContent()).match(/Reservoir height must be at least ([\d.]+) mm/),
    );
    await designer.measure({ 'Reservoir height': sure(smallest) });
    await expect(designer.checks).toContainText('Basic dimensional checks passed');
  });

  test('changing the design withdraws files made for the old one', async ({ designer }) => {
    await designer.generate();
    await designer.measure({ 'Floor diameter': 170 });
    await expect(designer.kitStatus).toHaveText('Not generated');
    await expect(designer.zipButton).toBeDisabled();
    await expect(designer.part('Foundation anchor').getByRole('button')).toBeDisabled();
  });

  test('editing during generation abandons the outdated kit', async ({ designer }) => {
    await designer.measure({ 'Floor diameter': 170 });
    await designer.generateButton.click();
    await expect(designer.kitStatus).toHaveText('Generating');
    await designer.measure({ 'Floor diameter': 168 });
    await expect(designer.kitStatus).toHaveText('Not generated');
    await designer.generate();
    expect((await designer.downloadPart('Foundation anchor')).size[0]).toBeCloseTo(165, 1);
  });

  test('generation can be cancelled', async ({ designer, page }) => {
    await designer.measure({ 'Floor diameter': 170 });
    await designer.generateButton.click();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(designer.kitStatus).toHaveText('Not generated');
    await expect(designer.zipButton).toBeDisabled();
    await expect(designer.generateButton).toBeEnabled();
  });

  test('a part with a hole in it is never handed over', async ({ designer, page }) => {
    const openBox = 'polyhedron([[0,0,0],[167,0,0],[0,167,0],[0,0,40]], [[0,1,2],[0,3,1],[1,3,2]]);';
    await page.route('**/rhizome.scad', (route) => route.fulfill({ body: openBox }));
    await designer.measure({ 'Floor diameter': 170 });
    await designer.generateButton.click();
    await expect(designer.error).toContainText('Foundation anchor could not be made', { timeout: 60_000 });
    await expect(designer.kitStatus).toHaveText('Not generated');
    await expect(designer.zipButton).toBeDisabled();
  });

  test('a part a tenth of a millimetre too wide is never handed over', async ({ designer, page }) => {
    const tooWide = 'cube(part == "anchor" ? [167.1, 167, 40] : [1, 1, 1]);';
    await page.route('**/rhizome.scad', (route) => route.fulfill({ body: tooWide }));
    await designer.measure({ 'Floor diameter': 170 });
    await designer.generateButton.click();
    await expect(designer.error).toContainText('Foundation anchor dimensions differ from plan', { timeout: 60_000 });
    await expect(designer.zipButton).toBeDisabled();
  });

  test('a failure in the CAD engine is reported, releases nothing, and can be retried', async ({ designer, page }) => {
    await page.route('**/rhizome.scad', (route) => route.fulfill({ body: 'assert(false, "broken source");' }));
    await designer.measure({ 'Floor diameter': 170 });
    await designer.generateButton.click();
    await expect(designer.error).toContainText('broken source', { timeout: 60_000 });
    await expect(designer.kitStatus).toHaveText('Not generated');
    await expect(designer.zipButton).toBeDisabled();

    await page.unroute('**/rhizome.scad');
    await designer.generate();
    await expect(designer.error).toBeHidden();
  });
});

test('standard files asked for while the page still loads are not cancelled', async ({ designer, page }) => {
  await page.route('**/*.wasm', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2500));
    await route.continue();
  });
  await page.route('**/stl/lid.stl', async (route) => {
    await expect(page.locator('#runtime')).toHaveText('Rust / WASM ready');
    await route.continue();
  });
  await page.goto('./');
  await designer.generate();
});

test('the licence of the CAD engine comes with the page', async ({ designer, page }) => {
  await designer.open();
  const licence = page.getByRole('link', { name: 'GPL-2.0' });
  const answer = await page.request.get(new URL(sure(await licence.getAttribute('href')), page.url()).href);
  expect(answer.ok()).toBe(true);
  expect(await answer.text()).toContain('GNU GENERAL PUBLIC LICENSE');
});
