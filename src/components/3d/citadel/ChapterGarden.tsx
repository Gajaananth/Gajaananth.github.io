import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { CHAPTER_PALETTE } from "../../../data/chapterPalette";
import { skillCategories } from "../../../data/skills";
import {
  cloneSubtreeUnique,
  disposeObject3D,
  extractAssetPrimitives,
  getBundleUrl,
} from "./citadelBundles";
import { HiddenGlyphMesh } from "./HiddenGlyphMesh";
import { InstancedPrimitives, type InstanceTransform } from "./InstancedPrimitives";
import { getArmWorkPose, type ArmWorkPose } from "./armWorkCycle";

const ROTATION_CYCLE = (Math.PI * 2) / 6;
const GARDEN_TURN: ArmWorkPose = { baseYaw: -0.45, shoulder: 0.52, elbow: -1.18, payloadY: 0.04 };
const GARDEN_REACH: ArmWorkPose = { baseYaw: -0.45, shoulder: 0.66, elbow: -1.36, payloadY: 0.04 };
const GARDEN_GRIP: ArmWorkPose = { baseYaw: -0.45, shoulder: 0.62, elbow: -1.26, payloadY: 0 };
const GARDEN_LIFT: ArmWorkPose = { baseYaw: -0.45, shoulder: 0.38, elbow: -1.0, payloadY: 0.14 };
const GARDEN_PLACE: ArmWorkPose = { baseYaw: 0.45, shoulder: 0.64, elbow: -1.34, payloadY: 0.04 };
const GARDEN_ARM_WORK_POSES: readonly ArmWorkPose[] = [
  GARDEN_TURN,
  GARDEN_REACH,
  GARDEN_GRIP,
  GARDEN_LIFT,
  GARDEN_PLACE,
];

