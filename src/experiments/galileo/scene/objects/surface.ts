/**
 * Paints textures that wrap round a ball without a visible join or squeezed poles.
 * A painter function is asked for the colour, roughness and height at a DIRECTION from the centre, not at a flat pixel.
 */
import { Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, RGBAFormat, SRGBColorSpace } from 'three';

import type { Steps } from './steps';

/** Red, green, blue as screen (sRGB) values 0..1. */
export type Rgb = readonly [number, number, number];

/** What a painter fills in for one direction. */
export interface Paint {
  r: number; g: number; b: number;
  /** 0 = mirror, 1 = chalk. */
  roughness: number;
  /** Height above the smooth ball, as a fraction of its radius. */
  height: number;
}

/** Fills `out` for the unit direction (x, y, z). */
export type Painter = (x: number, y: number, z: number, out: Paint) => void;

/** The three textures of one surface. */
export interface SurfaceMaps { map: DataTexture; normalMap: DataTexture; roughnessMap: DataTexture }

/** Turns '#rrggbb' into screen values 0..1. */
export function rgb(hex: string): Rgb {
  const c = new Color(hex).getRGB({ r: 0, g: 0, b: 0 }, SRGBColorSpace);
  return [c.r, c.g, c.b];
}

/** Sets the colour of `out`. */
export function setColour(out: Paint, c: Rgb): void {
  out.r = c[0]; out.g = c[1]; out.b = c[2];
}

/** Blends the colour of `out` towards `c` by `amount` 0..1. */
export function tint(out: Paint, c: Rgb, amount: number): void {
  out.r += (c[0] - out.r) * amount;
  out.g += (c[1] - out.g) * amount;
  out.b += (c[2] - out.b) * amount;
}

/** Multiplies the colour of `out` by `factor` (below 1 = darker). */
export function shade(out: Paint, factor: number): void {
  out.r *= factor; out.g *= factor; out.b *= factor;
}

/** Wraps raw bytes in a repeating, mip-mapped texture. */
export function byteTexture(data: Uint8Array, width: number, height: number, isColour: boolean): DataTexture {
  const texture = new DataTexture(data, width, height, RGBAFormat);
  texture.colorSpace = isColour ? SRGBColorSpace : NoColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/** Pixels painted between two pauses: well under a millisecond of work. */
const PIXELS_PER_STEP = 128;

/** Converts 0..1 to a byte, clamped. */
function toByte(x: number): number {
  return Math.max(0, Math.min(255, Math.round(x * 255)));
}

/**
 * Paints a `width` x `width / 2` picture that fits the uv layout of three.js SphereGeometry (and of `wrappedGrid`).
 * Bumps become a normal map with physically correct slopes, so `height` really is a fraction of the radius.
 * Pauses many times in every row.
 */
export function* paintBall(width: number, painter: Painter): Steps<SurfaceMaps> {
  const height = width / 2;
  const colour = new Uint8Array(width * height * 4);
  const rough = new Uint8Array(width * height * 4);
  const normal = new Uint8Array(width * height * 4);
  const bumps = new Float32Array(width * height);
  const paint: Paint = { r: 0, g: 0, b: 0, roughness: 1, height: 0 };
  for (let row = 0; row < height; row += 1) {
    const theta = Math.PI * (1 - (row + 0.5) / height);
    const ring = Math.sin(theta), y = Math.cos(theta);
    for (let col = 0; col < width; col += 1) {
      const phi = (2 * Math.PI * (col + 0.5)) / width;
      painter(-Math.cos(phi) * ring, y, Math.sin(phi) * ring, paint);
      const i = row * width + col;
      bumps[i] = paint.height;
      colour.set([toByte(paint.r), toByte(paint.g), toByte(paint.b), 255], i * 4);
      // three.js reads roughness from green and metalness from blue.
      rough.set([255, toByte(paint.roughness), 255, 255], i * 4);
      if (col % PIXELS_PER_STEP === PIXELS_PER_STEP - 1) yield;
    }
  }
  const step = (2 * Math.PI) / width; // radians per pixel, equal in both directions
  const at = (row: number, col: number): number => bumps[row * width + ((col + width) % width)] ?? 0;
  for (let row = 0; row < height; row += 1) {
    const ring = Math.max(0.02, Math.sin(Math.PI * ((row + 0.5) / height)));
    const below = Math.max(0, row - 1), above = Math.min(height - 1, row + 1);
    for (let col = 0; col < width; col += 1) {
      const nx = -(at(row, col + 1) - at(row, col - 1)) / (2 * step * ring);
      const ny = -(at(above, col) - at(below, col)) / ((above - below) * step);
      const length = Math.hypot(nx, ny, 1);
      normal.set([toByte(nx / length / 2 + 0.5), toByte(ny / length / 2 + 0.5), toByte(1 / length / 2 + 0.5), 255], (row * width + col) * 4);
    }
    yield;
  }
  return {
    map: byteTexture(colour, width, height, true),
    normalMap: byteTexture(normal, width, height, false),
    roughnessMap: byteTexture(rough, width, height, false),
  };
}
