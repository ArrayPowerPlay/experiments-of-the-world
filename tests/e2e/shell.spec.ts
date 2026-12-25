/** The page around the scene: address, language, missing WebGL, and room for fingers and for the scene. */
import { expect, test } from '@playwright/test';
import { en } from '../../src/i18n/en';
import { vi } from '../../src/i18n/vi';
import { openLab, skipStory, tools } from './support/lab';

test('opens the Galileo experiment at its own address', async ({ page }) => {
  await openLab(page, './#/galileo');
  await expect(page.getByRole('heading', { level: 1, name: en['galileo.title'] })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '#/');
});

test('switches language and remembers it', async ({ page }) => {
  await openLab(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('button', { name: 'Tiếng Việt' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page).toHaveTitle(new RegExp(vi['galileo.title']));
  await page.reload();
  await expect(page.getByRole('button', { name: vi['lab.cut'] })).toBeVisible();
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('button', { name: en['lab.cut'] })).toBeVisible();
});

test.describe('in a Vietnamese browser', () => {
  test.use({ locale: 'vi-VN' });

  test('starts in Vietnamese', async ({ page }) => {
    await openLab(page);
    await expect(page.getByRole('heading', { level: 1, name: vi['galileo.title'] })).toBeVisible();
  });
});

test('explains what to do when the browser has no WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('./#/galileo');
  await expect(page.getByRole('alert')).toContainText(en['site.noWebGL.title']);
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(tools(page).cut).toHaveCount(0);
  await expect(page.getByRole('region', { name: en['story.label'] })).toBeVisible();
  await expect(page.getByText(en['lesson.guess.question'])).toBeVisible();
});

test('tools are large enough for a finger, inside the window, and leave the middle of the scene free', async ({ page }) => {
  await openLab(page);
  await expect(page.getByText(en['lesson.guess.question'])).toBeVisible();
  await skipStory(page);
  const size = page.viewportSize()!;
  // Radio buttons are pressed through their label. The scene has hidden buttons of its own, for keyboards only.
  const overlay = page.locator('header').or(page.getByRole('region', { name: en['lab.controls'] }));
  const targets = overlay.locator('button, select, input[type=range], fieldset label');
  expect(await targets.count()).toBeGreaterThanOrEqual(11);
  for (const target of await targets.all()) {
    const box = (await target.boundingBox())!;
    const name = await target.evaluate((element) => element.outerHTML.slice(0, 80));
    expect(Math.min(box.width, box.height), name).toBeGreaterThanOrEqual(44);
    expect(box.x, name).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, name).toBeLessThanOrEqual(size.width);
    expect(box.y + box.height, name).toBeLessThanOrEqual(size.height);
  }
  for (const y of [0.2, 0.3, 0.45, 0.6, 0.68]) {
    const hit = await page.evaluate(([x, top]) => document.elementFromPoint(x!, top!)?.tagName, [size.width / 2, size.height * y]);
    expect(hit, `at ${y} of the height`).toBe('CANVAS');
  }
});

