import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

interface NeuralBrainFieldProps {
  isMobile?: boolean;
  reducedMotion?: boolean;
}

interface HubSpark {
  position: THREE.Vector3;
  scale: number;
  phase: number;
  color: THREE.Color;
  hot: boolean;
}

interface DustSample {
  position: THREE.Vector3;
  color: THREE.Color;
}

// Palette matched to the reference neuron-reconstruction render: a cool
// blue/cyan network blanketing the whole "brain" volume, with two warm
// orange/red hub clusters where activity is densest, and a soft green
// hand-off zone between the two.
const HOT_CORE = new THREE.Color("#ff5a2e");
const HOT_MID = new THREE.Color("#ff9a4d");
const COOL_CORE = new THREE.Color("#2f6fe0");
const COOL_MID = new THREE.Color("#3f9ee8");
const CYAN_TIP = new THREE.Color("#7fe0ff");
const GREEN_TIP = new THREE.Color("#5fe6b0");
const HUB_HOT_GLOW = new THREE.Color("#ffb168");
const HUB_COOL_GLOW = new THREE.Color("#bfe9ff");
const STAR_WHITE = new THREE.Color("#eaf4ff");
const STAR_BLUE = new THREE.Color("#8fd0ff");

/**
 * Builds a single organic curve between two points, bowing the midsection
 * outward with decaying jitter so it tapers smoothly into both ends
 * instead of kinking.
 */
function buildOrganicPoints(
  start: THREE.Vector3,
  end: THREE.Vector3,
  segments: number,
  jitter: number,
  ellipsoid: { rx: number; ry: number; rz: number },
): THREE.Vector3[] {
  const points: THREE.Vector3[] = [start.clone()];
  let seedDir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const base = start.clone().lerp(end, t);
    seedDir = seedDir
      .clone()
      .add(new THREE.Vector3((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6))
      .normalize();
    const envelope = Math.sin(Math.PI * t);
    base.addScaledVector(seedDir, jitter * envelope);
    clampToEllipsoid(base, ellipsoid.rx, ellipsoid.ry, ellipsoid.rz, 1.16);
    points.push(base);
  }
  const clampedEnd = clampToEllipsoid(end.clone(), ellipsoid.rx, ellipsoid.ry, ellipsoid.rz, 1.16);
  points.push(clampedEnd);
  return points;
}

/**
 * Builds one tapered, vertex-colored tube along a curve. Radius and color
 * both interpolate from start to end.
 */
function buildTaperedTube(
  curvePoints: THREE.Vector3[],
  tubularSegments: number,
  radialSegments: number,
  radiusStart: number,
  radiusEnd: number,
  colorStart: THREE.Color,
  colorEnd: THREE.Color,
  seed: number,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(curvePoints, false, "catmullrom", 0.4);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const colors: number[] = [];
  const progresses: number[] = [];
  const seeds: number[] = [];
  const indices: number[] = [];
  const tmpColor = new THREE.Color();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const point = curve.getPointAt(t);
    const radius = THREE.MathUtils.lerp(radiusStart, radiusEnd, t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    tmpColor.copy(colorStart).lerp(colorEnd, t);
    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      const nx = cos * N.x + sin * B.x;
      const ny = cos * N.y + sin * B.y;
      const nz = cos * N.z + sin * B.z;
      positions.push(point.x + radius * nx, point.y + radius * ny, point.z + radius * nz);
      colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
      progresses.push(t);
      seeds.push(seed);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = (radialSegments + 1) * i + j;
      const b = (radialSegments + 1) * (i + 1) + j;
      const c = (radialSegments + 1) * (i + 1) + j + 1;
      const d = (radialSegments + 1) * i + j + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("aProgress", new THREE.Float32BufferAttribute(progresses, 1));
  geometry.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 1));
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Evenly distributed points across an ellipsoid surface (golden-angle
 * "Fibonacci sphere" spacing) so hub coverage has no angular gaps —
 * random placement with a modest hub count leaves visible empty wedges
 * between clusters, which is what makes the network read as a spiky
 * star instead of a continuously filled brain.
 */
