/**
 * The imagined world as one Three.js group with one update per frame: frame, parchment, sepia copies, threads, time marks and
 * the dashed link from a real object on the ground to its copy that is still in the air.
 * Appearing and leaving run on real time (`unfolding.ts`); everything about the fall is a function of the lab time (`copyMotion.ts`).
 */
import { Group, Mesh, type BufferGeometry, type Camera, type Scene, type WebGLRenderer } from 'three';
import type { Language } from '../../../../i18n';
import { OBJECTS } from '../../physics';
import type { BodyState, LabState, Lane } from '../../types';
import { rigView } from '../rig/rigCore';
import type { RigMaterials } from '../rig/rigMaterials';
import { copyPose, createCopyPose, MARK_CAPACITY, MARK_STEP_S, markHeights, waitingFor } from './copyMotion';
import { buildCore, buildFrame } from './frameGeometry';
import { loadInkFonts, paintInk } from './inkDrawing';
import { createParchment } from './parchment';
import { COPY_X, COPY_Z, linkFade, PEG_Y, SHEET } from './places';
import { RED_CHALK, SepiaCopy, SepiaStrokes } from './sepia';
import { createSign } from './sign';
import { createUnfolding, stepUnfolding } from './unfolding';
import { coreTurn, openLength, rollCentre } from './unroll';

const LANES: readonly Lane[] = [0, 1];
/** The frame waits this far down, under the table top. */
const HIDDEN_DEPTH = 15.4;
/** Half thickness of thread, time marks and link. */
const STROKE = { thread: 0.012, mark: 0.015, link: 0.017 };
/** Half length of a time mark: short enough to stay clear of the numbers on the scale. */
const MARK_HALF = 0.11;
const OPACITY = { thread: 0.65, mark: 0.8, link: 0.75 };
/** Length of a dash and distance from one dash to the next, scene units. */
const DASH = { length: 0.13, step: 0.26 };
const DASH_CAPACITY = 64;
/** Lab seconds in which the link appears. */
const LINK_FADE_S = 0.4;
/** The cut end of a thread springs back by this much, scene units, at this rate, 1/s. */
const THREAD_RECOIL = 0.35;
const RECOIL_RATE = 9;
/** Wind phases: radians per second. Their periods never line up. */
const BREATH_RATE = [0.83, 1.37] as const;
/** Sway for visitors who prefer less motion. */
const CALM_SWAY = 0.25;
const TAU = Math.PI * 2;

/** Everything of the imagined world. */
export class ImaginedStage {
  readonly group = new Group();
  private readonly standing = new Group();
  private readonly core: Mesh;
  private readonly ink = document.createElement('canvas');
  private readonly parchment = createParchment(this.ink);
  private readonly sign = createSign();
  private readonly shapes: BufferGeometry[] = [];
  private readonly copies = [new SepiaCopy(), new SepiaCopy()] as const;
  private readonly marks = [new SepiaStrokes(MARK_CAPACITY, RED_CHALK), new SepiaStrokes(MARK_CAPACITY, RED_CHALK)] as const;
  private readonly threads = [new SepiaStrokes(1), new SepiaStrokes(1)] as const;
  private readonly links = [new SepiaStrokes(DASH_CAPACITY), new SepiaStrokes(DASH_CAPACITY)] as const;
  /** The pair for which the marks are laid; the store makes a new array with every change. */
  private markedPair: LabState['bodies'] | null = null;
  private readonly markCount: [number, number] = [0, 0];
  private readonly unfolding = createUnfolding();
  private readonly poses = [createCopyPose(), createCopyPose()] as const;
  private breath = 0;
  /** Language wanted and language painted; the frame waits for the first painting. */
  private language: Language | null = null;
  private isPainted = false;

  constructor(materials: RigMaterials) {
    this.group.name = 'imagined';
    this.group.visible = false;
    const { wood, iron } = buildFrame();
    this.addSolid(wood, materials.wood);
    this.addSolid(iron, materials.iron);
    this.core = this.addSolid(buildCore(), materials.wood);
    this.parchment.mesh.raycast = () => undefined;
    this.standing.add(this.parchment.mesh, this.sign.mesh);
    this.group.add(this.standing);
    for (const lane of LANES) {
      this.group.add(this.marks[lane].mesh, this.links[lane].mesh, this.threads[lane].mesh, this.copies[lane].group);
    }
  }

