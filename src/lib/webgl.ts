/**
 * Checks whether this browser can draw a 3D scene. Kept apart from Three.js, so nothing heavy is
 * downloaded when it cannot.
 */

let supported: boolean | undefined;

/** Returns true when WebGL 2 works here. The answer is found once and remembered. */
export function supportsWebGL(): boolean {
  if (supported === undefined) {
    try {
      const context = document.createElement('canvas').getContext('webgl2');
      supported = Boolean(context);
      // Browsers allow only a few live contexts, so give this one back.
      context?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      supported = false;
    }
  }
  return supported;
}
