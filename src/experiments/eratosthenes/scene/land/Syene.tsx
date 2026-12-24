/** Syene: stone floor, temple gate, mud-brick houses and granaries, right below the "straight up" of the scene. The well has its own file. */
import { FLOOR, SYENE } from '../../layout';
import { buildSyene } from './cityShapes';
import { MUD_BRICK } from './landSurfaces';
import { Palms } from './Palms';
import { StoneFloor } from './StoneFloor';
import { Town } from './Town';

/** Palms: x, z, size, turn. */
const PALMS = [[-1.36, -2.0, 0.95, 0.8], [-0.12, -1.98, 0.86, 3.1], [0.76, -2.05, 1, 5], [2.5, -1.22, 0.74, 1.7], [2.62, -2.06, 0.98, 4.2]] as const;

/** The city; it never moves. */
export function Syene() {
  return (
    <group position={[SYENE.x, SYENE.y, SYENE.z]} name="syene">
      <StoneFloor {...FLOOR} />
      <Town build={buildSyene} surface={MUD_BRICK} />
      <Palms spots={PALMS} ground={-0.04} />
    </group>
  );
}
