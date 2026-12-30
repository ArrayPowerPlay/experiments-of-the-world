/**
 * Procedural GPU-baked surfaces and canvas textures for Newton's 1666 dark room.
 * Everything is generated in code with zero downloaded assets; shared textures are cached per renderer by `bakeSurface`.
 */
import { CanvasTexture, LinearFilter, RepeatWrapping, SRGBColorSpace } from 'three';
import type { SurfaceSpec } from '../../../../scene/textures/bakeSurface';
import { ROOM_COLORS } from './roomConstants';

/** Worn 17th-century oak floorboards running along u (x axis), with seams, knots and per-board tone variation. */
export const OAK_PLANKS: SurfaceSpec = {
  name: 'newton.oakPlanks',
  width: 1024,
  height: 1024,
  size: [6, 3],
  colors: {
    cBase: ROOM_COLORS.floorBase,
    cLight: ROOM_COLORS.floorLight,
    cDark: ROOM_COLORS.floorDark,
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float boards = 8.0;
      float row = floor(uv.y * boards);
      float fy = fract(uv.y * boards);
      // Stagger end joints between rows.
      float stagger = fract(sin(row * 127.1 + 31.7) * 43758.5453);
      float fx = fract(uv.x * 2.0 + stagger);
      float plankId = row * 3.0 + floor(uv.x * 2.0 + stagger);
      float tone = fract(sin(plankId * 74.7 + 19.3) * 19583.2) - 0.5;

      // Seam grooves along board edges and staggered end joints.
      float seamY = 1.0 - smoothstep(0.012, 0.042, min(fy, 1.0 - fy));
      float seamX = 1.0 - smoothstep(0.004, 0.014, min(fx, 1.0 - fx));
      float seam = max(seamY, seamX);

      // Wood grain along x with subtle wavy rings.
      float bend = fbm(vec2(uv.x * 3.0 + stagger, uv.y * 8.0), ivec2(3, 8), 3);
      float ring = fract((uv.y * boards * 2.4) + bend * 2.2 + tone * 3.0);
      float grain = smoothstep(0.15, 0.82, ring) * (1.0 - smoothstep(0.86, 1.0, ring));
      float fibre = fbm(vec2(uv.x * 48.0, uv.y * 220.0), ivec2(48, 220), 2);
      float wear = fbm(uv * vec2(4.0, 4.0), ivec2(4, 4), 3);

      // Occasional small dark wood knot.
      vec2 knotPos = vec2(fract(stagger * 1.7 + 0.35), 0.5 + 0.18 * sin(row * 4.1));
      vec2 kd = (vec2(fx, fy) - knotPos) * vec2(2.6, 1.1);
      float knot = 1.0 - smoothstep(0.04, 0.13, length(kd));

      vec3 col = mix(cBase, cLight, clamp(0.32 + tone * 0.45 + wear * 0.25 + fibre * 0.18, 0.0, 1.0));
      col = mix(col, cDark, clamp(grain * 0.34 + knot * 0.48, 0.0, 0.8));
      col = mix(col, cDark * 0.58, seam * 0.68);

      Surface s;
      s.color = col;
      s.height = -0.016 * seam - 0.003 * grain - 0.005 * knot + 0.0012 * fibre;
      s.roughness = clamp(0.56 + grain * 0.12 - wear * 0.12 + seam * 0.35, 0.35, 0.96);
      return s;
    }`,
};

/** Aged dim lime plaster for the back wall and inner left wall: trowelled waves, fine grit and dampness. */
export const AGED_PLASTER: SurfaceSpec = {
  name: 'newton.agedPlaster',
  width: 1024,
  height: 1024,
  size: [5, 5],
  colors: {
    cBase: ROOM_COLORS.plasterBase,
    cLight: ROOM_COLORS.plasterLight,
    cDark: ROOM_COLORS.plasterDark,
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float cloud = fbm(uv * 3.0, ivec2(3), 4);
      float trowel = fbm(uv * 9.0 + vec2(0.4, 0.1), ivec2(9), 3);
      float grit = fbm(uv * 96.0, ivec2(96), 2);
      float crackLine = 1.0 - smoothstep(0.0, 0.018, abs(fbm(uv * 5.0 + 1.3, ivec2(5), 3) - 0.18));
      float crackMask = smoothstep(0.28, 0.55, fbm(uv * 2.0 + 0.7, ivec2(2), 2));
      float crack = crackLine * crackMask;

      vec3 col = mix(cBase, cLight, clamp(0.35 + cloud * 0.4 + trowel * 0.2, 0.0, 1.0));
      col = mix(col, cDark, clamp(-cloud * 0.35 + 0.12 - grit * 0.08 + crack * 0.45, 0.0, 0.8));

      Surface s;
      s.color = col;
      s.height = 0.012 * cloud + 0.005 * trowel + 0.002 * grit - 0.006 * crack;
      s.roughness = clamp(0.86 + 0.08 * cloud + 0.06 * grit, 0.74, 0.98);
      return s;
    }`,
};

