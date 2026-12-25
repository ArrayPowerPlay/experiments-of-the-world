/**
 * Coming and going between two experiments inside one page load: every visit gets a fresh, working scene, nothing of the
 * other experiment is downloaded early, and a lesson waits for its visitor.
 */
import { expect, test, type Page } from '@playwright/test';
import { ERA_TEXTS } from '../../src/experiments/eratosthenes/texts';
import { en } from '../../src/i18n/en';
import { collectProblems, expectedTime, letTimePass, openLabWithHandle, readBodies, skipStory, skipToLanding, tools } from './support/lab';
import { looksDrawn, photographScene, readPixelStats } from './support/pixels';
import { swipe } from './support/pointer';

// Every visit builds a whole scene in software, and these tests make up to three visits.
test.describe.configure({ timeout: 240_000 });

const TITLES = { galileo: en['galileo.title'], eratosthenes: ERA_TEXTS.title.en };
type Id = keyof typeof TITLES;

/** The handle as far as these tests use it on both pages, and what they remember between two pages. */
interface VisitWindow {
  __lab?: { frames: () => number; store: { now: () => number }; three: () => { camera: { position: { x: number; z: number } } } };
  __left?: VisitWindow['__lab'];
}

/** Does something that leads to another page and waits until the scene there has drawn some frames. */
async function goTo(page: Page, id: Id, how: () => Promise<unknown>) {
  await page.evaluate(() => {
    const visit = window as unknown as VisitWindow;
    visit.__left = visit.__lab;
  });
  await how();
  await expect(page.getByRole('heading', { level: 1, name: TITLES[id] })).toBeVisible();
  await page.waitForFunction(() => {
    const { __lab, __left } = window as unknown as VisitWindow;
    return __lab !== undefined && __lab !== __left && __lab.frames() > 5;
  }, null, { timeout: 60_000 });
}

/** Changes the address, as a link does. */
const address = (page: Page, id: Id) => () => page.evaluate((hash) => { window.location.hash = hash; }, `#/${id}`);

/** Horizontal direction from which the camera looks. */
const cameraYaw = (page: Page) => page.evaluate(() => {
  const { x, z } = (window as unknown as VisitWindow).__lab!.three().camera.position;
  return Math.atan2(x, z);
});

/** Drags beside the experiment and expects the camera to turn. */
async function expectCameraTurns(page: Page, touch: boolean) {
  const { width, height } = page.viewportSize()!;
  const before = await cameraYaw(page);
  const y = height * 0.3;
  await swipe(page, [{ x: width * 0.12, y }, { x: width * 0.18, y }, { x: width * 0.3, y }], touch);
  await expect.poll(async () => Math.abs((await cameraYaw(page)) - before), { timeout: 30_000 }).toBeGreaterThan(0.15);
}

/** Everything that must be true after each arrival. */
async function expectWorkingPage(page: Page, id: Id, touch: boolean) {
  await expect(page).toHaveTitle(new RegExp(TITLES[id]));
  await expect(page.locator('canvas')).toHaveCount(1);
  const stats = await readPixelStats(page, await photographScene(page));
  expect(looksDrawn(stats), `${id}: ${JSON.stringify(stats)}`).toBe(true);
  await expectCameraTurns(page, touch);
}

test('there, back, there again and back: every visit shows a working scene', async ({ page, hasTouch }) => {
  // Five visits, each with a photograph and a turn of the camera.
  test.setTimeout(600_000);
  const problems = collectProblems(page);
  await openLabWithHandle(page);
  await goTo(page, 'eratosthenes', address(page, 'eratosthenes'));
  await expectWorkingPage(page, 'eratosthenes', hasTouch);
  await goTo(page, 'galileo', () => page.goBack());
  await expectWorkingPage(page, 'galileo', hasTouch);
  await goTo(page, 'eratosthenes', address(page, 'eratosthenes'));
  await expectWorkingPage(page, 'eratosthenes', hasTouch);
  // The link to the other lesson stands in the second step of the story.
  await page.getByRole('button', { name: `2. ${en['lesson.do.title']}` }).click();
  await goTo(page, 'galileo', () => page.getByRole('link', { name: /Galileo/ }).click());
  await expectWorkingPage(page, 'galileo', hasTouch);

  await skipStory(page);
  await tools(page).cut.click();
  await expect.poll(async () => (await readBodies(page)).map((body) => body.mode)).toEqual(['released', 'released']);
  await skipToLanding(page);
  await expect(tools(page).fallTimeOf(0)).toHaveText(expectedTime('cannonball', 40));
  expect(problems).toEqual([]);
});

