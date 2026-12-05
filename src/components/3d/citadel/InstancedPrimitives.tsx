import { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import type { MeshPrimitive } from "./citadelBundles";

export interface InstanceTransform {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
}

export function InstancedPrimitives({
  primitives,
  transforms,
}: {
  primitives: MeshPrimitive[];
  transforms: InstanceTransform[];
}) {
  const count = transforms.length;
  return (
    <>
      {primitives.map((prim, pIdx) => (
        <InstancedPrimitiveLayer
          key={pIdx}
          primitive={prim}
          transforms={transforms}
          count={count}
        />
      ))}
    </>
  );
}

function InstancedPrimitiveLayer({
  primitive,
  transforms,
  count,
}: {
  primitive: MeshPrimitive;
  transforms: InstanceTransform[];
  count: number;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || count === 0) return;
    const parentObj = new THREE.Object3D();
    const localObj = new THREE.Object3D();
    localObj.position.copy(primitive.position);
    localObj.rotation.copy(primitive.rotation);
    localObj.scale.copy(primitive.scale);
    localObj.updateMatrix();
    const combined = new THREE.Matrix4();

    for (let i = 0; i < count; i++) {
      const t = transforms[i];
      parentObj.position.set(t.position[0], t.position[1], t.position[2]);
      if (t.rotation) parentObj.rotation.set(t.rotation[0], t.rotation[1], t.rotation[2]);
      else parentObj.rotation.set(0, 0, 0);
      if (typeof t.scale === "number") parentObj.scale.setScalar(t.scale);
      else if (t.scale) parentObj.scale.set(t.scale[0], t.scale[1], t.scale[2]);
      else parentObj.scale.set(1, 1, 1);
      parentObj.updateMatrix();
      combined.multiplyMatrices(parentObj.matrix, localObj.matrix);
      mesh.setMatrixAt(i, combined);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [primitive, transforms, count]);

  useEffect(() => {
    const mesh = ref.current;
    return () => {
      mesh?.dispose();
    };
  }, []);

  if (count === 0) return null;
  const matArg = Array.isArray(primitive.material) ? primitive.material[0] : primitive.material;
  return (
    <instancedMesh
      ref={ref}
      args={[primitive.geometry, matArg, count]}
      frustumCulled={false}
    />
  );
}
