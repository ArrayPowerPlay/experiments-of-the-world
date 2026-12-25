/** A line in the story that leads to another lesson. */
import type { ReactNode } from 'react';
import { formatRoute, type ExperimentId } from '../router/routes';
import styles from './StoryContent.module.css';

/** A real link, so that it can be opened in another tab as well. */
export function LessonLink({ to, children }: { to: ExperimentId; children: ReactNode }) {
  return <p><a className={styles.lessonLink} href={formatRoute({ page: to })}>{children}</a></p>;
}
