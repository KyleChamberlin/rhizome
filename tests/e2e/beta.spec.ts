import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { checkBinaryStl } from '../../site/stl.ts';
import { sure } from '../../site/typed.ts';
import { test as base, type Designer, expect } from './designer.ts';

const A_SUMMER_DAY = new Date('2026-06-21T12:00:00');
const skip = (page: Page) => page.getByRole('button', { name: 'Skip to all settings' });

const betaOf = (designer: Designer) => {
  const { page } = designer;
  const goTo = async (name: string) => {
    const place = ['Print', 'Build'].includes(name) ? name : 'Design',
      line = page.locator(`#${name.toLowerCase()}Line`);
    await page.getByRole('navigation', { name: 'Steps' }).getByRole('button', { name: place }).click();
    if (place === 'Design' && name !== place && (await line.getAttribute('aria-expanded')) === 'false')
      await line.click();
  };
  const ready = () => expect(page.locator('body')).toHaveClass('awake', { timeout: 30_000 });
  return {
    page,
    ready,
    arrive: async () => {
      await page.goto('./beta.html');
      await ready();
    },
    open: async (topic = 'Pot') => {
      await page.goto('./beta.html');
      await ready();
      if (await skip(page).isVisible()) await skip(page).click();
      await goTo(topic);
    },
    goTo,
    handle: (name: string) => page.getByRole('slider', { name }),
    holdsStill: async (name: string) => {
      const grip = page.getByRole('slider', { name });
      const wandered = async () => {
        const places: Awaited<ReturnType<typeof grip.boundingBox>>[] = [];
        for (let i = 0; i < 9; i++) {
          places.push(await grip.boundingBox());
          await page.waitForTimeout(1000);
        }
        const spread = (key: 'x' | 'y') =>
          Math.max(...places.map((at) => sure(at)[key])) - Math.min(...places.map((at) => sure(at)[key]));
        return Math.max(spread('x'), spread('y'));
      };
      await expect.poll(wandered, { timeout: 40_000 }).toBeLessThan(0.3);
    },
    measure: async (name: string, cm: number) => {
      const field = page.getByLabel(`${name} in cm`);
      await field.fill(String(cm));
      await field.press('Enter');
    },
    choosePrinter: async (brand: string, model: string) => {
      await page.getByLabel('Brand').selectOption(brand);
      await page.getByLabel('Model').selectOption(model);
    },
    print: async () => {
      await page.getByRole('button', { name: 'Print my pole' }).click();
      await expect(page.getByRole('button', { name: 'Download kit' })).toBeVisible({ timeout: 60_000 });
    },
    downloadKit: async () => {
      designer.zipButton = page.getByRole('button', { name: 'Download kit' });
      return designer.downloadKit();
    },
  };
};

const test = base.extend<{ beta: ReturnType<typeof betaOf> }>({
  beta: async ({ designer }, use) => {
    await designer.page.clock.setFixedTime(A_SUMMER_DAY);
    await use(betaOf(designer));
  },
});
const classic = (page: Page) => expect(page.locator('#runtime')).toHaveText('Rust / WASM ready');

test.describe('switching between the two designers', () => {
  test('the banner invites the grower, and the measurements travel there and back', async ({
    designer,
    beta,
    page,
  }) => {
    await designer.open();
    await designer.measure({ 'Floor diameter': 164, 'Soil depth': 95 });
    await beta.page
      .getByRole('complementary', { name: 'Try the new UX' })
      .getByRole('button', { name: 'Try the new UX' })
      .click();
    await beta.ready();
    await expect(beta.handle('Pot floor')).toHaveAttribute('aria-valuenow', '16.4');
    await expect(beta.handle('Soil depth')).toHaveAttribute('aria-valuenow', '9.5');
    await beta.goTo('Plant');
    await expect(page.locator('#sum')).toContainText('classic leaf shape');
    await beta.goTo('Pot');
    await beta.measure('Soil depth', 11.2);
    await beta.page.getByRole('switch', { name: 'Beta' }).click();
    await classic(beta.page);
    await expect(designer.field('Floor diameter')).toHaveValue('164');
    await expect(designer.field('Soil depth')).toHaveValue('112');
  });
  test('a standard design chosen on the classic page replaces the one in the beta', async ({ beta, page }) => {
    await beta.open('Pot');
    await beta.measure('Pot floor', 21);
    await page.getByRole('switch', { name: 'Beta' }).click();
    await classic(page);
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await page.getByRole('switch', { name: 'Beta' }).click();
    await beta.ready();
    await beta.goTo('Pot');
    await expect(beta.handle('Pot floor')).toHaveAttribute('aria-valuenow', '18.0');
  });
  test('a foot that is wider than the opening is not called a fit', async ({ designer, beta, page }) => {
    await designer.open();
    await designer.openDesign({ schema_version: 1, cad_version: '0.6.0', config: { pot_path_min_d: 150 } });
    await page.getByRole('switch', { name: 'Beta' }).click();
    await beta.ready();
    await expect(page.locator('#sum')).toContainText('does not fit through the opening');
    await beta.measure('Pot opening', 15.1);
    await expect(page.locator('#sum')).toContainText('fits through the opening');
  });
  test('the choice is remembered until the grower switches back', async ({ designer, beta }) => {
    await designer.open();
    await beta.page.getByRole('switch', { name: 'Beta' }).click();
    await beta.ready();
    await beta.page.goto('./');
    await beta.ready();
    await beta.page.getByRole('switch', { name: 'Beta' }).click();
    await classic(beta.page);
    await beta.page.goto('./');
    await classic(beta.page);
  });
  test('a banner that was closed stays closed, and the switch stays', async ({ designer, page }) => {
    await designer.open();
    const banner = page.getByRole('complementary', { name: 'Try the new UX' });
    await banner.getByRole('button', { name: 'Not now' }).click();
    await designer.open();
    await expect(banner).toBeHidden();
    await expect(page.getByRole('switch', { name: 'Beta' })).toBeVisible();
  });
  test('without 3D the grower lands on the classic designer and is told why', async ({ beta, page }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto('./beta.html');
    await classic(beta.page);
    await expect(page.locator('#experienceNote')).toContainText('could not start the 3D view');
  });
});

