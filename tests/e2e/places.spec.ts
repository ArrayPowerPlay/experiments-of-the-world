/**
 * End-to-end tests of the additions to the Galileo lesson as a visitor uses them: another place, Apollo 15, own mass and size,
 * watching again while turning the view by hand, sound, and a link that shows somebody else the same experiment.
 */
import { expect, test, type Page } from '@playwright/test';
import { OBJECTS, WORLDS, fallTime } from '../../src/experiments/galileo/physics';
import { CHALLENGE_TEXTS, PLACE_TITLES } from '../../src/experiments/galileo/lesson/texts';
import { HUD_TEXTS } from '../../src/experiments/galileo/hud/texts';
import { SHARE_TEXTS } from '../../src/experiments/galileo/share/texts';
import { SOUND_TEXTS } from '../../src/experiments/galileo/sound/texts';
import type { PlaceId } from '../../src/experiments/galileo/types';
import { en } from '../../src/i18n/en';
import { collectProblems, letTimePass, openLabWithHandle, readBodies, tools, waitForMoreFrames, type HandleWindow } from './support/lab';
import { swipe } from './support/pointer';

// Each of these builds a second place besides the Earth, which takes long without a graphics card.
test.describe.configure({ timeout: 240_000 });

/** Longer than any fall in these tests, lab seconds. */
const LONG_ENOUGH_S = 60;

/** A fall time as the English page writes it. */
const shown = (seconds: number) => `${seconds.toFixed(2)} s`;

/** Where the lab stands now. */
const placeNow = (page: Page) =>
  page.evaluate(() => (window as unknown as { __lab: { store: { getState: () => { world: { id: string } } } } }).__lab.store.getState().world.id);

/** Chooses a place in the small bar and waits until the scene has changed. */
async function goTo(page: Page, place: PlaceId) {
  await page.getByRole('button', { name: new RegExp(`^${HUD_TEXTS.placesLabel.en}:`) }).click();
  await page.getByRole('group', { name: HUD_TEXTS.placesAria.en }).getByRole('button', { name: PLACE_TITLES[place].en }).click();
  await expect.poll(() => placeNow(page)).toBe(place);
  await waitForMoreFrames(page, 15);
}

/** The story, opened if it is folded. */
async function openStory(page: Page) {
  const region = page.getByRole('region', { name: en['story.label'] });
  if ((await region.getAttribute('data-open')) === 'false') await region.locator('button[aria-expanded]').click();
  await expect(region).toHaveAttribute('data-open', 'true');
  return region;
}

/** Folds the story, which covers the tools on phones. */
async function foldStory(page: Page) {
  const region = page.getByRole('region', { name: en['story.label'] });
  if ((await region.getAttribute('data-open')) === 'true') await region.locator('button[aria-expanded]').click();
  await expect(region).toHaveAttribute('data-open', 'false');
}

test('goes to the Moon and drops a hammer and a feather as Apollo 15 did', async ({ page }) => {
  const problems = collectProblems(page);
  await openLabWithHandle(page);
  await expect(page.getByRole('radio', { name: new RegExp(en['world.believed']) })).toBeVisible();
  await goTo(page, 'moon');
  // The world that people once believed in was a picture of the Earth only.
  await expect(page.getByRole('radio', { name: new RegExp(en['world.believed']) })).toBeHidden();

  const lab = tools(page);
  await lab.objectOn(0).selectOption('hammer');
  await lab.objectOn(1).selectOption('feather');
  await lab.cut.click();
  await expect.poll(async () => (await readBodies(page)).every((body) => body.mode === 'released')).toBe(true);
  await letTimePass(page, LONG_ENOUGH_S);

  const { heightM } = (await readBodies(page))[0]!;
  const time = shown(fallTime(OBJECTS.hammer, WORLDS.moon, heightM));
  await expect(lab.fallTimeOf(0)).toHaveText(time);
  await expect(lab.fallTimeOf(1)).toHaveText(time);
  await expect(await openStory(page)).toContainText(CHALLENGE_TEXTS.apollo15.found.en);
  expect(problems).toEqual([]);
});

