/**
 * The Young and the two slits experiment page: combines the lazy-loaded 3D scene,
 * walnut-and-brass tool bar, real/imagined world switch, and five-step story panel.
 */
import { lazy, useCallback } from 'react';
import { useI18n } from '../../i18n';
import { ExperimentPage } from '../../page/ExperimentPage';
import { WorldToggle } from './hud/WorldToggle';
import { youngStore, useYoung } from './state/youngStore';
import { storyState } from './story/storyState';
import { YoungStory } from './story/YoungStory';
import { YOUNG_TEXTS } from './texts';

const YoungScene = lazy(() =>
  import('./scene/YoungScene').then((module) => ({ default: module.YoungScene })),
);
const Tools = lazy(() =>
  import('./hud/Tools').then((module) => ({ default: module.Tools })),
);

/** Reads live optical-bench state and wires store actions into the five-step story panel. */
function YoungStoryDock() {
  const state = useYoung((s) => s);
  const onToggleLeft = useCallback(() => {
    youngStore.setLeftOpen(!youngStore.getState().leftOpen);
  }, []);
  const onToggleRight = useCallback(() => {
    youngStore.setRightOpen(!youngStore.getState().rightOpen);
  }, []);
  const onReset = useCallback(() => {
    youngStore.reset();
    storyState.startOver();
  }, []);
  const onSetImagined = useCallback((on: boolean) => {
    youngStore.setImagined(on);
  }, []);

  return (
    <YoungStory
      state={state}
      onToggleLeft={onToggleLeft}
      onToggleRight={onToggleRight}
      onReset={onReset}
      onSetImagined={onSetImagined}
    />
  );
}

/** Renders the Young and the two slits lesson inside the shared ExperimentPage frame. */
export function YoungPage() {
  const { pick } = useI18n();
  return (
    <ExperimentPage
      title={pick(YOUNG_TEXTS.title)}
      scene={<YoungScene />}
      tools={<Tools />}
      headerExtra={<WorldToggle />}
      story={<YoungStoryDock />}
      onHasScene={storyState.setHasScene}
    />
  );
}
