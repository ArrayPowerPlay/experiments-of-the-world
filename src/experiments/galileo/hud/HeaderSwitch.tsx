/**
 * Wrapper around the Galileo world switch that softly hides it when not on Earth,
 * because the imagined (Aristotelian) world exists only on Earth.
 */
import { GalileoSwitch } from '../lesson/ui/GalileoSwitch';
import { useLab } from '../state/labStore';
import styles from './HeaderSwitch.module.css';

/** Renders the Reality / What people believed switch only while on Earth, fading softly otherwise. */
export function HeaderSwitch() {
  const isEarth = useLab((state) => state.world.id === 'earth');
  return (
    <div
      className={styles.wrap}
      data-hidden={!isEarth || undefined}
      aria-hidden={!isEarth}
      inert={!isEarth}
    >
      <GalileoSwitch />
    </div>
  );
}
