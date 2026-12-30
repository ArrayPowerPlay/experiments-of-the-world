/**
 * End-to-end tests of the Young double-slit lesson as a visitor uses it:
 * guess step, default fringe spacing readout, covering one slit, doubling spacing,
 * red-light widest-colour challenge, imagined particle world labelling, Vietnamese formatting,
 * direct canvas shutter/knob interaction, keyboard-only controls, reduced motion, and no-WebGL fallback.
 */
import { expect, test, type Page } from '@playwright/test';
import { YOUNG_TEXTS } from '../../src/experiments/young/texts';
import { STORY_TEXTS } from '../../src/experiments/young/story/texts';
import { en } from '../../src/i18n/en';
import { vi } from '../../src/i18n/vi';
import { collectProblems } from './support/lab';
import {
  Pointer,
  cameraPlace,
  ensureStoryOpen,
  foldSheet,
  knobOnPage,
  leftShutterOnPage,
  openYoung,
  readYoung,
  storyFrame,
  waitForStillCamera,
} from './support/young';

// Software WebGL drawing: allow generous time for full 3D frames on desktop and mobile.
test.describe.configure({ timeout: 240_000 });

const story = (page: Page) => page.locator('section[data-layout]');
const bar = (page: Page) => page.getByRole('region', { name: en['lab.controls'] });
const barVi = (page: Page) => page.getByRole('region', { name: vi['lab.controls'] });

/** Asserts that the camera did not move while an interactive bench part was clicked or dragged. */
async function expectCameraAt(page: Page, place: number[]) {
  const now = await cameraPlace(page);
  now.forEach((value, i) => expect(value, `camera ${'xyz'[i]}`).toBeCloseTo(place[i]!, 2));
}

