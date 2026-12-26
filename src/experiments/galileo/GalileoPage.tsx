/** The page of the Galileo experiment: its scene, tools, world switch and story in the shared page frame. */
import { lazy } from 'react';
import { useI18n } from '../../i18n';
import { ExperimentPage } from '../../page/ExperimentPage';
import { HeaderSwitch } from './hud/HeaderSwitch';
import { lessonStore } from './lesson/lessonStore';
import { GalileoStory } from './lesson/ui/GalileoStory';
import { ShareLinkReader } from './share';

const GalileoScene = lazy(() => import('./scene/GalileoScene').then((module) => ({ default: module.GalileoScene })));
/** The tools share code with the scene's rig, so they are downloaded with it. */
const Hud = lazy(() => import('./hud/Hud').then((module) => ({ default: module.Hud })));

/** Shows the Galileo experiment. */
export function GalileoPage() {
  const { t } = useI18n();
  return (
    <>
      <ShareLinkReader />
      <ExperimentPage
        title={t('galileo.title')}
        scene={<GalileoScene />}
        tools={<Hud />}
        headerExtra={<HeaderSwitch />}
        story={<GalileoStory />}
        onHasScene={lessonStore.setHasScene}
      />
    </>
  );
}
