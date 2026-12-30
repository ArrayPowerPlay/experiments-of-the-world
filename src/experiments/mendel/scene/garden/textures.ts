/**
 * Procedural CanvasTexture factories for the Mendel monastery garden diorama:
 * sawn oak/walnut planks, rich dark garden soil (colour + bump), cream limestone wall,
 * terracotta clay, wooden stake markers (`P`, `F1`, `F2`), parent genotype badges,
 * cream linen tray liner, and the live front tally plaque on the sorting tray.
 *
 * Every factory returns a fresh texture; callers own disposal inside `useEffect`.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { createRandom } from '../../../../scene/random';
import type { Genotype } from '../../types';

/** Creates a 2D canvas and returns it alongside its context. */
function makeCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create 2D context for garden texture');
  return { canvas, ctx };
}

/** Wraps a canvas into a repeating sRGB texture. */
function finishColorTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): CanvasTexture {
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Generates warm sawn-oak or dark-walnut wood plank grain texture. */
export function createWoodTexture(
  baseHex: string,
  grainHex: string,
  highlightHex: string,
  seed = 101,
  repeatX = 1,
  repeatY = 1,
): CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 256);
  const rng = createRandom(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 256);

  // Broad warm plank banding.
  for (let i = 0; i < 6; i += 1) {
    const y = (i / 6) * 256;
    const h = 256 / 6;
    ctx.fillStyle = i % 2 === 0 ? highlightHex : grainHex;
    ctx.globalAlpha = 0.08 + rng() * 0.08;
    ctx.fillRect(0, y, 512, h);
  }

  // Fine longitudinal grain streaks.
  for (let i = 0; i < 180; i += 1) {
    const y = rng() * 256;
    const wave = (rng() - 0.5) * 8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + wave, 340, y - wave, 512, y);
    ctx.strokeStyle = rng() > 0.35 ? grainHex : highlightHex;
    ctx.lineWidth = 0.8 + rng() * 2.2;
    ctx.globalAlpha = 0.09 + rng() * 0.14;
    ctx.stroke();
  }

  // Subtle plank seam line.
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#2d1d13';
  ctx.fillRect(0, 127, 512, 2);
  ctx.globalAlpha = 1;

  return finishColorTexture(canvas, repeatX, repeatY);
}

/** Generates rich dark monastery garden soil colour and paired grayscale bump texture. */
export function createSoilTextures(seed = 202): { map: CanvasTexture; bumpMap: CanvasTexture } {
  const size = 512;
  const col = makeCanvas(size, size);
  const bmp = makeCanvas(size, size);
  const rng = createRandom(seed);

  col.ctx.fillStyle = '#563f31';
  col.ctx.fillRect(0, 0, size, size);
  bmp.ctx.fillStyle = '#707070';
  bmp.ctx.fillRect(0, 0, size, size);

  // Soft tonal loam patches.
  for (let i = 0; i < 140; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 10 + rng() * 38;
    const dark = rng() > 0.45;
    col.ctx.fillStyle = dark ? '#3f2b20' : '#715642';
    col.ctx.globalAlpha = 0.14 + rng() * 0.16;
    col.ctx.beginPath();
    col.ctx.arc(x, y, r, 0, Math.PI * 2);
    col.ctx.fill();

    bmp.ctx.fillStyle = dark ? '#454545' : '#9c9c9c';
    bmp.ctx.globalAlpha = 0.18 + rng() * 0.18;
    bmp.ctx.beginPath();
    bmp.ctx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    bmp.ctx.fill();
  }

  // Fine soil crumbs & tiny pebbles.
  for (let i = 0; i < 950; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 1 + rng() * 3.6;
    const pick = rng();
    col.ctx.fillStyle = pick > 0.88 ? '#9c856b' : pick > 0.45 ? '#352218' : '#7a5c46';
    col.ctx.globalAlpha = 0.45 + rng() * 0.35;
    col.ctx.beginPath();
    col.ctx.arc(x, y, r, 0, Math.PI * 2);
    col.ctx.fill();

    bmp.ctx.fillStyle = pick > 0.7 ? '#d0d0d0' : '#2e2e2e';
    bmp.ctx.globalAlpha = 0.5 + rng() * 0.35;
    bmp.ctx.beginPath();
    bmp.ctx.arc(x, y, r, 0, Math.PI * 2);
    bmp.ctx.fill();
  }

  col.ctx.globalAlpha = 1;
  bmp.ctx.globalAlpha = 1;

  const map = finishColorTexture(col.canvas, 3, 2);
  const bumpMap = new CanvasTexture(bmp.canvas);
  bumpMap.wrapS = RepeatWrapping;
  bumpMap.wrapT = RepeatWrapping;
  bumpMap.repeat.set(3, 2);
  bumpMap.needsUpdate = true;
  return { map, bumpMap };
}

