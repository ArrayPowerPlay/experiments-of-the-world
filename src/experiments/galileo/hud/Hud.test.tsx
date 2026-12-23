/** Tests that every tool calls the right action of the lab store and shows its state. */
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { en } from '../../../i18n/en';
import { EARTH, OBJECTS, fallTime } from '../physics';
import { hands } from '../scene/rig/rigCore';
import { labStore } from '../state/labStore';
import { Hint } from './Hint';
import { Hud } from './Hud';

/** Brings the shared lab back to a known start. */
beforeEach(() => {
  localStorage.clear();
  labStore.setObject(0, 'cannonball');
  labStore.setObject(1, 'feather');
  labStore.setRigHeight(40);
  labStore.setSpeed(1);
  if (labStore.getState().paused) labStore.togglePause();
  labStore.reset();
});

/** Lets the hands work for some real seconds, as the scene does once per frame. */
function glide(seconds: number) {
  act(() => {
    for (let t = 0; t < seconds; t += 1 / 60) hands.step(1 / 60);
  });
}

/** Returns the button with the given English name. */
const button = (name: string) => screen.getByRole('button', { name });

describe('Hint', () => {
  it('leaves for good once the visitor has cut a rope', () => {
    render(<Hint />);
    const hint = screen.getByText(en['galileo.hint']);
    expect(hint).not.toHaveAttribute('data-done');
    act(() => labStore.cutRopes([0]));
    expect(hint).toHaveAttribute('data-done');
    act(() => labStore.reset());
    expect(hint).toHaveAttribute('data-done');
  });

  it.each([
    ['picked an object up', () => labStore.grab(1)],
    ['moved the beam', () => labStore.setRigHeight(20)],
  ])('leaves once the visitor has %s', (_, action) => {
    render(<Hint />);
    act(action);
    expect(screen.getByText(en['galileo.hint'])).toHaveAttribute('data-done');
  });
});

describe('Hud', () => {
  it('hangs the chosen object on the chosen rope only', async () => {
    render(<Hud />);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: en['lab.rope.1'] }), 'apple');
    expect(labStore.getState().bodies.map((body) => body.objectId)).toEqual(['cannonball', 'apple']);
  });

  it('lets the beam glide to the height on the ruler and always shows its real height', () => {
    render(<Hud />);
    const ruler = screen.getByRole('slider');
    fireEvent.change(ruler, { target: { value: '12.5' } });
    expect(ruler).toHaveValue('12.5');
    expect(document.querySelector('output')).toHaveTextContent('40.0 m');
    glide(0.2);
    const { rigHeightM } = labStore.getState();
    expect(rigHeightM).toBeGreaterThan(13);
    expect(rigHeightM).toBeLessThan(39);
    expect(document.querySelector('output')).toHaveTextContent(`${rigHeightM.toFixed(1)} m`);
    glide(4);
    expect(screen.getByTestId('height-0')).toHaveTextContent('12.5 m');
  });

  it('a cut on the way stops the beam, and the ruler goes back to it', async () => {
    render(<Hud />);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '12.5' } });
    glide(0.2);
    await userEvent.click(button(en['lab.cut']));
    glide(2);
    const { rigHeightM, bodies } = labStore.getState();
    expect(bodies.map((body) => body.mode)).toEqual(['released', 'released']);
    expect(screen.getByRole('slider')).toHaveValue(String(Math.round(rigHeightM * 2) / 2));
  });

  it('cuts both ropes at the same instant, then starts over', async () => {
    render(<Hud />);
    await userEvent.click(button(en['lab.cut']));
    const [a, b] = labStore.getState().bodies;
    expect(a.releasedAtS).not.toBeNull();
    expect(a.releasedAtS).toBe(b.releasedAtS);
    expect(button(en['lab.cut'])).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(button(en['lab.reset']));
    expect(labStore.getState().bodies.every((body) => body.mode === 'hanging')).toBe(true);
  });

  it('shows and announces the fall time after landing', async () => {
    render(<Hud />);
    await userEvent.click(button(en['lab.cut']));
    act(() => {
      for (let i = 0; i < 40; i += 1) labStore.advance(0.1);
      labStore.togglePause(); // Any action makes the tags look at once.
    });
    const time = `${fallTime(OBJECTS.cannonball, EARTH, 40).toFixed(2)} s`;
    expect(screen.getByTestId('fall-time-0')).toHaveTextContent(time);
    expect(screen.getByText(`Cannonball hit the ground after ${time}.`)).toBeInTheDocument();
    expect(screen.getByTestId('fall-time-1')).toHaveTextContent(en['lab.notLanded']);
  });

  it('pauses, plays and changes the speed', async () => {
    render(<Hud />);
    await userEvent.click(button(en['lab.pause']));
    expect(labStore.getState().paused).toBe(true);
    await userEvent.click(button(en['lab.play']));
    expect(labStore.getState().paused).toBe(false);
    await userEvent.click(screen.getByRole('radio', { name: '0.25×' }));
    expect(labStore.getState().speed).toBe(0.25);
  });
});
