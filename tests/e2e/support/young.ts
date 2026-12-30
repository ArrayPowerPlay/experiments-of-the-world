/**
 * Helpers for the Young double-slit E2E tests: opening the page (with optional WebGL disabling
 * or locale switching), reading store and smoothed bench setup from `window.__lab`, folding or
 * opening the story panel, waiting for still frames, and clicking or dragging scene parts.
 */
import { expect, type Page } from '@playwright/test';
import type { RootState } from '@react-three/fiber';
import type { YoungStore } from '../../../src/experiments/young/state/youngStore';
import { STORY_TEXTS } from '../../../src/experiments/young/story/texts';
import type { ShownYoungSetup } from '../../../src/experiments/young/types';
import { STORY_STRIP_PX } from '../../../src/story/metrics';
import { Pointer } from './era';
import type { Point } from './lab';

export { Pointer };

/**
 * The part of the page's test handle that these tests use. Declared here rather than imported
 * from the browser scene module so test type-checking stays decoupled from scene build globals.
 */
interface YoungHandle {
  store: YoungStore;
  setup: () => ShownYoungSetup;
  frames: () => number;
  three: () => RootState;
  leftShutterScreen: () => Point & { radius: number };
  rightShutterScreen: () => Point & { radius: number };
  knobScreen: () => Point & { radius: number };
  screenCenter: () => Point;
}

/** Window shape of a Young page opened with `?e2e`. */
export interface YoungWindow {
  __lab: YoungHandle;
}

/** Options accepted by `openYoung`. */
export interface OpenYoungOptions {
  /** Skip the initial guess step so the test starts on the bench controls. Defaults to `true`. */
  skip?: boolean;
  /** Fold the story sheet on narrow/low viewports after skipping. Defaults to `skip`. */
  fold?: boolean;
  /** Force WebGL context creation to fail so the fallback UI renders. Defaults to `false`. */
  noWebGL?: boolean;
  /** Language to activate after loading (`'en'` keeps the default, `'vi'` clicks Tiếng Việt). */
  locale?: 'en' | 'vi';
}

/** Returns the story region and its fold/open strip toggle button, independent of active language. */
export function storyFrame(page: Page) {
  const region = page.locator('section[data-layout]');
  return {
    region,
    toggle: region.locator('button[aria-expanded]'),
  };
}

/** Folds the story sheet away on narrow/low viewports where it covers the control bar. */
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

/** Presses the Skip button on the guess step when visible so the test begins on the "do" step. */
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

/**
 * Opens the Young double-slit page, optionally disables WebGL or switches locale, skips the guess
 * step, folds the mobile sheet, and waits for a still camera with ready frames.
 */
export async function openYoung(
  page: Page,
  { skip = true, fold = skip, noWebGL = false, locale = 'en' }: OpenYoungOptions = {},
) {
  if (noWebGL) {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto('./#/young');
  } else {
    await page.goto('./?e2e#/young');
    await page.waitForFunction(() => ((window as Partial<YoungWindow>).__lab?.frames() ?? 0) > 3, null, {
      timeout: 60_000,
    });
  }

  if (skip) await skipGuess(page);
  if (fold) await foldSheet(page);
  if (locale === 'vi') {
    await page.getByRole('button', { name: 'Tiếng Việt' }).click();
  }
  if (!noWebGL) {
    await waitForStillCamera(page);
  }
}

/** Waits until the camera framing glide has come to rest across consecutive rendered frames. */
export async function waitForStillCamera(page: Page) {
  let last = '';
  await expect
    .poll(
      async () => {
        const now = await page.evaluate(async () => {
          const lab = (window as unknown as YoungWindow).__lab;
          const start = lab.frames();
          while (lab.frames() < start + 2) await new Promise((resolve) => setTimeout(resolve, 20));
          const p = lab.screenCenter();
          return `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
        });
        const still = now === last;
        last = now;
        return still;
      },
      { timeout: 60_000 },
    )
    .toBe(true);
}

/** Reads both the Young store state and the smoothed animated bench setup from `window.__lab`. */
export const readYoung = (page: Page) =>
  page.evaluate(() => {
    const { store, setup } = (window as unknown as YoungWindow).__lab;
    const shown = setup();
    return {
      ...store.getState(),
      drawnWavelengthNm: shown.wavelengthNm,
      drawnSlitSeparationUm: shown.slitSeparationUm,
      drawnLeftOpenness: shown.leftOpenness,
      drawnRightOpenness: shown.rightOpenness,
      drawnImaginedBlend: shown.imaginedBlend,
    };
  });

/** Page pixel coordinates and hit radius of the left slit shutter. */
export const leftShutterOnPage = (page: Page): Promise<Point & { radius: number }> =>
  page.evaluate(() => (window as unknown as YoungWindow).__lab.leftShutterScreen());

/** Page pixel coordinates and hit radius of the right slit shutter. */
export const rightShutterOnPage = (page: Page): Promise<Point & { radius: number }> =>
  page.evaluate(() => (window as unknown as YoungWindow).__lab.rightShutterScreen());

/** Page pixel coordinates and hit radius of the brass micrometer knob. */
export const knobOnPage = (page: Page): Promise<Point & { radius: number }> =>
  page.evaluate(() => (window as unknown as YoungWindow).__lab.knobScreen());

/** Page pixel coordinates of the centre of the upright viewing screen. */
export const screenCenterOnPage = (page: Page): Promise<Point> =>
  page.evaluate(() => (window as unknown as YoungWindow).__lab.screenCenter());

/** Current camera position in world coordinates `[x, y, z]`. */
export const cameraPlace = (page: Page): Promise<number[]> =>
  page.evaluate(() => (window as unknown as YoungWindow).__lab.three().camera.position.toArray());
