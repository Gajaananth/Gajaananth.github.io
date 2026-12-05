import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import {
  cloneSubtreeUnique,
  disposeObject3D,
  extractAssetPrimitives,
  getBundleUrl,
} from "./citadelBundles";
import { InstancedPrimitives, type InstanceTransform } from "./InstancedPrimitives";
import heroPortrait from "../../../assets/hero/hero-portrait.webp";
import heroWorkstation from "../../../assets/hero/hero-workstation.webp";

const RELIC_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RELIC_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform float uTime;
  uniform float uSweep;
  uniform float uGlow;
  uniform vec2 uScaleUv;
  varying vec2 vUv;

  void main() {
    vec2 centered = (vUv - 0.5) * uScaleUv + 0.5;
    vec3 baseCol = vec3(0.03, 0.07, 0.14);
    if (uHasMap > 0.5) {
      baseCol = texture2D(uMap, clamp(centered, 0.002, 0.998)).rgb;
    }

    // Subtle micro-scanlines across frame
    float microLine = 0.94 + 0.06 * sin(vUv.y * 240.0 + uTime * 2.0);
    baseCol *= microLine;

    // Periodic / interactive electric-blue scanline sweep on appear, hover, or tap
    float sweepBand = exp(-pow((vUv.y - uSweep) * 14.0, 2.0));
    baseCol += vec3(0.28, 0.68, 1.0) * sweepBand * (0.45 + uGlow * 0.45);

    // Soft electric-blue edge glow frame vignette
    float dx = min(vUv.x, 1.0 - vUv.x);
    float dy = min(vUv.y, 1.0 - vUv.y);
    float edgeDist = min(dx, dy);
    float edgeGlow = (1.0 - smoothstep(0.0, 0.085, edgeDist)) * (0.45 + uGlow * 0.75);
    baseCol = mix(baseCol, vec3(0.24, 0.62, 1.0), edgeGlow * 0.75);

    gl_FragColor = vec4(baseCol, 1.0);
  }
