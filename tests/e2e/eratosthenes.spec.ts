/**
 * The hands of the Eratosthenes lesson as a visitor uses them: mouse or finger, keyboard, tools; and what the page then says.
 * The `desktop` project uses the mouse, `mobile` a finger.
 */
import { expect, test, type Page } from '@playwright/test';
import { DISTANCE_RANGE, SUN_RANGE, placeOnEarth, sunPlace } from '../../src/experiments/eratosthenes/layout';
import { STORY_TEXTS } from '../../src/experiments/eratosthenes/story/texts';
import { ERA_TEXTS } from '../../src/experiments/eratosthenes/texts';
import { en } from '../../src/i18n/en';
import { vi } from '../../src/i18n/vi';
import { cityOnPage, ensureStoryOpen, foldSheet, onPage, openEra, Pointer, readEra, skipLabTime, storyFrame, sunOnPage, waitForStillCamera, type EraWindow } from './support/era';
import { collectProblems, type Point } from './support/lab';

// Software drawing: a visit costs up to a minute, and the longest of these tests need two minutes even when nothing goes wrong.
test.describe.configure({ timeout: 240_000 });

/** Page place of the sun ball at an angle. */
const sunAt = (page: Page, deg: number) => onPage(page, sunPlace(deg)[0], sunPlace(deg)[1]);
/** The story and its folded strip, in which the present prompt stands; found without its name, which changes with the language. */
const story = (page: Page) => page.locator('section[data-layout]');
/** Tools of the lower bar. */
const bar = (page: Page) => page.getByRole('region', { name: en['lab.controls'] });
/** Distance of the camera from the scene, to see whether somebody zoomed or turned. */
const cameraPlace = (page: Page) => page.evaluate(() => (window as unknown as EraWindow).__lab.three().camera.position.toArray());
/** The camera did not move. Three decimals are far below a pixel; the last rest of a spring that comes to a stop is smaller still. */
async function expectCameraAt(page: Page, place: number[]) {
  const now = await cameraPlace(page);
  now.forEach((value, i) => expect(value, `camera ${'xyz'[i]}`).toBeCloseTo(place[i]!, 3));
}

test('dragging the sun over the well makes the discovery, and starting over takes it back', async ({ page, hasTouch }) => {
  const problems = collectProblems(page);
  await openEra(page);
  await expect(story(page)).toContainText(ERA_TEXTS.promptStart.en);
  await expect(page.getByTestId('angle-alexandria')).toHaveText('29.2°');
  await expect(page.getByTestId('angle-syene')).toHaveText('22.0°');

  // Let go one degree beside noon: the sun glides to exactly straight above the well.
  const hand = new Pointer(page, hasTouch);
  await hand.down(await sunOnPage(page));
  await hand.move(await sunAt(page, -1));
  await expect.poll(async () => (await readEra(page)).drawnSun).toBeCloseTo(-1, 0);
  await hand.up();
  // The mouse still lies on the sun: the open hand stays.
  if (!hasTouch) await expect(page.locator('canvas')).toHaveCSS('cursor', 'grab');
  await expect.poll(async () => (await readEra(page)).sunAngleDeg).toBe(0);
  await expect(page.getByTestId('angle-alexandria')).toHaveText('7.2°');
  await expect(page.getByTestId('angle-syene')).toHaveText('0.0°');
  await expect(bar(page)).toContainText(ERA_TEXTS.wellFull.en);

  await skipLabTime(page, 5.2);
  await expect(story(page)).toContainText('5,000 × 50 = 250,000 stadia around the Earth');
  expect((await readEra(page)).rise).toBe(1);

  await bar(page).getByRole('button', { name: ERA_TEXTS.reset.en }).click();
  await expect.poll(async () => readEra(page)).toMatchObject({ sunAngleDeg: SUN_RANGE.start, drawnSun: SUN_RANGE.start, countFromS: null, rise: 0 });
  expect(problems).toEqual([]);
});

