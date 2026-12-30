/**
 * The bottom tool bar of the Newton prism lesson in the walnut and brass style of the site:
 * paper readout tag (true deviation, red-to-violet spread, and 4x fan note), brass prism-turn
 * ruler slider, glass selector (flint / crown), aperture board toggle with a spectrum-painted
 * wavelength slider (shown only with the board), second prism toggle, and start over button.
 */
import { useMemo } from 'react';
import { StartOverIcon } from '../../../components/icons';
import { formatMessage, useI18n } from '../../../i18n';
import { useStoryLayout } from '../../../story/useStoryLayout';
import { colourNameFor, formatAngle, formatNm } from '../content/format';
import { FAN } from '../layout';
import { traceLight } from '../physics';
import { newtonStore, useNewton } from '../state/newtonStore';
import { storyState, useStoryState } from '../story/storyState';
import { NEWTON_TEXTS } from '../texts';
import { RangeInput } from './RangeInput';
import styles from './Tools.module.css';

interface ToggleButtonProps {
  pressed: boolean;
  onLabel: string;
  offLabel: string;
  onClick: () => void;
}

/**
 * Toggle button that keeps a fixed width when its label switches between states
 * and shows a clear on/off indicator dot in both states.
 */
function ToggleButton({ pressed, onLabel, offLabel, onClick }: ToggleButtonProps) {
  return (
    <button
      type="button"
      className={styles.toggleBtn}
      aria-pressed={pressed}
      onClick={onClick}
    >
      <span className={styles.toggleDot} aria-hidden="true" />
      <span className={styles.btnStack}>
        <span className={styles.btnGhost} aria-hidden="true">{offLabel}</span>
        <span className={styles.btnGhost} aria-hidden="true">{onLabel}</span>
        <span className={styles.btnLabel}>{pressed ? onLabel : offLabel}</span>
      </span>
    </button>
  );
}

/** Displays true angular deviation and spread plus the explicit 4x fan widening note. */
function ReadoutTag() {
  const { pick, language } = useI18n();
  const state = useNewton((s) => s);
  const trace = useMemo(() => traceLight(state), [state]);

  const devText = trace.deviationDeg === null ? '—' : formatAngle(trace.deviationDeg, language);
  const spreadText = trace.spreadDeg === null ? '—' : formatAngle(trace.spreadDeg, language);
  const deviationLabel = language === 'vi' ? 'Độ lệch' : 'Deviation';
  const spreadLabel = language === 'vi' ? 'Đỏ → tím' : 'Red–violet';

  return (
    <aside className={styles.tag} aria-live="polite">
      <svg className={styles.twine} viewBox="0 0 36 18" aria-hidden="true">
        <path d="M18 16 C 14 6, 22 4, 18 1" />
      </svg>
      <div className={styles.paper}>
        <div className={styles.readouts}>
          <div className={styles.metric}>
            <span>{deviationLabel}</span>
            <output>{devText}</output>
          </div>
          <p className={styles.scaleShort}>{formatMessage(pick(NEWTON_TEXTS.scaleShort), { fan: FAN })}</p>
          <div className={styles.metric}>
            <span>{spreadLabel}</span>
            <output>{spreadText}</output>
          </div>
        </div>
        <p className={styles.scaleNote}>
          {formatMessage(pick(NEWTON_TEXTS.scale), { fan: FAN })}
        </p>
      </div>
    </aside>
  );
}

/** Walnut-and-brass tool rail for Newton and the prism. */
export function Tools() {
  const { t, pick, language } = useI18n();
  const layout = useStoryLayout();
  const storyOpen = useStoryState((s) => s.open);
  const glass = useNewton((s) => s.glass);
  const prismTurnDeg = useNewton((s) => s.prismTurnDeg);
  const board = useNewton((s) => s.board);
  const boardNm = useNewton((s) => s.boardNm);
  const second = useNewton((s) => s.second);

  const turnText =
    Math.abs(prismTurnDeg) < 0.05
      ? formatAngle(0, language)
      : `${prismTurnDeg > 0 ? '+' : '−'}${formatAngle(prismTurnDeg, language)}`;

  return (
    <section
      className={styles.tools}
      aria-label={t('lab.controls')}
      inert={layout === 'sheet' && storyOpen}
    >
      <ReadoutTag />

      <div className={styles.controls}>
        {/* First prism rotation slider */}
        <div className={styles.slider}>
          <div className={styles.sliderHead}>
            <span className={styles.sliderTitle}>{pick(NEWTON_TEXTS.turn)}</span>
            <small className={styles.sliderValue}>{turnText}</small>
          </div>
          <RangeInput target="prism" className={styles.rulerInput} />
        </div>

        {/* Glass selector */}
        <div className={styles.glassGroup} role="group" aria-label={language === 'vi' ? 'Loại kính' : 'Glass'}>
          <button
            type="button"
            className={styles.glassBtn}
            aria-pressed={glass === 'flint'}
            onClick={() => newtonStore.setGlass('flint')}
          >
            Flint
          </button>
          <button
            type="button"
            className={styles.glassBtn}
            aria-pressed={glass === 'crown'}
            onClick={() => newtonStore.setGlass('crown')}
          >
            Crown
          </button>
        </div>

        {/* Board with hole toggle + spectrum-painted colour slider (only when board is up) */}
        <div className={styles.boardGroup}>
          <ToggleButton
            pressed={board}
            onLabel={pick(NEWTON_TEXTS.boardOff)}
            offLabel={pick(NEWTON_TEXTS.boardOn)}
            onClick={() => newtonStore.setBoard(!board)}
          />
          {board && (
            <div className={styles.spectrumWrap}>
              <div className={styles.sliderHead}>
                <span className={styles.sliderTitle}>{pick(NEWTON_TEXTS.boardColour)}</span>
                <small className={styles.sliderValue}>
                  {colourNameFor(boardNm, language)} · {formatNm(boardNm, language)}
                </small>
              </div>
              <RangeInput target="board" className={styles.spectrumInput} />
            </div>
          )}
        </div>

        {/* Second upside-down prism toggle */}
        <ToggleButton
          pressed={second}
          onLabel={pick(NEWTON_TEXTS.secondOff)}
          offLabel={pick(NEWTON_TEXTS.secondOn)}
          onClick={() => newtonStore.setSecond(!second)}
        />

        {/* Start over */}
        <button
          type="button"
          className={styles.reset}
          onClick={storyState.startOver}
          aria-label={pick(NEWTON_TEXTS.reset)}
        >
          <StartOverIcon />
          <span>{pick(NEWTON_TEXTS.reset)}</span>
        </button>
      </div>
    </section>
  );
}