  /** Adds a wooden or iron part that casts a shadow and never catches the pointer. */
  private addSolid(shape: BufferGeometry, material: RigMaterials['wood']): Mesh {
    const mesh = new Mesh(shape, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.raycast = () => undefined;
    this.shapes.push(shape);
    this.standing.add(mesh);
    return mesh;
  }

  /** Repaints the words. The letters must be there first, otherwise the canvas would show another font. */
  async setLanguage(language: Language): Promise<void> {
    this.language = language;
    // Without the font the words are still readable, so a failed download is no reason to hide the scroll.
    await loadInkFonts(language).catch(() => undefined);
    if (this.language !== language) return;
    paintInk(this.ink, language);
    this.sign.paint(language);
    const { map } = this.parchment.mesh.material;
    if (map) map.needsUpdate = true;
    this.isPainted = true;
  }

  /** Compiles shaders and sends textures ahead of time, so that switching on does not stop the picture. */
  async warmUp(gl: WebGLRenderer, scene: Scene, camera: Camera, bodies: LabState['bodies']): Promise<void> {
    for (const lane of LANES) this.copies[lane].become(bodies[lane].objectId);
    this.group.visible = true;
    const compiling = gl.compileAsync(this.group, camera, scene);
    this.group.visible = this.unfolding.isShown;
    await compiling;
  }

  /** Computes this frame. `deltaS` is real time; `nowS` is the lab time. */
  update(lab: LabState, nowS: number, isOn: boolean, isCalm: boolean, deltaS: number): void {
    const step = Math.min(deltaS, 0.1);
    stepUnfolding(this.unfolding, isOn && this.isPainted, isCalm, step);
    const { frame, sheet, copies, isShown } = this.unfolding;
    this.group.visible = isShown;
    if (!isShown) return;
    this.standing.position.y = (frame.value - 1) * HIDDEN_DEPTH;
    this.moveSheet(openLength(sheet.value), isCalm ? CALM_SWAY : 1, step);
    if (lab.bodies !== this.markedPair) this.layMarks(lab);
    for (const lane of LANES) this.moveCopy(lane, lab, nowS, Math.min(1, Math.max(0, copies.value)));
  }

  /** Unrolls the parchment to `open` and lets it breathe. */
  private moveSheet(open: number, sway: number, step: number): void {
    const { uOpen, uBreath } = this.parchment.uniforms;
    uOpen.value = open;
    this.breath += step;
    uBreath.value[0] = (this.breath * BREATH_RATE[0]) % TAU;
    uBreath.value[1] = (this.breath * BREATH_RATE[1]) % TAU;
    uBreath.value[2] = sway;
    const { y, z } = rollCentre(open);
    this.core.position.set(SHEET.x, y, SHEET.z + z);
    this.core.rotation.x = coreTurn(open);
  }

  /** Lays the equal-time marks of both lanes once per change of the bodies. */
  private layMarks({ bodies, world }: LabState): void {
    this.markedPair = bodies;
    for (const lane of LANES) {
      const heights = markHeights(lane, bodies, world);
      heights.forEach((y, i) => this.marks[lane].lay(i, COPY_X[lane] - MARK_HALF, y, COPY_Z, COPY_X[lane] + MARK_HALF, y, COPY_Z, STROKE.mark));
      this.markCount[lane] = heights.length;
    }
  }

  /** Moves one copy with its thread, marks and link. */
  private moveCopy(lane: Lane, { bodies, world }: LabState, nowS: number, presence: number): void {
    const body: BodyState = bodies[lane];
    const pose = copyPose(lane, bodies, world, nowS, this.poses[lane]);
    const copy = this.copies[lane];
    copy.become(body.objectId);
    copy.fade(presence);
    copy.group.position.set(pose.x, pose.y, COPY_Z);
    copy.group.rotation.z = pose.roll;
    copy.group.scale.setScalar(rigView.bodies[lane].scale * (0.6 + 0.4 * presence));

    const isFree = pose.sinceS >= 0;
    const recoil = isFree ? THREAD_RECOIL * (1 - Math.exp(-RECOIL_RATE * pose.sinceS)) : 0;
    const threadX = isFree ? COPY_X[lane] : pose.x - Math.sin(pose.roll) * OBJECTS[body.objectId].displayRadius;
    const low = Math.min(PEG_Y - 0.1, pose.threadY + recoil);
    this.threads[lane].lay(0, COPY_X[lane], PEG_Y, COPY_Z, threadX, low, COPY_Z, STROKE.thread);
    this.threads[lane].show(1, OPACITY.thread * presence);

    const passed = isFree ? Math.min(this.markCount[lane], Math.floor(pose.sinceS / MARK_STEP_S + 1e-6) + 1) : 0;
    this.marks[lane].show(passed, OPACITY.mark * presence);
    this.layLink(lane, body.objectId, waitingFor(lane, bodies, world, nowS), presence);
  }

  /** Dashes from the real object on the ground to its copy, while the copy is still falling; they get thin and vanish at words and drawing. */
  private layLink(lane: Lane, objectId: BodyState['objectId'], waitingS: number, presence: number): void {
    const link = this.links[lane];
    if (waitingS < 0) {
      link.show(0, 0);
      return;
    }
    const real = rigView.bodies[lane];
    const copy = this.poses[lane];
    const radius = OBJECTS[objectId].displayRadius;
    const [dx, dy, dz] = [copy.x - real.x, copy.y - real.y, COPY_Z - real.z];
    const length = Math.hypot(dx, dy, dz);
    const start = radius + 0.12;
    const count = Math.max(0, Math.min(DASH_CAPACITY, Math.floor((length - 2 * start + DASH.step - DASH.length) / DASH.step)));
    for (let i = 0; i < count; i += 1) {
      const a = (start + i * DASH.step) / length;
      const b = (start + i * DASH.step + DASH.length) / length;
      const middle = (a + b) / 2;
      const width = STROKE.link * linkFade(real.x + dx * middle, real.y + dy * middle);
      link.lay(i, real.x + dx * a, real.y + dy * a, real.z + dz * a, real.x + dx * b, real.y + dy * b, real.z + dz * b, width);
    }
    link.show(count, OPACITY.link * presence * Math.min(1, waitingS / LINK_FADE_S));
  }

  /** Frees everything on the graphics card that belongs to this part. */
  dispose(): void {
    this.shapes.forEach((shape) => shape.dispose());
    this.parchment.dispose();
    this.sign.dispose();
    for (const lane of LANES) {
      this.copies[lane].clear();
      for (const strokes of [this.marks[lane], this.threads[lane], this.links[lane]]) strokes.dispose();
    }
  }
}
