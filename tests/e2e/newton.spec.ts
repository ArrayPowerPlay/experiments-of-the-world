/**
 * End-to-end tests of the Newton and the prism lesson as a visitor uses it:
 * guess, turning the prism by dragging its glass or brass knob, putting up the board (starting at red),
 * adding the second prism, white light again, imagined world labelled, explanation numbers,
 * challenges noticed, keyboard only, Vietnamese, reduced motion, and without WebGL.
 */
import { expect, test, type Page } from '@playwright/test';
import { NEWTON_TEXTS } from '../../src/experiments/newton/texts';
import { en } from '../../src/i18n/en';
import { vi } from '../../src/i18n/vi';
import { collectProblems } from './support/lab';
import {
  Pointer,
  boardOnPage,
  cameraPlace,
  ensureStoryOpen,
  foldSheet,
  knobOnPage,
  openNewton,
  prismOnPage,
  readNewton,
  storyFrame,
  waitForStillCamera,
} from './support/newton';

// Software drawing: allow generous time for full 3D frames on desktop and mobile.
test.describe.configure({ timeout: 240_000 });

const story = (page: Page) => page.locator('section[data-layout]');
const bar = (page: Page) => page.getByRole('region', { name: en['lab.controls'] });
const barVi = (page: Page) => page.getByRole('region', { name: vi['lab.controls'] });

/** Asserts that the camera did not move while an interactive object was held. */
async function expectCameraAt(page: Page, place: number[]) {
  const now = await cameraPlace(page);
  now.forEach((value, i) => expect(value, `camera ${'xyz'[i]}`).toBeCloseTo(place[i]!, 2));
}

test('guess, board starts at red, second prism keeps red, explanation shows true numbers, challenge noticed, white again, imagined labelled', async ({ page, hasTouch }) => {
  test.setTimeout(240_000);
  const problems = collectProblems(page);
  await openNewton(page, { skip: false });
  const { region, toggle } = storyFrame(page);
  const isSheet = (await region.getAttribute('data-layout')) === 'sheet';

  // 1. Guess step speaks of red light; pick "Still the same one colour".
  await expect(region).toContainText('You take the red light alone');
  await page.getByRole('button', { name: /^Still the same one colour/ }).click();
  if (isSheet) {
    await expect(region).toHaveAttribute('data-open', 'false');
    await waitForStillCamera(page);
  }

  // 2. Put up the board for the first time: it starts at red (650 nm), matching the guess question.
  const boardBtn = bar(page).getByRole('button', { name: NEWTON_TEXTS.boardOn.en });
  const beforeBoardWidth = (await boardBtn.boundingBox())?.width ?? 0;
  await boardBtn.click();
  await expect.poll(async () => (await readNewton(page)).boardNm).toBe(650);
  await expect.poll(async () => Math.round((await readNewton(page)).drawnBoardNm)).toBe(650);
  await expect(bar(page)).toContainText(NEWTON_TEXTS.boardColour.en);
  await expect(bar(page)).toContainText('650 nm');

  // Toggle button keeps its width when its label switches.
  const boardOffBtn = bar(page).getByRole('button', { name: NEWTON_TEXTS.boardOff.en });
  const afterBoardWidth = (await boardOffBtn.boundingBox())?.width ?? 0;
  expect(Math.abs(afterBoardWidth - beforeBoardWidth)).toBeLessThanOrEqual(2);

  // 3. Drag the board vertically to shift the colour away from red, and verify camera stays still.
  const hand = new Pointer(page, hasTouch);
  const boardPos = await boardOnPage(page);
  const camBeforeBoard = await cameraPlace(page);
  await hand.down(boardPos);
  await hand.move({ x: boardPos.x, y: boardPos.y - 36 });
  await expect.poll(async () => (await readNewton(page)).drawnBoardNm).toBeLessThan(645);
  await expectCameraAt(page, camBeforeBoard);
  await hand.up();

  // 4. Add the second prism behind the board (crucial experiment).
  await bar(page).getByRole('button', { name: NEWTON_TEXTS.secondOn.en }).click();
  await expect.poll(async () => (await readNewton(page)).second).toBe(true);

  // 5. Explanation shows true numbers and notices the single-colour challenge.
  await ensureStoryOpen(page);
  await page.getByRole('button', { name: new RegExp(`^3\\. ${en['lesson.explain.title']}`) }).click();
  await expect(page.getByRole('heading', { name: en['lesson.explain.title'] })).toBeVisible();
  const article = region.getByRole('article');
  await expect(article).toContainText('48.7°');
  await expect(article).toContainText('3.4°');
  await expect(article.locator('li[data-challenge="single"]')).toHaveAttribute('data-done', 'true');

  // 6. Take the board away: colours recombine into white light and notice the white challenge.
  if (isSheet) await foldSheet(page);
  await bar(page).getByRole('button', { name: NEWTON_TEXTS.boardOff.en }).click();
  await expect.poll(async () => (await readNewton(page)).board).toBe(false);
  await ensureStoryOpen(page);
  await expect(article.locator('li[data-challenge="white"]')).toHaveAttribute('data-done', 'true');
  if (isSheet) await foldSheet(page);

  // 7. Switch to the imagined world and verify it is clearly labelled as imagined.
  await page.getByRole('radio', { name: /What people believed/ }).check({ force: true });
  await expect.poll(async () => (await readNewton(page)).imagined).toBe(true);
  await expect(page.locator('header')).toContainText(en['world.imagined']);

  // 8. Switch to Vietnamese and check localized short label and decimals.
  await page.getByRole('button', { name: 'Tiếng Việt' }).click();
  await expect(barVi(page)).toContainText('48,7°');
  await expect(barVi(page)).toContainText('3,4°');
  await barVi(page).getByRole('button', { name: NEWTON_TEXTS.boardOn.vi }).click();
  await expect(barVi(page)).toContainText(NEWTON_TEXTS.boardColour.vi);

  // Ensure folded toggle works on mobile after language switch.
  if (isSheet) await expect(toggle).toBeVisible();
  expect(problems).toEqual([]);
});

