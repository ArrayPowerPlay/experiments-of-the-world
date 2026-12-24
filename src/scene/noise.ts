/** Smooth tiling noise, for the patches of the lawn, the blotches in foliage and the wool of the clouds. */

/** Pseudo-random value 0..1 for a grid point; `period` makes the pattern tile. */
function lattice(x: number, y: number, period: number): number {
  const px = ((x % period) + period) % period;
  const py = ((y % period) + period) % period;
  let h = Math.imul(px + 1, 374761393) ^ Math.imul(py + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth 2D noise 0..1, tiling every `period` units. */
export function noise2(x: number, y: number, period = 4096): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const top = lattice(ix, iy, period) * (1 - u) + lattice(ix + 1, iy, period) * u;
  const bottom = lattice(ix, iy + 1, period) * (1 - u) + lattice(ix + 1, iy + 1, period) * u;
  return top * (1 - v) + bottom * v;
}
