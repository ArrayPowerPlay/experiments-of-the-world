/**
 * Dragging the sheet by its top edge. The paper follows the finger exactly, without React state in between; when the
 * finger leaves, the sheet settles open or folded with the CSS transition. A press without movement stays a click.
 */
import { useRef, type MouseEvent, type PointerEvent, type RefObject } from 'react';

/** Movement that turns a press into a drag, pixels. */
const DRAG_START_PX = 6;
/** A flick faster than this decides the direction by itself, pixels per millisecond. */
const FLICK_PX_PER_MS = 0.35;
/** A finger that rested this long before leaving did not flick. */
const REST_MS = 90;

/** One press on the top edge, from down to up. */
interface Press {
  pointerId: number;
  startY: number;
  /** How far the sheet was pushed down when the press began, pixels. */
  startOffset: number;
  /** Distance between open and folded, pixels. */
  travel: number;
  offset: number;
  lastY: number;
  lastAt: number;
  /** Downwards is positive, pixels per millisecond. */
  velocity: number;
  dragging: boolean;
}

/** What the hook needs to know about the sheet. */
interface SheetDragOptions {
  /** The moving paper. Its lower edge meets the lower edge of its offset parent when open. */
  sheet: RefObject<HTMLElement | null>;
  /** False for the panel on wide windows, which is not dragged. */
  enabled: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Decides where a released sheet belongs: a flick wins, otherwise the nearer end. */
export function settlesOpen(offset: number, travel: number, velocity: number): boolean {
  if (Math.abs(velocity) > FLICK_PX_PER_MS) return velocity < 0;
  return offset < travel / 2;
}

/** Returns the handlers for the top edge of the sheet. */
export function useSheetDrag({ sheet, enabled, open, onOpenChange }: SheetDragOptions) {
  const press = useRef<Press | null>(null);
  /** True between the end of a drag and the click that browsers send after it. */
  const swallowClick = useRef(false);

  /** Hands the sheet back to CSS, which moves it from here to its place. */
  const release = () => {
    const element = sheet.current;
    press.current = null;
    if (!element) return;
    element.removeAttribute('data-dragging');
    element.style.removeProperty('transform');
  };

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      const element = sheet.current;
      if (!enabled || !element || press.current || event.button !== 0) return;
      const floor = element.offsetParent?.getBoundingClientRect().bottom ?? window.innerHeight;
      const travel = element.offsetHeight - event.currentTarget.offsetHeight;
      // Measured, not assumed: the sheet may be caught while it is still settling.
      const startOffset = Math.min(travel, Math.max(0, element.getBoundingClientRect().bottom - floor));
      press.current = {
        pointerId: event.pointerId,
        startY: event.clientY,
        startOffset,
        travel,
        offset: startOffset,
        lastY: event.clientY,
        lastAt: event.timeStamp,
        velocity: 0,
        dragging: false,
      };
    },

    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const held = press.current;
      const element = sheet.current;
      if (!held || !element || event.pointerId !== held.pointerId) return;
      const moved = event.clientY - held.startY;
      if (!held.dragging) {
        if (Math.abs(moved) < DRAG_START_PX) return;
        held.dragging = true;
        element.setAttribute('data-dragging', '');
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      const elapsedMs = event.timeStamp - held.lastAt;
      if (elapsedMs > 0) held.velocity = (event.clientY - held.lastY) / elapsedMs;
      held.lastY = event.clientY;
      held.lastAt = event.timeStamp;
      held.offset = Math.min(held.travel, Math.max(0, held.startOffset + moved));
      element.style.setProperty('transform', `translateY(${held.offset}px)`);
    },

    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const held = press.current;
      if (!held || event.pointerId !== held.pointerId) return;
      release();
      if (!held.dragging) return;
      swallowClick.current = true;
      setTimeout(() => (swallowClick.current = false));
      const velocity = event.timeStamp - held.lastAt > REST_MS ? 0 : held.velocity;
      const next = settlesOpen(held.offset, held.travel, velocity);
      if (next !== open) onOpenChange(next);
    },

    /** The browser took the pointer away: the sheet goes back to where it was. */
    onPointerCancel: (event: PointerEvent<HTMLElement>) => {
      if (press.current?.pointerId === event.pointerId) release();
    },

    onClickCapture: (event: MouseEvent<HTMLElement>) => {
      if (!swallowClick.current) return;
      swallowClick.current = false;
      event.stopPropagation();
      event.preventDefault();
    },
  };
}