test.describe('on a narrow 360x640 phone', () => {
  test.use({ viewport: { width: 360, height: 640 } });

  for (const [language, dict] of [
    ['English', en],
    ['Vietnamese', vi],
  ] as const) {
    test(`tool bar buttons fit their text and icons in ${language}`, async ({ page }) => {
      await openLab(page);
      if (language === 'Vietnamese') {
        await page.getByRole('button', { name: 'Tiếng Việt' }).click();
        await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
      }
      const skip = page.getByRole('button', { name: dict['lesson.guess.skip'] });
      if (await skip.isVisible()) {
        await skip.click();
        await expect(skip).toBeHidden();
      }
      const bar = page.getByRole('region', { name: dict['lab.controls'] });
      await expect(bar).toBeVisible();
      const buttons = bar.locator('button');
      expect(await buttons.count()).toBeGreaterThanOrEqual(3);
      for (const button of await buttons.all()) {
        const overflow = await button.evaluate((el) => ({
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          html: el.outerHTML.slice(0, 80),
        }));
        expect(overflow.scrollWidth, overflow.html).toBeLessThanOrEqual(overflow.clientWidth);
        const box = (await button.boundingBox())!;
        expect(Math.min(box.width, box.height), overflow.html).toBeGreaterThanOrEqual(44);
      }
      const cut = page.getByRole('button', { name: dict['lab.cut'], exact: true });
      const icon = cut.locator('svg');
      if (await icon.isVisible()) {
        const cutBox = (await cut.boundingBox())!;
        const iconBox = (await icon.boundingBox())!;
        expect(iconBox.x).toBeGreaterThanOrEqual(cutBox.x);
        expect(iconBox.y).toBeGreaterThanOrEqual(cutBox.y);
        expect(iconBox.x + iconBox.width).toBeLessThanOrEqual(cutBox.x + cutBox.width);
        expect(iconBox.y + iconBox.height).toBeLessThanOrEqual(cutBox.y + cutBox.height);
      }

      // Rope tag label must have at least a 4 px gap from the drawn brass eyelet (outer radius 8.5 px).
      const gaps = await bar.locator('[data-lane]').evaluateAll((tags) =>
        tags.map((tag) => {
          const label = tag.querySelector('label')!;
          const paper = label.closest('div')!.parentElement!;
          const holeRaw = getComputedStyle(tag).getPropertyValue('--hole').trim();
          const holePct = parseFloat(holeRaw) / 100;
          const paperRect = paper.getBoundingClientRect();
          const eyeletLeft = paperRect.left + paperRect.width * holePct - 8.5;
          const labelRect = label.getBoundingClientRect();
          return {
            text: label.textContent,
            gap: eyeletLeft - labelRect.right,
          };
        }),
      );
      expect(gaps).toHaveLength(2);
      for (const { text, gap } of gaps) {
        expect(gap, `gap between "${text}" and eyelet in ${language}`).toBeGreaterThanOrEqual(4);
      }
    });
  }
});

test.describe('on a landscape 844x390 phone', () => {
  test.use({ viewport: { width: 844, height: 390 } });

  for (const [language, dict] of [
    ['English', en],
    ['Vietnamese', vi],
  ] as const) {
    test(`keeps the tool bar compact on one row with clear scene height in ${language}`, async ({ page }) => {
      await openLab(page);
      if (language === 'Vietnamese') {
        await page.getByRole('button', { name: 'Tiếng Việt' }).click();
        await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
      }
      const skip = page.getByRole('button', { name: dict['lesson.guess.skip'] });
      if (await skip.isVisible()) {
        await skip.click();
        await expect(skip).toBeHidden();
      }
      const bar = page.getByRole('region', { name: dict['lab.controls'] });
      await expect(bar).toBeVisible();
      const header = page.locator('header');
      const barBox = (await bar.boundingBox())!;
      const headerBox = (await header.boundingBox())!;
      const freeHeight = barBox.y - (headerBox.y + headerBox.height);
      expect(freeHeight, `free scene height above tool bar in ${language}`).toBeGreaterThanOrEqual(190);

      // Every interactive target stays at least 44 px and inside the viewport without overflowing text.
      const size = page.viewportSize()!;
      const targets = bar.locator('button, select, input[type=range], fieldset label');
      expect(await targets.count()).toBeGreaterThanOrEqual(9);
      for (const target of await targets.all()) {
        const box = (await target.boundingBox())!;
        const info = await target.evaluate((el) => ({
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          html: el.outerHTML.slice(0, 80),
        }));
        expect(Math.min(box.width, box.height), info.html).toBeGreaterThanOrEqual(44);
        expect(box.x, info.html).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, info.html).toBeLessThanOrEqual(size.width);
        expect(box.y + box.height, info.html).toBeLessThanOrEqual(size.height);
        expect(info.scrollWidth, info.html).toBeLessThanOrEqual(info.clientWidth);
      }

      // The center buttons and playback speed strip share one horizontal row.
      const cut = (await bar.getByRole('button', { name: dict['lab.cut'], exact: true }).boundingBox())!;
      const reset = (await bar.getByRole('button', { name: dict['lab.reset'], exact: true }).boundingBox())!;
      const pause = (await bar.getByRole('button', { name: dict['lab.pause'], exact: true }).boundingBox())!;
      const slider = (await bar.locator('input[type=range]').boundingBox())!;
      const cutCenterY = cut.y + cut.height / 2;
      for (const [name, box] of [
        ['reset', reset],
        ['pause', pause],
        ['slider', slider],
      ] as const) {
        expect(Math.abs(box.y + box.height / 2 - cutCenterY), `${name} aligned on one row with cut`).toBeLessThanOrEqual(6);
      }
    });
  }
});
