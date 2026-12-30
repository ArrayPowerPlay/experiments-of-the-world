/**
 * GLSL shaders for Young's double-slit optical bench:
 * - Collimated plane-wave sheet approaching the slit plate (`SOURCE_X` to `SLIT_X`).
 * - 3D-relief coherent interference ripple field (`SLIT_X` to `SCREEN_X`), smoothly blending
 *   into straight corpuscle particle streams in imagined mode.
 * - Parchment viewing screen rendering the exact Fraunhofer intensity formula, vertical bands,
 *   and an overlaid horizontal intensity profile graph line (plus corpuscle stripes in imagined mode).
 */
import {
  BENCH,
  SCREEN,
  SCREEN_DISTANCE_M,
  SCREEN_REAL_HALF_WIDTH_MM,
  SCREEN_X,
  SLIT_DRAWN_SPAN,
  SLIT_WIDTH_UM,
  SLIT_X,
  SOURCE_X,
} from '../../layout';

/** Shared GLSL helper converting a physical value to a clean float literal. */
function glslFloat(n: number): string {
  return Number.isInteger(n) ? `${n}.0` : `${n}`;
}

/** Vertex shader for the collimated plane-wave sheet between the lamp and the slit plate. */
export const PLANE_WAVE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uLambda;
  uniform float uSpeed;
  uniform float uImagined;
  uniform float uXMin;
  uniform float uXMax;
  uniform float uWidthZ;

  varying vec2 vUv;
  varying float vWorldX;
  varying float vWorldZ;

  void main() {
    vUv = uv;
    vWorldX = uXMin + uv.x * (uXMax - uXMin);
    vWorldZ = (0.5 - uv.y) * uWidthZ;

    float k = 6.28318530718 / max(uLambda, 0.05);
    float omega = k * uSpeed;
    float wave = sin(k * (vWorldX - uXMin) - omega * uTime);

    float edgeX = smoothstep(0.0, 0.14, uv.x) * smoothstep(0.0, 0.08, 1.0 - uv.x);
    float edgeZ = smoothstep(0.0, 0.24, uv.y) * smoothstep(0.0, 0.24, 1.0 - uv.y);

    vec3 pos = position;
    pos.z += wave * 0.026 * edgeX * edgeZ * (1.0 - uImagined);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

/** Fragment shader for the collimated incoming plane wavefront bands. */
export const PLANE_WAVE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uLambda;
  uniform float uSpeed;
  uniform float uImagined;
  uniform vec3 uColor;
  uniform float uXMin;
  uniform float uXMax;
  uniform float uWidthZ;

  varying vec2 vUv;
  varying float vWorldX;
  varying float vWorldZ;

  void main() {
    float k = 6.28318530718 / max(uLambda, 0.05);
    float omega = k * uSpeed;
    float phase = k * (vWorldX - uXMin) - omega * uTime;
    float crest = pow(0.5 + 0.5 * sin(phase), 3.4);

    float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(0.0, 0.08, 1.0 - vUv.x);
    float edgeZ = smoothstep(0.0, 0.26, vUv.y) * smoothstep(0.0, 0.26, 1.0 - vUv.y);
    float mask = edgeX * edgeZ;

    // Gentle wave mode: bright collimated bars tinted slightly warm like lamp light.
    vec3 waveCol = mix(uColor, vec3(1.0, 0.96, 0.88), crest * 0.35);
    float waveAlpha = (0.08 + 0.54 * crest) * mask;

    // Imagined corpuscle mode: straight parallel light rays carrying subtle moving sparks.
    float rayPattern = 0.55 + 0.45 * cos(vWorldZ * 10.5);
    float sparkPos = fract((vWorldX - uXMin) * 0.9 - uTime * 1.35 + floor((vWorldZ + 2.0) * 3.0) * 0.37);
    float spark = smoothstep(0.18, 0.0, abs(sparkPos - 0.5)) * smoothstep(0.5, 1.0, rayPattern);
    vec3 particleCol = mix(uColor, vec3(1.0, 0.97, 0.88), spark * 0.65);
    float particleAlpha = (0.14 * rayPattern + 0.42 * spark) * mask;

    vec3 col = mix(waveCol, particleCol, uImagined);
    float alpha = mix(waveAlpha, particleAlpha, uImagined);

    gl_FragColor = vec4(col, alpha);
  }
`;

/** Vertex shader for the horizontal interference ripple field with true 3D crest relief. */
export const RIPPLE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uLambda;
  uniform float uSpeed;
  uniform float uHalfSpan;
  uniform float uLeftOpen;
  uniform float uRightOpen;
  uniform float uImagined;

  varying vec2 vUv;
  varying float vWorldX;
  varying float vWorldZ;

  const float X_MIN = ${glslFloat(SLIT_X)};
  const float X_MAX = ${glslFloat(SCREEN_X)};
  const float HALF_W = ${glslFloat(BENCH.railHalfZ - 0.12)};

  void main() {
    vUv = uv;
    vWorldX = X_MIN + uv.x * (X_MAX - X_MIN);
    vWorldZ = (0.5 - uv.y) * (HALF_W * 2.0);

    float dx = max(vWorldX - X_MIN, 0.0);
    float r1 = length(vec2(dx, vWorldZ + uHalfSpan));
    float r2 = length(vec2(dx, vWorldZ - uHalfSpan));

    float k = 6.28318530718 / max(uLambda, 0.05);
    float omega = k * uSpeed;

    float w1 = uLeftOpen * sin(k * r1 - omega * uTime) / sqrt(r1 + 0.5);
    float w2 = uRightOpen * sin(k * r2 - omega * uTime) / sqrt(r2 + 0.5);
    float psi = w1 + w2;

    float edgeX = smoothstep(0.0, 0.035, uv.x) * smoothstep(0.0, 0.06, 1.0 - uv.x);
    float edgeZ = smoothstep(0.0, 0.12, uv.y) * smoothstep(0.0, 0.12, 1.0 - uv.y);
    float edgeMask = edgeX * edgeZ;

    vec3 pos = position;
    // Lift crests gently in local +Z (which becomes world +Y after plane rotation).
    pos.z += psi * 0.048 * edgeMask * (1.0 - uImagined);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

/** Fragment shader for the coherent circular interference ripples and corpuscle particle mode. */
export const RIPPLE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uLambda;
  uniform float uSpeed;
  uniform float uHalfSpan;
  uniform float uLeftOpen;
  uniform float uRightOpen;
  uniform float uImagined;
  uniform vec3 uColor;

  varying vec2 vUv;
  varying float vWorldX;
  varying float vWorldZ;

  const float X_MIN = ${glslFloat(SLIT_X)};
  const float X_MAX = ${glslFloat(SCREEN_X)};

  /** Fast deterministic hash for subtle particle-dot offsets along corpuscle rays. */
  float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
  }

  void main() {
    float dx = max(vWorldX - X_MIN, 0.0);
    float leftZ = -uHalfSpan;
    float rightZ = uHalfSpan;

    float r1 = length(vec2(dx, vWorldZ - leftZ));
    float r2 = length(vec2(dx, vWorldZ - rightZ));

    float k = 6.28318530718 / max(uLambda, 0.05);
    float omega = k * uSpeed;

    float s1 = uLeftOpen / sqrt(r1 + 0.5);
    float s2 = uRightOpen / sqrt(r2 + 0.5);
    float psi = s1 * sin(k * r1 - omega * uTime) + s2 * sin(k * r2 - omega * uTime);

    // Exact wave envelope amplitude at this point so destructive nodal lines read calm & dark.
    float ampSq = s1 * s1 + s2 * s2 + 2.0 * s1 * s2 * cos(k * (r1 - r2));
    float amp = sqrt(max(ampSq, 0.0));
    float maxPossible = max(0.001, (uLeftOpen + uRightOpen) / sqrt(min(r1, r2) + 0.5));
    float nodalNorm = clamp(amp / maxPossible, 0.0, 1.0);

    // Soft fade near front, back, slit, and screen edges so the ripple rests naturally on the slate bed.
    float edgeX = smoothstep(0.0, 0.03, vUv.x) * smoothstep(0.0, 0.06, 1.0 - vUv.x);
    float edgeZ = smoothstep(0.0, 0.12, vUv.y) * smoothstep(0.0, 0.12, 1.0 - vUv.y);
    float edgeMask = edgeX * edgeZ;

    // Subtle distance falloff toward the far side of the bench while keeping fringes legible at the screen.
    float distGain = mix(1.22, 0.92, clamp(dx / (X_MAX - X_MIN), 0.0, 1.0));
    float crest = smoothstep(0.08, 0.98, psi * distGain);
    float crispCrest = pow(clamp(psi * 0.72 * distGain + 0.2, 0.0, 1.0), 2.8);

    // Subtle calm nodal channels where light cancels light.
    float openBoth = uLeftOpen * uRightOpen;
    float nodalShade = mix(1.0, smoothstep(0.06, 0.52, nodalNorm), openBoth);

    // Glowing tint on crests, deeper slate-blue calm in troughs and nodal lines.
    vec3 crestColor = mix(uColor, vec3(1.0, 0.97, 0.92), crispCrest * 0.42);
    vec3 troughColor = uColor * 0.10;
    vec3 waveColor = mix(troughColor, crestColor, crest * nodalShade);

    float activeOpen = max(uLeftOpen, uRightOpen);
    float waveBaseAlpha = (0.09 + 0.24 * nodalNorm) * activeOpen;
    float waveCrestAlpha = (0.68 * crest + 0.28 * crispCrest) * nodalShade * activeOpen;
    float waveAlpha = clamp((waveBaseAlpha + waveCrestAlpha) * edgeMask, 0.0, 0.92);

    // Imagined corpuscle mode: two straight glowing streams with fast moving particle sparks, zero interference.
    float beamL = uLeftOpen * exp(-pow((vWorldZ - leftZ) / 0.14, 2.0));
    float beamR = uRightOpen * exp(-pow((vWorldZ - rightZ) / 0.14, 2.0));

    // Tiny discrete bright sparks travelling straight along each open slit ray.
    float laneL = floor((vWorldZ - leftZ + 0.18) * 14.0);
    float laneR = floor((vWorldZ - rightZ + 0.18) * 14.0);
    float sparkPhaseL = fract(dx * 0.85 - uTime * 2.15 + hash11(laneL) * 1.3);
    float sparkPhaseR = fract(dx * 0.85 - uTime * 2.15 + hash11(laneR + 7.0) * 1.3);
    float sparkL = beamL * smoothstep(0.11, 0.0, abs(sparkPhaseL - 0.5));
    float sparkR = beamR * smoothstep(0.11, 0.0, abs(sparkPhaseR - 0.5));

    float totalBeam = clamp(beamL + beamR, 0.0, 1.0);
    float totalSpark = clamp(sparkL + sparkR, 0.0, 1.0);
    vec3 particleColor = mix(uColor * 0.92, vec3(1.0, 0.98, 0.90), totalSpark * 0.82);
    float particleAlpha = clamp((totalBeam * 0.34 + totalSpark * 0.78) * edgeMask, 0.0, 0.94);

    vec3 finalColor = mix(waveColor, particleColor, uImagined);
    float finalAlpha = mix(waveAlpha, particleAlpha, uImagined);

    gl_FragColor = vec4(finalColor, finalAlpha);
  }
`;

/** Vertex shader for the upright parchment viewing screen displaying the interference pattern. */
export const SCREEN_VERTEX = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Fragment shader for the upright parchment viewing screen.
 * Computes the EXACT Fraunhofer intensity `sinc²(β) · cos²(δ/2)` (generalised smoothly to partial
 * slit openness `0..1`), renders warm cream parchment with subtle grain, tall luminous bands,
 * and a crisp horizontal intensity profile curve along the lower third of the screen.
 */
export const SCREEN_FRAGMENT = /* glsl */ `
  uniform float uWavelengthNm;
  uniform float uSeparationUm;
  uniform float uHalfSpan;
  uniform float uLeftOpen;
  uniform float uRightOpen;
  uniform float uImagined;
  uniform vec3 uColor;

  varying vec2 vUv;

  const float SLIT_W_UM = ${glslFloat(SLIT_WIDTH_UM)};
  const float DIST_M = ${glslFloat(SCREEN_DISTANCE_M)};
  const float HALF_MM = ${glslFloat(SCREEN_REAL_HALF_WIDTH_MM)};
  const float HALF_W = ${glslFloat(SCREEN.halfWidth)};
  const float PI = 3.14159265359;
  const float TWO_PI = 6.28318530718;

  /** Subtle deterministic value noise for matte cream parchment paper texture. */
  float paperNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453123);
    float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453123);
    float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453123);
    float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453123);
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    // Exact horizontal position across the viewing screen (matches slit z coordinates).
    float worldZ = (vUv.x - 0.5) * (HALF_W * 2.0);
    float yMm = (vUv.x - 0.5) * (HALF_MM * 2.0);
    float yM = yMm * 0.001;
    float sinTheta = yM / sqrt(yM * yM + DIST_M * DIST_M);

    float lambdaM = uWavelengthNm * 1e-9;
    float aM = SLIT_W_UM * 1e-6;
    float dM = uSeparationUm * 1e-6;

    // Single-slit diffraction envelope sinc²(β).
    float beta = PI * aM * sinTheta / lambdaM;
    float sincBeta = abs(beta) < 0.0001 ? 1.0 : sin(beta) / beta;
    float singleEnv = sincBeta * sincBeta;

    // Coherent double-slit factor:
    // l=1, r=1 -> cos²(δ/2) | one open -> 0.25 | both closed -> 0.
    float delta = TWO_PI * dM * sinTheta / lambdaM;
    float interference = 0.25 * (
      uLeftOpen * uLeftOpen +
      uRightOpen * uRightOpen +
      2.0 * uLeftOpen * uRightOpen * cos(delta)
    );
    float realIntensity = clamp(singleEnv * interference, 0.0, 1.0);

    // Imagined corpuscle mode: two crisp straight stripes aligned with the slit positions.
    float stripeL = uLeftOpen * exp(-pow((worldZ + uHalfSpan) / 0.145, 2.0));
    float stripeR = uRightOpen * exp(-pow((worldZ - uHalfSpan) / 0.145, 2.0));
    float imaginedIntensity = clamp(max(stripeL, stripeR), 0.0, 1.0);

    // Final blended linear intensity in [0, 1].
    float intensity = mix(realIntensity, imaginedIntensity, uImagined);

    // Perceptual gamma so 0.25 single-slit brightness reads cleanly as roughly half as bright to human eyes.
    float perceived = pow(intensity, 0.72);

    // Warm cream parchment base, slightly dimmed so glowing colour bands read richly against it.
    float grain = (paperNoise(vUv * 42.0) - 0.5) * 0.045 + (paperNoise(vUv * 120.0) - 0.5) * 0.025;
    float vig = 1.0 - 0.18 * (pow(abs(vUv.x - 0.5) * 2.0, 2.6) + pow(abs(vUv.y - 0.5) * 2.0, 2.6));
    // Darken parchment gently so bright interference fringes and dark cancellation stripes contrast clearly.
    vec3 parchment = vec3(0.42, 0.38, 0.32) * (1.0 + grain) * vig;

    // Slight dark slate-tinted band shadow across the optical band region so dark fringes read unmistakably.
    float bandVert = smoothstep(0.30, 0.42, vUv.y) * smoothstep(0.98, 0.84, vUv.y);
    float bandZone = smoothstep(0.28, 0.38, vUv.y) * smoothstep(0.98, 0.88, vUv.y);
    vec3 baseCol = mix(parchment, parchment * 0.38, bandZone * 0.72);

    // Tall vertical luminous bands tinted by wavelengthToRgb, brighter core at peak intensity.
    vec3 lightColor = mix(uColor, vec3(1.0, 0.98, 0.94), perceived * 0.34);
    vec3 col = baseCol + lightColor * perceived * bandVert * 1.18;

    // Subtle vertical centre reference hairline (y = 0 mm) barely etched into the parchment.
    float centerLine = smoothstep(0.0028, 0.0005, abs(vUv.x - 0.5));
    col = mix(col, vec3(0.75, 0.66, 0.50), centerLine * 0.22);

    // Horizontal intensity profile graph plotted across the bottom third of the screen.
    float graphBase = 0.085;
    float graphHeight = 0.235;
    float graphY = graphBase + graphHeight * intensity;

    // Baseline axis rule for the graph.
    float baseline = smoothstep(0.0045, 0.001, abs(vUv.y - graphBase)) * smoothstep(0.02, 0.05, vUv.x) * smoothstep(0.02, 0.05, 1.0 - vUv.x);
    col = mix(col, vec3(0.86, 0.76, 0.56), baseline * 0.52);

    // Faint tinted fill between the baseline and the plotted intensity curve.
    float insideFill = smoothstep(graphBase - 0.002, graphBase + 0.002, vUv.y)
      * smoothstep(graphY + 0.004, graphY - 0.004, vUv.y);
    col = mix(col, uColor, insideFill * 0.28);

    // Crisp bright curve line tracing the exact Fraunhofer intensity profile.
    float distCurve = abs(vUv.y - graphY);
    float curveLine = smoothstep(0.011, 0.0032, distCurve);
    vec3 curveColor = mix(uColor, vec3(1.0, 0.98, 0.92), 0.55);
    col = mix(col, curveColor, curveLine * 0.96);

    gl_FragColor = vec4(col, 1.0);
  }
`;

/** Exported drawn constants bundled for convenience in shaders and tests. */
export const WAVE_SHADER_CONSTANTS = {
  sourceX: SOURCE_X,
  slitX: SLIT_X,
  screenX: SCREEN_X,
  screenHalfWidth: SCREEN.halfWidth,
  minHalfSpan: SLIT_DRAWN_SPAN.minHalfZ,
  maxHalfSpan: SLIT_DRAWN_SPAN.maxHalfZ,
} as const;
