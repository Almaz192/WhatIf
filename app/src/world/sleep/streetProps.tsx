// What If 05 "No Sleep" (agent D): small things of the night street and the poses of the man who sits in it.
//   <Bench>        a park bench (wood slats, dark iron ends), seat top at `seat` m above its origin, faces local +z
//   <Moth>         a moth that circles a point (the streetlamp's bulb): body + two wings, slow wing beat (never a strobe)
//   sitDown(...)   a seated pose (feet flat, thighs level) with two arm variants for <You pose=...>
//   <WindowSill>   not needed: the old house's room is built into the house (streetHouses.tsx)
import React from "react";
import * as THREE from "three";
import type { PoseDef } from "../../cast/rig";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";

type V3 = [number, number, number];
const D2R = Math.PI / 180;

const benchMats = () => memo("sleep:bench:mats", () => ({
  wood: new THREE.MeshStandardMaterial({ color: "#8a6a44", roughness: 0.85 }),
  iron: new THREE.MeshStandardMaterial({ color: "#2a2e30", roughness: 0.5, metalness: 0.5 }),
}));
/** a park bench for two: origin on the ground at the centre of the seat, the person sits facing local +z, back at -z */
export const Bench: React.FC<{ position: V3; rotationY?: number; seat?: number }> = ({ position, rotationY = 0, seat = 0.47 }) => {
  const M = benchMats(), W = 1.7;
  return (
    <group position={position} rotation={[0, rotationY * D2R, 0]}>
      {[0, 1, 2].map((i) => <mesh key={`s${i}`} position={[0, seat - 0.03, -0.17 + i * 0.17]} material={M.wood} castShadow receiveShadow layers={NOINK}><boxGeometry args={[W, 0.05, 0.15]} /></mesh>)}
      {[0, 1, 2].map((i) => <mesh key={`b${i}`} position={[0, seat + 0.22 + i * 0.16, -0.27 - i * 0.025]} rotation={[-0.12, 0, 0]} material={M.wood} castShadow receiveShadow layers={NOINK}><boxGeometry args={[W, 0.12, 0.04]} /></mesh>)}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (W / 2 - 0.06), 0, 0]}>
          <mesh position={[0, seat / 2 - 0.02, 0.18]} material={M.iron} castShadow layers={NOINK}><boxGeometry args={[0.06, seat - 0.04, 0.06]} /></mesh>
          <mesh position={[0, seat / 2 + 0.15, -0.3]} rotation={[-0.12, 0, 0]} material={M.iron} castShadow layers={NOINK}><boxGeometry args={[0.06, seat + 0.5, 0.06]} /></mesh>
          <mesh position={[0, seat + 0.2, -0.06]} material={M.iron} castShadow layers={NOINK}><boxGeometry args={[0.06, 0.05, 0.62]} /></mesh>
        </group>
      ))}
    </group>
  );
};

const mothMats = () => memo("sleep:moth:mats", () => ({
  body: new THREE.MeshStandardMaterial({ color: "#8a7a62", roughness: 0.9 }),
  wing: new THREE.MeshStandardMaterial({ color: "#d9cdb4", roughness: 0.9, side: THREE.DoubleSide, emissive: "#6a5a40", emissiveIntensity: 0.5 }),
}));
const wingGeo = () => memo("sleep:moth:wing", () => {
  const g = new THREE.BufferGeometry();
  // a rounded triangle wing hinged at the origin, spreading along +x
  g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.03, 0.12, 0, 0.07, 0.15, 0, -0.01, 0, 0, 0.03, 0.15, 0, -0.01, 0.02, 0, -0.06], 3));
  g.computeVertexNormals();
  return g;
});
/** a moth flying slow loops round `center` (radius r m); f = frame, s = seconds offset */
export const Moth: React.FC<{ center: V3; f: number; r?: number; scale?: number; seed?: number }> = ({ center, f, r = 0.55, scale = 1.3, seed = 0 }) => {
  const M = mothMats(), t = f / 30 + seed;
  const a = 1.9 * t + 0.9 * Math.sin(0.6 * t), rr = r * (1 + 0.18 * Math.sin(0.9 * t + 1));
  const pos: V3 = [center[0] + rr * Math.cos(a), center[1] + 0.12 * Math.sin(2.3 * t) - 0.05, center[2] + rr * Math.sin(a) * 0.9];
  const heading = -a + Math.PI / 2 + Math.PI;                 // along the loop
  const flap = 0.62 * Math.sin(2 * Math.PI * 4.2 * t);        // a wing beat of ~7 frames
  return (
    <group position={pos} rotation={[0.12 * Math.sin(1.7 * t), heading, 0.12]} scale={scale}>
      <mesh material={M.body} layers={NOINK} rotation={[Math.PI / 2, 0, 0]}><capsuleGeometry args={[0.012, 0.07, 3, 6]} /></mesh>
      <group rotation={[0, 0, flap]}><mesh geometry={wingGeo()} material={M.wing} layers={NOINK} /></group>
      <group rotation={[0, Math.PI, -flap]}><mesh geometry={wingGeo()} material={M.wing} layers={NOINK} /></group>
    </group>
  );
};

/** a seated pose (person origin on the floor under the pelvis, facing +z): thighs level, feet flat. `arms`:
 *  "knees" both hands resting on the thighs; "chair" both hands on the chair arms; "talk" the right hand open in the air
 *  (hand goal given in person space) and the left on the knee. */
export function sitDown(arms: "knees" | "chair" | "talk" = "knees", o: { lean?: number; hand?: V3; spread?: number } = {}): PoseDef {
  const lean = o.lean ?? 0, sp = o.spread ?? 0;
  const base: PoseDef = {
    root: [0, -0.27, 0], pelvis: [-4, 0, 0], spine: [6 + 8 * lean, 0, 0], neck: [4, 0, 0], head: [2, 0, 0],
    hipL: [-88, 0, 6 + sp], hipR: [-88, 0, -6 - sp],
    ikFL: { ankle: [0.15, 0.08, 0.42], pole: [0.2, 1.0, 1.2], yaw: 8 }, ikFR: { ankle: [-0.15, 0.08, 0.4], pole: [-0.2, 1.0, 1.2], yaw: 8 },
  };
  if (arms === "knees") return { ...base, ikL: { hand: [0.2, 0.7, 0.3], pole: [0.7, 0.5, -0.1], rot: [0, 0, 0] }, ikR: { hand: [-0.2, 0.7, 0.3], pole: [-0.7, 0.5, -0.1], rot: [0, 0, 0] } };
  if (arms === "chair") return { ...base, ikL: { hand: [0.4, 0.74, 0.14], pole: [0.8, 0.5, -0.2], rot: [0, 0, 0] }, ikR: { hand: [-0.4, 0.74, 0.14], pole: [-0.8, 0.5, -0.2], rot: [0, 0, 0] } };
  return { ...base, ikL: { hand: [0.2, 0.7, 0.3], pole: [0.7, 0.5, -0.1], rot: [0, 0, 0] }, ikR: { hand: o.hand ?? [-0.3, 1.15, 0.45], pole: [-0.8, 0.9, -0.1], rot: [-30, 0, 20] } };
}
