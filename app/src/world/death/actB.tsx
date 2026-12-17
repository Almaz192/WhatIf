// What If 10 "Faked Death" (agent B): acting helpers for my shots (copied from the finished shots of What If 09, adapted): an actor = a spec + a
// pose stack + a place; world <-> person space; hands, expressions that change on a blink; the cop's sleeve; a held paper fan, a watch.
import React from "react";
import * as THREE from "three";
import type { V3 } from "../../engine/camera";
import type { ExprName } from "../../cast/face";
import type { IK, PoseInput } from "../../cast/rig";
import { You, YouSpec, youMats } from "../../cast/You";
import { NOINK } from "../../engine/ink";
import { canvasTex } from "../ten/motelKit";
import { D2R } from "./kitB";

export type Act = { pose: PoseInput; t: number; position: V3; rotationY: number; look?: [number, number, number?]; expr?: ExprName; blink?: number; reachL?: IK; reachR?: IK };
export const placed = (s: YouSpec, a: Act) => ({ pose: a.pose, t: a.t, position: a.position, rotationY: a.rotationY, look: a.look, reachL: a.reachL, reachR: a.reachR, spec: s, scale: s.height ?? 1 });
export const Actor: React.FC<{ s: YouSpec; a: Act; gain?: number; tint?: number; seed?: number; shadows?: boolean }> = ({ s, a, gain = 0.95, tint = 0.4, seed = 8, shadows = true }) => (
  <You {...placed(s, a)} expr={a.expr} blink={a.blink} seed={seed} light={{ gain, tint }} shadows={shadows} />
);
/** a world point -> the person space of an actor (IK goals); the actor's scale is divided out */
export const toP = (w: V3, a: { position: V3; rotationY: number }, scale = 1): V3 => {
  const r = -a.rotationY * D2R, x = w[0] - a.position[0], z = w[2] - a.position[2];
  return [(x * Math.cos(r) + z * Math.sin(r)) / scale, (w[1] - a.position[1]) / scale, (-x * Math.sin(r) + z * Math.cos(r)) / scale];
};
/** expressions change only on a closed blink of both eyes */
export const exprs = (f: number, keys: [number, ExprName][]): { expr: ExprName; blink?: number } => {
  let e = keys[0][1], blink: number | undefined;
  for (let i = 1; i < keys.length; i++) { if (f >= keys[i][0]) e = keys[i][1]; const d = Math.abs(f - keys[i][0]); if (d < 3) blink = Math.max(blink ?? 0, d <= 1 ? 1 : 0.5); }
  return { expr: e, blink };
};
export const handPoint = (s: YouSpec, a: Act, side: 1 | -1, local: V3) => new THREE.Vector3(...local).applyMatrix4(youMats(placed(s, a))[side > 0 ? "haL" : "haR"]);
export const bonePoint = (s: YouSpec, a: Act, bone: "spine" | "pelvis" | "head" | "shL" | "shR" | "haL" | "haR", local: V3) => new THREE.Vector3(...local).applyMatrix4(youMats(placed(s, a))[bone]);
export const compose = (p: V3 | THREE.Vector3, q: THREE.Quaternion, s = 1) => new THREE.Matrix4().compose(Array.isArray(p) ? new THREE.Vector3(...p) : p, q, new THREE.Vector3(s, s, s));
export const quat = (rx: number, ry: number, rz: number, o: THREE.EulerOrder = "YXZ") => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, o));
/** slow breathing / sway on a pose (degrees), always smooth */
export const live = (f: number, k = 1): Partial<Record<"spine" | "neck" | "head", V3>> => ({
  spine: [1.2 * k * Math.sin(f / 13), 1.6 * k * Math.sin(f / 23 + 1), 0.9 * k * Math.sin(f / 29)],
  neck: [0.9 * k * Math.sin(f / 17 + 2), 1.2 * k * Math.sin(f / 21), 0],
  head: [0.9 * k * Math.sin(f / 19), 1.2 * k * Math.sin(f / 26 + 2), 1.6 * k * Math.sin(f / 24 + 0.5)],
});

/** a pose with the slow breathing / sway ADDED to its spine / neck / head */
export const liveOn = (p: Record<string, unknown>, f: number, k = 1): import("../../cast/rig").PoseDef => {
  const d = live(f, k), add = (v: unknown, w: V3 | undefined): V3 => { const b = Array.isArray(v) ? (v as V3) : [0, 0, 0]; return [b[0] + (w?.[0] ?? 0), b[1] + (w?.[1] ?? 0), b[2] + (w?.[2] ?? 0)]; };
  return { ...p, spine: add(p.spine, d.spine), neck: add(p.neck, d.neck), head: add(p.head, d.head) } as import("../../cast/rig").PoseDef;
};

