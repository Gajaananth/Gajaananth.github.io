import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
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
}

// Brand palette pulled from index.css so the brain reads as part of the
// site rather than a bolted-on effect: hot magenta/violet core cooling
// out to cyan at the branch tips.
const CORE_COLOR = new THREE.Color("#f28bff");
const MID_COLOR = new THREE.Color("#8b7bff");
const TIP_COLOR = new THREE.Color("#5fd4ff");
const SPARK_COLOR = new THREE.Color("#ffd9a0");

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
): THREE.Vector3[] {
  const points: THREE.Vector3[] = [start.clone()];
  let seedDir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const base = start.clone().lerp(end, t);
    // Rotate the offset direction gradually so branches curve rather than
    // zig-zag, then fade the displacement to zero at both endpoints.
    seedDir = seedDir
      .clone()
      .add(new THREE.Vector3((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6))
      .normalize();
    const envelope = Math.sin(Math.PI * t);
    base.addScaledVector(seedDir, jitter * envelope);
    points.push(base);
  }
  points.push(end.clone());
  return points;
}

/**
 * Builds one tapered, vertex-colored tube along a curve. Radius and color
 * both interpolate from start to end so a single branch can read as
 * "thick + hot near the core" fading to "thin + cool at the tip".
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

/** Random point on the surface of an ellipsoid with the given radii. */
function pointOnEllipsoid(rx: number, ry: number, rz: number): THREE.Vector3 {
  const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
  return new THREE.Vector3(dir.x * rx, dir.y * ry, dir.z * rz);
}

/** Random point inside an ellipsoid, biased toward the center. */
function pointInEllipsoid(rx: number, ry: number, rz: number, bias: number): THREE.Vector3 {
  const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
  const r = Math.pow(Math.random(), bias);
  return new THREE.Vector3(dir.x * rx * r, dir.y * ry * r, dir.z * rz * r);
}

function buildBrainGeometry(density: "high" | "low") {
  const isLow = density === "low";
  const rx = 5.6;
  const ry = 4.4;
  const rz = 4.4;

  const hubCount = isLow ? 5 : 9;
  const primaryPerHub = isLow ? 4 : 7;
  const childrenPerPrimary = isLow ? 1 : 2;
  const tubularSegments = isLow ? 12 : 22;
  const radialSegments = isLow ? 3 : 5;

  const tubeGeometries: THREE.BufferGeometry[] = [];
  const hubSparks: HubSpark[] = [];
  let seedCounter = 0;

  for (let h = 0; h < hubCount; h++) {
    const hub = pointInEllipsoid(rx * 0.55, ry * 0.55, rz * 0.55, 1.6);
    hubSparks.push({
      position: hub,
      scale: 0.09 + Math.random() * 0.07,
      phase: Math.random() * Math.PI * 2,
      color: SPARK_COLOR,
    });

    for (let p = 0; p < primaryPerHub; p++) {
      const surfaceTarget = pointOnEllipsoid(rx, ry, rz);
      const midReach = 0.55 + Math.random() * 0.35;
      const primaryEnd = hub.clone().lerp(surfaceTarget, midReach);
      const primaryPoints = buildOrganicPoints(hub, primaryEnd, 4, 0.9 + Math.random() * 0.6);
      const primarySeed = (seedCounter += 1) * 0.37;
      tubeGeometries.push(
        buildTaperedTube(
          primaryPoints,
          tubularSegments,
          radialSegments,
          0.045 + Math.random() * 0.02,
          0.008,
          CORE_COLOR,
          MID_COLOR,
          primarySeed,
        ),
      );

      for (let c = 0; c < childrenPerPrimary; c++) {
        const branchStart = primaryPoints[1 + Math.floor(Math.random() * (primaryPoints.length - 2))];
        const branchTarget = pointOnEllipsoid(rx, ry, rz);
        const childEnd = branchStart.clone().lerp(branchTarget, 0.6 + Math.random() * 0.3);
        const childPoints = buildOrganicPoints(branchStart, childEnd, 3, 0.5 + Math.random() * 0.4);
        const childSeed = (seedCounter += 1) * 0.37;
        tubeGeometries.push(
          buildTaperedTube(
            childPoints,
            Math.max(6, tubularSegments - 6),
            Math.max(3, radialSegments - 1),
            0.016,
            0.003,
            MID_COLOR,
            TIP_COLOR,
            childSeed,
          ),
        );
      }
    }
  }

  const merged = mergeGeometries(tubeGeometries, false);
  tubeGeometries.forEach((g) => g.dispose());
  return { geometry: merged, hubSparks, radii: { rx, ry, rz } };
}

