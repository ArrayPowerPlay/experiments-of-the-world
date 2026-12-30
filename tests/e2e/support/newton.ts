/**
 * Helpers for the Newton page: opening it, reading store/drawn state, folding/opening the story,
 * and dragging the prism, its brass knob, or the aperture board with mouse or touch.
 */
import { expect, type Page } from '@playwright/test';
import type { RootState } from '@react-three/fiber';
import type { view } from '../../../src/experiments/newton/scene/hands/hands';
import type { NewtonStore } from '../../../src/experiments/newton/state/newtonStore';
import { STORY_TEXTS } from '../../../src/experiments/newton/story/texts';
import { STORY_STRIP_PX } from '../../../src/story/metrics';
import { Pointer } from './era';
import type { Point } from './lab';

export { Pointer };

/**
 * The part of the page's test handle that these tests use. Written out here and not imported from the scene,
 * because that file is made for the browser build and does not type-check among the tests.
 */
interface NewtonHandle {
  store: NewtonStore;
  view: typeof view;
  frames: () => number;
  three: () => RootState;
  prismScreen: () => Point & { radius: number };
  knobScreen: () => Point & { radius: number };
  boardScreen: () => Point & { halfW: number; halfH: number };
}

/** The window of the opened Newton page. */
export interface NewtonWindow {
  __lab: NewtonHandle;
}

/** The story region and its fold/open strip toggle button, found independently of language. */
export function storyFrame(page: Page) {
  const region = page.locator('section[data-layout]');
  return {
    region,
    toggle: region.locator('button[aria-expanded]'),
  };
}

/** Folds the story away where it lies over the tools (narrow and low windows). */
export async function foldSheet(page: Page) {
  const { region, toggle } = storyFrame(page);
  if ((await region.getAttribute('data-layout')) !== 'sheet' || (await region.getAttribute('data-open')) !== 'true') return;
  await toggle.click();
  await expect(region).toHaveAttribute('data-open', 'false');
}

/** Opens the story panel or sheet if it is currently folded. */
export async function ensureStoryOpen(page: Page) {
  const { region, toggle } = storyFrame(page);
  if ((await region.getAttribute('data-open')) === 'false') {
    await toggle.click();
    await expect(region).toHaveAttribute('data-open', 'true');
  }
}

/** Presses the Skip button on the guess step when visible so the test starts on the "do" step. */
export async function skipGuess(page: Page) {
  const skip = page.getByRole('button', { name: STORY_TEXTS.skip.en });
  if (await skip.isVisible()) {
    await skip.click();
    await expect(skip).toBeHidden();
    const { region } = storyFrame(page);
    if ((await region.getAttribute('data-layout')) === 'sheet') {
      await expect(region).toHaveAttribute('data-open', 'false');
      await expect
        .poll(async () => {
          const box = await region.boundingBox();
          const viewport = page.viewportSize();
          return box && viewport ? viewport.height - box.y : 0;
        })
        .toBeLessThanOrEqual(STORY_STRIP_PX + 2);
    }
  }
}

/** Opens the Newton page with the test handle, optionally skips the guess, and waits for a still camera. */
export async function openNewton(page: Page, { skip = true, fold = skip }: { skip?: boolean; fold?: boolean } = {}) {
  await page.goto('./?e2e#/newton');
  await page.waitForFunction(() => ((window as Partial<NewtonWindow>).__lab?.frames() ?? 0) > 3, null, { timeout: 60_000 });
  if (skip) await skipGuess(page);
  if (fold) await foldSheet(page);
  await waitForStillCamera(page);
}

/** Waits until the camera framing glide has come to rest. */
export async function waitForStillCamera(page: Page) {
  let last = '';
  await expect
    .poll(async () => {
      const now = await page.evaluate(async () => {
        const lab = (window as unknown as NewtonWindow).__lab;
        const start = lab.frames();
        while (lab.frames() < start + 2) await new Promise((resolve) => setTimeout(resolve, 20));
        const p = lab.prismScreen();
        return `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
      });
      const still = now === last;
      last = now;
      return still;
    }, { timeout: 60_000 })
    .toBe(true);
}

/** Reads both the store state and the smoothed drawn values. */
export const readNewton = (page: Page) =>
  page.evaluate(() => {
    const { store, view } = (window as unknown as NewtonWindow).__lab;
    return {
      ...store.getState(),
      drawnTurnDeg: view.prismTurnDeg,
      drawnBoardNm: view.boardNm,
    };
  });

/** Page pixel coordinates of the first prism, its brass turning knob, and the aperture board hole. */
export const prismOnPage = (page: Page): Promise<Point & { radius: number }> =>
  page.evaluate(() => (window as unknown as NewtonWindow).__lab.prismScreen());
export const knobOnPage = (page: Page): Promise<Point & { radius: number }> =>
  page.evaluate(() => (window as unknown as NewtonWindow).__lab.knobScreen());
export const boardOnPage = (page: Page): Promise<Point & { halfW: number; halfH: number }> =>
  page.evaluate(() => (window as unknown as NewtonWindow).__lab.boardScreen());

/** Current camera position in world coordinates. */
export const cameraPlace = (page: Page) =>
  page.evaluate(() => (window as unknown as NewtonWindow).__lab.three().camera.position.toArray());
