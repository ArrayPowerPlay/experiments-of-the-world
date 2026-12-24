/**
 * Gold rays of sunlight, all parallel. Each comes from high up, passes the point of a stick and ends exactly where the stick's
 * shadow ends; one goes through the middle of the well's mouth to the wall or the water. Soft brighter places travel down them.
 * They fade out upwards: the light comes from very far away, not from the little ball.
 */
import { useFrame, type RootState } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Color, CylinderGeometry, ShaderMaterial, type Group, type Mesh } from 'three';
import { STICK, WELL, placeOnEarth, shadowTip, thirdPlaceAt } from '../../layout';
import { prefersCalm, view } from '../hands/hands';
import { RAY_GOLD } from './gold';
import { wellRayEnd } from './lightPath';
import { FACE_Z } from './stickShape';
import { useMoved } from './useMoved';

/** Length of a ray above the ground, scene units. */
const LENGTH = 7.2;
/** Radius in scene units, and the smallest one in pixels, so that a ray never breaks up into dots on a phone. */
const RADIUS = 0.018;
const MIN_RADIUS_PX = 0.8;
/** The brighter places: speed in units per second, and the time after which the pattern repeats without a seam. */
const FLOW_SPEED = 0.9;
const FLOW_SPACING = 2.4;
const FLOW_PERIOD_S = FLOW_SPACING / FLOW_SPEED;

/** Material of all rays; `along` counts scene units from the lower end. */
function createRayMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { flow: { value: 0 }, core: { value: new Color(RAY_GOLD.core) }, side: { value: new Color(RAY_GOLD.side) } },
    vertexShader: /* glsl */ `
      varying float along; varying float facing;
      void main() {
        along = position.y * length(modelMatrix[1].xyz);
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        facing = abs(dot(normalize(normalMatrix * normal), normalize(-seen.xyz)));
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: /* glsl */ `
      uniform float flow; uniform vec3 core; uniform vec3 side;
      varying float along; varying float facing;
      void main() {
        float wave = 0.5 + 0.5 * cos(6.2831853 * (along / ${FLOW_SPACING.toFixed(2)} + flow));
        float bright = wave * wave * wave;
        float fade = 1.0 - smoothstep(${(LENGTH - 3.4).toFixed(2)}, ${LENGTH.toFixed(2)}, along);
        gl_FragColor = vec4(mix(side, core, clamp(facing * 0.75 + bright * 0.35, 0.0, 1.0)), fade * (0.72 + 0.28 * bright));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
}

/** Lays a ray so that its lower end is at a point. */
function aim(ray: Mesh, x: number, y: number, z: number, length: number): void {
  ray.rotation.z = (view.sunAngleDeg * Math.PI) / 180;
  ray.position.set(x, y, z);
  ray.scale.y = length;
}

/** Pixels per scene unit at the middle of the scene, without making new objects. */
function pixelScale({ camera, size }: RootState): number {
  const zoom = (camera.projectionMatrix.elements[5] * size.height) / 2;
  return 'isPerspectiveCamera' in camera ? zoom / camera.position.length() : zoom;
}

/** Rays of Syene, Alexandria, the well and the third city: in this order. */
export function Rays() {
  const rays = useRef<Group>(null);
  const time = useRef(0);
  const { shape, material } = useMemo(() => ({
    shape: new CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0), material: createRayMaterial(),
  }), []);
  useEffect(() => () => { shape.dispose(); material.dispose(); }, [shape, material]);
  const moved = useMoved();
  useFrame((state, deltaS) => {
    const [syene, alexandria, well, third] = (rays.current?.children ?? []) as Mesh<CylinderGeometry, ShaderMaterial>[];
    if (!syene || !alexandria || !well || !third) return;
    if (!prefersCalm()) time.current = (time.current + Math.min(deltaS, 0.1)) % FLOW_PERIOD_S;
    syene.material.uniforms.flow!.value = time.current / FLOW_PERIOD_S;
    const radius = Math.max(RADIUS, MIN_RADIUS_PX / pixelScale(state));
    for (const ray of [syene, alexandria, well, third]) ray.scale.x = ray.scale.z = radius;
    if (!moved()) return;
    const { syeneDeg, alexandriaDeg, thirdDeg } = view.readings;
    const [syeneX, syeneY] = shadowTip(placeOnEarth(0), syeneDeg);
    aim(syene, syeneX, syeneY, FACE_Z, LENGTH);
    const [alexX, alexY] = shadowTip(placeOnEarth(view.distanceStadia), alexandriaDeg);
    aim(alexandria, alexX, alexY, FACE_Z, LENGTH);
    const [wellX, wellY] = wellRayEnd(view.sunAngleDeg);
    aim(well, wellX, wellY, WELL.z - 0.02, STICK.height - wellY);
    const [thirdX, thirdY] = shadowTip(thirdPlaceAt(view.third), thirdDeg);
    aim(third, thirdX, thirdY, FACE_Z, LENGTH);
    third.visible = view.third > 0;
  });
  return (
    <group ref={rays}>
      {['syene', 'alexandria', 'well', 'third'].map((id) => (
        <mesh key={id} geometry={shape} material={material} frustumCulled={false} renderOrder={3} dispose={null} />
      ))}
    </group>
  );
}
