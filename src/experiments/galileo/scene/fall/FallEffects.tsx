/** Everything a fall leaves in the scene: after-images at equal time steps, speed streaks, and the landing on the ground. */
import { EqualTimeLinks, LaneAfterImages } from './AfterImages';
import { Landing } from './Landing';
import { SpeedStreaks } from './SpeedStreaks';
import { useShownDrop } from './useShownDrop';

/** Effects of both lanes. Reads the lab store itself; all positions come from the physics. */
export function FallEffects() {
  const first = useShownDrop(0);
  const second = useShownDrop(1);
  return (
    <>
      <LaneAfterImages shown={first} />
      <LaneAfterImages shown={second} />
      <EqualTimeLinks first={first} second={second} />
      <SpeedStreaks lane={0} />
      <SpeedStreaks lane={1} />
      <Landing lane={0} shown={first} />
      <Landing lane={1} shown={second} />
    </>
  );
}
