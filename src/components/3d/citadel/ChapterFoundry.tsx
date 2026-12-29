import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { CHAPTER_PALETTE } from "../../../data/chapterPalette";
import { projects } from "../../../data/projects";
import { getProjectMachine, type ProjectMachineSpec } from "../../../data/stations";
import {
  buildMergedSubmeshGroup,
  cloneSubtreeUnique,
  disposeObject3D,
  extractAssetPrimitives,
  getBundleUrl,
  mergePlacedObjects,
  type MeshPrimitive,
} from "./citadelBundles";
import { HiddenGlyphMesh } from "./HiddenGlyphMesh";
import { InstancedPrimitives, type InstanceTransform } from "./InstancedPrimitives";
import { getArmWorkPose } from "./armWorkCycle";

const ROTATION_CYCLE = (Math.PI * 2) / 6;

function findPayloadSocket(root: THREE.Object3D): THREE.Object3D | null {
  let exact: THREE.Object3D | null = null;
  let numbered: THREE.Object3D | null = null;
  root.traverse((node) => {
    if (node.name === "Socket_Payload") exact ??= node;
    else if (/^Socket_Payload(?:\.?\d+)$/.test(node.name)) numbered ??= node;
  });
  return exact ?? numbered;
}

const PROP_NODE_BY_KIND: Record<string, string> = {
  "ledger-cylinder": "Prop_LedgerCylinders",
  "prism-triad": "Prop_RetailPrism",
  "map-pin-ring": "Prop_MapPinRing",
  "archive-plinths": "Prop_ArchivePlinths",
  "sos-mast": "Prop_SignalMast",
  "task-orbit": "Prop_TaskNodeRing",
  "brand-pylon": "Prop_BrandPylon",
  "glass-panels": "Prop_GlassPanels",
  "stock-shuttle": "Prop_StockShuttles",
  "dispatch-cube": "Prop_DispatchCube",
  "tiered-pedestal": "Prop_ShowcasePedestal",
  "showcase-plates": "Prop_BotanicalPlates",
};

const MACHINE_NODE_BY_ARCHETYPE: Record<ProjectMachineSpec["archetype"], string> = {
  "vault-forge": "Machine_VaultForge",
  "neural-core": "Machine_NeuralCore",
  "assembly-arm": "Machine_FoundryArm",
  "drone-swarm": "Machine_DroneRelay",
  "signal-conveyor": "Machine_SignalConveyor",
};

interface FoundryVaultUnitProps {
  index: number;
  bayTemplate: THREE.Object3D;
  machineTemplate: THREE.Object3D;
  propTemplate: THREE.Object3D;
  dronePrims: MeshPrimitive[];
  spec: ProjectMachineSpec;
  active: boolean;
  reducedMotion: boolean;
  isLow: boolean;
  activeChapterIdx: number;
}

