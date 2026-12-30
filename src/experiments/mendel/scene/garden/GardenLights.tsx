/**
 * Warm late-afternoon Brno monastery sunlight for the Mendel and the Peas garden diorama.
 * Reuses the repository's shared `Lights` component (sky dome, ACES tone mapping, crisp fitted
 * shadows with `shadow-normalBias={0.003}`, cool sky fill, and built-in environment reflections).
 */
import { Lights } from '../../../../scene/Lights';
import type { SceneCylinder } from '../../../../scene/shadowFit';

/** Low warm late-afternoon sun shining from front-right-above across the pea vines and tray. */
const SUN_POS = [6.8, 7.6, 5.4] as const;

/** Tight shadow bounding cylinder enclosing the raised bed, wall arch, and climbing pea plants. */
const SHADOW_SCENE: SceneCylinder = {
  radius: 6.2,
  bottom: -0.6,
  top: 3.1,
};

/** Monastery garden sky, sunlight, reflections, and soft fitted shadows. */
export function GardenLights() {
  return <Lights sun={SUN_POS} shadowScene={SHADOW_SCENE} />;
}
