/** The words on the flat world, in red on paper like the stamp in the header, so that nobody takes the board for a measurement. */
import { CanvasTexture, SRGBColorSpace } from 'three';
import type { Language, Localized } from '../../../../i18n';
import { PALETTE } from '../../../../scene/look';
import { breakLines } from '../land/lettering';
import { FLAT_SIGN } from './flatShape';

/** Clearly names the back-stage board as an imagined flat Earth model. */
export const IMAGINED: Localized = { en: 'Imagined: flat Earth', vi: 'Tưởng tượng: Trái Đất phẳng' };
const FONT = '"Alegreya Sans SC"';
const RED = '#8c2f1c';
const PIXELS = 220;

/** Texture and pen of the sign. */
export function createImaginedSign() {
  const canvas = document.createElement('canvas');
  const [width, height] = [Math.round((FLAT_SIGN.width - 0.1) * PIXELS), Math.round((FLAT_SIGN.height - 0.1) * PIXELS)];
  canvas.width = width;
  canvas.height = height;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  let wanted: Language | null = null;
  return {
    texture,
    /** Loads the letters (Vietnamese ones come in a file of their own), then writes. The last call wins. */
    async write(language: Language): Promise<void> {
      wanted = language;
      const word = IMAGINED[language];
      await document.fonts.load(`700 40px ${FONT}`, word);
      const paint = canvas.getContext('2d');
      if (wanted !== language || !paint) return;
      paint.fillStyle = PALETTE.paper;
      paint.fillRect(0, 0, width, height);
      paint.strokeStyle = paint.fillStyle = RED;
      paint.lineWidth = 4;
      paint.strokeRect(8, 8, width - 16, height - 16);
      const setFont = (px: number) => { paint.font = `700 ${px}px ${FONT}, Georgia, serif`; };
      setFont(100);
      const room = { width: width - 48, height: height - 36 };
      const { lines, size } = breakLines(word, (text) => paint.measureText(text).width / 100, room.width, room.height);
      const letters = Math.min(size, height * 0.42);
      setFont(letters);
      paint.textAlign = 'center';
      paint.textBaseline = 'alphabetic';
      // Centred evenly across lines so Vietnamese diacritics stay clear of the border.
      lines.forEach((line, i) => {
        paint.fillText(line, width / 2, height / 2 + ((i - (lines.length - 1) / 2) * 1.12 + 0.31) * letters);
      });
      texture.needsUpdate = true;
    },
    dispose: () => {
      wanted = null;
      texture.dispose();
    },
  };
}
