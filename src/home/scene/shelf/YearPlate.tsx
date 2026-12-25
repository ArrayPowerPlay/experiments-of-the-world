/**
 * Brass nameplate mounted on the front edge of the long walnut table for one stop.
 * Shows the stop's year in the current language (EN or VI) engraved in the font of the site, between corner rivets.
 */
import { useEffect, useMemo } from 'react';
import { useI18n } from '../../../i18n';
import { MATERIALS, PALETTE } from '../../../scene/look';
import type { Stop } from '../../catalogue';
import { LONG_TABLE, YEAR_PLATE } from './shelfLayout';
import { createYearPlateTextures } from './yearPlateTexture';

export interface YearPlateProps {
  /** The catalogue stop whose year is engraved on this plate. */
  stop: Stop;
}

/** Positions of the four small brass corner rivets, in local plate coordinates. */
const RIVETS: readonly (readonly [number, number])[] = [
  [-YEAR_PLATE.width * 0.44, YEAR_PLATE.height * 0.3],
  [YEAR_PLATE.width * 0.44, YEAR_PLATE.height * 0.3],
  [-YEAR_PLATE.width * 0.44, -YEAR_PLATE.height * 0.3],
  [YEAR_PLATE.width * 0.44, -YEAR_PLATE.height * 0.3],
];

/**
 * Renders a brass year plate at x = 0 on the front edge of the table.
 * Place it inside a group translated to `[stopX(index), 0, 0]` to line it up with its diorama.
 */
export function YearPlate({ stop }: YearPlateProps) {
  const { language } = useI18n();
  const label = stop.when[language];
  const textures = useMemo(() => createYearPlateTextures(), []);

  useEffect(() => {
    void textures.write(label);
  }, [textures, label]);

  useEffect(() => () => textures.dispose(), [textures]);

  const y = LONG_TABLE.topY - LONG_TABLE.thickness * 0.42;
  const z = LONG_TABLE.frontZ + 0.14;

  return (
    <group name={`year-plate-${stop.id}`} position={[0, y, z]} rotation={[YEAR_PLATE.tiltRad, 0, 0]}>
      {/* Dark walnut backing lip holding the brass plaque proud of the table edge. */}
      <mesh position={[0, 0, -YEAR_PLATE.thickness * 0.8]} castShadow receiveShadow>
        <boxGeometry args={[YEAR_PLATE.width + 0.24, YEAR_PLATE.height + 0.16, YEAR_PLATE.thickness * 1.4]} />
        <meshStandardMaterial color={PALETTE.walnutDark} roughness={0.55} metalness={0} />
      </mesh>

      {/* Bevelled brass plate face with engraved year texture. */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[YEAR_PLATE.width, YEAR_PLATE.height, YEAR_PLATE.thickness]} />
        <meshStandardMaterial
          {...MATERIALS.brass}
          color="#f4e6c2"
          metalness={0.82}
          roughness={0.34}
          map={textures.map}
          bumpMap={textures.bumpMap}
          bumpScale={0.018}
        />
      </mesh>

      {/* Four tiny dome-head brass corner rivets. */}
      {RIVETS.map(([rx, ry], i) => (
        <mesh key={i} position={[rx, ry, YEAR_PLATE.thickness * 0.56]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.055, 0.05, 10]} />
          <meshStandardMaterial {...MATERIALS.brass} metalness={0.95} roughness={0.26} />
        </mesh>
      ))}
    </group>
  );
}
