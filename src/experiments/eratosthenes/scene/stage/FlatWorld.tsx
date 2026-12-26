/**
 * The imagined flat world in the place of the disc: a level board under a small, near sun whose rays spread like a fan, all in one
 * scale (BACK_STAGE.flatStadiaPerUnit). Brown see-through glass, and the word "Imagined" stands on it, so nobody takes it for real.
 * Board first, then the sun goes up, then rays, angles and sign appear: all a function of `view.flat`.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { DoubleSide, Group, LineSegments, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { useI18n } from '../../../../i18n';
import { BACK_STAGE, FLAT_STAGE, THIRD_STADIA } from '../../layout';
import { view } from '../hands/hands';
import { GUESS_SEPIA } from '../sun/gold';
import { useMoved } from '../sun/useMoved';
import { FLAT_SIGN, FLAT_WEDGE, SUN_HEIGHT, createFlatShapes, flatAngleRad, flatSunX, flatX } from './flatShape';
import { createImaginedSign } from './imaginedSign';
import { createGlass, createInkLine } from './sepiaGlass';
import { boardSunk, flatShift, stageChange, type StageChange } from './stagePlace';

const RAY_RADIUS = 0.028;

/** Builds the whole board once; only places, angles and strengths change later. */
class FlatStage {
  readonly group = new Group();
  readonly sign = createImaginedSign();
  private readonly shapes = createFlatShapes();
  private readonly solid = createGlass({ opacity: 0.9, hatched: true });
  private readonly wood = createGlass({ opacity: 0.96 });
  private readonly sunGlass = createGlass({ opacity: 0.95, fill: '#c98645' });
  private readonly rayGlass = createGlass({ opacity: 0.9, side: DoubleSide });
  private readonly light = new MeshBasicMaterial({ color: GUESS_SEPIA.fill, transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false });
  private readonly fan = new Mesh(this.shapes.fan, this.light);
  private readonly inkLine = createInkLine(0.95);
  private readonly face = new PlaneGeometry(FLAT_SIGN.width - 0.1, FLAT_SIGN.height - 0.1);
  private readonly paper = new MeshBasicMaterial({ map: this.sign.texture, transparent: true, toneMapped: false });
  private readonly sun = new Group();
  private readonly signGroup = new Group();
  private readonly change: StageChange = { disc: 1, board: 0, sun: 0, ink: 0 };
  /** Syene, Alexandria, third city: stick, ray and angle. */
  private readonly places = [0, 1, 2].map(() => {
    const sector = createGlass({ opacity: 0.86, sector: true, side: DoubleSide });
    sector.uniforms.reach!.value = FLAT_WEDGE;
    return { stick: new Mesh(this.shapes.stick, this.wood), ray: new Mesh(this.shapes.ray, this.rayGlass), wedge: new Mesh(this.shapes.sector, sector) };
  });

  /** Puts the parts together; far things are drawn first. */
  constructor() {
    const { shapes } = this;
    const board = new Mesh(shapes.board, this.solid);
    const outline = new LineSegments(shapes.outline, this.inkLine);
    board.renderOrder = 1;
    outline.renderOrder = 2;
    const [ball, spikes] = [new Mesh(shapes.sun, this.sunGlass), new Mesh(shapes.spikes, this.sunGlass)];
    this.sun.add(spikes, ball);
    const face = new Mesh(this.face, this.paper);
    face.position.set(FLAT_SIGN.x, FLAT_SIGN.y, 0.032);
    const [post, back] = [new Mesh(shapes.post, this.wood), new Mesh(shapes.sign, this.wood)];
    this.signGroup.add(post, back, face);
    [post, back, face].forEach((mesh, i) => { mesh.renderOrder = 4 + i; });
    const legs = new Mesh(shapes.legs, this.wood);
    this.fan.frustumCulled = false;
    this.fan.position.z = 0.09;
    this.group.add(legs, this.fan, board, outline, this.sun, this.signGroup);
    for (const { stick, ray, wedge } of this.places) {
      wedge.position.z = 0.1;
      ray.position.z = 0.11;
      [ray, wedge].forEach((mesh) => { mesh.frustumCulled = false; });
      wedge.renderOrder = 3;
      stick.renderOrder = 4;
      ray.renderOrder = 5;
      this.group.add(wedge, stick, ray);
    }
    spikes.renderOrder = 6;
    ball.renderOrder = 7;
    this.group.visible = false;
  }

  /** Shows the moment that `view` describes. */
  update(): void {
    const { change, places } = this;
    stageChange(view.flat, change);
    this.group.visible = change.board > 0;
    if (!this.group.visible) return;
    this.group.position.set(FLAT_STAGE.syeneX + flatShift(view.third), FLAT_STAGE.groundY - boardSunk(change.board), BACK_STAGE.z);
    const sunX = flatSunX(view.sunAngleDeg);
    // On its way up the sun comes straight from the board; it stands at its true height before any ray or angle is drawn.
    this.sun.position.set(sunX, SUN_HEIGHT * change.sun, 0);
    this.sun.visible = change.sun > 0.05;
    this.signGroup.visible = change.ink > 0;
    this.paper.opacity = change.ink;
    this.rayGlass.uniforms.presence!.value = change.ink;
    this.light.opacity = 0.34 * change.ink;
    this.fan.visible = change.ink > 0;
    const corners = this.shapes.fan.getAttribute('position');
    corners.setXY(0, sunX, SUN_HEIGHT);
    corners.setXY(2, flatX(view.third > 0.5 ? THIRD_STADIA : view.distanceStadia), 0);
    corners.needsUpdate = true;
    places.forEach(({ stick, ray, wedge }, i) => {
      const x = flatX(i === 0 ? 0 : i === 1 ? view.distanceStadia : THIRD_STADIA);
      const angle = flatAngleRad(x, sunX);
      const there = i < 2 ? 1 : view.third;
      stick.visible = there > 0.5;
      ray.visible = wedge.visible = stick.visible && change.ink > 0;
      stick.position.x = wedge.position.x = ray.position.x = x;
      ray.rotation.z = -angle;
      ray.scale.set(RAY_RADIUS, Math.hypot(sunX - x, SUN_HEIGHT), RAY_RADIUS);
      const { uniforms } = wedge.material;
      uniforms.angle!.value = angle;
      uniforms.presence!.value = change.ink * Math.min(1, Math.abs(angle) * 40);
    });
  }

  /** Frees everything on the graphics card. */
  dispose(): void {
    Object.values(this.shapes).forEach((shape) => shape.dispose());
    [this.solid, this.wood, this.sunGlass, this.rayGlass, this.light, this.inkLine, this.face, this.paper, this.sign].forEach((part) => part.dispose());
    this.places.forEach(({ wedge }) => wedge.material.dispose());
  }
}

/** Board, near sun, sticks with their angles, and the sign. */
export function FlatWorld() {
  const { language } = useI18n();
  const stage = useMemo(() => new FlatStage(), []);
  useEffect(() => () => stage.dispose(), [stage]);
  useEffect(() => { void stage.sign.write(language); }, [stage, language]);
  const moved = useMoved();
  useFrame(() => { if (moved()) stage.update(); });
  return <primitive object={stage.group} dispose={null} />;
}
