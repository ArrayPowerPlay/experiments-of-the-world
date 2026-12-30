/**
 * The bottom tool bar of the Young double-slit lesson in the walnut-and-brass style of the site:
 * paper readout tag (fringe spacing Δy, open slits count, wavelength, and explicit wave scale
 * note), brass slit-spacing slider, spectrum-painted wavelength slider (400..700 nm), fixed-width
 * Left/Right slit toggle buttons with indicator dots, and Start over button.
 */
import { useMemo } from 'react';
import { StartOverIcon } from '../../../components/icons';
import { useI18n } from '../../../i18n';
import { useStoryLayout } from '../../../story/useStoryLayout';
import { colourNameFor, formatMm, formatNm, formatUm } from '../content/format';
import { SEPARATION_RANGE_UM, WAVELENGTH_RANGE_NM } from '../layout';
import { summarizePattern } from '../physics';
import { youngStore, useYoung } from '../state/youngStore';
import { storyState, useStoryState } from '../story/storyState';
import { YOUNG_TEXTS } from '../texts';
import styles from './Tools.module.css';

interface SlitToggleProps {
  label: string;
  open: boolean;
  openWord: string;
  closedWord: string;
  onClick: () => void;
}

/**
 * Fixed-width toggle button for a slit shutter that keeps its layout width constant
 * as its state switches between open and covered, with a clear on/off indicator dot.
 */
function SlitToggle({ label, open, openWord, closedWord, onClick }: SlitToggleProps) {
  const onText = `${label}`;
  const offText = `${label}`;
  return (
    <button
      type="button"
      className={styles.toggleBtn}
      aria-pressed={open}
      aria-label={`${label}: ${open ? openWord : closedWord}`}
      onClick={onClick}
    >
      <span className={styles.toggleDot} aria-hidden="true" />
      <span className={styles.btnStack}>
        <span className={styles.btnGhost} aria-hidden="true">{offText}</span>
        <span className={styles.btnGhost} aria-hidden="true">{onText}</span>
        <span className={styles.btnLabel}>{label}</span>
      </span>
    </button>
  );
}

/** Paper readout tag showing fringe spacing Δy, open slits count, wavelength, and scale note. */
function ReadoutTag() {
  const { pick, language } = useI18n();
  const state = useYoung((s) => s);
  const summary = useMemo(() => summarizePattern(state), [state]);

  const spacingText =
    summary.fringeSpacingMm === null ? '—' : formatMm(summary.fringeSpacingMm, language);
  const spacingLabel = language === 'vi' ? 'Khoảng vân Δy' : 'Spacing Δy';
  const slitsLabel = language === 'vi' ? 'Khe mở' : 'Open slits';
  const waveLabel = language === 'vi' ? 'Bước sóng' : 'Wavelength';

  return (
    <aside className={styles.tag} aria-live="polite">
      <svg className={styles.twine} viewBox="0 0 36 18" aria-hidden="true">
        <path d="M18 16 C 14 6, 22 4, 18 1" />
      </svg>
      <div className={styles.paper}>
        <div className={styles.readouts}>
          <div className={styles.metric}>
            <span>{spacingLabel}</span>
            <output>{spacingText}</output>
          </div>
          <div className={styles.metric}>
            <span>{slitsLabel}</span>
            <output>{summary.openSlits}/2</output>
          </div>
          <div className={styles.metric}>
            <span>{waveLabel}</span>
            <output>{formatNm(state.wavelengthNm)}</output>
          </div>
        </div>
        <p className={styles.scaleShort}>{pick(YOUNG_TEXTS.scaleShort)}</p>
        <p className={styles.scaleNote}>{pick(YOUNG_TEXTS.scale)}</p>
      </div>
    </aside>
  );
}

/** Resets both the optical bench settings and the story progress back to the start. */
function handleReset(): void {
  youngStore.reset();
  storyState.startOver();
}

/** Walnut-and-brass tool rail for Young and the two slits. */
export function Tools() {
  const { t, pick, language } = useI18n();
  const layout = useStoryLayout();
  const storyOpen = useStoryState((s) => s.open);
  const wavelengthNm = useYoung((s) => s.wavelengthNm);
  const slitSeparationUm = useYoung((s) => s.slitSeparationUm);
  const leftOpen = useYoung((s) => s.leftOpen);
  const rightOpen = useYoung((s) => s.rightOpen);

  return (
    <section
      className={styles.tools}
      aria-label={t('lab.controls')}
      inert={layout === 'sheet' && storyOpen}
    >
      <ReadoutTag />

      <div className={styles.controls}>
        {/* Slit separation slider (100..500 µm) */}
        <div className={styles.slider}>
          <div className={styles.sliderHead}>
            <label htmlFor="young-separation" className={styles.sliderTitle}>
              {pick(YOUNG_TEXTS.separation)}
            </label>
            <small className={styles.sliderValue}>{formatUm(slitSeparationUm)}</small>
          </div>
          <input
            id="young-separation"
            type="range"
            className={styles.rulerInput}
            min={SEPARATION_RANGE_UM.min}
            max={SEPARATION_RANGE_UM.max}
            step={5}
            value={Math.round(slitSeparationUm)}
            onChange={(event) => youngStore.setSlitSeparation(Number(event.target.value))}
          />
        </div>

        {/* Spectrum-painted wavelength slider (400..700 nm) */}
        <div className={styles.slider}>
          <div className={styles.sliderHead}>
            <label htmlFor="young-wavelength" className={styles.sliderTitle}>
              {pick(YOUNG_TEXTS.wavelength)}
            </label>
            <small className={styles.sliderValue}>
              {colourNameFor(wavelengthNm, language)} · {formatNm(wavelengthNm)}
            </small>
          </div>
          <input
            id="young-wavelength"
            type="range"
            className={styles.spectrumInput}
            min={WAVELENGTH_RANGE_NM.min}
            max={WAVELENGTH_RANGE_NM.max}
            step={1}
            value={Math.round(wavelengthNm)}
            onChange={(event) => youngStore.setWavelength(Number(event.target.value))}
          />
        </div>

        {/* Left & Right slit shutter toggle buttons */}
        <div className={styles.slitGroup}>
          <SlitToggle
            label={pick(YOUNG_TEXTS.leftSlit)}
            open={leftOpen}
            openWord={pick(YOUNG_TEXTS.slitOpen)}
            closedWord={pick(YOUNG_TEXTS.slitClosed)}
            onClick={() => youngStore.setLeftOpen(!leftOpen)}
          />
          <SlitToggle
            label={pick(YOUNG_TEXTS.rightSlit)}
            open={rightOpen}
            openWord={pick(YOUNG_TEXTS.slitOpen)}
            closedWord={pick(YOUNG_TEXTS.slitClosed)}
            onClick={() => youngStore.setRightOpen(!rightOpen)}
          />
        </div>

        {/* Start over */}
        <button
          type="button"
          className={styles.reset}
          onClick={handleReset}
          aria-label={pick(YOUNG_TEXTS.reset)}
        >
          <StartOverIcon />
          <span>{pick(YOUNG_TEXTS.reset)}</span>
        </button>
      </div>
    </section>
  );
}