test.describe('the quick guide', () => {
  const next = (page: Page) => page.getByRole('button', { name: 'Next', exact: true });
  const design = (page: Page) => page.getByRole('heading', { name: 'Make it yours' });

  test('four questions lead to a pole that can be printed', async ({ beta, page }) => {
    await beta.arrive();
    await expect(page.getByRole('navigation', { name: 'Steps' })).toBeHidden();
    await expect(page.locator('#asked')).toHaveText('1 of 4');
    await page.locator('#plants').getByText('Dragon tail').click();
    await next(page).click();
    await expect(page.getByRole('radio', { name: 'Near the edge' })).toBeHidden();
    await beta.measure('Pot floor', 16);
    await next(page).click();
    await expect(page.getByRole('slider')).toHaveCount(1);
    await beta.measure('Climbing height', 50);
    await next(page).click();
    await expect(page.locator('#asked')).toHaveText('4 of 4');
    await beta.choosePrinter('Elegoo', 'Neptune 4 Plus');
    await page.getByRole('button', { name: 'See my pole' }).click();
    await expect(design(page)).toBeVisible();
    await expect(page.locator('#plantLine')).toContainText('Dragon tail');
    await expect(page.locator('#potLine')).toContainText('16.0 cm');
    await expect(page.locator('#poleLine')).toContainText('50.1 cm');
    await expect(page.locator('#printerLine')).toContainText('Neptune 4 Plus');
    await page.getByRole('button', { name: 'Print my pole' }).click();
    await expect(page.getByRole('button', { name: 'Download kit' })).toBeVisible({ timeout: 60_000 });
    expect((await beta.downloadKit()).design.config).toMatchObject({ pot_bottom_d: 160, leaf_shape: 3, bed_x: 320 });
  });
  test('a question can be taken back, and the rest skipped', async ({ beta, page }) => {
    await beta.arrive();
    await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeHidden();
    await next(page).click();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page.locator('#asked')).toHaveText('1 of 4');
    await skip(page).click();
    await expect(design(page)).toBeVisible();
    await expect(skip(page)).toBeHidden();
  });
  test('who comes back finds the last design, until they start over', async ({ beta, page }) => {
    await beta.open('Pot');
    await beta.measure('Pot floor', 15);
    await page.locator('#potStep').getByText('In the middle').click();
    await page.getByRole('button', { name: 'Soil', exact: true }).click();
    await beta.arrive();
    await expect(design(page)).toBeVisible();
    await expect(page.locator('#potLine')).toContainText('15.0 cm');
    await expect(page.getByRole('button', { name: 'Soil', exact: true })).toHaveAttribute('aria-pressed', 'false');
    await beta.goTo('Pot');
    await expect(page.getByRole('radio', { name: 'In the middle' })).toBeChecked();
    await page.getByRole('button', { name: 'Start over' }).click();
    await expect(design(page)).toBeVisible();
    await page.getByRole('button', { name: 'Really start over?' }).click();
    await expect(page.locator('#asked')).toHaveText('1 of 4');
    await next(page).click();
    await expect(beta.handle('Pot floor')).toHaveAttribute('aria-valuenow', '18.0');
    await beta.arrive();
    await expect(page.locator('#asked')).toHaveText('1 of 4');
  });
  test('the guide can be walked with the keyboard, and each question gets the focus', async ({ beta, page }) => {
    await beta.arrive();
    await next(page).press('Enter');
    await expect(page.getByRole('heading', { name: 'Make it your pot' })).toBeFocused();
    await skip(page).press('Enter');
    await expect(design(page)).toBeFocused();
    await page.locator('#potLine').press('Enter');
    await expect(page.locator('#potLine')).toBeFocused();
  });
  test('the same design is kept again after starting over', async ({ beta, page }) => {
    await beta.open('Plant');
    await page.locator('#plants').getByText('Dragon tail').click();
    await beta.arrive();
    await page.getByRole('button', { name: 'Start over' }).click();
    await page.getByRole('button', { name: 'Really start over?' }).click();
    await skip(page).click();
    await beta.arrive();
    await expect(design(page)).toBeVisible();
  });
  test('an untouched classic designer leads to the guide', async ({ designer, beta, page }) => {
    await designer.open();
    await page.getByRole('switch', { name: 'Beta' }).click();
    await beta.ready();
    await expect(page.locator('#asked')).toHaveText('1 of 4');
  });
});