test('taking the sun in the middle of a glide stops it in the hand', async ({ page, hasTouch }) => {
  await openEra(page);
  // The page stops drawing, so that the middle of the glide does not depend on the speed of this machine.
  const place = await page.evaluate(async () => {
    const lab = (window as unknown as EraWindow).__lab;
    lab.three().setFrameloop('never');
    // One frame may still be queued, and "never" gives it a step of many seconds, which would end the glide: let it pass first.
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    lab.hands.goTo('sun', 10);
    lab.hands.step(0.1);
    return { ...lab.sunScreen(), deg: lab.view.sunAngleDeg };
  });
  expect(place.deg).toBeGreaterThan(SUN_RANGE.start);
  expect(place.deg).toBeLessThan(10);
  const hand = new Pointer(page, hasTouch);
  await hand.down(place);
  await page.evaluate(() => (window as unknown as EraWindow).__lab.three().setFrameloop('always'));
  await waitForStillCamera(page);
  expect((await readEra(page)).drawnSun).toBeCloseTo(place.deg, 6);
  await hand.up();
  await waitForStillCamera(page);
  expect((await readEra(page)).drawnSun).toBeCloseTo(place.deg, 6);
});

test("Alexandria's floor slides along the ground and settles on a full hundred", async ({ page, hasTouch }) => {
  await openEra(page);
  const hand = new Pointer(page, hasTouch);
  const from = await cityOnPage(page);
  const [here, there] = [placeOnEarth(DISTANCE_RANGE.start), placeOnEarth(3500)];
  const [a, b] = [await onPage(page, here.x, here.y), await onPage(page, there.x, there.y)];
  const before = await cameraPlace(page);
  await hand.down(from);
  await hand.move({ x: from.x + b.x - a.x, y: from.y + b.y - a.y });
  await hand.up();
  await expect.poll(async () => (await readEra(page)).distanceStadia % DISTANCE_RANGE.step).toBe(0);
  const { distanceStadia, alexandriaDeg } = await readEra(page);
  expect(Math.abs(distanceStadia - 3500)).toBeLessThanOrEqual(200);
  expect(alexandriaDeg).toBeCloseTo((distanceStadia * 360) / 250_000 - SUN_RANGE.start, 9);
  await expect(bar(page)).toContainText(`${distanceStadia.toLocaleString('en')} stadia`);
  await expectCameraAt(page, before);
});

test('a second finger neither zooms nor shakes the sun out of the hand', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'needs two fingers');
  await openEra(page);
  const hand = new Pointer(page, true);
  await hand.down(await sunOnPage(page));
  await hand.move(await sunAt(page, -10));
  await expect.poll(async () => (await readEra(page)).drawnSun).toBeCloseTo(-10, 1);
  const held = (await readEra(page)).drawnSun;
  const before = await cameraPlace(page);
  const { width, height } = page.viewportSize()!;
  const free: Point = { x: width * 0.2, y: height * 0.25 };
  await hand.down(free);
  await hand.move({ x: free.x + 80, y: free.y + 60 });
  await waitForStillCamera(page);
  expect((await readEra(page)).drawnSun).toBeCloseTo(held, 3);
  await expectCameraAt(page, before);
  // The first finger still holds the sun; when the system takes it away, the camera is free again.
  await hand.moveFirst(await sunAt(page, -5));
  await expect.poll(async () => (await readEra(page)).drawnSun).toBeCloseTo(-5, 0);
  await hand.cancel();
  await hand.down(free);
  await hand.move({ x: free.x + 80, y: free.y });
  await hand.up();
  await expect.poll(async () => Math.abs((await cameraPlace(page))[0] - before[0])).toBeGreaterThan(0.5);
});