function FoundryVaultUnit({
  index,
  bayTemplate,
  machineTemplate,
  propTemplate,
  dronePrims,
  spec,
  active,
  reducedMotion,
  isLow,
  activeChapterIdx,
}: FoundryVaultUnitProps) {
  const [hovered, setHovered] = useState(false);
  const [tapped, setTapped] = useState(false);
  const woke = active || hovered || tapped;

  const z = -34 - index * 4.2;
  const side = index % 2 === 0 ? -1 : 1;

  const armBaseRef = useRef<THREE.Object3D | null>(null);
  const armShoulderRef = useRef<THREE.Object3D | null>(null);
  const armElbowRef = useRef<THREE.Object3D | null>(null);
  const vfOuterRef = useRef<THREE.Object3D | null>(null);
  const vfInnerRef = useRef<THREE.Object3D | null>(null);
  const ncRingARef = useRef<THREE.Object3D | null>(null);
  const ncRingBRef = useRef<THREE.Object3D | null>(null);
  const ncRingCRef = useRef<THREE.Object3D | null>(null);
  const ncPrismRef = useRef<THREE.Object3D | null>(null);
  const shuttleRef = useRef<THREE.Object3D | null>(null);
  const droneClusterRef = useRef<THREE.Group>(null);
  const payloadAnchorRef = useRef<THREE.Object3D | null>(null);
  const emissiveMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);

  const { vaultGroup } = useMemo(() => {
    const bay = buildMergedSubmeshGroup(bayTemplate, spec.accentHex);
    const machine = cloneSubtreeUnique(machineTemplate, spec.accentHex);
    const prop = buildMergedSubmeshGroup(propTemplate, spec.accentHex);

    const machineSocket = bay.getObjectByName("Socket_Machine");
    if (machineSocket) {
      machineSocket.add(machine);
    } else {
      bay.add(machine);
    }

    const payloadSocket = findPayloadSocket(machine) ?? findPayloadSocket(bay);
    if (payloadSocket) {
      prop.position.set(0, 0.04, 0);
      prop.scale.setScalar(spec.archetype === "assembly-arm" ? 0.72 : 0.92);
      payloadSocket.add(prop);
    } else {
      bay.add(prop);
    }

    armBaseRef.current = machine.getObjectByName("Joint_Base") ?? null;
    armShoulderRef.current = machine.getObjectByName("Joint_Shoulder") ?? null;
    armElbowRef.current = machine.getObjectByName("Joint_Elbow") ?? null;
    vfOuterRef.current = machine.getObjectByName("VaultForge_Ring_Outer") ?? null;
    vfInnerRef.current = machine.getObjectByName("VaultForge_Ring_Inner") ?? null;

    ncRingARef.current = machine.getObjectByName("NeuralCore_Ring_A") ?? null;
    ncRingBRef.current = machine.getObjectByName("NeuralCore_Ring_B") ?? null;
    ncRingCRef.current = machine.getObjectByName("NeuralCore_Ring_C") ?? null;
    ncPrismRef.current = machine.getObjectByName("NeuralCore_Prism") ?? null;

    shuttleRef.current = machine.getObjectByName("Conveyor_Shuttle") ?? null;
    payloadAnchorRef.current = prop;

    const emissiveMats: THREE.MeshStandardMaterial[] = [];
    const accent = new THREE.Color(spec.accentHex);
    [bay, machine, prop].forEach((root) => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
          const isGlowMat =
            obj.material.emissive.getHex() > 0 ||
            obj.material.name.includes("ElectricBlue") ||
            obj.material.name.includes("CoreHeartGlow");
          if (isGlowMat) {
            obj.material.emissive.copy(accent);
            emissiveMats.push(obj.material);
          }
        }
      });
    });
    emissiveMatsRef.current = emissiveMats;

    return { vaultGroup: bay };
  }, [bayTemplate, machineTemplate, propTemplate, spec.archetype, spec.accentHex]);

  useEffect(() => {
    return () => {
      disposeObject3D(vaultGroup);
    };
  }, [vaultGroup]);

  const droneTransforms = useMemo<InstanceTransform[]>(() => {
    const count = isLow ? 2 : 3;
    return Array.from({ length: count }, (_, d) => {
      const a = (d / count) * Math.PI * 2;
      return {
        position: [Math.cos(a) * 0.85, (d % 2) * 0.16, Math.sin(a) * 0.85],
        rotation: [0, -a + Math.PI * 0.5, 0],
        scale: 0.9,
      };
    });
  }, [isLow]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime() + spec.posePhase;
    const onScreen =
      activeChapterIdx >= 1 &&
      activeChapterIdx <= 3 &&
      state.camera.position.z < -8 &&
      Math.abs(state.camera.position.z - z) < 14;
    const armPose = spec.archetype === "assembly-arm" ? getArmWorkPose(t) : null;
    if (!onScreen) return;

    const targetEmissive = woke ? 2.4 : 0.75;

    for (const m of emissiveMatsRef.current) {
      m.emissiveIntensity = reducedMotion
        ? targetEmissive
        : THREE.MathUtils.lerp(m.emissiveIntensity, targetEmissive, 0.12);
    }

    if (reducedMotion) return;
    const cycle = t * ROTATION_CYCLE;

    if (spec.archetype === "assembly-arm") {
      if (armPose && armBaseRef.current) armBaseRef.current.rotation.y = armPose.baseYaw;
      if (armPose && armShoulderRef.current) armShoulderRef.current.rotation.x = armPose.shoulder;
      if (armPose && armElbowRef.current) armElbowRef.current.rotation.x = armPose.elbow;
      if (armPose && payloadAnchorRef.current) payloadAnchorRef.current.position.y = armPose.payloadY;
    } else if (spec.archetype === "vault-forge") {
      if (vfOuterRef.current) vfOuterRef.current.rotation.y = cycle;
      if (vfOuterRef.current) {
        vfOuterRef.current.rotation.x = Math.sin(cycle * 0.72) * 0.18;
        vfOuterRef.current.position.y = Math.sin(cycle * 1.35) * 0.07;
      }
      if (vfInnerRef.current) vfInnerRef.current.rotation.z = -cycle * 1.12;
      if (vfInnerRef.current) {
        vfInnerRef.current.rotation.x = Math.cos(cycle * 0.84) * 0.22;
        vfInnerRef.current.position.y = Math.cos(cycle * 1.2) * 0.06;
      }
    } else if (spec.archetype === "neural-core") {
      if (ncRingARef.current) ncRingARef.current.rotation.z = cycle;
      if (ncRingARef.current) {
        ncRingARef.current.rotation.x = Math.sin(cycle * 0.68) * 0.22;
        ncRingARef.current.position.y = Math.sin(cycle * 1.2) * 0.08;
      }
      if (ncRingBRef.current) ncRingBRef.current.rotation.y = -cycle * 0.72;
      if (ncRingBRef.current) {
        ncRingBRef.current.rotation.x = Math.cos(cycle * 0.74) * 0.24;
        ncRingBRef.current.position.x = Math.cos(cycle * 0.62) * 0.12;
        ncRingBRef.current.position.z = Math.sin(cycle * 0.62) * 0.12;
      }
      if (ncRingCRef.current) ncRingCRef.current.rotation.x = cycle * 0.58;
      if (ncRingCRef.current) {
        ncRingCRef.current.rotation.z = Math.sin(cycle * 0.9) * 0.24;
        const pulse = 1 + Math.sin(cycle * 1.4) * 0.07;
        ncRingCRef.current.scale.setScalar(pulse);
      }
      if (ncPrismRef.current) ncPrismRef.current.rotation.y = cycle * 1.2;
      if (ncPrismRef.current) {
        ncPrismRef.current.rotation.x = Math.sin(cycle * 0.82) * 0.18;
        ncPrismRef.current.position.y = 0.08 + Math.sin(cycle * 1.25) * 0.08;
      }
    } else if (spec.archetype === "drone-swarm") {
      if (droneClusterRef.current) {
        droneClusterRef.current.rotation.y = cycle;
        droneClusterRef.current.position.x = Math.cos(cycle * 0.7) * 0.32;
        droneClusterRef.current.position.y = 1.35 + Math.sin(cycle) * 0.22;
        droneClusterRef.current.position.z = -0.15 + Math.sin(cycle * 0.7) * 0.32;
        const pulse = 1 + Math.sin(cycle * 1.3) * 0.06;
        droneClusterRef.current.scale.setScalar(pulse);
      }
    } else if (spec.archetype === "signal-conveyor") {
      if (shuttleRef.current) {
        shuttleRef.current.position.x = Math.sin(cycle) * 0.72;
        shuttleRef.current.position.y = Math.sin(cycle * 1.7) * 0.12;
        shuttleRef.current.position.z = Math.cos(cycle * 0.85) * 0.18;
        shuttleRef.current.rotation.z = Math.sin(cycle * 0.9) * 0.16;
      }
    }

    if (payloadAnchorRef.current && spec.archetype !== "assembly-arm" && spec.archetype !== "signal-conveyor") {
      payloadAnchorRef.current.rotation.y = cycle;
    }
  });

  return (
    <group
      position={[side * 3.15, 0, z]}
      rotation={[0, side * -0.35 + spec.posePhase * 0.06, 0]}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
      onClick={() => setTapped((v) => !v)}
    >
      <primitive object={vaultGroup} />
      {spec.archetype === "drone-swarm" && dronePrims.length > 0 && (
        <group ref={droneClusterRef} position={[0, 1.35, -0.15]}>
          <InstancedPrimitives primitives={dronePrims} transforms={droneTransforms} />
        </group>
      )}
      {woke && (
        <pointLight
          position={[0, 1.95, 0.95]}
          color={spec.accentHex}
          intensity={active ? 5.6 : 2.8}
          distance={9.5}
          decay={2}
        />
      )}
    </group>
  );
}

