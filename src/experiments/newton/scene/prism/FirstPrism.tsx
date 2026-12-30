/**
 * The first glass prism of Newton's 1666 experiment, held at both ends by an adjustable
 * hand-turned wooden stand with brass pivot joints. Reads poses and glass live from physics/glide.
 */
import { liveTrace, prismPose, shownSetup } from '../../physics';
import type { GlassId } from '../../types';
import { PrismAssembly, type DynamicPrismFrame, type InnerChord } from './PrismAssembly';
import { DEFAULT_INNER_CHORD, type PrismPose } from './prismStandLayout';

const DEG = Math.PI / 180;

/** Optional overrides for standalone harness previews. */
export interface FirstPrismProps {
  pose?: PrismPose;
  glass?: GlassId;
  innerChord?: InnerChord;
}

/** Transforms a world-space point into prism-local XY coordinates with zero allocations. */
function worldToLocalChord(
  wx1: number,
  wy1: number,
  wx2: number,
  wy2: number,
  pose: PrismPose,
  out: InnerChord,
): InnerChord {
  const rad = -pose.angleDeg * DEG;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const dx1 = wx1 - pose.x;
  const dy1 = wy1 - pose.y;
  const dx2 = wx2 - pose.x;
  const dy2 = wy2 - pose.y;
  out.entryX = dx1 * c - dy1 * s;
  out.entryY = dx1 * s + dy1 * c;
  out.exitX = dx2 * c - dy2 * s;
  out.exitY = dx2 * s + dy2 * c;
  return out;
}

const _chord: InnerChord = { ...DEFAULT_INNER_CHORD };
const _frame: DynamicPrismFrame = {
  pose: { x: 0, y: 0, angleDeg: 0 },
  glass: 'flint',
  presence: 1,
  chord: _chord,
};

/** Reads the first prism pose, glass, and internal green ray chord directly from `shownSetup` + `liveTrace`. */
function readFirstPrismFrame(): DynamicPrismFrame {
  const pose = prismPose({ glass: shownSetup.glass, prismTurnDeg: shownSetup.turnDeg });
  _frame.pose = pose;
  _frame.glass = shownSetup.glass;
  _frame.presence = 1;

  const trace = liveTrace();
  const midPath = trace.paths[Math.floor(trace.paths.length / 2)];
  const pEntry = midPath?.points[1];
  const pExit = midPath?.points[2];
  if (pEntry && pExit) {
    _frame.chord = worldToLocalChord(pEntry.x, pEntry.y, pExit.x, pExit.y, pose, _chord);
  } else {
    _frame.chord = undefined;
  }
  return _frame;
}

/** Renders the first prism and its stand. */
export function FirstPrism({ pose, glass, innerChord }: FirstPrismProps) {
  const initialPose = pose ?? prismPose({ glass: shownSetup.glass, prismTurnDeg: shownSetup.turnDeg });
  const initialGlass = glass ?? shownSetup.glass;
  const isControlled = pose !== undefined || glass !== undefined || innerChord !== undefined;

  return (
    <PrismAssembly
      name="first-prism"
      pose={initialPose}
      glass={initialGlass}
      innerChord={innerChord}
      readFrame={isControlled ? undefined : readFirstPrismFrame}
      presence={1}
    />
  );
}
