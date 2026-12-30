/** Tests for the paths of clouds and birds: nothing may pop, and nothing may cross the tower, the mast or the drop lanes. */
import { describe, expect, it } from 'vitest';
import { plazaDistance } from '../ground/groundPlan';
import { BEAM_END_X, TOWER } from '../../layout';
import { birdPoseAt, createBirdPose, type BirdPose } from './birds';
import { CLOUDS, cloudMomentAt, cloudVeil, createCloudMoment, type CloudMoment } from './clouds';
import { CLOUD_SHADOW_MAX_DEPTH, cloudShadowFactorAt } from './cloudShadows';
import { grassDensity, isDropArea } from './grass';
import { IMAGINED_BOX } from '../imagined/places';

describe('clouds', () => {
  it('never jump while they can be seen', () => {
    for (const cloud of CLOUDS) {
      let before: CloudMoment = cloudMomentAt(cloud, 0, createCloudMoment());
      for (let t = 0.1; t < 900; t += 0.1) {
        const now = cloudMomentAt(cloud, t, createCloudMoment());
        expect(Math.abs(now.opacity - before.opacity)).toBeLessThan(0.03);
        if (now.opacity > 0.01 && before.opacity > 0.01) expect(Math.abs(now.x - before.x)).toBeLessThan(0.1);
        before = now;
      }
    }
  });

  it('stay well behind the tower and the lanes', () => {
    for (const cloud of CLOUDS) expect(cloud.z + cloud.scale * 1.3).toBeLessThan(TOWER.z - TOWER.radius - 0.3);
  });

  it('are solid behind the tower and thin in front of it', () => {
    expect(cloudVeil(-6)).toBe(1);
    expect(cloudVeil(6)).toBeLessThan(0.15);
  });

  it('always leave some cloud in the sky', () => {
    for (let t = 0; t < 900; t += 1) {
      const seen = CLOUDS.filter((c) => cloudMomentAt(c, t, createCloudMoment()).opacity > 0.6).length;
      expect(seen).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('birds', () => {
  it('fly smoothly, keep clear of tower and beam, and sometimes go away', () => {
    for (const bird of [0, 1, 2]) {
      let before: BirdPose = birdPoseAt(bird, 0, createBirdPose());
      let away = 0;
      for (let t = 0.05; t < 300; t += 0.05) {
        const now = birdPoseAt(bird, t, createBirdPose());
        expect(now.position.distanceTo(before.position)).toBeLessThan(0.35);
        expect(Math.abs(now.presence - before.presence)).toBeLessThan(0.05);
        if (now.presence > 0) {
          expect(Math.hypot(now.position.x - TOWER.x, now.position.z)).toBeGreaterThan(TOWER.radius + 1.2);
          expect(Math.hypot(now.position.x - BEAM_END_X, now.position.z)).toBeGreaterThan(1);
        } else away++;
        before = now;
      }
      expect(away).toBeGreaterThan(200);
    }
  });
});

describe('birds beside the imagined world', () => {
  it('pass above the scroll and its sign, without a jump', () => {
    for (const bird of [0, 1, 2]) {
      const before = birdPoseAt(bird, 0, createBirdPose(), 1);
      let passed = 0;
      for (let t = 0.05; t < 300; t += 0.05) {
        const { position, presence } = birdPoseAt(bird, t, createBirdPose(), 1);
        expect(position.distanceTo(before.position)).toBeLessThan(0.35);
        before.position.copy(position);
        if (presence === 0 || position.x < 3.4 || position.x > 6.6) continue;
        passed++;
        expect(position.y).toBeGreaterThan(IMAGINED_BOX.max[1] + 0.3);
      }
      expect(passed).toBeGreaterThan(20);
    }
  });
});

describe('cloud shadows', () => {
  it('stay within subtle bounds, move smoothly with time, and fade cleanly to 1 when strength is 0', () => {
    let sawShade = false;
    let prev = cloudShadowFactorAt(0, 0, 0, 1);
    for (let t = 0.25; t <= 120; t += 0.25) {
      const value = cloudShadowFactorAt(0, 0, t, 1);
      expect(value).toBeGreaterThanOrEqual(1 - CLOUD_SHADOW_MAX_DEPTH - 1e-6);
      expect(value).toBeLessThanOrEqual(1);
      expect(Math.abs(value - prev)).toBeLessThan(0.03);
      if (value < 0.92) sawShade = true;
      prev = value;
    }
    expect(sawShade).toBe(true);
    expect(cloudShadowFactorAt(0, 0, 20, 0)).toBe(1);
  });
});

describe('grass', () => {
  it('leaves the drop area and the paving free, and grows on the lawn', () => {
    expect(grassDensity(0, 8)).toBeGreaterThan(0.3);
    for (let x = -7; x <= 7; x += 0.1) {
      for (let z = -7; z <= 7; z += 0.1) {
        if (isDropArea(x, z) || plazaDistance(x, z) < 0) expect(grassDensity(x, z)).toBe(0);
      }
    }
  });
});
