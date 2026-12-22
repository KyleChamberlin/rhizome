import { expect, test } from './designer.js';

test.describe('Opening site/ without a build', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('#runtime')).toHaveText('No-build preview');
  });

  test('the stock kit can be downloaded', async ({ designer }) => {
    await designer.generate();
    const { manifest, files } = await designer.downloadKit();
    expect(manifest.parts).toHaveLength(8);
    for (const { file } of manifest.parts) expect(files[file].length, file).toBeGreaterThan(0);
  });

  test('a custom design is refused rather than answered with stock files', async ({ designer, page }) => {
    await designer.measure({ 'Section installed length': 125 });
    await expect(designer.checks).toContainText('Basic dimensional checks passed');
    await expect(designer.generateButton).toBeDisabled();
    await expect(page.locator('#progressText')).toContainText('build the full app');
  });
});
