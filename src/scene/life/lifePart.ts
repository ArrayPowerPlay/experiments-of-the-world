/**
 * The small contract every living thing in the diorama follows: it owns one Three.js object, may update it each frame,
 * and frees everything it made. Life.tsx only has to collect the parts.
 */
import type { Camera, Object3D } from 'three';

/** What a part gets each frame. `time` is real elapsed seconds, never lab time. */
export interface LifeFrame {
  time: number;
  camera: Camera;
}

/** One living part of the scene. */
export interface LifePart {
  readonly object: Object3D;
  /** Moves the part to `frame.time`. Must not allocate. */
  update?(frame: LifeFrame): void;
  /** Frees geometries, materials and textures. */
  dispose(): void;
}
