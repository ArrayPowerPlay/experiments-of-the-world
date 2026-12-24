/**
 * Lets the rig stop the orbit camera while the visitor handles a rope, an object or the beam.
 * Several reasons can hold the lock at once; the camera is free again when all of them are gone.
 * Works from anywhere, also outside React. CameraRig listens, so a lock acts at once and not only in the next frame.
 */

const reasons = new Set<string>();
const listeners = new Set<() => void>();

/** Shared camera lock. Locking or unlocking twice with the same reason is harmless. */
export const cameraControl = {
  /** Stops visitor camera movement until the same reason is unlocked. */
  lock(reason: string): void {
    reasons.add(reason);
    listeners.forEach((listener) => listener());
  },
  /** Gives up one reason for the lock. */
  unlock(reason: string): void {
    reasons.delete(reason);
    listeners.forEach((listener) => listener());
  },
  /** True while at least one reason holds the lock. */
  isLocked(): boolean {
    return reasons.size > 0;
  },
  /** Calls `listener` after every lock or unlock; returns the unsubscribe function. */
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