test('leaving the page or losing the window opens the hand', async ({ page, hasTouch }) => {
  // Three whole scenes, one after the other.
  test.setTimeout(420_000);
  await openEra(page);
  const hand = new Pointer(page, hasTouch);
  await hand.down(await sunOnPage(page));
  await hand.move(await sunAt(page, -12));
  await expect.poll(async () => (await readEra(page)).drawnSun).toBeCloseTo(-12, 0);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await hand.move(await sunAt(page, -4));
  await waitForStillCamera(page);
  expect((await readEra(page)).drawnSun).toBeCloseTo(-12, 0);
  await hand.up();

  await hand.down(await sunOnPage(page));
  await page.evaluate(() => { window.location.hash = '#/galileo'; });
  await expect(page.getByRole('heading', { level: 1, name: en['galileo.title'] })).toBeVisible();
  await hand.up();
  await page.evaluate(() => { window.location.hash = '#/eratosthenes'; });
  await page.waitForFunction(() => {
    const lab = (window as Partial<EraWindow>).__lab;
    return lab !== undefined && 'sunScreen' in lab && lab.frames() > 3;
  }, null, { timeout: 60_000 });
  await waitForStillCamera(page);
  expect((await readEra(page)).drawnSun).toBeCloseTo(-12, 0);
  const before = await cameraPlace(page);
  const { width, height } = page.viewportSize()!;
  await hand.down({ x: width * 0.12, y: height * 0.3 });
  await hand.move({ x: width * 0.35, y: height * 0.3 });
  await hand.up();
  await expect.poll(async () => Math.abs((await cameraPlace(page))[0] - before[0])).toBeGreaterThan(0.5);
});

