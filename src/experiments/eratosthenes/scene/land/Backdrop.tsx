/** What lies behind the table: the desert. The painted glow in the sky stands still: the sun that moves is the one on the brass arc. */
import { SkyDome } from '../../../../scene/SkyDome';
import { SKY_GLOW } from '../../layout';

/** The surroundings. */
export function Backdrop() {
  return <SkyDome sun={SKY_GLOW} land="desert" />;
}