test('watches the same fall again, and the view still turns by hand', async ({ page, isMobile }) => {
  await openLabWithHandle(page);
  const lab = tools(page);
  await lab.cut.click();
  await expect.poll(async () => (await readBodies(page)).every((body) => body.mode === 'released')).toBe(true);
  await letTimePass(page, LONG_ENOUGH_S);
  await expect(lab.fallTimeOf(1)).toHaveText(/\d/);
  const first = [await lab.fallTimeOf(0).innerText(), await lab.fallTimeOf(1).innerText()];
  await foldStory(page);

  await page.getByRole('button', { name: HUD_TEXTS.watchAgain.en }).click();
  // In the air again: no fall time yet.
  await expect(lab.fallTimeOf(0)).not.toHaveText(first[0]!);
  await letTimePass(page, LONG_ENOUGH_S);
  await expect(lab.fallTimeOf(0)).toHaveText(first[0]!);
  await expect(lab.fallTimeOf(1)).toHaveText(first[1]!);

  // Nothing holds the camera: a drag over the empty sky turns it, and it stays turned.
  const before = await cameraYaw(page);
  const { width, height } = page.viewportSize()!;
  const at = (share: number) => ({ x: width * share, y: height * 0.35 });
  await swipe(page, [at(0.08), at(0.16), at(0.24), at(0.32)], isMobile);
  await waitForMoreFrames(page, 8);
  expect(Math.abs((await cameraYaw(page)) - before)).toBeGreaterThan(0.1);
});

/** The side from which the camera looks at the mast, radians. */
const cameraYaw = (page: Page) =>
  page.evaluate(() => {
    const { position } = (window as unknown as { __lab: { three: () => { camera: { position: { x: number; z: number } } } } }).__lab.three().camera;
    return Math.atan2(position.x, position.z);
  });

test('makes the ball ten times as heavy, and back again', async ({ page }) => {
  await openLabWithHandle(page);
  const tag = page.locator('[data-lane="0"]');
  await tag.getByRole('button', { name: /^Adjust/ }).click();
  const mass = tag.getByRole('slider', { name: HUD_TEXTS.mass.en });
  await mass.press('End');
  await expect(tag).toContainText('27');
  await expect.poll(() => massFactor(page)).toBeCloseTo(10, 5);
  await tag.getByRole('button', { name: HUD_TEXTS.resetTuning.en }).click();
  await expect.poll(() => massFactor(page)).toBe(1);
  await page.keyboard.press('Escape');
  await expect(mass).toBeHidden();
});

/** How many times as heavy as the real thing the left object is. */
const massFactor = (page: Page) =>
  page.evaluate(() => ((window as unknown as HandleWindow).__lab.store.getState().bodies[0] as unknown as { tuning: { mass: number } }).tuning.mass);

test('a shared link shows somebody else the same experiment', async ({ page, context }) => {
  // The page offers a field to copy from when the browser refuses the clipboard; this makes the way the same everywhere.
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await openLabWithHandle(page);
  await goTo(page, 'mars');
  await tools(page).objectOn(1).selectOption('basketball');
  await page.getByRole('button', { name: SHARE_TEXTS.copy.en }).click();
  const link = await page.getByRole('textbox', { name: SHARE_TEXTS.fallbackLabel.en }).inputValue();
  expect(link).toContain('#/galileo?');

  const friend = await context.newPage();
  await page.close();
  const problems = collectProblems(friend);
  await friend.goto(link);
  await friend.waitForFunction(() => ((window as Partial<HandleWindow>).__lab?.frames() ?? 0) > 5, null, { timeout: 60_000 });
  expect(await placeNow(friend)).toBe('mars');
  expect((await readBodies(friend)).map((body) => body.objectId)).toEqual(['cannonball', 'basketball']);
  expect(problems).toEqual([]);
});

test('sound is off at first, and tells why the Moon is so quiet', async ({ page }) => {
  const problems = collectProblems(page);
  await openLabWithHandle(page);
  await goTo(page, 'moon');
  await expect(page.getByText(HUD_TEXTS.quietReason.moon.en)).toBeHidden();
  await page.getByRole('button', { name: SOUND_TEXTS.toggleOn.en }).click();
  await expect(page.getByText(HUD_TEXTS.quietReason.moon.en)).toBeVisible();
  await tools(page).cut.click();
  await letTimePass(page, LONG_ENOUGH_S);
  await foldStory(page);
  await page.getByRole('button', { name: SOUND_TEXTS.toggleOff.en }).click();
  await expect(page.getByText(HUD_TEXTS.quietReason.moon.en)).toBeHidden();
  expect(problems).toEqual([]);
});
