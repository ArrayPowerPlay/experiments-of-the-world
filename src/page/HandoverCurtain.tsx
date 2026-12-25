/**
 * Shows the last picture of the previous scene over the arriving page's canvas until the new scene has drawn three
 * frames, then fades away. Placed between the scene and the header/tools so it never blocks controls or clicks.
 */
import { useHandover } from './handover';
import styles from './HandoverCurtain.module.css';

/** Renders the transition curtain while a scene handover is holding or fading. */
export function HandoverCurtain() {
  const image = useHandover((state) => state.image);
  const phase = useHandover((state) => state.phase);

  if (phase === 'idle' || image === null) return null;

  return (
    <img
      src={image}
      alt=""
      aria-hidden="true"
      data-handover={phase}
      className={phase === 'fading' ? `${styles.curtain} ${styles.fading}` : styles.curtain}
    />
  );
}
