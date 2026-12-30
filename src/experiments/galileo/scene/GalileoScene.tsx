/** The complete Galileo scene: all parts on the shared canvas, lazy places, pop-up transitions, light gliding, and sound. */
import { useFrame, useThree } from '@react-three/fiber';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Color, Vector2, type DirectionalLight, type Group, type HemisphereLight } from 'three';
import { LabCanvas } from '../../../lab/LabCanvas';
import { Lights } from '../../../scene/Lights';
import { LIGHT, MATERIALS, PALETTE } from '../../../scene/look';
import { PLACE_LIGHTS, lerpLight, type MutablePlaceLightLook } from '../../../scene/placeLights';
import { Table } from '../../../scene/table/Table';
import { bakeSurface } from '../../../scene/textures/bakeSurface';
import { WALNUT } from '../../../scene/textures/surfaces';
import { SHADOW_SCENE, SUN_POSITION, TABLE_Y } from '../layout';
import { lessonStore } from '../lesson/lessonStore';
import { GalileoSound } from '../sound';
import { labStore, useLab } from '../state/labStore';
import { CameraRig } from './camera/CameraRig';
import { FallEffects } from './fall/FallEffects';
import { Backdrop } from './ground/Backdrop';
import { Ground } from './ground/Ground';
import { buildContactShade, buildPlate, buildRim } from './ground/groundGeometry';
import { BRASS_PLATE } from './ground/groundSurfaces';
import { ImaginedWorld } from './imagined/ImaginedWorld';
import { Life } from './life/Life';
import { createCloudShadowUniforms } from './life/cloudShadows';
import { releaseSharedMaterials } from './objects/library';
import { createGroundWipeUniforms, updateGroundWipe } from './places/groundWipe';
import { getFrozenTransition, setBracePose, setPlaceTransitioning } from './places/placeRuntime';
import {
  TRANSITION_S,
  beginTransition,
  idleTransition,
  placePose,
  sampleTransition,
  stepTransition,
  usesEarthBase,
  type TransitionState,
} from './places/placeTransition';
import { Bodies } from './rig/Bodies';
import { Rig } from './rig/Rig';
import { RigControls } from './rig/RigControls';
import { hands, updateRig } from './rig/rigCore';
import { installTestHandle } from './rig/testHandle';
import { WarmUp } from './rig/WarmUp';
import { Tower } from './tower/Tower';

const LazyMoonPlace = lazy(() => import('./places/moon').then((m) => ({ default: m.MoonPlace })));
const LazyMarsPlace = lazy(() => import('./places/mars').then((m) => ({ default: m.MarsPlace })));
const LazyChamber = lazy(() => import('./places/chamber').then((m) => ({ default: m.Chamber })));

const PLATE_ANGLE = 0.1;
const RIM_TINT = '#c9b0a0';
const BASE_BUMPS = {
  wood: new Vector2(0.6, 0.6),
  plate: new Vector2(1, 1),
} as const;

/** Lets the story move the beam with the same inertia as a hand does. Draws nothing. */
function StoryMovesBeam() {
  useEffect(() => lessonStore.setRigMover((heightM) => hands.moveBeamTo(heightM)), []);
  return null;
}

