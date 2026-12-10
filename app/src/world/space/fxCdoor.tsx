// What If 06 "No Spacesuit": agent C's outer hatch DOOR seen from INSIDE the airlock (C10): a round steel door on the left
// hinge of A's hatch (layout.ts HATCH), swinging from open (`open` 1 = 105 deg out) to shut (0) over the end cap's hole. Same
// size / hinge / look as the door in station.tsx (white outer face, grey inner face, a metal rim, a yellow handle); used in
// the airlock shots instead of <Station> so nothing of the exterior hides the open hatch view. Own materials, no textures.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { HATCH } from "./layout";

const D2R = Math.PI / 180;
export const HatchDoor: React.FC<{ open: number }> = ({ open }) => {
  const M = useMemo(() => ({
    white: new THREE.MeshStandardMaterial({ color: "#eceae4", roughness: 0.7 }),
    inner: new THREE.MeshStandardMaterial({ color: "#b9bec6", roughness: 0.5, metalness: 0.5 }),
    metal: new THREE.MeshStandardMaterial({ color: "#c3c8ce", roughness: 0.35, metalness: 0.8 }),
    dark: new THREE.MeshStandardMaterial({ color: "#3d434b", roughness: 0.6, metalness: 0.3 }),
    yellow: new THREE.MeshStandardMaterial({ color: "#f2b822", roughness: 0.5 }),
  }), []);
  useEffect(() => () => { Object.values(M).forEach((m) => m.dispose()); }, [M]);
  const r = HATCH.r, a = -Math.min(1, Math.max(0, open)) * 105 * D2R;
  const disc = useMemo(() => { const g = new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.07, 64); g.rotateX(Math.PI / 2); return g; }, [r]);
  const face = useMemo(() => { const g = new THREE.CircleGeometry(r - 0.02, 48); g.rotateY(Math.PI); return g; }, [r]);
  const rim = useMemo(() => new THREE.TorusGeometry(r - 0.02, 0.028, 10, 64), [r]);
  const handle = useMemo(() => new THREE.TorusGeometry(0.1, 0.017, 8, 24, Math.PI), []);
  const hub = useMemo(() => { const g = new THREE.CylinderGeometry(0.07, 0.07, 0.04, 24); g.rotateX(Math.PI / 2); return g; }, []);
  useEffect(() => () => { disc.dispose(); face.dispose(); rim.dispose(); handle.dispose(); hub.dispose(); }, [disc, face, rim, handle, hub]);
  return (
    <group position={HATCH.hinge} rotation={[0, a, 0]}>
      <group position={[r, 0, 0]}>
        <mesh geometry={disc} material={M.white} position={[0, 0, 0.035]} castShadow receiveShadow />
        <mesh geometry={face} material={M.inner} position={[0, 0, -0.004]} />
        <mesh geometry={rim} material={M.metal} position={[0, 0, -0.012]} />
        <mesh geometry={handle} material={M.yellow} position={[0.02, -0.05, -0.02]} rotation={[0, Math.PI, Math.PI / 2]} />
        <mesh geometry={hub} material={M.dark} position={[-0.12, 0, -0.03]} />
      </group>
      <mesh position={[0, 0, 0.03]}><cylinderGeometry args={[0.035, 0.035, 0.5, 12]} /><meshStandardMaterial color="#7d838c" roughness={0.45} metalness={0.7} /></mesh>
    </group>
  );
};
