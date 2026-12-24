/**
 * The paper luggage tag of a city: cut corners, brass eyelet, twine loop, engraved city name,
 * shadow angle, and how long the shadow is or how far the light gets down the well.
 * Styled as a sibling of Galileo's RopeTag.
 */
import { useId } from 'react';
import { formatMessage, useI18n } from '../../../i18n';
import { ERA_TEXTS } from '../texts';
import styles from './Tools.module.css';
import { useEraFormat } from './useEraFormat';
import { useShown } from './useShown';

/** Twine loop above the brass eyelet, matching Galileo's luggage tag aesthetic. */
function Twine() {
  return (
    <svg className={styles.twine} viewBox="0 0 40 36" aria-hidden="true">
      <path d="M20 32C14 23 18 11 20 0M20 32C26 23 22 11 20 0" />
    </svg>
  );
}

/** Second line of Syene's tag: the light in the well. */
function useWellText(): string {
  const { pick } = useI18n();
  const format = useEraFormat();
  const depth = useShown((view) => Math.round(view.readings.wellLitShare * 100));
  const bottom = useShown((view) => Math.round(view.readings.wellBottomShare * 100));
  const atNoon = useShown((view) => view.readings.syeneDeg === 0);
  if (atNoon) return pick(ERA_TEXTS.wellFull);
  if (bottom > 0) return formatMessage(pick(ERA_TEXTS.wellBottom), { percent: format.whole(Math.min(99, bottom)) });
  return formatMessage(pick(ERA_TEXTS.wellPart), { percent: format.whole(depth) });
}

/** Second line of Alexandria's tag: the length of the shadow. */
function useShadowText(): string {
  const { pick } = useI18n();
  const format = useEraFormat();
  const percent = useShown((view) => Math.round(view.readings.alexandriaShadowShare * 100));
  return formatMessage(pick(ERA_TEXTS.shadowLength), { percent: format.whole(percent) });
}

/** One city paper tag hanging on twine behind the walnut rail. */
export function CityTag({ city }: { city: 'alexandria' | 'syene' }) {
  const { pick } = useI18n();
  const format = useEraFormat();
  const id = useId();
  const tenths = useShown((view) => Math.round((city === 'syene' ? view.readings.syeneDeg : view.readings.alexandriaDeg) * 10));
  const wellText = useWellText();
  const shadowText = useShadowText();
  return (
    <div role="group" aria-labelledby={id} className={styles.tag} data-city={city}>
      <Twine />
      <div className={styles.paper}>
        <div className={styles.tagTop}>
          <strong id={id}>{pick(ERA_TEXTS[city])}</strong>
        </div>
        <p className={styles.tagAngle}>
          <span className={styles.tagAngleLabel}>{pick(ERA_TEXTS.shadow)}</span>{' '}
          <output data-testid={`angle-${city}`} aria-live="off">{format.angle(tenths / 10)}</output>
        </p>
        <p className={styles.detail}>{city === 'syene' ? wellText : shadowText}</p>
      </div>
    </div>
  );
}
