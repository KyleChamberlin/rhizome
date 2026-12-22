import { readFile } from 'node:fs/promises';
import { expect, test } from './designer.js';

const stock = async (id) => new Uint8Array(await readFile(new URL(`../../cad/stl/${id}.stl`, import.meta.url)));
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
    expect(anchor.name).toBe('anchor.stl');
    expect(anchor.size[0]).toBeCloseTo(161, 1); // 164 mm floor less 1.5 mm clearance per side
    const section = await designer.downloadPart('Rooting section');
    expect(section.size[2]).toBeCloseTo(144, 1); // 126 mm installed plus 18 mm of thread
    expect(section.bytes).not.toEqual(await stock('section'));
  });

  test('the ZIP holds every part, how many to print, and the design itself', async ({ designer }) => {
    await designer.measure({ ...newPot, Sections: 3 });
    await designer.generate();

    const { files, manifest, design } = await designer.downloadKit();
    expect(manifest.units).toBe('mm');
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
    for (const { file } of manifest.parts) expect(files[file].length, file).toBeGreaterThan(0);
    expect(Object.keys(files)).toEqual(expect.arrayContaining(['README.md', 'LICENSE', 'NOTICE', 'rhizome.scad']));
    expect(design.config).toMatchObject({ pot_bottom_d: 164, soil_height: 112, section_length: 126 });
  });

  test('the untouched standard design uses the validated stock files', async ({ designer }) => {
    await designer.generate();
    const section = await designer.downloadPart('Rooting section');
    expect(section.bytes).toEqual(await stock('section'));
  });

  test('a narrow pole without a rod needs no rod guides', async ({ designer }) => {
    await designer.choosePreset('compact');
    await designer.generate();
    await expect(designer.part('Rod guide')).toHaveCount(0);
    expect((await designer.downloadPart('Water reservoir')).size[0]).toBeCloseTo(50, 1);
  });

  test('a large pole with a closed back can be generated', async ({ designer }) => {
    await designer.choosePreset('large');
    await designer.generate();
    expect((await designer.downloadPart('Rooting section')).size[2]).toBeCloseTo(118, 1);
  });

  test('adding a section as the plant grows reuses the files already made', async ({ designer }) => {
    await designer.generate();
    await designer.measure({ Sections: 4 });
    await expect(designer.kitStatus).toHaveText('Ready');
    const { manifest } = await designer.downloadKit();
    expect(manifest.parts.find(({ file }) => file === 'stl/section.stl').qty).toBe(4);
  });

  test('the fit coupons are marked to be printed first', async ({ designer }) => {
    await expect(designer.part('Male fit coupon')).toContainText('print first');
    await expect(designer.part('Female fit coupon')).toContainText('print first');
  });
});
