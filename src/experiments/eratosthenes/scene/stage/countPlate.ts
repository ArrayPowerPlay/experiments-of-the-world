/**
 * The face of the medal in the middle of the disc: how many slices, and how many stadia they are together. Painted into a small
 * canvas again only when the number changes, about 20 times a second at most.
 */
import { CanvasTexture, SRGBColorSpace } from 'three';
import { PALETTE } from '../../../../scene/look';
import type { useEraFormat } from '../../hud/useEraFormat';

const SIZE = 384;
const FONT = '"Alegreya Sans"';
/** Rows: middle (share of the height from above), letter size and widest text as shares of the face. */
const ROWS = {
  count: { middle: 0.36, size: 0.4, room: 0.74 },
  stadia: { middle: 0.635, size: 0.215, room: 0.82 },
  unit: { middle: 0.79, size: 0.14, room: 0.6 },
} as const;

/** The three rows of the medal. */
export interface CountWords { count: string; stadia: string; unit: string }

/**
 * Formats the three rows of the disc medal using the same rounding rule as `slicesInSum`:
 * shows "≈" only when the displayed slice count is genuinely rounded at one decimal place.
 */
export function plateWords(
  shown: number,
  done: boolean,
  distanceStadia: number,
  circumferenceStadia: number,
  format: Pick<ReturnType<typeof useEraFormat>, 'whole' | 'slicesInSum'>,
  unit: string,
): CountWords {
  if (shown === 0) return { count: '?', stadia: '', unit: '' };
  if (!done) {
    return { count: format.whole(shown), stadia: format.whole(shown * distanceStadia), unit };
  }
  const { slices, equals } = format.slicesInSum(shown);
  return {
    count: equals === '≈' ? `≈ ${slices}` : slices,
    stadia: format.whole(circumferenceStadia),
    unit,
  };
}

/** Canvas, texture and the last words. */
export class CountPlate {
  readonly texture: CanvasTexture;
  private readonly canvas = document.createElement('canvas');
  private words: CountWords = { count: '', stadia: '', unit: '' };
  private gone = false;

  /** An empty face; writes again once its letters are loaded. */
  constructor() {
    this.canvas.width = this.canvas.height = SIZE;
    this.texture = new CanvasTexture(this.canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.anisotropy = 4;
    void document.fonts?.load(`700 40px ${FONT}`, '0123456789×≈?stadion').then(() => {
      // The visitor may have left before the letters came.
      if (!this.gone) this.write(this.words);
    });
  }

  /** Paints the face with other words. */
  write(words: CountWords): void {
    this.words = words;
    const paint = this.canvas.getContext('2d');
    if (!paint) return;
    paint.fillStyle = PALETTE.paper;
    paint.fillRect(0, 0, SIZE, SIZE);
    paint.fillStyle = PALETTE.soilDark;
    paint.textAlign = 'center';
    paint.textBaseline = 'alphabetic';
    // A lone sign stands in the middle.
    const alone = words.stadia === '';
    for (const row of ['count', 'stadia', 'unit'] as const) {
      const { middle, size, room } = ROWS[row];
      const setFont = (px: number) => { paint.font = `700 ${px}px ${FONT}, Georgia, serif`; };
      setFont(size * SIZE);
      setFont(size * SIZE * Math.min(1, (room * SIZE) / Math.max(1, paint.measureText(words[row]).width)));
      const letters = paint.measureText('0').actualBoundingBoxAscent;
      paint.fillText(words[row], SIZE / 2, (alone ? 0.5 : middle) * SIZE + letters / 2);
    }
    this.texture.needsUpdate = true;
  }

  /** Frees the texture. */
  dispose(): void {
    this.gone = true;
    this.texture.dispose();
  }
}
