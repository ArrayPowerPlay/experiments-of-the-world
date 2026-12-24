/**
 * The ink on the parchment, painted into a canvas: height scale in true metres, the words, and a small old-fashioned
 * drawing of the belief itself (twice the weight, twice as far). White means "no ink": the picture is multiplied with the paper.
 */
import type { Language } from '../../../../i18n';
import { createRandom } from '../../../../scene/random';
import { DRAWING_AREA, scaleMarks, SHEET, WORDS_AREA } from './places';
import { SCROLL_WORDS } from './texts';
import { distanceAt, SHEET_LENGTH } from './unroll';

/** Canvas pixels per scene unit: about twice what a laptop shows from the start view. */
const PIXELS = 224;
/** Iron-gall ink has turned brown. */
const INK = '#4a2d18';
/** The words stand right of the lane of the first copy, so that neither it nor its time marks cross them. */
const WORDS = {
  x: (WORDS_AREA.x[0] + WORDS_AREA.x[1]) / 2 - SHEET.x, middle: (WORDS_AREA.y[0] + WORDS_AREA.y[1]) / 2, step: 0.42, size: 0.38,
  room: WORDS_AREA.x[1] - WORDS_AREA.x[0],
};
/** Height scale: where its line stands (from the middle of the sheet) and which heights it covers. */
const SCALE = { x: -0.94, from: 0.62, to: 11.8 };
const FONT = '"Alegreya Sans"';
/** Font of the sign, which is loaded together with the others. */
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

  /** A ball in the manner of an engraving: outline, and curved hatching on the side away from the light. */
  ball(x: number, y: number, radius: number): void {
    const ring = Array.from({ length: 25 }, (_, i) => [x + radius * Math.cos((i * Math.PI) / 12), y + radius * Math.sin((i * Math.PI) / 12)] as const);
    this.stroke(ring, 0.026, INK, 0.85);
    for (let k = 1; k <= 5; k += 1) {
      const r = radius * (1 - k * 0.13);
      const arc = Array.from({ length: 7 }, (_, i) => {
        const angle = Math.PI * (0.95 + (i / 6) * (0.7 - k * 0.03));
        return [x + r * Math.cos(angle), y + r * Math.sin(angle)] as const;
      });
      this.stroke(arc, 0.018, INK, 0.7);
    }
  }

  /** An arrow pointing down. */
  arrow(x: number, from: number, to: number): void {
    this.stroke([[x, from], [x, to]], 0.03, INK, 0.85);
    this.stroke([[x - 0.09, to + 0.16], [x, to], [x + 0.09, to + 0.16]], 0.03, INK, 0.85);
  }
}

/** Paints everything for one language; replaces what was there. */
export function paintInk(canvas: HTMLCanvasElement, language: Language): void {
  canvas.width = INK_SIZE.width;
  canvas.height = INK_SIZE.height;
  const paint = canvas.getContext('2d');
  if (!paint) return;
  paint.fillStyle = '#ffffff';
  paint.fillRect(0, 0, canvas.width, canvas.height);
  const pen = new Pen(paint);
  const words = SCROLL_WORDS[language];

  // A line round the sheet, double at the top.
  const [edge, low, high] = [1.02, 0.5, 12.78];
  pen.stroke([[-edge, high], [edge, high], [edge, low], [-edge, low], [-edge, high]], 0.02, INK, 0.6);
  pen.stroke([[-edge + 0.05, high - 0.05], [edge - 0.05, high - 0.05]], 0.01, INK, 0.6);

  // Height scale, the same metres as on the mast.
  pen.stroke([[SCALE.x, SCALE.from], [SCALE.x, SCALE.to]], 0.018, INK, 0.75);
  for (const { metres, y, size } of scaleMarks(SCALE.from, SCALE.to)) {
    const length = { long: 0.13, middle: 0.1, short: 0.055 }[size];
    pen.stroke([[SCALE.x, y], [SCALE.x + length, y]], size === 'short' ? 0.012 : 0.02, INK, 0.75);
    if (size === 'long') pen.write(`${metres} m`, SCALE.x + length + 0.03, y + 0.005, 0.22, FONT, 'left', 0.42);
  }

  words.lines.forEach((line, i) => pen.write(line, WORDS.x, WORDS.middle + ((words.lines.length - 1) / 2 - i) * WORDS.step, WORDS.size, FONT, 'center', WORDS.room));

  // The belief as a drawing: the larger ball gets twice as far as the smaller one.
  const top = DRAWING_AREA.y[1] - 0.35;
  pen.stroke([[-0.12, top + 0.3], [0.92, top + 0.3]], 0.012, INK, 0.5);
  pen.ball(0.2, top - 0.05, 0.27);
  pen.arrow(0.2, top - 0.42, top - 2.5);
  pen.ball(0.7, top + 0.02, 0.16);
  pen.arrow(0.7, top - 0.24, top - 1.28);
}
