/** Height scale painted on the mast: a tick for every metre and a small number plate every five metres. */
import { useEffect, useMemo } from 'react';
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, MeshStandardMaterial, SRGBColorSpace } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { HEIGHT_MAX_M, MAST, metresToUnits } from '../../layout';
import { MAST_WIDTH } from './rigGeometry';

/** Heights with a number plate, metres. */
const LABELS: readonly number[] = Array.from({ length: 10 }, (_, i) => (i + 1) * 5);
/** Pixels of one plate in the shared picture. */
const CELL = { width: 160, height: 128 };
/** Size of a plate, scene units. */
const PLATE = { width: 0.31, height: 0.248, depth: 0.024 };

/** Paints all number plates below each other, plus one plain dark cell for the ticks. */
function paintPlates(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = CELL.width;
  canvas.height = CELL.height * (LABELS.length + 1);
  const paint = canvas.getContext('2d');
  if (paint) {
    paint.textAlign = 'center';
    paint.textBaseline = 'middle';
    LABELS.forEach((label, row) => {
      const y = row * CELL.height;
      paint.fillStyle = PALETTE.paper;
      paint.fillRect(0, y, CELL.width, CELL.height);
      paint.strokeStyle = PALETTE.woodDark;
      paint.lineWidth = 5;
      paint.strokeRect(9, y + 9, CELL.width - 18, CELL.height - 18);
      paint.fillStyle = PALETTE.walnutDark;
      paint.font = `700 ${CELL.height * 0.8}px "Alegreya Sans", Georgia, serif`;
      paint.fillText(String(label), CELL.width / 2, y + CELL.height * 0.55, CELL.width - 26);
    });
    paint.fillStyle = PALETTE.walnutDark;
    paint.fillRect(0, LABELS.length * CELL.height, CELL.width, CELL.height);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Gives every vertex of a small box the texture place of picture cell `row`. */
function mapToCell(geometry: BufferGeometry, row: number, width: number, height: number): BufferGeometry {
  const position = geometry.getAttribute('position');
  const cells = LABELS.length + 1;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    uv[i * 2] = position.getX(i) / width + 0.5;
    uv[i * 2 + 1] = 1 - (row + 0.5 - position.getY(i) / height) / cells;
  }
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return geometry;
}

/** All plates and ticks as one mesh. A mark belongs to the height of its middle line. */
function buildMarks(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const front = MAST.z + MAST_WIDTH / 2;
  LABELS.forEach((label, row) => {
    const plate = new RoundedBoxGeometry(PLATE.width, PLATE.height, PLATE.depth, 2, 0.01);
    parts.push(mapToCell(plate, row, PLATE.width, PLATE.height).translate(MAST.x, metresToUnits(label), front));
  });
  for (let metre = 1; metre <= HEIGHT_MAX_M + 5; metre++) {
    if (metre % 5 === 0) continue;
    const tick = new RoundedBoxGeometry(0.1, 0.018, 0.012, 1, 0.004);
    parts.push(mapToCell(tick, LABELS.length, 1, 1).translate(MAST.x + MAST_WIDTH / 2 - 0.06, metresToUnits(metre), front));
  }
  const marks = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return marks;
}

/** The painted scale on the front of the mast. */
export function HeightMarks() {
  const { geometry, material } = useMemo(() => {
    const map = paintPlates();
    return { geometry: buildMarks(), material: new MeshStandardMaterial({ ...MATERIALS.paper, color: '#ffffff', map }) };
  }, []);
  useEffect(() => () => {
    geometry.dispose();
    material.map?.dispose();
    material.dispose();
  }, [geometry, material]);
  return <mesh geometry={geometry} material={material} receiveShadow />;
}