/** The single static walnut table, turned-wood rim, brass plate, and contact shade shared by every place. */
function SharedBase() {
  const gl = useThree((state) => state.gl);
  const textures = useMemo(() => ({
    wood: bakeSurface(gl, WALNUT, 'map'),
    woodNormal: bakeSurface(gl, WALNUT, 'normalMap'),
    woodRoughness: bakeSurface(gl, WALNUT, 'roughnessMap'),
    plate: bakeSurface(gl, BRASS_PLATE, 'map'),
    plateNormal: bakeSurface(gl, BRASS_PLATE, 'normalMap'),
    plateRoughness: bakeSurface(gl, BRASS_PLATE, 'roughnessMap'),
  }), [gl]);
  const shapes = useMemo(() => ({
    rim: buildRim(),
    plate: buildPlate(PLATE_ANGLE),
    shade: buildContactShade(),
  }), []);
  useEffect(() => () => Object.values(shapes).forEach((s) => s.dispose()), [shapes]);

  return (
    <group name="shared-base">
      <mesh geometry={shapes.rim} receiveShadow castShadow>
        <meshStandardMaterial
          {...MATERIALS.walnut}
          color={RIM_TINT}
          map={textures.wood}
          normalMap={textures.woodNormal}
          normalScale={BASE_BUMPS.wood}
          roughness={0.8}
          roughnessMap={textures.woodRoughness}
        />
      </mesh>
      <mesh geometry={shapes.plate} receiveShadow>
        <meshStandardMaterial
          {...MATERIALS.brass}
          color="#ffffff"
          map={textures.plate}
          normalMap={textures.plateNormal}
          normalScale={BASE_BUMPS.plate}
          roughness={1}
          roughnessMap={textures.plateRoughness}
        />
      </mesh>
      <Table topY={TABLE_Y} />
      <mesh geometry={shapes.shade}>
        <meshBasicMaterial
          color={PALETTE.walnutDark}
          vertexColors
          transparent
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>
    </group>
  );
}

