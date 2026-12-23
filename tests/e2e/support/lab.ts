/** Helpers that open the Galileo page and find its tools, in the words a visitor sees. */
import { expect, type Page } from '@playwright/test';
import { EARTH, OBJECTS, fallTime } from '../../../src/experiments/galileo/physics';
import type { ObjectId } from '../../../src/experiments/galileo/types';
import { en } from '../../../src/i18n/en';

/** The fall time as the English page writes it. */
export function expectedTime(id: ObjectId, heightM: number): string {
  return `${fallTime(OBJECTS[id], EARTH, heightM).toFixed(2)} s`;
}

/** Collects everything the page reports as an error. Call it before opening the page. */
export function collectProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  return problems;
}

/** Opens the experiment in English and waits for the canvas. */
export async function openLab(page: Page, path = './') {
  await page.goto(path);
  await expect(page.locator('canvas')).toBeVisible({ timeout: 60_000 });
}

/** Finds the parts of the tool bar. */
export function tools(page: Page) {
  return {
    objectOn: (lane: 0 | 1) => page.getByRole('combobox', { name: en[`lab.rope.${lane}`] }),
    heightOf: (lane: 0 | 1) => page.getByTestId(`height-${lane}`),
    fallTimeOf: (lane: 0 | 1) => page.getByTestId(`fall-time-${lane}`),
    dropHeight: page.getByRole('slider', { name: en['lab.dropHeight'] }),
    cut: page.getByRole('button', { name: en['lab.cut'] }),
    reset: page.getByRole('button', { name: en['lab.reset'] }),
    pause: page.getByRole('button', { name: en['lab.pause'] }),
    play: page.getByRole('button', { name: en['lab.play'], exact: true }),
    speed: (label: string) => page.getByRole('radio', { name: label, exact: true }),
  };
}

/** A place on the page, in pixels. */
export interface Point {
  x: number;
  y: number;
}

/** The part of `window.__lab` used by these tests (see scene/rig/testHandle.ts). */
interface LabHandle {
  hands: { step: (realDeltaS: number) => void };
  frames: () => number;
  setLabTime: (timeS: number) => void;
  ropeScreen: (lane: 0 | 1) => { top: Point; bottom: Point } | null;
  store: { getState: () => { rigHeightM: number; bodies: { mode: string; heightM: number; releasedAtS: number | null }[] } };
}

/** The window of a page opened with `openLabWithHandle`. */
export interface HandleWindow {
  __lab: LabHandle;
}

/** True when the page offers the test handle. */
export const hasHandle = (page: Page) => page.evaluate(() => '__lab' in window);

/** Opens the experiment with the test handle switched on and waits until the scene has drawn some frames. */
export async function openLabWithHandle(page: Page) {
  await openLab(page, './?e2e#/galileo');
  await page.waitForFunction(() => ((window as Partial<HandleWindow>).__lab?.frames() ?? 0) > 5, null, { timeout: 60_000 });
}

/** Waits until the scene has drawn this many further frames. */
export async function waitForMoreFrames(page: Page, count: number) {
  const start = await page.evaluate(() => (window as unknown as HandleWindow).__lab.frames());
  await page.waitForFunction((n) => (window as unknown as HandleWindow).__lab.frames() >= n, start + count, { timeout: 60_000 });
}

/** Waits until the beam has arrived at exactly this height: on screen it looks still a little earlier. */
export async function waitForBeam(page: Page, heightM: number) {
  const height = () => page.evaluate(() => (window as unknown as HandleWindow).__lab.store.getState().rigHeightM);
  await expect.poll(height, { timeout: 30_000 }).toBe(heightM);
}

/** Both objects as the lab knows them. */
export const readBodies = (page: Page) => page.evaluate(() => (window as unknown as HandleWindow).__lab.store.getState().bodies);

/**
 * Moves the lab clock past the landing of both objects. A busy machine without a graphics card may draw one frame in
 * three seconds, and a fall needs about thirty. The keyboard test uses a
 * short drop instead and lets the clock run by itself until the landing.
 */
export async function skipToLanding(page: Page) {
  await page.evaluate(() => {
    const { setLabTime, store } = (window as unknown as HandleWindow).__lab;
    setLabTime(Math.max(...store.getState().bodies.map((body) => body.releasedAtS ?? 0)) + 5);
  });
}
