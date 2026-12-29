import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { CHAPTER_PALETTE } from "../../../data/chapterPalette";
import {
  cloneSubtreeUnique,
  disposeObject3D,
  getBundleUrl,
  mergePlacedObjects,
} from "./citadelBundles";
import { HiddenGlyphMesh } from "./HiddenGlyphMesh";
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

    float microLine = 0.94 + 0.06 * sin(vUv.y * 240.0 + uTime * 2.0);
    baseCol *= microLine;

    float sweepBand = exp(-pow((vUv.y - uSweep) * 14.0, 2.0));
    baseCol += vec3(0.28, 0.68, 1.0) * sweepBand * (0.45 + uGlow * 0.45);

    float dx = min(vUv.x, 1.0 - vUv.x);
    float dy = min(vUv.y, 1.0 - vUv.y);
    float edgeDist = min(dx, dy);
    float edgeGlow = (1.0 - smoothstep(0.0, 0.085, edgeDist)) * (0.45 + uGlow * 0.75);
    baseCol = mix(baseCol, vec3(0.24, 0.62, 1.0), edgeGlow * 0.75);

    gl_FragColor = vec4(baseCol, 1.0);
  }
`;

function createRelicMaterial(imageAspect: number, planeAspect: number): THREE.ShaderMaterial {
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
  const monolithRef = useRef<THREE.Group>(null);

  const shaderMat = useMemo(
    () => createRelicMaterial(imageAspect, planeAspect),
    [imageAspect, planeAspect],
  );

  const clonedMonolith = useMemo(() => {
    const clone = cloneSubtreeUnique(rootObject, CHAPTER_PALETTE.archive.accent);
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
    const engaged = active || hovered;
    const onScreen =
      engaged &&
      state.camera.position.z > -30.2 &&
      state.camera.position.z < -2;
    if (!onScreen) return;

    if (!reducedMotion) shaderMat.uniforms.uTime.value = state.clock.getElapsedTime();
    const targetGlow = active ? 1.0 : 0.85;
    shaderMat.uniforms.uGlow.value = reducedMotion
      ? targetGlow
      : THREE.MathUtils.lerp(shaderMat.uniforms.uGlow.value, targetGlow, 0.1);

    if (reducedMotion) {
      monolithRef.current?.scale.setScalar(active ? 1.025 : 1);
      return;
    }

    if (sweepTimerRef.current > 1.25) {
      sweepTimerRef.current = -0.1;
    } else {
      sweepTimerRef.current += dt * 0.225;
      shaderMat.uniforms.uSweep.value = sweepTimerRef.current;
    }
    if (monolithRef.current) {
      const targetScale = active ? 1.025 : 1;
      monolithRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.08);
    }
  });

  const triggerSweep = () => {
    sweepTimerRef.current = -0.1;
  };

  return (
    <group
      ref={monolithRef}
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
          position={[0, 1.9, 1.9]}
          color="#5eb4ff"
          intensity={4.5}
          distance={8.5}
          decay={2}
        />
      )}
    </group>
  );
}

interface ChapterArchiveProps {
  lod: "high" | "low";
  activeChapterIdx: number;
  activeStationId: string;
  reducedMotion: boolean;
  reducedInstances?: boolean;
}

export default function ChapterArchive({
  lod,
  activeChapterIdx,
  activeStationId,
  reducedMotion,
  reducedInstances,
}: ChapterArchiveProps) {
  const gltf = useGLTF(getBundleUrl("archive", lod));
  const compactInstances = reducedInstances ?? lod === "low";
  const groupRef = useRef<THREE.Group>(null);

  const { mergedHallBatches, portraitMono, landscapeMono } = useMemo(() => {
    const wall = gltf.scene.getObjectByName("Asset_HallWall");
    const ceil = gltf.scene.getObjectByName("Asset_HallCeiling");
    const col = gltf.scene.getObjectByName("Asset_HallColumn");
    const rp = gltf.scene.getObjectByName("Asset_RelicMonolith_Portrait");
    const rl = gltf.scene.getObjectByName("Asset_RelicMonolith_Landscape");

    const placements: { object: THREE.Object3D; matrix: THREE.Matrix4 }[] = [];
    const dummy = new THREE.Object3D();
    const bayZs = [-9.5, -15.5, -21.5, -27.5];

    for (const z of bayZs) {
      if (wall) {
        dummy.position.set(-4.55, -0.75, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        placements.push({ object: wall, matrix: dummy.matrix.clone() });

        dummy.position.set(4.55, -0.75, z);
        dummy.rotation.set(0, Math.PI, 0);
        dummy.updateMatrix();
        placements.push({ object: wall, matrix: dummy.matrix.clone() });
      }
      if (ceil) {
        dummy.position.set(0, -0.75, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        placements.push({ object: ceil, matrix: dummy.matrix.clone() });
      }
    }

    const colZs = compactInstances ? [-12.5, -24.5] : bayZs;
    if (col) {
      for (const z of colZs) {
        dummy.position.set(-3.55, -0.75, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        placements.push({ object: col, matrix: dummy.matrix.clone() });

        dummy.position.set(3.55, -0.75, z);
        dummy.updateMatrix();
        placements.push({ object: col, matrix: dummy.matrix.clone() });
      }
    }

    return {
      mergedHallBatches: mergePlacedObjects(placements, CHAPTER_PALETTE.archive.accent),
      portraitMono: rp,
      landscapeMono: rl,
    };
  }, [gltf.scene, compactInstances]);

  useEffect(() => {
    return () => {
      mergedHallBatches.forEach((b) => b.geometry.dispose());
    };
  }, [mergedHallBatches]);

  useFrame((state) => {
    if (!groupRef.current) return;
    // Hide Archive & Monoliths strictly when camera moves into Foundry or farther
    groupRef.current.visible = activeChapterIdx <= 1 && state.camera.position.z > -30.2;
  });

  return (
    <group ref={groupRef}>
      {/* Enclosed Obsidian Hall Floor */}
      <mesh position={[0, -0.85, -18.5]}>
        <boxGeometry args={[9.2, 0.3, 25]} />
        <meshStandardMaterial color="#1b2940" metalness={0.3} roughness={0.56} />
      </mesh>

      {/* Merged Static Hall Walls, Ceilings & Columns (<= 4 draw calls total) */}
      {mergedHallBatches.map((b, idx) => (
        <mesh key={idx} geometry={b.geometry} material={b.material} frustumCulled={false} />
      ))}

      {/* Overhead Soft Additive Ceiling Spotlight Cones over Relics */}
      {[
        { x: -2.4, z: -14.7, active: activeStationId === "relic-0" },
        { x: 2.4, z: -22.7, active: activeStationId === "relic-1" },
      ].map((s, idx) => (
        <mesh key={idx} position={[s.x, 3.1, s.z]}>
          <coneGeometry args={[2.1, 4.4, 14, 1, true]} />
          <meshBasicMaterial
            color={CHAPTER_PALETTE.archive.accent}
            transparent
            opacity={s.active ? 0.14 : 0.05}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Relic 0: Portrait Monolith */}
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

      {/* Relic 1: Landscape Monolith */}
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

      {/* Hidden Archive Glyph */}
      <HiddenGlyphMesh
        position={[0, 1.55, -18.5]}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}