`;

function createRelicMaterial(
  imageAspect: number,
  planeAspect: number,
): THREE.ShaderMaterial {
  const scaleUv: [number, number] =
    imageAspect > planeAspect
      ? [planeAspect / imageAspect, 1.0]
      : [1.0, imageAspect / planeAspect];

  return new THREE.ShaderMaterial({
    vertexShader: RELIC_VERTEX_SHADER,
    fragmentShader: RELIC_FRAGMENT_SHADER,
    uniforms: {
      uMap: { value: null },
      uHasMap: { value: 0 },
      uTime: { value: 0 },
      uSweep: { value: -0.2 },
      uGlow: { value: 0.3 },
      uScaleUv: { value: new THREE.Vector2(scaleUv[0], scaleUv[1]) },
    },
  });
}

interface RelicMonolithInstanceProps {
  rootObject: THREE.Object3D;
  displayMeshName: string;
  imageSrc: string;
  imageAspect: number;
  planeAspect: number;
  position: [number, number, number];
  rotation: [number, number, number];
  active: boolean;
  reducedMotion: boolean;
}

function RelicMonolithInstance({
  rootObject,
  displayMeshName,
  imageSrc,
  imageAspect,
  planeAspect,
  position,
  rotation,
  active,
  reducedMotion,
}: RelicMonolithInstanceProps) {
  const [hovered, setHovered] = useState(false);
  const sweepTimerRef = useRef<number>(-0.2);
  const prevActiveRef = useRef<boolean>(false);

  const shaderMat = useMemo(
    () => createRelicMaterial(imageAspect, planeAspect),
    [imageAspect, planeAspect],
  );

  const clonedMonolith = useMemo(() => {
    const clone = cloneSubtreeUnique(rootObject);
    const displayObj = clone.getObjectByName(displayMeshName);
    if (displayObj instanceof THREE.Mesh) {
      displayObj.material = shaderMat;
    }
    return clone;
  }, [rootObject, displayMeshName, shaderMat]);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    let disposed = false;
    let loadedTex: THREE.Texture | null = null;
    loader.load(imageSrc, (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.flipY = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      loadedTex = tex;
      shaderMat.uniforms.uMap.value = tex;
      shaderMat.uniforms.uHasMap.value = 1.0;
    });

    return () => {
      disposed = true;
      loadedTex?.dispose();
      shaderMat.dispose();
      disposeObject3D(clonedMonolith);
    };
  }, [imageSrc, shaderMat, clonedMonolith]);

  useEffect(() => {
    if (active && !prevActiveRef.current) {
      sweepTimerRef.current = -0.1;
    }
    prevActiveRef.current = active;
  }, [active]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    shaderMat.uniforms.uTime.value = state.clock.getElapsedTime();
    const targetGlow = active ? 1.0 : hovered ? 0.85 : 0.25;
    shaderMat.uniforms.uGlow.value = THREE.MathUtils.lerp(
      shaderMat.uniforms.uGlow.value,
      targetGlow,
      0.1,
    );

    if (!reducedMotion) {
      if (sweepTimerRef.current <= 1.25) {
        sweepTimerRef.current += dt * 1.15;
      }
      shaderMat.uniforms.uSweep.value = sweepTimerRef.current;
    }
  });

  const triggerSweep = () => {
    sweepTimerRef.current = -0.1;
  };

  return (
    <group
      position={position}
      rotation={rotation}
      onPointerOver={() => {
        setHovered(true);
        triggerSweep();
      }}
      onPointerOut={() => setHovered(false)}
      onClick={triggerSweep}
    >
      <primitive object={clonedMonolith} />
      {active && (
        <pointLight
          position={[0, 1.8, 1.8]}
          color="#4ea8ff"
          intensity={3.6}
          distance={7.5}
          decay={2}
        />
      )}
    </group>
  );
}

interface ChapterArchiveProps {
  lod: "high" | "low";
  activeStationId: string;
  reducedMotion: boolean;
}

export default function ChapterArchive({
  lod,
  activeStationId,
  reducedMotion,
}: ChapterArchiveProps) {
  const gltf = useGLTF(getBundleUrl("archive", lod));
  const isLow = lod === "low";

  const { wallPrims, ceilingPrims, columnPrims, portraitMono, landscapeMono } = useMemo(() => {
    const wall = gltf.scene.getObjectByName("Asset_HallWall");
    const ceil = gltf.scene.getObjectByName("Asset_HallCeiling");
    const col = gltf.scene.getObjectByName("Asset_HallColumn");
    const rp = gltf.scene.getObjectByName("Asset_RelicMonolith_Portrait");
    const rl = gltf.scene.getObjectByName("Asset_RelicMonolith_Landscape");
    return {
      wallPrims: wall ? extractAssetPrimitives(wall) : [],
      ceilingPrims: ceil ? extractAssetPrimitives(ceil) : [],
      columnPrims: col ? extractAssetPrimitives(col) : [],
      portraitMono: rp,
      landscapeMono: rl,
    };
  }, [gltf.scene]);

  const bayZs = useMemo(() => [-9.5, -15.5, -21.5, -27.5], []);

  const wallTransforms = useMemo<InstanceTransform[]>(() => {
    const list: InstanceTransform[] = [];
    for (const z of bayZs) {
      // Asset_HallWall spans 6m along Z in Three.js; left wall inner rib faces +X, right wall rotated PI faces -X
      list.push({ position: [-4.55, -0.75, z], rotation: [0, 0, 0] });
      list.push({ position: [4.55, -0.75, z], rotation: [0, Math.PI, 0] });
    }
    return list;
  }, [bayZs]);

  const ceilingTransforms = useMemo<InstanceTransform[]>(
    () => bayZs.map((z) => ({ position: [0, -0.75, z] })),
    [bayZs],
  );

  const columnTransforms = useMemo<InstanceTransform[]>(() => {
    const zCols = isLow ? [-12.5, -24.5] : [-9.5, -15.5, -21.5, -27.5];
    const list: InstanceTransform[] = [];
    for (const z of zCols) {
      list.push({ position: [-3.55, -0.75, z] });
      list.push({ position: [3.55, -0.75, z] });
    }
    return list;
  }, [isLow]);

  return (
    <group>
      {/* Enclosed Obsidian Hall Floor */}
      <mesh position={[0, -0.85, -18.5]}>
        <boxGeometry args={[9.2, 0.3, 25]} />
        <meshStandardMaterial color="#070c18" metalness={0.75} roughness={0.38} />
      </mesh>

      {/* Instanced Corridor Modules */}
      <InstancedPrimitives primitives={wallPrims} transforms={wallTransforms} />
      <InstancedPrimitives primitives={ceilingPrims} transforms={ceilingTransforms} />
      <InstancedPrimitives primitives={columnPrims} transforms={columnTransforms} />

      {/* Overhead Soft Additive Ceiling Spotlight Cones over Relics */}
      {[
        { x: -2.4, z: -14.7, active: activeStationId === "relic-0" },
        { x: 2.4, z: -22.7, active: activeStationId === "relic-1" },
      ].map((s, idx) => (
        <mesh key={idx} position={[s.x, 3.1, s.z]}>
          <coneGeometry args={[2.1, 4.4, 16, 1, true]} />
          <meshBasicMaterial
            color="#4ea8ff"
            transparent
            opacity={s.active ? 0.14 : 0.05}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Relic 0: Portrait Monolith (hero-portrait.webp, 955x1799) */}
      {portraitMono && (
        <RelicMonolithInstance
          rootObject={portraitMono}
          displayMeshName="Frame_Display_Portrait"
          imageSrc={heroPortrait}
          imageAspect={955 / 1799}
          planeAspect={1.3 / 2.44}
          position={[-2.4, -0.7, -14.7]}
          rotation={[0, 0.32, 0]}
          active={activeStationId === "relic-0"}
          reducedMotion={reducedMotion}
        />
      )}

      {/* Relic 1: Landscape Monolith (hero-workstation.webp, 2399x1356) */}
      {landscapeMono && (
        <RelicMonolithInstance
          rootObject={landscapeMono}
          displayMeshName="Frame_Display_Landscape"
          imageSrc={heroWorkstation}
          imageAspect={2399 / 1356}
          planeAspect={2.72 / 1.54}
          position={[2.4, -0.7, -22.7]}
          rotation={[0, -0.32, 0]}
          active={activeStationId === "relic-1"}
          reducedMotion={reducedMotion}
        />
      )}
    </group>
  );
}
