/**
 * Hammer: a small Apollo 15 geologist's rock hammer with a brushed aluminium handle (lightly knurled grip),
 * a forged steel head (square striking face on one side, tapered wedge pick on the other) and a steel neck collar.
 * Built with the same procedural noise and `wrappedGrid` helpers as the other objects.
 */
import { MeshStandardMaterial, Vector3, type BufferGeometry, type DataTexture } from 'three';
import { MATERIALS } from '../../../../scene/look';
import type { ObjectParts } from './materials';
import { clamp01, fbm, noise, smooth } from './noise';
import { fitHeight, wrappedGrid } from './shapes';
import type { Steps } from './steps';
import { byteTexture, rgb } from './surface';

const ALUM = rgb('#b9bec6');
const ALUM_BRIGHT = rgb('#d6dae0');
const ALUM_DARK = rgb('#7f858f');
const GRIP_DARK = rgb('#5d626b');
const STEEL = rgb('#6c6e73');
const STEEL_SHINY = rgb('#adb0b5');
const STEEL_DARK = rgb('#3f4146');

/** Paints a seamless brushed-aluminium colour and roughness texture for the Apollo 15 hammer handle. */
function paintAluminiumTextures(): { map: DataTexture; roughnessMap: DataTexture } {
  const width = 128;
  const height = 256;
  const color = new Uint8Array(width * height * 4);
  const rough = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const v = y / (height - 1);
    const gripBand = smooth(0.46, 0.34, v) * smooth(0.02, 0.08, v);
    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const brush = fbm(u * 36, v * 4, 2.3, 3);
      const streak = noise(u * 80, v * 8, 5.1);
      // Subtle diamond knurling on the lower grip section.
      const knurl =
        gripBand * (Math.abs(Math.sin((u * 28 + v * 52) * Math.PI)) * 0.5 + Math.abs(Math.sin((u * 28 - v * 52) * Math.PI)) * 0.5);
      const sheen = 0.72 + 0.24 * brush + 0.1 * streak;
      const i = (y * width + x) * 4;
      for (let k = 0; k < 3; k += 1) {
        const shaft = ALUM[k]! * sheen + ALUM_BRIGHT[k]! * (0.14 * brush) - ALUM_DARK[k]! * (0.1 * (1 - streak));
        const mixed = shaft * (1 - gripBand * 0.45) + (GRIP_DARK[k]! + (ALUM[k]! - GRIP_DARK[k]!) * knurl * 0.65) * (gripBand * 0.45);
        color[i + k] = Math.round(clamp01(mixed) * 255);
      }
      color[i + 3] = 255;
      const r = Math.round(clamp01(0.32 + 0.12 * (1 - brush) + 0.28 * gripBand * (1 - 0.35 * knurl)) * 255);
      rough[i] = r;
      rough[i + 1] = r;
      rough[i + 2] = r;
      rough[i + 3] = 255;
    }
  }
  return {
    map: byteTexture(color, width, height, true),
    roughnessMap: byteTexture(rough, width, height, false),
  };
}

/** Paints a forged-steel colour and roughness texture with faint hammer marks and worn bright edges. */
function paintSteelTextures(): { map: DataTexture; roughnessMap: DataTexture } {
  const size = 128;
  const color = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    const v = y / (size - 1);
    for (let x = 0; x < size; x += 1) {
      const u = x / (size - 1);
      const grain = fbm(u * 10 + 4, v * 6 + 2, 1.3, 4);
      const pit = smooth(0.62, 0.78, noise(u * 26, v * 26, 3.1));
      const edgeWear = Math.max(smooth(0.14, 0.02, v), smooth(0.86, 0.98, v));
      const i = (y * size + x) * 4;
      for (let k = 0; k < 3; k += 1) {
        const base = STEEL[k]! * (0.78 + 0.34 * grain) + STEEL_DARK[k]! * (0.28 * pit);
        const mixed = base * (1 - edgeWear * 0.55) + STEEL_SHINY[k]! * (edgeWear * 0.55);
        color[i + k] = Math.round(clamp01(mixed) * 255);
      }
      color[i + 3] = 255;
      const r = Math.round(clamp01(0.46 + 0.24 * pit - 0.2 * edgeWear + 0.1 * (grain - 0.5)) * 255);
      rough[i] = r;
      rough[i + 1] = r;
      rough[i + 2] = r;
      rough[i + 3] = 255;
    }
  }
  return {
    map: byteTexture(color, size, size, true),
    roughnessMap: byteTexture(rough, size, size, false),
  };
}