test('the whole way with the keyboard alone', async ({ page }) => {
  await openEra(page);
  const sun = page.getByRole('group', { name: ERA_TEXTS.handsGroup.en }).getByRole('slider', { name: ERA_TEXTS.sun.en });
  const distance = page.getByRole('group', { name: ERA_TEXTS.handsGroup.en }).getByRole('slider', { name: ERA_TEXTS.distance.en });
  for (let i = 0; i < 12 && !(await sun.evaluate((element) => element === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(sun).toBeFocused();
  await expect.poll(() => page.evaluate(() => (window as unknown as EraWindow).__lab.view.glow.sun)).toBeGreaterThan(0.5);
  await page.keyboard.press('End');
  await expect(sun).toHaveValue('10');
  await expect.poll(async () => (await readEra(page)).drawnSun).toBe(10);
  // Passing noon on the way to the end is no discovery.
  expect((await readEra(page)).countFromS).toBeNull();
  await page.keyboard.press('PageDown');
  await page.keyboard.press('PageDown');
  await expect(sun).toHaveAttribute('aria-valuetext', '0.0°, shadow in Alexandria 7.2°');
  await expect.poll(async () => (await readEra(page)).sunAngleDeg).toBe(0);
  expect((await readEra(page)).countFromS).not.toBeNull();
  await page.keyboard.press('ArrowLeft');
  await expect(sun).toHaveValue('-0.5');

  await page.keyboard.press('Tab');
  await expect(distance).toBeFocused();
  await page.keyboard.press('PageUp');
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await readEra(page)).distanceStadia).toBe(5600);
  const reset = bar(page).getByRole('button', { name: ERA_TEXTS.reset.en });
  for (let i = 0; i < 8 && !(await reset.evaluate((element) => element === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(reset).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(async () => readEra(page)).toMatchObject({ drawnSun: SUN_RANGE.start, drawnDistance: DISTANCE_RANGE.start });
});

test('the third city tells round and flat apart, in both languages', async ({ page }) => {
  await openEra(page);
  await page.getByRole('radio', { name: /Flat Earth/ }).check({ force: true });
  await expect(story(page)).toContainText(ERA_TEXTS.flatTwo.en);
  await bar(page).getByRole('button', { name: ERA_TEXTS.addThird.en }).click();
  // Its shadow would not fit on the block with a winter sun, so the sun comes along.
  await expect.poll(async () => readEra(page)).toMatchObject({ drawnSun: SUN_RANGE.minWithThird, third: 1 });
  await bar(page).getByRole('slider', { name: ERA_TEXTS.sun.en }).fill('0');
  await expect(story(page)).toContainText('Flat Earth says 32.3°. The real shadow is 36.0°, because the ground curves.');
  await page.getByRole('button', { name: 'Tiếng Việt' }).click();
  await expect(story(page)).toContainText('Trái Đất phẳng đoán 32,3°. Bóng thật là 36,0°, vì mặt đất cong.');
  await expect(page.getByTestId('angle-alexandria')).toHaveText('7,2°');
});

test('less motion: every result is there at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openEra(page);
  await bar(page).getByRole('slider', { name: ERA_TEXTS.sun.en }).fill('0');
  await expect(story(page)).toContainText('5,000 × 50 = 250,000 stadia around the Earth');
  expect(await readEra(page)).toMatchObject({ drawnSun: 0, rise: 1 });
});

test('without WebGL the story can still be read', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('./#/eratosthenes');
  await expect(page.getByRole('alert')).toContainText(en['site.noWebGL.title']);
  await expect(bar(page)).toHaveCount(0);

  // Step 2 ("Do it yourself") says why the sun cannot be dragged, and still leads to the other lesson.
  await ensureStoryOpen(page);
  await page.getByRole('button', { name: new RegExp(`^2\\. ${en['lesson.do.title']}`) }).click();
  await expect(story(page)).toContainText(STORY_TEXTS.noScene.en);
  await expect(page.getByRole('link', { name: STORY_TEXTS.toGalileo.en })).toBeVisible();

  // Returning to step 1 and making a guess opens the explanation using 5,000 stadia.
  await page.getByRole('button', { name: new RegExp(`^1\\. ${en['lesson.guess.title']}`) }).click();
  await page.getByRole('button', { name: /^The whole way round/ }).click();
  await expect(page.getByRole('heading', { name: en['lesson.explain.title'] })).toBeVisible();
  const article = story(page).getByRole('article');
  await expect(article).toContainText('5,000');
  await expect(article).toContainText('7.2°');
  await expect(article).toContainText('50');
  await expect(article).toContainText('250,000');
});

test('guess, drag to noon, explain, change distance to 3,000, Dig deeper, Vietnamese, and start over', async ({ page, hasTouch }) => {
  const problems = collectProblems(page);
  await openEra(page, { skip: false });
  const { region, toggle } = storyFrame(page);
  const isSheet = (await region.getAttribute('data-layout')) === 'sheet';

  // 1. Visitor starts on step 1 and guesses "The whole way round".
  await expect(region).toContainText('To find the distance all the way round the Earth');
  await page.getByRole('button', { name: /^The whole way round/ }).click();
  if (isSheet) {
    await expect(region).toHaveAttribute('data-open', 'false');
    await waitForStillCamera(page);
  }

  // 2. Drag the sun to noon and finish the 5 s count.
  const hand = new Pointer(page, hasTouch);
  await hand.down(await sunOnPage(page));
  await hand.move(await sunAt(page, 0));
  await expect.poll(async () => (await readEra(page)).drawnSun).toBeCloseTo(0, 0);
  await hand.up();
  await expect.poll(async () => (await readEra(page)).sunAngleDeg).toBe(0);
  await skipLabTime(page, 5.2);

  // On phones the sheet must stay folded after success until the visitor opens it.
  if (isSheet) {
    await expect(region).toHaveAttribute('data-open', 'false');
    await expect(toggle).toContainText('5,000 × 50 = 250,000 stadia around the Earth');
    await toggle.click();
    await expect(region).toHaveAttribute('data-open', 'true');
  }

  // 3. Explanation shows the visitor's own distance (5,000) and angle (7.2°).
  await expect(page.getByRole('heading', { name: en['lesson.explain.title'] })).toBeVisible();
  const article = region.getByRole('article');
  await expect(article).toContainText('You guessed the whole way round');
  await expect(article).toContainText('5,000');
  await expect(article).toContainText('7.2°');
  await expect(article).toContainText('50');
  await expect(article).toContainText('250,000');

  // 4. Change the distance to 3,000 stadia with the slider and check live numbers (4.3°, 83.3).
  if (isSheet) await foldSheet(page);
  await bar(page).getByRole('slider', { name: ERA_TEXTS.distance.en }).fill('3000');
  await expect.poll(async () => (await readEra(page)).distanceStadia).toBe(3000);
  await ensureStoryOpen(page);
  await expect(article).toContainText('3,000');
  await expect(article).toContainText('4.3°');
  await expect(article).toContainText('83.3');
  // A new distance is counted from the beginning. Then two of the three challenges carry the stamp.
  await skipLabTime(page, 5.2);
  await expect(article.locator('li[data-done="true"]')).toHaveCount(2);

  // 5. Open "Dig deeper".
  const deep = article.locator('details');
  await expect(deep).not.toHaveAttribute('open', '');
  await deep.locator('summary', { hasText: en['lesson.deep.title'] }).click();
  await expect(deep).toHaveAttribute('open', '');
  await expect(deep).toContainText(en['lesson.deep.example']);
  await expect(deep).toContainText(en['lesson.deep.simplified']);

  // 6. Switch to Vietnamese and verify localized explanation numbers for 3,000 stadia.
  await page.getByRole('button', { name: 'Tiếng Việt' }).click();
  await expect(page.getByRole('heading', { name: vi['lesson.explain.title'] })).toBeVisible();
  await expect(article).toContainText('3.000');
  await expect(article).toContainText('4,3°');
  await expect(article).toContainText('83,3');
  await expect(article).toContainText('250.000');

  // 7. Start over clears the guess and resets the experiment.
  if (isSheet) await foldSheet(page);
  await page.getByRole('button', { name: ERA_TEXTS.reset.vi }).click();
  await expect.poll(async () => readEra(page)).toMatchObject({
    sunAngleDeg: SUN_RANGE.start,
    drawnSun: SUN_RANGE.start,
    distanceStadia: DISTANCE_RANGE.start,
    countFromS: null,
    rise: 0,
  });
  await ensureStoryOpen(page);
  await expect(page.getByRole('heading', { name: vi['lesson.guess.title'] })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Cả vòng/ })).toHaveAttribute('aria-pressed', 'false');
  expect(problems).toEqual([]);
});

