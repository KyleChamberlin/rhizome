import { expect, test } from './designer.ts';

test.describe('What to buy besides the printed pieces', () => {
  test('the list opens from the classic page with the pot that was measured', async ({ designer, page, context }) => {
    await designer.open();
    await designer.measure({ 'Floor diameter': 240 });
    await page.getByText('Organic surface & fit').click();
    await page.getByLabel('Opening shape').selectOption({ label: 'Blue star fern' });
    const [list] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('link', { name: 'Shopping list' }).click(),
    ]);
    await expect(list.getByRole('heading', { level: 1 })).toHaveText('What you need');
    await expect(list.locator('#design')).toContainText('24.0 cm');
    await expect(list.getByLabel('Your plant')).toHaveValue('phlebodium');
    await expect(list.locator('#mix')).toContainText('acid-loving');
  });

  for (const where of ['./', './beta.html'])
    test(`someone about to print at ${where} reads which plastic to use`, async ({ page }) => {
      await page.goto(where);
      if (where !== './') {
        await expect(page.locator('body')).toHaveClass('awake', { timeout: 30_000 });
        await page.getByRole('button', { name: 'Skip to all settings' }).click();
        await page.getByRole('button', { name: 'Print', exact: true }).click();
      }
      await expect(page.getByText('PETG, ASA or ABS, not PLA')).toBeVisible();
    });

  test('another plant gets another mix', async ({ page }) => {
    await page.goto('./supplies.html');
    await expect(page.locator('#mix')).toContainText('Most climbers like');
    await page.getByLabel('Your plant').selectOption({ label: 'Golden pothos' });
    await expect(page.locator('#mix')).toContainText('Golden pothos likes 3 parts');
    await expect(page.getByRole('article', { name: 'Horticultural grit' })).toBeVisible();
    await expect(page.getByRole('article', { name: 'Coco coir' })).toHaveCount(0);
  });

  test('everything on the list has a link to a shop, and nothing loads from there', async ({ page }) => {
    const elsewhere: string[] = [];
    page.on('request', (request) => {
      if (new URL(request.url()).hostname.includes('amazon')) elsewhere.push(request.url());
    });
    await page.goto('./supplies.html');
    const things = page.getByRole('article');
    await expect(things.first()).toBeVisible();
    for (const thing of await things.all()) {
      const link = thing.getByRole('link');
      await expect(link).toHaveAttribute('href', /^https:\/\/www\.amazon\.com\/s\?k=/);
      await expect(link).toHaveAttribute('rel', /sponsored/);
    }
    expect(elsewhere).toEqual([]);
  });

  test('the list can be read on a phone without scrolling sideways', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('./supplies.html');
    await expect(page.getByRole('article').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });
});
