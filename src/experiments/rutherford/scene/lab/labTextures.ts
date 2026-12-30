/**
 * Procedural canvas textures for the Rutherford gold-foil diorama: dark slate base plate,
 * oiled walnut rim, engraved brass degree ring (`0°`..`180°`), weathered lead shield,
 * crinkly beaten gold leaf bump map, olive ZnS phosphor screen, and Edwardian lab notebook.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { createRandom } from '../../../../scene/random';
import { LAB_LAYOUT } from './labLayout';

/** Helper creating a 2D canvas and drawing context of the requested dimensions. */
function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

/** Creates a subtly mottled dark slate stone texture for the circular apparatus base plate. */
export function createSlateTexture(): CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rng = createRandom(19091);

  ctx.fillStyle = LAB_LAYOUT.materials.slate;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 420; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 4 + rng() * 26;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(65,72,82,0.14)' : 'rgba(20,22,26,0.16)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 220; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const w = 12 + rng() * 64;
    ctx.strokeStyle = rng() > 0.6 ? 'rgba(110,118,128,0.08)' : 'rgba(18,20,24,0.12)';
    ctx.lineWidth = 1 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y + (rng() - 0.5) * 14);
    ctx.stroke();
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Creates an oiled walnut wood grain texture for the outer apparatus rim. */
export function createWalnutTexture(): CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  const rng = createRandom(19092);

  ctx.fillStyle = LAB_LAYOUT.materials.walnut;
  ctx.fillRect(0, 0, 512, 256);

  for (let y = 0; y < 256; y += 2) {
    const shade = 0.78 + 0.22 * Math.sin(y * 0.14 + rng() * 0.4);
    ctx.strokeStyle = shade > 0.9 ? 'rgba(130,92,58,0.28)' : 'rgba(34,20,12,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + (rng() - 0.5) * 6, 340, y + (rng() - 0.5) * 6, 512, y);
    ctx.stroke();
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates a circular engraved brass degree ring texture where `0°` sits on the +x forward
 * direction (opposite the alpha source) and symmetrical ticks label `30°`, `60°`, `90°`,
 * `120°`, `150°`, and `180°` on both sides.
 */
export function createDegreeRingTexture(): CanvasTexture {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const [canvas, ctx] = makeCanvas(size, size);

  ctx.clearRect(0, 0, size, size);

  // Subtle brushed brass base gradient filling the annulus.
  const grad = ctx.createRadialGradient(cx, cy, 340, cx, cy, 505);
  grad.addColorStop(0, '#a8843f');
  grad.addColorStop(0.12, '#d8b468');
  grad.addColorStop(0.86, '#cfa95c');
  grad.addColorStop(1, '#8c692c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 500, 0, Math.PI * 2);
  ctx.arc(cx, cy, 355, 0, Math.PI * 2, true);
  ctx.fill();

  // Concentric engraved border hairlines.
  ctx.strokeStyle = 'rgba(42, 28, 10, 0.72)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 488, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 368, 0, Math.PI * 2);
  ctx.stroke();

  // Fine radial degree ticks every 5°, medium every 15°, bold every 30°.
  // On a ring rotated -PI/2 around X, canvas +x maps to world +x (0° forward beam),
  // canvas +y maps to world +z.
  for (let deg = -175; deg <= 180; deg += 5) {
    const absDeg = Math.abs(deg);
    const rad = (deg * Math.PI) / 180;
    const isMajor = absDeg % 30 === 0;
    const isMid = absDeg % 15 === 0;
    const rOuter = 408;
    const rInner = isMajor ? 368 : isMid ? 380 : 392;

    ctx.strokeStyle = isMajor ? '#241708' : 'rgba(38, 25, 10, 0.72)';
    ctx.lineWidth = isMajor ? 4.5 : isMid ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * rInner, cy + Math.sin(rad) * rInner);
    ctx.lineTo(cx + Math.cos(rad) * rOuter, cy + Math.sin(rad) * rOuter);
    ctx.stroke();

    if (isMajor && deg !== -180) {
      const label = `${absDeg}°`;
      const lr = 448;
      const lx = cx + Math.cos(rad) * lr;
      const ly = cy + Math.sin(rad) * lr;
      ctx.save();
      ctx.translate(lx, ly);
      // Keep text upright when viewed from the front (+z) side.
      ctx.rotate(rad + Math.PI / 2);
      if (Math.sin(rad) > 0.25) {
        ctx.rotate(Math.PI);
      }
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillStyle = '#201507';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Creates a weathered cast-lead texture for the shielded radium alpha source box. */
export function createLeadTexture(): CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const rng = createRandom(19093);

  ctx.fillStyle = LAB_LAYOUT.materials.lead;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 320; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const r = 2 + rng() * 14;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(130,136,146,0.16)' : 'rgba(38,41,46,0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle vertical brushed streaks.
  for (let i = 0; i < 90; i++) {
    const x = rng() * 256;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(165,172,182,0.08)' : 'rgba(28,30,34,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (rng() - 0.5) * 6, 256);
    ctx.stroke();
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Creates a subtle crinkled bump map simulating beaten gold leaf hammered thin. */
export function createGoldFoilBumpTexture(): CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const rng = createRandom(19094);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 240; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const r = 6 + rng() * 22;
    const v = Math.floor(96 + rng() * 68);
    ctx.fillStyle = `rgba(${v},${v},${v},0.22)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gentle diagonal crease lines typical of ultra-thin gold leaf.
  for (let i = 0; i < 36; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const len = 18 + rng() * 54;
    const ang = rng() * Math.PI;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(205,205,205,0.22)' : 'rgba(65,65,65,0.22)';
    ctx.lineWidth = 1 + rng() * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Creates a fine granular zinc-sulfide phosphor coating texture for the curved detector ring. */
export function createPhosphorTexture(): CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  const rng = createRandom(19095);

  ctx.fillStyle = LAB_LAYOUT.materials.phosphor;
  ctx.fillRect(0, 0, 512, 128);

  for (let i = 0; i < 1600; i++) {
    const x = rng() * 512;
    const y = rng() * 128;
    const bright = rng() > 0.85;
    ctx.fillStyle = bright ? 'rgba(130, 175, 118, 0.24)' : 'rgba(42, 62, 46, 0.28)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle horizontal reference line along the beam axis.
  ctx.strokeStyle = 'rgba(140, 185, 125, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(512, 64);
  ctx.stroke();

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Creates a tiny engraved brass nameplate texture for the front edge of the apparatus plate. */
export function createNameplateTexture(): CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  const grad = ctx.createLinearGradient(0, 0, 512, 128);
  grad.addColorStop(0, '#c8a355');
  grad.addColorStop(0.5, '#e2c278');
  grad.addColorStop(1, '#a9833b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#38250b';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 108);

  ctx.fillStyle = '#241707';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MANCHESTER · 1909', 256, 48);

  ctx.font = '24px Georgia, serif';
  ctx.fillText('GEIGER – MARSDEN', 256, 86);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