const vertexShader = `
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

const fragmentShader = `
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
      pulse = smoothstep(0.86, 1.0, wave) * 0.85;
    }

    vec3 base = vColor * (0.5 + 0.55 * fresnel);
    vec3 finalColor = base + uGlow * pulse;
    float alpha = 0.5 + fresnel * 0.35 + pulse * 0.45;
    gl_FragColor = vec4(finalColor, clamp(alpha, 0.0, 1.0));
  }
`;

/**
 * A single animated neural-network "brain": one merged mesh of organic,
 * tapered branches radiating from a handful of glowing hubs, with light
 * pulses continuously traveling outward along the branches. Replaces the
 * previous scattered-shapes ambient field with one clean, cohesive
 * centerpiece, in the spirit of a soft flowing hero background.
 */
export default function NeuralBrainField({ isMobile = false, reducedMotion = false }: NeuralBrainFieldProps) {
  const group = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const sparkRefs = useRef<THREE.Mesh[]>([]);
  const pointer = useRef({ x: 0, y: 0 });

  const { geometry, hubSparks } = useMemo(() => buildBrainGeometry(isMobile ? "low" : "high"), [isMobile]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAnimate: { value: reducedMotion ? 0 : 1 },
      uGlow: { value: new THREE.Vector3(1, 0.85, 0.6) },
    }),
    [reducedMotion],
  );

  useFrame((state, delta) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value += reducedMotion ? 0 : delta;
    }

    if (group.current) {
      if (!reducedMotion) {
        group.current.rotation.y += delta * 0.045;
        group.current.rotation.x = Math.sin(state.clock.getElapsedTime() * 0.08) * 0.06;

        if (!isMobile) {
          pointer.current.x += (state.pointer.x * 0.35 - pointer.current.x) * 0.04;
          pointer.current.y += (state.pointer.y * 0.25 - pointer.current.y) * 0.04;
          group.current.rotation.y += pointer.current.x * 0.06;
          group.current.rotation.x += pointer.current.y * 0.04;
        }
      }
    }

    if (!reducedMotion) {
      const t = state.clock.getElapsedTime();
      sparkRefs.current.forEach((mesh, i) => {
        const spark = hubSparks[i];
        if (!mesh || !spark) return;
        const pulse = 0.75 + Math.sin(t * 1.4 + spark.phase) * 0.35;
        mesh.scale.setScalar(spark.scale * pulse);
      });
    }
  });

  return (
    <group ref={group} rotation={[0.15, 0.4, 0]}>
      <mesh geometry={geometry}>
        <shaderMaterial
          ref={materialRef}
          uniforms={uniforms}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>

      {hubSparks.map((spark, i) => (
        <mesh
          key={i}
          position={spark.position}
          ref={(el) => {
            if (el) sparkRefs.current[i] = el;
          }}
        >
          <sphereGeometry args={[spark.scale, 10, 10]} />
          <meshBasicMaterial color={spark.color} transparent opacity={0.9} toneMapped={false} />
        </mesh>
      ))}

      {!reducedMotion && (
        <Sparkles
          count={isMobile ? 40 : 110}
          scale={[13, 10, 9]}
          size={1.6}
          speed={0.25}
          color="#a9e2ff"
          opacity={0.45}
        />
      )}
    </group>
  );
}