test('keyboard only from guess to noon to explanation', async ({ page }) => {
  await openEra(page, { skip: false });
  const { region, toggle } = storyFrame(page);
  const isSheet = (await region.getAttribute('data-layout')) === 'sheet';

  // Choose the guess with Enter.
  const wholeWay = page.getByRole('button', { name: /^The whole way round/ });
  await wholeWay.focus();
  await expect(wholeWay).toBeFocused();
  await page.keyboard.press('Enter');

  if (isSheet) {
    await expect(region).toHaveAttribute('data-open', 'false');
  }

  // Move the sun to noon using the keyboard slider.
  const sun = page.getByRole('group', { name: ERA_TEXTS.handsGroup.en }).getByRole('slider', { name: ERA_TEXTS.sun.en });
  await sun.focus();
  await expect(sun).toBeFocused();
  await page.keyboard.press('End');
  await expect(sun).toHaveValue('10');
  await page.keyboard.press('PageDown');
  await page.keyboard.press('PageDown');
  await expect.poll(async () => (await readEra(page)).sunAngleDeg).toBe(0);
  await skipLabTime(page, 5.2);

  // On phones open the folded sheet with Enter.
  if (isSheet) {
    await expect(region).toHaveAttribute('data-open', 'false');
    await toggle.focus();
    await expect(toggle).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(region).toHaveAttribute('data-open', 'true');
  }

  await expect(page.getByRole('heading', { name: en['lesson.explain.title'] })).toBeVisible();
  const article = region.getByRole('article');
  await expect(article).toContainText('5,000');
  await expect(article).toContainText('7.2°');
});

