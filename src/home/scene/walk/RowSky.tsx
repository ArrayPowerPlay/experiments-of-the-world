/**
 * What lies behind the row: Tuscany, and the desert of Egypt behind Eratosthenes. Both skies have the same colours, only the land
 * differs. On the way from one to the other the new land comes in from the side with a very soft edge, as a landscape does
 * for somebody walking past. Where only one land is visible, only one is drawn.
 */
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import { CustomBlending, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, SrcAlphaFactor, type Group } from 'three';
import { SUN_POSITION } from '../../../experiments/galileo/layout';
import { SkyDome } from '../../../scene/SkyDome';
import { useSession } from './session';

/** Half the width of the soft edge, and of the widest picture, as the slope of the line of sight to the side. */
const SOFT = 0.32;
const WIDEST = 0.62;
/** The last line of the sky's shader, and the same line with a see-through right side. */
const SOLID = 'vec4(color * uBrightness, 1.0)';
const FADING = 'vec4(color * uBrightness, 1.0 - smoothstep(uEdge - SOFT, uEdge + SOFT, direction.x / max(0.05, -direction.z)))'
  .replaceAll('SOFT', SOFT.toFixed(2));

/** The sky mesh inside a group. */
function skyIn(group: Group | null): Mesh | null {
  const mesh = group?.children[0];
  return mesh instanceof Mesh ? mesh : null;
}

/** The far landscape of the home page. */
export function RowSky() {
  const session = useSession();
  const tuscany = useRef<Group>(null);
  const desert = useRef<Group>(null);
  const edge = useRef({ value: -10 });

  // The desert is painted over Tuscany. It stays among the solid things (drawn first), only its blending is switched on.
  useLayoutEffect(() => {
    const mesh = skyIn(desert.current);
    if (!mesh || !(mesh.material instanceof ShaderMaterial)) return;
    const { material } = mesh;
    if (!material.fragmentShader.includes(SOLID)) throw new Error('The shader of SkyDome has changed: RowSky must follow');
    material.uniforms.uEdge = edge.current;
    material.fragmentShader = `uniform float uEdge;\n${material.fragmentShader.replace(SOLID, FADING)}`;
    material.blending = CustomBlending;
    material.blendSrc = SrcAlphaFactor;
    material.blendDst = OneMinusSrcAlphaFactor;
    // The canvas itself must stay solid, also where only the desert is drawn, or the page would shine through it.
    material.blendSrcAlpha = OneFactor;
    material.blendDstAlpha = OneFactor;
    material.needsUpdate = true;
    mesh.renderOrder = -999;
  }, []);

  useFrame(() => {
    const { egypt } = session;
    edge.current.value = (2 * egypt - 1) * (WIDEST + SOFT);
    if (desert.current) desert.current.visible = egypt > 0;
    if (tuscany.current) tuscany.current.visible = egypt < 1;
  }, -40);

  return (
    <>
      <group ref={tuscany}><SkyDome sun={SUN_POSITION} /></group>
      <group ref={desert}><SkyDome sun={SUN_POSITION} land="desert" /></group>
    </>
  );
}
