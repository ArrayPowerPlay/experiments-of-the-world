/**
 * The tool bar of Eratosthenes: walnut rail, paper luggage tags on twine for Alexandria and Syene,
 * brass ruler sliders for midday sun (with mark & "midsummer" at 0° and sepia band for 0..+10°)
 * and distance between cities, plus brass buttons for the third city and start over.
 * Everything here can also be done directly on the scene.
 */
import type { CSSProperties } from 'react';
import { StartOverIcon } from '../../../components/icons';
import { useI18n } from '../../../i18n';
import { useStoryLayout } from '../../../story/useStoryLayout';
import { SUN_RANGE } from '../layout';
import { eraStore, useEra } from '../state/labStore';
import { storyState, useStoryState } from '../state/storyState';
import { ERA_TEXTS } from '../texts';
import { AngleLabels } from './AngleLabels';
import { CityTag } from './CityTag';
import { sunZeroShare } from './placement';
import { RangeInput } from './RangeInput';
import styles from './Tools.module.css';
import { useEraFormat } from './useEraFormat';
import { useWanted } from './useWanted';

/** Slider for the midday sun; "towards winter" sits at the left end and a mark + "midsummer" sit at 0°. */
function SunSlider() {
  const { pick } = useI18n();
  const third = useEra((state) => state.third);
  const min = third ? SUN_RANGE.minWithThird : SUN_RANGE.min;
  const zeroPct = sunZeroShare(min, SUN_RANGE.max) * 100;
  const cssVars = { '--zero': `${zeroPct.toFixed(2)}%` } as CSSProperties;
  const crowded = zeroPct < 45;

  return (
    <div className={`${styles.slider} ${styles.sunSlider}`} style={cssVars} data-crowded={crowded || undefined}>
      <span className={styles.sliderTitle} aria-hidden="true">{pick(ERA_TEXTS.sun)}</span>
      <div className={styles.sunTrackWrap}>
        <RangeInput target="sun" className={styles.rulerInput} />
        <span className={styles.zeroMark} aria-hidden="true" />
      </div>
      <small className={styles.sunEnds} aria-hidden="true">
        {!crowded && <span className={styles.winterEnd}>{pick(ERA_TEXTS.sunWinter)}</span>}
        <span className={styles.midsummerMark}>{pick(ERA_TEXTS.sunMidsummer)}</span>
      </small>
    </div>
  );
}

/** Slider for the distance between Alexandria and Syene. */
function DistanceSlider() {
  const { pick } = useI18n();
  const format = useEraFormat();
  const [distance] = useWanted('city');
  return (
    <div className={styles.slider}>
      <span className={styles.sliderTitle} aria-hidden="true">{pick(ERA_TEXTS.distance)}</span>
      <RangeInput target="city" className={styles.rulerInput} />
      <small className={styles.distanceValue} aria-hidden="true">{format.stadia(distance)}</small>
    </div>
  );
}

/** All tools. Nothing can be reached while the open sheet of the story lies over them. */
export function Tools() {
  const { t, pick } = useI18n();
  const layout = useStoryLayout();
  const storyOpen = useStoryState((state) => state.open);
  const third = useEra((state) => state.third);
  return (
    <>
      <AngleLabels />
      <section className={styles.tools} aria-label={t('lab.controls')} inert={layout === 'sheet' && storyOpen}>
        <CityTag city="alexandria" />
        <div className={styles.controls}>
          <SunSlider />
          <DistanceSlider />
          <button type="button" className={styles.thirdBtn} aria-pressed={third} onClick={() => eraStore.setThird(!third)}>
            {pick(third ? ERA_TEXTS.removeThird : ERA_TEXTS.addThird)}
          </button>
          <button type="button" className={styles.reset} onClick={storyState.startOver} aria-label={pick(ERA_TEXTS.reset)}>
            <StartOverIcon /><span>{pick(ERA_TEXTS.reset)}</span>
          </button>
        </div>
        <CityTag city="syene" />
      </section>
    </>
  );
}
