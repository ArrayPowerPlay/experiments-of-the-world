/**
 * The Mendel and the Peas experiment page: combines the lazy-loaded 3D monastery garden scene,
 * walnut-and-brass tool bar, real/imagined world switch, and five-step story panel.
 */
import { lazy } from 'react';
import { useI18n } from '../../i18n';
import { ExperimentPage } from '../../page/ExperimentPage';
import { WorldToggle } from './hud/WorldToggle';
import { useMendel } from './state/mendelStore';
import { MendelStory } from './story/MendelStory';
import { storyState } from './story/storyState';
import { MENDEL_TEXTS } from './texts';

const MendelScene = lazy(() =>
  import('./scene/MendelScene').then((module) => ({ default: module.MendelScene })),
);
const Tools = lazy(() =>
  import('./hud/Tools').then((module) => ({ default: module.Tools })),
);

/** Reads live garden bench state and feeds it into the five-step story panel. */
function MendelStoryDock() {
  const state = useMendel((s) => s);
  return <MendelStory state={state} />;
}

/** Renders the Mendel and the Peas lesson inside the shared ExperimentPage frame. */
export function MendelPage() {
  const { pick } = useI18n();
  return (
    <ExperimentPage
      title={pick(MENDEL_TEXTS.title)}
      scene={<MendelScene />}
      tools={<Tools />}
      headerExtra={<WorldToggle />}
      story={<MendelStoryDock />}
      onHasScene={storyState.setHasScene}
    />
  );
}
