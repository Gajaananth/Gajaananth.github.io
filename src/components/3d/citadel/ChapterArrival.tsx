import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { CHAPTER_PALETTE } from "../../../data/chapterPalette";
import { cloneSubtreeUnique, disposeObject3D, getBundleUrl } from "./citadelBundles";

interface ChapterArrivalProps {
  lod: "high" | "low";
  activeChapterIdx: number;
  reducedMotion: boolean;
}

const CORE_AURA_VERT = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const CORE_AURA_FRAG = /* glsl */ `
  uniform float uIntensity;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  void main() {
    float ndotv = max(dot(normalize(vNormalView), normalize(vViewPos)), 0.0);
    float core = pow(ndotv, 2.6);
    vec3 col = mix(vec3(0.14, 0.56, 1.0), vec3(0.68, 0.94, 1.0), core);
    gl_FragColor = vec4(col * uIntensity * core, core * 0.85);
  }
`;

export default function ChapterArrival({
  lod,
  activeChapterIdx,
  reducedMotion,
}: ChapterArrivalProps) {
  const gltf = useGLTF(getBundleUrl("core-arrival", lod));

  const arrivalRootRef = useRef<THREE.Group>(null);
  const coreOnlyRef = useRef<THREE.Group>(null);
  const coreGroupRef = useRef<THREE.Group>(null);
  const ringInnerRef = useRef<THREE.Object3D | null>(null);
  const ringMidRef = useRef<THREE.Object3D | null>(null);
  const ringOuterRef = useRef<THREE.Object3D | null>(null);
  const orbitalRef = useRef<THREE.Object3D | null>(null);
  const heartGlowRef = useRef<THREE.Object3D | null>(null);
  const heartHaloRef = useRef<THREE.Mesh>(null);
  const heartMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const secretBoostRef = useRef(0);

  const auraMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: CORE_AURA_VERT,
        fragmentShader: CORE_AURA_FRAG,
        uniforms: { uIntensity: { value: 1.05 } },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  );

  const { coreScene, platformScene, gateScene } = useMemo(() => {
    const coreSrc = gltf.scene.getObjectByName("Asset_Core");
    const platSrc = gltf.scene.getObjectByName("Asset_ArrivalPlatform");
    const gateSrc = gltf.scene.getObjectByName("Asset_ChapterGate");

    const accent = CHAPTER_PALETTE.arrival.accent;
    const core = coreSrc ? cloneSubtreeUnique(coreSrc, accent) : new THREE.Group();
    const plat = platSrc ? cloneSubtreeUnique(platSrc, accent) : new THREE.Group();
    const gate = gateSrc ? cloneSubtreeUnique(gateSrc, accent) : new THREE.Group();

    ringInnerRef.current = core.getObjectByName("Core_Ring_Inner") ?? null;
    ringMidRef.current = core.getObjectByName("Core_Ring_Mid") ?? null;
    ringOuterRef.current = core.getObjectByName("Core_Ring_Outer") ?? null;
    orbitalRef.current = core.getObjectByName("Core_Orbital_Notched") ?? null;
    heartGlowRef.current = core.getObjectByName("Core_Heart_Glow") ?? null;
    heartMatRef.current = null;
    if (heartGlowRef.current) {
      heartGlowRef.current.traverse((ch) => {
        if (ch instanceof THREE.Mesh && ch.material instanceof THREE.MeshStandardMaterial) {
          ch.material.color.set("#c8f7ff");
          ch.material.emissive.set(CHAPTER_PALETTE.arrival.accent);
          ch.material.emissiveIntensity = 7.5;
          heartMatRef.current = ch.material;
        }
      });
    }

    return { coreScene: core, platformScene: plat, gateScene: gate };
  }, [gltf.scene]);

  useEffect(() => {
    return () => {
      auraMaterial.dispose();
      disposeObject3D(coreScene);
      disposeObject3D(platformScene);
      disposeObject3D(gateScene);
    };
  }, [auraMaterial, coreScene, platformScene, gateScene]);

  useFrame((state, delta) => {
    // Strictly hide Core rings & dais once camera passes Hero -> Archive gate
    const inChapterWindow = activeChapterIdx <= 1;
    if (arrivalRootRef.current) {
      arrivalRootRef.current.visible = inChapterWindow;
    }
    const camZ = state.camera.position.z;
    const coreVisible = activeChapterIdx === 0 && camZ > -6.0;
    if (coreOnlyRef.current) {
      coreOnlyRef.current.visible = coreVisible;
    }

    if (!coreVisible || reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const cycle = (Math.PI * 2 * t) / 6;

    if (ringInnerRef.current) ringInnerRef.current.rotation.z = Math.sin(cycle) * 0.34;
    if (ringMidRef.current) ringMidRef.current.rotation.y = Math.cos(cycle * 0.84) * 0.28;
    if (ringOuterRef.current) ringOuterRef.current.rotation.x = Math.sin(cycle * 0.62) * 0.2;
    if (orbitalRef.current) orbitalRef.current.rotation.z = Math.cos(cycle * 0.7) * 0.34;

    if (coreGroupRef.current) {
      coreGroupRef.current.position.y = 0.52 + Math.sin(cycle) * 0.1;
    }

    // Dual-beat cardiac pulse making the Core heart the brightest Hero focal element
    const beatCycle = (t * 0.78) % 1;
    const beatA = Math.exp(-Math.pow((beatCycle - 0.12) * 14, 2));
    const beatB = 0.65 * Math.exp(-Math.pow((beatCycle - 0.28) * 14, 2));
    const pulse = beatA + beatB;
    secretBoostRef.current = Math.max(0, secretBoostRef.current - dt * 0.75);
    const boost = secretBoostRef.current * 0.45;
    if (heartGlowRef.current) {
      heartGlowRef.current.scale.setScalar(1.06 + pulse * 0.1 + boost * 0.12);
    }
    if (heartMatRef.current) {
      heartMatRef.current.emissiveIntensity = 7.85 + pulse * 3.5 + boost * 4.0;
    }
    auraMaterial.uniforms.uIntensity.value = 0.96 + pulse * 0.44 + boost * 0.55;
    if (heartHaloRef.current) {
      heartHaloRef.current.scale.setScalar(1.0 + pulse * 0.08 + boost * 0.1);
    }
  });

  const revealCoreSecret = () => {
    secretBoostRef.current = 1;
  };

  return (
    <group ref={arrivalRootRef}>
      {/* Core & Arrival Platform (strictly hidden once past Hero gate so Core never enters Archive) */}
      <group ref={coreOnlyRef}>
        <group
          ref={coreGroupRef}
          position={[0, 0.52, 0]}
          scale={0.78}
          onPointerOver={(e) => {
            e.stopPropagation();
            revealCoreSecret();
          }}
          onClick={(e) => {
            e.stopPropagation();
            revealCoreSecret();
          }}
        >
          <primitive object={coreScene} />
          {/* Soft view-aligned radial halo so Heart radiates brightness cleanly on both HIGH & LOW */}
          <mesh ref={heartHaloRef} renderOrder={3} material={auraMaterial}>
            <sphereGeometry args={[1.22, 18, 18]} />
          </mesh>
          <pointLight position={[0, 0.1, 1.35]} color={CHAPTER_PALETTE.arrival.accent} intensity={12} distance={11} decay={2} />
          <pointLight position={[0, 0.1, -1.2]} color={CHAPTER_PALETTE.arrival.accent} intensity={7} distance={9} decay={2} />
          <pointLight position={[0.4, 2.2, 2.8]} color={CHAPTER_PALETTE.arrival.rim} intensity={4.8} distance={14} decay={2} />
        </group>

        <group position={[0, -0.45, 0]}>
          <primitive object={platformScene} />
        </group>
      </group>

      {/* Hero -> Archive Transition Gate (Z: -6.5) */}
      <group position={[0, -0.55, -6.5]}>
        <primitive object={gateScene} />
      </group>
    </group>
  );
}
