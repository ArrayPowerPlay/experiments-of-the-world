/**
 * The second, upside-down glass prism of Newton's experiment. Stands on its own adjustable
 * hand-turned wooden stand with brass joints and rises from / sinks into the floor by presence 0..1.
 */
import { secondPrismPose, shownSetup } from '../../physics';
import type { GlassId } from '../../types';
import { PrismAssembly, type DynamicPrismFrame, type InnerChord } from './PrismAssembly';
import { DEFAULT_INNER_CHORD, type PrismPose } from './prismStandLayout';

/** Optional overrides for standalone harness previews. */
export interface SecondPrismProps {
  pose?: PrismPose;
  glass?: GlassId;
  presence?: number;
  innerChord?: InnerChord;
}

const _frame: DynamicPrismFrame = {
  pose: { x: 0, y: 0, angleDeg: 0 },
  glass: 'flint',
  presence: 0,
  chord: DEFAULT_INNER_CHORD,
};

/** Reads the second prism pose, glass, and floor presence directly from `shownSetup` + `secondPrismPose`. */
function readSecondPrismFrame(): DynamicPrismFrame {
  const pose = secondPrismPose({
    glass: shownSetup.glass,
    prismTurnDeg: shownSetup.turnDeg,
    board: shownSetup.board > 0.5,
    boardNm: shownSetup.boardNm,
  });
  _frame.pose = pose;
  _frame.glass = shownSetup.glass;
  _frame.presence = shownSetup.second;
  _frame.chord = DEFAULT_INNER_CHORD;
  return _frame;
}

/** Renders the second upside-down prism and its floor-rising stand. */
export function SecondPrism({ pose, glass, presence, innerChord }: SecondPrismProps) {
  const initialPose =
    pose ??
    secondPrismPose({
      glass: shownSetup.glass,
      prismTurnDeg: shownSetup.turnDeg,
      board: shownSetup.board > 0.5,
      boardNm: shownSetup.boardNm,
    });
  const initialGlass = glass ?? shownSetup.glass;
  const initialPresence = presence ?? shownSetup.second;
  const isControlled =
    pose !== undefined || glass !== undefined || presence !== undefined || innerChord !== undefined;

  return (
    <PrismAssembly
      name="second-prism"
      pose={initialPose}
      glass={initialGlass}
      presence={initialPresence}
      innerChord={innerChord}
      readFrame={isControlled ? undefined : readSecondPrismFrame}
      showFloorRing
    />
  );
}
