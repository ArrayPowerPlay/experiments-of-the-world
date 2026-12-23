/** Draws the blade trail as a tapering ribbon of warm light, straight in screen space on top of the scene. */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Mesh, ShaderMaterial } from 'three';
import { PALETTE } from '../../../../scene/look';
import { bladeTrail, TRAIL_LIFE_MS, TRAIL_POINTS } from './trailPoints';

/** Width of the ribbon at its brightest place, px. */
const WIDTH_PX = 11;

/** Builds the empty ribbon: two vertices per trail point. */
function createRibbon(): Mesh<BufferGeometry, ShaderMaterial> {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(TRAIL_POINTS * 6), 3).setUsage(DynamicDrawUsage));
  // x: -1..1 across the ribbon, y: 0..1 strength.
  geometry.setAttribute('ribbon', new BufferAttribute(new Float32Array(TRAIL_POINTS * 4), 2).setUsage(DynamicDrawUsage));
  const index: number[] = [];
  for (let i = 0; i < TRAIL_POINTS - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  geometry.setIndex(index);
  const material = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { glow: { value: new Color(PALETTE.highlight) } },
    vertexShader: 'attribute vec2 ribbon; varying vec2 vRibbon; void main() { vRibbon = ribbon; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      varying vec2 vRibbon;
      uniform vec3 glow;
      void main() {
        float across = 1.0 - abs(vRibbon.x);
        float core = smoothstep(0.55, 0.95, across);
        float halo = across * across;
        gl_FragColor = vec4(mix(glow, vec3(1.0, 0.97, 0.9), core) * (core + halo * 0.55) * vRibbon.y, 1.0);
      }`,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1000;
  mesh.visible = false;
  return mesh;
}

/** The ribbon mesh and how it is refilled every frame. */
class Ribbon {
  readonly mesh = createRibbon();

  /** Redraws the trail of real time `now` (ms) for a canvas of the given size in CSS pixels. */
  update(now: number, width: number, height: number): void {
    const { mesh } = this;
    const points = bladeTrail.visible(now);
    mesh.visible = points.length > 1;
    if (!mesh.visible) return;
    const position = mesh.geometry.getAttribute('position');
    const ribbon = mesh.geometry.getAttribute('ribbon');
    for (let i = 0; i < points.length; i++) {
      const here = points[i]!;
      const from = here.starts ? here : (points[i - 1] ?? here);
      const next = points[i + 1];
      const to = next && !next.starts ? next : here;
      const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
      const age = Math.min(1, Math.max(0, 1 - (now - here.atMs) / TRAIL_LIFE_MS));
      // Thin at the tip and at the tail, like the glint of a blade.
      const tip = Math.min(1, (points.length - 1 - i) / 2 + 0.25);
      const half = (WIDTH_PX / 2) * age * tip;
      const sideX = (-(to.y - from.y) / length) * half;
      const sideY = ((to.x - from.x) / length) * half;
      const strength = here.starts ? 0 : age;
      for (const s of [0, 1]) {
        const sign = s === 0 ? -1 : 1;
        position.setXYZ(i * 2 + s, ((here.x + sideX * sign) / width) * 2 - 1, 1 - ((here.y + sideY * sign) / height) * 2, 0);
        ribbon.setXY(i * 2 + s, sign, strength);
      }
    }
    mesh.geometry.setDrawRange(0, (points.length - 1) * 6);
    position.needsUpdate = true;
    ribbon.needsUpdate = true;
  }

  /** Frees everything on the graphics card. */
  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** The glowing trail of the current swipe. Invisible when nobody swipes. */
export function BladeTrail() {
  const ribbon = useMemo(() => new Ribbon(), []);
  useEffect(() => () => ribbon.dispose(), [ribbon]);
  useFrame(({ size }) => ribbon.update(performance.now(), size.width, size.height));
  return <primitive object={ribbon.mesh} dispose={null} />;
}
