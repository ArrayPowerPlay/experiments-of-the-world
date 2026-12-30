/**
 * The angles themselves: an amber wedge at every stick, between stick and ray. Pale while the sun is away from noon; when the
 * well has no shadow left, Syene's wedge has closed to nothing and Alexandria's stands there in full gold.
 * For the third city also what the flat world expects, in sepia: a wedge behind the gold one, a thread, and a shadow drawn beside the real one.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { STICK, placeOnEarth, shadowTip, thirdPlaceAt, type GroundPlace } from '../../layout';
import { view } from '../hands/hands';
import { ANGLE_GOLD, GUESS_SEPIA } from './gold';
import { FACE_Z, HALF_DEPTH } from './stickShape';
import { useMoved } from './useMoved';
import { createFanGeometry, Wedge } from './wedge';

/** Radius of the gold fans. Long, because at 7.2 degrees only the far end of a fan is wide enough to see. */
const REACH = 2.55;
/** The sepia fan looks out behind the gold one. */
const GUESS_REACH = 2.95;
/** Opacity of the fan, and of the shaded air below it, away from noon and at noon. */
const FAN = { pale: 0.5, full: 0.96 } as const;
const AIR = { pale: 0.1, full: 0.34 } as const;
/** Within this many degrees of noon the gold comes up. */
const NOON_WIDTH_DEG = 3;
/** Width of the thread, and gap between the real shadow and the drawn one. */
const THREAD = 0.028;
const BESIDE = 0.05;

/** Dark wash and end tick over the real shadow so short noon shadows remain readable on narrow phones. */
const WASH = { color: '#1f140d', opacity: 0.72, lift: 0.01 } as const;
const END_TICK = { color: '#2b1a0e', thickness: 0.032, overhang: 0.07, lift: 0.013 } as const;

/**
 * Deepens the real shadows, which are pale on pale stone. The wash covers exactly the shadow band of the lath, from the foot to
 * `shadowTip`, and adds a crisp dark end-tick across the lane so even short midday shadows stand out clearly on mobile screens.
 */
