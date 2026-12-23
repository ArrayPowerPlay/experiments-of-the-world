/**
 * The tool bar of the experiment: the wooden front edge of the diorama, with a paper tag for each rope.
 * It only calls actions of the lab store. Everything here can also be done directly on the scene.
 */
import { useI18n } from '../../../i18n';
import { Controls } from './Controls';
import styles from './Hud.module.css';
import { RopeTag } from './RopeTag';

/** Lays out the two tags and the controls. */
export function Hud() {
  const { t } = useI18n();
  return (
    <section className={styles.hud} aria-label={t('lab.controls')}>
      <RopeTag lane={0} />
      <Controls />
      <RopeTag lane={1} />
    </section>
  );
}
