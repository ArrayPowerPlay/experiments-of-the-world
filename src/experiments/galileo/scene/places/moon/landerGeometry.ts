/**
 * Builds the miniature lunar landing stage (Apollo descent stage silhouette):
 * octagonal gold-foil body, dark thermal panels, four splayed legs with footpads seated at y = 0,
 * recessed engine bell, boarding ladder, top deck rail, dish antenna and blinking beacon mast.
 */
import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three';

import { mergeGroupByMaterial } from './mergeByMaterial';

/** Shared references returned by `buildLander` so the scene can animate the foil glint and beacon lamp. */
export interface LanderRig {
  readonly group: Group;
  /** Updates the blinking beacon lamp and the slow gold-foil glint for time `t` (seconds). */
  update(t: number): void;
  /** Disposes every geometry and material created for the lander. */
  dispose(): void;
}

/** Places a cylinder strut connecting point `a` to point `b`. */
function createStrut(
  a: Vector3,
  b: Vector3,
  radius: number,
  material: MeshStandardMaterial,
  geometries: BufferGeometry[],
): Mesh {
  const dir = new Vector3().subVectors(b, a);
  const length = dir.length();
  const geometry = new CylinderGeometry(radius, radius, length, 8);
  geometries.push(geometry);
  const mesh = new Mesh(geometry, material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Computes a calm blinking intensity curve (0..1) with a soft resting glow. */
function beaconPulse(t: number): number {
  const cycle = ((t % 2.8) + 2.8) % 2.8;
  // Crisp calm pulse that rises smoothly and settles back to a faint standby ember.
  const main = Math.exp(-Math.pow((cycle - 0.35) / 0.16, 2));
  const faint = Math.exp(-Math.pow((cycle - 0.85) / 0.12, 2)) * 0.4;
  return Math.min(1, main + faint);
}

/** Builds the complete landing stage centred at (0, 0, 0) with footpads flat at y = 0. */
export function buildLander(foilTextures: {
  map: Texture;
  normalMap: Texture;
  roughnessMap: Texture;
}): LanderRig {
  const group = new Group();
  group.name = 'moon-lander';
  const geometries: BufferGeometry[] = [];
  const materials: Material[] = [];

  const track = <T extends BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Materials: bright crinkled gold Kapton foil, dark graphite thermal blanket, brushed metal, amber beacon.
  const foilMaterial = trackMat(
    new MeshStandardMaterial({
      color: '#ffe38c',
      map: foilTextures.map,
      normalMap: foilTextures.normalMap,
      roughnessMap: foilTextures.roughnessMap,
      metalness: 0.62,
      roughness: 0.34,
      emissive: '#8c5c10',
      emissiveIntensity: 0.16,
    }),
  );

  const darkBlanket = trackMat(
    new MeshStandardMaterial({
      color: '#3e434d',
      metalness: 0.42,
      roughness: 0.58,
    }),
  );

  const metal = trackMat(
    new MeshStandardMaterial({
      color: '#9ea2aa',
      metalness: 0.82,
      roughness: 0.38,
    }),
  );

  const legGold = trackMat(
    new MeshStandardMaterial({
      color: '#c99b42',
      metalness: 0.84,
      roughness: 0.36,
    }),
  );

  const engineMetal = trackMat(
    new MeshStandardMaterial({
      color: '#3f4147',
      metalness: 0.78,
      roughness: 0.5,
    }),
  );

  const dishWhite = trackMat(
    new MeshStandardMaterial({
      color: '#cbc7be',
      metalness: 0.14,
      roughness: 0.62,
      side: DoubleSide,
    }),
  );

  const beaconMaterial = trackMat(
    new MeshStandardMaterial({
      color: '#ffbe55',
      emissive: '#ffaa33',
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );

  const beaconHalo = trackMat(
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uColor: { value: new Color('#ffbc52') },
        uOpacity: { value: 0.45 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          // Soft centre-weighted glow that fades smoothly to zero at the outer rim.
          float core = pow(clamp(dot(vNormal, vView), 0.0, 1.0), 3.2);
          gl_FragColor = vec4(uColor, core * uOpacity);
        }
      `,
    }),
  );

  // Dimensions (footpads rest at y = 0, body deck around y = 1.65).
  const bodyBottomY = 0.78;
  const bodyHeight = 0.88;
  const bodyMidY = bodyBottomY + bodyHeight * 0.5;
  const bodyTopY = bodyBottomY + bodyHeight;
  const bodyRadius = 0.92;

  // Octagonal foil-wrapped descent body.
  const body = new Mesh(track(new CylinderGeometry(bodyRadius, bodyRadius * 1.03, bodyHeight, 8)), foilMaterial);
  body.position.y = bodyMidY;
  body.rotation.y = Math.PI / 8;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Top & bottom octagonal structural collar plates.
  const topPlate = new Mesh(track(new CylinderGeometry(bodyRadius * 0.96, bodyRadius * 1.01, 0.08, 8)), metal);
  topPlate.position.y = bodyTopY + 0.03;
  topPlate.rotation.y = Math.PI / 8;
  topPlate.castShadow = true;
  topPlate.receiveShadow = true;
  group.add(topPlate);

  const bottomPlate = new Mesh(track(new CylinderGeometry(bodyRadius * 1.04, bodyRadius * 0.9, 0.09, 8)), darkBlanket);
  bottomPlate.position.y = bodyBottomY - 0.02;
  bottomPlate.rotation.y = Math.PI / 8;
  bottomPlate.castShadow = true;
  bottomPlate.receiveShadow = true;
  group.add(bottomPlate);

  // Dark thermal blanket accent panels on alternating faces for silhouette contrast.
  const panelGeo = track(new BoxGeometry(0.56, bodyHeight * 0.76, 0.06));
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const panel = new Mesh(panelGeo, darkBlanket);
    panel.position.set(Math.sin(angle) * (bodyRadius * 0.92), bodyMidY, Math.cos(angle) * (bodyRadius * 0.92));
    panel.rotation.y = angle;
    panel.castShadow = true;
    panel.receiveShadow = true;
    group.add(panel);
  }

  // Descent engine bell under the body (stops clearly above the regolith).
  const bell = new Mesh(track(new CylinderGeometry(0.18, 0.34, 0.42, 16, 1, false)), engineMetal);
  bell.position.y = bodyBottomY - 0.24;
  bell.castShadow = true;
  bell.receiveShadow = true;
  group.add(bell);

  // Four splayed landing legs with wide footpads resting firmly at y = 0.
  const footRadius = 1.62;
  const padGeo = track(new CylinderGeometry(0.2, 0.28, 0.065, 16));
  const hubGeo = track(new SphereGeometry(0.06, 10, 8));

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const dirX = Math.sin(angle);
    const dirZ = Math.cos(angle);
    const tanX = Math.cos(angle);
    const tanZ = -Math.sin(angle);

    // Footpad seated flush on the flat lander pad (bottom at y = 0).
    const footPos = new Vector3(dirX * footRadius, 0.032, dirZ * footRadius);
    const pad = new Mesh(padGeo, legGold);
    pad.position.copy(footPos);
    pad.castShadow = true;
    pad.receiveShadow = true;
    group.add(pad);

    // Main primary diagonal strut from top shoulder to footpad.
    const topAnchor = new Vector3(dirX * (bodyRadius * 0.95), bodyTopY - 0.08, dirZ * (bodyRadius * 0.95));
    const footJoint = new Vector3(dirX * footRadius, 0.06, dirZ * footRadius);
    group.add(createStrut(topAnchor, footJoint, 0.044, legGold, geometries));

    // Upper sleeve cuff.
    const sleeveMid = topAnchor.clone().lerp(footJoint, 0.32);
    const sleeve = new Mesh(hubGeo, metal);
    sleeve.position.copy(sleeveMid);
    sleeve.castShadow = true;
    group.add(sleeve);

    // Twin lower diagonal A-frame braces from body bottom corners to the leg knee.
    const knee = topAnchor.clone().lerp(footJoint, 0.56);
    const braceLeft = new Vector3(
      dirX * (bodyRadius * 0.85) + tanX * 0.36,
      bodyBottomY + 0.04,
      dirZ * (bodyRadius * 0.85) + tanZ * 0.36,
    );
    const braceRight = new Vector3(
      dirX * (bodyRadius * 0.85) - tanX * 0.36,
      bodyBottomY + 0.04,
      dirZ * (bodyRadius * 0.85) - tanZ * 0.36,
    );
    group.add(createStrut(braceLeft, knee, 0.025, metal, geometries));
    group.add(createStrut(braceRight, knee, 0.025, metal, geometries));

    // Horizontal stabilizer tie from lower body centre to the leg.
    const tieAnchor = new Vector3(dirX * (bodyRadius * 0.92), bodyBottomY + 0.04, dirZ * (bodyRadius * 0.92));
    group.add(createStrut(tieAnchor, knee, 0.022, metal, geometries));

    // Boarding ladder mounted on the front leg (i === 0, facing +z towards the boot prints).
    if (i === 0) {
      const ladderTop = new Vector3(0, bodyTopY + 0.02, bodyRadius * 0.98);
      const ladderBot = new Vector3(0, 0.28, footRadius - 0.12);
      for (const side of [-0.14, 0.14]) {
        const a = ladderTop.clone().add(new Vector3(side, 0, 0));
        const b = ladderBot.clone().add(new Vector3(side, 0, 0));
        group.add(createStrut(a, b, 0.015, metal, geometries));
      }
      const rungs = 6;
      for (let r = 1; r <= rungs; r++) {
        const t = r / (rungs + 1);
        const mid = ladderTop.clone().lerp(ladderBot, t);
        const left = mid.clone().add(new Vector3(-0.14, 0, 0));
        const right = mid.clone().add(new Vector3(0.14, 0, 0));
        group.add(createStrut(left, right, 0.011, metal, geometries));
      }
      // Small porch deck at the top of the ladder.
      const porch = new Mesh(track(new BoxGeometry(0.46, 0.04, 0.24)), metal);
      porch.position.set(0, bodyTopY + 0.02, bodyRadius * 1.06);
      porch.castShadow = true;
      group.add(porch);
    }
  }

  // Compact equipment module / ascent hatch stub on top of the descent stage so it reads cleanly.
  const deckBox = new Mesh(track(new BoxGeometry(0.72, 0.28, 0.68)), darkBlanket);
  deckBox.position.set(-0.08, bodyTopY + 0.2, -0.05);
  deckBox.castShadow = true;
  deckBox.receiveShadow = true;
  group.add(deckBox);

  const deckFoil = new Mesh(track(new BoxGeometry(0.48, 0.22, 0.42)), foilMaterial);
  deckFoil.position.set(0.24, bodyTopY + 0.17, 0.18);
  deckFoil.castShadow = true;
  deckFoil.receiveShadow = true;
  group.add(deckFoil);

  // Guard rail ring around the deck edge.
  const rail = new Mesh(track(new TorusGeometry(0.68, 0.018, 6, 8)), metal);
  rail.rotation.x = Math.PI / 2;
  rail.rotation.z = Math.PI / 8;
  rail.position.y = bodyTopY + 0.3;
  rail.castShadow = true;
  group.add(rail);

  // High-gain parabolic dish antenna aimed slightly toward the Earth in the upper sky.
  const dishPost = createStrut(
    new Vector3(-0.34, bodyTopY + 0.24, -0.22),
    new Vector3(-0.38, bodyTopY + 0.92, -0.24),
    0.022,
    metal,
    geometries,
  );
  group.add(dishPost);

  const dishPivot = new Group();
  dishPivot.position.set(-0.38, bodyTopY + 0.92, -0.24);
  dishPivot.rotation.set(-0.55, 0.4, 0.25);
  // Concave parabolic dish built with LatheGeometry for real bowl depth and rim shadow.
  const dishProfile = [
    new Vector2(0.0, 0.0),
    new Vector2(0.07, 0.008),
    new Vector2(0.15, 0.032),
    new Vector2(0.24, 0.082),
    new Vector2(0.32, 0.148),
    new Vector2(0.335, 0.142),
    new Vector2(0.25, 0.068),
    new Vector2(0.14, 0.015),
    new Vector2(0.055, -0.02),
    new Vector2(0.0, -0.024),
  ];
  const dishBowl = new Mesh(track(new LatheGeometry(dishProfile, 22)), dishWhite);
  dishBowl.rotation.x = Math.PI / 2;
  dishBowl.castShadow = true;
  dishBowl.receiveShadow = true;
  dishPivot.add(dishBowl);
  const dishRim = new Mesh(track(new TorusGeometry(0.326, 0.014, 6, 22)), metal);
  dishRim.position.z = 0.145;
  dishRim.castShadow = true;
  dishPivot.add(dishRim);
  const dishBackHub = new Mesh(track(new CylinderGeometry(0.068, 0.082, 0.08, 12)), darkBlanket);
  dishBackHub.rotation.x = Math.PI / 2;
  dishBackHub.position.z = -0.04;
  dishBackHub.castShadow = true;
  dishPivot.add(dishBackHub);
  const dishFeed = createStrut(
    new Vector3(0, 0, 0.02),
    new Vector3(0, 0, 0.31),
    0.012,
    metal,
    geometries,
  );
  dishPivot.add(dishFeed);
  const feedHead = new Mesh(track(new CylinderGeometry(0.028, 0.02, 0.045, 10)), darkBlanket);
  feedHead.rotation.x = Math.PI / 2;
  feedHead.position.z = 0.31;
  dishPivot.add(feedHead);
  group.add(dishPivot);

  // Vertical telemetry mast with blinking amber status beacon on top.
  const mastBase = new Vector3(0.26, bodyTopY + 0.24, -0.18);
  const mastTop = new Vector3(0.26, bodyTopY + 1.48, -0.18);
  group.add(createStrut(mastBase, mastTop, 0.018, metal, geometries));

  const beaconCap = new Mesh(track(new CylinderGeometry(0.055, 0.065, 0.05, 10)), metal);
  beaconCap.position.set(mastTop.x, mastTop.y - 0.01, mastTop.z);
  group.add(beaconCap);

  const beaconBulb = new Mesh(track(new SphereGeometry(0.058, 12, 10)), beaconMaterial);
  beaconBulb.position.set(mastTop.x, mastTop.y + 0.05, mastTop.z);
  group.add(beaconBulb);

  const beaconGlow = new Mesh(track(new SphereGeometry(0.24, 16, 12)), beaconHalo);
  beaconGlow.position.copy(beaconBulb.position);
  group.add(beaconGlow);

  // Merge all static sub-meshes by material so the lander costs only a handful of draw calls.
  const mergedGeometries = mergeGroupByMaterial(group);

  return {
    group,
    update(t: number) {
      const pulse = beaconPulse(t);
      beaconMaterial.emissiveIntensity = 0.35 + pulse * 2.4;
      beaconHalo.uniforms.uOpacity!.value = 0.14 + pulse * 0.72;

      // Gentle travelling glint across the crinkled Kapton foil.
      const glint = 0.5 + 0.5 * Math.sin(t * 0.95) * Math.cos(t * 0.37);
      foilMaterial.emissiveIntensity = 0.1 + glint * 0.28;
      foilMaterial.roughness = 0.38 - glint * 0.14;
    },
    dispose() {
      mergedGeometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
