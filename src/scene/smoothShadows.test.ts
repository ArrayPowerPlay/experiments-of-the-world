/** Checks that the smoother shadow filter really replaces the grainy one in the installed three.js version. */
import { ShaderChunk } from 'three';
import { describe, expect, it } from 'vitest';
import { installSmoothShadows, smoothShadowFilter } from './smoothShadows';

describe('smooth shadows', () => {
  it('replaces the per-pixel random samples, and only once', () => {
    installSmoothShadows();
    const chunk = ShaderChunk.shadowmap_pars_fragment;
    expect(chunk).toContain('smooth shadow edge');
    expect(chunk).not.toMatch(/vogelDiskSample\( 0, 5, phi \) \* radius, shadowCoord\.z/);
    installSmoothShadows();
    expect(ShaderChunk.shadowmap_pars_fragment).toBe(chunk);
  });

  it('leaves an unknown shader untouched', () => {
    expect(smoothShadowFilter('void main() {}')).toBe('void main() {}');
  });
});
