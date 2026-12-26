/**
 * End-to-end tests of the Galileo lesson as a visitor uses it: guessing, cutting, reading the explanation with the
 * real physics numbers, trying the feather, switching to the imagined world, keyboard navigation, Vietnamese, and
 * using the story without WebGL.
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { EARTH, OBJECTS, fallTime, imaginedFallTime } from '../../src/experiments/galileo/physics';
import type { Language } from '../../src/i18n';
import { en } from '../../src/i18n/en';
import { vi } from '../../src/i18n/vi';
import { openLabWithHandle, readBodies, skipToLanding, tools, waitForBeam, type HandleWindow } from './support/lab';

/** Rounds to two decimals, matching the fall times shown in the story. */
const shownSeconds = (seconds: number) => Math.round(seconds * 100) / 100;

/** Formats a number of seconds the way the page does in the given language. */
function formatSeconds(seconds: number, language: Language): string {
  const unit = language === 'vi' ? 'giây' : 's';
  return `${seconds.toLocaleString(language, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${unit}`;
}

/** Formats the difference between two shown fall times. */
function formatGap(firstS: number, secondS: number, language: Language): string {
  return formatSeconds(Math.abs(shownSeconds(firstS) - shownSeconds(secondS)), language);
}

/** The story region and its fold/open strip toggle button. */
function story(page: Page, language: Language = 'en') {
  const texts = language === 'vi' ? vi : en;
  const region = page.getByRole('region', { name: texts['story.label'] });
  return {
    region,
    toggle: region.locator('button[aria-expanded]'),
  };
}

/** Ensures the story panel or sheet is open so its step text can be read. */
async function ensureStoryOpen(page: Page, language: Language = 'en') {
  const { region, toggle } = story(page, language);
  if ((await region.getAttribute('data-open')) === 'false') {
    await toggle.click();
    await expect(region).toHaveAttribute('data-open', 'true');
  }
}

/** Reads the explanation article text. */
async function explainText(page: Page, language: Language = 'en'): Promise<string> {
  await ensureStoryOpen(page, language);
  return page.getByRole('article').innerText();
}

/** Checks that the fall-times figure displays both physics times and their difference. */
async function expectPhysicsTimes(figure: Locator, firstS: number, secondS: number, language: Language) {
  await expect(figure).toContainText(formatSeconds(firstS, language));
  await expect(figure).toContainText(formatSeconds(secondS, language));
  await expect(figure).toContainText(formatGap(firstS, secondS, language));
}

test('guess, cut, and read the explanation with exact physics numbers', async ({ page }) => {
  await openLabWithHandle(page, { skip: false });
  const isSheet = (await story(page).region.getAttribute('data-layout')) === 'sheet';

  await expect(page.getByText(en['lesson.guess.question'])).toBeVisible();
  await page.getByRole('button', { name: new RegExp(`^${en['lesson.guess.together']}`) }).click();

  if (isSheet) {
    await expect(story(page).region).toHaveAttribute('data-open', 'false');
  }

  await tools(page).cut.click();
  await skipToLanding(page);

  if (isSheet) {
    // On phones the sheet must stay folded after landing until the visitor opens the strip.
    await expect(story(page).region).toHaveAttribute('data-open', 'false');
    await expect(story(page).toggle).toContainText(en['lesson.prompt.together']);
    await story(page).toggle.click();
    await expect(story(page).region).toHaveAttribute('data-open', 'true');
  }

  await expect(page.getByRole('heading', { name: en['lesson.explain.title'] })).toBeVisible();
  const t0 = fallTime(OBJECTS.cannonball, EARTH, 40);
  const t1 = fallTime(OBJECTS.musketBall, EARTH, 40);
  await expectPhysicsTimes(page.getByRole('figure'), t0, t1, 'en');
  await expect(page.getByText(en['lesson.do.yourGuess'])).toBeVisible();
});

