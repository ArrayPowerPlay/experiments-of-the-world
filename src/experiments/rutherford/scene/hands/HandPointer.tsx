/**
 * Invisible generous pointer hit areas (≥ 44 px) overlaid on the interactive Rutherford parts:
 * - Click/tap the **lead source box** to fire one alpha particle.
 * - Drag vertically or laterally on the **aim knob / collimator bar** to adjust `impactParam`.
 * - Click/tap the **gold foil / atomic lens** to toggle between lab bench and inside-the-atom view.
 * Locks OrbitControls only while actively dragging the aim control.
 */
import type { ThreeEvent } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { cameraControl } from '../../../../scene/camera/cameraControl';
import { AXIS_Y, COLLIMATOR_X, FOIL, FOIL_X, SOURCE_POS } from '../../layout';
import { rutherfordStore } from '../../state/rutherfordStore';
import { hands } from './hands';

const LOCK_OWNER = 'rutherford-aim-drag';

/** Transparent raycast hit volumes for direct manipulation on the 3D apparatus. */
export function HandPointer() {
  const dragOrigin = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      if (!dragOrigin.current || !hands.isDraggingAim()) return;
      const dx = event.clientX - dragOrigin.current.x;
      const dy = dragOrigin.current.y - event.clientY;
      hands.moveAimBy(Math.abs(dx) >= Math.abs(dy) ? dx : dy);
    };
    const onPointerUp = () => {
      if (!dragOrigin.current) return;
      dragOrigin.current = null;
      hands.letGoAim();
      cameraControl.unlock(LOCK_OWNER);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      cameraControl.unlock(LOCK_OWNER);
    };
  }, []);

  const handleSourceClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    rutherfordStore.fireSingle();
  };

  const handleFoilClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    rutherfordStore.setZoomAtomic(!rutherfordStore.getState().zoomAtomic);
  };

  const handleAimDown = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    dragOrigin.current = { x: event.clientX, y: event.clientY };
    hands.grabAim();
    cameraControl.lock(LOCK_OWNER);
  };

  return (
    <group name="rutherford-hit-targets">
      {/* Lead alpha source click target */}
      <mesh
        position={[SOURCE_POS[0] + 0.05, AXIS_Y, SOURCE_POS[2]]}
        onPointerOver={() => hands.setHover('source')}
        onPointerOut={() => hands.setHover(null)}
        onClick={handleSourceClick}
      >
        <boxGeometry args={[1.35, 1.05, 1.05]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Aim drag target over collimator & emitter slide */}
      <mesh
        position={[(SOURCE_POS[0] + COLLIMATOR_X) / 2 + 0.55, AXIS_Y, 0]}
        onPointerOver={() => hands.setHover('aim')}
        onPointerOut={() => hands.setHover(null)}
        onPointerDown={handleAimDown}
      >
        <boxGeometry args={[1.2, 1.35, 1.25]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Gold foil / magnifying lens toggle target */}
      <mesh
        position={[FOIL_X, AXIS_Y, 0]}
        onPointerOver={() => hands.setHover('foil')}
        onPointerOut={() => hands.setHover(null)}
        onClick={handleFoilClick}
      >
        <boxGeometry args={[0.9, FOIL.height + 0.35, FOIL.width + 0.35]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
