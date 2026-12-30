/**
 * The Newton and the prism experiment page: combines the lazy-loaded 3D scene,
 * walnut-and-brass tool bar, real/imagined world switch, and five-step story panel.
 */
import { lazy } from 'react';
import { useI18n } from '../../i18n';
import { ExperimentPage } from '../../page/ExperimentPage';
import { WorldToggle } from './hud/WorldToggle';
import { NewtonStory } from './story/NewtonStory';
import { storyState } from './story/storyState';
import { NEWTON_TEXTS } from './texts';

const NewtonScene = lazy(() =>
  import('./scene/NewtonScene').then((module) => ({ default: module.NewtonScene })),
);
const Tools = lazy(() =>
  import('./hud/Tools').then((module) => ({ default: module.Tools })),
);

/** Renders the Newton and the prism lesson inside the shared ExperimentPage frame. */
export function NewtonPage() {
  const { pick } = useI18n();
  return (
    <ExperimentPage
      title={pick(NEWTON_TEXTS.title)}
      scene={<NewtonScene />}
      tools={<Tools />}
      headerExtra={<WorldToggle />}
      story={<NewtonStory />}
      onHasScene={storyState.setHasScene}
    />
  );
}
