/**
 * Procedural dial face texture for the brass vacuum gauge.
 * Drawn on an offscreen canvas using the shared warm paper palette with a bold "0" mark at vacuum.
 */
import { CanvasTexture, SRGBColorSpace } from 'three';
import { PALETTE } from '../../../../../scene/look';
import { gaugeNeedleAngleRad } from './chamberPlan';

/** Colors specific to the printed dial face. */
const DIAL = {
  ink: '#2d261f',
  inkSoft: '#6a5d4e',
  accent: '#a94f38',
  ring: '#9a876c',
} as const;

/** Builds a crisp circular dial texture for the vacuum gauge. Caller must dispose it. */
export function createGaugeDialTexture(sizePx: number): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = sizePx;
  canvas.height = sizePx;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new CanvasTexture(canvas);

  const c = sizePx / 2;
  const r = sizePx * 0.48;

  // Warm aged paper background with subtle outer vignette.
  const bg = ctx.createRadialGradient(c, c - r * 0.1, r * 0.1, c, c, r);
  bg.addColorStop(0, '#f7efe0');
  bg.addColorStop(0.82, PALETTE.paper);
  bg.addColorStop(1, '#d8c7a8');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fill();

  // Outer brass-tinted printed ring.
  ctx.strokeStyle = DIAL.ring;
  ctx.lineWidth = Math.max(1.5, sizePx * 0.012);
  ctx.beginPath();
  ctx.arc(c, c, r * 0.88, 0, Math.PI * 2);
  ctx.stroke();

  // Red vacuum highlight wedge near zero (0 .. 0.15 atm).
  const a0 = -gaugeNeedleAngleRad(0);
  const a1 = -gaugeNeedleAngleRad(0.16);
  ctx.strokeStyle = DIAL.accent;
  ctx.lineWidth = Math.max(2, sizePx * 0.032);
  ctx.beginPath();
  ctx.arc(c, c, r * 0.72, a0, a1);
  ctx.stroke();

  // Major and minor tick marks along the 270-degree arc (0 to 1 atm).
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const angle = -gaugeNeedleAngleRad(frac);
    const isMajor = i % 5 === 0;
    const inner = r * (isMajor ? 0.64 : 0.72);
    const outer = r * 0.82;
    ctx.strokeStyle = i === 0 ? DIAL.accent : DIAL.ink;
    ctx.lineWidth = Math.max(1, sizePx * (isMajor ? 0.018 : 0.008));
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(angle) * inner, c + Math.sin(angle) * inner);
    ctx.lineTo(c + Math.cos(angle) * outer, c + Math.sin(angle) * outer);
    ctx.stroke();
  }

  // Bold "0" placed just clear of the needle shaft at vacuum, and subtle "1" near full pressure.
  ctx.fillStyle = DIAL.accent;
  ctx.font = `700 ${Math.round(sizePx * 0.17)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('0', c - r * 0.08, c + r * 0.48);

  const oneAngle = -gaugeNeedleAngleRad(1);
  ctx.fillStyle = DIAL.inkSoft;
  ctx.font = `600 ${Math.round(sizePx * 0.11)}px Georgia, serif`;
  ctx.fillText('1', c + Math.cos(oneAngle + 0.22) * r * 0.46, c + Math.sin(oneAngle + 0.22) * r * 0.46);

  // Subtle top label.
  ctx.fillStyle = DIAL.inkSoft;
  ctx.font = `600 ${Math.round(sizePx * 0.068)}px sans-serif`;
  ctx.fillText('ATM', c, c - r * 0.34);

  // Small dark center pivot ring.
  ctx.fillStyle = DIAL.ink;
  ctx.beginPath();
  ctx.arc(c, c, r * 0.06, 0, Math.PI * 2);
  ctx.fill();

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