/** Quiet warm chalk-white plaster for the right wall inner face (`WALL_X`), designed to catch the spectrum cleanly. */
export const SCREEN_PLASTER: SurfaceSpec = {
  name: 'newton.screenPlaster',
  width: 1024,
  height: 1024,
  size: [5, 5],
  colors: {
    cBase: ROOM_COLORS.screenBase,
    cLight: ROOM_COLORS.screenLight,
    cDark: ROOM_COLORS.screenDark,
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float cloud = fbm(uv * 3.0, ivec2(3), 3);
      float trowel = fbm(uv * 11.0, ivec2(11), 2);
      float grit = fbm(uv * 110.0, ivec2(110), 2);
      vec3 col = mix(cBase, cLight, clamp(0.45 + cloud * 0.25 + trowel * 0.12, 0.0, 1.0));
      col = mix(col, cDark, clamp(-cloud * 0.22 + 0.06 - grit * 0.05, 0.0, 0.35));

      Surface s;
      s.color = col;
      s.height = 0.004 * cloud + 0.002 * trowel + 0.0012 * grit;
      s.roughness = clamp(0.91 + 0.05 * grit, 0.85, 0.99);
      return s;
    }`,
};

/** Dark rough-hewn structural oak timber for studs, rafters, beams and desk frame. */
export const HEWN_TIMBER: SurfaceSpec = {
  name: 'newton.hewnTimber',
  width: 1024,
  height: 512,
  size: [4, 2],
  colors: {
    cBase: ROOM_COLORS.timberBase,
    cLight: ROOM_COLORS.timberLight,
    cDark: ROOM_COLORS.timberDark,
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float bend = fbm(uv * vec2(2.0, 5.0), ivec2(2, 5), 3);
      float ring = fract(uv.y * 20.0 + bend * 4.5);
      float late = smoothstep(0.18, 0.85, ring) * (1.0 - smoothstep(0.9, 1.0, ring));
      float fibre = fbm(uv * vec2(50.0, 260.0), ivec2(50, 260), 2);
      float adze = fbm(uv * vec2(6.0, 3.0), ivec2(6, 3), 2);

      vec3 col = mix(cBase, cLight, clamp(0.32 + fibre * 0.28 + adze * 0.18, 0.0, 1.0));
      col = mix(col, cDark, clamp(late * 0.52 + (1.0 - adze) * 0.15, 0.0, 0.85));

      Surface s;
      s.color = col;
      s.height = -0.006 * late + 0.004 * adze + 0.0018 * fibre;
      s.roughness = clamp(0.68 + 0.16 * late + 0.08 * fibre, 0.5, 0.95);
      return s;
    }`,
};