test('dragging the prism and its front brass knob turns it without moving the camera', async ({ page, hasTouch }) => {
  test.setTimeout(240_000);
  const problems = collectProblems(page);
  await openNewton(page);
  const hand = new Pointer(page, hasTouch);

  // Drag the brass knob in an arc around the prism axis.
  const prism = await prismOnPage(page);
  const knob = await knobOnPage(page);
  const before = await cameraPlace(page);
  await hand.down(knob);
  await hand.move({ x: prism.x + 28, y: prism.y + 42 });
  await expect.poll(async () => Math.abs((await readNewton(page)).drawnTurnDeg)).toBeGreaterThan(1.5);
  await expectCameraAt(page, before);
  await hand.up();

  // Dragging directly on the prism body also turns it smoothly.
  const afterKnob = (await readNewton(page)).drawnTurnDeg;
  const beforePrism = await cameraPlace(page);
  await hand.down({ x: prism.x, y: prism.y });
  await hand.move({ x: prism.x + 45, y: prism.y - 25 });
  await expect.poll(async () => Math.abs((await readNewton(page)).drawnTurnDeg - afterKnob)).toBeGreaterThan(1);
  await expectCameraAt(page, beforePrism);
  await hand.up();

  expect(problems).toEqual([]);
});

test('keyboard only turns the prism and changes glass to crown', async ({ page }) => {
  test.setTimeout(240_000);
  await openNewton(page);
  const slider = page.getByRole('group', { name: NEWTON_TEXTS.handsGroup.en }).getByRole('slider', { name: NEWTON_TEXTS.turn.en });
  await slider.focus();
  await expect(slider).toBeFocused();
  await page.keyboard.press('PageUp');
  await expect.poll(async () => (await readNewton(page)).prismTurnDeg).toBeGreaterThanOrEqual(4);

  const crownBtn = bar(page).getByRole('button', { name: 'Crown' });
  await crownBtn.focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await readNewton(page)).glass).toBe('crown');
  // At +5° turn, crown glass has a true red-violet spread of 1.3° (1.4° at 0°).
  await expect(bar(page)).toContainText('1.3°');

  // Switch to Vietnamese with keyboard.
  await page.getByRole('button', { name: 'Tiếng Việt' }).focus();
  await page.keyboard.press('Enter');
  await expect(barVi(page)).toContainText('1,3°');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(NEWTON_TEXTS.title.vi);
});

test('less motion jumps straight to target values', async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openNewton(page);
  await bar(page).getByRole('slider', { name: NEWTON_TEXTS.turn.en }).fill('12');
  await expect.poll(async () => (await readNewton(page)).drawnTurnDeg).toBe(12);
  await bar(page).getByRole('button', { name: NEWTON_TEXTS.boardOn.en }).click();
  await expect.poll(async () => (await readNewton(page)).drawnBoardNm).toBe(650);
});

test('without WebGL the story can still be read with true numbers', async ({ page }) => {
  test.setTimeout(240_000);
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('./#/newton');
  await expect(page.getByRole('alert')).toContainText(en['site.noWebGL.title']);
  await expect(bar(page)).toHaveCount(0);

  await ensureStoryOpen(page);
  await page.getByRole('button', { name: /^Still the same one colour/ }).click();
  await expect(page.getByRole('heading', { name: en['lesson.explain.title'] })).toBeVisible();
  const article = story(page).getByRole('article');
  await expect(article).toContainText('48.7°');
  await expect(article).toContainText('3.4°');

  await page.getByRole('button', { name: 'Tiếng Việt' }).click();
  await expect(page.getByRole('heading', { name: vi['lesson.explain.title'] })).toBeVisible();
  await expect(article).toContainText('48,7°');
});
