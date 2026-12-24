/** Tests of the hit areas and of the way between screen and scene, with a real camera at the distances of the page. */
import { PerspectiveCamera } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { SUN_RANGE, distanceAt, placeOnEarth, sunAngleAt, sunPlace } from '../../layout';
import { toScreen, toStickPlane, type Viewport } from '../screen';
import { hands } from './hands';
import { cityHandle, pick, sunOnScreen } from './picking';

/** A camera nearly side-on, as at the start; `distance` 24 is a laptop, 60 a phone held sideways. */
function lookFrom(distance: number, yaw = 0.05): Viewport {
  const [width, height] = [844, 390];
  const camera = new PerspectiveCamera(32, width / height, 0.5, 220);
  camera.position.set(Math.sin(yaw) * distance, 1.5 + 0.16 * distance, Math.cos(yaw) * distance);
  camera.lookAt(0.8, 1.5, 0);
  camera.updateMatrixWorld();
  return { camera, width, height };
}

afterEach(() => {
  hands.put('sun', SUN_RANGE.start);
  hands.put('city', 5000);
  hands.step(1 / 60);
});

describe('what a press takes', () => {
  it.each([24, 60])('is the sun or the city within a finger, from %d units away', (distance) => {
    const view = lookFrom(distance);
    const sun = sunOnScreen(view);
    expect(sun.radius).toBeGreaterThanOrEqual(24);
    expect(pick(view, sun)).toBe('sun');
    expect(pick(view, { x: sun.x + 23, y: sun.y })).toBe('sun');
    expect(pick(view, { x: sun.x, y: sun.y + sun.radius + 2 })).toBeNull();
    const city = cityHandle(view);
    expect(pick(view, city)).toBe('city');
    expect(pick(view, { x: city.x, y: city.y + 20 })).toBe('city');
    expect(pick(view, { x: city.x, y: city.y - 80 })).toBeNull();
  });

  it('follows the city to its new place', () => {
    const view = lookFrom(24);
    const old = cityHandle(view);
    hands.put('city', 3000);
    hands.step(1 / 60);
    expect(pick(view, cityHandle(view))).toBe('city');
    expect(cityHandle(view).x).toBeGreaterThan(old.x + 30);
  });
});

describe('from the screen back into the scene', () => {
  it.each([-0.9, 0.05, 0.9])('finds the same angle and distance again when the camera is turned by %d', (yaw) => {
    const view = lookFrom(26, yaw);
    for (const angle of [-30, -7, 0, 10]) {
      const at = toStickPlane(view, toScreen(view, sunPlace(angle)))!;
      expect(sunAngleAt(at.x, at.y)).toBeCloseTo(angle, 6);
    }
    for (const distance of [3000, 7000]) {
      const { x, y } = placeOnEarth(distance);
      const at = toStickPlane(view, toScreen(view, [x, y, 0]))!;
      expect(distanceAt(at.x, at.y)).toBeCloseTo(distance, 3);
    }
  });

  it('finds nothing when the camera looks along the plane', () => {
    expect(toStickPlane(lookFrom(26, Math.PI / 2), { x: 422, y: 195 })).toBeNull();
  });
});