/** Exterior warm golden limestone ashlar blocks for the sunlit outer left wall (Woolsthorpe Manor feel). */
export const COTSWOLD_STONE: SurfaceSpec = {
  name: 'newton.cotswoldStone',
  width: 1024,
  height: 1024,
  size: [5, 5],
  colors: {
    cBase: ROOM_COLORS.exteriorStoneBase,
    cLight: ROOM_COLORS.exteriorStoneLight,
    cDark: ROOM_COLORS.exteriorStoneDark,
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float rows = 8.0;
      float cols = 4.0;
      float row = floor(uv.y * rows);
      float stagger = mod(row, 2.0) * 0.5;
      float fy = fract(uv.y * rows);
      float fx = fract(uv.x * cols + stagger);
      float colId = floor(uv.x * cols + stagger);
      float blockSeed = fract(sin(row * 57.3 + colId * 131.9) * 43758.5);

      float jointY = 1.0 - smoothstep(0.025, 0.06, min(fy, 1.0 - fy));
      float jointX = 1.0 - smoothstep(0.015, 0.04, min(fx, 1.0 - fx));
      float joint = max(jointY, jointX);

      float weather = fbm(uv * 10.0, ivec2(10), 4);
      float grit = fbm(uv * 84.0, ivec2(84), 2);
      vec3 mortar = cDark * 0.72;

      vec3 stone = mix(cBase, cLight, clamp(0.28 + blockSeed * 0.48 + weather * 0.22, 0.0, 1.0));
      stone = mix(stone, cDark, clamp((0.35 - weather) * 0.42 + (1.0 - blockSeed) * 0.14, 0.0, 0.65));
      vec3 col = mix(stone, mortar, joint * 0.88);

      Surface s;
      s.color = col;
      s.height = -0.022 * joint + 0.008 * weather + 0.0025 * grit;
      s.roughness = clamp(0.82 + 0.1 * grit + 0.12 * joint, 0.7, 0.99);
      return s;
    }`,
};

/** Weathered planked shutter wood with vertical grooves and muted dark olive-umber stain. */
export const SHUTTER_BOARDS: SurfaceSpec = {
  name: 'newton.shutterBoards',
  width: 512,
  height: 1024,
  size: [2, 4],
  colors: {
    cBase: ROOM_COLORS.shutterBase,
    cLight: ROOM_COLORS.shutterLight,
    cDark: ROOM_COLORS.shutterDark,
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float boards = 5.0;
      float id = floor(uv.x * boards);
      float fx = fract(uv.x * boards);
      float tone = fract(sin(id * 91.7 + 12.1) * 19583.4) - 0.5;
      float seam = 1.0 - smoothstep(0.015, 0.05, min(fx, 1.0 - fx));
      float grain = fbm(vec2(uv.x * 80.0, uv.y * 12.0), ivec2(80, 12), 3);

      vec3 col = mix(cBase, cLight, clamp(0.38 + tone * 0.36 + grain * 0.26, 0.0, 1.0));
      col = mix(col, cDark, clamp(seam * 0.88 - grain * 0.14, 0.0, 0.92));

      Surface s;
      s.color = col;
      s.height = -0.018 * seam + 0.003 * grain;
      s.roughness = clamp(0.76 + 0.14 * seam + 0.08 * grain, 0.58, 0.96);
      return s;
    }`,
};

/**
 * Paints a small aged manuscript page texture with neat lines of brown ink and a faint prism-ray sketch.
 * Used on the open notebook and loose sheets on the scholar's desk.
 */
export function createManuscriptTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Aged rag paper background with darker corners.
    const grad = ctx.createRadialGradient(256, 256, 70, 256, 256, 360);
    grad.addColorStop(0, '#eee2c6');
    grad.addColorStop(1, '#cfc09f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Faint ink lines of notes.
    ctx.strokeStyle = 'rgba(72, 52, 34, 0.58)';
    ctx.lineCap = 'round';
    for (let y = 52; y < 255; y += 22) {
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(46, y);
      for (let x = 58; x < 455; x += 18) {
        const w = Math.sin(x * 0.13 + y * 0.3) * 3.2;
        ctx.lineTo(x, y + w);
      }
      ctx.stroke();
    }

    // Small hand-drawn optics triangle diagram on the lower half.
    ctx.strokeStyle = 'rgba(62, 43, 28, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(256, 290);
    ctx.lineTo(196, 412);
    ctx.lineTo(316, 412);
    ctx.closePath();
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(86, 385);
    ctx.lineTo(222, 360);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(138, 62, 42, 0.6)';
    ctx.beginPath();
    ctx.moveTo(286, 354);
    ctx.lineTo(426, 318);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(68, 86, 128, 0.55)';
    ctx.beginPath();
    ctx.moveTo(292, 368);
    ctx.lineTo(428, 362);
    ctx.stroke();
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Paints a quiet, low-contrast sepia optics sketch for the small framed note on the back wall. */
export function createFramedSketchTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#8b7d68';
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = '#5c4e3d';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 476, 348);

    // Subtle geometric circle and triangle sketch.
    ctx.strokeStyle = 'rgba(54, 42, 30, 0.58)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(165, 192, 82, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(83, 192);
    ctx.lineTo(247, 192);
    ctx.moveTo(165, 110);
    ctx.lineTo(165, 274);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(356, 118);
    ctx.lineTo(296, 250);
    ctx.lineTo(416, 250);
    ctx.closePath();
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(260, 210);
    ctx.lineTo(322, 186);
    ctx.moveTo(384, 182);
    ctx.lineTo(458, 148);
    ctx.moveTo(392, 198);
    ctx.lineTo(458, 210);
    ctx.stroke();
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