const FILAMENT_PULSE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FILAMENT_PULSE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uAccent;
  varying vec2 vUv;
  void main() {
    float wave = 0.5 + 0.5 * sin(vUv.y * 14.0 - uTime * 4.2);
    float pulse = pow(wave, 2.4);
    vec3 col = mix(uAccent * 0.55, vec3(0.78, 1.0, 0.88), pulse);
    float alpha = 0.42 + pulse * 0.58;
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

interface ChapterGardenProps {
  lod: "high" | "low";
  activeChapterIdx: number;
  activeStationId: string;
  activeStationInChapter: number;
  reducedMotion: boolean;
  reducedInstances?: boolean;
}

export default function ChapterGarden({
  lod,
  activeChapterIdx,
  activeStationId,
  activeStationInChapter,
  reducedMotion,
  reducedInstances,
}: ChapterGardenProps) {
  const gltf = useGLTF(getBundleUrl("garden", lod));
  const compactInstances = reducedInstances ?? lod === "low";
  const groupRef = useRef<THREE.Group>(null);

  const droneRef = useRef<THREE.Group>(null);
  const activeClusterRingRef = useRef<THREE.Mesh>(null);
  const armBaseRef = useRef<THREE.Object3D | null>(null);
  const armShoulderRef = useRef<THREE.Object3D | null>(null);
  const armElbowRef = useRef<THREE.Object3D | null>(null);
  const pulseMeshRef = useRef<THREE.InstancedMesh>(null);
  const [pulseUniforms] = useState(() => ({
    uTime: { value: 0 },
    uAccent: { value: new THREE.Color(CHAPTER_PALETTE.garden.accent) },
  }));

  const { nodePrims, filamentPrims, junctionPrims, droneScene, armScene } = useMemo(() => {
    const s = gltf.scene;
    const node = s.getObjectByName("Garden_Node");
    const fil = s.getObjectByName("Garden_Filament");
    const junc = s.getObjectByName("Garden_Junction");
    const drone = s.getObjectByName("Garden_PatrolDrone");
    const arm = s.getObjectByName("Garden_TendingArm");

    const accent = CHAPTER_PALETTE.garden.accent;
    const clonedDrone = drone ? cloneSubtreeUnique(drone, accent) : new THREE.Group();
    const clonedArm = arm ? cloneSubtreeUnique(arm, accent) : new THREE.Group();
    armBaseRef.current = clonedArm.getObjectByName("Joint_Base") ?? null;
    armShoulderRef.current = clonedArm.getObjectByName("Joint_Shoulder") ?? null;
    armElbowRef.current = clonedArm.getObjectByName("Joint_Elbow") ?? null;

    return {
      nodePrims: node ? extractAssetPrimitives(node, accent) : [],
      filamentPrims: fil ? extractAssetPrimitives(fil, accent) : [],
      junctionPrims: junc ? extractAssetPrimitives(junc, accent) : [],
      droneScene: clonedDrone,
      armScene: clonedArm,
    };
  }, [gltf.scene]);

  useEffect(() => {
    return () => {
      disposeObject3D(droneScene);
      disposeObject3D(armScene);
    };
  }, [droneScene, armScene]);

  const { nodeTransforms, junctionTransforms, filamentTransforms, clusterPoints } = useMemo(() => {
    const clusters: THREE.Vector3[] = [];
    const nodes: InstanceTransform[] = [];
    const junctions: InstanceTransform[] = [];
    const filaments: InstanceTransform[] = [];

    const centerHub = new THREE.Vector3(0, 1.45, -97);
    const satCount = compactInstances ? 3 : 4;
    const up = new THREE.Vector3(0, 0, 1);

    const pushFilament = (p0: THREE.Vector3, p1: THREE.Vector3) => {
      const dir = new THREE.Vector3().subVectors(p1, p0);
      const len = dir.length();
      if (len < 0.05) return;
      const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
      const e = new THREE.Euler().setFromQuaternion(q);
      filaments.push({
        position: [mid.x, mid.y, mid.z],
        rotation: [e.x, e.y, e.z],
        scale: [1.15, 1.15, len],
      });
    };

    junctions.push({ position: [centerHub.x, centerHub.y, centerHub.z], scale: 1.35 });

    const ringAnchors: THREE.Vector3[] = [];
    skillCategories.forEach((_, idx) => {
      const ang = (idx / skillCategories.length) * Math.PI * 2 + 0.35;
      const cx = Math.cos(ang) * 2.55;
      const cz = -97 + Math.sin(ang) * 2.55;
      const cy = 1.05 + (idx % 2) * 0.3;
      const mainPt = new THREE.Vector3(cx, cy, cz);
      clusters.push(mainPt);
      nodes.push({ position: [cx, cy, cz], scale: 1.05 });

      const jPt = new THREE.Vector3(cx * 0.52, (cy + centerHub.y) * 0.5, -97 + Math.sin(ang) * 1.3);
      junctions.push({ position: [jPt.x, jPt.y, jPt.z], scale: 0.95 });
      pushFilament(mainPt, jPt);
      pushFilament(jPt, centerHub);
      ringAnchors.push(mainPt);

      const satPts: THREE.Vector3[] = [];
      for (let sIdx = 0; sIdx < satCount; sIdx++) {
        const offsetAng = ((sIdx - (satCount - 1) * 0.5) / Math.max(1, satCount - 1)) * 0.95;
        const sAng = ang + offsetAng;
        const sRad = 3.55 + (sIdx % 2) * 0.72;
        const sPt = new THREE.Vector3(
          Math.cos(sAng) * sRad,
          0.95 + ((sIdx + idx) % 3) * 0.44,
          -97 + Math.sin(sAng) * sRad,
        );
        nodes.push({ position: [sPt.x, sPt.y, sPt.z], scale: 0.58 });
        pushFilament(mainPt, sPt);
        satPts.push(sPt);
      }
      // Cross-link satellites within same skill category cluster for dense network lattice
      for (let sIdx = 0; sIdx < satPts.length - 1; sIdx++) {
        pushFilament(satPts[sIdx], satPts[sIdx + 1]);
      }
    });

    // Cross-cluster bridge filaments connecting adjacent skillCategories hubs
    for (let idx = 0; idx < ringAnchors.length; idx++) {
      pushFilament(ringAnchors[idx], ringAnchors[(idx + 1) % ringAnchors.length]);
    }

    return {
      nodeTransforms: nodes,
      junctionTransforms: junctions,
      filamentTransforms: filaments,
      clusterPoints: clusters,
    };
  }, [compactInstances]);

  useLayoutEffect(() => {
    const mesh = pulseMeshRef.current;
    if (!mesh || filamentTransforms.length === 0) return;
    const dummy = new THREE.Object3D();
    filamentTransforms.forEach((tr, i) => {
      dummy.position.set(tr.position[0], tr.position[1], tr.position[2]);
      if (tr.rotation) dummy.rotation.set(tr.rotation[0], tr.rotation[1], tr.rotation[2]);
      const scl = Array.isArray(tr.scale) ? tr.scale : [1, 1, 1];
      dummy.scale.set(1, 1, scl[2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [filamentTransforms]);

  const pulseGeom = useMemo(() => new THREE.CylinderGeometry(0.022, 0.022, 1.0, 6, 1, true), []);
  useEffect(() => {
    pulseGeom.rotateX(Math.PI / 2);
    return () => {
      pulseGeom.dispose();
    };
  }, [pulseGeom]);

  const targetCategoryIdx = activeStationId.startsWith("garden-")
    ? Math.max(0, Math.min(skillCategories.length - 1, activeStationInChapter))
    : 0;
  const activeClusterPos = clusterPoints[targetCategoryIdx] ?? new THREE.Vector3(0, 1.1, -97);
  useFrame((state) => {
    const chapterVisible = activeChapterIdx >= 2 && activeChapterIdx <= 4;
    if (groupRef.current) {
      groupRef.current.visible = chapterVisible;
    }
    const onScreen = chapterVisible && Math.abs(state.camera.position.z + 97) < 25;
    if (!onScreen || reducedMotion) return;

    const t = state.clock.getElapsedTime();
    const cycle = t * ROTATION_CYCLE;
    pulseUniforms.uTime.value = t;
    if (droneRef.current) {
      const px = Math.sin(cycle) * 3.1;
      const py = 2.35 + Math.sin(cycle * 2) * 0.28;
      const pz = -97 + Math.cos(cycle) * 2.9;
      droneRef.current.position.set(px, py, pz);
      droneRef.current.rotation.y = cycle + Math.PI * 0.5;
      droneRef.current.rotation.z = Math.sin(cycle * 2) * 0.14;
    }
    const armPose = getArmWorkPose(t, targetCategoryIdx * 0.6, GARDEN_ARM_WORK_POSES);
    if (armBaseRef.current) {
      armBaseRef.current.rotation.y = THREE.MathUtils.clamp(
        armPose.baseYaw + targetCategoryIdx * 0.04,
        -0.58,
        0.58,
      );
    }
    if (armShoulderRef.current) armShoulderRef.current.rotation.x = armPose.shoulder;
    if (armElbowRef.current) armElbowRef.current.rotation.x = armPose.elbow;
    if (activeClusterRingRef.current) {
      const pulse = 1 + Math.sin(cycle) * 0.1;
      activeClusterRingRef.current.scale.setScalar(pulse);
      activeClusterRingRef.current.rotation.z = cycle;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Subtle Garden Floor Platform */}
      <mesh position={[0, -0.85, -97]}>
        <cylinderGeometry args={[6.2, 6.8, 0.35, compactInstances ? 16 : 32]} />
        <meshStandardMaterial color="#1b2b3c" metalness={0.3} roughness={0.56} />
      </mesh>

      {/* Instanced Dense Neural Clusters, Junctions & Silver Filaments */}
      <InstancedPrimitives primitives={nodePrims} transforms={nodeTransforms} />
      <InstancedPrimitives primitives={junctionPrims} transforms={junctionTransforms} />
      <InstancedPrimitives primitives={filamentPrims} transforms={filamentTransforms} />

      {/* Shader Signal Packets Pulsing Along Filaments */}
      {filamentTransforms.length > 0 && (
        <instancedMesh
          ref={pulseMeshRef}
          args={[pulseGeom, undefined, filamentTransforms.length]}
          frustumCulled={false}
        >
          <shaderMaterial
            vertexShader={FILAMENT_PULSE_VERTEX}
            fragmentShader={FILAMENT_PULSE_FRAGMENT}
            uniforms={pulseUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </instancedMesh>
      )}

      {/* Smaller Tending Arm placed off to the side so it never blocks the Skills card */}
      <group position={[-3.4, -0.72, -97.6]} scale={0.58}>
        <primitive object={armScene} />
      </group>
      {/* Secondary wrist fill light on Tending Arm */}
      <pointLight position={[-2.95, 1.1, -96.9]} color={CHAPTER_PALETTE.garden.rim} intensity={1.9} distance={5.5} decay={2} />

      {/* Hidden Garden Glyph */}
      <HiddenGlyphMesh
        position={[0, 2.35, -97]}
        reducedMotion={reducedMotion}
      />

      {/* Reconnaissance Patrol Drone (hover/tap pings sentinel trace) */}
      <group
        ref={droneRef}
        position={[2.6, 2.35, -97]}
        scale={1.15}
      >
        <primitive object={droneScene} />
      </group>

      {/* Active Category Cluster Highlight Light */}
      <pointLight
        position={[activeClusterPos.x, activeClusterPos.y + 1.15, activeClusterPos.z + 0.8]}
        color={CHAPTER_PALETTE.garden.accent}
        intensity={5.4}
        distance={11}
        decay={2}
      />
      {!reducedMotion && (
        <mesh
          ref={activeClusterRingRef}
          position={[activeClusterPos.x, activeClusterPos.y, activeClusterPos.z]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[0.95, 0.018, 8, 40]} />
          <meshBasicMaterial
            color={CHAPTER_PALETTE.garden.accent}
            transparent
            opacity={0.72}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}