test('true story and last step show source links', async ({ page }) => {
  await openEra(page, { skip: false });
  const { region } = storyFrame(page);
  await ensureStoryOpen(page);

  // Step 4: The true story.
  await page.getByRole('button', { name: new RegExp(`^4\\. ${en['lesson.story.title']}`) }).click();
  await expect(page.getByRole('heading', { name: en['lesson.story.title'] })).toBeVisible();
  const storyLinks = region.locator('a[href^="https://"]');
  await expect(storyLinks.first()).toBeVisible();
  await expect(region.getByRole('heading', { name: en['lesson.sources'] })).toBeVisible();

  // Step 5: How it changed the world.
  await page.getByRole('button', { name: new RegExp(`^5\\. ${en['lesson.change.title']}`) }).click();
  await expect(page.getByRole('heading', { name: en['lesson.change.title'] })).toBeVisible();
  const changeLinks = region.locator('a[href^="https://"]');
  await expect(changeLinks.first()).toBeVisible();
  await expect(region.getByRole('heading', { name: en['lesson.sources'] })).toBeVisible();
});

test('full visitor journey: noon, 250,000, flat Earth, third city, Vietnamese, and start over', async ({ page, hasTouch }) => {
  const problems = collectProblems(page);
  await openEra(page);
  await expect(story(page)).toContainText(ERA_TEXTS.promptStart.en);

  // 1. Drag the sun over the well to noon with mouse or finger.
  const hand = new Pointer(page, hasTouch);
  await hand.down(await sunOnPage(page));
  await hand.move(await sunAt(page, 0));
  await hand.up();
  await expect.poll(async () => (await readEra(page)).sunAngleDeg).toBe(0);
  await expect(page.getByTestId('angle-alexandria')).toHaveText('7.2°');
  await expect(page.getByTestId('angle-syene')).toHaveText('0.0°');

  // 2. Count around the Earth ends at 250,000 stadia.
  await skipLabTime(page, 5.2);
  await expect(story(page)).toContainText('5,000 × 50 = 250,000 stadia around the Earth');
  expect((await readEra(page)).rise).toBe(1);

  // 3. Switch to the flat Earth model.
  await page.getByRole('radio', { name: /Flat Earth/ }).check({ force: true });
  await expect(story(page)).toContainText(ERA_TEXTS.flatTwo.en);

  // 4. Add the third city and verify both the flat guess (32.3°) and real shadow (36.0°).
  await bar(page).getByRole('button', { name: ERA_TEXTS.addThird.en }).click();
  await expect.poll(async () => readEra(page)).toMatchObject({ third: 1, sunAngleDeg: 0 });
  await expect(story(page)).toContainText('Flat Earth says 32.3°. The real shadow is 36.0°, because the ground curves.');
  await expect(story(page).locator('li[data-challenge="flat"]')).toHaveAttribute('data-done', 'true');

  // 5. Switch to Vietnamese and check localized decimals and prompt.
  await page.getByRole('button', { name: 'Tiếng Việt' }).click();
  await expect(story(page)).toContainText('Trái Đất phẳng đoán 32,3°. Bóng thật là 36,0°, vì mặt đất cong.');
  await expect(page.getByTestId('angle-alexandria')).toHaveText('7,2°');
  await expect(page.getByTestId('angle-syene')).toHaveText('0,0°');

  // 6. Start over resets everything back to the start of the lesson.
  await page.getByRole('button', { name: ERA_TEXTS.reset.vi }).click();
  await expect.poll(async () => readEra(page)).toMatchObject({
    sunAngleDeg: SUN_RANGE.start,
    drawnSun: SUN_RANGE.start,
    distanceStadia: DISTANCE_RANGE.start,
    flat: false,
    third: 0,
    countFromS: null,
    rise: 0,
  });
  expect(problems).toEqual([]);
});
