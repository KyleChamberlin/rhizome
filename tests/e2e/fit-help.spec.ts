import { DEFAULT } from '../../site/model.ts';
import { expect, test } from './designer.ts';

const inMm = (value: number) => `${value.toFixed(2)} mm`;

test.describe('When the pieces are too tight or too loose', () => {
  test('help is beside the two settings, and opening it leaves the design alone', async ({
    designer,
    page,
    context,
  }) => {
    await designer.open();
    await designer.measure({ 'Floor diameter': 170 });
    await page.getByText('Organic surface & fit').click();
    const [help] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('link', { name: 'Too tight or too loose?' }).click(),
    ]);
    await expect(help.getByRole('heading', { level: 1 })).toHaveText('Too tight, too loose?');
    await expect(designer.field('Floor diameter')).toHaveValue('170');
  });

  test('the help names the settings, sizes and limits that the designer has', async ({ designer, page }) => {
    await designer.open();
    const limits: string[] = [];
    for (const name of ['Radial gap', 'Lock tightness']) {
      const field = designer.field(name),
        [least, most] = [await field.getAttribute('min'), await field.getAttribute('max')].map(Number);
      limits.push(`${name}, ${least} to ${most} mm`);
    }
    await page.goto('./fit.html');
    const numbers = page.getByRole('region', { name: 'The two numbers' });
    for (const limit of limits) await expect(numbers).toContainText(limit);
    await expect(numbers).toContainText(inMm(DEFAULT.lock_radial_gap));
    await expect(numbers).toContainText(inMm(DEFAULT.lock_squeeze));
  });

  for (const [notices, change, again] of [
    ['They do not go together', 'Radial gap: 0.05 mm more', 'both rings'],
    ['The end is too stiff', 'Lock tightness: 0.05 mm less', 'only the outside ring'],
    ['It clicks, but still wobbles', 'Lock tightness: 0.05 mm more', 'only the outside ring'],
    ['It is loose, and the click is weak', 'Radial gap: 0.05 mm less', 'both rings'],
  ] as const)
    test(`"${notices}" leads to one change and what to print again`, async ({ page }) => {
      await page.goto('./fit.html');
      const answer = page.getByRole('article', { name: notices });
      await expect(answer).toContainText(change);
      await expect(answer).toContainText(`Print ${again} again`);
    });

  test('the help can be read on a phone without scrolling sideways', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('./fit.html');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Too tight, too loose?');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });
});