test('a wrong and a right guess lead to different explanation text', async ({ page }) => {
  await openLabWithHandle(page, { skip: false });
  await page.getByRole('button', { name: new RegExp(`^${en['object.cannonball']}`) }).click();
  await tools(page).cut.click();
  await skipToLanding(page);
  const wrongText = await explainText(page);

  await page.getByRole('button', { name: new RegExp(`^1\\. ${en['lesson.guess.title']}`) }).click();
  await page.getByRole('button', { name: new RegExp(`^${en['lesson.guess.together']}`) }).click();
  await tools(page).cut.click();
  await skipToLanding(page);
  const rightText = await explainText(page);

  expect(wrongText).not.toBe(rightText);
  expect(wrongText).toContain('sensible guess');
  expect(rightText).toContain('and so they did');
});

test('try the feather hangs cannonball and feather at 10 m and asks for a new guess', async ({ page }) => {
  await openLabWithHandle(page, { skip: false });
  await page.getByRole('button', { name: en['lesson.guess.skip'] }).click();
  await tools(page).cut.click();
  await skipToLanding(page);
  await ensureStoryOpen(page);

  await page.getByRole('button', { name: en['lesson.explain.feather'], exact: true }).click();
  await waitForBeam(page, 10);

  await expect(page.getByText(en['lesson.guess.question'])).toBeVisible();
  const bodies = await readBodies(page);
  expect(bodies.map((body) => body.objectId)).toEqual(['cannonball', 'feather']);
  expect(bodies.map((body) => body.heightM)).toEqual([10, 10]);
  expect(bodies.every((body) => body.mode === 'hanging')).toBe(true);
});

test.describe('imagined world', () => {
  test.use({ reducedMotion: 'reduce' });

  test('switches on the imagined world and keeps the light object in the air when both real ones land', async ({ page }) => {
    await openLabWithHandle(page, { skip: false });
    await page.getByRole('button', { name: en['lesson.guess.skip'] }).click();
    await tools(page).cut.click();
    await skipToLanding(page);
    await ensureStoryOpen(page);

    await page.getByRole('button', { name: en['lesson.explain.old'] }).click();
    await expect(page.getByRole('radio', { name: new RegExp(en['world.believed']) })).toBeChecked();
    await expect(page.getByText(en['world.imagined']).first()).toBeVisible();

    await tools(page).cut.click();
    await skipToLanding(page);

    const bodies = await readBodies(page);
    const maxRealFallS = Math.max(...bodies.map((body) => fallTime(OBJECTS[body.objectId], EARTH, body.heightM)));
    const musketImaginedS = imaginedFallTime(OBJECTS.musketBall, OBJECTS.cannonball, EARTH, 40);
    expect(maxRealFallS + 0.5).toBeLessThan(musketImaginedS);

    const lessonState = await page.evaluate(() => (window as unknown as HandleWindow).__lab.lesson.getState());
    expect(lessonState.imagined).toBe(true);
    expect(lessonState.outcome).not.toBeNull();
    expect(lessonState.outcome!.imaginedFallS[1]).toBeCloseTo(musketImaginedS, 2);

    await ensureStoryOpen(page);
    await expect(page.getByText(en['lesson.explain.believedTitle'])).toBeVisible();
    await expect(page.getByText(/0\.47\s*m/).first()).toBeVisible();
  });
});

test('the whole path works by keyboard only', async ({ page }) => {
  await openLabWithHandle(page, { skip: false });
  const isSheet = (await story(page).region.getAttribute('data-layout')) === 'sheet';

  const together = page.getByRole('button', { name: new RegExp(`^${en['lesson.guess.together']}`) });
  await together.focus();
  await page.keyboard.press('Enter');

  const cut = tools(page).cut;
  await cut.focus();
  await expect(cut).toBeFocused();
  await page.keyboard.press('Enter');
  await skipToLanding(page);

  if (isSheet) {
    const toggle = story(page).toggle;
    await toggle.focus();
    await expect(toggle).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(story(page).region).toHaveAttribute('data-open', 'true');
  }

  await expect(page.getByRole('heading', { name: en['lesson.explain.title'] })).toBeVisible();
  const feather = page.getByRole('button', { name: en['lesson.explain.feather'], exact: true });
  await feather.focus();
  await page.keyboard.press('Enter');
  await waitForBeam(page, 10);
  await expect(page.getByText(en['lesson.guess.question'])).toBeVisible();
});

