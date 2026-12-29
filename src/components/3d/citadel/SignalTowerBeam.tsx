import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const BEAM_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BEAM_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uAccent;
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying vec3 vViewDir;

  void main() {
    float bottomFade = smoothstep(0.0, 0.08, vUv.y);
    float topFade = pow(1.0 - smoothstep(0.06, 0.98, vUv.y), 1.6);
    float ndotv = clamp(abs(dot(normalize(vViewNormal), normalize(vViewDir))), 0.0, 1.0);
    float edgeFade = pow(ndotv, 2.2);
    float flicker = 0.88 + 0.08 * sin(uTime * 1.6) + 0.04 * sin(uTime * 4.7 + vUv.y * 5.0);

    vec3 innerCol = mix(vec3(0.82, 0.78, 1.0), uAccent, 0.35);
    vec3 outerCol = uAccent * 0.72;
    vec3 col = mix(outerCol, innerCol, pow(ndotv, 1.2) * (1.0 - vUv.y * 0.45));

    float alpha = bottomFade * topFade * edgeFade * flicker * uIntensity;
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

interface SignalTowerBeamProps {
  position?: [number, number, number];
  height?: number;
  bottomRadius?: number;
  topRadius?: number;
  intensity?: number;
  accentColor?: string;
  reducedMotion?: boolean;
}

export function SignalTowerBeam({
  position = [0, 38, -180],
  height = 72,
  bottomRadius = 0.72,
  topRadius = 0.18,
  intensity = 0.48,
  accentColor = "#b5a0ff",
  reducedMotion = false,
}: SignalTowerBeamProps) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const [uniforms] = useState(() => ({
    uTime: { value: 0 },
    uIntensity: { value: intensity },
    uAccent: { value: new THREE.Color(accentColor) },
  }));

  useFrame((state) => {
    if (!matRef.current) return;
    if (!reducedMotion) {
      matRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
    }
    matRef.current.uniforms.uIntensity.value = THREE.MathUtils.lerp(
      matRef.current.uniforms.uIntensity.value,
      intensity,
      0.08,
    );
    matRef.current.uniforms.uAccent.value.set(accentColor);
  });

  return (
    <mesh position={position} renderOrder={4} frustumCulled={false}>
      <cylinderGeometry args={[topRadius, bottomRadius, height, 20, 1, true]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={BEAM_VERTEX_SHADER}
        fragmentShader={BEAM_FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.FrontSide}
      />
    </mesh>
  );
}
