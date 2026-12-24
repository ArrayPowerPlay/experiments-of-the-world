/**
 * Marble painted in code: walls of cut blocks (each stone its own shade, with joints, stains and worn corners) and a
 * plain veined marble for columns and carved parts. Every texture tiles, comes as colour + relief, and is drawn once.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { PALETTE } from '../../../../scene/look';
import { createRandom } from '../../../../scene/random';
import { noise2 } from '../../../../scene/noise';

/** Cool grey marble that Pisan builders set between the white stones. */
export const GREY_MARBLE = '#8b8b88';
/** The clean white marble of columns and carving. */
export const WHITE_MARBLE = '#f3eee4';
const COOL_MARBLE = '#dcdad4';
const HONEY_MARBLE = '#e6dac2';
/** Fine lime joints between the blocks: marble is cut so well that they are thin and pale. */
const JOINT = '#a89c88';

/** A colour texture with its matching relief. */
export interface SurfaceTextures { readonly map: CanvasTexture; readonly bumpMap: CanvasTexture }

/** One cut stone in a wall, in pixels. */
export interface Block { x: number; y: number; width: number; height: number; course: number; tint: number }

/** Size and course pattern of a wall texture. */
interface WallOptions { width: number; height: number; courseHeight: number; seed: number; greyEvery: number }

/**
 * Lays out a wall of blocks that tiles in both directions: courses of uneven height, stones of uneven length,
 * and joints that do not line up with the course below.
 */
export function layBlocks({ width, height, courseHeight, seed }: Omit<WallOptions, 'greyEvery'>): Block[] {
  const random = createRandom(seed);
  const courses = Math.round(height / courseHeight);
  const weights = Array.from({ length: courses }, () => 0.78 + random() * 0.44);
  const total = weights.reduce((sum, w) => sum + w, 0);
  const blocks: Block[] = [];
  let y = 0;
  weights.forEach((weight, course) => {
    const rowHeight = (weight / total) * height;
    const count = Math.round(width / (courseHeight * 2.6));
    const lengths = Array.from({ length: count }, () => 0.55 + random() * 0.9);
    const sum = lengths.reduce((a, b) => a + b, 0);
    let x = random() * width;
    for (const length of lengths) {
      const blockWidth = (length / sum) * width;
      blocks.push({ x: x % width, y, width: blockWidth, height: rowHeight, course, tint: random() });
      x += blockWidth;
    }
    y += rowHeight;
  });
  return blocks;
}

/** Creates a canvas and its 2D pen. */
function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('2D canvas is not available');
  return [canvas, pen];
}

/** Wraps a canvas as a repeating texture; `isColor` marks it as sRGB colour rather than data. */
function toTexture(canvas: HTMLCanvasElement, isColor: boolean): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  if (isColor) texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Draws near-white marble: soft clouds, thin wandering veins and fine grain. Tiles. */
function paintVeins(size: number): HTMLCanvasElement {
  const [canvas, pen] = createCanvas(size, size);
  const image = pen.createImageData(size, size);
  const random = createRandom(71);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * 8;
      const v = (y / size) * 8;
      const cloud = noise2(u, v, 8) * 0.6 + noise2(u * 3, v * 3, 24) * 0.4;
      const wander = noise2(u + 40, v * 2 + 7, 8) + 0.35 * noise2(u * 4, v * 4 + 3, 32);
      const vein = Math.max(0, 1 - Math.abs(wander - 0.68) * 6) ** 2 * noise2(u * 2, v * 2 + 11, 16);
      const light = 0.92 + 0.1 * cloud - 0.055 * vein - 0.035 * random();
      const i = (y * size + x) * 4;
      image.data[i] = 255 * light;
      image.data[i + 1] = 255 * (light - 0.006 * (1 - cloud));
      image.data[i + 2] = 255 * (light - 0.022 * (1 - cloud));
      image.data[i + 3] = 255;
    }
  }
  pen.putImageData(image, 0, 0);
  return canvas;
}

/** Picks the colour of a stone: mostly warm white, now and then cool, honey-coloured or darker. */
function stoneColor(tint: number): string {
  if (tint < 0.42) return WHITE_MARBLE;
  if (tint < 0.66) return PALETTE.stoneLight;
  if (tint < 0.86) return COOL_MARBLE;
  if (tint < 0.94) return HONEY_MARBLE;
  return PALETTE.stone;
}

/** Runs a drawing for a block and again one tile to the left when the block crosses the right edge. */
function wrapped(block: Block, width: number, draw: (x: number) => void): void {
  draw(block.x);
  if (block.x + block.width > width) draw(block.x - width);
}

