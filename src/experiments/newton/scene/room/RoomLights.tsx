/**
 * Physically plausible dim lighting for Newton's 1666 dark room:
 * bright warm afternoon sun raking across the exterior stone wall and shutter with real crisp shadows,
 * balanced by a quiet dim interior fill so oak, plaster, books and glass stay readable without flattening
 * the darkened mood or washing out the white screen wall (`WALL_X`).
 */
import { Environment, Lightformer } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo } from 'react';
import { PCFShadowMap } from 'three';
import { TONE } from '../../../../scene/look';
import { SHADOW, fitShadowFrustum } from '../../../../scene/shadowFit';
import { installSmoothShadows } from '../../../../scene/smoothShadows';
import { HOLE, ROOM } from '../../layout';
import { RoomBackdrop } from './RoomBackdrop';
import { ROOM_COLORS } from './roomConstants';

// Replace random shadow samples with the crisp 3x3 fixed grid before any material compiles.
installSmoothShadows();

/**
 * Position of the warm afternoon sun shining almost square onto the outer left wall and shutter (z = -0.3).
 * Keeping it behind the left wall's front cut (z = 0.7) means the shutter actually darkens the room
 * while the exterior limestone and shutter boards glow warmly in afternoon sun.
 */
const SUN_POS = [-22, 13.0, -0.3] as const;

/** Tight cylinder wrapping the whole room diorama and plinth for crisp shadows. */
const ROOM_CYLINDER = { radius: 8.8, bottom: -0.6, top: ROOM.yTop + 0.5 } as const;

/** Configures ACES tone mapping and PCF shadows on the renderer. */
function RoomRendererLook() {
  const get = useThree((s) => s.get);
  useLayoutEffect(() => {
    const { gl } = get();
    gl.toneMapping = TONE.mapping;
    gl.toneMappingExposure = TONE.exposure;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = PCFShadowMap;
  }, [get]);
  return null;
}

/** Sun, dim interior fill, local sunlit window bounce and reflections for Newton's room. */
export function RoomLights() {
  const mapSize = useThree((s) => (s.size.width < SHADOW.smallScreenPx ? SHADOW.mapSize.small : SHADOW.mapSize.large));
  const frustum = useMemo(() => fitShadowFrustum(SUN_POS, ROOM_CYLINDER, 0.5), []);

  return (
    <>
      <RoomRendererLook />
      <RoomBackdrop sun={SUN_POS} />

      {/* Warm dusky ambient hemisphere: soft cream-sky hint above, warm honey-oak bounce below. */}
      <hemisphereLight
        color={ROOM_COLORS.hemiSky}
        groundColor={ROOM_COLORS.hemiGround}
        intensity={0.62}
      />

      {/* Main key light: bright warm 1666 afternoon sun outside on the left stone wall, shutter and table. */}
      <directionalLight
        key={mapSize}
        castShadow
        position={SUN_POS}
        color={ROOM_COLORS.sunColor}
        intensity={4.8}
        shadow-mapSize={[mapSize, mapSize]}
        shadow-radius={SHADOW.radius}
        shadow-bias={SHADOW.bias}
        shadow-normalBias={SHADOW.normalBias}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[frustum.left, frustum.right, frustum.top, frustum.bottom, frustum.near, frustum.far]}
        />
      </directionalLight>

      {/* Soft warm open-front fill keeping brown plaster, desk, chair, shelf and chest readable without a harsh gradient on the white wall. */}
      <directionalLight
        position={[1.4, 5.2, 13.0]}
        color={ROOM_COLORS.fillColor}
        intensity={0.68}
      />

      {/* Warm bounce light right outside the shutter window so the sill, jambs and shutter glow in afternoon sun. */}
      <pointLight
        position={[HOLE.x - 1.35, HOLE.y - 0.1, 0.2]}
        color={ROOM_COLORS.outsideGlow}
        intensity={11.0}
        distance={6.8}
        decay={2}
      />

      {/* Warm reflected light near the scholar's desk so wood grain, drawers, quills and books read cosily. */}
      <pointLight
        position={[-2.9, 2.85, -0.85]}
        color="#f0c993"
        intensity={7.8}
        distance={8.6}
        decay={2}
      />

      {/* Gentle warm bounce toward the right-back shelf and storage chest, kept subtle so the white wall stays calm. */}
      <pointLight
        position={[2.4, 2.6, -1.0]}
        color="#e6be8a"
        intensity={4.6}
        distance={7.4}
        decay={2}
      />

      {/* Warm front-edge fill keeping the rounded walnut plinth and honey-oak floorboards inviting. */}
      <pointLight
        position={[0.0, 2.0, 4.4]}
        color="#e0be91"
        intensity={4.4}
        distance={12}
        decay={2}
      />

      {/* Built-in reflections so brass hinges, pulls, candlestick, glass and waxed oak stay alive. */}
      <Environment frames={1} resolution={256} environmentIntensity={0.44}>
        <Lightformer
          form="circle"
          color={ROOM_COLORS.sunColor}
          intensity={10}
          scale={5}
          position={[-14, 9, 4]}
          target={[0, 3, 0]}
        />
        <Lightformer
          form="rect"
          color="#d8cbb8"
          intensity={1.35}
          scale={[14, 8]}
          position={[8, 6, 12]}
          target={[0, 3, 0]}
        />
        <Lightformer
          form="rect"
          color="#8f6844"
          intensity={1.15}
          scale={[18, 12]}
          position={[0, -4, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>
    </>
  );
}
