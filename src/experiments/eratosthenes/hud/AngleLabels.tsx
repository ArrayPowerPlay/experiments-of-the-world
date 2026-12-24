/**
 * The angles as text beside the wedges in the scene. DOM text, moved by ref in every frame.
 * Sits closely beside the outer edge of each wedge (never covering it) and stays clamped inside
 * the free screen area so it never overlaps the header, tools, or open story panel.
 */
import { useEffect, useRef } from 'react';
import { insetsFor } from '../../../scene/camera/framing';
import { placeOnEarth, stickTop, thirdPlaceAt } from '../layout';
import { TOOLS_PX } from '../scene/camera/framing';
import { view } from '../scene/hands/hands';
import { screenFrames, toScreen } from '../scene/screen';
import { useEra } from '../state/labStore';
import { storyState } from '../state/storyState';
import { clampLabelPosition } from './placement';
import styles from './Tools.module.css';
import { useEraFormat } from './useEraFormat';
import { useShown } from './useShown';

/** Which wedge a label belongs to. */
type Wedge = 'alexandria' | 'third';

/** Distance down from the stick top where the angle label sits (mid-outer wedge, clear of buildings below). */
const WEDGE_LABEL_REACH = 1.55;
/** Extra perpendicular gap (pixels) between the outer edge of the wedge and the label box. */
const GAP_PX = 8;

/** One label. Screen readers read the same number on the tag of the city. */
function AngleLabel({ wedge }: { wedge: Wedge }) {
  const format = useEraFormat();
  const label = useRef<HTMLSpanElement>(null);
  const tenths = useShown(({ readings }) => Math.round((wedge === 'third' ? readings.thirdDeg : readings.alexandriaDeg) * 10));

  useEffect(() => screenFrames.subscribe((viewport) => {
    const el = label.current;
    if (!el) return;
    const place = wedge === 'third' ? thirdPlaceAt(view.third) : placeOnEarth(view.distanceStadia);
    const angleDeg = wedge === 'third' ? view.readings.thirdDeg : view.readings.alexandriaDeg;
    const [topX, topY, topZ] = stickTop(place);

    // Anchor along the outer ray side of the wedge so the label clearly belongs to it without sitting over it.
    const rayRad = place.tiltRad - (angleDeg * Math.PI) / 180;
    const anchorX = topX + Math.sin(rayRad) * WEDGE_LABEL_REACH;
    const anchorY = topY - Math.cos(rayRad) * WEDGE_LABEL_REACH;
    const at = toScreen(viewport, [anchorX, anchorY, topZ]);

    const box = { width: el.offsetWidth || 56, height: el.offsetHeight || 26 };
    const onLeft = angleDeg >= 0;
    const desired = {
      x: onLeft ? at.x - GAP_PX - box.width / 2 : at.x + GAP_PX + box.width / 2,
      y: at.y,
    };
    const insets = insetsFor({ width: viewport.width, height: viewport.height }, storyState.getState().open, TOOLS_PX);
    const clamped = clampLabelPosition(desired, box, { width: viewport.width, height: viewport.height }, insets, 6);
    el.style.transform = `translate(${clamped.x.toFixed(1)}px, ${clamped.y.toFixed(1)}px) translate(-50%, -50%)`;
  }), [wedge]);

  return (
    <span ref={label} className={styles.label} data-wedge={wedge} aria-hidden="true">
      {format.angle(tenths / 10)}
    </span>
  );
}

/** Alexandria's angle, and the third city's when it is there. */
export function AngleLabels() {
  const third = useEra((state) => state.third);
  return (
    <>
      <AngleLabel wedge="alexandria" />
      {third && <AngleLabel wedge="third" />}
    </>
  );
}
