import { projects } from "../../../data/projects";
import { skillCategories } from "../../../data/skills";
import { badges } from "../../../data/badges";
import { experience } from "../../../data/experience";

export function ArrivalGreyboxFallback() {
  return (
    <group position={[0, 0.45, 0]}>
      <mesh>
        <octahedronGeometry args={[0.74, 0]} />
        <meshStandardMaterial color="#121a2e" emissive="#2a7fff" emissiveIntensity={1.2} />
      </mesh>
      <mesh rotation={[0.5, 0.2, 0]}>
        <torusGeometry args={[1.38, 0.06, 8, 32]} />
        <meshStandardMaterial color="#b9c9e0" metalness={0.85} roughness={0.25} />
      </mesh>
    </group>
  );
}

export function ArchiveGreyboxFallback() {
  return (
    <group position={[0, 0, -18.5]}>
      <mesh position={[0, -0.8, 0]}>
        <boxGeometry args={[8.4, 0.3, 23]} />
        <meshStandardMaterial color="#090f1d" />
      </mesh>
      {[0, 1].map((idx) => {
        const z = -12.5 - idx * 8.0 - 2.2;
        const side = idx === 0 ? -1 : 1;
        return (
          <mesh key={idx} position={[side * 2.5, 1.15, z]} rotation={[0, side * -0.25, 0]}>
            <boxGeometry args={[2.1, 2.9, 0.3]} />
            <meshStandardMaterial color="#15233e" emissive="#256ee0" emissiveIntensity={0.25} />
          </mesh>
        );
      })}
    </group>
  );
}

export function FoundryGreyboxFallback() {
  return (
    <group>
      <mesh position={[0, -0.75, -58]}>
        <boxGeometry args={[10.8, 0.35, 55]} />
        <meshStandardMaterial color="#090f1d" />
      </mesh>
      {projects.slice(0, 4).map((p, i) => (
        <mesh key={p.id} position={[(i % 2 === 0 ? -1 : 1) * 3.15, 0.2, -34 - i * 4.2]}>
          <cylinderGeometry args={[1.1, 1.3, 0.6, 8]} />
          <meshStandardMaterial color="#10182b" />
        </mesh>
      ))}
    </group>
  );
}

export function GardenGreyboxFallback() {
  return (
    <group position={[0, 0, -97]}>
      {skillCategories.map((cat, idx) => {
        const angle = (idx / skillCategories.length) * Math.PI * 2 + 0.35;
        return (
          <mesh key={cat.id} position={[Math.cos(angle) * 2.7, 1.0, Math.sin(angle) * 2.7]}>
            <icosahedronGeometry args={[0.42, 0]} />
            <meshStandardMaterial color={cat.color} emissive={cat.color} emissiveIntensity={0.45} />
          </mesh>
        );
      })}
    </group>
  );
}

export function AnnexGreyboxFallback() {
  return (
    <group>
      {badges.map((b, i) => (
        <mesh key={b.id} position={[(i % 2 === 0 ? -1 : 1) * 2.4, 0.9, -112 - i * 2.1]}>
          <boxGeometry args={[0.75, 2.2, 0.55]} />
          <meshStandardMaterial color="#15233e" emissive="#3b9cff" emissiveIntensity={0.2} />
        </mesh>
      ))}
    </group>
  );
}

export function BridgeTowerGreyboxFallback() {
  return (
    <group>
      <mesh position={[0, -0.65, -144]}>
        <boxGeometry args={[4.4, 0.35, 22]} />
        <meshStandardMaterial color="#0f182c" />
      </mesh>
      {experience.map((e, i) => (
        <mesh key={e.id} position={[(i % 2 === 0 ? -1 : 1) * 2.1, 1.35, -137 - i * 5.2]}>
          <boxGeometry args={[0.48, 2.8, 0.48]} />
          <meshStandardMaterial color="#b4c4dc" />
        </mesh>
      ))}
      <mesh position={[0, 6.5, -165]}>
        <cylinderGeometry args={[0.48, 1.85, 15, 10]} />
        <meshStandardMaterial color="#16233d" />
      </mesh>
    </group>
  );
}
