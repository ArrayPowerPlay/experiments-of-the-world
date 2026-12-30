/**
 * The bottom tool bar of the Mendel and the Peas lesson in the walnut-and-brass style of the site:
 * manila paper readout tag (Yellow, Green, Blended, and Yellow:Green ratio with clean test IDs),
 * quick cross presets (`P: YY × yy`, `F1: Yy × Yy`), compact batch-size selector (`4/16/64/200`),
 * Pollinate / Breed F2 action button, Open pod button, and Start over button.
 */
import { StartOverIcon } from '../../../components/icons';
import { useI18n } from '../../../i18n';
import { useStoryLayout } from '../../../story/useStoryLayout';
import { formatCount, formatCross, formatYellowGreenRatio } from '../content/format';
import { BATCH_SIZES } from '../layout';
import { mendelStore, useMendel } from '../state/mendelStore';
import { storyState, useStoryState } from '../story/storyState';
import { MENDEL_TEXTS } from '../texts';
import styles from './Tools.module.css';

/** Paper readout tag showing live Yellow, Green, Blended counts and Yellow : Green ratio. */
function ReadoutTag() {
  const { pick, language } = useI18n();
  const counts = useMendel((s) => s.counts);
  const imagined = useMendel((s) => s.imagined);
  const generation = useMendel((s) => s.generation);
  const parentA = useMendel((s) => s.parentA);
  const parentB = useMendel((s) => s.parentB);
  const ratioText = formatYellowGreenRatio(counts, language);

  return (
    <aside className={styles.tag} aria-live="polite" data-testid="mendel-readout">
      <svg className={styles.twine} viewBox="0 0 36 18" aria-hidden="true">
        <path d="M18 16 C 14 6, 22 4, 18 1" />
      </svg>
      <div className={styles.paper}>
        <div className={styles.readouts}>
          <div className={styles.metric}>
            <span>{pick(MENDEL_TEXTS.yellowLabel)}</span>
            <output data-testid="mendel-count-yellow">{formatCount(counts.yellow, language)}</output>
          </div>
          {imagined && (
            <div className={styles.metric}>
              <span>{pick(MENDEL_TEXTS.blendedLabel)}</span>
              <output data-testid="mendel-count-blended">{formatCount(counts.blended, language)}</output>
            </div>
          )}
          <div className={styles.metric}>
            <span>{pick(MENDEL_TEXTS.greenLabel)}</span>
            <output data-testid="mendel-count-green">{formatCount(counts.green, language)}</output>
          </div>
          <div className={styles.metric}>
            <span>{generation} · {formatCross(parentA, parentB)}</span>
            <output data-testid="mendel-ratio">{ratioText}</output>
          </div>
        </div>
        <p className={styles.scaleShort}>{pick(MENDEL_TEXTS.scaleShort)}</p>
        <p className={styles.scaleNote}>{pick(MENDEL_TEXTS.scale)}</p>
      </div>
    </aside>
  );
}

/** Resets both the garden bench settings and the story progress back to the start. */
function handleReset(): void {
  mendelStore.reset();
  storyState.startOver();
}

/** Compact walnut-and-brass tool rail for Mendel and the peas. */
export function Tools() {
  const { t, pick } = useI18n();
  const layout = useStoryLayout();
  const storyOpen = useStoryState((s) => s.open);
  const parentA = useMendel((s) => s.parentA);
  const parentB = useMendel((s) => s.parentB);
  const batchSize = useMendel((s) => s.batchSize);
  const crossed = useMendel((s) => s.crossed);
  const podOpen = useMendel((s) => s.podOpen);
  const generation = useMendel((s) => s.generation);

  const isP = parentA === 'YY' && parentB === 'yy';
  const isF1Self = parentA === 'Yy' && parentB === 'Yy';
  const showNextGen = crossed && podOpen && isP && generation === 'F1';

  return (
    <section
      className={styles.tools}
      aria-label={t('lab.controls')}
      inert={layout === 'sheet' && storyOpen}
    >
      <ReadoutTag />

      <div className={styles.controls}>
        {/* Quick parent presets */}
        <div className={styles.group} role="group" aria-label={`${pick(MENDEL_TEXTS.parentA)} × ${pick(MENDEL_TEXTS.parentB)}`}>
          <button
            type="button"
            className={styles.chipBtn}
            aria-pressed={isP}
            data-testid="mendel-preset-p"
            onClick={() => mendelStore.setParents('YY', 'yy')}
          >
            YY × yy
          </button>
          <button
            type="button"
            className={styles.chipBtn}
            aria-pressed={isF1Self}
            data-testid="mendel-preset-f1"
            onClick={() => mendelStore.setParents('Yy', 'Yy')}
          >
            Yy × Yy
          </button>
        </div>

        {/* Batch size selector */}
        <div className={styles.group} role="group" aria-label={pick(MENDEL_TEXTS.batchSize)}>
          {BATCH_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              className={styles.sizeBtn}
              aria-pressed={batchSize === size}
              data-testid={`mendel-batch-${size}`}
              onClick={() => mendelStore.setBatchSize(size)}
            >
              {size}
            </button>
          ))}
        </div>

        {/* Primary actions */}
        <div className={styles.actionGroup}>
          {showNextGen ? (
            <button
              type="button"
              className={styles.primaryBtn}
              data-testid="mendel-next-gen"
              aria-label={pick(MENDEL_TEXTS.nextGenAria)}
              onClick={() => mendelStore.crossNextGeneration()}
            >
              {pick(MENDEL_TEXTS.nextGen)}
            </button>
          ) : (
            <button
              type="button"
              className={styles.primaryBtn}
              data-testid="mendel-pollinate"
              aria-label={pick(MENDEL_TEXTS.pollinateAria)}
              onClick={() => mendelStore.pollinate()}
            >
              {pick(MENDEL_TEXTS.pollinate)}
            </button>
          )}

          <button
            type="button"
            className={styles.secondaryBtn}
            data-testid="mendel-open-pod"
            aria-label={pick(MENDEL_TEXTS.openPodAria)}
            onClick={() => mendelStore.openPod()}
          >
            {pick(MENDEL_TEXTS.openPod)}
          </button>
        </div>

        {/* Start over */}
        <button
          type="button"
          className={styles.reset}
          data-testid="mendel-reset"
          onClick={handleReset}
          aria-label={pick(MENDEL_TEXTS.reset)}
        >
          <StartOverIcon />
          <span>{pick(MENDEL_TEXTS.reset)}</span>
        </button>
      </div>
    </section>
  );
}