// ---------------------------------------------------------------- props held by hands
const paperTex = () => canvasTex("death:bills", 256, 180, (g) => {
  g.fillStyle = "#f3eee0"; g.fillRect(0, 0, 256, 180);
  g.fillStyle = "rgba(80,80,90,0.55)";
  for (let i = 0; i < 9; i++) g.fillRect(16, 16 + i * 14, 70 + ((i * 53) % 120), 5);          // grey lines of text (unreadable)
  g.fillStyle = "#c8312a"; g.fillRect(150, 100, 90, 58);                                       // the red stamp block
  g.fillStyle = "#f3eee0"; g.fillRect(158, 108, 74, 42);
  g.fillStyle = "#c8312a"; g.fillRect(166, 118, 58, 8); g.fillRect(166, 134, 40, 8);
  g.fillStyle = "#c8312a"; g.fillRect(0, 0, 256, 10);
});
/** a fan of overdue notices (paper sheets, red stamps, no readable text): origin at the grip, the sheets rise along +y and fan about z */
export const BillFan: React.FC<{ matrix: THREE.Matrix4; n?: number }> = ({ matrix, n = 5 }) => {
  const t = paperTex();
  const mat = React.useMemo(() => new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }), [t]);
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} material={mat} position={[0.0, 0.085, 0.002 * i]} rotation={[0, 0, (i - (n - 1) / 2) * 0.17]} castShadow layers={NOINK}>
          <planeGeometry args={[0.15, 0.105]} />
        </mesh>
      ))}
    </group>
  );
};
/** a wrist watch: a strap ring and a face; origin at the wrist centre, +y toward the elbow (hand-bone space: the forearm points to -y) */
export const Watch: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => (
  <group matrixAutoUpdate={false} matrix={matrix}>
    <mesh rotation={[0, 0, 0]} layers={NOINK}><cylinderGeometry args={[0.036, 0.036, 0.022, 20, 1, true]} /><meshStandardMaterial color="#3a2a1e" roughness={0.6} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 0, 0.036]} rotation={[Math.PI / 2, 0, 0]} layers={NOINK}><cylinderGeometry args={[0.022, 0.022, 0.008, 22]} /><meshStandardMaterial color="#d9c28a" roughness={0.3} metalness={0.8} /></mesh>
    <mesh position={[0, 0, 0.0405]} layers={NOINK}><circleGeometry args={[0.017, 22]} /><meshStandardMaterial color="#f4efe2" roughness={0.5} /></mesh>
    <mesh position={[0, 0.006, 0.041]} layers={NOINK}><boxGeometry args={[0.002, 0.012, 0.0005]} /><meshBasicMaterial color="#222" /></mesh>
    <mesh position={[0.005, 0, 0.041]} layers={NOINK}><boxGeometry args={[0.009, 0.002, 0.0005]} /><meshBasicMaterial color="#222" /></mesh>
  </group>
);
/** a navy contract folder (a flat slab with a pale label strip); origin at its centre */
export const Folder: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => (
  <group matrixAutoUpdate={false} matrix={matrix}>
    <mesh castShadow layers={NOINK}><boxGeometry args={[0.24, 0.32, 0.03]} /><meshStandardMaterial color="#c9a56a" roughness={0.8} /></mesh>
    <mesh position={[0, 0.0, 0.0155]} layers={NOINK}><planeGeometry args={[0.2, 0.28]} /><meshStandardMaterial color="#f1ead9" roughness={0.9} /></mesh>
    <mesh position={[-0.05, 0.1, 0.0162]} layers={NOINK}><planeGeometry args={[0.08, 0.025]} /><meshBasicMaterial color="#8a2a22" /></mesh>
  </group>
);
/** a ring: a thin gold band round the finger and a bright stone (bigger than life so it reads on a phone); origin at the finger centre, finger along +y */
export const Ring: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => (
  <group matrixAutoUpdate={false} matrix={matrix}>
    <mesh rotation={[Math.PI / 2, 0, 0]} layers={NOINK}><torusGeometry args={[0.0105, 0.0026, 10, 24]} /><meshStandardMaterial color="#e8c04a" roughness={0.2} metalness={0.9} emissive="#6a4a10" emissiveIntensity={0.4} /></mesh>
    <mesh position={[0, 0.0, 0.0135]} layers={NOINK}><octahedronGeometry args={[0.0066]} /><meshStandardMaterial color="#ffffff" roughness={0.1} metalness={0.2} emissive="#cfe8ff" emissiveIntensity={1.4} /></mesh>
  </group>
);
