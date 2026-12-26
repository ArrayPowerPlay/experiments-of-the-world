/**
 * The follow shot: which part of the scene the camera should show at a given lab time while something falls.
 * A pure function; CameraRig smooths the result and mixes it with the visitor's own view by `weight`.
 */
import { metresToUnits } from '../../layout';
import { momentAt, objectOf } from '../../physics';
import type { BodyState, Lane, World } from '../../types';

/** Lab seconds the camera needs to join a fall, stays at the landing, and takes to ease back. */
const JOIN_S = 0.9;
export const HOLD_S = 1.5;
export const RETURN_S = 1.8;
/** Bodies released closer together than this belong to one drop: only its fastest body is followed. */
const ONE_DROP_S = 0.3;

/** Free room around the bodies high in the air and at the ground, scene units. Below is larger: it is where they go. */
const AIR = { below: 2.4, above: 1.7, span: 5 } as const;
const GROUND = { below: 0.9, above: 1.9, span: 2 } as const;
/** The other body is gradually let out of the picture while its distance grows between these values. */
const LET_GO = { from: 3.5, to: 7 } as const;
/** Height (scene units) below which the shot closes in on the landing. */
const CLOSE_IN_HEIGHT = 6;
/** Free room at the left and right. */
const SIDE = 1.5;

/** The area to show, facing the camera at z = 0, and how much it counts (0 = the visitor's own view, 1 = this shot). */
export interface Shot {
  weight: number;
  x: number;
  y: number;
  width: number;
  height: number;
  leader: Lane | null;
}

/** An empty shot to be filled by `followShot`. */
export function createShot(): Shot {
  return { weight: 0, x: 0, y: 0, width: 1, height: 1, leader: null };
}

/** Smooth 0 to 1 step between two edges. */
function smoothstep(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** Linear mix. */
function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** The body to follow: the next one to land; later the last one landed. The slow rest of the same drop is not chased. */
function pickLeader(bodies: readonly [BodyState, BodyState], world: World, nowS: number): BodyState | null {
  let next: BodyState | null = null;
  let nextLands = Infinity;
  let last: BodyState | null = null;
  let lastLanded = -Infinity;
  for (const body of bodies) {
    const { landsAtS } = momentAt(body, world, nowS);
    if (landsAtS === null || body.releasedAtS === null) continue;
    const other = bodies[body.lane === 0 ? 1 : 0];
    const otherLands = momentAt(other, world, nowS).landsAtS;
    const isSlowPartner =
      otherLands !== null &&
      other.releasedAtS !== null &&
      Math.abs(other.releasedAtS - body.releasedAtS) < ONE_DROP_S &&
      (otherLands < landsAtS || (otherLands === landsAtS && other.lane < body.lane));
    if (isSlowPartner) continue;
    if (nowS < landsAtS + HOLD_S) {
      if (landsAtS < nextLands) {
        next = body;
        nextLands = landsAtS;
      }
    } else if (landsAtS > lastLanded) {
      last = body;
      lastLanded = landsAtS;
    }
  }
  return next ?? last;
}

/**
 * Computes the shot. `nowS` decides who is followed and how strongly; `aimS` is the slightly later moment the camera
 * aims at, which cancels the delay of its smoothing. Writes into and returns `out`.
 */
export function followShot(bodies: readonly [BodyState, BodyState], world: World, nowS: number, aimS: number, out: Shot): Shot {
  const leader = pickLeader(bodies, world, nowS);
  out.weight = 0;
  out.leader = null;
  if (leader === null || leader.releasedAtS === null) return out;
  const partner = bodies[leader.lane === 0 ? 1 : 0];
  const moment = momentAt(leader, world, aimS);
  const landsAtS = moment.landsAtS ?? nowS;
  const leaderObject = objectOf(leader);
  const size = 2 * leaderObject.displayRadius;

  // After the landing the shot stays on the ground and only opens upwards for the bounce; it does not bob along.
  const low = moment.landed ? 0 : metresToUnits(moment.heightM);
  const impactSpeed = momentAt(leader, world, landsAtS - 1e-6).speedMps;
  const hop = metresToUnits((impactSpeed * leaderObject.restitution) ** 2 / (2 * world.gravity));
  const air = smoothstep(0, CLOSE_IN_HEIGHT, low);
  const span = mix(GROUND.span, AIR.span, air);
  // Keep both in view while that is possible; once the other is hopelessly far behind, close in on the leader.
  const gap = Math.max(0, metresToUnits(momentAt(partner, world, aimS).heightM) - low);
  const partnerReach = gap * (1 - smoothstep(LET_GO.from, LET_GO.to, gap));
  const reach = Math.max(partnerReach, hop * smoothstep(landsAtS - 0.4, landsAtS + 0.4, aimS));

  const bottom = low - mix(GROUND.below, AIR.below, air);
  const top = low + size + Math.min(span, reach) + mix(GROUND.above, AIR.above, air);
  out.x = (leader.x + partner.x) / 2;
  out.y = (top + bottom) / 2;
  out.width = Math.abs(leader.x - partner.x) + 2 * SIDE;
  out.height = top - bottom;
  out.leader = leader.lane;
  out.weight =
    smoothstep(leader.releasedAtS, leader.releasedAtS + JOIN_S, nowS) *
    (1 - smoothstep(landsAtS + HOLD_S, landsAtS + HOLD_S + RETURN_S, nowS));
  return out;
}
