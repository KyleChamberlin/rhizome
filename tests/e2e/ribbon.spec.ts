import type { Page } from '@playwright/test';
import { expect, test } from './designer.ts';

const TEMPLATE = 'https://github.com/KyleChamberlin/3dprint-project-template';
const ribbon = (page: Page) => page.getByRole('link', { name: 'Made with 3dprint-project-template' });

test('a ribbon on the classic page leads to the template and leaves every button free', async ({ designer, page }) => {
  await designer.open();
  await expect(ribbon(page)).toHaveAttribute('href', TEMPLATE);
  await ribbon(page).click({ trial: true });
  await page.getByRole('switch', { name: 'Beta' }).click({ trial: true });
  await page.getByRole('button', { name: 'Not now' }).click({ trial: true });
  const atItsEnd = () => document.elementFromPoint(innerWidth - 20, 120)?.closest('a')?.textContent;
  expect(await page.evaluate(atItsEnd)).toContain('Made with');
});

test('a ribbon in the beta leads to the template and leaves every button free', async ({ designer, page }) => {
  await designer.page.goto('./beta.html');
  await expect(page.locator('body')).toHaveClass('awake', { timeout: 30_000 });
  await expect(ribbon(page)).toHaveAttribute('href', TEMPLATE);
  await ribbon(page).click({ trial: true });
  for (const role of ['switch', 'button'] as const)
    await page.getByRole(role, { name: role === 'switch' ? 'Beta' : 'Sound' }).click({ trial: true });
});

test('on a phone the ribbon is a strip that hides nothing', async ({ designer, page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await designer.open();
  await ribbon(page).click({ trial: true });
  await page.getByRole('switch', { name: 'Beta' }).click({ trial: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