function fibonacciEllipsoidPoints(count: number, rx: number, ry: number, rz: number): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / Math.max(1, count - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const x = Math.cos(theta) * radiusAtY;
    const z = Math.sin(theta) * radiusAtY;
    points.push(new THREE.Vector3(x * rx, y * ry, z * rz));
  }
  return points;
}

/** Random point on the surface of an ellipsoid with the given radii. */
function pointOnEllipsoid(rx: number, ry: number, rz: number): THREE.Vector3 {
  const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
  return new THREE.Vector3(dir.x * rx, dir.y * ry, dir.z * rz);
}

/**
 * Picks a target point that radiates OUTWARD from `from`, rather than a
 * fully independent random point anywhere on the ellipsoid. Real neuron
 * traces fan out locally from where they already are; picking a totally
 * unrelated random point (as the old version did) produces long straight
 * lines that cross clean through the center of the shape, which is what
 * reads as a tangled "scribble" instead of a combed, radiating brain.
 */
function outwardPoint(from: THREE.Vector3, rx: number, ry: number, rz: number, spread: number): THREE.Vector3 {
  const nx = from.x / rx;
  const ny = from.y / ry;
  const nz = from.z / rz;
  let dir = new THREE.Vector3(nx, ny, nz);
  if (dir.lengthSq() < 1e-6) dir = pointOnEllipsoid(1, 1, 1);
  dir.normalize();
  const cone = new THREE.Vector3(
    (Math.random() - 0.5) * spread,
    (Math.random() - 0.5) * spread,
    (Math.random() - 0.5) * spread,
  );
  dir.add(cone).normalize();
  return new THREE.Vector3(dir.x * rx, dir.y * ry, dir.z * rz);
}

/**
 * Pulls a point back toward the ellipsoid surface if it strayed past the
 * given margin, keeping the whole structure inside a contained, readable
 * oval silhouette instead of letting jitter fling occasional spikes far
 * outside the "brain" shape.
 */
function clampToEllipsoid(point: THREE.Vector3, rx: number, ry: number, rz: number, margin: number): THREE.Vector3 {
  const d = Math.sqrt((point.x / rx) ** 2 + (point.y / ry) ** 2 + (point.z / rz) ** 2);
  if (d > margin) {
    const scale = margin / d;
    point.multiplyScalar(scale);
  }
  return point;
}

/**
 * Grows one branch (with optional nested children) from a start point,
 * pushing tapered tube geometry into `tubeGeometries` and recording a
 * handful of points along the way as star-dust sample locations.
 */
