import { expect, test } from './designer.js';

test.describe('Seeing the pole before printing it', () => {
  test('the drawing and key dimensions follow the measurements', async ({ designer, page }) => {
    await designer.open();
    await expect(page.locator('#totalHeight')).toHaveText('58.7 cm');
    await expect(designer.preview).toHaveText('DIMENSIONAL SCHEMATIC');
    await designer.measure({ Sections: 3 });
    await expect(page.locator('#totalHeight')).toHaveText('76.7 cm');
    await expect(page.locator('#schematic')).toContainText('3 × 180 mm');
  });

  test('generated parts appear in 3D, assembled, exploded or one at a time', async ({ designer, page }) => {
    await designer.open();
    await designer.generate();
    await expect(designer.preview).toHaveText('EXACT STL GEOMETRY');
    const canvas = page.locator('#viewer canvas');
    await expect(canvas).toBeVisible();

    const assembled = await canvas.screenshot();
    await page.getByRole('button', { name: 'Exploded' }).click();
    await expect.poll(async () => assembled.equals(await canvas.screenshot())).toBe(false);
    await page.getByLabel('Inspect component').selectOption('Water reservoir');
    await expect(designer.preview).toHaveText('EXACT STL GEOMETRY');
  });

  test('without 3D graphics the kit still works and the drawing remains', async ({ designer, page }) => {
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return type.startsWith('webgl') ? null : getContext.call(this, type, ...rest);
      };
    });
    await designer.open();
    await designer.generate();
    await expect(designer.preview).toHaveText('DIMENSIONAL SCHEMATIC');
    await expect(designer.zipButton).toBeEnabled();
  });

  test('a phone shows the whole designer without sideways scrolling', async ({ designer, page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await designer.open();
    await expect(designer.generateButton).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});