class ShadowWash {
  readonly group = new Group();
  private readonly plane = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  private readonly ink = new MeshBasicMaterial({
    color: WASH.color, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  private readonly tickInk = new MeshBasicMaterial({
    color: END_TICK.color, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
  private readonly bands = [0, 1, 2].map(() => new Mesh(this.plane, this.ink));
  private readonly ticks = [0, 1, 2].map(() => new Mesh(this.plane, this.tickInk));

  /** One band and one end-tick per stick. */
  constructor() {
    this.ink.opacity = WASH.opacity;
    this.tickInk.opacity = 0.9;
    this.group.add(...this.bands, ...this.ticks);
  }

  /** Lays band and end-tick `index` over the shadow of the stick at `place`. */
  update(index: number, place: GroundPlace, shadowDeg: number, shown = true): void {
    const band = this.bands[index]!;
    const tick = this.ticks[index]!;
    const [x, y] = shadowTip(place, shadowDeg);
    const visible = shown && shadowDeg !== 0;
    band.visible = visible;
    tick.visible = visible;
    if (!visible) return;
    band.position.set((place.x + x) / 2 - Math.sin(place.tiltRad) * WASH.lift, (place.y + y) / 2 + Math.cos(place.tiltRad) * WASH.lift, STICK.z);
    band.rotation.z = place.tiltRad;
    band.scale.set(Math.max(1e-6, Math.hypot(x - place.x, y - place.y)), 1, 2 * HALF_DEPTH);

    tick.position.set(x - Math.sin(place.tiltRad) * END_TICK.lift, y + Math.cos(place.tiltRad) * END_TICK.lift, STICK.z);
    tick.rotation.z = place.tiltRad;
    tick.scale.set(END_TICK.thickness, 1, 2 * (HALF_DEPTH + END_TICK.overhang));
  }

  /** Frees everything on the graphics card. */
  dispose(): void {
    this.plane.dispose();
    this.ink.dispose();
    this.tickInk.dispose();
  }
}

/** The thread and the shadow that the flat world expects at the third city: flat strokes of brown ink. */
class Guess {
  readonly group = new Group();
  private readonly plane = new PlaneGeometry(1, 1);
  private readonly ink = new MeshBasicMaterial({ color: new Color(GUESS_SEPIA.edge), transparent: true, depthWrite: false, toneMapped: false });
  private readonly wash = new MeshBasicMaterial({ color: new Color(GUESS_SEPIA.fill), transparent: true, depthWrite: false, toneMapped: false });
  private readonly thread = new Mesh(this.plane, this.ink);
  private readonly shadow = new Mesh(this.plane, this.wash);
  private readonly end = new Mesh(this.plane, this.ink);

  /** Puts the strokes together; the group stands at the foot of the stick and leans with it. */
  constructor() {
    this.shadow.rotation.x = this.end.rotation.x = -Math.PI / 2;
    this.thread.position.z = FACE_Z - 0.002;
    this.group.add(this.thread, this.shadow, this.end);
  }

  /** Shows the expected shadow angle with the given strength. */
  update(third: number, angleDeg: number, strength: number): void {
    this.group.visible = strength > 0.001;
    if (!this.group.visible) return;
    const { x, y, tiltRad } = thirdPlaceAt(third);
    this.group.position.set(x, y, 0);
    this.group.rotation.z = tiltRad;
    const angle = (angleDeg * Math.PI) / 180;
    const length = STICK.height * Math.tan(angle);
    this.thread.position.set(-length / 2, STICK.height / 2, this.thread.position.z);
    this.thread.scale.set(THREAD, STICK.height / Math.cos(angle), 1);
    this.thread.rotation.z = -angle;
    const z = HALF_DEPTH + BESIDE + HALF_DEPTH;
    this.shadow.position.set(-length / 2, 0.012, z);
    this.shadow.scale.set(Math.abs(length), 2 * HALF_DEPTH, 1);
    this.end.position.set(-length, 0.014, z);
    this.end.scale.set(THREAD * 1.6, 2 * HALF_DEPTH + 0.08, 1);
    this.ink.opacity = 0.85 * strength;
    this.wash.opacity = 0.75 * strength;
  }

  /** Frees everything on the graphics card. */
  dispose(): void {
    this.plane.dispose();
    this.ink.dispose();
    this.wash.dispose();
  }
}

/** All wedges, and the guess of the flat world. */
export function AngleWedges() {
  const made = useMemo(() => {
    const shapes = { fan: createFanGeometry(true), air: createFanGeometry(false) };
    const wedges = {
      syene: new Wedge(shapes, ANGLE_GOLD, REACH, FACE_Z),
      alexandria: new Wedge(shapes, ANGLE_GOLD, REACH, FACE_Z),
      third: new Wedge(shapes, ANGLE_GOLD, REACH, FACE_Z),
      flatThird: new Wedge(shapes, { ...GUESS_SEPIA, glow: GUESS_SEPIA.fill }, GUESS_REACH, FACE_Z - 0.012),
    };
    const guess = new Guess();
    const wash = new ShadowWash();
    const group = new Group();
    group.add(wash.group, guess.group, wedges.flatThird.group, wedges.syene.group, wedges.alexandria.group, wedges.third.group);
    return { shapes, wedges, guess, wash, group };
  }, []);
  useEffect(() => () => {
    Object.values(made.shapes).forEach((shape) => shape.dispose());
    Object.values(made.wedges).forEach((wedge) => wedge.dispose());
    made.guess.dispose();
    made.wash.dispose();
  }, [made]);
  const moved = useMoved();
  useFrame(() => {
    if (!moved()) return;
    const { wedges, guess, wash } = made;
    const { alexandriaDeg, thirdDeg, flatThirdDeg, syeneDeg } = view.readings;
    const near = Math.max(0, 1 - Math.abs(syeneDeg) / NOON_WIDTH_DEG);
    const noon = near * near * (3 - 2 * near);
    const fan = FAN.pale + (FAN.full - FAN.pale) * noon;
    const air = AIR.pale + (AIR.full - AIR.pale) * noon;
    const thirdPlace = thirdPlaceAt(view.third);
    wedges.syene.update(placeOnEarth(0), syeneDeg, fan, air);
    wedges.alexandria.update(placeOnEarth(view.distanceStadia), alexandriaDeg, fan, air);
    wedges.third.update(thirdPlace, thirdDeg, fan * view.third, air * view.third);
    wash.update(0, placeOnEarth(0), syeneDeg);
    wash.update(1, placeOnEarth(view.distanceStadia), alexandriaDeg);
    wash.update(2, thirdPlace, thirdDeg, view.third > 0);
    const guessed = view.third * view.flat;
    wedges.flatThird.update(thirdPlace, flatThirdDeg, 0.7 * guessed, 0);
    guess.update(view.third, flatThirdDeg, guessed);
  });
  return <primitive object={made.group} dispose={null} />;
}