function growBranch(
  start: THREE.Vector3,
  colorStart: THREE.Color,
  colorEnd: THREE.Color,
  radiusStart: number,
  radiusEnd: number,
  reach: [number, number],
  segments: number,
  jitter: number,
  tubularSegments: number,
  radialSegments: number,
  rx: number,
  ry: number,
  rz: number,
  tubeGeometries: THREE.BufferGeometry[],
  dustSamples: DustSample[],
  seedRef: { n: number },
  depth: number,
  maxDepth: number,
  childChance: number,
  childrenPerBranch: number,
) {
  const spread = depth === 0 ? 0.68 : 0.48;
  const target = outwardPoint(start, rx, ry, rz, spread);
  const [minReach, maxReach] = reach;
  const reachAmt = minReach + Math.random() * (maxReach - minReach);
  const end = start.clone().lerp(target, reachAmt);
  const points = buildOrganicPoints(start, end, segments, jitter, { rx, ry, rz });
  const seed = (seedRef.n += 1) * 0.37;

  tubeGeometries.push(
    buildTaperedTube(points, tubularSegments, radialSegments, radiusStart, radiusEnd, colorStart, colorEnd, seed),
  );

  // Sample a couple of interior points as star-dust locations, biased to
  // the outer half of the branch (mirrors the little white flecks that sit
  // along the neuron traces in the reference image).
  const dustCount = depth === 0 ? 2 : 1;
  for (let d = 0; d < dustCount; d++) {
    const idx = Math.min(points.length - 2, Math.floor(points.length * (0.55 + Math.random() * 0.4)));
    dustSamples.push({ position: points[idx].clone(), color: colorEnd.clone() });
  }

  if (depth >= maxDepth) return;

  for (let c = 0; c < childrenPerBranch; c++) {
    if (Math.random() > childChance) continue;
    const branchStart = points[1 + Math.floor(Math.random() * (points.length - 2))];
    const nextColorEnd = Math.random() < 0.35 ? GREEN_TIP : colorEnd;
    growBranch(
      branchStart,
      colorEnd,
      nextColorEnd,
      radiusStart * 0.42,
      radiusEnd * 0.5,
      [0.65, 1.05],
      Math.max(3, segments - 1),
      jitter * 0.5,
      Math.max(6, tubularSegments - 6),
      Math.max(3, radialSegments - 1),
      rx,
      ry,
      rz,
      tubeGeometries,
      dustSamples,
      seedRef,
      depth + 1,
      maxDepth,
      childChance * 0.55,
      childrenPerBranch,
    );
  }
}

