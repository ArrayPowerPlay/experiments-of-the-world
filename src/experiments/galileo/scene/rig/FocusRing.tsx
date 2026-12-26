/**
 * The keyboard focus, shown in the scene: a ring around the object, rope or carriage whose (invisible) button has the
 * focus. Dark and light together, so it stands out against sky, stone and grass alike. Never shown for the mouse.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace } from 'three';
import { PALETTE } from '../../../../scene/look';
import { LANE_X, MAST } from '../../layout';
import { objectOf } from '../../physics';
import { labStore } from '../../state/labStore';
import type { Lane } from '../../types';
import { rigFocus, rigView, ropeLength, ropeTopY } from './rigCore';

const SIZE_PX = 256;

/** Paints the two-tone ring. */
function ringTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE_PX;
  const paint = canvas.getContext('2d');
  if (paint) {
    for (const [color, width] of [[PALETTE.walnutDark, 30], [PALETTE.highlight, 15]] as const) {
      paint.strokeStyle = color;
      paint.lineWidth = width;
      paint.beginPath();
      paint.arc(SIZE_PX / 2, SIZE_PX / 2, SIZE_PX / 2 - 18, 0, Math.PI * 2);
      paint.stroke();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The ring sprite and how it finds its target. */
class Ring {
  readonly sprite = new Sprite(new SpriteMaterial({ map: ringTexture(), transparent: true, depthTest: false, toneMapped: false }));

  /** Starts hidden, drawn after the scene. */
  constructor() {
    this.sprite.renderOrder = 900;
    this.sprite.visible = false;
  }

  /** Puts the ring around the focused target. */
  update(): void {
    const target = rigFocus.keyboard;
    this.sprite.visible = target !== null;
    if (target === null) return;
    if (target === 'beam') {
      this.place(MAST.x + 0.2, rigView.beamY, 0, 0.62);
      return;
    }
    const lane: Lane = target.endsWith('0') ? 0 : 1;
    const body = rigView.bodies[lane];
    if (target.startsWith('object')) {
      const labBody = labStore.getState().bodies[lane];
      this.place(body.x, body.y, body.z, Math.max(0.36, objectOf(labBody).displayRadius * 1.35) + (labBody.objectId === 'feather' ? 0.2 * labBody.tuning.size : 0));
    } else {
      this.place(LANE_X[lane], ropeTopY(lane) - ropeLength(lane) * 0.55, 0, 0.36);
    }
  }

  /** Moves the ring. */
  private place(x: number, y: number, z: number, radius: number): void {
    this.sprite.position.set(x, y, z);
    this.sprite.scale.setScalar(radius * 2);
  }

  /** Frees everything on the graphics card. */
  dispose(): void {
    this.sprite.material.map?.dispose();
    this.sprite.material.dispose();
  }
}

/** Ring around the target that has the keyboard focus. */
export function FocusRing() {
  const ring = useMemo(() => new Ring(), []);
  useEffect(() => () => ring.dispose(), [ring]);
  useFrame(() => ring.update());
  return <primitive object={ring.sprite} dispose={null} />;
}
