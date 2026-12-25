/** The row of dioramas on the long table: all parts on the shared canvas. The clock moves the walk first, then the camera, then the rest. */
import { useMemo, useState } from 'react';
import { LabCanvas } from '../../lab/LabCanvas';
import { LongTable } from './shelf';
import { homeHandle } from './testHandle';
import { Arrival } from './walk/Arrival';
import { Dusk } from './walk/Dusk';
import { Gestures } from './walk/Gestures';
import { RowLight } from './walk/RowLight';
import { RowSky } from './walk/RowSky';
import { RowStops } from './walk/RowStops';
import { HomeSession, SessionContext } from './walk/session';
import { WalkCamera } from './walk/WalkCamera';

/** Full-size canvas with the whole row. */
export default function HomeScene() {
  const [session] = useState(() => new HomeSession());
  const installHandle = useMemo(() => homeHandle(session), [session]);
  return (
    <LabCanvas advance={session.advance} installHandle={installHandle}>
      <SessionContext value={session}>
        <WalkCamera />
        <RowLight />
        <RowSky />
        <LongTable />
        <RowStops />
        <Dusk />
        <Gestures />
        <Arrival />
      </SessionContext>
    </LabCanvas>
  );
}