/** Paints the colour of a block wall. */
function paintWall(options: WallOptions, blocks: readonly Block[], veins: HTMLCanvasElement): HTMLCanvasElement {
  const { width, height, greyEvery, seed } = options;
  const [canvas, pen] = createCanvas(width, height);
  const random = createRandom(seed + 1);
  pen.fillStyle = JOINT;
  pen.fillRect(0, 0, width, height);
  for (const block of blocks) {
    const grey = greyEvery > 0 && block.course % greyEvery === 1;
    const joint = 0.8 + random() * 0.9;
    const lightness = random() - 0.5;
    wrapped(block, width, (x) => {
      const box = [x + joint / 2, block.y + joint / 2, block.width - joint, block.height - joint] as const;
      pen.globalAlpha = 0.95;
      pen.fillStyle = grey ? GREY_MARBLE : stoneColor(block.tint);
      pen.beginPath();
      pen.roundRect(...box, 3);
      pen.fill();
      pen.globalAlpha = Math.abs(lightness) * 0.17;
      pen.fillStyle = lightness > 0 ? '#ffffff' : PALETTE.mortar;
      pen.fill();
      // Worn lower edge.
      const wear = pen.createLinearGradient(0, block.y + block.height * 0.6, 0, block.y + block.height);
      wear.addColorStop(0, 'rgba(120,98,70,0)');
      wear.addColorStop(1, 'rgba(120,104,82,0.11)');
      pen.globalAlpha = 1;
      pen.fillStyle = wear;
      pen.fill();
    });
  }
  // Rain stains: long, soft, vertical.
  for (let i = 0; i < 70; i++) {
    const x = random() * width;
    const y = random() * height;
    const w = 6 + random() * 40;
    const h = height * (0.08 + random() * 0.2);
    for (const dx of [0, -width]) for (const dy of [0, -height]) {
      const stain = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
      stain.addColorStop(0, `rgba(112,92,66,${(0.05 + random() * 0.09).toFixed(3)})`);
      stain.addColorStop(1, 'rgba(112,92,66,0)');
      pen.save();
      pen.translate(x + dx + w, y + dy + h);
      pen.scale(w, h);
      pen.fillStyle = stain;
      pen.fillRect(-1, -1, 2, 2);
      pen.restore();
    }
  }
  pen.globalCompositeOperation = 'multiply';
  pen.fillStyle = pen.createPattern(veins, 'repeat')!;
  pen.fillRect(0, 0, width, height);
  return canvas;
}

/** Paints the relief of the same wall: sunken joints, softened stone edges, stones set slightly uneven. */
function paintWallRelief(options: WallOptions, blocks: readonly Block[], veins: HTMLCanvasElement): HTMLCanvasElement {
  const { width, height } = options;
  const [canvas, pen] = createCanvas(width / 2, height / 2);
  pen.scale(0.5, 0.5);
  pen.fillStyle = '#6a6a6a';
  pen.fillRect(0, 0, width, height);
  for (const block of blocks) {
    const level = 175 + Math.round(((block.tint * 7.3) % 1) * 45);
    wrapped(block, width, (x) => {
      for (const [inset, share] of [[1, 0.72], [2.5, 0.92], [4.5, 1]] as const) {
        const grey = Math.round(level * share);
        pen.fillStyle = `rgb(${grey},${grey},${grey})`;
        pen.beginPath();
        pen.roundRect(x + inset, block.y + inset, block.width - 2 * inset, block.height - 2 * inset, 4);
        pen.fill();
      }
    });
  }
  pen.globalCompositeOperation = 'multiply';
  pen.fillStyle = pen.createPattern(veins, 'repeat')!;
  pen.fillRect(0, 0, width, height);
  return canvas;
}

/** All surfaces of the tower. */
export interface TowerTextures { readonly wall: SurfaceTextures; readonly striped: SurfaceTextures; readonly plain: SurfaceTextures }

/** Paints every texture of the tower. Call `disposeTowerTextures` when done. */
export function createTowerTextures(): TowerTextures {
  const veins = paintVeins(512);
  const wall: WallOptions = { width: 2048, height: 2048, courseHeight: 40, seed: 11, greyEvery: 0 };
  const striped: WallOptions = { width: 2048, height: 1024, courseHeight: 54, seed: 23, greyEvery: 3 };
  const surface = (options: WallOptions): SurfaceTextures => {
    const blocks = layBlocks(options);
    return {
      map: toTexture(paintWall(options, blocks, veins), true),
      bumpMap: toTexture(paintWallRelief(options, blocks, veins), false),
    };
  };
  return {
    wall: surface(wall), striped: surface(striped),
    plain: { map: toTexture(veins, true), bumpMap: toTexture(veins, false) },
  };
}

/** Frees the graphics memory of the textures. */
export function disposeTowerTextures(textures: TowerTextures): void {
  for (const { map, bumpMap } of Object.values(textures) as SurfaceTextures[]) {
    map.dispose();
    bumpMap.dispose();
  }
}
