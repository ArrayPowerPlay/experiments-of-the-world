/** A visitor uses the tool bar: chooses, cuts, waits for the landing, and gets the numbers of the physics. */
import { expect, test } from '@playwright/test';
import { expectedTime, openLabWithHandle, readBodies, skipToLanding, tools, waitForBeam, waitForMoreFrames, type HandleWindow } from './support/lab';

test('chosen objects fall from the chosen height in the time the physics gives', async ({ page }) => {
  await openLabWithHandle(page);
  const lab = tools(page);
  await lab.objectOn(0).selectOption('basketball');
  await lab.objectOn(1).selectOption('pingPongBall');
  await lab.dropHeight.fill('12');
  await waitForBeam(page, 12);
  await expect(lab.heightOf(0)).toHaveText('12.0 m');
  await expect(lab.fallTimeOf(0)).toContainText('not landed yet');

  await lab.cut.click();
  await expect(lab.heightOf(0)).not.toHaveText('12.0 m');
  await skipToLanding(page);

  await expect(lab.fallTimeOf(0)).toHaveText(expectedTime('basketball', 12));
  await expect(lab.fallTimeOf(1)).toHaveText(expectedTime('pingPongBall', 12));
  await expect(lab.cut).toHaveAttribute('aria-disabled', 'true');

  await lab.reset.click();
  await expect(lab.heightOf(0)).toHaveText('12.0 m');
  await expect(lab.objectOn(0)).toHaveValue('basketball');
  await expect(lab.fallTimeOf(0)).toContainText('not landed yet');
  await expect(lab.cut).toHaveAttribute('aria-disabled', 'false');
});

test('everything in the tool bar works by keyboard', async ({ page }) => {
  await openLabWithHandle(page);
  const lab = tools(page);
  await lab.dropHeight.focus();
  await page.keyboard.press('Home');
  await expect(lab.heightOf(0)).toHaveText('2.0 m');
  await page.keyboard.press('ArrowRight');
  await waitForBeam(page, 2.5);
  await expect(lab.heightOf(1)).toHaveText('2.5 m');

  await page.keyboard.press('Tab');
  await expect(lab.cut).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(lab.fallTimeOf(0)).toHaveText(expectedTime('cannonball', 2.5), { timeout: 60_000 });

  await page.keyboard.press('Tab');
  await expect(lab.reset).toBeFocused();
  await page.keyboard.press('Space');
  await expect(lab.heightOf(0)).toHaveText('2.5 m');

  await lab.speed('1×').focus();
  await page.keyboard.press('ArrowRight');
  await expect(lab.speed('0.5×')).toBeChecked();
});

test('pause freezes a falling object, play lets it finish with the same result', async ({ page }) => {
  await openLabWithHandle(page);
  const lab = tools(page);
  await lab.dropHeight.fill('5');
  await waitForBeam(page, 5);
  await lab.speed('0.25×').check({ force: true });
  await lab.cut.click();
  await expect(lab.heightOf(0)).not.toHaveText('5.0 m');
  await lab.pause.click();
  const frozen = await lab.heightOf(0).textContent();
  await page.waitForTimeout(1500);
  await expect(lab.heightOf(0)).toHaveText(frozen!);
  await expect(lab.fallTimeOf(0)).toContainText('not landed yet');

  await lab.play.click();
  await expect(lab.heightOf(0)).not.toHaveText(frozen!);
  await skipToLanding(page);
  await expect(lab.fallTimeOf(0)).toHaveText(expectedTime('cannonball', 5));
});

test('cutting while the beam still glides drops both objects from where they are', async ({ page }) => {
  await openLabWithHandle(page);
  const lab = tools(page);
  // All in one go, with the beam moved in exact steps: a slow machine could finish the whole glide within one frame.
  const heightAtCut = await page.evaluate(
    ([slider, button]) => {
      const { hands, store } = (window as unknown as HandleWindow).__lab;
      const input = slider as HTMLInputElement;
      // The way a browser reports a moved slider to React.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '12');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      for (let i = 0; i < 10; i += 1) hands.step(1 / 60);
      const { rigHeightM } = store.getState();
      (button as HTMLElement).click();
      return rigHeightM;
    },
    [await lab.dropHeight.elementHandle(), await lab.cut.elementHandle()],
  );
  expect(heightAtCut).toBeGreaterThan(13);
  expect(heightAtCut).toBeLessThan(39);

  // Let the page draw on: the beam must neither move further nor pull the objects up again.
  await waitForMoreFrames(page, 3);
  for (const body of await readBodies(page)) expect(body).toMatchObject({ mode: 'released', heightM: heightAtCut });
  await skipToLanding(page);
  await expect(lab.fallTimeOf(0)).toHaveText(expectedTime('cannonball', heightAtCut));
  await expect(lab.fallTimeOf(1)).toHaveText(expectedTime('musketBall', heightAtCut));
});
