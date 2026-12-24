/**
 * The sign on top of the rail: a wooden board with a cream-painted face and one word in red, so that nobody takes the scroll
 * for a measurement. It stands above the threads, which would cross a title on the parchment.
 */
import { CanvasTexture, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, type BufferGeometry } from 'three';
import type { Language } from '../../../../i18n';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { TITLE_FONT } from './inkDrawing';
import { SIGN } from './places';
import { SCROLL_WORDS } from './texts';

/** Canvas pixels per scene unit: about four times what a laptop shows from the start view; mipmaps do the rest. */
const PIXELS = 200;
/** Visible wood round the painted face, scene units. */
const RIM = 0.045;
const RED = '#8c2f1c';
const FACE = { width: SIGN.width - 2 * RIM, height: SIGN.height - 2 * RIM } as const;
/** Height of the letters and the widest a word may get, scene units. */
const LETTERS = { size: 0.52, room: FACE.width - 0.2 };

/** The painted face; the board behind it belongs to the frame. */
export interface Sign {
  readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  /** Writes the word of one language; its font must have been loaded. */
  paint: (language: Language) => void;
  dispose: () => void;
}

/** Paints face and word; replaces what was there. */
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
  const word = SCROLL_WORDS[language].title;
  paint.textAlign = 'center';
  paint.textBaseline = 'alphabetic';
  const write = (size: number): void => { paint.font = `700 ${size * PIXELS}px ${TITLE_FONT}, Georgia, serif`; };
  write(LETTERS.size);
  // Shrinks evenly instead of squeezing the letters.
  write(LETTERS.size * Math.min(1, (LETTERS.room * PIXELS) / paint.measureText(word).width));
  // Centred by its real outline: Vietnamese marks reach higher and lower than plain letters.
  const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = paint.measureText(word);
  paint.fillText(word, width / 2, (height + up - down) / 2);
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
