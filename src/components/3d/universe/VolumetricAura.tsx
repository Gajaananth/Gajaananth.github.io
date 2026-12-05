import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const auraVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const auraFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorInner;
  uniform vec3 uColorOuter;
  uniform float uIntensity;
  varying vec2 vUv;

  void main() {
    vec2 centered = vUv * 2.0 - 1.0;
    float dist = length(centered);
    float angle = atan(centered.y, centered.x);

    // Smooth radial volumetric falloff
    float core = exp(-dist * dist * 4.8);
    float halo = exp(-dist * 2.4) * 0.45;

    // Subtle rotating volumetric rays
    float rays = 0.85 + 0.15 * sin(angle * 6.0 + uTime * 0.35) * cos(angle * 4.0 - uTime * 0.22);
    float mask = smoothstep(1.0, 0.15, dist);

    vec3 col = mix(uColorOuter, uColorInner, core);
    float alpha = (core * 0.55 + halo) * rays * mask * uIntensity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
  }
`;

interface VolumetricAuraProps {
  position?: [number, number, number];
  scale?: number;
  colorInner?: string;
  colorOuter?: string;
  intensity?: number;
  reducedMotion?: boolean;
}

export default function VolumetricAura({
  position = [0, 0, 0],
  scale = 7,
  colorInner = "#78c8ff",
  colorOuter = "#103b8c",
  intensity = 0.72,
  reducedMotion = false,
}: VolumetricAuraProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColorInner: { value: new THREE.Color(colorInner) },
      uColorOuter: { value: new THREE.Color(colorOuter) },
      uIntensity: { value: intensity },
    }),
    [colorInner, colorOuter, intensity],
  );

  useFrame((state, delta) => {
    if (matRef.current && !reducedMotion) {
      matRef.current.uniforms.uTime.value += Math.min(delta, 0.05);
    }
    if (meshRef.current) {
      meshRef.current.quaternion.copy(state.camera.quaternion);
    }
  });

  return (
    <mesh ref={meshRef} position={position} scale={scale} renderOrder={-1}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={auraVertexShader}
        fragmentShader={auraFragmentShader}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}