test.describe('all settings in one place', () => {
  test('any setting is one tap away, and the others stay in view', async ({ beta, page }) => {
    await beta.open('Design');
    await expect(page.getByRole('slider')).toHaveCount(0);
    await page.locator('#poleLine').click();
    await beta.measure('Climbing height', 54);
    await expect(page.locator('#poleLine')).toContainText('54.0 cm');
    await expect(page.locator('#potLine')).toContainText('18.0 cm');
    await page.locator('#stickLine').click();
    await expect(beta.handle('Climbing height')).toBeHidden();
    await page.getByRole('button', { name: 'Wooden stick inside' }).click();
    await expect(page.locator('#stickLine')).toContainText('None');
    await page.locator('#stickLine').click();
    await expect(page.locator('#stickLine')).toHaveAttribute('aria-expanded', 'false');
  });
  test('plant, pot and soil can be put away to see the pole', async ({ beta, page }) => {
    await beta.open('Design');
    const seen = new Set<string>();
    const look = async () => seen.add((await page.locator('#scene canvas').screenshot()).toString('base64'));
    await look();
    for (const thing of ['Plant', 'Pot', 'Soil']) {
      const button = page.getByRole('button', { name: thing, exact: true });
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'false');
      await page.waitForTimeout(1200);
      await look();
    }
    expect(seen.size).toBe(4);
    await beta.goTo('Plant');
    await page.locator('#plants').getByText('Dragon tail').click();
    await expect(page.getByRole('button', { name: 'Plant', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('choosing a plant', () => {
  test('the plant on the pole is the one the grower picks, also the next time', async ({ beta, page }) => {
    await beta.open('Plant');
    await expect(page.getByRole('radio', { name: 'Surprise me' })).toBeChecked();
    const before = await page.locator('#scene canvas').screenshot();
    await page.locator('#plants').getByText('Golden pothos').click();
    await expect(page.locator('#sum')).toContainText('Epipremnum aureum');
    await expect.poll(async () => before.equals(await page.locator('#scene canvas').screenshot())).toBe(false);
    await beta.open('Plant');
    await expect(page.getByRole('radio', { name: 'Golden pothos' })).toBeChecked();
  });
});

test.describe('openings shaped like the plant', () => {
  test('the printed openings have the leaf of the chosen plant', async ({ beta, page }) => {
    await beta.open('Plant');
    await page.locator('#plants').getByText('Golden pothos').click();
    await beta.goTo('Print');
    await beta.print();
    expect((await beta.downloadKit()).design.config.leaf_shape).toBe(5);
    await beta.goTo('Plant');
    await page.locator('#plants').getByText('Dragon tail').click();
    await expect(page.locator('#badge')).toContainText('Sketch');
    await beta.goTo('Print');
    await expect(page.getByRole('button', { name: 'Download kit' })).toBeHidden();
  });
  test('someone picks wild roots, and the files have them while the plant keeps its potting mix', async ({
    beta,
    page,
  }) => {
    await beta.open('Plant');
    await page.locator('#plants').getByText('Golden pothos').click();
    await beta.goTo('Pattern');
    await expect(page.getByRole('radio', { name: 'Leaves of your plant' })).toBeChecked();
    await expect(page.getByRole('slider', { name: 'Empty space' })).toBeHidden();
    await page.locator('#patterns').getByText('Wild roots').click();
    await expect(page.locator('#patternValue')).toHaveText('Wild roots');
    const open = async () =>
      Number(sure((await page.locator('#sum').textContent())?.match(/About (\d+)% of each climbing section/)?.[1]));
    const before = await open();
    await page.getByRole('slider', { name: 'Empty space' }).fill('30');
    await expect.poll(open).toBeGreaterThan(before);
    const airy = await open();
    await page.getByRole('slider', { name: 'Support' }).fill('8');
    await expect.poll(open).toBeLessThan(airy);
    await beta.goTo('Print');
    await beta.print();
    expect((await beta.downloadKit()).design.config).toMatchObject({
      wall_pattern: 1,
      gap_width: 30,
      branch_width: 8,
      leaf_shape: 5,
    });
    await beta.goTo('Build');
    await page.getByText('All steps').click();
    await page.locator('#howSteps').getByRole('button', { name: 'Add the mix and your plant' }).click();
    await expect(page.locator('#howText')).toContainText('Golden pothos likes');
  });
  test('the wall closes bit by bit, and a nearly closed pole gets a warning but can be printed', async ({
    beta,
    page,
  }) => {
    await beta.open('Pattern');
    const closed = page.getByRole('slider', { name: 'Closed part of the wall' });
    await expect(closed).toHaveAttribute('aria-valuetext', 'Open all round');
    await closed.fill('35');
    await expect(closed).toHaveAttribute('aria-valuetext', '35% closed');
    await expect(page.locator('#warnings')).not.toContainText('hard to root');
    await closed.fill('90');
    await expect(page.locator('#warnings')).not.toContainText('hard to root');
    await closed.fill('91');
    await expect(page.locator('#warnings')).toContainText('hard to root');
    await expect(page.locator('#warnings')).toBeInViewport({ ratio: 0.9 });
    await closed.fill('100');
    await expect(closed).toHaveAttribute('aria-valuetext', 'Closed all round');
    await beta.goTo('Print');
    await beta.print();
    expect((await beta.downloadKit()).design.config.closed_back_deg).toBe(360);
  });
  test('every shuffle grows other roots', async ({ beta, page }) => {
    await beta.open('Pattern');
    await page.locator('#patterns').getByText('Wild roots').click();
    const drawn = () => page.locator('#patterns label', { hasText: 'Wild roots' }).locator('path').getAttribute('d');
    const before = await drawn();
    await page.getByRole('button', { name: 'Shuffle the pattern' }).click();
    await expect.poll(drawn).not.toBe(before);
  });
  test('without a choice every opening gets a surprise leaf', async ({ beta, page }) => {
    await beta.open('Plant');
    await expect(page.locator('#sum')).toContainText('a different leaf');
    await beta.goTo('Print');
    await beta.print();
    const { design, files } = await beta.downloadKit();
    expect(design.config.leaf_shape).toBe(8);
    expect(checkBinaryStl(files['stl/section.stl']).size[2]).toBeCloseTo(198, 1);
  });
  test('sections added later keep the openings the pole already has', async ({ beta, page }) => {
    await beta.open('Plant');
    await page.locator('#plants').getByText('Verrucosum').click();
    await page.getByRole('button', { name: 'My poles' }).click();
    await page.getByLabel('Name the pole').fill('Desk');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await beta.open('Plant');
    await page.locator('#plants').getByText('Blue star fern').click();
    await page.getByRole('button', { name: 'Printed a pole before?' }).click();
    await page.getByRole('button', { name: 'Add to it: Desk' }).click();
    await beta.goTo('Plant');
    await expect(page.getByRole('radio', { name: 'Verrucosum' })).toBeChecked();
    await page.locator('#plants').getByText('Silver monstera').click();
    await expect(page.locator('#sum')).toContainText('keep the openings');
    await beta.goTo('Pole');
    await beta.measure('Climbing height', 54);
    await beta.goTo('Print');
    await page.getByRole('button', { name: 'Print the new pieces' }).click();
    await expect(page.getByRole('button', { name: 'Download kit' })).toBeVisible({ timeout: 60_000 });
    expect((await beta.downloadKit()).design.config.leaf_shape).toBe(7);
  });
});

test.describe('choosing a plant on a phone', () => {
  test.use({ viewport: { width: 390, height: 780 }, contextOptions: { reducedMotion: 'reduce' } });
  test('a plant further down the row can be reached, and is in view the next time', async ({ beta, page }) => {
    await beta.open('Plant');
    await page.locator('#plants').getByText('Verrucosum').click();
    await expect(page.locator('#sum')).toContainText('Philodendron verrucosum');
    await beta.open('Plant');
    await expect(page.getByRole('radio', { name: 'Verrucosum' })).toBeChecked();
    await expect(page.locator('#plants').getByText('Verrucosum', { exact: true })).toBeInViewport({ ratio: 0.9 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
});

test.describe('designing by hand', () => {
  test('dragging a handle changes the measurement', async ({ beta, page }) => {
    await beta.open();
    const grip = beta.handle('Pot opening');
    await expect(grip).toHaveAttribute('aria-valuenow', '22.0');
    await beta.holdsStill('Pot opening');
    const { x, y, width, height } = sure(await grip.boundingBox());
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + width / 2 + 60, y + height / 2, { steps: 6 });
    await page.mouse.up();
    await expect.poll(async () => Number(await grip.getAttribute('aria-valuenow'))).toBeGreaterThan(22.5);
  });
  test('a handle works from the keyboard', async ({ beta }) => {
    await beta.open();
    await beta.handle('Soil depth').press('ArrowUp');
    await beta.handle('Soil depth').press('PageUp');
    await expect(beta.handle('Soil depth')).toHaveAttribute('aria-valuenow', '13.1');
  });
  test('a handle stops where the pole would stop working, and says why', async ({ beta, page }) => {
    await beta.open();
    await beta.measure('Pot floor', 5);
    await expect(beta.handle('Pot floor')).toHaveAttribute('aria-valuenow', '7.5');
    await expect(page.locator('#say')).toContainText('touch the side of the pot');
  });
  test('a taller pole gets more sections', async ({ beta, page }) => {
    await beta.open();
    await beta.goTo('Pole');
    await beta.measure('Climbing height', 70);
    await expect(page.locator('#sum')).toContainText('4 climbing sections of 17.5 cm');
    await expect(page.locator('#warnings')).toContainText('heavy when wet');
  });
  test('the tallest pole still fits in view, with every handle within reach', async ({ beta }) => {
    await beta.open();
    await beta.goTo('Pole');
    await beta.measure('Climbing height', 216);
    const apart = async () => {
      const [height, pole] = [
        await beta.handle('Climbing height').boundingBox(),
        await beta.handle('Pole thickness').boundingBox(),
      ];
      return sure(pole).y - sure(height).y;
    };
    await expect.poll(apart, { timeout: 20_000 }).toBeGreaterThan(150);
  });
  test('a design saved to a file can be opened', async ({ beta, designer, page }) => {
    await beta.open();
    await designer.openDesign('not a design');
    await expect(page.locator('#say')).toContainText('not a saved design');
    await beta.measure('Pot floor', 15);
    await page.getByRole('button', { name: 'My poles' }).click();
    const { bytes } = await designer.download(page.getByRole('button', { name: 'Save to a file' }));
    await page.getByRole('button', { name: 'Close' }).click();
    await beta.measure('Pot floor', 20);
    await designer.openDesign(new TextDecoder().decode(bytes));
    await expect(beta.handle('Pot floor')).toHaveAttribute('aria-valuenow', '15.0');
  });
});

test.describe('when the graphics card has a bad moment', () => {
  const sharpness = (page: Page) =>
    page.locator('#scene canvas').evaluate((it) => (it instanceof HTMLCanvasElement ? it.width / it.clientWidth : 0));
  const colours = async (page: Page) => {
    const shot = await page.locator('#scene canvas').screenshot();
    return page.evaluate(async (data) => {
      const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()),
        canvas = new OffscreenCanvas(8, 8),
        ctx = canvas.getContext('2d');
      ctx?.drawImage(picture, 0, 0, 8, 8);
      return Array.from(ctx?.getImageData(0, 0, 8, 8).data ?? []);
    }, shot.toString('base64'));
  };
  const apart = (a: number[], b: number[]) =>
    a.reduce((sum, value, i) => sum + Math.abs(value - sure(b[i])), 0) / a.length;
  test('a hiccup does not make the picture blurry', async ({ beta, page }) => {
    await beta.open();
    const before = await sharpness(page);
    for (const ms of [1400, 700]) {
      await page.evaluate((long) => {
        const end = performance.now() + long;
        while (performance.now() < end);
      }, ms);
      await page.waitForTimeout(1500);
    }
    expect(await sharpness(page)).toBe(before);
  });
  test('a 3D view that was lost comes back with the same light', async ({ beta, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await beta.open();
    await page.waitForTimeout(1500);
    const before = await colours(page);
    await page.locator('#scene canvas').evaluate(async (it) => {
      if (!(it instanceof HTMLCanvasElement)) return;
      const lose = it.getContext('webgl2')?.getExtension('WEBGL_lose_context'),
        gone = new Promise((resolve) => it.addEventListener('webglcontextlost', resolve, { once: true }));
      lose?.loseContext();
      await gone;
      setTimeout(() => lose?.restoreContext(), 100);
    });
    await page.waitForTimeout(3000);
    expect(apart(before, await colours(page))).toBeLessThan(12);
  });
  test('the leaves are still there after the graphics process crashed', async ({
    beta,
    page,
    browser,
    browserName,
  }) => {
    test.skip(process.platform !== 'darwin' || Boolean(process.env.CI), 'Needs a graphics card');
    test.skip(browserName !== 'chromium', 'Only Chrome can be told to crash');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await beta.open();
    await page.waitForTimeout(1500);
    const before = await colours(page),
      chrome = await browser.newBrowserCDPSession();
    await chrome.send('Browser.crashGpuProcess');
    await page.waitForTimeout(5000);
    expect(apart(before, await colours(page))).toBeLessThan(12);
  });
});
test.describe('printing', () => {
  test('the kit is made for this pot, with a foot that fits through its opening', async ({ beta, page }) => {
    await beta.open();
    await beta.measure('Pot opening', 15);
    await beta.goTo('Print');
    await beta.print();
    const { manifest, design, files } = await beta.downloadKit();
    expect(design.config).toMatchObject({ pot_bottom_d: 180, anchor_d_override: 147, pot_path_min_d: 150 });
    const [wide] = checkBinaryStl(files['stl/anchor.stl']).size;
    expect(wide).toBeLessThan(150);
    expect(Object.keys(files).filter((name) => name.endsWith('.stl'))).toHaveLength(manifest.parts.length);
    await expect(page.locator('#badge')).toContainText('Exact shape');
  });
  test('a grower who wants the pole in the middle gets a foot like that', async ({ beta, designer, page }) => {
    await beta.open();
    await expect(page.getByRole('radio', { name: 'Near the edge' })).toBeChecked();
    await page.locator('#potStep').getByText('In the middle').click();
    await expect(page.locator('#sum')).toContainText('in the middle');
    await beta.goTo('Print');
    await beta.print();
    const { design, files } = await beta.downloadKit();
    expect(design.config.anchor_bias).toBe(0);
    const foot = sure(files['stl/anchor.stl']),
      view = new DataView(foot.buffer, foot.byteOffset, foot.byteLength);
    const ring: number[] = [];
    for (let at = 84; at < foot.byteLength; at += 50)
      for (const corner of [12, 24, 36])
        if (view.getFloat32(at + corner + 8, true) > 23.5) ring.push(view.getFloat32(at + corner, true));
    expect((Math.min(...ring) + Math.max(...ring)) / 2).toBeCloseTo(0, 0);
    await page.getByRole('switch', { name: 'Beta' }).click();
    await classic(page);
    await expect(designer.field('Pole position')).toHaveValue('0');
  });
  test('the test rings come first in the list of files', async ({ beta, page }) => {
    await beta.open();
    await beta.goTo('Print');
    await beta.print();
    await page.getByText('One file at a time').click();
    await expect(page.locator('#files li').first()).toContainText('Test ring');
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download Lid' }).click(),
    ]);
    expect(checkBinaryStl(new Uint8Array(await readFile(await file.path()))).size[0]).toBeGreaterThan(60);
    await page.getByRole('button', { name: 'Put it together' }).click();
    await expect(page.locator('#badge')).toContainText('Exact shape');
  });
  test('a pole pulled taller while its files are made comes out that tall', async ({ beta, page }) => {
    await beta.open('Pole');
    await page.locator('#next').click();
    await beta.goTo('Pole');
    await beta.measure('Climbing height', 54);
    await beta.goTo('Print');
    await expect(page.getByRole('button', { name: 'Download kit' })).toBeVisible({ timeout: 60_000 });
    const { design, manifest } = await beta.downloadKit();
    expect(design.config.section_count).toBe(3);
    expect(sure(manifest.parts.find(({ file }) => file === 'stl/section.stl')).qty).toBe(3);
  });
  test('the printer can be chosen again after a change stopped the files', async ({ beta, page }) => {
    await beta.open('Stick');
    await page.locator('#next').click();
    await beta.goTo('Stick');
    await page.getByRole('button', { name: 'Wooden stick inside' }).click();
    await beta.goTo('Printer');
    await expect(page.getByLabel('Brand')).toBeEnabled();
  });
  test('changing the pot takes the old files away', async ({ beta, page }) => {
    await beta.open();
    await beta.goTo('Print');
    await beta.print();
    await beta.goTo('Pot');
    await beta.measure('Pot floor', 16);
    await expect(page.locator('#badge')).toContainText('Sketch');
    await beta.goTo('Print');
    await expect(page.getByRole('button', { name: 'Download kit' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Print my pole' })).toBeVisible();
  });
  test('a smaller printer gets shorter sections', async ({ beta, page }) => {
    await beta.open();
    await beta.goTo('Print');
    await beta.choosePrinter('Prusa', 'MINI+');
    await expect(page.locator('#say')).toContainText('The sections are now 12.0 cm tall');
    await beta.goTo('Pole');
    await expect(beta.handle('Climbing height')).toHaveAttribute('aria-valuenow', '36.0');
  });
  test('when shaping fails there are no files, and trying again works', async ({ beta, page }) => {
    await beta.open();
    await beta.measure('Pot floor', 16);
    await beta.goTo('Print');
    await page.route('**/rhizome.scad', (route) => route.abort());
    await page.getByRole('button', { name: 'Print my pole' }).click();
    await expect(page.getByRole('alert')).toContainText('there are no files yet');
    await expect(page.getByRole('button', { name: 'Download kit' })).toBeHidden();
    await page.unroute('**/rhizome.scad');
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('button', { name: 'Download kit' })).toBeVisible({ timeout: 60_000 });
  });
});

test.describe('choosing a printer', () => {
  const note = (page: Page) => page.locator('#warnings').getByText('Choose yours');

  test('the grower picks a brand and then sees only its models', async ({ beta, page }) => {
    await beta.open();
    await beta.goTo('Print');
    await expect(page.getByLabel('Model')).toBeHidden();
    await expect(page.locator('#warnings')).toContainText('up to 22 × 22 × 25 cm');
    await page.getByLabel('Brand').selectOption('Elegoo');
    const models = await page.getByLabel('Model').locator('option').allTextContents();
    expect(models).toEqual(expect.arrayContaining(['Neptune 4', 'Neptune 4 Pro', 'Neptune 4 Plus', 'Neptune 4 Max']));
    expect(models).not.toContain('MK4S');
    await expect(note(page)).toBeVisible();
    await page.getByLabel('Model').selectOption('Neptune 4 Plus');
    await expect(page.locator('#warnings')).toBeHidden();
    await beta.print();
    expect((await beta.downloadKit()).design.config).toMatchObject({ bed_x: 320, bed_y: 320, bed_z: 385 });
  });
  test('a big printer is remembered, so a big pot fits from the start next time', async ({ beta, page }) => {
    await beta.open();
    await beta.measure('Pot opening', 40);
    await beta.measure('Pot floor', 35);
    await expect(beta.handle('Pot floor')).not.toHaveAttribute('aria-valuenow', '35.0');
    await beta.goTo('Print');
    await beta.choosePrinter('Elegoo', 'Neptune 4 Max');
    await beta.open();
    await beta.measure('Pot opening', 40);
    await beta.measure('Pot floor', 35);
    await expect(beta.handle('Pot floor')).toHaveAttribute('aria-valuenow', '35.0');
    await beta.goTo('Print');
    await expect(page.getByLabel('Brand')).toHaveValue('Elegoo');
    await expect(page.getByLabel('Model')).toHaveValue('Neptune 4 Max');
  });
  test('a printer that is not in the list can be measured, and is remembered too', async ({ beta, page }) => {
    await beta.open();
    await beta.goTo('Print');
    await page.getByLabel('Brand').selectOption('Another brand');
    await expect(page.getByLabel('Model')).toBeHidden();
    await page.getByLabel('Wide').fill('30');
    await page.getByLabel('Deep').click();
    await beta.open();
    await beta.goTo('Print');
    await expect(page.getByLabel('Brand')).toHaveValue('other');
    await expect(page.getByLabel('Wide')).toHaveValue('30.0');
    await page.getByLabel('Brand').selectOption('Elegoo');
    await page.getByLabel('Model').selectOption('Another model');
    await expect(page.getByLabel('Wide')).toHaveValue('30.0');
  });
  test('a small printer that makes the tallest pole shorter says so', async ({ beta, page }) => {
    await beta.open('Pole');
    await beta.measure('Climbing height', 216);
    await beta.goTo('Printer');
    await beta.choosePrinter('Prusa', 'MINI+');
    await expect(page.locator('#say')).toContainText('The pole is now 194.4 cm tall');
  });
  test('a printer that is too small for the pole is not taken', async ({ beta, page }) => {
    await beta.open();
    await beta.measure('Pot floor', 21);
    await beta.goTo('Print');
    await beta.choosePrinter('Creality', 'K1C');
    await beta.choosePrinter('Bambu Lab', 'A1 mini');
    await expect(page.locator('#say')).toContainText('does not fit that printer');
    await expect(page.getByLabel('Brand')).toHaveValue('Creality');
    await expect(page.getByLabel('Model')).toHaveValue('K1C');
  });
  test('a design made for another printer keeps its own size', async ({ designer, beta, page }) => {
    await beta.open();
    await beta.goTo('Print');
    await beta.choosePrinter('Elegoo', 'Neptune 4 Pro');
    await page.getByRole('button', { name: 'My poles' }).click();
    await designer.openDesign(
      JSON.stringify({ schema_version: 1, cad_version: '0.4.0', config: { bed_x: 256, bed_y: 256, bed_z: 256 } }),
    );
    await beta.goTo('Print');
    await expect(page.getByLabel('Brand')).toHaveValue('other');
    await expect(page.getByLabel('Wide')).toHaveValue('25.6');
  });
});

test.describe('when the test rings do not fit', () => {
  test('help is always on the card, and opening it leaves the pot alone', async ({ beta, page, context }) => {
    await beta.open('Pot');
    await beta.measure('Pot floor', 17);
    const [help] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('link', { name: 'Fit help' }).click(),
    ]);
    await expect(help.getByRole('heading', { level: 1 })).toHaveText('Too tight, too loose?');
    await expect(beta.handle('Pot floor')).toHaveAttribute('aria-valuenow', '17.0');
  });
  test('the numbers found with the rings stay with the pole in the beta', async ({ designer, beta, page }) => {
    await beta.open('Pot');
    await beta.measure('Pot floor', 17);
    await page.getByRole('switch', { name: 'Beta' }).click();
    await classic(page);
    await page.getByText('Organic surface & fit').click();
    await designer.measure({ 'Radial gap': 0.4, 'Lock tightness': 0.05 });
    await page.getByRole('switch', { name: 'Beta' }).click();
    await beta.ready();
    await beta.goTo('Pot');
    await beta.measure('Pot floor', 18);
    await page.getByRole('switch', { name: 'Beta' }).click();
    await classic(page);
    await expect(designer.field('Floor diameter')).toHaveValue('180');
    await expect(designer.field('Radial gap')).toHaveValue('0.4');
    await expect(designer.field('Lock tightness')).toHaveValue('0.05');
  });
});

test.describe('getting it onto the printer', () => {
  test('the kit has a guide with pictures and a layout for the chosen printer', async ({ beta, page }) => {
    await beta.open();
    await beta.goTo('Print');
    await beta.choosePrinter('Elegoo', 'Neptune 4 Plus');
    await beta.print();
    const { files } = await beta.downloadKit(),
      inside = unzipSync(sure(files['rhizome.3mf']));
    expect(strFromU8(sure(inside['Metadata/project_settings.config']))).toContain('Elegoo Neptune 4 Plus 0.4 nozzle');
    const [layout] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Layout for OrcaSlicer' }).click(),
    ]);
    expect(layout.suggestedFilename()).toBe('rhizome.3mf');
    await expect(page.locator('#say')).toContainText('Plate 1 has the test rings');

    await page.setContent(strFromU8(sure(files['Start here.html'])));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Print your moss pole');
    await expect(page.getByRole('img', { name: /^Plate/ })).toHaveCount(3);
    const section = page.getByRole('listitem').filter({ has: page.getByRole('img', { name: /^Climbing section/ }) });
    await expect(section).toContainText('Print 2');
    await expect(section).toContainText('Wide end down');
    const picture = section.getByRole('img');
    expect(await picture.evaluate((image: HTMLImageElement) => image.decode().then(() => image.naturalWidth))).toBe(
      240,
    );
  });
  test('without a printer from the list there is a guide, but no layout that might not fit', async ({ beta, page }) => {
    await beta.open();
    await beta.goTo('Print');
    await beta.print();
    await expect(page.getByRole('button', { name: 'Layout for OrcaSlicer' })).toBeHidden();
    const { files } = await beta.downloadKit();
    expect(files['rhizome.3mf']).toBeUndefined();
    expect(strFromU8(sure(files['Start here.html']))).toContain('22 × 22 cm');
    await beta.choosePrinter('Elegoo', 'Neptune 4 Max');
    await expect(page.getByRole('button', { name: 'Layout for OrcaSlicer' })).toBeVisible();
  });
});

test.describe('coming back for more', () => {
  const save = async (page: Page, name: string) => {
    await page.getByRole('button', { name: 'My poles' }).click();
    await page.getByLabel('Name the pole').fill(name);
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.locator('#say')).toContainText(`${name} is saved`);
  };
  const addTo = async (page: Page, name: string) => {
    await page.getByRole('button', { name: 'Printed a pole before?' }).click();
    await page.getByRole('button', { name: `Add to it: ${name}` }).click();
    await expect(page.locator('#adding')).toContainText(`Adding to ${name}`);
  };

  test('a saved pole gets another section and a bigger tank, and only those are printed', async ({ beta, page }) => {
    await beta.open();
    await beta.measure('Pot floor', 16);
    await beta.goTo('Pole');
    await beta.measure('Climbing height', 30);
    await save(page, 'Kitchen');
    await beta.arrive();
    await addTo(page, 'Kitchen');
    await expect(beta.handle('Pole thickness')).toBeHidden();
    await expect(page.locator('#potLine')).toBeHidden();
    await expect(page.locator('#sum')).toContainText('Nothing new yet');
    await beta.measure('Climbing height', 20);
    await expect(page.locator('#say')).toContainText('only get taller');
    await beta.handle('Climbing height').press('ArrowUp');
    await expect(beta.handle('Climbing height')).toHaveAttribute('aria-valuenow', '45.0');
    await beta.measure('Water tank', 14);
    await beta.goTo('Print');
    await page.getByRole('button', { name: 'Print the new pieces' }).click();
    await expect(page.getByRole('button', { name: 'Download kit' })).toBeVisible({ timeout: 60_000 });
    const { name, manifest, design, files } = await beta.downloadKit();
    expect(name).toBe('rhizome-add-on.zip');
    expect(Object.fromEntries(manifest.parts.map(({ file, qty }) => [file, qty]))).toEqual({
      'stl/section.stl': 1,
      'stl/reservoir.stl': 1,
      'stl/rod_guide.stl': 1,
    });
    expect(Object.keys(files).filter((file) => file.endsWith('.stl'))).toHaveLength(3);
    expect(checkBinaryStl(files['stl/section.stl']).size[2]).toBeCloseTo(168, 1);
    expect(design.config).toMatchObject({
      pot_bottom_d: 160,
      section_length: 150,
      section_count: 3,
      reservoir_height: 140,
    });
    await page.getByRole('button', { name: 'Put it together' }).click();
    await expect(page.locator('#badge')).toContainText('the rest is a sketch');
    await expect(page.locator('#howTitle')).toHaveText('Take off the tank');
    await beta.goTo('Print');
    await expect(page.getByRole('button', { name: 'Download kit' })).toBeVisible();
    await page.getByRole('button', { name: 'Update Kitchen' }).click();
    await expect(page.locator('#say')).toContainText('Kitchen now has the new pieces');
    await beta.arrive();
    await expect(page.locator('#adding')).toContainText('Adding to Kitchen');
    await expect(page.locator('#sum')).toContainText('Nothing new yet');
    await beta.goTo('Pole');
    await expect(beta.handle('Climbing height')).toHaveAttribute('aria-valuenow', '45.0');
  });
  test('changing the new pieces takes their files away, and stopping gives a whole pole again', async ({
    beta,
    page,
  }) => {
    await beta.open();
    await save(page, 'Bath');
    await beta.arrive();
    await addTo(page, 'Bath');
    await beta.goTo('Print');
    await expect(page.getByRole('button', { name: 'Print the new pieces' })).toBeDisabled();
    await beta.goTo('Pole');
    await beta.measure('Climbing height', 54);
    await beta.goTo('Print');
    await page.getByRole('button', { name: 'Print the new pieces' }).click();
    await expect(page.getByRole('button', { name: 'Download kit' })).toBeVisible({ timeout: 60_000 });
    await beta.goTo('Pole');
    await beta.measure('Climbing height', 72);
    await beta.goTo('Print');
    await expect(page.getByRole('button', { name: 'Download kit' })).toBeHidden();
    await expect(page.locator('#sum')).toContainText('2 × Climbing section');
    await page.getByRole('button', { name: 'Stop adding' }).click();
    await expect(page.getByRole('button', { name: 'Print my pole' })).toBeEnabled();
    await expect(page.locator('#sum')).toContainText('8 different files');
  });
  test('new pieces lead from Design to the files and on to putting them together', async ({ beta, page }) => {
    await beta.open();
    await save(page, 'Shelf');
    await addTo(page, 'Shelf');
    await beta.goTo('Build');
    await expect(page.locator('#howTitle')).toHaveText('Try the lock');
    await beta.goTo('Pole');
    await expect(page.locator('#next')).toBeDisabled();
    await beta.measure('Climbing height', 54);
    await expect(page.locator('#next')).toBeEnabled();
    await page.locator('#next').click();
    await expect(page.getByRole('button', { name: 'Download kit' })).toBeVisible({ timeout: 60_000 });
    await beta.choosePrinter('Elegoo', 'Neptune 4 Plus');
    await expect(page.getByRole('button', { name: 'Layout for OrcaSlicer' })).toBeVisible();
    await page.getByRole('button', { name: 'Update Shelf' }).click();
    const { design, manifest } = await beta.downloadKit();
    expect(design.config.bed_x).toBe(320);
    expect(manifest.parts.map(({ file }) => file)).toEqual(['stl/section.stl', 'stl/rod_guide.stl']);
    await page.getByRole('button', { name: 'Put it together' }).click();
    await expect(page.locator('#howSteps')).toContainText('Click in the new section');
  });
  test('adding to a pole survives a reload, so nothing is printed twice', async ({ beta, page }) => {
    await beta.open('Plant');
    await page.locator('#plants').getByText('Verrucosum').click();
    await save(page, 'Attic');
    await addTo(page, 'Attic');
    await beta.measure('Climbing height', 54);
    await beta.goTo('Plant');
    await page.locator('#plants').getByText('Silver monstera').click();
    await beta.arrive();
    await expect(page.locator('#plantLine')).toContainText('Silver monstera');
    await expect(page.locator('#adding')).toContainText('Adding to Attic');
    await beta.goTo('Print');
    await expect(page.locator('#sum')).toContainText('1 × Climbing section');
  });
  test('an opened pole keeps its plant, and a removed one is gone', async ({ beta, page }) => {
    await beta.open('Plant');
    await page.locator('#plants').getByText('Dragon tail').click();
    await save(page, 'Hall');
    await page.locator('#plants').getByText('Silver monstera').click();
    await page.getByRole('button', { name: 'My poles (1)' }).click();
    await page.getByRole('button', { name: 'Open: Hall' }).click();
    await expect(page.getByRole('radio', { name: 'Dragon tail' })).toBeChecked();
    await page.getByRole('button', { name: 'My poles (1)' }).click();
    await expect(page.locator('#saveNote')).toContainText('This replaces the Hall');
    await page.getByRole('button', { name: 'Remove: Hall' }).click();
    await page.getByRole('button', { name: 'Really remove: Hall' }).click();
    await expect(page.locator('#poles li')).toHaveCount(0);
  });
  test('a pole made for older parts is shown but cannot be added to', async ({ beta, page }) => {
    await beta.open();
    await save(page, 'Old');
    await page.evaluate(() => {
      for (const [key, value] of Object.entries<string>(localStorage))
        localStorage.setItem(key, value.replace(/"cad_version":"[^"]+"/, '"cad_version":"0.1.0"'));
    });
    await page.getByRole('button', { name: 'My poles' }).click();
    await expect(page.locator('#poles')).toContainText('New pieces would not fit it');
    await expect(page.getByRole('button', { name: /^Add to it:/ })).toHaveCount(0);
  });
  test('a pole printed with an earlier lock can be opened but not added to', async ({ beta, page }) => {
    await beta.open();
    await save(page, 'Earlier');
    await page.evaluate(() => {
      for (const [key, value] of Object.entries<string>(localStorage))
        localStorage.setItem(key, value.replace(/"cad_version":"[^"]+"/, '"cad_version":"0.7.0"'));
    });
    await page.getByRole('button', { name: 'My poles' }).click();
    await expect(page.locator('#poles')).toContainText('Printed with an earlier lock');
    await expect(page.getByRole('button', { name: /^Add to it:/ })).toHaveCount(0);
    await page.getByRole('button', { name: 'Open: Earlier' }).click();
    await expect(page.locator('#shelf')).toBeHidden();
  });
  test('a saved pole that lost its colours and plant can still be opened', async ({ beta, page }) => {
    await beta.open('Plant');
    await page.locator('#plants').getByText('Dragon tail').click();
    await save(page, 'Bare');
    await page.evaluate(() => {
      for (const [key, value] of Object.entries<string>(localStorage))
        localStorage.setItem(key, value.replace(/"look":\{[^}]+\}/, '"look":null'));
    });
    await page.getByRole('button', { name: 'My poles' }).click();
    await page.getByRole('button', { name: 'Open: Bare' }).click();
    await expect(page.locator('#shelf')).toBeHidden();
  });
  test('a browser that keeps nothing offers a file instead', async ({ beta, page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('full', 'QuotaExceededError');
      };
    });
    await beta.open();
    await page.getByRole('button', { name: 'My poles' }).click();
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.locator('#saveNote')).toContainText('Save to a file instead');
  });
});

test.describe('putting it together', () => {
  const title = (page: Page) => page.locator('#howTitle');
  const next = (page: Page) => page.getByRole('button', { name: 'Next', exact: true });

  test('someone comes back with printed pieces and is led from the test rings to the plant', async ({ beta, page }) => {
    await beta.open('Design');
    await beta.goTo('Build');
    await expect(title(page)).toHaveText('Try the lock');
    await expect(page.locator('#badge')).toContainText('Sketch');
    const seen: (string | null)[] = [];
    while (await next(page).isVisible()) {
      seen.push(await title(page).textContent());
      await next(page).click();
    }
    expect(seen).toContain('Hang the wick in the tank');
    expect(seen.indexOf('Fill it with damp moss')).toBeGreaterThan(seen.indexOf('Add the mix and your plant'));
    await expect(title(page)).toHaveText('Let it climb');
    await page.getByRole('button', { name: 'Play it again' }).click();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(title(page)).toHaveText('Tie your plant to the pole');
    await page.getByText('All steps').click();
    await page.getByRole('button', { name: 'Try it over a glass' }).click();
    await expect(title(page)).toHaveText('Try it over a glass');
    await expect(page.locator('#howText')).toContainText('after an hour');
  });
  test('the shopping list from Build is for this plant and this pot', async ({ beta, page, context }) => {
    await beta.open('Plant');
    await page.locator('#plants').getByText('Golden pothos').click();
    await beta.goTo('Pot');
    await beta.measure('Soil depth', 14);
    await beta.goTo('Build');
    const [list] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('link', { name: 'What to buy' }).click(),
    ]);
    await expect(list.locator('#design')).toContainText('14.0 cm deep');
    await expect(list.locator('#mix')).toContainText('Golden pothos likes');
  });
  test('going back from the first step leads to printing', async ({ beta, page }) => {
    await beta.open('Design');
    await beta.goTo('Build');
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Print my pole' })).toBeVisible();
  });
  test('a pole without a stick has no step for it', async ({ beta, page }) => {
    await beta.open('Stick');
    await page.getByRole('button', { name: 'Wooden stick inside' }).click();
    await beta.goTo('Build');
    await page.getByText('All steps').click();
    await expect(page.locator('#howSteps')).toContainText('Click in the buried tube');
    await expect(page.locator('#howSteps')).not.toContainText('stick');
  });
});

