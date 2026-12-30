import { readFile } from 'node:fs/promises';
import { sure } from '../../site/typed.ts';
import { expect, test } from './designer.ts';

const stock = async (id: string) => new Uint8Array(await readFile(new URL(`../../cad/stl/${id}.stl`, import.meta.url)));
const newPot = {
  'Floor diameter': 164,
  'Soil depth': 112,
  'Section installed length': 126,
  'Reservoir height': 92,
};

test.describe('Getting a print kit for a new pot', () => {
  test.beforeEach(({ designer }) => designer.open());

  test('measuring a pot produces files made for that pot', async ({ designer }) => {
    await designer.measure(newPot);
    await designer.generate();

    const anchor = await designer.downloadPart('Foundation anchor');
    expect(anchor.name).toBe('rhizome-twist-lock-3-65mm-anchor.stl');
    expect(anchor.size[0]).toBeCloseTo(161, 1);
    const section = await designer.downloadPart('Rooting section');
    expect(section.size[2]).toBeCloseTo(144, 1);
    expect(section.bytes).not.toEqual(await stock('section'));
  });

  test('the ZIP holds every part, how many to print, and the design itself', async ({ designer }) => {
    await designer.measure({ ...newPot, Sections: 3 });
    await designer.generate();

    const { files, manifest, design } = await designer.downloadKit();
    expect(manifest.units).toBe('mm');
    expect(manifest.connector).toEqual({ version: 'twist-lock-3', pole_d: 65 });
    expect(Object.fromEntries(manifest.parts.map(({ file, qty }) => [file, qty]))).toEqual({
      'stl/anchor.stl': 1,
      'stl/base.stl': 1,
      'stl/section.stl': 3,
      'stl/reservoir.stl': 1,
      'stl/lid.stl': 1,
      'stl/rod_guide.stl': 3,
      'stl/test_male.stl': 1,
      'stl/test_female.stl': 1,
    });
    for (const { file } of manifest.parts) expect(sure(files[file], file).length, file).toBeGreaterThan(0);
    expect(Object.keys(files)).toEqual(
      expect.arrayContaining(['Start here.html', 'AGENTS.md', 'LICENSE', 'NOTICE', 'rhizome.scad']),
    );
    expect(files['README.md']).toBeUndefined();
    expect(design.config).toMatchObject({ pot_bottom_d: 164, soil_height: 112, section_length: 126 });
  });

  test('the untouched standard design uses the validated stock files', async ({ designer }) => {
    await designer.generate();
    const section = await designer.downloadPart('Rooting section');
    expect(section.bytes).toEqual(await stock('section'));
  });

  test('a small pole can hold a plant and take a thin rod', async ({ designer }) => {
    await designer.choosePreset('small');
    await expect(designer.checks).not.toContainText('test prints');
    await designer.field('Accommodate a continuous shaft').check();
    await designer.generate();
    expect((await designer.downloadPart('Rooting section')).size[0]).toBeCloseTo(40, 1);
    await expect(designer.part('Rod guide')).toHaveCount(1);
  });

  test('a narrow pole without a rod needs no rod guides', async ({ designer }) => {
    await designer.choosePreset('compact');
    await designer.generate();
    await expect(designer.part('Rod guide')).toHaveCount(0);
    expect((await designer.downloadPart('Water reservoir')).size[0]).toBeCloseTo(50, 1);
  });

  test('a small test kit tries out the app and the fit, and says it is not for a plant', async ({ designer }) => {
    await designer.choosePreset('test');
    await expect(designer.checks).toContainText('Basic dimensional checks passed');
    await expect(designer.checks).toContainText('Poles under 40 mm are for test prints, not for holding a plant.');
    await expect(designer.checks).toContainText('The openings in a section this short are too small for roots.');
    await designer.generate();
    const [width, , height] = (await designer.downloadPart('Rooting section')).size;
    expect(width).toBeCloseTo(30, 1);
    expect(height).toBeCloseTo(58, 1);
    expect((await designer.downloadPart('Male fit coupon')).size[0]).toBeCloseTo(30, 1);
  });

  test('a large pole with a closed back can be generated', async ({ designer }) => {
    await designer.choosePreset('large');
    await designer.generate();
    expect((await designer.downloadPart('Rooting section')).size[2]).toBeCloseTo(118, 1);
  });

  test('wild roots with most of the back closed can be generated', async ({ designer, page }) => {
    await page.getByLabel('Wall pattern').selectOption('Wild roots');
    await page.getByLabel('Empty space').fill('30');
    await page.getByLabel('Support').fill('6');
    await page.getByLabel('Closed part of the wall').fill('330');
    await expect(page.locator('#checks')).toContainText('Less than 10% of the circumference is open');
    await designer.generate();
    expect((await designer.downloadKit()).design.config).toMatchObject({
      wall_pattern: 1,
      gap_width: 30,
      branch_width: 6,
      closed_back_deg: 330,
    });
  });

  test('adding a section as the plant grows reuses the files already made', async ({ designer }) => {
    await designer.generate();
    await designer.measure({ Sections: 4 });
    await expect(designer.kitStatus).toHaveText('Ready');
    const { manifest } = await designer.downloadKit();
    expect(sure(manifest.parts.find(({ file }) => file === 'stl/section.stl')).qty).toBe(4);
  });

  test('the fit coupons are marked to be printed first', async ({ designer }) => {
    await expect(designer.part('Male fit coupon')).toContainText('print first');
    await expect(designer.part('Female fit coupon')).toContainText('print first');
  });

  test('the openings can take the shape of a plant leaf', async ({ designer, page }) => {
    await designer.open();
    await page.getByLabel('Opening shape').selectOption('Blue star fern');
    await designer.generate();
    expect((await designer.downloadKit()).design.config.leaf_shape).toBe(2);
  });
});
