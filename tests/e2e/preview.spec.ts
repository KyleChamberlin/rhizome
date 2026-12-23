import { expect, test } from './designer.ts';

declare global {
  interface Window {
    draws: number;
  }
}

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

  test('the 3D view redraws when something moves and rests otherwise', async ({ designer, page }) => {
    await page.addInitScript(() => {
      window.draws = 0;
      const { drawArrays } = WebGL2RenderingContext.prototype;
      WebGL2RenderingContext.prototype.drawArrays = function (...args) {
        window.draws++;
        return drawArrays.apply(this, args);
      };
    });
    const draws = () => page.evaluate(() => window.draws);
    const drawnWhile = async (action: () => Promise<unknown>) => {
      const before = await draws();
      await action();
      return (await draws()) - before;
    };
    const comesToRest = () =>
      expect.poll(() => drawnWhile(() => page.waitForTimeout(300)), { timeout: 20_000 }).toBe(0);
    const redrawsAfter = async (action: () => Promise<unknown>) => {
      const before = await draws();
      await action();
      await expect.poll(draws).toBeGreaterThan(before);
      await comesToRest();
    };

    await designer.open();
    await designer.generate();
    await expect(designer.preview).toHaveText('EXACT STL GEOMETRY');
    await comesToRest();

    const canvas = page.locator('#viewer canvas');
    await redrawsAfter(() => canvas.dragTo(canvas, { targetPosition: { x: 40, y: 40 } }));
    await redrawsAfter(() => page.setViewportSize({ width: 900, height: 700 }));
    await redrawsAfter(() =>
      canvas.evaluate(async (element: HTMLCanvasElement) => {
        const context = element.getContext('webgl2')?.getExtension('WEBGL_lose_context');
        if (!context) throw Error('No WebGL context to lose');
        const lost = new Promise((resolve) => element.addEventListener('webglcontextlost', resolve, { once: true }));
        context.loseContext();
        await lost;
        setTimeout(() => context.restoreContext());
      }),
    );
  });

  test('without 3D graphics the kit still works and the drawing remains', async ({ designer, page }) => {
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = new Proxy(getContext, {
        apply: (target, canvas: unknown, args) =>
          String(args[0]).startsWith('webgl') ? null : Reflect.apply(target, canvas, args),
      });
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
