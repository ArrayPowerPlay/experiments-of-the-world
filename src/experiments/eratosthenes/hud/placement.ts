/**
 * Pure screen-placement helpers for Eratosthenes HUD controls and labels.
 */
import type { Insets, ScreenSize } from '../../../scene/camera/framing';

/** Proportional position (0..1) of 0° ("midsummer") on a sun slider spanning `min` to `max`. */
export function sunZeroShare(min: number, max: number): number {
  if (max <= min) return 0;
  return Math.min(1, Math.max(0, (0 - min) / (max - min)));
}

/** Clamps a label's centre coordinates so its box remains inside the free screen area (insets). */
export function clampLabelPosition(
  pos: { x: number; y: number },
  box: { width: number; height: number },
  screen: ScreenSize,
  insets: Insets,
  marginPx = 4,
): { x: number; y: number } {
  const halfW = box.width / 2;
  const halfH = box.height / 2;
  const minX = insets.left + halfW + marginPx;
  const maxX = screen.width - insets.right - halfW - marginPx;
  const minY = insets.top + halfH + marginPx;
  const maxY = screen.height - insets.bottom - halfH - marginPx;
  const x = minX <= maxX ? Math.min(maxX, Math.max(minX, pos.x)) : (minX + maxX) / 2;
  const y = minY <= maxY ? Math.min(maxY, Math.max(minY, pos.y)) : (minY + maxY) / 2;
  return { x, y };
}
