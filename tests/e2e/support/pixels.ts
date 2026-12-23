/**
 * Helpers that inspect screenshots, used to prove that WebGL content was really drawn.
 */
import type { Page } from '@playwright/test';

/** Summary of the colours found in an image. */
export interface PixelStats {
  /** Number of distinct colours after rounding each channel to 16 levels, which hides noise. */
  distinctColours: number;
  /** Share (0–1) of pixels that are almost pure black. */
  blackShare: number;
  /** Share (0–1) of pixels that have the single most common colour. */
  dominantShare: number;
}

/**
 * Decodes a PNG inside the browser (so no image library is needed) and summarises its colours.
 * It reads the screenshot, not the WebGL buffer, so it measures what a user would actually see.
 */
export async function readPixelStats(page: Page, png: Buffer): Promise<PixelStats> {
  return page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
    if (!context) throw new Error('2D canvas is not available');
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);

    const counts = new Map<number, number>();
    let black = 0;
    for (let i = 0; i < data.length; i += 4) {
      const [r = 0, g = 0, b = 0] = data.subarray(i, i + 3);
      if (r < 8 && g < 8 && b < 8) black += 1;
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const total = data.length / 4;
    return {
      distinctColours: counts.size,
      blackShare: black / total,
      dominantShare: Math.max(...counts.values()) / total,
    };
  }, png.toString('base64'));
}

/** Photographs only what WebGL drew: the tools on top are hidden, and everything behind the canvas is black. */
export async function photographScene(page: Page): Promise<Buffer> {
  const style = await page.addStyleTag({
    content: `* { background: #000 !important; }
      body * { visibility: hidden !important; } body canvas { visibility: visible !important; background: none !important; }`,
  });
  const png = await page.screenshot({ scale: 'css', timeout: 60_000 });
  await style.evaluate((element) => (element as Element).remove());
  return png;
}

/** True when the picture shows a real scene: many colours, not mostly black, not one flat colour. */
export function looksDrawn({ distinctColours, blackShare, dominantShare }: PixelStats): boolean {
  return distinctColours > 20 && blackShare < 0.3 && dominantShare < 0.9;
}
