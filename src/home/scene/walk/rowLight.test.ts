/** Tests of the sun that walks along with the visitor. */
import { DirectionalLight, OrthographicCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { SUN_POSITION } from '../../../experiments/galileo/layout';
import { STOPS } from '../../catalogue';
import { stopX } from '../../layout';
import { createLightState, lightOfExperiment, lightOfRow, mixLight, placeSun } from './rowLight';

const GALILEO = STOPS.findIndex((stop) => stop.id === 'galileo');

/** Builds the light the scene uses. */
function createSun(): DirectionalLight {
  const sun = new DirectionalLight();
  sun.shadow.camera = new OrthographicCamera();
  sun.shadow.camera.up.set(0, 0, 1);
  sun.shadow.mapSize.set(4096, 4096);
  return sun;
}

describe('sun of the row', () => {
  it('has the direction of each experiment at its stop, and a front light only in Egypt', () => {
    const sun = new Vector3(...SUN_POSITION).normalize();
    expect(new Vector3().copy(lightOfRow(GALILEO, 20, createLightState()).direction).distanceTo(sun)).toBeLessThan(1e-9);
    expect(lightOfRow(GALILEO, 20, createLightState()).front).toBe(0);
    expect(lightOfRow(0, 20, createLightState()).front).toBe(1);
    expect(lightOfRow(0, 20, createLightState()).direction.z).toBeCloseTo(0, 9);
  });

  it('turns without a jump all along the row', () => {
    let before = lightOfRow(-0.2, 20, createLightState());
    for (let position = -0.19; position <= 5.2; position += 0.01) {
      const now = lightOfRow(position, 20, createLightState());
      expect(new Vector3().copy(now.direction).distanceTo(before.direction)).toBeLessThan(0.012);
      expect(Math.abs(now.front - before.front)).toBeLessThan(0.02);
      expect(Math.abs(now.x - before.x)).toBeLessThan(0.31);
      before = now;
    }
  });

  it('ends the flight with the light of the experiment', () => {
    const goal = lightOfExperiment('eratosthenes', createLightState());
    const end = mixLight(lightOfRow(0.1, 20, createLightState()), goal, 1, createLightState());
    expect(end).toEqual(goal);
  });
});

describe('shadow box', () => {
  it('holds the whole visible part of the row', () => {
    const sun = createSun();
    for (const position of [0, 0.4, 1, 3.7]) {
      placeSun(sun, lightOfRow(position, 24, createLightState()));
      sun.updateMatrixWorld();
      sun.target.updateMatrixWorld();
      sun.shadow.updateMatrices(sun);
      const camera = sun.shadow.camera;
      for (const x of [-24, 24]) for (const y of [0, 16]) for (const z of [-11, 11]) {
        const p = new Vector3(stopX(position) + x, y, z).project(camera);
        expect(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z))).toBeLessThanOrEqual(1);
      }
    }
  });

  it('moves in whole shadow pixels while the direction stays, so that edges do not crawl', () => {
    const sun = createSun();
    const axis = new Vector3();
    /** Place of the light along the first axis of its shadow map, in pixels. */
    const pixel = (position: number): number => {
      placeSun(sun, lightOfRow(position, 24, createLightState()));
      axis.set(0, 0, 1).cross(new Vector3().copy(sun.position).sub(sun.target.position)).normalize();
      const { left, right } = sun.shadow.camera;
      return (sun.target.position.dot(axis) / (right - left)) * 4096;
    };
    const moved = pixel(3.137) - pixel(2.9);
    expect(Math.abs(moved)).toBeGreaterThan(10);
    expect(Math.abs(moved - Math.round(moved))).toBeLessThan(1e-3);
  });
});
