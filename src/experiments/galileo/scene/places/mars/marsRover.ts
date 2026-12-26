/**
 * A small hand-made miniature Mars rover standing on the left plain, curiously watching the drop rig.
 * Its articulated camera mast slowly scans around as a pure function of time `t`, and a tiny amber lamp blinks.
 */
import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  Vector2,
  type BufferGeometry,
  type Material,
} from 'three';
import { ROVER_PLACEMENT, marsHeight, roverMastPose } from './marsPlan';
import { MARS_PALETTE } from './marsSurfaces';

/** Handle returned by `createMarsRover` for per-frame updates and cleanup. */
export interface MarsRoverHandle {
  readonly group: Group;
  update(t: number): void;
  dispose(): void;
}

/** Builds the miniature Mars rover and seats its six wheels cleanly on the terrain. */
export function createMarsRover(detailed: boolean): MarsRoverHandle {
  const group = new Group();
  group.name = 'mars-rover';

  const geometries: BufferGeometry[] = [];
  const materials: Material[] = [];
  const trackG = <T extends BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackM = <T extends Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const bodyMat = trackM(new MeshStandardMaterial({ color: MARS_PALETTE.roverBody, roughness: 0.55, metalness: 0.1 }));
  const dishMat = trackM(
    new MeshStandardMaterial({ color: MARS_PALETTE.roverBody, roughness: 0.45, metalness: 0.15, side: DoubleSide }),
  );
  const foilMat = trackM(new MeshStandardMaterial({ color: MARS_PALETTE.roverFoil, roughness: 0.35, metalness: 0.78 }));
  const trimMat = trackM(new MeshStandardMaterial({ color: MARS_PALETTE.roverTrim, roughness: 0.52, metalness: 0.55 }));
  const wheelMat = trackM(new MeshStandardMaterial({ color: MARS_PALETTE.roverWheel, roughness: 0.85, metalness: 0.25 }));
  const lensMat = trackM(new MeshStandardMaterial({ color: MARS_PALETTE.roverLens, roughness: 0.15, metalness: 0.9 }));
  const lampMat = trackM(
    new MeshStandardMaterial({
      color: MARS_PALETTE.roverLamp,
      emissive: MARS_PALETTE.roverLamp,
      emissiveIntensity: 0.2,
      roughness: 0.3,
    }),
  );

  const add = (parent: Group, geo: BufferGeometry, mat: Material, x = 0, y = 0, z = 0) => {
    const mesh = new Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Wheels: 6 grooved dark cylinders, resting at local y = wheelRadius.
  const wheelRadius = 0.145;
  const wheelSegs = detailed ? 18 : 12;
  const wheelGeo = trackG(new CylinderGeometry(wheelRadius, wheelRadius, 0.11, wheelSegs));
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = trackG(new CylinderGeometry(0.055, 0.055, 0.125, 10));
  hubGeo.rotateZ(Math.PI / 2);

  const wheelXs = [-0.42, 0.42];
  const wheelZs = [-0.52, 0.0, 0.52];
  for (const wx of wheelXs) {
    for (const wz of wheelZs) {
      add(group, wheelGeo, wheelMat, wx, wheelRadius, wz);
      add(group, hubGeo, foilMat, wx, wheelRadius, wz);
    }
  }

  // Rocker-bogie suspension struts connecting wheels to the chassis.
  const legGeo = trackG(new BoxGeometry(0.036, 0.36, 0.036));
  const railGeo = trackG(new BoxGeometry(0.036, 0.036, 1.08));
  for (const wx of wheelXs) {
    const side = Math.sign(wx);
    add(group, railGeo, trimMat, wx - side * 0.06, 0.34, 0);
    for (const wz of wheelZs) {
      add(group, legGeo, trimMat, wx - side * 0.05, 0.22, wz);
    }
  }
  const axleGeo = trackG(new BoxGeometry(0.76, 0.04, 0.05));
  add(group, axleGeo, trimMat, 0, 0.36, -0.05);

  // Main warm-white rover body & top solar/instrument deck.
  add(group, trackG(new BoxGeometry(0.64, 0.28, 0.88)), bodyMat, 0, 0.48, 0);
  // Gold thermal foil side panels & front trim plate.
  add(group, trackG(new BoxGeometry(0.67, 0.14, 0.52)), foilMat, 0, 0.46, 0.04);
  add(group, trackG(new BoxGeometry(0.46, 0.12, 0.03)), foilMat, 0, 0.47, 0.44);
  // Dark deck plate & thin vertical whip antenna.
  add(group, trackG(new BoxGeometry(0.58, 0.04, 0.8)), trimMat, 0, 0.63, 0);
  add(group, trackG(new CylinderGeometry(0.008, 0.012, 0.44, 6)), trimMat, -0.22, 0.86, 0.26);

  // Angled RTG finned power pack at the rear (-z).
  const rtg = new Group();
  rtg.position.set(0, 0.56, -0.49);
  rtg.rotation.x = -0.38;
  add(rtg, trackG(new CylinderGeometry(0.095, 0.105, 0.36, detailed ? 14 : 8)), trimMat, 0, 0.1, 0);
  add(rtg, trackG(new BoxGeometry(0.28, 0.3, 0.02)), foilMat, 0, 0.1, 0);
  group.add(rtg);

  // High-gain parabolic dish antenna.
  const dishPoints = [
    new Vector2(0, 0),
    new Vector2(0.08, 0.015),
    new Vector2(0.15, 0.05),
    new Vector2(0.18, 0.085),
  ];
  const dishGeo = trackG(new LatheGeometry(dishPoints, detailed ? 16 : 10));
  const dish = add(group, dishGeo, dishMat, -0.18, 0.74, -0.2);
  dish.rotation.x = 0.48;
  dish.rotation.z = -0.22;
  add(group, trackG(new CylinderGeometry(0.018, 0.022, 0.09, 8)), trimMat, -0.18, 0.78, -0.18);
  add(group, trackG(new CylinderGeometry(0.02, 0.025, 0.14, 8)), trimMat, -0.17, 0.67, -0.19);

  // Small blinking status lamp on the front corner of the deck.
  const lamp = new Mesh(trackG(new SphereGeometry(0.032, 10, 8)), lampMat);
  lamp.position.set(0.22, 0.675, 0.3);
  group.add(lamp);

  // Vertical mast neck mounted near the front right of the rover.
  add(group, trackG(new CylinderGeometry(0.036, 0.044, 0.52, detailed ? 12 : 8)), bodyMat, 0.14, 0.88, 0.24);
  add(group, trackG(new CylinderGeometry(0.06, 0.06, 0.06, 10)), trimMat, 0.14, 0.65, 0.24);

  // Articulated camera head (rotates gently to look around).
  const mastHead = new Group();
  mastHead.position.set(0.14, 1.15, 0.24);
  add(mastHead, trackG(new BoxGeometry(0.28, 0.14, 0.18)), bodyMat, 0, 0.02, 0.01);
  // Dark front visor bezel so the stereo lenses pop cleanly.
  add(mastHead, trackG(new BoxGeometry(0.24, 0.075, 0.025)), trimMat, 0, 0.018, 0.096);
  // Dual stereo navigation lenses & cyclops SuperCam lens.
  const eyeGeo = trackG(new CylinderGeometry(0.03, 0.03, 0.04, 12));
  eyeGeo.rotateX(Math.PI / 2);
  add(mastHead, eyeGeo, lensMat, -0.075, 0.015, 0.1);
  add(mastHead, eyeGeo, lensMat, 0.075, 0.015, 0.1);
  const camGeo = trackG(new CylinderGeometry(0.042, 0.046, 0.05, 14));
  camGeo.rotateX(Math.PI / 2);
  add(mastHead, camGeo, trimMat, 0, 0.045, 0.105);
  add(mastHead, trackG(new CylinderGeometry(0.028, 0.028, 0.02, 12)).rotateX(Math.PI / 2), lensMat, 0, 0.045, 0.128);
  group.add(mastHead);

  // Seat on Mars terrain.
  const groundY = marsHeight(ROVER_PLACEMENT.x, ROVER_PLACEMENT.z);
  group.position.set(ROVER_PLACEMENT.x, groundY, ROVER_PLACEMENT.z);
  group.rotation.y = ROVER_PLACEMENT.yaw;

  const update = (t: number) => {
    const pose = roverMastPose(t);
    mastHead.rotation.y = pose.yaw;
    mastHead.rotation.x = pose.pitch;
    lampMat.emissiveIntensity = pose.blink > 0 ? 1.8 : 0.12;
  };
  update(0);

  return {
    group,
    update,
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