test.describe('the time of year', () => {
  const light = (page: Page) => page.locator('#mood span');
  const hat = (page: Page) => page.locator('#hat');
  const turnThrough = async (page: Page, count: number) => {
    const seen = [await light(page).textContent()];
    for (let i = 1; i < count; i++) {
      await page.locator('#mood').click();
      seen.push(await light(page).textContent());
    }
    return seen;
  };

  for (const day of ['2026-11-01T00:00:00', '2026-12-31T23:59:00'])
    test(`on ${day} it snows, and the other lights are still there`, async ({ beta, page }) => {
      await page.clock.setFixedTime(new Date(day));
      await beta.arrive();
      await expect(hat(page)).toBeVisible();
      expect(await turnThrough(page, 5)).toEqual(['Snow', 'Morning', 'Golden hour', 'Night', 'Snow']);
      await expect(hat(page)).toBeVisible();
      await beta.open('Pot');
      await beta.measure('Pot floor', 16);
      await expect(beta.handle('Pot floor')).toHaveAttribute('aria-valuenow', '16.0');
    });
  for (const day of ['2026-10-31T23:59:00', '2027-01-01T00:00:00'])
    test(`on ${day} there is no trace of winter`, async ({ beta, page }) => {
      await page.clock.setFixedTime(new Date(day));
      await beta.arrive();
      await expect(hat(page)).toBeHidden();
      expect(await turnThrough(page, 4)).toEqual(['Morning', 'Golden hour', 'Night', 'Morning']);
    });
});

