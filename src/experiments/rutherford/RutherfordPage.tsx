/**
 * The Rutherford and the gold foil experiment page: combines the lazy-loaded 3D scene,
 * walnut-and-brass tool bar, real/imagined atomic model switch, and five-step story panel.
 */
import { lazy } from 'react';
import { useI18n } from '../../i18n';
import { ExperimentPage } from '../../page/ExperimentPage';
import { WorldToggle } from './hud/WorldToggle';
import { useRutherford } from './state/rutherfordStore';
import { RutherfordStory } from './story/RutherfordStory';
import { storyState } from './story/storyState';
import { RUTHERFORD_TEXTS } from './texts';

const RutherfordScene = lazy(() =>
  import('./scene/RutherfordScene').then((module) => ({ default: module.RutherfordScene })),
);
const Tools = lazy(() =>
  import('./hud/Tools').then((module) => ({ default: module.Tools })),
);

/** Reads live apparatus state and wires it into the five-step Rutherford story panel. */
function RutherfordStoryDock() {
  const state = useRutherford((s) => s);
  return <RutherfordStory state={state} />;
}

/** Renders the Rutherford and the gold foil lesson inside the shared ExperimentPage frame. */
export function RutherfordPage() {
  const { pick } = useI18n();
  return (
    <ExperimentPage
      title={pick(RUTHERFORD_TEXTS.title)}
      scene={<RutherfordScene />}
      tools={<Tools />}
      headerExtra={<WorldToggle />}
      story={<RutherfordStoryDock />}
      onHasScene={storyState.setHasScene}
    />
  );
}
