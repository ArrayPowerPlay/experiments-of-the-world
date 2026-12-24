/** Paints words on small boards of the scene: engraved brass, and ink on paper. The letters shrink evenly until they fit. */
import { CanvasTexture, SRGBColorSpace } from 'three';
import { PALETTE } from '../../../../scene/look';

/** The font of all signs in the scene. */
const FONT = '"Alegreya Sans"';
/** Canvas pixels per scene unit: about three times what a laptop shows from the start view. */
const PIXELS = 220;

/** A board to write on. */
export interface Board {
  /** Size in scene units. */
  readonly width: number;
  readonly height: number;
  /** Highest letters, scene units. */
  readonly letters: number;
  readonly style: 'brass' | 'paper';
}

/** A texture with words that can be written again in another language. */
export interface Lettering {
  readonly texture: CanvasTexture;
  /** Loads the letters that are needed (Vietnamese ones come in a file of their own), then writes. The last call wins. */
  write: (words: string) => Promise<void>;
  dispose: () => void;
}

/** Splits words into the number of lines that lets the letters be largest. */
export function breakLines(words: string, measure: (line: string) => number, width: number, height: number): { lines: string[]; size: number } {
  const list = words.split(' ');
  let best = { lines: [words], size: 0 };
  for (let count = 1; count <= Math.min(4, list.length); count++) {
    // Fills lines up to a target width; the smallest target that needs only `count` lines is found by trying.
    const widths = Array.from({ length: 24 }, (_, i) => (measure(words) * (i + 1)) / 24);
    for (const target of widths) {
      const lines: string[] = [];
      for (const word of list) {
        const last = lines.at(-1);
        if (last !== undefined && measure(`${last} ${word}`) <= target) lines[lines.length - 1] = `${last} ${word}`;
        else lines.push(word);
      }
      if (lines.length > count) continue;
      const size = Math.min(width / Math.max(...lines.map(measure)), height / (lines.length * 1.12));
      if (size > best.size) best = { lines, size };
      break;
    }
  }
  return best;
}

/** Fills the board and writes the words. */
function paint(canvas: HTMLCanvasElement, board: Board, words: string): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  const { width, height } = canvas;
  const brass = board.style === 'brass';
  context.fillStyle = brass ? PALETTE.brass : PALETTE.paper;
  context.fillRect(0, 0, width, height);
  const line = (inset: number, thick: number): void => {
    context.lineWidth = thick * PIXELS;
    context.strokeRect(inset * PIXELS, inset * PIXELS, width - 2 * inset * PIXELS, height - 2 * inset * PIXELS);
  };
  context.strokeStyle = context.fillStyle = PALETTE.soilDark;
  context.globalAlpha = brass ? 0.85 : 0.7;
  line(0.045, 0.012);
  context.globalAlpha = 1;
  if (brass) {
    for (const x of [0.12 * PIXELS, width - 0.12 * PIXELS]) {
      context.beginPath();
      context.arc(x, height / 2, 0.028 * PIXELS, 0, 7);
      context.fill();
    }
  }
  const setFont = (size: number): void => { context.font = `700 ${size}px ${FONT}, Georgia, serif`; };
  setFont(100);
  const room = { width: width - (brass ? 0.44 : 0.2) * PIXELS, height: height - (brass ? 0.09 : 0.16) * PIXELS };
  const { lines, size } = breakLines(words, (text) => context.measureText(text).width / 100, room.width, room.height);
  const letters = Math.min(size, board.letters * PIXELS);
  setFont(letters);
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  lines.forEach((text, i) => context.fillText(text, width / 2, height / 2 + ((i - (lines.length - 1) / 2) * 1.08 + 0.31) * letters));
}

/** Creates an empty board. */
export function createLettering(board: Board): Lettering {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(board.width * PIXELS);
  canvas.height = Math.round(board.height * PIXELS);
  paint(canvas, board, '');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  let call = 0;
  let gone = false;
  return {
    texture,
    write: async (words) => {
      const mine = ++call;
      await document.fonts.load(`700 40px ${FONT}`, words);
      if (mine !== call || gone) return;
      paint(canvas, board, words);
      texture.needsUpdate = true;
    },
    dispose: () => {
      gone = true;
      texture.dispose();
    },
  };
}
