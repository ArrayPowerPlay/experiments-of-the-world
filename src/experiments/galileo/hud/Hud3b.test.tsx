/** Tests for the new 3B HUD features: places, tag tuning, replay, share link, and sound. */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { lessonStore } from '../lesson/lessonStore';
import { PLACE_TITLES } from '../lesson/texts';
import { EARTH, OBJECTS, fallTime } from '../physics';
import { SHARE_TEXTS } from '../share/texts';
import { SOUND_TEXTS } from '../sound/texts';
import { labStore } from '../state/labStore';
import { Hud } from './Hud';
import { HUD_TEXTS } from './texts';

beforeEach(() => {
  localStorage.clear();
  labStore.setPlace('earth');
  labStore.setObject(0, 'cannonball');
  labStore.setObject(1, 'feather');
  labStore.setRigHeight(40);
  labStore.setSpeed(1);
  if (labStore.getState().paused) labStore.togglePause();
  labStore.reset();
});

describe('HUD 3B features', () => {
  it('takes the floating buttons away while the open story covers the tools of a phone', () => {
    const wide = window.innerWidth;
    window.innerWidth = 390;
    const places = { name: new RegExp(HUD_TEXTS.placesLabel.en), hidden: true };
    lessonStore.setOpen(true);
    render(<Hud />);
    expect(screen.queryByRole('button', places)).not.toBeInTheDocument();
    act(() => lessonStore.setOpen(false));
    expect(screen.getByRole('button', places)).toBeInTheDocument();
    act(() => lessonStore.setOpen(true));
    window.innerWidth = wide;
  });

  it('switches places from the place picker and closes with Escape returning focus', async () => {
    render(<Hud />);
    const trigger = screen.getByRole('button', { name: new RegExp(HUD_TEXTS.placesLabel.en) });
    await userEvent.click(trigger);

    const moonOption = screen.getByRole('button', { name: PLACE_TITLES.moon.en });
    expect(moonOption).toBeVisible();
    await userEvent.click(moonOption);

    expect(labStore.getState().world.id).toBe('moon');
    expect(trigger).toHaveFocus();

    // Reopen and dismiss with Escape.
    await userEvent.click(trigger);
    expect(screen.getByRole('button', { name: PLACE_TITLES.mars.en })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('button', { name: PLACE_TITLES.mars.en })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('opens the adjust fold-out on a rope tag, tunes mass/size, and resets to real', async () => {
    render(<Hud />);
    const tag0 = screen.getByRole('group', { name: 'Left rope' });
    const adjustBtn = within(tag0).getByRole('button', { name: /Adjust/i });
    await userEvent.click(adjustBtn);

    const massSlider = screen.getByRole('slider', { name: HUD_TEXTS.mass.en });
    const sizeSlider = screen.getByRole('slider', { name: HUD_TEXTS.size.en });
    fireEvent.change(massSlider, { target: { value: '1' } });
    fireEvent.change(sizeSlider, { target: { value: '1' } });

    expect(labStore.getState().bodies[0].tuning.mass).toBeCloseTo(10, 2);
    expect(labStore.getState().bodies[0].tuning.size).toBeCloseTo(2, 2);

    const backToReal = screen.getByRole('button', { name: HUD_TEXTS.resetTuning.en });
    await userEvent.click(backToReal);
    expect(labStore.getState().bodies[0].tuning).toEqual({ mass: 1, size: 1 });

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('slider', { name: HUD_TEXTS.mass.en })).not.toBeInTheDocument();
    expect(adjustBtn).toHaveFocus();
  });

  it('shows only Watch again after both objects land: no fixed camera views, and each speed only once', async () => {
    render(<Hud />);
    expect(screen.queryByRole('button', { name: HUD_TEXTS.watchAgain.en })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Cut the ropes' }));
    const t0 = fallTime(OBJECTS.cannonball, EARTH, 40);
    const t1 = fallTime(OBJECTS.feather, EARTH, 40);
    const steps = Math.ceil((Math.max(t0, t1) + 0.5) / 0.1);
    act(() => {
      for (let i = 0; i < steps; i += 1) labStore.advance(0.1);
      labStore.togglePause();
    });

    const watchAgain = screen.getByRole('button', { name: HUD_TEXTS.watchAgain.en });
    expect(watchAgain).toBeVisible();
    expect(screen.getAllByText('0.25×')).toHaveLength(1);

    for (const view of ['Follow', 'Wide', 'Ground', 'Top']) expect(screen.queryByRole('button', { name: view })).not.toBeInTheDocument();

    await userEvent.click(watchAgain);
    expect(labStore.getState().replays).toBe(1);
  });

  it('copies share link and shows copied feedback when clipboard succeeds', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    render(<Hud />);
    await userEvent.click(screen.getByRole('button', { name: SHARE_TEXTS.copy.en }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(SHARE_TEXTS.copied.en)).toBeVisible();
  });

  it('shows selectable fallback link field when clipboard is unavailable', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });

    render(<Hud />);
    const shareBtn = screen.getByRole('button', { name: SHARE_TEXTS.copy.en });
    await userEvent.click(shareBtn);
    const field = await screen.findByRole('textbox', { name: SHARE_TEXTS.fallbackLabel.en });
    expect(field).toBeVisible();
    expect((field as HTMLInputElement).value).toContain('#/galileo');

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('textbox', { name: SHARE_TEXTS.fallbackLabel.en })).not.toBeInTheDocument();
    expect(shareBtn).toHaveFocus();
  });

  it('toggles sound on and shows the quiet reason on the Moon, vacuum chamber, and Mars', async () => {
    render(<Hud />);
    const soundBtn = screen.getByRole('button', { name: SOUND_TEXTS.toggleOn.en });
    expect(soundBtn).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(soundBtn);
    expect(screen.getByRole('button', { name: SOUND_TEXTS.toggleOff.en })).toHaveAttribute('aria-pressed', 'true');

    // On Earth there is no quiet-reason sentence.
    expect(screen.queryByText(HUD_TEXTS.quietReason.moon.en)).not.toBeInTheDocument();

    act(() => labStore.setPlace('moon'));
    expect(screen.getByText(HUD_TEXTS.quietReason.moon.en)).toBeVisible();

    act(() => labStore.setPlace('vacuum'));
    expect(screen.getByText(HUD_TEXTS.quietReason.vacuum.en)).toBeVisible();

    act(() => labStore.setPlace('mars'));
    expect(screen.getByText(HUD_TEXTS.quietReason.mars.en)).toBeVisible();
  });
});