/** Switches between Earth, Vacuum Chamber, Moon, and Mars with a pop-up book transition and gliding light. */
function PlaceStage() {
  const place = useLab((state) => state.world.id);
  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), []);
  const transitionRef = useRef<TransitionState>(idleTransition(place));
  const [mountedKey, setMountedKey] = useState(() => {
    const initial = idleTransition(place);
    return `${placePose(initial, 'earth').mounted ? 1 : 0}${placePose(initial, 'vacuum').mounted ? 1 : 0}${placePose(initial, 'moon').mounted ? 1 : 0}${placePose(initial, 'mars').mounted ? 1 : 0}`;
  });
  const [skyOrder, setSkyOrder] = useState<{ moon: number; mars: number }>({ moon: 0, mars: 0 });

  const mounted = useMemo(() => ({
    earth: mountedKey[0] === '1',
    vacuum: mountedKey[1] === '1',
    moon: mountedKey[2] === '1',
    mars: mountedKey[3] === '1',
  }), [mountedKey]);

  const earthTowerRef = useRef<Group>(null);
  const chamberRef = useRef<Group>(null);
  const sunRef = useRef<DirectionalLight>(null);
  const hemiRef = useRef<HemisphereLight>(null);

  // Per-place refs driven smoothly inside useFrame (zero React re-renders per frame).
  const earthPropsScaleRef = useRef(1);
  const earthAirOpacityRef = useRef(1);
  const moonPrimaryScaleRef = useRef(1);
  const moonSecondaryScaleRef = useRef(1);
  const moonSkyOpacityRef = useRef(1);
  const moonPlanetOpacityRef = useRef(1);
  const marsPrimaryScaleRef = useRef(1);
  const marsSecondaryScaleRef = useRef(1);
  const marsAirOpacityRef = useRef(1);
  const marsSkyOpacityRef = useRef(1);

  const earthWipe = useMemo(() => createGroundWipeUniforms(), []);
  const earthCloudShadow = useMemo(() => createCloudShadowUniforms(), []);
  const moonWipe = useMemo(() => createGroundWipeUniforms(), []);
  const marsWipe = useMemo(() => createGroundWipeUniforms(), []);

  const lightScratch = useRef<MutablePlaceLightLook>({
    sunColor: LIGHT.sunColor,
    sunIntensity: LIGHT.sunIntensity,
    skyColor: LIGHT.skyColor,
    bounceColor: LIGHT.bounceColor,
    skyIntensity: LIGHT.skyIntensity,
    environmentIntensity: LIGHT.environmentIntensity,
  });
  const scratchColor = useMemo(() => new Color(), []);

  const syncMounted = (state: TransitionState) => {
    const key = `${placePose(state, 'earth').mounted ? 1 : 0}${placePose(state, 'vacuum').mounted ? 1 : 0}${placePose(state, 'moon').mounted ? 1 : 0}${placePose(state, 'mars').mounted ? 1 : 0}`;
    setMountedKey((prev) => (prev === key ? prev : key));
    const nextMoonOrder = state.active && state.to === 'moon' ? 10 : 0;
    const nextMarsOrder = state.active && state.to === 'mars' ? 10 : 0;
    setSkyOrder((prev) => (prev.moon === nextMoonOrder && prev.mars === nextMarsOrder ? prev : { moon: nextMoonOrder, mars: nextMarsOrder }));
  };

  useEffect(() => {
    const next = beginTransition(transitionRef.current, place, calm.matches);
    transitionRef.current = next;
    setPlaceTransitioning(next.active);
    syncMounted(next);
  }, [place, calm]);

  useEffect(() => () => {
    setPlaceTransitioning(false);
    setBracePose(1, true);
  }, []);

  useFrame(({ scene }, delta) => {
    const frozen = getFrozenTransition();
    let current: TransitionState;
    if (frozen) {
      const clamped = Math.min(1, Math.max(0, frozen.progress));
      if (clamped >= 1) {
        current = idleTransition(frozen.to);
      } else if (clamped <= 0) {
        current = idleTransition(frozen.from);
      } else {
        const keepEarth = usesEarthBase(frozen.from) && usesEarthBase(frozen.to);
        current = {
          from: frozen.from,
          to: frozen.to,
          elapsedS: clamped * TRANSITION_S,
          durationS: TRANSITION_S,
          active: true,
          reduced: frozen.reduced,
          fromStartScale: 1,
          fromStartSecondary: 1,
          startChamberY: frozen.to === 'vacuum' ? 18 : 0,
          keepEarth,
        };
      }
      transitionRef.current = current;
      syncMounted(current);
    } else {
      const prev = transitionRef.current;
      current = stepTransition(prev, delta);
      transitionRef.current = current;
      if (prev.active && !current.active) {
        syncMounted(current);
      }
    }

    setPlaceTransitioning(current.active);
    const sample = sampleTransition(current);
    const earthPose = placePose(current, 'earth');
    const moonPose = placePose(current, 'moon');
    const marsPose = placePose(current, 'mars');
    const vacuumPose = placePose(current, 'vacuum');

    // Earth: only tower + trees/grass fold; clouds/birds/dust fade out before the ground wipe.
    if (earthTowerRef.current) {
      earthTowerRef.current.scale.set(1, Math.max(0.001, earthPose.scaleY), 1);
      earthTowerRef.current.visible = earthPose.mounted && earthPose.scaleY > 0.005;
    }
    earthPropsScaleRef.current = earthPose.secondaryScaleY;
    earthAirOpacityRef.current = earthPose.airOpacity;
    updateGroundWipe(earthWipe, earthPose.wipeMode, earthPose.wipeRadius);

    // Timber braces belong to Earth and Chamber only, folding with the tower.
    setBracePose(earthPose.scaleY, earthPose.mounted && earthPose.scaleY > 0.005);

    // Moon: sky never folds, only lander & rover/boulders fold.
    moonPrimaryScaleRef.current = moonPose.scaleY;
    moonSecondaryScaleRef.current = moonPose.secondaryScaleY;
    moonSkyOpacityRef.current =
      current.active && current.from === 'moon' && current.to === 'mars'
        ? 1
        : moonPose.skyOpacity;
    moonPlanetOpacityRef.current = moonPose.skyOpacity;
    updateGroundWipe(moonWipe, moonPose.wipeMode, moonPose.wipeRadius);

    // Mars: sky never folds, only rover & rocks fold, dust fades cleanly.
    marsPrimaryScaleRef.current = marsPose.scaleY;
    marsSecondaryScaleRef.current = marsPose.secondaryScaleY;
    marsAirOpacityRef.current = marsPose.airOpacity;
    marsSkyOpacityRef.current =
      current.active && current.from === 'mars' && current.to === 'moon'
        ? 1
        : marsPose.skyOpacity;
    updateGroundWipe(marsWipe, marsPose.wipeMode, marsPose.wipeRadius);

    // Vacuum chamber lowers/lifts over the standing Earth scene.
    if (chamberRef.current) {
      chamberRef.current.position.y = vacuumPose.chamberY;
      chamberRef.current.visible = vacuumPose.mounted && vacuumPose.chamberOpacity > 0.005;
    }

    // Smoothly glide sun, hemisphere fill, AND environmentIntensity together.
    const light = lerpLight(
      PLACE_LIGHTS[current.from],
      PLACE_LIGHTS[current.to],
      current.active ? sample.lightBlend : 1,
      lightScratch.current,
    );
    if (sunRef.current) {
      sunRef.current.color.copy(scratchColor.set(light.sunColor));
      sunRef.current.intensity = light.sunIntensity;
    }
    if (hemiRef.current) {
      hemiRef.current.color.copy(scratchColor.set(light.skyColor));
      hemiRef.current.groundColor.copy(scratchColor.set(light.bounceColor));
      hemiRef.current.intensity = light.skyIntensity;
    }
    scene.environmentIntensity = light.environmentIntensity;
  });

  return (
    <>
      <Lights sun={SUN_POSITION} shadowScene={SHADOW_SCENE} sunRef={sunRef} hemiRef={hemiRef} />
      {/* Earth sky sits behind everything at renderOrder -1000 so there is never an empty frame. */}
      <Backdrop />
      {/* One single static walnut table, rim, brass plate, and contact shade shared across all places. */}
      <SharedBase />

      {mounted.earth && (
        <group name="place-earth">
          <Ground table={false} baseParts={false} wipe={earthWipe} cloudShadow={earthCloudShadow} />
          <group ref={earthTowerRef} name="earth-tower-fold">
            <Tower />
          </group>
          <Life propsScaleRef={earthPropsScaleRef} airOpacityRef={earthAirOpacityRef} cloudShadow={earthCloudShadow} />
        </group>
      )}

      {mounted.vacuum && (
        <group ref={chamberRef} name="place-chamber">
          <Suspense fallback={null}>
            <LazyChamber />
          </Suspense>
        </group>
      )}

      {mounted.moon && (
        <group name="place-moon">
          <Suspense fallback={null}>
            <LazyMoonPlace
              table={false}
              baseParts={false}
              wipe={moonWipe}
              primaryScaleRef={moonPrimaryScaleRef}
              secondaryScaleRef={moonSecondaryScaleRef}
              skyOpacityRef={moonSkyOpacityRef}
              planetOpacityRef={moonPlanetOpacityRef}
              skyOrderOffset={skyOrder.moon}
            />
          </Suspense>
        </group>
      )}

      {mounted.mars && (
        <group name="place-mars">
          <Suspense fallback={null}>
            <LazyMarsPlace
              table={false}
              baseParts={false}
              wipe={marsWipe}
              primaryScaleRef={marsPrimaryScaleRef}
              secondaryScaleRef={marsSecondaryScaleRef}
              airOpacityRef={marsAirOpacityRef}
              skyOpacityRef={marsSkyOpacityRef}
              skyOrderOffset={skyOrder.mars}
            />
          </Suspense>
        </group>
      )}

      {usesEarthBase(place) && <ImaginedWorld />}
    </>
  );
}

/** Full-size canvas with the diorama, sound, and the keyboard controls that belong to it. */
export function GalileoScene() {
  useEffect(() => () => releaseSharedMaterials(), []);
  return (
    <>
      <LabCanvas advance={labStore.advance} afterTick={updateRig} installHandle={installTestHandle}>
        <StoryMovesBeam />
        <PlaceStage />
        <Rig />
        <Bodies />
        <FallEffects />
        <CameraRig />
        <WarmUp />
      </LabCanvas>
      <GalileoSound />
      <RigControls />
    </>
  );
}
