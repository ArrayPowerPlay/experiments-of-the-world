/**
 * Compact walnut-and-brass bottom tool bar for the Rutherford gold-foil lesson:
 * paper readout tag (Straight, Deflected, Bounced >90°, last angle θ), aim offset slider
 * (b / d₀ from -3.5 to 3.5), Fire 1 button, Fire burst button with selectable 20/200/1000
 * count, Lab bench / Inside the atom view toggle, and Reset button.
 */
import { StartOverIcon } from '../../../components/icons';
import { formatMessage, useI18n } from '../../../i18n';
import { useStoryLayout } from '../../../story/useStoryLayout';
import { formatAngleDeg, formatCount, formatImpact } from '../content/format';
import { IMPACT_RANGE } from '../layout';
import { rutherfordStore, useRutherford } from '../state/rutherfordStore';
import { storyState, useStoryState } from '../story/storyState';
import { RUTHERFORD_TEXTS } from '../texts';
import type { ShotCount } from '../types';
import styles from './Tools.module.css';

/** Selectable burst sizes offered in the compact tool bar. */
const BURST_OPTIONS: readonly ShotCount[] = [20, 200, 1000];

/** Manila paper readout tag displaying live scattering counters and last deflection angle. */
function ReadoutTag() {
  const { pick, language } = useI18n();
  const straightCount = useRutherford((s) => s.straightCount);
  const deflectedCount = useRutherford((s) => s.deflectedCount);
  const backscatterCount = useRutherford((s) => s.backscatterCount);
  const lastAngleDeg = useRutherford((s) => s.lastAngleDeg);

  const straightLabel = language === 'vi' ? 'Đi thẳng' : 'Straight';
  const deflectedLabel = language === 'vi' ? 'Lệch' : 'Deflected';
  const bounceLabel = language === 'vi' ? 'Bật >90°' : 'Bounced >90°';
  const angleLabel = language === 'vi' ? 'Góc θ' : 'Last θ';
  const angleText = lastAngleDeg === null ? '—' : formatAngleDeg(lastAngleDeg, language);

  return (
    <aside className={styles.tag} aria-live="polite" data-testid="rutherford-counters">
      <svg className={styles.twine} viewBox="0 0 36 18" aria-hidden="true">
        <path d="M18 16 C 14 6, 22 4, 18 1" />
      </svg>
      <div className={styles.paper}>
        <div className={styles.readouts}>
          <div className={styles.metric}>
            <span>{straightLabel}</span>
            <output data-testid="rutherford-straight">{formatCount(straightCount, language)}</output>
          </div>
          <div className={styles.metric}>
            <span>{deflectedLabel}</span>
            <output data-testid="rutherford-deflected">{formatCount(deflectedCount, language)}</output>
          </div>
          <div className={styles.metric}>
            <span>{bounceLabel}</span>
            <output data-testid="rutherford-backscatter">{formatCount(backscatterCount, language)}</output>
          </div>
          <div className={styles.metric}>
            <span>{angleLabel}</span>
            <output data-testid="rutherford-last-angle">{angleText}</output>
          </div>
        </div>
        <p className={styles.scaleShort}>{pick(RUTHERFORD_TEXTS.scaleShort)}</p>
      </div>
    </aside>
  );
}

/** Resets both the apparatus state and the story progress back to the start. */
function handleReset(): void {
  rutherfordStore.reset();
  storyState.startOver();
}

/** Walnut-and-brass tool rail for Rutherford and the gold foil. */
export function Tools() {
  const { t, pick, language } = useI18n();
  const layout = useStoryLayout();
  const storyOpen = useStoryState((s) => s.open);
  const impactParam = useRutherford((s) => s.impactParam);
  const burstSize = useRutherford((s) => s.burstSize);
  const zoomAtomic = useRutherford((s) => s.zoomAtomic);

  const activeBurst: ShotCount = BURST_OPTIONS.includes(burstSize) ? burstSize : 20;
  const fireOneLabel = language === 'vi' ? 'Bắn 1' : 'Fire 1';
  const fireBurstLabel = formatMessage(pick(RUTHERFORD_TEXTS.fireBurst), {
    count: formatCount(activeBurst, language),
  });
  const viewLabel = zoomAtomic ? pick(RUTHERFORD_TEXTS.viewLab) : pick(RUTHERFORD_TEXTS.viewAtom);

  return (
    <section
      className={styles.tools}
      aria-label={t('lab.controls')}
      inert={layout === 'sheet' && storyOpen}
    >
      <ReadoutTag />

      <div className={styles.controls}>
        {/* Aim offset slider (b / d0 from -3.5 to 3.5) */}
        <div className={styles.slider}>
          <div className={styles.sliderHead}>
            <label htmlFor="rutherford-aim" className={styles.sliderTitle}>
              {pick(RUTHERFORD_TEXTS.aimLabel)}
            </label>
            <small className={styles.sliderValue}>{formatImpact(impactParam, language)}</small>
          </div>
          <input
            id="rutherford-aim"
            data-testid="rutherford-aim"
            type="range"
            className={styles.rulerInput}
            min={IMPACT_RANGE.min}
            max={IMPACT_RANGE.max}
            step={0.05}
            value={impactParam}
            onChange={(event) => rutherfordStore.setImpactParam(Number(event.target.value))}
          />
        </div>

        {/* Fire actions + burst size selector */}
        <div className={styles.fireGroup}>
          <button
            type="button"
            className={styles.primaryBtn}
            data-testid="rutherford-fire-one"
            onClick={() => rutherfordStore.fireSingle()}
          >
            {fireOneLabel}
          </button>

          <div className={styles.burstCombo}>
            <button
              type="button"
              className={styles.burstBtn}
              data-testid="rutherford-fire-burst"
              onClick={() => rutherfordStore.fireBurst(activeBurst)}
              aria-label={fireBurstLabel}
            >
              {language === 'vi' ? `Loạt ${activeBurst}` : `Burst ${activeBurst}`}
            </button>
            <select
              className={styles.burstSelect}
              data-testid="rutherford-burst-size"
              aria-label={pick(RUTHERFORD_TEXTS.burstSize)}
              value={activeBurst}
              onChange={(event) => rutherfordStore.setBurstSize(Number(event.target.value) as ShotCount)}
            >
              {BURST_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* View toggle: Lab bench / Inside the atom */}
        <button
          type="button"
          className={styles.toggleBtn}
          data-testid="rutherford-view-toggle"
          aria-pressed={zoomAtomic}
          onClick={() => rutherfordStore.setZoomAtomic(!zoomAtomic)}
        >
          <span className={styles.toggleDot} aria-hidden="true" />
          <span>{viewLabel}</span>
        </button>

        {/* Start over */}
        <button
          type="button"
          className={styles.reset}
          data-testid="rutherford-reset"
          onClick={handleReset}
          aria-label={pick(RUTHERFORD_TEXTS.reset)}
          title={pick(RUTHERFORD_TEXTS.reset)}
        >
          <StartOverIcon />
          <span>{pick(RUTHERFORD_TEXTS.reset)}</span>
        </button>
      </div>
    </section>
  );
}
