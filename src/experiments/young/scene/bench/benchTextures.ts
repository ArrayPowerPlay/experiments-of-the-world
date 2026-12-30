/**
 * Procedural canvas textures (<= 1024px) for the Young optical bench:
 * oiled walnut grain (albedo + roughness), matte dark slate ripple bed (albedo + bump),
 * and engraved brass millimetre ruler along the front optical rail.
 * All textures are created once per bench mount and released via `disposeBenchTextures`.
 */
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three';
import { BENCH_LAYOUT } from './benchLayout';

/** Bundle of procedural textures used by `OpticalBench`. */
export interface BenchTextures {
  walnutMap: CanvasTexture;
  walnutRoughnessMap: CanvasTexture;
  slateMap: CanvasTexture;
  slateBumpMap: CanvasTexture;
  rulerMap: CanvasTexture;
  rulerBumpMap: CanvasTexture;
}

/** Deterministic PRNG (mulberry32) so textures look identical across renders and screenshots. */
function makeRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Creates an offscreen canvas with the requested dimensions. */
function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable for bench textures');
  return [canvas, ctx];
}

/** Configures texture wrapping, filtering, and optional sRGB colour space. */
function finishTexture(
  canvas: HTMLCanvasElement,
  { srgb, repeatX = 1, repeatY = 1 }: { srgb: boolean; repeatX?: number; repeatY?: number },
): CanvasTexture {
  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Generates oiled walnut colour and paired roughness textures. */
function buildWalnutTextures(): { map: CanvasTexture; roughnessMap: CanvasTexture } {
  const size = 512;
  const rng = makeRng(180101);
  const [cCol, col] = makeCanvas(size, size);
  const [cRough, rough] = makeCanvas(size, size);

  col.fillStyle = BENCH_LAYOUT.colors.walnut;
  col.fillRect(0, 0, size, size);
  rough.fillStyle = '#686868';
  rough.fillRect(0, 0, size, size);

  // Broad warm figure bands running along x.
  for (let i = 0; i < 48; i++) {
    const yBase = rng() * size;
    const bandH = 6 + rng() * 20;
    const dark = rng() > 0.45;
    col.fillStyle = dark ? 'rgba(45, 29, 19, 0.22)' : 'rgba(136, 98, 62, 0.18)';
    rough.fillStyle = dark ? 'rgba(84, 84, 84, 0.25)' : 'rgba(122, 122, 122, 0.2)';
    col.beginPath();
    rough.beginPath();
    const phase = rng() * Math.PI * 2;
    const amp = 2 + rng() * 6;
    col.moveTo(0, yBase);
    rough.moveTo(0, yBase);
    for (let x = 0; x <= size; x += 32) {
      const y = yBase + Math.sin((x / size) * Math.PI * 2 + phase) * amp;
      col.lineTo(x, y);
      rough.lineTo(x, y);
    }
    col.lineTo(size, yBase + bandH);
    col.lineTo(0, yBase + bandH);
    col.closePath();
    col.fill();
    rough.lineTo(size, yBase + bandH);
    rough.lineTo(0, yBase + bandH);
    rough.closePath();
    rough.fill();
  }

  // Fine wood fibres and pores for tactile oiled-walnut grain.
  for (let i = 0; i < 650; i++) {
    const y = rng() * size;
    const x = rng() * size;
    const len = 40 + rng() * 140;
    col.strokeStyle = rng() > 0.3 ? 'rgba(38, 22, 13, 0.26)' : 'rgba(160, 122, 82, 0.14)';
    col.lineWidth = 0.6 + rng() * 1.1;
    col.beginPath();
    col.moveTo(x, y);
    col.lineTo(x + len, y + (rng() - 0.5) * 1.8);
    col.stroke();

    rough.strokeStyle = 'rgba(148, 148, 148, 0.24)';
    rough.lineWidth = 0.8;
    rough.beginPath();
    rough.moveTo(x, y);
    rough.lineTo(x + len, y);
    rough.stroke();
  }

  return {
    map: finishTexture(cCol, { srgb: true, repeatX: 2, repeatY: 1 }),
    roughnessMap: finishTexture(cRough, { srgb: false, repeatX: 2, repeatY: 1 }),
  };
}

/** Generates matte dark slate albedo and gentle honed-stone bump textures. */
function buildSlateTextures(): { map: CanvasTexture; bumpMap: CanvasTexture } {
  const size = 512;
  const rng = makeRng(180102);
  const [cCol, col] = makeCanvas(size, size);
  const [cBump, bump] = makeCanvas(size, size);

  col.fillStyle = BENCH_LAYOUT.colors.slate;
  col.fillRect(0, 0, size, size);
  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, size, size);

  // Subtle layered slate mottling.
  for (let i = 0; i < 160; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rx = 24 + rng() * 70;
    const ry = 10 + rng() * 32;
    const light = rng() > 0.5;
    col.fillStyle = light ? 'rgba(60, 66, 74, 0.12)' : 'rgba(22, 24, 28, 0.16)';
    col.beginPath();
    col.ellipse(x, y, rx, ry, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
    col.fill();

    bump.fillStyle = light ? 'rgba(155, 155, 155, 0.15)' : 'rgba(100, 100, 100, 0.15)';
    bump.beginPath();
    bump.ellipse(x, y, rx, ry, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
    bump.fill();
  }

  // Faint fine workshop dust/mineral flecks and delicate reference grid engraved on the slate.
  for (let i = 0; i < 900; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 0.5 + rng() * 1.1;
    col.fillStyle = rng() > 0.5 ? 'rgba(120, 128, 136, 0.08)' : 'rgba(14, 16, 18, 0.12)';
    col.fillRect(x, y, r, r);
  }

  // Hairline engraved longitudinal alignment grooves (very subtle so they never compete with waves).
  col.strokeStyle = 'rgba(120, 126, 132, 0.12)';
  col.lineWidth = 1;
  bump.strokeStyle = 'rgba(60, 60, 60, 0.35)';
  bump.lineWidth = 1.2;
  for (let k = 1; k < 8; k++) {
    const y = (size / 8) * k;
    col.beginPath();
    col.moveTo(0, y);
    col.lineTo(size, y);
    col.stroke();
    bump.beginPath();
    bump.moveTo(0, y);
    bump.lineTo(size, y);
    bump.stroke();
  }

  return {
    map: finishTexture(cCol, { srgb: true, repeatX: 2, repeatY: 1 }),
    bumpMap: finishTexture(cBump, { srgb: false, repeatX: 2, repeatY: 1 }),
  };
}

/** Generates the engraved brass millimetre scale mounted along the front rail (1024 x 128). */
function buildRulerTextures(): { map: CanvasTexture; bumpMap: CanvasTexture } {
  const width = 1024;
  const height = 128;
  const rng = makeRng(180103);
  const [cCol, col] = makeCanvas(width, height);
  const [cBump, bump] = makeCanvas(width, height);

  // Brushed brass base gradient.
  const grad = col.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#dfc07c');
  grad.addColorStop(0.5, BENCH_LAYOUT.colors.brassRulerBase);
  grad.addColorStop(1, '#a9843f');
  col.fillStyle = grad;
  col.fillRect(0, 0, width, height);

  bump.fillStyle = '#909090';
  bump.fillRect(0, 0, width, height);

  // Subtle horizontal brushing.
  for (let i = 0; i < 120; i++) {
    const y = rng() * height;
    col.strokeStyle = rng() > 0.5 ? 'rgba(255, 238, 196, 0.14)' : 'rgba(92, 66, 26, 0.12)';
    col.lineWidth = 1;
    col.beginPath();
    col.moveTo(0, y);
    col.lineTo(width, y);
    col.stroke();
  }

  // Border framing lines.
  col.strokeStyle = 'rgba(46, 33, 16, 0.65)';
  col.lineWidth = 3;
  col.strokeRect(4, 4, width - 8, height - 8);

  // Millimetre tick marks: 0..100 cm conceptual optical bench scale.
  const padX = 28;
  const span = width - padX * 2;
  const totalTicks = 100;
  col.fillStyle = BENCH_LAYOUT.colors.brassRulerInk;
  col.font = 'bold 24px Georgia, serif';
  col.textAlign = 'center';
  col.textBaseline = 'bottom';

  for (let i = 0; i <= totalTicks; i++) {
    const x = padX + (i / totalTicks) * span;
    const isMajor = i % 10 === 0;
    const isMid = i % 5 === 0 && !isMajor;
    const tickH = isMajor ? 54 : isMid ? 38 : 22;
    const tickW = isMajor ? 3 : isMid ? 2 : 1.25;

    col.fillStyle = BENCH_LAYOUT.colors.brassRulerInk;
    col.fillRect(x - tickW * 0.5, 6, tickW, tickH);

    bump.fillStyle = '#303030';
    bump.fillRect(x - tickW * 0.5, 6, tickW, tickH);

    if (isMajor) {
      col.fillText(String(i), x, height - 16);
    }
  }

  const map = new CanvasTexture(cCol);
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = 4;
  map.colorSpace = SRGBColorSpace;
  map.needsUpdate = true;

  const bumpMap = new CanvasTexture(cBump);
  bumpMap.minFilter = LinearMipmapLinearFilter;
  bumpMap.magFilter = LinearFilter;
  bumpMap.anisotropy = 4;
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

/** Creates every procedural texture required by the optical bench. */
export function createBenchTextures(): BenchTextures {
  const walnut = buildWalnutTextures();
  const slate = buildSlateTextures();
  const ruler = buildRulerTextures();
  return {
    walnutMap: walnut.map,
    walnutRoughnessMap: walnut.roughnessMap,
    slateMap: slate.map,
    slateBumpMap: slate.bumpMap,
    rulerMap: ruler.map,
    rulerBumpMap: ruler.bumpMap,
  };
}

/** Releases all GPU textures owned by `OpticalBench`. */
export function disposeBenchTextures(textures: BenchTextures): void {
  textures.walnutMap.dispose();
  textures.walnutRoughnessMap.dispose();
  textures.slateMap.dispose();
  textures.slateBumpMap.dispose();
  textures.rulerMap.dispose();
  textures.rulerBumpMap.dispose();
}
