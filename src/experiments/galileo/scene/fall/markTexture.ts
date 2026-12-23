/** The mark a landing leaves on the paving, painted once on a canvas: a bruised centre, fine cracks and thrown dust. */
import { CanvasTexture, SRGBColorSpace } from 'three';
import { PALETTE } from '../../../../scene/look';

const SIZE = 256;

/** Hex colour with an opacity, as a canvas colour. */
function tint(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Paints the mark. `random` gives repeatable numbers in 0..1. */
export function createMarkTexture(random: () => number): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const pen = canvas.getContext('2d');
  if (pen) {
    pen.translate(SIZE / 2, SIZE / 2);
    const halo = pen.createRadialGradient(0, 0, 10, 0, 0, SIZE / 2);
    halo.addColorStop(0, tint(PALETTE.pavingLight, 0.75));
    halo.addColorStop(0.45, tint(PALETTE.dust, 0.42));
    halo.addColorStop(1, tint(PALETTE.dust, 0));
    pen.fillStyle = halo;
    pen.fillRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE);

    // Streaks of dust thrown outwards, uneven on purpose.
    for (let i = 0; i < 90; i += 1) {
      const angle = random() * Math.PI * 2;
      const from = 26 + random() * 34;
      const to = from + 8 + random() ** 2 * 58;
      pen.strokeStyle = tint(random() < 0.6 ? PALETTE.pavingLight : PALETTE.soilLight, 0.12 + random() * 0.25);
      pen.lineWidth = 1 + random() * 2.5;
      pen.beginPath();
      pen.moveTo(Math.cos(angle) * from, Math.sin(angle) * from);
      pen.lineTo(Math.cos(angle) * to, Math.sin(angle) * to);
      pen.stroke();
    }

    const bruise = pen.createRadialGradient(0, 0, 0, 0, 0, 58);
    bruise.addColorStop(0, tint(PALETTE.soilDark, 0.9));
    bruise.addColorStop(0.55, tint(PALETTE.soilDark, 0.5));
    bruise.addColorStop(1, tint(PALETTE.soil, 0));
    pen.fillStyle = bruise;
    pen.beginPath();
    pen.arc(0, 0, 58, 0, Math.PI * 2);
    pen.fill();

    // Cracks: crooked lines that get thinner outwards.
    for (let i = 0; i < 9; i += 1) {
      let angle = ((i + random() * 0.7) / 9) * Math.PI * 2;
      let r = 22;
      const end = 66 + random() * 56;
      while (r < end) {
        const next = r + 7 + random() * 8;
        const turned = angle + (random() - 0.5) * 0.28;
        pen.strokeStyle = tint(PALETTE.soilDark, 0.95 * (1 - (r / (end + 12)) ** 2));
        pen.lineWidth = 4 * (1 - r / (end + 10)) + 0.4;
        pen.beginPath();
        pen.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
        pen.lineTo(Math.cos(turned) * next, Math.sin(turned) * next);
        pen.stroke();
        angle = turned;
        r = next;
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