function buildBrainGeometry(density: "high" | "low") {
  const isLow = density === "low";
<<<<<<< HEAD
  const rx = 5.9;
  const ry = 4.6;
  const rz = 4.55;

  // Keep the denser, fuller brain silhouette from the current art direction,
  // while letting the mobile profile slightly thicken and reduce branch count.
  const hotHubCount = 2;
  const coolHubCount = isLow ? 8 : 11;
  const primaryPerHot = isLow ? 5 : 8;
  const primaryPerCool = isLow ? 4 : 6;
  const childrenPerPrimary = isLow ? 2 : 4;
  const maxDepth = isLow ? 2 : 3;
  const tubularSegments = isLow ? 14 : 18;
  const radialSegments = isLow ? 4 : 5;
  const radiusMul = isLow ? 1.55 : 1;
=======
  const rx = 5.15;
  const ry = 4.85;
  const rz = 4.7;

  // Denser hub coverage across the whole ellipsoid so the network reads as
  // a full, fuzzy "wire ball" rather than a handful of isolated spokes,
  // matching the reference neuron-reconstruction render. Mobile ("low")
  // keeps branch/hub counts close to desktop so the SHAPE reads the same
  // on both — the performance saving instead comes from lower per-tube
  // polygon resolution (tubularSegments/radialSegments), which is far
  // less visually noticeable than thinning out the structure itself.
  const hotHubCount = 2;
  const coolHubCount = isLow ? 14 : 16;
  const primaryPerHot = isLow ? 7 : 8;
  const primaryPerCool = isLow ? 6 : 7;
  const childrenPerPrimary = isLow ? 3 : 4;
  const maxDepth = isLow ? 3 : 3;
  const tubularSegments = isLow ? 11 : 18;
  const radialSegments = isLow ? 3 : 5;
  const radiusMul = isLow ? 1.25 : 1;
>>>>>>> 279fcf0 (Refine neural brain breathing animation)

  const tubeGeometries: THREE.BufferGeometry[] = [];
  const dustSamples: DustSample[] = [];
  const hubSparks: HubSpark[] = [];
  const seedRef = { n: 0 };

  // Two asymmetric "hot" activity clusters, offset from center like the
  // reference render, connected outward into the cooler blue canopy.
  const hotAnchors = [
<<<<<<< HEAD
    new THREE.Vector3(-rx * 0.3, -ry * 0.2, rz * 0.16),
    new THREE.Vector3(rx * 0.16, ry * 0.08, -rz * 0.08),
=======
    new THREE.Vector3(-rx * 0.16, -ry * 0.14, rz * 0.1),
    new THREE.Vector3(rx * 0.1, ry * 0.06, -rz * 0.06),
>>>>>>> 279fcf0 (Refine neural brain breathing animation)
  ];

  for (let h = 0; h < hotHubCount; h++) {
    const jitterVec = new THREE.Vector3(
      (Math.random() - 0.5) * rx * 0.2,
      (Math.random() - 0.5) * ry * 0.2,
      (Math.random() - 0.5) * rz * 0.2,
    );
    const hub = hotAnchors[h].clone().add(jitterVec);
    hubSparks.push({
      position: hub,
      scale: 0.17 + Math.random() * 0.08,
      phase: Math.random() * Math.PI * 2,
      color: HUB_HOT_GLOW,
      hot: true,
    });

    for (let p = 0; p < primaryPerHot; p++) {
      growBranch(
        hub,
        HOT_CORE,
        Math.random() < 0.5 ? HOT_MID : COOL_MID,
        (0.05 + Math.random() * 0.018) * radiusMul,
        0.008 * radiusMul,
<<<<<<< HEAD
        [0.6, 0.98],
        4,
        0.9 + Math.random() * 0.55,
=======
        [0.95, 1.5],
        5,
        0.55 + Math.random() * 0.3,
>>>>>>> 279fcf0 (Refine neural brain breathing animation)
        tubularSegments,
        radialSegments,
        rx,
        ry,
        rz,
        tubeGeometries,
        dustSamples,
        seedRef,
        0,
        maxDepth,
        0.88,
        childrenPerPrimary,
      );
    }
  }

  const coolHubAnchors = fibonacciEllipsoidPoints(coolHubCount, rx, ry, rz);

  for (let h = 0; h < coolHubCount; h++) {
<<<<<<< HEAD
=======
    // Even angular coverage (no gaps between clusters), with each hub
    // pulled inward to a random depth so hubs sit at varied radii rather
    // than all sitting exactly on the outer shell.
>>>>>>> 279fcf0 (Refine neural brain breathing animation)
    const depthFrac = 0.38 + Math.random() * 0.55;
    const hub = coolHubAnchors[h].clone().multiplyScalar(depthFrac);
    hubSparks.push({
      position: hub,
      scale: 0.06 + Math.random() * 0.05,
      phase: Math.random() * Math.PI * 2,
      color: HUB_COOL_GLOW,
      hot: false,
    });

    for (let p = 0; p < primaryPerCool; p++) {
      growBranch(
        hub,
        COOL_CORE,
        Math.random() < 0.3 ? GREEN_TIP : CYAN_TIP,
        (0.032 + Math.random() * 0.014) * radiusMul,
        0.006 * radiusMul,
<<<<<<< HEAD
        [0.6, 0.98],
        4,
        0.8 + Math.random() * 0.5,
=======
        [0.95, 1.5],
        5,
        0.45 + Math.random() * 0.28,
>>>>>>> 279fcf0 (Refine neural brain breathing animation)
        tubularSegments,
        radialSegments,
        rx,
        ry,
        rz,
        tubeGeometries,
        dustSamples,
        seedRef,
        0,
        maxDepth,
        0.8,
        childrenPerPrimary,
      );
    }
  }

  const merged = mergeGeometries(tubeGeometries, false);
  tubeGeometries.forEach((g) => g.dispose());
  return { geometry: merged, hubSparks, dustSamples, radii: { rx, ry, rz } };
}