test.describe('on a phone, with less motion', () => {
  test.use({ viewport: { width: 390, height: 780 }, contextOptions: { reducedMotion: 'reduce' } });
  test('every step fits the screen and the kit can be printed', async ({ beta, page }) => {
    await beta.open();
    for (const step of ['Design', 'Plant', 'Pot', 'Pole', 'Pattern', 'Stick', 'Printer', 'Build', 'Print']) {
      await beta.goTo(step);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      for (const grip of await page.locator('#handles').getByRole('slider').all())
        await expect(grip).toBeInViewport({ ratio: 0.9 });
    }
    await beta.print();
    await page.getByRole('button', { name: 'Put it together' }).click();
    await expect(page.locator('#badge')).toContainText('Exact shape');
  });
});

test.describe('on screens of every size', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  const collisions = (page: Page) =>
    page.evaluate(() => {
      const seen = (selector: string) =>
        [...document.querySelectorAll(selector)].filter((each) => each.checkVisibility());
      const name = (each: Element) => each.querySelector('span')?.textContent || each.id || each.ariaLabel;
      const labels = seen('.tag'),
        others = seen('#badge, #card, #hat, .tools, .grip'),
        ARROW = 16,
        TOUCHING = 4;
      const found: string[] = [];
      for (const [i, label] of labels.entries()) {
        if (!label.parentElement) throw Error('A label without a handle');
        const { left, right, top, bottom } = label.getBoundingClientRect(),
          handle = label.parentElement.classList,
          arrow = handle.contains('stacked') ? 0 : ARROW,
          a = {
            left: left + (handle.contains('right') ? arrow : 0),
            right: right - (handle.contains('left') ? arrow : 0),
            top,
            bottom,
          };
        if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight)
          found.push(`${name(label)} leaves the screen`);
        for (const other of [...others, ...labels.slice(i + 1)]) {
          const b = other.getBoundingClientRect();
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) < TOUCHING) continue;
          if (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) < TOUCHING) continue;
          found.push(`${name(label)} and ${name(other)}`);
        }
      }
      return found;
    });
  for (const [width, height] of [
    [390, 780],
    [320, 568],
    [844, 390],
    [667, 375],
    [1024, 600],
  ] as const)
    test(`at ${width} by ${height} every label can be read`, async ({ beta, page }) => {
      await page.setViewportSize({ width, height });
      await page.clock.setFixedTime(new Date('2026-12-24T12:00:00'));
      await beta.open('Pot');
      await page.waitForTimeout(800);
      expect(await collisions(page)).toEqual([]);
      await beta.goTo('Pole');
      for (const tall of [6, 36, 216]) {
        await beta.measure('Climbing height', tall);
        await page.waitForTimeout(800);
        expect(await collisions(page), `a pole of ${tall} cm`).toEqual([]);
      }
      expect(await page.locator('.body').evaluate((body) => body.clientHeight)).toBeGreaterThan(110);
    });
  test('behind the tallest pole on a phone there is still a sky', async ({ beta, page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await beta.open('Pole');
    await beta.measure('Climbing height', 216);
    await page.waitForTimeout(1500);
    const picture = (await page.screenshot({ clip: { x: 0, y: 110, width: 30, height: 60 } })).toString('base64');
    const light = await page.evaluate(async (data) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()),
        ctx = new OffscreenCanvas(image.width, image.height).getContext('2d');
      if (!ctx) throw Error('No 2D context');
      ctx.drawImage(image, 0, 0);
      const { data: pixels } = ctx.getImageData(0, 0, image.width, image.height);
      return pixels.reduce((sum, value, i) => sum + (i % 4 === 3 ? 0 : value), 0) / (pixels.length * 0.75);
    }, picture);
    expect(light).toBeGreaterThan(60);
  });
});
