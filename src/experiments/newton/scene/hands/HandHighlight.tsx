/**
 * Gentle warm glow halos around the first prism and the hole board when hovered, focused by
 * keyboard, or actively dragged. Keeps interaction readable without altering prism geometry files.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { AdditiveBlending, type Group, type MeshBasicMaterial } from 'three';
import { BOARD, PRISM } from '../../layout';
import { boardHoleY, prismPose, shownSetup } from '../../physics';
import { view } from './hands';

/** Renders subtle golden halos responding smoothly to hover, focus, and drag glow levels. */
export function HandHighlight() {
  const prismGroupRef = useRef<Group>(null);
  const prismRingMatRef = useRef<MeshBasicMaterial>(null);
  const boardGroupRef = useRef<Group>(null);
  const boardRingMatRef = useRef<MeshBasicMaterial>(null);

  useFrame(() => {
    const pGlow = view.glow.prism;
    if (prismGroupRef.current && prismRingMatRef.current) {
      prismGroupRef.current.visible = pGlow > 0.01;
      if (prismGroupRef.current.visible) {
        const pose = prismPose({ glass: shownSetup.glass, prismTurnDeg: shownSetup.turnDeg });
        prismGroupRef.current.position.set(pose.x, pose.y, PRISM.length * 0.52);
        prismGroupRef.current.rotation.z = (pose.angleDeg * Math.PI) / 180;
        prismRingMatRef.current.opacity = pGlow * 0.28;
      }
    }

    const bGlow = view.glow.board * shownSetup.board;
    if (boardGroupRef.current && boardRingMatRef.current) {
      boardGroupRef.current.visible = bGlow > 0.01;
      if (boardGroupRef.current.visible) {
        const holeY = boardHoleY({
          glass: shownSetup.glass,
          prismTurnDeg: shownSetup.turnDeg,
          boardNm: shownSetup.boardNm,
        });
        boardGroupRef.current.position.set(BOARD.x, holeY, 0);
        boardRingMatRef.current.opacity = bGlow * 0.36;
      }
    }
  });

  const ringRadius = PRISM.side / Math.sqrt(3) + 0.14;

  return (
    <group name="hand-highlights">
      <group ref={prismGroupRef} visible={false}>
        <mesh>
          <ringGeometry args={[ringRadius - 0.045, ringRadius + 0.03, 36]} />
          <meshBasicMaterial
            ref={prismRingMatRef}
            color="#ffe5a6"
            transparent
            opacity={0}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      <group ref={boardGroupRef} visible={false}>
        <mesh rotation={[0, -Math.PI / 2, 0]} position={[-0.06, 0, 0]}>
          <ringGeometry args={[BOARD.holeRadius + 0.04, BOARD.holeRadius + 0.13, 32]} />
          <meshBasicMaterial
            ref={boardRingMatRef}
            color="#ffe5a6"
            transparent
            opacity={0}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}
