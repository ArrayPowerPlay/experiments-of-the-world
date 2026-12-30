/**
 * Lightweight procedural canvas textures (<= 256 px) for the oiled walnut carriages,
 * brushed brass lantern and micrometer fittings, and blackened-brass optical baffle leaves.
 * Every texture is owned by the returned bundle and disposed together on unmount.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { PALETTE } from '../../../../scene/look';

/** Deterministic pseudo-random helper in [0, 1) so surface grain is stable across reloads. */
function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** Collection of procedural textures shared by the lantern and slit-plate hardware. */
export interface SlitTextures {
  walnutMap: CanvasTexture;
  walnutBump: CanvasTexture;
  brassBump: CanvasTexture;
  baffleBump: CanvasTexture;
  dispose: () => void;
}

/** Paints oiled walnut grain and a matching subtle bump map for the rail saddles. */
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

  for (let i = 0; i < 360; i++) {
    const x = hash(i * 1.9) * size;
    const w = 1 + hash(i * 3.7) * 3.2;
    const dark = hash(i * 5.1) > 0.45;
    const alpha = 0.08 + hash(i * 7.3) * 0.14;
    ctx.fillStyle = dark ? `rgba(45, 29, 19, ${alpha})` : `rgba(148, 108, 70, ${alpha})`;
    ctx.fillRect(x, 0, w, size);

    const tone = dark ? 112 : 146;
    bCtx.fillStyle = `rgba(${tone}, ${tone}, ${tone}, 0.25)`;
    bCtx.fillRect(x, 0, w, size);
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

/** Paints fine horizontal lathe-turning lines for brushed brass barrels, collars, and knobs. */
function createBrassBumpTexture(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const shade = 110 + Math.floor(hash(y * 2.3) * 36);
    ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Paints fine matte bead-blasted bump texture for the blackened-brass optical baffle plates. */
function createBaffleBumpTexture(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1800; i++) {
    const x = hash(i * 4.1) * size;
    const y = hash(i * 6.7) * size;
    const shade = 112 + Math.floor(hash(i * 9.3) * 32);
    ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Builds and returns all procedural textures used by `LightSource` and `SlitPlate`. */
export function createSlitTextures(): SlitTextures {
  const walnut = createWalnutTextures();
  const brassBump = createBrassBumpTexture();
  const baffleBump = createBaffleBumpTexture();

  return {
    walnutMap: walnut.map,
    walnutBump: walnut.bump,
    brassBump,
    baffleBump,
    dispose: () => {
      walnut.map.dispose();
      walnut.bump.dispose();
      brassBump.dispose();
      baffleBump.dispose();
    },
  };
}
