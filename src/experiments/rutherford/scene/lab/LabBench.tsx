/**
 * Heavy circular dark slate and oiled walnut apparatus base plate resting flush on
 * `TABLE_Y = -0.45` with its top surface at `y = 0`. Features an inlaid engraved brass
 * degree ring (`0°`–`180°`), turned brass levelling feet, perimeter mounting screws, a
 * tiny brass Manchester nameplate, a coiled copper wire, and a leather lab notebook edge.
 */
import { useEffect, useMemo } from 'react';
import { StaticMerge } from '../../../../scene/StaticMerge';
import { MATERIALS } from '../../../../scene/look';
import { PLATE, TABLE_Y } from '../../layout';
import { DEGREE_RING, LAB_LAYOUT, PLATE_RIM } from './labLayout';
import {
  createDegreeRingTexture,
  createNameplateTexture,
  createSlateTexture,
  createWalnutTexture,
} from './labTextures';

const FOOT_COUNT = 6;
const SCREW_COUNT = 12;

/** Builds the circular Edwardian laboratory apparatus base plate and bench details. */
export function LabBench() {
  const textures = useMemo(() => ({
    slate: createSlateTexture(),
    walnut: createWalnutTexture(),
    degreeRing: createDegreeRingTexture(),
    nameplate: createNameplateTexture(),
  }), []);

  useEffect(() => () => {
    textures.slate.dispose();
    textures.walnut.dispose();
    textures.degreeRing.dispose();
    textures.nameplate.dispose();
  }, [textures]);

  const feet = useMemo(
    () => Array.from({ length: FOOT_COUNT }, (_, i) => {
      const a = (i / FOOT_COUNT) * Math.PI * 2 + Math.PI / 6;
      const r = PLATE.radius - 0.35;
      return [Math.cos(a) * r, TABLE_Y + PLATE_RIM.footHeight / 2, Math.sin(a) * r] as const;
    }),
    [],
  );

  const screws = useMemo(
    () => Array.from({ length: SCREW_COUNT }, (_, i) => {
      const a = (i / SCREW_COUNT) * Math.PI * 2 + Math.PI / 12;
      const r = PLATE.radius - 0.08;
      return [Math.cos(a) * r, PLATE.topY + 0.015, Math.sin(a) * r] as const;
    }),
    [],
  );

  return (
    <group name="rutherford-lab-bench">
      <StaticMerge>
        {/* Turned brass levelling feet resting flush on TABLE_Y */}
        {feet.map(([x, y, z], idx) => (
          <group key={idx} position={[x, y, z]}>
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.22, 0.28, PLATE_RIM.footHeight, 16]} />
              <meshStandardMaterial {...MATERIALS.brass} color={LAB_LAYOUT.materials.brassDark} roughness={0.38} />
            </mesh>
          </group>
        ))}

        {/* Oiled walnut bevelled outer collar seated cleanly below the slate top plane (no z-fighting!) */}
        <mesh position={[0, PLATE.topY - PLATE.height / 2 - 0.025, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[PLATE_RIM.outerRadius, PLATE_RIM.outerRadius + 0.14, PLATE.height + 0.01, 64]} />
          <meshStandardMaterial
            color="#ffffff"
            map={textures.walnut}
            roughness={0.44}
            metalness={0.0}
          />
        </mesh>

        {/* Dark slate circular apparatus bed with top flush at y = 0 */}
        <mesh position={[0, PLATE.topY - PLATE.height / 2, 0]} receiveShadow>
          <cylinderGeometry args={[PLATE.radius, PLATE.radius, PLATE.height, 64]} />
          <meshStandardMaterial
            color="#ffffff"
            map={textures.slate}
            roughness={0.78}
            metalness={0.06}
          />
        </mesh>

        {/* Raised thin brass lip framing the outer perimeter */}
        <mesh position={[0, PLATE.topY + 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <torusGeometry args={[PLATE.radius + 0.02, 0.045, 12, 72]} />
          <meshStandardMaterial {...MATERIALS.brass} roughness={0.28} />
        </mesh>

        {/* Perimeter brass mounting screws */}
        {screws.map(([x, y, z], idx) => (
          <mesh key={idx} position={[x, y, z]} castShadow receiveShadow>
            <cylinderGeometry args={[0.055, 0.06, 0.028, 12]} />
            <meshStandardMaterial {...MATERIALS.brass} roughness={0.26} />
          </mesh>
        ))}

        {/* Decorative coiled copper wire resting on the front-left corner of the table */}
        <group position={[-4.8, TABLE_Y + 0.035, 3.2]} rotation={[0, 0.45, 0]}>
          {[0, 0.055, 0.11].map((yOff, i) => (
            <mesh key={i} position={[0, yOff, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
              <torusGeometry args={[0.42 - i * 0.035, 0.024, 10, 28]} />
              <meshStandardMaterial color={LAB_LAYOUT.materials.copper} roughness={0.34} metalness={0.9} />
            </mesh>
          ))}
        </group>

        {/* Subtle leather Edwardian lab notebook resting on the wooden table at front-right */}
        <group position={[4.75, TABLE_Y + 0.08, 3.15]} rotation={[0, -0.32, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.65, 0.16, 1.2]} />
            <meshStandardMaterial color={LAB_LAYOUT.materials.leather} roughness={0.72} metalness={0.0} />
          </mesh>
          <mesh position={[0.06, 0, 0.04]} receiveShadow>
            <boxGeometry args={[1.56, 0.12, 1.14]} />
            <meshStandardMaterial color="#e8dcc0" roughness={0.92} metalness={0.0} />
          </mesh>
          {/* Thin brass fountain pen resting atop the notebook */}
          <mesh position={[0.15, 0.105, -0.18]} rotation={[0, 0.42, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.028, 0.022, 0.85, 10]} />
            <meshStandardMaterial {...MATERIALS.brass} roughness={0.25} />
          </mesh>
        </group>
      </StaticMerge>

      {/* Engraved brass degree ring lifted cleanly above the slate surface (no z-fighting!) */}
      <mesh position={[0, Math.max(DEGREE_RING.y, PLATE.topY + 0.008), 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[DEGREE_RING.innerRadius, DEGREE_RING.outerRadius, 96]} />
        <meshStandardMaterial
          color="#ffffff"
          map={textures.degreeRing}
          roughness={0.34}
          metalness={0.85}
          transparent
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Brass nameplate mounted along the front walnut rim facing the visitor */}
      <mesh position={[0, PLATE.topY - 0.11, PLATE_RIM.outerRadius + 0.085]} rotation={[-0.18, 0, 0]}>
        <planeGeometry args={[1.55, 0.36]} />
        <meshStandardMaterial
          color="#ffffff"
          map={textures.nameplate}
          roughness={0.32}
          metalness={0.82}
        />
      </mesh>
    </group>
  );
}