/** Builds a THREE.Points geometry with size + twinkle-phase attributes. */
function buildPointCloud(positions: THREE.Vector3[], colors: THREE.Color[], sizeRange: [number, number]) {
  const pos: number[] = [];
  const col: number[] = [];
  const size: number[] = [];
  const phase: number[] = [];
  for (let i = 0; i < positions.length; i++) {
    const p = positions[i];
    pos.push(p.x, p.y, p.z);
    const c = colors[i];
    col.push(c.r, c.g, c.b);
    size.push(THREE.MathUtils.lerp(sizeRange[0], sizeRange[1], Math.random()));
    phase.push(Math.random() * Math.PI * 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geometry.setAttribute("aSize", new THREE.Float32BufferAttribute(size, 1));
  geometry.setAttribute("aPhase", new THREE.Float32BufferAttribute(phase, 1));
  return geometry;
}

function buildStarfield(count: number, radius: number) {
  const positions: THREE.Vector3[] = [];
  const colors: THREE.Color[] = [];
  for (let i = 0; i < count; i++) {
    // Spherical shell with soft radial spread so stars read at varied
    // depths instead of a flat dome.
    const r = radius * (0.5 + Math.random() * 0.5);
    const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    positions.push(dir.multiplyScalar(r));
    colors.push(Math.random() < 0.8 ? STAR_WHITE : STAR_BLUE);
  }
  return buildPointCloud(positions, colors, [0.6, 2.1]);
}

const tubeVertexShader = `
  attribute vec3 color;
  attribute float aProgress;
  attribute float aSeed;
  varying vec3 vColor;
  varying float vProgress;
  varying float vSeed;
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vColor = color;
    vProgress = aProgress;
    vSeed = aSeed;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

// Brighter base + wider fresnel rim so thin fibers stay clearly readable
// against the black background, closer to the glowing look of the
// reference render, while still pulsing traveling light along branches.
const tubeFragmentShader = `
  uniform float uTime;
  uniform float uAnimate;
  uniform vec3 uGlow;
  varying vec3 vColor;
  varying float vProgress;
  varying float vSeed;
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vec3 viewDir = normalize(vViewPosition);
    float fresnel = pow(1.0 - clamp(dot(viewDir, normalize(vNormal)), 0.0, 1.0), 2.0);

    float pulse = 0.0;
    if (uAnimate > 0.5) {
      float wave = fract(vProgress * 2.4 - uTime * 0.32 + vSeed);
      pulse = smoothstep(0.86, 1.0, wave) * 0.9;
    }

    vec3 base = vColor * (0.78 + 0.5 * fresnel);
    vec3 finalColor = base + uGlow * pulse * vColor;
    float alpha = 0.68 + fresnel * 0.3 + pulse * 0.45;
    gl_FragColor = vec4(finalColor, clamp(alpha, 0.0, 1.0));
  }
`;

const pointVertexShader = `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uAnimate;
  uniform float uPixelRatio;
  uniform float uBaseSize;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vColor = color;
    float twinkle = uAnimate > 0.5
      ? 0.55 + 0.45 * sin(uTime * (1.1 + fract(aPhase)) + aPhase * 6.2831)
      : 0.85;
    vTwinkle = twinkle;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uBaseSize * uPixelRatio * twinkle * (28.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const pointFragmentShader = `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float core = smoothstep(0.5, 0.0, d);
    float glow = smoothstep(0.5, 0.15, d) * 0.6;
    float alpha = clamp(core + glow, 0.0, 1.0) * vTwinkle;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

/**
 * A single animated neural-network "brain": a merged mesh of organic,
 * tapered branches radiating from warm and cool glowing hubs, wrapped in
 * fine star-dust along the traces and a slow twinkling starfield behind
 * it — the whole scene rotates and drifts continuously, echoing the
 * reference neuron-reconstruction / deep-space look.
 */
export default function NeuralBrainField({ isMobile = false, reducedMotion = false }: NeuralBrainFieldProps) {
  const brainGroup = useRef<THREE.Group>(null);
  const starGroup = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const dustMaterialRef = useRef<THREE.ShaderMaterial>(null);
  const starMaterialRef = useRef<THREE.ShaderMaterial>(null);
  const sparkRefs = useRef<THREE.Mesh[]>([]);
  const pointer = useRef({ x: 0, y: 0 });
  // Drives the "gather close, rotate 3 full turns, drift apart wide, repeat"
  // breathing loop: scale eases between a wide/dispersed state and a close/
  // assembled state, with exactly 3 rotations counted (not time-based) while
  // fully gathered so the rotation count stays exact regardless of frame rate.
  const cycleRef = useRef({ phase: "approach" as "approach" | "rotate" | "retreat", t: 0, spun: 0 });

  const { geometry, hubSparks, dustSamples } = useMemo(
    () => buildBrainGeometry(isMobile ? "low" : "high"),
    [isMobile],
  );

  const dustGeometry = useMemo(
    () => buildPointCloud(dustSamples.map((d) => d.position), dustSamples.map(() => STAR_WHITE), [0.75, 1.7]),
    [dustSamples],
  );

  const starGeometry = useMemo(() => buildStarfield(isMobile ? 800 : 1900, 34), [isMobile]);

  const tubeUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAnimate: { value: reducedMotion ? 0 : 1 },
      uGlow: { value: new THREE.Vector3(1, 0.75, 0.45) },
    }),
    [reducedMotion],
  );

  const dustUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAnimate: { value: reducedMotion ? 0 : 1 },
      uPixelRatio: { value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1 },
      uBaseSize: { value: 1.5 },
    }),
    [reducedMotion],
  );

  const starUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAnimate: { value: reducedMotion ? 0 : 1 },
      uPixelRatio: { value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1 },
      uBaseSize: { value: 1.3 },
    }),
    [reducedMotion],
  );

  useFrame((state, delta) => {
    const dt = reducedMotion ? 0 : delta;

    if (materialRef.current) materialRef.current.uniforms.uTime.value += dt;
    if (dustMaterialRef.current) dustMaterialRef.current.uniforms.uTime.value += dt;
    if (starMaterialRef.current) starMaterialRef.current.uniforms.uTime.value += dt;

    if (brainGroup.current) {
      // On mobile the layout stacks text above the portrait photo, so the
      // portrait now sits roughly centered instead of off to the side.
      // Shift the whole brain up so it lives mostly behind the headline
      // text instead of directly behind (and visually clashing with) the
      // photo below it.
      const baseY = isMobile ? 3.5 : 0;
      const baseScale = isMobile ? 0.58 : 1;

      if (!reducedMotion) {
        // Breathing loop: the network eases from spread-wide-apart down
        // to tightly gathered ("come closer"), holds gathered for exactly
        // 3 full rotations (counted, not timed, so it's frame-rate
        // independent), then eases back out wide/separated and repeats.
        // A uniform scale up/down naturally spreads or pulls together
        // every branch point since they're all positioned relative to
        // this group's local origin.
        const GATHERED_SCALE = 0.62;
        const SPREAD_SCALE = 1.08;
        const APPROACH_SECONDS = 2.8;
        const RETREAT_SECONDS = 2.8;
        const ROTATE_SPEED = 0.55; // rad/sec while gathered
        const AMBIENT_ROTATE_SPEED = 0.055; // slow drift while approaching/retreating
        const THREE_TURNS = Math.PI * 2 * 3;

        const cycle = cycleRef.current;
        cycle.t += delta;

        let cycleScale = GATHERED_SCALE;
        if (cycle.phase === "approach") {
          // Coming closer together: spread -> gathered.
          const p = Math.min(1, cycle.t / APPROACH_SECONDS);
          const eased = 0.5 - 0.5 * Math.cos(Math.PI * p);
          cycleScale = THREE.MathUtils.lerp(SPREAD_SCALE, GATHERED_SCALE, eased);
          brainGroup.current.rotation.y += delta * AMBIENT_ROTATE_SPEED;
          if (p >= 1) {
            cycle.phase = "rotate";
            cycle.t = 0;
            cycle.spun = 0;
          }
        } else if (cycle.phase === "rotate") {
          cycleScale = GATHERED_SCALE;
          const step = delta * ROTATE_SPEED;
          brainGroup.current.rotation.y += step;
          cycle.spun += step;
          if (cycle.spun >= THREE_TURNS) {
            cycle.phase = "retreat";
            cycle.t = 0;
          }
        } else {
          // Separating and going wider: gathered -> spread.
          const p = Math.min(1, cycle.t / RETREAT_SECONDS);
          const eased = 0.5 - 0.5 * Math.cos(Math.PI * p);
          cycleScale = THREE.MathUtils.lerp(GATHERED_SCALE, SPREAD_SCALE, eased);
          brainGroup.current.rotation.y += delta * AMBIENT_ROTATE_SPEED;
          if (p >= 1) {
            cycle.phase = "approach";
            cycle.t = 0;
          }
        }

        brainGroup.current.scale.setScalar(baseScale * cycleScale);

        // Gentle bob and tilt wobble — the "always alive, never static"
        // motion from the Gemini hero, applied to the brain instead of a
        // gradient blob.
        brainGroup.current.rotation.x = 0.15 + Math.sin(state.clock.getElapsedTime() * 0.09) * 0.07;
        brainGroup.current.position.y = baseY + Math.sin(state.clock.getElapsedTime() * 0.16) * 0.18;

        if (!isMobile) {
          pointer.current.x += (state.pointer.x * 0.4 - pointer.current.x) * 0.04;
          pointer.current.y += (state.pointer.y * 0.28 - pointer.current.y) * 0.04;
          brainGroup.current.rotation.y += pointer.current.x * 0.06;
          brainGroup.current.rotation.x += pointer.current.y * 0.04;
        }
      } else {
        brainGroup.current.position.y = baseY;
        brainGroup.current.scale.setScalar(baseScale);
      }
    }

    if (starGroup.current && !reducedMotion) {
      // Slower, independent drift so the starfield reads as a distant
      // backdrop the brain rotates in front of (parallax depth cue).
      starGroup.current.rotation.y += delta * 0.008;
      starGroup.current.rotation.x += delta * 0.003;
    }

    if (!reducedMotion) {
      const t = state.clock.getElapsedTime();
      sparkRefs.current.forEach((mesh, i) => {
        const spark = hubSparks[i];
        if (!mesh || !spark) return;
        const speed = spark.hot ? 1.6 : 1.2;
        const pulse = 0.75 + Math.sin(t * speed + spark.phase) * (spark.hot ? 0.4 : 0.3);
        mesh.scale.setScalar(spark.scale * pulse);
      });
    }
  });

  return (
    <group>
      <group ref={starGroup}>
        <points geometry={starGeometry}>
          <shaderMaterial
            ref={starMaterialRef}
            uniforms={starUniforms}
            vertexShader={pointVertexShader}
            fragmentShader={pointFragmentShader}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            vertexColors
          />
        </points>
      </group>

<<<<<<< HEAD
      <group ref={brainGroup} rotation={[0.15, 0.4, 0]} scale={isMobile ? 0.58 : 1}>
=======
      <group ref={brainGroup} rotation={[0.15, 0.4, 0]} scale={isMobile ? 0.58 * 1.08 : 1.08}>
>>>>>>> 279fcf0 (Refine neural brain breathing animation)
        <mesh geometry={geometry}>
          <shaderMaterial
            ref={materialRef}
            uniforms={tubeUniforms}
            vertexShader={tubeVertexShader}
            fragmentShader={tubeFragmentShader}
            transparent
            depthWrite
            depthTest
            blending={THREE.NormalBlending}
            side={THREE.FrontSide}
          />
        </mesh>

        <points geometry={dustGeometry}>
          <shaderMaterial
            ref={dustMaterialRef}
            uniforms={dustUniforms}
            vertexShader={pointVertexShader}
            fragmentShader={pointFragmentShader}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            vertexColors
          />
        </points>

        {hubSparks.map((spark, i) => (
          <mesh
            key={i}
            position={spark.position}
            ref={(el) => {
              if (el) sparkRefs.current[i] = el;
            }}
          >
            <sphereGeometry args={[spark.scale, 12, 12]} />
            <meshBasicMaterial color={spark.color} transparent opacity={0.92} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
