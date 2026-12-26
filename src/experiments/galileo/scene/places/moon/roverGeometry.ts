/**
 * Builds a compact folded lunar rover parked near the lander:
 * four mesh-style wheels seated firmly at y = 0, folded tubular chassis, gold-foil battery pack,
 * folded seat backs, fender arcs, and a tilted low dish antenna.
 */
import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
  type Texture,
} from 'three';

import { mergeGroupByMaterial } from './mergeByMaterial';

/** Handle returned by `buildRover` for clean disposal on unmount. */
export interface RoverRig {
  readonly group: Group;
  dispose(): void;
}

/** Builds the folded rover centred at (0, 0, 0) with all four wheels resting at y = 0. */
export function buildRover(foilTextures: {
  map: Texture;
  normalMap: Texture;
  roughnessMap: Texture;
}): RoverRig {
  const group = new Group();
  group.name = 'moon-folded-rover';
  const geometries: BufferGeometry[] = [];
  const materials: MeshStandardMaterial[] = [];

  const track = <T extends BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = (m: MeshStandardMaterial): MeshStandardMaterial => {
    materials.push(m);
    return m;
  };

  const frameMetal = trackMat(
    new MeshStandardMaterial({ color: '#b4b8bf', metalness: 0.78, roughness: 0.36 }),
  );
  const darkTire = trackMat(
    new MeshStandardMaterial({ color: '#3a3d42', metalness: 0.6, roughness: 0.58 }),
  );
  const foil = trackMat(
    new MeshStandardMaterial({
      color: '#ffe08a',
      map: foilTextures.map,
      normalMap: foilTextures.normalMap,
      roughnessMap: foilTextures.roughnessMap,
      metalness: 0.62,
      roughness: 0.35,
      emissive: '#8c5c10',
      emissiveIntensity: 0.14,
    }),
  );
  const fenderMat = trackMat(
    new MeshStandardMaterial({ color: '#d6d2c8', metalness: 0.15, roughness: 0.65 }),
  );
  const darkPanel = trackMat(
    new MeshStandardMaterial({ color: '#2b2e33', metalness: 0.4, roughness: 0.68 }),
  );

  // Wheel radius defines exact resting height at y = 0.
  const wheelR = 0.19;
  const wheelWidth = 0.12;
  const axleY = wheelR;
  const trackHalfX = 0.46;
  const wheelbaseHalfZ = 0.52;

  const tireGeo = track(new CylinderGeometry(wheelR, wheelR, wheelWidth, 16));
  const hubGeo = track(new CylinderGeometry(wheelR * 0.46, wheelR * 0.46, wheelWidth + 0.02, 10));
  const fenderGeo = track(new TorusGeometry(wheelR + 0.035, 0.024, 6, 10, Math.PI * 0.92));

  // Four wheels with hubs and curved fenders.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wx = sx * trackHalfX;
      const wz = sz * wheelbaseHalfZ;

      const tire = new Mesh(tireGeo, darkTire);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(wx, axleY, wz);
      tire.castShadow = true;
      tire.receiveShadow = true;
      group.add(tire);

      const hub = new Mesh(hubGeo, frameMetal);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, axleY, wz);
      hub.castShadow = true;
      group.add(hub);

      const fender = new Mesh(fenderGeo, fenderMat);
      fender.rotation.y = Math.PI / 2;
      fender.rotation.z = 0.08;
      fender.position.set(wx, axleY + 0.02, wz);
      fender.castShadow = true;
      group.add(fender);

      // Suspension fork arm connecting wheel hub to the folded chassis rail.
      const arm = new Mesh(track(new BoxGeometry(0.18, 0.045, 0.05)), frameMetal);
      arm.position.set(sx * (trackHalfX - 0.08), axleY + 0.08, wz);
      arm.rotation.z = sx * 0.42;
      arm.castShadow = true;
      group.add(arm);
    }
  }

  // Folded flat-pack chassis bed sitting low over the axles.
  const deckY = axleY + 0.16;
  const chassis = new Mesh(track(new BoxGeometry(0.68, 0.075, 1.24)), frameMetal);
  chassis.position.set(0, deckY, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Side tubular rails showing the folded hinge look.
  for (const sx of [-0.36, 0.36]) {
    const rail = new Mesh(track(new BoxGeometry(0.036, 0.042, 1.16)), frameMetal);
    rail.position.set(sx, deckY + 0.06, 0);
    rail.castShadow = true;
    group.add(rail);
  }

  // Gold foil battery & electronics pack stowed at the front bay.
  const battery = new Mesh(track(new BoxGeometry(0.58, 0.22, 0.44)), foil);
  battery.position.set(0, deckY + 0.15, 0.32);
  battery.castShadow = true;
  battery.receiveShadow = true;
  group.add(battery);

  // Folded twin seat frames resting flat on the middle deck.
  for (const sx of [-0.17, 0.17]) {
    const seatBase = new Mesh(track(new BoxGeometry(0.24, 0.05, 0.26)), darkPanel);
    seatBase.position.set(sx, deckY + 0.06, -0.14);
    seatBase.castShadow = true;
    group.add(seatBase);

    const foldedBack = new Mesh(track(new BoxGeometry(0.22, 0.04, 0.24)), darkPanel);
    foldedBack.position.set(sx, deckY + 0.11, -0.18);
    foldedBack.rotation.x = 0.2;
    foldedBack.castShadow = true;
    group.add(foldedBack);
  }

  // Folded rear instrument rack and stowed umbrella dish antenna.
  const rearPack = new Mesh(track(new BoxGeometry(0.56, 0.16, 0.22)), frameMetal);
  rearPack.position.set(0, deckY + 0.11, -0.46);
  rearPack.castShadow = true;
  group.add(rearPack);

  const foldedMast = new Mesh(track(new CylinderGeometry(0.016, 0.018, 0.62, 8)), frameMetal);
  foldedMast.position.set(0.18, deckY + 0.28, -0.1);
  foldedMast.rotation.x = 1.26;
  foldedMast.rotation.z = -0.18;
  foldedMast.castShadow = true;
  group.add(foldedMast);

  // Small stowed concave high-gain dish with rim and feed horn.
  const dishGroup = new Group();
  dishGroup.position.set(-0.18, deckY + 0.34, 0.34);
  dishGroup.rotation.set(0.65, 0.35, -0.4);
  const dishMat = trackMat(
    new MeshStandardMaterial({ color: '#c8c4bc', metalness: 0.14, roughness: 0.62, side: DoubleSide }),
  );
  const dishProfile = [
    new Vector2(0.0, 0.0),
    new Vector2(0.05, 0.008),
    new Vector2(0.11, 0.032),
    new Vector2(0.19, 0.088),
    new Vector2(0.2, 0.084),
    new Vector2(0.12, 0.022),
    new Vector2(0.04, -0.015),
    new Vector2(0.0, -0.018),
  ];
  const dish = new Mesh(track(new LatheGeometry(dishProfile, 18)), dishMat);
  dish.castShadow = true;
  dish.receiveShadow = true;
  dishGroup.add(dish);
  const dishRim = new Mesh(track(new TorusGeometry(0.193, 0.01, 5, 18)), frameMetal);
  dishRim.rotation.x = Math.PI / 2;
  dishRim.position.y = 0.086;
  dishGroup.add(dishRim);
  const dishFeed = new Mesh(track(new CylinderGeometry(0.008, 0.008, 0.16, 6)), frameMetal);
  dishFeed.position.y = 0.08;
  dishGroup.add(dishFeed);
  group.add(dishGroup);

  // Compact camera head folded slightly forward.
  const camHead = new Mesh(track(new BoxGeometry(0.11, 0.08, 0.08)), fenderMat);
  camHead.position.set(0.22, deckY + 0.36, 0.2);
  camHead.castShadow = true;
  group.add(camHead);

  // Merge all static sub-meshes by material so the rover costs only a handful of draw calls.
  const mergedGeometries = mergeGroupByMaterial(group);

  return {
    group,
    dispose() {
      mergedGeometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