test('guess, default 2.75 mm readout, cover left slit, double to 5.50 mm, red widest challenge, imagined labelled, and Vietnamese decimals', async ({ page }) => {
  test.setTimeout(240_000);
  const problems = collectProblems(page);
  await openYoung(page, { skip: false });
  const { region, toggle } = storyFrame(page);
  const isSheet = (await region.getAttribute('data-layout')) === 'sheet';

  // 1. Guess step asks what appears on the screen; pick "Alternating bright and dark stripes".
  await expect(region).toContainText(STORY_TEXTS.question.en);
  await page.getByRole('button', { name: new RegExp(`^${STORY_TEXTS.fringes.en}`) }).click();
  if (isSheet) {
    await expect(region).toHaveAttribute('data-open', 'false');
    await waitForStillCamera(page);
  }

  // 2. Default readout shows exact 2.75 mm (550 nm green, 200 µm slits).
  await expect(bar(page)).toContainText('550 nm');
  await expect(bar(page)).toContainText('200 µm');
  await expect(bar(page)).toContainText('2.75 mm');

  // 3. Cover left slit: fringes vanish, readout shows "—", and vanish challenge is noticed.
  await bar(page).getByRole('button', { name: `${YOUNG_TEXTS.leftSlit.en}: ${YOUNG_TEXTS.slitOpen.en}` }).click();
  await expect.poll(async () => (await readYoung(page)).leftOpen).toBe(false);
  await expect(bar(page)).toContainText('—');

  await ensureStoryOpen(page);
  await page.getByRole('button', { name: new RegExp(`^3\\. ${en['lesson.explain.title']}`) }).click();
  await expect(page.getByRole('heading', { name: en['lesson.explain.title'] })).toBeVisible();
  const article = region.getByRole('article');
  await expect(article.locator('li[data-challenge="vanish"]')).toHaveAttribute('data-done', 'true');
  if (isSheet) await foldSheet(page);

  // 4. Reopen left slit and move separation slider to 100 µm: spacing doubles to 5.50 mm.
  await bar(page).getByRole('button', { name: `${YOUNG_TEXTS.leftSlit.en}: ${YOUNG_TEXTS.slitClosed.en}` }).click();
  await expect.poll(async () => (await readYoung(page)).leftOpen).toBe(true);
  await bar(page).getByRole('slider', { name: YOUNG_TEXTS.separation.en }).fill('100');
  await expect.poll(async () => (await readYoung(page)).slitSeparationUm).toBe(100);
  await expect(bar(page)).toContainText('5.50 mm');

  await ensureStoryOpen(page);
  await expect(article.locator('li[data-challenge="double"]')).toHaveAttribute('data-done', 'true');
  if (isSheet) await foldSheet(page);

  // 5. Set wavelength to red (650 nm): triggers the widest-colour challenge.
  await bar(page).getByRole('slider', { name: YOUNG_TEXTS.wavelength.en }).fill('650');
  await expect.poll(async () => (await readYoung(page)).wavelengthNm).toBe(650);
  await ensureStoryOpen(page);
  await expect(article.locator('li[data-challenge="widest"]')).toHaveAttribute('data-done', 'true');
  if (isSheet) await foldSheet(page);

  // 6. Switch to the imagined particle world: shows IMAGINED label and corpuscle explanation.
  const particleRadio = page.getByRole('radio', { name: new RegExp(YOUNG_TEXTS.switchImagined.en, 'i') });
  await particleRadio.check({ force: true });
  await expect.poll(async () => (await readYoung(page)).imagined).toBe(true);
  await expect(page.locator('header')).toContainText(new RegExp(en['world.imagined'], 'i'));

  await ensureStoryOpen(page);
  await expect(article).toContainText(/imagined particle view/i);
  if (isSheet) await foldSheet(page);

  // 7. Switch to Vietnamese and verify localized decimals (2,75 mm, 5,50 mm) and imagined badge.
  await page.getByRole('button', { name: 'Tiếng Việt' }).click();
  await expect(page.locator('header')).toContainText(new RegExp(vi['world.imagined'], 'i'));

  await page.getByRole('radio', { name: YOUNG_TEXTS.switchReal.vi, exact: true }).check({ force: true });
  await expect.poll(async () => (await readYoung(page)).imagined).toBe(false);
  await barVi(page).getByRole('slider', { name: YOUNG_TEXTS.wavelength.vi }).fill('550');
  await barVi(page).getByRole('slider', { name: YOUNG_TEXTS.separation.vi }).fill('200');
  await expect(barVi(page)).toContainText('2,75 mm');

  await barVi(page).getByRole('slider', { name: YOUNG_TEXTS.separation.vi }).fill('100');
  await expect(barVi(page)).toContainText('5,50 mm');

  if (isSheet) await expect(toggle).toBeVisible();
  expect(problems).toEqual([]);
});

test('clicking the left shutter toggles it and dragging the micrometer knob changes separation without moving the camera', async ({ page, hasTouch }) => {
  test.setTimeout(240_000);
  const problems = collectProblems(page);
  await openYoung(page);
  const hand = new Pointer(page, hasTouch);

  // Click the left slit shutter to close it without moving the camera.
  const shutter = await leftShutterOnPage(page);
  const camBeforeShutter = await cameraPlace(page);
  await hand.down(shutter);
  await hand.up();
  await expect.poll(async () => (await readYoung(page)).leftOpen).toBe(false);
  await expectCameraAt(page, camBeforeShutter);

  // Click it again to reopen once the shutter finishes sliding down to its closed position.
  await expect.poll(async () => (await readYoung(page)).drawnLeftOpenness).toBeLessThan(0.1);
  const shutterAgain = await leftShutterOnPage(page);
  await hand.down(shutterAgain);
  await hand.up();
  await expect.poll(async () => (await readYoung(page)).leftOpen).toBe(true);
  await expectCameraAt(page, camBeforeShutter);

  // Drag the brass micrometer knob to change slit separation without moving the camera.
  const beforeSep = (await readYoung(page)).slitSeparationUm;
  const knob = await knobOnPage(page);
  const camBeforeKnob = await cameraPlace(page);
  await hand.down(knob);
  await hand.move({ x: knob.x + 48, y: knob.y + 18 });
  await expect.poll(async () => Math.abs((await readYoung(page)).slitSeparationUm - beforeSep)).toBeGreaterThan(10);
  await expectCameraAt(page, camBeforeKnob);
  await hand.up();

  expect(problems).toEqual([]);
});

