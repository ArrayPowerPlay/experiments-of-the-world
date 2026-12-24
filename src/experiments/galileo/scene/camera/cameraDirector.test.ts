/** Tests of who moves the camera: following, giving way to the visitor, standing still under a lock, returning. */
import { describe, expect, it } from 'vitest';
import { CameraDirector, type View } from './cameraDirector';
import { createShot, type Shot } from './followShot';

const HOME: View = { x: 0, y: 7, z: 0, distance: 28 };
const FRAME = 1 / 60;

/** A close shot near the ground with the given weight. */
function shot(weight: number): Shot {
  return { ...createShot(), weight, x: 2, y: 1, width: 4, height: 4, leader: 0 };
}

/** A director plus a fake orbit control that keeps the last view. */
function setup() {
  const director = new CameraDirector();
  const view = { ...HOME };
  const run = (seconds: number, weight: number, locked = false) => {
    let fastest = 0;
    for (let i = 0; i < Math.round(seconds / FRAME); i += 1) {
      const next = director.step(FRAME, { current: view, shot: shot(weight), shotDistance: 8, locked });
      if (next) {
        fastest = Math.max(fastest, Math.abs(next.y - view.y) / FRAME);
        Object.assign(view, next);
      }
    }
    return fastest;
  };
  return { director, view, run };
}

describe('camera director', () => {
  it('does not touch the view while nothing falls', () => {
    const { director, view } = setup();
    expect(director.step(FRAME, { current: view, shot: shot(0), shotDistance: 8, locked: false })).toBeNull();
  });

  it('follows a fall and eases back to the view the visitor had', () => {
    const { director, view, run } = setup();
    run(4, 1);
    expect(view.y).toBeCloseTo(1, 1);
    expect(view.distance).toBeCloseTo(8, 0);
    run(8, 0);
    expect(view.y).toBeCloseTo(HOME.y, 1);
    expect(view.distance).toBeCloseTo(HOME.distance, 1);
    expect(director.phase).toBe('visitor');
  });

  it('gives way when the visitor drags, and does not fight back for the rest of the fall', () => {
    const { director, view, run } = setup();
    run(0.6, 1);
    director.takeOver();
    run(2, 1);
    expect(director.phase).toBe('visitor');
    const kept = { ...view };
    run(3, 1);
    expect(view).toEqual(kept);
    expect(view.y).toBeGreaterThan(1.5);
  });

  it('goes back to the old view when the objects hang again, and follows the next fall', () => {
    const { director, view, run } = setup();
    run(3, 1);
    director.takeOver();
    run(2, 1);
    director.noteObjects(false, view);
    run(8, 0);
    expect(view.y).toBeCloseTo(HOME.y, 1);
    run(4, 1);
    expect(view.y).toBeCloseTo(1, 1);
  });

  it('glides back gently after a takeover instead of rushing', () => {
    const { director, view, run } = setup();
    run(3, 1);
    director.takeOver();
    run(2, 1);
    const before = view.distance;
    director.noteObjects(false, view);
    run(0.3, 0);
    expect(Math.abs(view.distance - before)).toBeLessThan(1);
  });

  it('comes to a standstill while the scene is being handled', () => {
    const { view, run } = setup();
    run(0.6, 1);
    run(2, 1, true);
    const kept = { ...view };
    run(1, 1, true);
    expect(Math.abs(view.y - kept.y)).toBeLessThan(0.01);
  });

  it('glides back even when the shot ends suddenly', () => {
    const { run } = setup();
    run(4, 1);
    expect(run(6, 0)).toBeLessThan(9);
  });

  it('returns to a rest view that has moved during the fall, without touching the shot', () => {
    const { director, view, run } = setup();
    run(4, 1);
    const during = { ...view };
    const moved: View = { x: 1, y: 6, z: 0.5, distance: 40 };
    director.setRest(moved);
    run(0.5, 1);
    expect(Math.abs(view.y - during.y)).toBeLessThan(0.05);
    expect(Math.abs(view.distance - during.distance)).toBeLessThan(0.05);
    run(8, 0);
    expect(view.distance).toBeCloseTo(40, 1);
    expect(view.x).toBeCloseTo(1, 1);
  });

  it('follows a rest view that is itself gliding, without a kick', () => {
    const { director, view, run } = setup();
    run(4, 1);
    let last = view.distance;
    let lastStep = 0;
    for (let i = 0; i < 600; i += 1) {
      const t = Math.min(1, i / 60);
      director.setRest({ ...HOME, distance: 28 + 20 * t * t * (3 - 2 * t) });
      run(FRAME, 0);
      const step = view.distance - last;
      expect(Math.abs(step - lastStep)).toBeLessThan(0.05);
      last = view.distance;
      lastStep = step;
    }
    expect(view.distance).toBeCloseTo(48, 1);
  });

  it('glides from a view of the visitor to the rest view on request', () => {
    const { director, view, run } = setup();
    Object.assign(view, { x: 3, y: 2, z: 1, distance: 9 });
    director.setRest(HOME);
    director.glideToRest(view);
    expect(run(1 / 60, 0)).toBeLessThan(0.1);
    run(8, 0);
    expect(view.y).toBeCloseTo(HOME.y, 1);
    expect(view.distance).toBeCloseTo(HOME.distance, 1);
    expect(director.phase).toBe('visitor');
  });

  it('keeps its speed when that request comes in the middle of a movement', () => {
    const { director, view, run } = setup();
    run(0.5, 1);
    const from = view.y;
    run(FRAME, 1);
    const speed = (view.y - from) / FRAME;
    const before = view.y;
    director.glideToRest(view);
    run(FRAME, 0);
    expect(Math.abs((view.y - before) / FRAME - speed)).toBeLessThan(Math.abs(speed) * 0.25);
  });

  it('tells once that the way back begins', () => {
    const { director, view, run } = setup();
    run(1, 1);
    director.takeOver();
    expect(director.willReturn).toBe(true);
    expect(director.noteObjects(true, view)).toBe(false);
    expect(director.noteObjects(false, view)).toBe(true);
    expect(director.noteObjects(false, view)).toBe(false);
    expect(director.willReturn).toBe(false);
  });
});
