/** Draws its children, which must never move or change, with as few draw calls as possible (see mergeStatic). */
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import type { Group } from 'three';
import { mergeStatic } from './mergeStatic';

/** Wrap this around the still part of a scene. Light, glass and moving things inside keep working but are not joined. */
export function StaticMerge({ children }: { children: ReactNode }) {
  const source = useRef<Group>(null);
  const joined = useRef<Group>(null);
  useLayoutEffect(() => {
    const [from, to] = [source.current, joined.current];
    if (!from || !to) return;
    const { meshes, undo } = mergeStatic(from);
    to.add(...meshes);
    return () => { to.remove(...meshes); undo(); };
  }, []);
  return (
    <>
      <group ref={source}>{children}</group>
      <group ref={joined} />
    </>
  );
}
