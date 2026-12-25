/** Helpers for the Eratosthenes page: opening it, reading what is drawn, and taking things with a mouse or a finger. */
import { expect, type CDPSession, type Page } from '@playwright/test';
import type { RootState } from '@react-three/fiber';
import type { Hands, SceneView } from '../../../src/experiments/eratosthenes/scene/hands/hands';
import type { EraStore } from '../../../src/experiments/eratosthenes/state/labStore';
import { STORY_TEXTS } from '../../../src/experiments/eratosthenes/story/texts';
import { STORY_STRIP_PX } from '../../../src/story/metrics';
import type { Point } from './lab';

/** The part of `window.__lab` used by these tests (see scene/testHandle.ts of the experiment). */
interface EraHandle {
  store: EraStore;
  hands: Hands;
  view: SceneView;
  frames: () => number;
  setLabTime: (timeS: number) => void;
  three: () => RootState;
  sunScreen: () => Point;
  cityScreen: () => Point;
  stickTopScreen: (place: 'syene' | 'alexandria' | 'third') => Point;
}

/** The window of the opened page. */
export interface EraWindow {
  __lab: EraHandle;
}

/** The story region and its fold/open strip toggle button, found independently of the active language. */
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

/** Presses the real Skip button on the story guess step when it is visible, so the test starts on the "do" step. */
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

/** Opens the page with the test handle, optionally skips the guess step, and waits until the start view stands still. */
export async function openEra(page: Page, { skip = true, fold = skip }: { skip?: boolean; fold?: boolean } = {}) {
  await page.goto('./?e2e#/eratosthenes');
  await page.waitForFunction(() => ((window as Partial<EraWindow>).__lab?.frames() ?? 0) > 3, null, { timeout: 60_000 });
  if (skip) await skipGuess(page);
  if (fold) await foldSheet(page);
  await waitForStillCamera(page);
}

/** Waits until neither the opening story nor the visitor's last push moves the picture any more. */
export async function waitForStillCamera(page: Page) {
  let last = '';
  await expect.poll(async () => {
    const now = await page.evaluate(async () => {
      const lab = (window as unknown as EraWindow).__lab;
      const start = lab.frames();
      while (lab.frames() < start + 2) await new Promise((resolve) => setTimeout(resolve, 20));
      const top = lab.stickTopScreen('syene');
      // Finely enough that not even the slow end of a glide counts as standing still.
      return `${top.x.toFixed(3)} ${top.y.toFixed(3)}`;
    });
    const still = now === last;
    last = now;
    return still;
  }, { timeout: 60_000 }).toBe(true);
}

/** What the store says and what is drawn. */
export const readEra = (page: Page) => page.evaluate(() => {
  const { store, view } = (window as unknown as EraWindow).__lab;
  return { ...store.getState(), drawnSun: view.sunAngleDeg, drawnDistance: view.distanceStadia, third: view.third, rise: view.count.rise, alexandriaDeg: view.readings.alexandriaDeg };
});

/** Page place of a point of the plane in which the sticks stand. */
export const onPage = (page: Page, x: number, y: number) => page.evaluate(([px, py]) => {
  const { camera, gl } = (window as unknown as EraWindow).__lab.three();
  const box = gl.domElement.getBoundingClientRect();
  const at = camera.position.clone().set(px, py, 0).project(camera);
  return { x: box.left + ((at.x + 1) / 2) * box.width, y: box.top + ((1 - at.y) / 2) * box.height };
}, [x, y] as const);

/** Page place of the sun ball, and of a place on Alexandria's floor. */
export const sunOnPage = (page: Page): Promise<Point> => page.evaluate(() => (window as unknown as EraWindow).__lab.sunScreen());
export const cityOnPage = (page: Page): Promise<Point> => page.evaluate(() => (window as unknown as EraWindow).__lab.cityScreen());

/** Moves the lab clock forward: the count around the Earth takes five seconds, too long to wait for in software. */
export const skipLabTime = (page: Page, seconds: number) => page.evaluate((s) => {
  const lab = (window as unknown as EraWindow).__lab;
  lab.setLabTime(lab.store.now() + s);
}, seconds);

/** A mouse button or finger that is held down over several steps of a test. */
export class Pointer {
  private client: CDPSession | null = null;
  private readonly page: Page;
  private readonly touch: boolean;
  private fingers: Point[] = [];

  constructor(page: Page, touch: boolean) {
    this.page = page;
    this.touch = touch;
  }

  /** Sends all fingers as they lie now. */
  private async send(type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel') {
    this.client ??= await this.page.context().newCDPSession(this.page);
    await this.client.send('Input.dispatchTouchEvent', { type, touchPoints: this.fingers.map(({ x, y }, id) => ({ x, y, id })) });
  }

  /** Presses; with touch a further call puts down a further finger. */
  async down(at: Point) {
    if (this.touch) {
      this.fingers.push(at);
      await this.send('touchStart');
      return;
    }
    await this.page.mouse.move(at.x, at.y);
    await this.page.mouse.down();
  }

  /** Moves the last finger, or the mouse, in a few steps. */
  async move(to: Point) {
    if (!this.touch) {
      await this.page.mouse.move(to.x, to.y, { steps: 4 });
      return;
    }
    const from = this.fingers.at(-1)!;
    for (let i = 1; i <= 4; i++) {
      this.fingers[this.fingers.length - 1] = { x: from.x + ((to.x - from.x) * i) / 4, y: from.y + ((to.y - from.y) * i) / 4 };
      await this.send('touchMove');
    }
  }

  /** Moves the first finger while the others stay where they are. */
  async moveFirst(to: Point) {
    this.fingers[0] = to;
    await this.send('touchMove');
  }

  /** Lifts the mouse button or all fingers. The browser cannot be told to lift only one of several: "touchEnd" always means all. */
  async up() {
    if (!this.touch) {
      await this.page.mouse.up();
      return;
    }
    this.fingers = [];
    await this.send('touchEnd');
  }

  /** The system takes all fingers away. */
  async cancel() {
    this.fingers = [];
    await this.send('touchCancel');
  }
}