test('keyboard only operates slit toggles, separation slider, and wavelength slider', async ({ page }) => {
  test.setTimeout(240_000);
  const problems = collectProblems(page);
  await openYoung(page);

  // Toggle left slit closed and back open via keyboard.
  const coverLeftBtn = bar(page).getByRole('button', { name: `${YOUNG_TEXTS.leftSlit.en}: ${YOUNG_TEXTS.slitOpen.en}` });
  await coverLeftBtn.focus();
  await expect(coverLeftBtn).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await readYoung(page)).leftOpen).toBe(false);

  const openLeftBtn = bar(page).getByRole('button', { name: `${YOUNG_TEXTS.leftSlit.en}: ${YOUNG_TEXTS.slitClosed.en}` });
  await openLeftBtn.focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await readYoung(page)).leftOpen).toBe(true);

  // Adjust slit separation slider with keyboard arrows.
  const sepSlider = bar(page).getByRole('slider', { name: YOUNG_TEXTS.separation.en });
  const initialSep = (await readYoung(page)).slitSeparationUm;
  await sepSlider.focus();
  await expect(sepSlider).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await readYoung(page)).slitSeparationUm).toBeGreaterThan(initialSep);

  // Adjust wavelength slider with keyboard PageUp.
  const wlSlider = bar(page).getByRole('slider', { name: YOUNG_TEXTS.wavelength.en });
  const initialWl = (await readYoung(page)).wavelengthNm;
  await wlSlider.focus();
  await expect(wlSlider).toBeFocused();
  await page.keyboard.press('PageUp');
  await expect.poll(async () => (await readYoung(page)).wavelengthNm).toBeGreaterThan(initialWl);

  expect(problems).toEqual([]);
});

test('reduced motion jumps straight to target values without lagging', async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openYoung(page);

  await bar(page).getByRole('slider', { name: YOUNG_TEXTS.wavelength.en }).fill('650');
  await expect.poll(async () => (await readYoung(page)).drawnWavelengthNm).toBe(650);

  await bar(page).getByRole('slider', { name: YOUNG_TEXTS.separation.en }).fill('120');
  await expect.poll(async () => (await readYoung(page)).drawnSlitSeparationUm).toBe(120);

  await bar(page).getByRole('button', { name: `${YOUNG_TEXTS.leftSlit.en}: ${YOUNG_TEXTS.slitOpen.en}` }).click();
  await expect.poll(async () => (await readYoung(page)).drawnLeftOpenness).toBe(0);
});

test('without WebGL the full Young story panel still renders with true numbers and zero console errors', async ({ page }) => {
  test.setTimeout(240_000);
  const problems = collectProblems(page);
  await openYoung(page, { skip: false, fold: false, noWebGL: true });

  await expect(page.getByRole('alert')).toContainText(en['site.noWebGL.title']);
  await expect(bar(page)).toHaveCount(0);

  await ensureStoryOpen(page);
  await page.getByRole('button', { name: new RegExp(`^${STORY_TEXTS.fringes.en}`) }).click();
  await expect(page.getByRole('heading', { name: en['lesson.explain.title'] })).toBeVisible();
  const article = story(page).getByRole('article');
  await expect(article).toContainText('550 nm');
  await expect(article).toContainText('200 µm');
  await expect(article).toContainText('2.75 mm');

  await page.getByRole('button', { name: 'Tiếng Việt' }).click();
  await expect(page.getByRole('heading', { name: vi['lesson.explain.title'] })).toBeVisible();
  await expect(article).toContainText('2,75 mm');
  expect(problems).toEqual([]);
});