/** Smoothly rounded box cross-section helper for the handle and head. */
function squircle(angle: number, rx: number, rz: number, power: number): [number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [Math.sign(c) * Math.abs(c) ** power * rx, Math.sign(s) * Math.abs(s) ** power * rz];
}

/** Oval aluminium handle running from y = -1.0 (bottom of grip) to y = 0.86 (into the head). */
function buildHandle(columns: number, rows: number): BufferGeometry {
  return wrappedGrid(columns, rows, (u, v, out: Vector3) => {
    const cap = v < 0.04 ? Math.sqrt(clamp01(v / 0.04)) : v > 0.96 ? Math.sqrt(clamp01((1 - v) / 0.04)) : 1;
    const swell = 1 + 0.2 * Math.exp(-(((v - 0.14) / 0.16) ** 2)) - 0.14 * smooth(0.45, 0.82, v);
    const angle = -u * Math.PI * 2;
    const [x, z] = squircle(angle, 0.125 * swell * cap, 0.088 * swell * cap, 0.85);
    out.set(x, -1 + v * 1.86, z);
  });
}

/** Steel head running sideways from x = -0.58 (flat striking face) to x = 0.72 (tapered rock pick). */
function buildHead(columns: number, rows: number): BufferGeometry {
  return wrappedGrid(columns, rows, (u, v, out: Vector3) => {
    // v = 0 is the striking face (-x), v = 1 is the pick tip (+x).
    const cap = v < 0.05 ? Math.sqrt(clamp01(v / 0.05)) : v > 0.95 ? Math.sqrt(clamp01((1 - v) / 0.05)) : 1;
    const x = -0.58 + v * 1.3;
    // Slight waist near the striking neck, fuller at the eye, tapering into a chisel-like pick.
    const eye = smooth(0.28, 0.45, v) * (1 - smooth(0.55, 0.72, v));
    const pick = smooth(0.56, 1, v);
    const ry = cap * (0.145 + 0.03 * eye - 0.105 * pick);
    const rz = cap * (0.135 + 0.025 * eye - 0.05 * pick);
    const angle = u * Math.PI * 2;
    const [dy, dz] = squircle(angle, ry, rz, 0.52);
    // Slight downward curve along the pick end, typical of a geologist's hammer.
    const arch = 0.76 - 0.085 * pick * pick + 0.02 * eye;
    out.set(x, arch + dy, dz);
  });
}

/** Small steel collar reinforcing the neck where the handle enters the head. */
function buildCollar(columns: number, rows: number): BufferGeometry {
  return wrappedGrid(columns, rows, (u, v, out: Vector3) => {
    const cap = v < 0.08 ? Math.sqrt(clamp01(v / 0.08)) : v > 0.92 ? Math.sqrt(clamp01((1 - v) / 0.08)) : 1;
    const angle = -u * Math.PI * 2;
    const [x, z] = squircle(angle, 0.135 * cap, 0.102 * cap, 0.8);
    out.set(x, 0.54 + v * 0.14, z);
  });
}

/** Builds the Apollo 15 geologist's hammer; its height from bottom of handle to top of head is twice `radius`. */
export function* buildHammer(radius: number): Steps<ObjectParts> {
  const alumMaps = paintAluminiumTextures();
  yield;
  const steelMaps = paintSteelTextures();
  yield;

  const handle = buildHandle(28, 28);
  const head = buildHead(28, 28);
  const collar = buildCollar(20, 8);
  const ghostHandle = buildHandle(12, 10);
  const ghostHead = buildHead(12, 10);
  yield;

  fitHeight([handle, head, collar], radius);
  fitHeight([ghostHandle, ghostHead], radius);

  const aluminiumMaterial = new MeshStandardMaterial({ ...MATERIALS.lead, ...alumMaps, color: '#ffffff', roughness: 1, metalness: 0.88 });
  const steelMaterial = new MeshStandardMaterial({ ...MATERIALS.iron, ...steelMaps, color: '#ffffff', roughness: 1, metalness: 0.82 });

  return {
    solid: [
      { geometry: handle, material: aluminiumMaterial },
      { geometry: head, material: steelMaterial },
      { geometry: collar, material: steelMaterial },
    ],
    ghost: [
      { geometry: ghostHandle, look: { map: alumMaps.map, tone: '#9ca2ac' } },
      { geometry: ghostHead, look: { map: steelMaps.map, tone: '#686a6f' } },
    ],
  };
}