test.describe('in Vietnamese', () => {
  test.use({ locale: 'vi-VN' });

  test('follows the same path in Vietnamese', async ({ page }) => {
    await openLabWithHandle(page, { skip: false });
    const isSheet = (await story(page, 'vi').region.getAttribute('data-layout')) === 'sheet';

    await expect(page.getByText(vi['lesson.guess.question'])).toBeVisible();
    await page.getByRole('button', { name: new RegExp(`^${vi['lesson.guess.together']}`) }).click();

    await page.getByRole('button', { name: vi['lab.cut'], exact: true }).click();
    await skipToLanding(page);

    if (isSheet) {
      await expect(story(page, 'vi').region).toHaveAttribute('data-open', 'false');
      await story(page, 'vi').toggle.click();
    }

    await expect(page.getByRole('heading', { name: vi['lesson.explain.title'] })).toBeVisible();
    const t0 = fallTime(OBJECTS.cannonball, EARTH, 40);
    const t1 = fallTime(OBJECTS.musketBall, EARTH, 40);
    await expectPhysicsTimes(page.getByRole('figure'), t0, t1, 'vi');
    await expect(page.getByText(vi['lesson.do.yourGuess'])).toBeVisible();
  });
});

test('without WebGL the story can be read and the guess is answered', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('./#/galileo');
  await expect(page.getByRole('alert')).toContainText(en['site.noWebGL.title']);
  await expect(page.locator('canvas')).toHaveCount(0);

  await expect(page.getByRole('region', { name: en['story.label'] })).toBeVisible();
  await expect(page.getByText(en['lesson.guess.question'])).toBeVisible();
  await page.getByRole('button', { name: new RegExp(`^${en['lesson.guess.together']}`) }).click();

  await expect(page.getByRole('heading', { name: en['lesson.explain.title'] })).toBeVisible();
  const t0 = fallTime(OBJECTS.cannonball, EARTH, 40);
  const t1 = fallTime(OBJECTS.musketBall, EARTH, 40);
  await expectPhysicsTimes(page.getByRole('figure'), t0, t1, 'en');
  await expect(page.getByRole('button', { name: en['lesson.explain.old'] })).toHaveCount(0);
});

/** Scrolling the 'Dig deeper' summary into view must stay inside the story scroller and never move the page. */
test('scrolling Dig deeper into view keeps the page and header in place', async ({ page }) => {
  await openLabWithHandle(page, { skip: false });
  await page.getByRole('button', { name: en['lesson.guess.skip'] }).click();
  await tools(page).cut.click();
  await skipToLanding(page);
  await ensureStoryOpen(page);
  await expect(page.getByRole('heading', { name: en['lesson.explain.title'] })).toBeVisible();

  const header = page.locator('header');
  const headerBefore = (await header.boundingBox())!;

  const region = story(page).region;
  const summary = region.locator('summary', { hasText: en['lesson.deep.title'] });
  await expect(summary).toBeVisible();
  await summary.evaluate((el) => el.scrollIntoView({ block: 'start' }));

  const scrolledAncestors = await region.evaluate((el) => {
    const scrolled: Array<{ tag: string; className: string; scrollTop: number }> = [];
    for (let node: Element | null = el; node; node = node.parentElement) {
      if (node.scrollTop > 0) {
        scrolled.push({ tag: node.tagName, className: String(node.className), scrollTop: node.scrollTop });
      }
    }
    return scrolled;
  });

  const headerAfter = (await header.boundingBox())!;
  expect(scrolledAncestors, 'ancestors outside the story scroller with scrollTop > 0').toEqual([]);
  expect(headerAfter.y).toBe(headerBefore.y);
});
