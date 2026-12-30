/**
 * Projected light on the inner face of the right white wall (`WALL_X`):
 * full upright saturated spectral band with rounded semicircular ends (matching the round shutter
 * hole), single-colour spot, or warm joined white spot. Rendered in a single pass with
 * NormalBlending so brightness is strictly highest at the centre (no ring/donut) and colours stay
 * rich without pale overexposure. Also casts a gentle floor spill and coloured bounce light.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  Color,
  DataTexture,
  LinearFilter,
  NormalBlending,
  RGBAFormat,
  ShaderMaterial,
} from 'three';
import type { Mesh, PointLight } from 'three';
import { LIGHT_NM, ROOM, WALL_X } from '../../layout';
import { liveTrace } from '../../physics/glide';
import { extractWallSpot } from './beamMath';
import { FLOOR_SPILL_FRAGMENT, QUAD_VERTEX, WALL_BAND_FRAGMENT } from './shaders';
import { WARM_SUN_RGB, wavelengthToRgb, type Rgb } from './spectrum';

/** Builds a smooth 256-texel 1D spectral RGBA texture from red (bottom) to violet (top). */
function createSpectrumTexture(height = 256): DataTexture {
  const data = new Uint8Array(height * 4);
  const rgb: Rgb = [0, 0, 0];
  for (let i = 0; i < height; i++) {
    const t = i / (height - 1);
    const nm = LIGHT_NM.red + t * (LIGHT_NM.violet - LIGHT_NM.red);
    wavelengthToRgb(nm, rgb);
    const idx = i * 4;
    data[idx] = Math.round(Math.min(1, rgb[0] ** (1 / 2.2)) * 255);
    data[idx + 1] = Math.round(Math.min(1, rgb[1] ** (1 / 2.2)) * 255);
    data[idx + 2] = Math.round(Math.min(1, rgb[2] ** (1 / 2.2)) * 255);
    data[idx + 3] = 255;
  }
  const tex = new DataTexture(data, 1, height, RGBAFormat);
  tex.minFilter = LinearFilter;
  tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Writes RGB values directly into a shader uniform array without allocating per frame. */
function setRgbUniform(material: ShaderMaterial, name: string, r: number, g: number, b: number): void {
  const arr = material.uniforms[name]?.value as number[] | undefined;
  if (!arr) return;
  arr[0] = r;
  arr[1] = g;
  arr[2] = b;
}

/** Renders the spectral band, single colour spot, or joined white spot on the right white wall. */
export function WallBand() {
  const bandRef = useRef<Mesh>(null);
  const floorSpillRef = useRef<Mesh>(null);
  const bounceLightRef = useRef<PointLight>(null);
  const bounceTopRef = useRef<PointLight>(null);
  const tmpRgb = useMemo<Rgb>(() => [0, 0, 0], []);
  const tmpColor = useMemo(() => new Color(), []);

  const res = useMemo(() => {
    const tex = createSpectrumTexture(256);
    const main = new ShaderMaterial({
      vertexShader: QUAD_VERTEX,
      fragmentShader: WALL_BAND_FRAGMENT,
      uniforms: {
        uSpectrum: { value: tex },
        uOpacity: { value: 0 },
        uMode: { value: 0 },
        uSpotColor: { value: [1, 1, 1] },
        uAspect: { value: 3.0 },
      },
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    const spill = new ShaderMaterial({
      vertexShader: QUAD_VERTEX,
      fragmentShader: FLOOR_SPILL_FRAGMENT,
      uniforms: {
        uColor: { value: [0.95, 0.85, 0.65] },
        uOpacity: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });

    return { spectrumTex: tex, bandMat: main, spillMat: spill };
  }, []);

  useEffect(() => {
    return () => {
      res.spectrumTex.dispose();
      res.bandMat.dispose();
      res.spillMat.dispose();
    };
  }, [res]);

  const resRef = useRef(res);
  useEffect(() => {
    resRef.current = res;
  }, [res]);

  useFrame(() => {
    const trace = liveTrace();
    const spot = extractWallSpot(trace);
    const bandMesh = bandRef.current;
    const spillMesh = floorSpillRef.current;
    const light = bounceLightRef.current;
    const lightTop = bounceTopRef.current;
    const { bandMat, spillMat } = resRef.current;

    if (!bandMesh || !spillMesh || !light || !lightTop) return;

    if (spot.wall === 'dark' || spot.hitCount === 0) {
      bandMesh.visible = false;
      spillMesh.visible = false;
      if (bandMat.uniforms.uMode) bandMat.uniforms.uMode.value = 0;
      if (bandMat.uniforms.uOpacity) bandMat.uniforms.uOpacity.value = 0;
      if (spillMat.uniforms.uOpacity) spillMat.uniforms.uOpacity.value = 0;
      light.intensity = 0;
      lightTop.intensity = 0;
      return;
    }

    bandMesh.visible = true;
    spillMesh.visible = true;

    const wallX = WALL_X - 0.015;

    if (spot.wall === 'band') {
      const spanY = Math.max(0.5, spot.yMax - spot.yMin);
      const padY = 0.32;
      const height = spanY + padY * 2;
      const width = 0.92;

      bandMesh.position.set(wallX, spot.centerY, 0);
      bandMesh.scale.set(width, height, 1);
      if (bandMat.uniforms.uMode) bandMat.uniforms.uMode.value = 1;
      if (bandMat.uniforms.uOpacity) bandMat.uniforms.uOpacity.value = 0.96;
      if (bandMat.uniforms.uAspect) bandMat.uniforms.uAspect.value = height / width;

      // Subtle warm bounce on the wooden floor close to the wall.
      setRgbUniform(spillMat, 'uColor', 0.92, 0.72, 0.52);
      if (spillMat.uniforms.uOpacity) spillMat.uniforms.uOpacity.value = 0.08;

      // Gentle colour-matched bounce lights at lower (red) and upper (blue-violet) ends
      // so the wall halo never turns whitish.
      light.position.set(WALL_X - 0.65, spot.yMin + spanY * 0.18, 0);
      light.color.setRGB(0.98, 0.28, 0.14);
      light.intensity = 0.18;

      lightTop.position.set(WALL_X - 0.65, spot.yMax - spanY * 0.18, 0);
      lightTop.color.setRGB(0.32, 0.36, 0.98);
      lightTop.intensity = 0.18;
    } else if (spot.wall === 'single') {
      wavelengthToRgb(spot.dominantNm, tmpRgb);
      const size = 0.86;

      bandMesh.position.set(wallX, spot.centerY, 0);
      bandMesh.scale.set(size, size, 1);
      if (bandMat.uniforms.uMode) bandMat.uniforms.uMode.value = 2;
      if (bandMat.uniforms.uOpacity) bandMat.uniforms.uOpacity.value = 0.95;
      if (bandMat.uniforms.uAspect) bandMat.uniforms.uAspect.value = 1.0;
      setRgbUniform(bandMat, 'uSpotColor', tmpRgb[0], tmpRgb[1], tmpRgb[2]);

      setRgbUniform(spillMat, 'uColor', tmpRgb[0], tmpRgb[1], tmpRgb[2]);
      if (spillMat.uniforms.uOpacity) spillMat.uniforms.uOpacity.value = 0.09;

      tmpColor.setRGB(tmpRgb[0], tmpRgb[1], tmpRgb[2]);
      light.position.set(WALL_X - 0.75, spot.centerY, 0);
      light.color.copy(tmpColor);
      light.intensity = 0.45;
      lightTop.intensity = 0;
    } else {
      // Joined warm white spot behind the upside-down second prism: strictly brightest at centre.
      const size = 0.92;
      bandMesh.position.set(wallX, spot.centerY, 0);
      bandMesh.scale.set(size, size, 1);
      if (bandMat.uniforms.uMode) bandMat.uniforms.uMode.value = 3;
      if (bandMat.uniforms.uOpacity) bandMat.uniforms.uOpacity.value = 0.96;
      if (bandMat.uniforms.uAspect) bandMat.uniforms.uAspect.value = 1.0;
      setRgbUniform(bandMat, 'uSpotColor', WARM_SUN_RGB[0], WARM_SUN_RGB[1], WARM_SUN_RGB[2]);

      setRgbUniform(spillMat, 'uColor', WARM_SUN_RGB[0], WARM_SUN_RGB[1], WARM_SUN_RGB[2]);
      if (spillMat.uniforms.uOpacity) spillMat.uniforms.uOpacity.value = 0.12;

      light.position.set(WALL_X - 0.85, spot.centerY, 0);
      light.color.setRGB(WARM_SUN_RGB[0], WARM_SUN_RGB[1], WARM_SUN_RGB[2]);
      light.intensity = 0.72;
      lightTop.intensity = 0;
    }

    // Soft spill lies flat on the floor close to the right wall.
    spillMesh.position.set(WALL_X - 1.35, ROOM.yFloor + 0.012, 0);
    spillMesh.scale.set(2.5, 2.2, 1);
  });

  return (
    <group name="newton-wall-band">
      {/* Single-pass band / spot on the inner face of the right white wall (no competing halo ring) */}
      <mesh ref={bandRef} rotation={[0, -Math.PI * 0.5, 0]} renderOrder={6}>
        <planeGeometry args={[1, 1]} />
        <primitive object={res.bandMat} attach="material" />
      </mesh>

      {/* Gentle floor light spill near the wall */}
      <mesh ref={floorSpillRef} rotation={[-Math.PI * 0.5, 0, Math.PI]} renderOrder={3}>
        <planeGeometry args={[1, 1]} />
        <primitive object={res.spillMat} attach="material" />
      </mesh>

      {/* Subtle coloured bounce lights matching the adjacent ends of the band */}
      <pointLight ref={bounceLightRef} distance={3.4} decay={2} castShadow={false} intensity={0} />
      <pointLight ref={bounceTopRef} distance={3.4} decay={2} castShadow={false} intensity={0} />
    </group>
  );
}
