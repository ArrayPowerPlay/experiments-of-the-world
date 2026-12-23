/**
 * Physical data of the six objects and of the world they fall in.
 * Every number has its source, or is marked as an estimate, in docs/sources.md.
 */
import type { DropObject, ObjectId, World } from '../types';

/** Frontal area (m²) of a ball with the given diameter (m). */
function discArea(diameterM: number): number {
  return (Math.PI * diameterM * diameterM) / 4;
}

/** Drag of a ball at moderate speed, used where no measurement for that object was found. */
const SPHERE_DRAG = 0.47;

/** Data for every object that can be dropped, by id. */
export const OBJECTS: Record<ObjectId, DropObject> = {
  /** Cast-iron 6-pound shot, 3.49 inches across. */
  cannonball: {
    id: 'cannonball',
    massKg: 2.722,
    areaM2: discArea(0.0886),
    dragCoefficient: SPHERE_DRAG,
    restitution: 0.03,
    displayRadius: 0.36,
  },
  /** Lead ball of .69 inch, 490 grains. */
  musketBall: {
    id: 'musketBall',
    massKg: 0.03175,
    areaM2: discArea(0.0175),
    dragCoefficient: SPHERE_DRAG,
    restitution: 0.05,
    displayRadius: 0.16,
  },
  /** Medium apple, 3 inches across. */
  apple: {
    id: 'apple',
    massKg: 0.182,
    areaM2: discArea(0.0762),
    dragCoefficient: SPHERE_DRAG,
    restitution: 0.1,
    displayRadius: 0.27,
  },
  /** FIBA size 7: 760 mm around, 600 g. Its drag was measured at terminal speed. */
  basketball: {
    id: 'basketball',
    massKg: 0.6,
    areaM2: discArea(0.76 / Math.PI),
    dragCoefficient: 0.24,
    restitution: 0.65,
    displayRadius: 0.45,
  },
  /** 40 mm, 2.7 g. Its drag was measured at terminal speed. */
  pingPongBall: {
    id: 'pingPongBall',
    massKg: 0.0027,
    areaM2: discArea(0.04),
    dragCoefficient: 0.36,
    restitution: 0.7,
    displayRadius: 0.2,
  },
  /** Flight feather about 25 cm long; area and drag are estimates for a tumbling, tilted feather. */
  feather: {
    id: 'feather',
    massKg: 0.0005,
    areaM2: 0.0026,
    dragCoefficient: 1.28,
    restitution: 0,
    displayRadius: 0.4,
  },
};

/** Earth at sea level, 15 °C. */
export const EARTH: World = { id: 'earth', gravity: 9.81, airDensity: 1.225 };
