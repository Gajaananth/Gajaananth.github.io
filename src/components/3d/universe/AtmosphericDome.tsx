import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { universeState } from "./universeState";

const domeVertexShader = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const domeFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  varying vec3 vWorldDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(
        mix(hash(i + vec3(0, 0, 0)), hash(i + vec3(1, 0, 0)), f.x),
        mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x),
        f.y
      ),
      mix(
        mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
        mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.02 + vec3(0.17, -0.23, 0.31);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float horizon = 1.0 - abs(dir.y);

    // Obsidian black zenith/nadir blending into deep midnight blue horizon
    vec3 obsidian = vec3(0.008, 0.011, 0.022);
    vec3 midnight = vec3(0.020, 0.042, 0.095);
    vec3 deepSlate = vec3(0.032, 0.075, 0.165);
    vec3 electricHint = vec3(0.08, 0.36, 0.78);

    vec3 col = mix(obsidian, midnight, pow(horizon, 1.8));

    // Volumetric cosmic veil drifting subtly with time & scroll depth
    vec3 flowPos = dir * 2.6 + vec3(uTime * 0.012, uScroll * 0.65, -uTime * 0.008);
    float nebula = fbm(flowPos);
    float veil = smoothstep(0.42, 0.84, nebula) * pow(horizon, 1.15);

    float band = smoothstep(0.55, 0.92, fbm(dir * 4.2 - vec3(uScroll * 0.9, uTime * 0.015, 0.0)));

    col += deepSlate * veil * 0.85;
    col += electricHint * band * veil * 0.24;

    // Subtle distant horizon glow along -Z corridor
    float corridorGlow = pow(max(0.0, dot(dir, normalize(vec3(0.05, 0.08, -1.0)))), 5.0);
    col += electricHint * corridorGlow * (0.14 + 0.12 * sin(uScroll * 3.14159));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export default function AtmosphericDome({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScroll: { value: 0 },
    }),
    [],
  );

  useFrame((_, delta) => {
    if (!matRef.current) return;
    if (!reducedMotion) {
      matRef.current.uniforms.uTime.value += Math.min(delta, 0.05);
    }
    matRef.current.uniforms.uScroll.value = THREE.MathUtils.lerp(
      matRef.current.uniforms.uScroll.value,
      universeState.scrollProgress,
      0.06,
    );
  });

  return (
    <mesh renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[140, 32, 24]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={domeVertexShader}
        fragmentShader={domeFragmentShader}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}
