/** The word on the flat world, in red on paper like the stamp in the header, so that nobody takes the board for a measurement. */
import { CanvasTexture, SRGBColorSpace } from 'three';
import type { Language, Localized } from '../../../../i18n';
import { PALETTE } from '../../../../scene/look';
import { FLAT_SIGN } from './flatShape';

/** Same words as on the scroll in the Galileo lesson. */
export const IMAGINED: Localized = { en: 'Imagined', vi: 'Tưởng tượng' };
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
      paint.lineWidth = 3;
      paint.strokeRect(8, 8, width - 16, height - 16);
      const setFont = (px: number) => { paint.font = `700 ${px}px ${FONT}, Georgia, serif`; };
      const size = height * 0.72;
      setFont(size);
      setFont(size * Math.min(1, (width - 48) / paint.measureText(word).width));
      paint.textAlign = 'center';
      paint.textBaseline = 'alphabetic';
      // Centred by the outline of a plain capital: Vietnamese marks reach higher and lower.
      const { actualBoundingBoxAscent: up } = paint.measureText('T');
      paint.fillText(word, width / 2, height / 2 + up / 2);
      texture.needsUpdate = true;
    },
    dispose: () => {
      wanted = null;
      texture.dispose();
    },
  };
}
