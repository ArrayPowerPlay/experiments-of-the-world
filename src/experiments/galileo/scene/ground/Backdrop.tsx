/** Sky and background of the Galileo scene: the shared late-afternoon sky dome. Clouds belong to Life. */
import { SkyDome } from '../../../../scene/SkyDome';
import { SUN_POSITION } from '../../layout';

/** Sky and background. */
export function Backdrop() {
  return <SkyDome sun={SUN_POSITION} />;
}
