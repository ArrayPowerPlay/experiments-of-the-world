/**
 * Tactile 1801 oiled walnut and brass optical bench diorama for Thomas Young's double-slit experiment.
 *
 * Includes:
 * - Chamfered walnut plinth resting on four turned brass levelling feet flush with `TABLE_Y`.
 * - Recessed matte dark slate ripple bed between `SLIT_X` and `SCREEN_X` (top exactly at `BENCH.bedY = 0.36`)
 *   with brass corner brackets and a low bevelled walnut surround.
 * - Twin machined brass optical rails from `SOURCE_X - 0.8` to `SCREEN_X + 0.5` at `z = ±BENCH.railHalfZ`,
 *   with tie clamps and an engraved brass millimetre scale along the front (`+z`) rail shoulder.
 * - Quiet workshop props behind the optical axis (`z < -2.1`): closed leather field notebook,
 *   spare brass aperture ring on baize, and a small pocket compass.
 *
 * All static geometry is merged via `StaticMerge` to keep draw calls low.
 */
import { useEffect, useMemo } from 'react';
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  MeshStandardMaterial,
  Shape,
  TorusGeometry,
  Vector2,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { StaticMerge } from '../../../../scene/StaticMerge';
import { BENCH_LAYOUT } from './benchLayout';
import { createBenchTextures, disposeBenchTextures } from './benchTextures';

