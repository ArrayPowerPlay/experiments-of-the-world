/** Switch between reality alone and the world people believed in, shown beside it. It knows no experiment. */
import { useId } from 'react';
import styles from './WorldSwitch.module.css';

export interface WorldSwitchProps {
  /** What is being chosen, for screen readers. */
  label: string;
  /** Name of the real world. */
  real: string;
  /** Name of the world people believed in. */
  believed: string;
  /** The word "imagined", stamped on the second choice. */
  imagined: string;
  /** True while the imagined world is shown. */
  value: boolean;
  onChange: (imagined: boolean) => void;
}

/** Two radio buttons in one brass plate. The word "imagined" always stands on the second one, also for screen readers. */
export function WorldSwitch({ label, real, believed, imagined, value, onChange }: WorldSwitchProps) {
  const name = useId();
  return (
    <fieldset className={styles.switch}>
      <legend className="sr-only">{label}</legend>
      <label>
        <input type="radio" name={name} className="sr-only" checked={!value} onChange={() => onChange(false)} />
        {real}
      </label>
      <label>
        <input type="radio" name={name} className="sr-only" checked={value} onChange={() => onChange(true)} />
        {believed} <em>{imagined}</em>
      </label>
    </fieldset>
  );
}
