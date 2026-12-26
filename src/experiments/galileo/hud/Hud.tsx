/**
 * The tool bar of the experiment: the wooden front edge of the diorama, with a paper tag for each rope.
 * It only calls actions of the lab store. Everything here can also be done directly on the scene.
 */
import { useI18n } from '../../../i18n';
import { useStoryLayout } from '../../../story/useStoryLayout';
import { useLesson } from '../lesson/lessonStore';
import { Controls } from './Controls';
import { HudExtras } from './HudExtras';
import styles from './Hud.module.css';
import { ReplayBar } from './ReplayBar';
import { RopeTag } from './RopeTag';

/** Lays out the two tags, the controls, the place/sound/share tray, and the replay bar after landing. */
export function Hud() {
  const { t } = useI18n();
  const layout = useStoryLayout();
  const storyOpen = useLesson((state) => state.open);
  /** On phones the open story lies over the tools; nothing may float above its text. */
  const covered = layout === 'sheet' && storyOpen;
  return (
    <section className={styles.hud} aria-label={t('lab.controls')} inert={covered}>
      <RopeTag lane={0} />
      <Controls />
      <RopeTag lane={1} />
      {!covered && <HudExtras />}
      {!covered && <ReplayBar />}
    </section>
  );
}