/** Builds the profile of a turned brass levelling foot from `y = 0` (`TABLE_Y`) up to `y = height`. */
function buildFootGeometry(height: number, padR: number, neckR: number): LatheGeometry {
  const pts = [
    new Vector2(0.001, 0),
    new Vector2(padR * 0.94, 0),
    new Vector2(padR, height * 0.12),
    new Vector2(padR * 0.92, height * 0.24),
    new Vector2(padR * 0.72, height * 0.32),
    new Vector2(neckR * 1.38, height * 0.44),
    new Vector2(neckR, height * 0.52),
    new Vector2(neckR * 1.08, height * 0.72),
    new Vector2(padR * 0.68, height * 0.86),
    new Vector2(padR * 0.74, height),
    new Vector2(0.001, height),
  ];
  const geo = new LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a flat brass ring (annulus) extruded vertically for the spare aperture ring prop. */
function buildRingGeometry(outerR: number, innerR: number, height: number): ExtrudeGeometry {
  const shape = new Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new Shape();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    curveSegments: 32,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Renders the complete static 1801 walnut-and-brass optical bench diorama. */
export function OpticalBench() {
  const textures = useMemo(() => createBenchTextures(), []);

  const assets = useMemo(() => {
    const L = BENCH_LAYOUT;

    const walnutMat = new MeshStandardMaterial({
      color: '#ffffff',
      map: textures.walnutMap,
      roughnessMap: textures.walnutRoughnessMap,
      roughness: 0.62,
      metalness: L.materials.walnut.metalness,
    });

    const walnutDarkMat = new MeshStandardMaterial({
      color: L.colors.walnutDark,
      roughness: 0.48,
      metalness: 0,
    });

    const brassMat = new MeshStandardMaterial({
      color: L.colors.brass,
      roughness: L.materials.brass.roughness,
      metalness: L.materials.brass.metalness,
    });

    const brassAgedMat = new MeshStandardMaterial({
      color: L.colors.brassDark,
      roughness: 0.44,
      metalness: 0.92,
    });

    const slateMat = new MeshStandardMaterial({
      color: '#ffffff',
      map: textures.slateMap,
      bumpMap: textures.slateBumpMap,
      bumpScale: 0.012,
      roughness: 0.88,
      metalness: 0.04,
    });

    const rulerMat = new MeshStandardMaterial({
      color: '#ffffff',
      map: textures.rulerMap,
      bumpMap: textures.rulerBumpMap,
      bumpScale: 0.008,
      roughness: 0.36,
      metalness: 0.86,
    });

    const leatherMat = new MeshStandardMaterial({
      color: L.colors.leather,
      roughness: 0.78,
      metalness: 0.02,
    });

    const paperEdgeMat = new MeshStandardMaterial({
      color: L.colors.paperEdge,
      roughness: L.materials.paper.roughness,
      metalness: 0,
    });

    const baizeMat = new MeshStandardMaterial({
      color: L.colors.baize,
      roughness: 0.96,
      metalness: 0,
    });

    const plinthGeo = new RoundedBoxGeometry(
      L.plinth.width,
      L.plinth.height,
      L.plinth.depth,
      4,
      L.plinth.bevel,
    );
    const skirtGeo = new RoundedBoxGeometry(
      L.plinth.width - L.plinth.skirtInset * 2,
      L.plinth.skirtHeight,
      L.plinth.depth - L.plinth.skirtInset * 2,
      2,
      0.015,
    );
    const footGeo = buildFootGeometry(L.feet.height, L.feet.padRadius, L.feet.neckRadius);

    const railDeckGeo = new RoundedBoxGeometry(
      L.deck.xEnd - L.deck.xStart,
      L.deck.topY - L.deck.bottomY,
      L.deck.railWidth,
      2,
      0.02,
    );
    const railBarGeo = new RoundedBoxGeometry(
      L.rails.length,
      L.rails.height,
      L.rails.width,
      3,
      0.018,
    );
    const railLipGeo = new BoxGeometry(L.rails.length - 0.04, 0.028, 0.045);
    const railClampGeo = new RoundedBoxGeometry(0.16, 0.085, 0.3, 2, 0.012);
    const clampBoltGeo = new CylinderGeometry(0.024, 0.024, 0.032, 12);

    const rulerBarGeo = new RoundedBoxGeometry(
      L.ruler.length,
      L.ruler.thickness,
      L.ruler.width,
      2,
      0.008,
    );

    const slateBaseGeo = new BoxGeometry(L.slateBed.length, L.slateBed.thickness, L.slateBed.width);
    const slateSubframeGeo = new RoundedBoxGeometry(
      L.slateBed.length + 0.06,
      L.slateBed.topY - L.slateBed.thickness - L.plinth.topY,
      L.slateBed.width + 0.06,
      2,
      0.015,
    );
    const sourceDeckGeo = new RoundedBoxGeometry(
      L.sourceDeck.length,
      L.sourceDeck.topY - L.sourceDeck.bottomY,
      L.sourceDeck.width,
      3,
      0.022,
    );
    const bedSideTrimGeo = new RoundedBoxGeometry(
      L.slateBed.length + 0.22,
      L.slateBed.frameRimTopY - L.plinth.topY,
      0.16,
      2,
      0.018,
    );
    const bedEndTrimGeo = new RoundedBoxGeometry(
      0.12,
      L.slateBed.frameRimTopY - L.slateBed.topY + 0.08,
      L.slateBed.width + 0.08,
      2,
      0.016,
    );
    const cornerBracketGeo = new RoundedBoxGeometry(0.24, 0.026, 0.24, 2, 0.008);
    const rivetGeo = new CylinderGeometry(0.018, 0.018, 0.022, 10);

    // Subtle decorative workshop props behind the optical axis (z < -2.1).
    const notebookCoverGeo = new RoundedBoxGeometry(
      L.props.notebook.width,
      0.022,
      L.props.notebook.depth,
      2,
      0.008,
    );
    const notebookPagesGeo = new BoxGeometry(
      L.props.notebook.width - 0.05,
      L.props.notebook.height - 0.044,
      L.props.notebook.depth - 0.05,
    );
    const notebookClaspGeo = new RoundedBoxGeometry(0.11, 0.055, 0.05, 2, 0.008);
    const baizePadGeo = new CylinderGeometry(L.props.apertureRing.outerR + 0.06, L.props.apertureRing.outerR + 0.07, 0.016, 32);
    const apertureRingGeo = buildRingGeometry(
      L.props.apertureRing.outerR,
      L.props.apertureRing.innerR,
      L.props.apertureRing.height,
    );
    const compassBodyGeo = new CylinderGeometry(L.props.compass.radius, L.props.compass.radius * 1.04, L.props.compass.height, 28);
    const compassRimGeo = new TorusGeometry(L.props.compass.radius * 0.92, 0.02, 12, 32);
    const compassDialGeo = new CylinderGeometry(L.props.compass.radius * 0.85, L.props.compass.radius * 0.85, 0.008, 24);
    const compassNeedleGeo = new BoxGeometry(L.props.compass.radius * 1.25, 0.01, 0.026);

    const endPlateGeo = new RoundedBoxGeometry(0.14, L.rails.height + 0.08, L.rails.halfZ * 2 + 0.36, 2, 0.02);

    return {
      materials: {
        walnutMat,
        walnutDarkMat,
        brassMat,
        brassAgedMat,
        slateMat,
        rulerMat,
        leatherMat,
        paperEdgeMat,
        baizeMat,
      },
      geometries: {
        plinthGeo,
        skirtGeo,
        footGeo,
        railDeckGeo,
        railBarGeo,
        railLipGeo,
        railClampGeo,
        clampBoltGeo,
        rulerBarGeo,
        slateBaseGeo,
        slateSubframeGeo,
        sourceDeckGeo,
        bedSideTrimGeo,
        bedEndTrimGeo,
        cornerBracketGeo,
        rivetGeo,
        notebookCoverGeo,
        notebookPagesGeo,
        notebookClaspGeo,
        baizePadGeo,
        apertureRingGeo,
        compassBodyGeo,
        compassRimGeo,
        compassDialGeo,
        compassNeedleGeo,
        endPlateGeo,
      },
    };
  }, [textures]);

  useEffect(() => {
    return () => {
      Object.values(assets.geometries).forEach((geo) => geo.dispose());
      Object.values(assets.materials).forEach((mat) => mat.dispose());
      disposeBenchTextures(textures);
    };
  }, [assets, textures]);

  const L = BENCH_LAYOUT;
  const { geometries: G, materials: M } = assets;
  const railDeckCenterX = (L.deck.xStart + L.deck.xEnd) * 0.5;
  const railDeckCenterY = (L.deck.bottomY + L.deck.topY) * 0.5;
  const railCenterY = (L.rails.bottomY + L.rails.topY) * 0.5;
  const slateSubCenterY = (L.plinth.topY + (L.slateBed.topY - L.slateBed.thickness)) * 0.5;

  const cornerPositions: readonly (readonly [number, number])[] = [
    [L.slateBed.xStart + 0.14, -L.slateBed.halfZ + 0.14],
    [L.slateBed.xStart + 0.14, L.slateBed.halfZ - 0.14],
    [L.slateBed.xEnd - 0.14, -L.slateBed.halfZ + 0.14],
    [L.slateBed.xEnd - 0.14, L.slateBed.halfZ - 0.14],
  ];

  return (
    <StaticMerge>
      <group name="young-optical-bench">
        {/* Main oiled walnut plinth resting on the brass feet, top exactly at y = 0. */}
        <mesh
          name="bench-plinth"
          geometry={G.plinthGeo}
          material={M.walnutMat}
          position={[L.plinth.centerX, (L.plinth.bottomY + L.plinth.topY) * 0.5, L.plinth.centerZ]}
          castShadow
          receiveShadow
        />
        <mesh
          name="bench-plinth-skirt"
          geometry={G.skirtGeo}
          material={M.walnutDarkMat}
          position={[L.plinth.centerX, L.plinth.bottomY - L.plinth.skirtHeight * 0.5 + 0.015, L.plinth.centerZ]}
          castShadow
          receiveShadow
        />

        {/* Four turned brass levelling feet seated flush on TABLE_Y = -0.45. */}
        {L.feet.positions.map(([fx, fz], idx) => (
          <mesh
            key={`foot-${idx}`}
            name={`bench-foot-${idx}`}
            geometry={G.footGeo}
            material={M.brassMat}
            position={[fx, L.feet.bottomY, fz]}
            castShadow
            receiveShadow
          />
        ))}

        {/* Raised walnut deck supporting the left optical source bay (top flush at bedY = 0.36). */}
        <mesh
          name="bench-source-deck"
          geometry={G.sourceDeckGeo}
          material={M.walnutMat}
          position={[L.sourceDeck.centerX, (L.sourceDeck.bottomY + L.sourceDeck.topY) * 0.5, 0]}
          castShadow
          receiveShadow
        />

        {/* Recessed matte dark slate ripple bed between SLIT_X and SCREEN_X (top exactly at BENCH.bedY = 0.36). */}
        <mesh
          name="bench-slate-subframe"
          geometry={G.slateSubframeGeo}
          material={M.walnutDarkMat}
          position={[L.slateBed.centerX, slateSubCenterY, 0]}
          castShadow
          receiveShadow
        />
        <mesh
          name="bench-slate-bed"
          geometry={G.slateBaseGeo}
          material={M.slateMat}
          position={[L.slateBed.centerX, L.slateBed.topY - L.slateBed.thickness * 0.5, 0]}
          receiveShadow
        />

        {/* Low bevelled walnut surround framing the back and front edges of the slate bed (kept clear of optical waves). */}
        <mesh
          name="bench-bed-trim-back"
          geometry={G.bedSideTrimGeo}
          material={M.walnutMat}
          position={[L.slateBed.centerX, (L.plinth.topY + L.slateBed.frameRimTopY) * 0.5, -L.slateBed.frameOuterHalfZ]}
          castShadow
          receiveShadow
        />
        <mesh
          name="bench-bed-trim-end-left"
          geometry={G.bedEndTrimGeo}
          material={M.walnutDarkMat}
          position={[L.slateBed.xStart - 0.05, L.slateBed.topY - 0.02, 0]}
          castShadow
          receiveShadow
        />

        {/* Neat brass corner brackets with rivets anchoring the slate ripple bed. */}
        {cornerPositions.map(([cx, cz], idx) => (
          <group key={`corner-${idx}`} position={[cx, L.slateBed.topY + 0.008, cz]}>
            <mesh geometry={G.cornerBracketGeo} material={M.brassMat} castShadow receiveShadow />
            <mesh geometry={G.rivetGeo} material={M.brassAgedMat} position={[0, 0.012, 0]} castShadow />
          </group>
        ))}

        {/* Twin machined brass optical rails and supporting walnut sleepers at z = ±BENCH.railHalfZ. */}
        {([-1, 1] as const).map((side) => {
          const z = side * L.rails.halfZ;
          return (
            <group key={`rail-side-${side}`}>
              <mesh
                geometry={G.railDeckGeo}
                material={M.walnutDarkMat}
                position={[railDeckCenterX, railDeckCenterY, z]}
                castShadow
                receiveShadow
              />
              <mesh
                geometry={G.railBarGeo}
                material={M.brassMat}
                position={[L.rails.centerX, railCenterY, z]}
                castShadow
                receiveShadow
              />
              {/* Fine stepped top guide lip on the outer edge of each rail. */}
              <mesh
                geometry={G.railLipGeo}
                material={M.brassAgedMat}
                position={[L.rails.centerX, L.rails.topY - 0.02, z + side * (L.rails.width * 0.48)]}
                castShadow
              />
              {L.rails.clampPositionsX.map((cx, cIdx) => (
                <group key={`clamp-${side}-${cIdx}`} position={[cx, L.deck.topY + 0.04, z + side * 0.09]}>
                  <mesh geometry={G.railClampGeo} material={M.brassAgedMat} castShadow receiveShadow />
                  <mesh
                    geometry={G.clampBoltGeo}
                    material={M.brassMat}
                    position={[0, 0.048, side * 0.06]}
                    castShadow
                  />
                </group>
              ))}
            </group>
          );
        })}

        {/* Rear end stop tying the twin rails together behind the light source. */}
        <mesh
          name="bench-rail-endstop"
          geometry={G.endPlateGeo}
          material={M.walnutDarkMat}
          position={[L.rails.xStart - 0.05, L.rails.topY - 0.08, 0]}
          castShadow
          receiveShadow
        />

        {/* Engraved brass millimetre scale along the front rail shoulder (+z), angled gently toward the viewer. */}
        <mesh
          name="bench-brass-ruler"
          geometry={G.rulerBarGeo}
          material={M.rulerMat}
          position={[L.ruler.centerX, L.ruler.y, L.ruler.z]}
          rotation={[L.ruler.tiltX, 0, 0]}
          castShadow
          receiveShadow
        />

        {/* Quiet workshop props resting flush on the back edge of the walnut plinth (z < -2.1). */}
        <group
          name="prop-field-notebook"
          position={[L.props.notebook.x, L.plinth.topY, L.props.notebook.z]}
          rotation={[0, L.props.notebook.rotY, 0]}
        >
          <mesh geometry={G.notebookCoverGeo} material={M.leatherMat} position={[0, 0.011, 0]} castShadow receiveShadow />
          <mesh
            geometry={G.notebookPagesGeo}
            material={M.paperEdgeMat}
            position={[0.01, L.props.notebook.height * 0.5, 0]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={G.notebookCoverGeo}
            material={M.leatherMat}
            position={[0, L.props.notebook.height - 0.011, 0]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={G.notebookClaspGeo}
            material={M.brassMat}
            position={[0, L.props.notebook.height * 0.5, L.props.notebook.depth * 0.5 + 0.005]}
            castShadow
          />
        </group>

        <group name="prop-aperture-ring" position={[L.props.apertureRing.x, L.plinth.topY, L.props.apertureRing.z]}>
          <mesh geometry={G.baizePadGeo} material={M.baizeMat} position={[0, 0.008, 0]} receiveShadow />
          <mesh geometry={G.apertureRingGeo} material={M.brassMat} position={[0, 0.016, 0]} castShadow receiveShadow />
        </group>

        <group name="prop-pocket-compass" position={[L.props.compass.x, L.plinth.topY, L.props.compass.z]}>
          <mesh
            geometry={G.compassBodyGeo}
            material={M.brassAgedMat}
            position={[0, L.props.compass.height * 0.5, 0]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={G.compassRimGeo}
            material={M.brassMat}
            position={[0, L.props.compass.height, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          />
          <mesh
            geometry={G.compassDialGeo}
            material={M.paperEdgeMat}
            position={[0, L.props.compass.height + 0.002, 0]}
            receiveShadow
          />
          <mesh
            geometry={G.compassNeedleGeo}
            material={M.walnutDarkMat}
            position={[0, L.props.compass.height + 0.01, 0]}
            rotation={[0, 0.65, 0]}
          />
        </group>
      </group>
    </StaticMerge>
  );
}
