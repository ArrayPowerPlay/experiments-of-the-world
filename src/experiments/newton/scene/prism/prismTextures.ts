/**
 * Procedural canvas textures (<= 512 px) for the hand-turned walnut stands,
 * brushed brass fittings, matte aperture board, and soft floor contact shadows.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { PALETTE } from '../../../../scene/look';

/** Simple deterministic hash in 0..1 so procedural grain looks the same every load. */
function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** Collection of textures owned by the prism stands and board, disposed together. */
export interface PrismTextures {
  walnutMap: CanvasTexture;
  walnutBump: CanvasTexture;
  brassBump: CanvasTexture;
  boardMap: CanvasTexture;
  shadowMap: CanvasTexture;
  dispose: () => void;
}

/** Paints warm turned-walnut grain with subtle horizontal lathe-turning rings. */
function createWalnutTextures(): { map: CanvasTexture; bump: CanvasTexture } {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = PALETTE.walnut;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Fine vertical timber grain
  for (let i = 0; i < 420; i++) {
    const x = hash(i * 1.7) * size;
    const w = 1 + hash(i * 3.1) * 3.5;
    const dark = hash(i * 5.3) > 0.42;
    const alpha = 0.08 + hash(i * 7.9) * 0.14;
    ctx.fillStyle = dark ? `rgba(45, 29, 19, ${alpha})` : `rgba(148, 108, 70, ${alpha})`;
    ctx.fillRect(x, 0, w, size);

    const tone = dark ? 110 : 148;
    bCtx.fillStyle = `rgba(${tone}, ${tone}, ${tone}, 0.28)`;
    bCtx.fillRect(x, 0, w, size);
  }

  // Subtle horizontal lathe rings from hand turning
  for (let y = 0; y < size; y += 2) {
    const v = hash(y * 0.73);
    if (v > 0.65) {
      ctx.fillStyle = `rgba(38, 22, 12, ${(v - 0.65) * 0.18})`;
      ctx.fillRect(0, y, size, 1);
      bCtx.fillStyle = 'rgba(96, 96, 96, 0.22)';
      bCtx.fillRect(0, y, size, 1);
    }
  }

  const map = new CanvasTexture(colorCanvas);
  map.wrapS = RepeatWrapping;
  map.wrapT = RepeatWrapping;
  map.colorSpace = SRGBColorSpace;
  map.needsUpdate = true;

  const bump = new CanvasTexture(bumpCanvas);
  bump.wrapS = RepeatWrapping;
  bump.wrapT = RepeatWrapping;
  bump.needsUpdate = true;

  return { map, bump };
}

/** Paints delicate horizontal brushed lines for turned brass collars, rods, and joints. */
function createBrassBumpTexture(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const shade = 112 + Math.floor(hash(y * 2.1) * 32);
    ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Paints rich medium-dark oiled oak for the aperture board so both the wood grain/hole and spectrum pop. */
function createBoardTexture(): CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5a4332';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 360; i++) {
    const x = hash(i * 4.3) * size;
    const w = 1 + hash(i * 2.9) * 3.5;
    const lighter = hash(i * 6.1) > 0.48;
    ctx.fillStyle = lighter ? 'rgba(132, 98, 70, 0.16)' : 'rgba(38, 25, 16, 0.2)';
    ctx.fillRect(x, 0, w, size);
  }

  // Subtle horizontal saw/plane marks for a hand-made wooden feel
  for (let y = 0; y < size; y += 3) {
    const v = hash(y * 0.91);
    if (v > 0.7) {
      ctx.fillStyle = `rgba(34, 22, 14, ${(v - 0.7) * 0.16})`;
      ctx.fillRect(0, y, size, 1);
    }
  }

  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft radial shadow sprite painted beneath turned bases so they feel firmly seated on the floor. */
function createShadowTexture(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.49);
  grad.addColorStop(0.0, 'rgba(18, 12, 8, 0.62)');
  grad.addColorStop(0.55, 'rgba(18, 12, 8, 0.28)');
  grad.addColorStop(0.85, 'rgba(18, 12, 8, 0.06)');
  grad.addColorStop(1.0, 'rgba(18, 12, 8, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Creates and returns all shared procedural textures for the prism assembly. */
export function createPrismTextures(): PrismTextures {
  const walnut = createWalnutTextures();
  const brassBump = createBrassBumpTexture();
  const boardMap = createBoardTexture();
  const shadowMap = createShadowTexture();

  return {
    walnutMap: walnut.map,
    walnutBump: walnut.bump,
    brassBump,
    boardMap,
    shadowMap,
    dispose: () => {
      walnut.map.dispose();
      walnut.bump.dispose();
      brassBump.dispose();
      boardMap.dispose();
      shadowMap.dispose();
    },
  };
}
