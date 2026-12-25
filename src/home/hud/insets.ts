/**
 * Screen edges covered by the home page HUD, in pixels. Shared in spirit with the CSS of HomePage, StopTag and Timeline,
 * so the scene camera frames the middle diorama inside the free window area.
 */
import type { Insets, ScreenSize } from '../../scene/camera/framing';

/** Below this width the header wraps and the paper tag stacks vertically. */
const NARROW_PX = 700;
/** At or below this height (a phone held sideways) the tag and timeline become slim single rows. */
const LOW_PX = 500;

/**
 * Returns the pixel margin covered by the home page HUD for a given canvas size.
 * Covers desktop (wide), portrait phone (narrow), and landscape phone (low).
 */
export function HOME_INSETS(size: ScreenSize): Insets {
  if (size.width < NARROW_PX) {
    return { top: 118, right: 12, bottom: 228, left: 12 };
  }
  if (size.height <= LOW_PX) {
    return { top: 60, right: 24, bottom: 122, left: 24 };
  }
  return { top: 68, right: 24, bottom: 180, left: 24 };
}