/** Generates warm cream limestone ashlar wall texture with soft mortar lines. */
export function createLimestoneTexture(seed = 303): CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 256);
  const rng = createRandom(seed);

  ctx.fillStyle = '#ddd0b7';
  ctx.fillRect(0, 0, 512, 256);

  const rows = 4;
  const cols = 4;
  const rh = 256 / rows;
  const cw = 512 / cols;

  for (let r = 0; r < rows; r += 1) {
    const offset = r % 2 === 0 ? 0 : cw * 0.5;
    for (let c = -1; c <= cols; c += 1) {
      const x = c * cw + offset;
      const y = r * rh;
      const shade = rng();
      ctx.fillStyle = shade > 0.65 ? '#e6dbc4' : shade > 0.3 ? '#d8c9ae' : '#c8b698';
      ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      // Mortar edge
      ctx.strokeStyle = '#9a8a71';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
    }
  }

  // Soft weathered speckles.
  for (let i = 0; i < 420; i += 1) {
    ctx.fillStyle = rng() > 0.5 ? '#b3a186' : '#f0e6d2';
    ctx.globalAlpha = 0.22;
    ctx.fillRect(rng() * 512, rng() * 256, 2 + rng() * 4, 2 + rng() * 3);
  }
  ctx.globalAlpha = 1;

  return finishColorTexture(canvas, 2, 1);
}

/** Generates a soft cream felt/linen texture for lining the wooden seed-sorting tray. */
export function createLinenTexture(seed = 404): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  const rng = createRandom(seed);

  ctx.fillStyle = '#ece2c9';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle woven crosshatch.
  ctx.strokeStyle = '#d3c5a6';
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.32;
  for (let i = 0; i < 256; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  // Tiny organic flecks.
  for (let i = 0; i < 160; i += 1) {
    ctx.fillStyle = rng() > 0.5 ? '#c7b898' : '#f8f2e4';
    ctx.globalAlpha = 0.28;
    ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
  }
  ctx.globalAlpha = 1;
  return finishColorTexture(canvas, 2, 1);
}

/** Creates a crisp wooden stake label texture (e.g. `P`, `F1`, `F2`). */
export function createStakeLabelTexture(label: string): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 128);
  ctx.fillStyle = '#dfd0b3';
  ctx.fillRect(0, 0, 256, 128);

  // Thin hand-inked border.
  ctx.strokeStyle = '#6f5134';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 108);

  ctx.fillStyle = '#3b2818';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 67);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Creates a clear wooden-and-brass badge texture showing a parent plant's genotype (`YY`, `Yy`, `yy`). */
export function createParentBadgeTexture(genotype: Genotype): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 128);
  ctx.fillStyle = '#f2e8d0';
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = '#7d5c25';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 112);

  // Coloured indicator dot beside the genotype letters.
  ctx.fillStyle = genotype === 'yy' ? '#5d8f44' : '#e8c448';
  ctx.beginPath();
  ctx.arc(54, 64, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a3520';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#2d1d13';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(genotype, 160, 66);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Draws live sorting-tray tally text onto an existing 512x96 canvas and flags its texture updated. */
export function drawTallyPlaque(
  canvas: HTMLCanvasElement,
  yellow: number,
  green: number,
  blended: number,
  texture?: CanvasTexture,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#2d1d13';
  ctx.fillRect(0, 0, w, h);

  // Brass inner frame.
  ctx.strokeStyle = '#d9b56c';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px Georgia, serif';

  if (blended > 0) {
    ctx.fillStyle = '#e8c448';
    ctx.textAlign = 'left';
    ctx.fillText(`Y: ${yellow}`, 26, h * 0.5 + 2);

    ctx.fillStyle = '#b4c556';
    ctx.textAlign = 'center';
    ctx.fillText(`Mix: ${blended}`, w * 0.5, h * 0.5 + 2);

    ctx.fillStyle = '#7bb05f';
    ctx.textAlign = 'right';
    ctx.fillText(`G: ${green}`, w - 26, h * 0.5 + 2);
  } else {
    ctx.fillStyle = '#e8c448';
    ctx.textAlign = 'left';
    ctx.fillText(`Yellow: ${yellow}`, 34, h * 0.5 + 2);

    ctx.fillStyle = '#d9b56c';
    ctx.textAlign = 'center';
    ctx.fillText('|', w * 0.5, h * 0.5);

    ctx.fillStyle = '#7bb05f';
    ctx.textAlign = 'right';
    ctx.fillText(`Green: ${green}`, w - 34, h * 0.5 + 2);
  }
  if (texture) texture.needsUpdate = true;
}
