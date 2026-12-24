/**
 * The sign on top of the rail: a wooden board with a cream-painted face, one word in red, so that nobody takes the scroll for a
 * measurement, and what the scroll shows in brown ink. It stands above the threads, which would cross any words on the parchment.
 */
import { CanvasTexture, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, type BufferGeometry } from 'three';
import type { Language } from '../../../../i18n';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { FONT, INK, TITLE_FONT } from './inkDrawing';
import { SIGN } from './places';
import { SCROLL_WORDS } from './texts';

/** Canvas pixels per scene unit: about four times what a laptop shows from the start view; mipmaps do the rest. */
const PIXELS = 200;
/** Visible wood round the painted face, scene units. */
const RIM = 0.045;
const RED = '#8c2f1c';
const FACE = { width: SIGN.width - 2 * RIM, height: SIGN.height - 2 * RIM } as const;
/** Title and lines: height of the letters, middle of each row measured from the upper edge, widest a row may get; scene units. */
const TITLE = { size: 0.46, middle: 0.235 };
const LINES = { size: 0.275, middle: 0.565, step: 0.26 };
const ROOM = FACE.width - 0.2;

/** The painted face; the board behind it belongs to the frame. */
export interface Sign {
  readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  /** Writes the words of one language; its font must have been loaded. */
  paint: (language: Language) => void;
  dispose: () => void;
}

/** Paints face and words; replaces what was there. */
function paintFace(canvas: HTMLCanvasElement, language: Language): void {
  const paint = canvas.getContext('2d');
  if (!paint) return;
  const { width, height } = canvas;
  paint.fillStyle = PALETTE.paper;
  paint.fillRect(0, 0, width, height);
  paint.strokeStyle = paint.fillStyle = RED;
  paint.lineWidth = 0.014 * PIXELS;
  const inset = 0.035 * PIXELS;
  paint.strokeRect(inset, inset, width - 2 * inset, height - 2 * inset);
  const { title, lines } = SCROLL_WORDS[language];
  paint.textAlign = 'center';
  paint.textBaseline = 'alphabetic';
  /** Chooses the font so that every one of `texts` fits the board: shrinks evenly instead of squeezing the letters. */
  const setFont = (font: string, size: number, texts: readonly string[]): void => {
    const choose = (s: number): void => { paint.font = `700 ${s * PIXELS}px ${font}, Georgia, serif`; };
    choose(size);
    choose(size * Math.min(1, (ROOM * PIXELS) / Math.max(...texts.map((text) => paint.measureText(text).width))));
  };
  setFont(TITLE_FONT, TITLE.size, [title]);
  // Centred by its real outline: Vietnamese marks reach higher and lower than plain letters.
  const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = paint.measureText(title);
  paint.fillText(title, width / 2, TITLE.middle * PIXELS + (up - down) / 2);
  paint.fillStyle = INK;
  setFont(FONT, LINES.size, lines);
  // Both rows keep the same distance whatever marks they carry, so they are placed by the height of a plain small letter.
  const half = paint.measureText('x').actualBoundingBoxAscent / 2;
  lines.forEach((line, i) => paint.fillText(line, width / 2, (LINES.middle + i * LINES.step) * PIXELS + half));
}

/** Builds the face, blank until `paint` is called. */
export function createSign(): Sign {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(FACE.width * PIXELS);
  canvas.height = Math.round(FACE.height * PIXELS);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new Mesh<BufferGeometry, MeshStandardMaterial>(
    new PlaneGeometry(FACE.width, FACE.height),
    new MeshStandardMaterial({ ...MATERIALS.paper, color: '#ffffff', map }),
  );
  mesh.position.set(SIGN.x, SIGN.y, SIGN.z + SIGN.thickness / 2 + 0.004);
  mesh.receiveShadow = true;
  mesh.raycast = () => undefined;
  return {
    mesh,
    paint: (language) => {
      paintFace(canvas, language);
      map.needsUpdate = true;
    },
    dispose: () => {
      mesh.geometry.dispose();
      mesh.material.dispose();
      map.dispose();
    },
  };
}
