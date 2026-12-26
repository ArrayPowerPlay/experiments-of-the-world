/**
 * Physical data of the six objects and of the world they fall in.
 * Every number has its source, or is marked as an estimate, in docs/sources.md.
 */
import type { DropObject, ObjectId, PlaceId, Tuning, World } from '../types';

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
  /** Apollo 15 geologist's hammer: mass 1.32 kg (NASA report); area, drag and bounce of a tumbling hammer are estimates. */
  hammer: {
    id: 'hammer',
    massKg: 1.32,
    areaM2: 0.008,
    dragCoefficient: 1.0,
    restitution: 0.08,
    displayRadius: 0.36,
  },
};

/** Default tuning factors: real mass and real size. */
export const DEFAULT_TUNING: Tuning = { mass: 1, size: 1 };

/** Earth at sea level, 15 °C. */
export const EARTH: World = { id: 'earth', gravity: 9.81, airDensity: 1.225 };

/** All four places where the experiment can be run. Moon and Mars from the NSSDCA fact sheets; the air of Mars varies from 0.010 to 0.022. */
export const WORLDS: Record<PlaceId, World> = {
  earth: EARTH,
  vacuum: { id: 'vacuum', gravity: 9.81, airDensity: 0 },
  moon: { id: 'moon', gravity: 1.62, airDensity: 0 },
  mars: { id: 'mars', gravity: 3.73, airDensity: 0.016 },
};

const tunedCache = new Map<string, DropObject>();

/**
 * Physical data for a body after applying its tuning factors.
 * Returns `OBJECTS[id]` itself when tuning is 1,1; otherwise returns a cached scaled copy (no allocation per frame).
 */
export function objectOf(body: { objectId: ObjectId; tuning: Tuning }): DropObject {
  const base = OBJECTS[body.objectId];
  const { mass, size } = body.tuning;
  if (mass === 1 && size === 1) return base;
  const key = `${body.objectId}|${mass}|${size}`;
  let scaled = tunedCache.get(key);
  if (!scaled) {
    if (tunedCache.size >= 512) tunedCache.clear();
    scaled = {
      id: base.id,
      massKg: base.massKg * mass,
      areaM2: base.areaM2 * size * size,
      dragCoefficient: base.dragCoefficient,
      restitution: base.restitution,
      displayRadius: base.displayRadius * size,
    };
    tunedCache.set(key, scaled);
  }
  return scaled;
}
