/**
 * Draws the engraved brass year plate texture for a stop in either English or Vietnamese.
 * Uses the site's engraved font ("Alegreya Sans") following `src/experiments/eratosthenes/scene/land/lettering.ts`:
 * loads the font subset before drawing and repaints the textures once it arrives.
 */
import { CanvasTexture, SRGBColorSpace } from 'three';
import { PALETTE } from '../../../scene/look';

/** The font of all engraved signs in the scene. */
const FONT = '"Alegreya Sans"';
const WIDTH = 512;
const HEIGHT = 128;

export interface YearPlateTextures {
  readonly map: CanvasTexture;
  readonly bumpMap: CanvasTexture;
  /** Loads the required font glyphs (including Vietnamese), then repaints the plate. The last call wins. */
  write: (label: string) => Promise<void>;
  /** Frees the graphics memory and drops a text that still waits for its font. Writing again afterwards works. */
  dispose: () => void;
}

/** Draws a rounded rectangle path onto a 2D canvas context. */
function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Paints both the colour and bump canvases with brushed brass grain, double border and engraved lettering. */
function paintYearPlate(colorCanvas: HTMLCanvasElement, bumpCanvas: HTMLCanvasElement, label: string): void {
  const ctx = colorCanvas.getContext('2d');
  const bctx = bumpCanvas.getContext('2d');
  if (!ctx || !bctx) return;

  // Warm brushed brass gradient.
  const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  grad.addColorStop(0, '#e6c882');
  grad.addColorStop(0.5, PALETTE.brass);
  grad.addColorStop(1, '#b89249');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subtle horizontal brushed lines.
  ctx.strokeStyle = 'rgba(255, 245, 215, 0.14)';
  ctx.lineWidth = 1;
  for (let y = 4; y < HEIGHT; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y + ((y * 7) % 3) - 1);
    ctx.stroke();
  }

  // Recessed bump background.
  bctx.fillStyle = '#c8c8c8';
  bctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subtle dark etched frame.
  ctx.strokeStyle = '#4e3916';
  ctx.lineWidth = 3;
  roundedRect(ctx, 10, 10, WIDTH - 20, HEIGHT - 20, 8);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 238, 190, 0.45)';
  ctx.lineWidth = 1.5;
  roundedRect(ctx, 15, 15, WIDTH - 30, HEIGHT - 30, 6);
  ctx.stroke();

  bctx.strokeStyle = '#606060';
  bctx.lineWidth = 3;
  roundedRect(bctx, 10, 10, WIDTH - 20, HEIGHT - 20, 8);
  bctx.stroke();

  // Engraved lettering in the site's Alegreya Sans font, shrunk smoothly to fit long Vietnamese strings.
  const fontSize = label.length > 14 ? 46 : 56;
  const setFont = (c: CanvasRenderingContext2D, size: number): void => {
    c.font = `700 ${size}px ${FONT}, Georgia, serif`;
  };
  setFont(ctx, fontSize);
  const maxTextWidth = WIDTH - 84;
  const measured = label.length > 0 ? ctx.measureText(label).width : 0;
  const fittedSize = measured > maxTextWidth ? Math.floor(fontSize * (maxTextWidth / measured)) : fontSize;

  setFont(ctx, fittedSize);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Tiny warm bevel highlight underneath the etched stroke.
  ctx.fillStyle = 'rgba(255, 240, 195, 0.5)';
  ctx.fillText(label, WIDTH / 2, HEIGHT / 2 + 2);
  ctx.fillStyle = '#2f200b';
  ctx.fillText(label, WIDTH / 2, HEIGHT / 2);

  setFont(bctx, fittedSize);
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';
  bctx.fillStyle = '#282828';
  bctx.fillText(label, WIDTH / 2, HEIGHT / 2);
}

/** Creates an engraved year plate texture pair that loads the site font before painting. */
export function createYearPlateTextures(): YearPlateTextures {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = WIDTH;
  colorCanvas.height = HEIGHT;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = WIDTH;
  bumpCanvas.height = HEIGHT;

  paintYearPlate(colorCanvas, bumpCanvas, '');

  const map = new CanvasTexture(colorCanvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 8;

  let call = 0;

  return {
    map,
    bumpMap,
    write: async (label: string) => {
      const mine = ++call;
      if (typeof document !== 'undefined' && document.fonts?.load) {
        await document.fonts.load(`700 40px ${FONT}`, label);
      }
      if (mine !== call) return;
      paintYearPlate(colorCanvas, bumpCanvas, label);
      map.needsUpdate = true;
      bumpMap.needsUpdate = true;
    },
    dispose: () => {
      call += 1;
      map.dispose();
      bumpMap.dispose();
    },
  };
}