interface ChapterFoundryProps {
  lod: "high" | "low";
  activeChapterIdx: number;
  activeStationId: string;
  activeStationInChapter: number;
  reducedMotion: boolean;
  reducedInstances?: boolean;
}

export default function ChapterFoundry({
  lod,
  activeChapterIdx,
  activeStationId,
  activeStationInChapter,
  reducedMotion,
  reducedInstances,
}: ChapterFoundryProps) {
  const gltf = useGLTF(getBundleUrl("foundry", lod));
  const compactInstances = reducedInstances ?? lod === "low";
  const groupRef = useRef<THREE.Group>(null);

  const { bayObj, gantryBatches, dronePrims, machinesByKey, propsByKey } = useMemo(() => {
    const s = gltf.scene;
    const bay = s.getObjectByName("Asset_VaultBay");
    const gantry = s.getObjectByName("Asset_FoundryGantryTruss");
    const drone = s.getObjectByName("Machine_FoundryDrone");

    const gantryPlacements: { object: THREE.Object3D; matrix: THREE.Matrix4 }[] = [];
    if (gantry) {
      const dummy = new THREE.Object3D();
      const zSteps = compactInstances ? [-34, -46, -58, -70, -82] : [-33, -39, -45, -51, -57, -63, -69, -75, -81];
      for (const z of zSteps) {
        dummy.position.set(0, -0.1, z);
        dummy.updateMatrix();
        gantryPlacements.push({ object: gantry, matrix: dummy.matrix.clone() });
      }
    }

    const machines: Record<string, THREE.Object3D> = {};
    for (const [arch, nodeName] of Object.entries(MACHINE_NODE_BY_ARCHETYPE)) {
      const obj = s.getObjectByName(nodeName);
      if (obj) machines[arch] = obj;
    }

    const propsMap: Record<string, THREE.Object3D> = {};
    for (const [kind, nodeName] of Object.entries(PROP_NODE_BY_KIND)) {
      const obj = s.getObjectByName(nodeName);
      if (obj) propsMap[kind] = obj;
    }

    return {
      bayObj: bay,
      gantryBatches: mergePlacedObjects(gantryPlacements, CHAPTER_PALETTE.foundry.accent),
      dronePrims: drone ? extractAssetPrimitives(drone, CHAPTER_PALETTE.foundry.accent) : [],
      machinesByKey: machines,
      propsByKey: propsMap,
    };
  }, [gltf.scene, compactInstances]);

  useEffect(() => {
    return () => {
      gantryBatches.forEach((b) => b.geometry.dispose());
    };
  }, [gantryBatches]);

  useFrame((state) => {
    if (!groupRef.current) return;
    // Hide entire Foundry outside +-1 chapter window (visible=false)
    groupRef.current.visible =
      activeChapterIdx >= 1 && activeChapterIdx <= 3 && state.camera.position.z < -8;
  });

  const centerVaultIdx =
    activeChapterIdx < 2
      ? 0
      : activeChapterIdx > 2
        ? projects.length - 1
        : Math.max(0, Math.min(projects.length - 1, activeStationInChapter));

  return (
    <group ref={groupRef}>
      {/* Enclosed Industrial Foundry Hall Envelope */}
      <group position={[0, 0, -58]}>
        <mesh position={[0, -0.75, 0]}>
          <boxGeometry args={[10.8, 0.35, 56]} />
          <meshStandardMaterial color="#1b2940" metalness={0.3} roughness={0.56} />
        </mesh>
        <mesh position={[-5.45, 2.4, 0]}>
          <boxGeometry args={[0.45, 6.4, 56]} />
          <meshStandardMaterial color="#202f49" metalness={0.28} roughness={0.58} />
        </mesh>
        <mesh position={[5.45, 2.4, 0]}>
          <boxGeometry args={[0.45, 6.4, 56]} />
          <meshStandardMaterial color="#202f49" metalness={0.28} roughness={0.58} />
        </mesh>
        <mesh position={[0, 5.75, 0]}>
          <boxGeometry args={[11.4, 0.4, 56]} />
          <meshStandardMaterial color="#2a3a56" metalness={0.3} roughness={0.56} />
        </mesh>
      </group>

      {/* Merged Overhead Gantry Trusses (<= 3 draw calls total) */}
      {gantryBatches.map((b, idx) => (
        <mesh key={idx} geometry={b.geometry} material={b.material} frustumCulled={false} />
      ))}

      {/* Hidden Foundry Glyph */}
      <HiddenGlyphMesh
        position={[0, 3.85, -48.5]}
        reducedMotion={reducedMotion}
      />

      {/* Render ONLY active station + 1 neighbor on phones (max 2 vaults), +/-1 neighbor on desktop (max 3 vaults) */}
      {bayObj &&
        projects.map((proj, i) => {
          const visibleCompact =
            centerVaultIdx === projects.length - 1
              ? i === centerVaultIdx || i === centerVaultIdx - 1
              : i === centerVaultIdx || i === centerVaultIdx + 1;
          const isRendered = compactInstances ? visibleCompact : Math.abs(i - centerVaultIdx) <= 1;
          if (!isRendered) return null;

          const spec = getProjectMachine(proj);
          const mach = machinesByKey[spec.archetype];
          const prop = propsByKey[spec.propKind];
          if (!mach || !prop) return null;
          return (
            <FoundryVaultUnit
              key={proj.id}
              index={i}
              bayTemplate={bayObj}
              machineTemplate={mach}
              propTemplate={prop}
              dronePrims={dronePrims}
              spec={spec}
              active={activeStationId === `vault-${proj.id}`}
              reducedMotion={reducedMotion}
              isLow={compactInstances}
              activeChapterIdx={activeChapterIdx}
            />
          );
        })}
    </group>
  );
}