/** Files that only one experiment needs. */
const OWN_FILES = { galileo: /\/(GalileoScene|Hud|rigCore)-[^/]*\.js$/, eratosthenes: /\/Eratosthenes(Page|Scene)-[^/]*\.js$/ };

for (const [here, there] of [['galileo', 'eratosthenes'], ['eratosthenes', 'galileo']] as const) {
  test(`opening ${here} downloads nothing of the ${there} scene until it is wanted`, async ({ page }) => {
    const requested: string[] = [];
    page.on('request', (request) => requested.push(request.url()));
    const count = (id: Id) => requested.filter((url) => OWN_FILES[id].test(url)).length;
    await page.goto(`./?e2e#/${here}`);
    await page.waitForFunction(() => ((window as unknown as VisitWindow).__lab?.frames() ?? 0) > 5, null, { timeout: 60_000 });
    expect(count(here)).toBeGreaterThan(0);
    expect(count(there)).toBe(0);
    // Proof that the pattern would have found such a file.
    await address(page, there)();
    await expect.poll(() => count(there)).toBeGreaterThan(0);
  });
}

test('a fall waits while the visitor is away and then goes on', async ({ page }) => {
  await openLabWithHandle(page);
  const lab = tools(page);
  await lab.speed('0.1×').check({ force: true });
  await lab.cut.click();
  await expect.poll(async () => (await readBodies(page)).map((body) => body.mode)).toEqual(['released', 'released']);
  // Well under way, and still far from the ground.
  await letTimePass(page, 0.5);
  await expect(lab.heightOf(0)).not.toHaveText('40.0 m');
  await goTo(page, 'eratosthenes', address(page, 'eratosthenes'));

  /** Lab time of the Galileo page, read through the handle it left behind. */
  const galileoTime = () => page.evaluate(() => (window as unknown as VisitWindow).__left!.store.now());
  const left = await galileoTime();
  await page.waitForTimeout(1500);
  expect(await galileoTime()).toBe(left);

  await goTo(page, 'galileo', address(page, 'galileo'));
  expect((await readBodies(page)).map((body) => body.mode)).toEqual(['released', 'released']);
  await expect.poll(() => page.evaluate(() => (window as unknown as VisitWindow).__lab!.store.now())).toBeGreaterThan(left);
  await skipToLanding(page);
  await expect(lab.fallTimeOf(0)).toHaveText(expectedTime('cannonball', 40));
  await expect(lab.fallTimeOf(1)).toHaveText(expectedTime('musketBall', 40));
});

test('leaving with an object in the hand lets it go and frees the camera', async ({ page, hasTouch }) => {
  await openLabWithHandle(page);
  const ball = await page.evaluate(() => {
    const { bodyScreen } = (window as unknown as { __lab: { bodyScreen: (lane: 0 | 1) => { x: number; y: number } | null } }).__lab;
    return bodyScreen(0);
  });
  if (!ball) throw new Error('The cannonball is not on screen');
  const held = async () => (await readBodies(page))[0]!.mode;
  const finger = hasTouch ? await page.context().newCDPSession(page) : null;
  if (finger) await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: ball.x, y: ball.y }] });
  else {
    await page.mouse.move(ball.x, ball.y);
    await page.mouse.down();
  }
  await expect.poll(held).toBe('held');

  await goTo(page, 'eratosthenes', address(page, 'eratosthenes'));
  if (finger) await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  else await page.mouse.up();
  await goTo(page, 'galileo', address(page, 'galileo'));
  expect(await held()).toBe('released');
  await expectCameraTurns(page, hasTouch);
});
