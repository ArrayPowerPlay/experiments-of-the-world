/**
 * The ink on the parchment, painted into a canvas: a border and a height scale in true metres. Nothing else, because the copies
 * and their threads pass everywhere else. White means "no ink": the picture is multiplied with the paper.
 */
import type { Language } from '../../../../i18n';
import { createRandom } from '../../../../scene/random';
import { ROLLER, SCALE, scaleMarks, SHEET } from './places';
import { SCROLL_WORDS } from './texts';
import { distanceAt, SHEET_LENGTH } from './unroll';

/** Canvas pixels per scene unit: about twice what a laptop shows from the start view. */
const PIXELS = 224;
/** Iron-gall ink has turned brown. */
export const INK = '#4a2d18';
/** Font of the numbers and of the small lines on the sign. */
export const FONT = '"Alegreya Sans"';
/** Font of the title on the sign, which is loaded together with the others. */
export const TITLE_FONT = '"Alegreya Sans SC"';

/** Size of the canvas. */
export const INK_SIZE = { width: Math.round(SHEET.halfWidth * 2 * PIXELS), height: Math.round(SHEET_LENGTH * PIXELS) };

/** Loads the letters that the drawing needs in this language; Vietnamese ones come in a file of their own. */
export async function loadInkFonts(language: Language): Promise<void> {
  const { title, lines } = SCROLL_WORDS[language];
  await Promise.all([
    document.fonts.load(`700 40px ${TITLE_FONT}`, title),
    document.fonts.load(`700 40px ${FONT}`, `${lines.join('')}0123456789m`),
  ]);
}

/** A pen on the parchment. All places are scene units: x from the middle of the sheet, y the height above the ground. */
class Pen {
  private readonly paint: CanvasRenderingContext2D;
  private readonly random = createRandom(1638);

  constructor(paint: CanvasRenderingContext2D) {
    this.paint = paint;
  }

  /** Canvas place of a point. */
  private at(x: number, y: number): [number, number] {
    return [(x + SHEET.halfWidth) * PIXELS, distanceAt(y) * PIXELS];
  }

  /** Draws one line through points with a slightly unsteady hand; `width` in scene units. */
  stroke(points: readonly (readonly [number, number])[], width: number, colour = INK, alpha = 0.85): void {
    const { paint, random } = this;
    paint.strokeStyle = colour;
    paint.lineCap = paint.lineJoin = 'round';
    paint.lineWidth = width * PIXELS;
    paint.globalAlpha = alpha;
    paint.beginPath();
    points.forEach(([x, y], i) => {
      if (i === 0) {
        paint.moveTo(...this.at(x, y));
        return;
      }
      const [x0, y0] = points[i - 1]!;
      const pieces = Math.max(1, Math.ceil(Math.hypot(x - x0, y - y0) / 0.16));
      for (let k = 1; k <= pieces; k += 1) {
        const t = k / pieces;
        const shake = k === pieces ? 0 : 0.008;
        paint.lineTo(...this.at(x0 + (x - x0) * t + (random() - 0.5) * shake, y0 + (y - y0) * t + (random() - 0.5) * shake));
      }
    });
    // One single path: overlapping ends would show as dark beads.
    paint.stroke();
    paint.globalAlpha = 1;
  }

  /** Writes one line of text, never wider than `room`. */
  write(text: string, x: number, y: number, size: number, font: string, align: CanvasTextAlign, room: number, colour = INK): void {
    const { paint } = this;
    paint.fillStyle = colour;
    paint.globalAlpha = 0.92;
    paint.textAlign = align;
    paint.textBaseline = 'middle';
    paint.font = `700 ${size * PIXELS}px ${font}, Georgia, serif`;
    // Shrinks evenly instead of squeezing the letters.
    const fit = Math.min(1, (room * PIXELS) / paint.measureText(text).width);
    paint.font = `700 ${size * fit * PIXELS}px ${font}, Georgia, serif`;
    paint.fillText(text, ...this.at(x, y));
    paint.globalAlpha = 1;
  }
}

/** Paints everything; the same in both languages, because it holds only numbers. Replaces what was there. */
export function paintInk(canvas: HTMLCanvasElement): void {
  canvas.width = INK_SIZE.width;
  canvas.height = INK_SIZE.height;
  const paint = canvas.getContext('2d');
  if (!paint) return;
  paint.fillStyle = '#ffffff';
  paint.fillRect(0, 0, canvas.width, canvas.height);
  const pen = new Pen(paint);

  // A line round the sheet, double at the top. Its left side is the upright line of the height scale.
  const line = SCALE.lineX - SHEET.x;
  const [edge, low, high] = [-line, 0.5, ROLLER.y - 0.22];
  pen.stroke([[-edge, high], [edge, high], [edge, low], [-edge, low], [-edge, high]], 0.02, INK, 0.6);
  pen.stroke([[-edge + 0.05, high - 0.05], [edge - 0.05, high - 0.05]], 0.01, INK, 0.6);

  // Height scale, the same metres as on the mast.
  const numbers = SCALE.numbersX - SHEET.x;
  const room = SCALE.numbersEndX - SCALE.numbersX;
  for (const { metres, y, size } of scaleMarks(SCALE.fromY, SCALE.toY)) {
    const length = { long: 0.12, middle: 0.09, short: 0.05 }[size];
    pen.stroke([[line, y], [line + length, y]], size === 'short' ? 0.012 : 0.02, INK, 0.75);
    if (size === 'long') pen.write(`${metres}`, numbers + 0.01, y + 0.005, 0.24, FONT, 'left', room);
  }
}
