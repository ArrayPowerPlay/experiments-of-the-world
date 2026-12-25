/** The page of the Eratosthenes experiment: its scene, tools, world switch and story in the shared page frame. */
import { lazy } from 'react';
import { useI18n } from '../../i18n';
import { ExperimentPage } from '../../page/ExperimentPage';
import { EarthSwitch } from './hud/EarthSwitch';
import { storyState } from './state/storyState';
import { EraStory } from './story/EraStory';
import { ERA_TEXTS } from './texts';

const EratosthenesScene = lazy(() => import('./scene/EratosthenesScene').then((module) => ({ default: module.EratosthenesScene })));
/** The labels need the camera of the scene, so the tools are downloaded with it. */
const Tools = lazy(() => import('./hud/Tools').then((module) => ({ default: module.Tools })));

/** Shows the Eratosthenes experiment. */
export function EratosthenesPage() {
  const { pick } = useI18n();
  return (
    <ExperimentPage
      title={pick(ERA_TEXTS.title)}
      scene={<EratosthenesScene />}
      tools={<Tools />}
      headerExtra={<EarthSwitch />}
      story={<EraStory />}
      onHasScene={storyState.setHasScene}
    />
  );
}
