import type { designFile } from '../../site/model.ts';
import { expect, test } from './designer.ts';

test.describe('Coming back to a design later', () => {
  test.beforeEach(({ designer }) => designer.open());

  test('a saved design reopens with the same measurements', async ({ designer, page }) => {
    await designer.measure({ 'Floor diameter': 164, 'Soil depth': 112, Sections: 3 });
    const { name, bytes } = await designer.saveDesign();
    expect(name).toBe('rhizome-design.json');

    await page.reload();
    await expect(designer.field('Floor diameter')).toHaveValue('180');
    await designer.openDesign(new TextDecoder().decode(bytes));
    await expect(designer.field('Floor diameter')).toHaveValue('164');
    await expect(designer.field('Soil depth')).toHaveValue('112');
    await expect(designer.field('Sections')).toHaveValue('3');
  });

  for (const [problem, contents, message] of [
    ['is not JSON', 'not a design', 'JSON'],
    ['comes from another CAD version', { schema_version: 1, cad_version: '9.9.9', config: {} }, 'Unsupported design'],
    [
      'was made for screw-together parts',
      { schema_version: 1, cad_version: '0.1.0', config: {} },
      'do not fit twist-lock parts',
    ],
    [
      'smuggles CAD code into a number',
      { schema_version: 1, cad_version: '0.2.0', config: { pole_d: '65;cube(10)' } },
      'pole_d must be a finite number',
    ],
  ] as const) {
    test(`a file that ${problem} is refused and the current design kept`, async ({ designer }) => {
      await designer.measure({ 'Floor diameter': 164 });
      await designer.openDesign(contents);
      await expect(designer.error).toContainText(message);
      await expect(designer.field('Floor diameter')).toHaveValue('164');
    });
  }

  test('an opened design keeps a closed back the slider would round away', async ({ designer }) => {
    await designer.openDesign({ schema_version: 1, cad_version: '0.6.0', config: { closed_back_deg: 5 } });
    const { bytes } = await designer.saveDesign();
    const saved = JSON.parse(new TextDecoder().decode(bytes)) as ReturnType<typeof designFile>;
    expect(saved.config.closed_back_deg).toBe(5);
  });

  test('reset returns to the standard design', async ({ designer, page }) => {
    await designer.choosePreset('large');
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(designer.field('Pole diameter')).toHaveValue('65');
  });
});
