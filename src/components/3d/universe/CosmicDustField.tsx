import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const starVertexShader = /* glsl */ `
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
      ? 0.62 + 0.38 * sin(uTime * (0.9 + fract(aPhase) * 0.8) + aPhase * 6.2831)
      : 0.85;
    vTwinkle = twinkle;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uBaseSize * uPixelRatio * twinkle * (34.0 / max(1.0, -mvPosition.z));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const starFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float core = smoothstep(0.32, 0.0, d);
    float halo = smoothstep(0.5, 0.08, d) * 0.42;
    float alpha = clamp(core + halo, 0.0, 1.0) * vTwinkle;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

function createPointCloud(
  count: number,
  buildPoint: (index: number) => { pos: [number, number, number]; color: THREE.Color; size: number },
) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const { pos, color, size } = buildPoint(i);
    positions[i * 3] = pos[0];
    positions[i * 3 + 1] = pos[1];
    positions[i * 3 + 2] = pos[2];
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
    sizes[i] = size;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  return geometry;
}

interface CosmicDustFieldProps {
  isMobile?: boolean;
  reducedMotion?: boolean;
}

export default function CosmicDustField({ isMobile = false, reducedMotion = false }: CosmicDustFieldProps) {
  const starGroup = useRef<THREE.Group>(null);
  const dustGroup = useRef<THREE.Group>(null);
  const starMatRef = useRef<THREE.ShaderMaterial>(null);
  const dustMatRef = useRef<THREE.ShaderMaterial>(null);

  const starGeometry = useMemo(() => {
    const count = isMobile ? 650 : 1400;
    const white = new THREE.Color("#e8f2ff");
    const silver = new THREE.Color("#a9c0de");
    const iceBlue = new THREE.Color("#69b7ff");
    return createPointCloud(count, () => {
      const r = 48 + Math.random() * 54;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const pick = Math.random();
      const color = pick < 0.65 ? white : pick < 0.88 ? silver : iceBlue;
      return {
        pos: [
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi) - 18,
        ],
        color,
        size: 0.7 + Math.random() * 1.4,
      };
    });
  }, [isMobile]);

  const dustGeometry = useMemo(() => {
    const count = isMobile ? 160 : 380;
    const electric = new THREE.Color("#4fa8ff");
    const silver = new THREE.Color("#9ab6d8");
    return createPointCloud(count, () => ({
      pos: [
        (Math.random() - 0.5) * 28,
        (Math.random() - 0.5) * 18,
        8 - Math.random() * 52,
      ],
      color: Math.random() < 0.45 ? electric : silver,
      size: 0.55 + Math.random() * 1.25,
    }));
  }, [isMobile]);

  const starUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAnimate: { value: reducedMotion ? 0 : 1 },
      uPixelRatio: { value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 1.75) : 1 },
      uBaseSize: { value: 1.35 },
    }),
    [reducedMotion],
  );

  const dustUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAnimate: { value: reducedMotion ? 0 : 1 },
      uPixelRatio: { value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 1.75) : 1 },
      uBaseSize: { value: 1.05 },
    }),
    [reducedMotion],
  );

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    if (starMatRef.current) starMatRef.current.uniforms.uTime.value += dt;
    if (dustMatRef.current) dustMatRef.current.uniforms.uTime.value += dt;

    if (starGroup.current) {
      starGroup.current.rotation.y += dt * 0.004;
      starGroup.current.rotation.x += dt * 0.0015;
    }
    if (dustGroup.current) {
      dustGroup.current.position.y = Math.sin(t * 0.14) * 0.25;
      dustGroup.current.rotation.z = Math.sin(t * 0.08) * 0.03;
    }
  });

  return (
    <group>
      <group ref={starGroup}>
        <points geometry={starGeometry} frustumCulled={false}>
          <shaderMaterial
            ref={starMatRef}
            uniforms={starUniforms}
            vertexShader={starVertexShader}
            fragmentShader={starFragmentShader}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            vertexColors
          />
        </points>
      </group>

      <group ref={dustGroup}>
        <points geometry={dustGeometry} frustumCulled={false}>
          <shaderMaterial
            ref={dustMatRef}
            uniforms={dustUniforms}
            vertexShader={starVertexShader}
            fragmentShader={starFragmentShader}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            vertexColors
          />
        </points>
      </group>
    </group>
  );
}
