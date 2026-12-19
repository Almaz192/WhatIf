// What If 11, draft 2: the details: real hands, contact shadows, the guard's kit, shoe treads, coins and straps on the floor, what hangs under the ceiling. Pure functions of the frame.
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { You, YouSpec, youMats } from "../../cast/You";
import { facets, rbox, ring } from "../../cast/toon";
import { HandC, HandPose, handPose } from "../usb/handC";
import { Act, placed, toP } from "../death/actB";
import { canvasTex, std } from "../ten/motelKit";
import { memo } from "../util";
import { Inst, V3, rng, setInst, ss } from "../usb/kitB";
import { mtx, Toon } from "./props";
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- a real hand on an arm: wrist, where the fingers point, where the palm looks (world)
export type FH = { side: 1 | -1; wrist: V3; dir: V3; palm: V3; pose: HandPose; pole?: V3; s?: number };
export const handM = (h: FH) => {
  const k = h.s ?? 1.12, X = new THREE.Vector3(...h.dir).normalize(), Y = new THREE.Vector3(...h.palm); Y.addScaledVector(X, -Y.dot(X)).normalize();
  const Z = new THREE.Vector3().crossVectors(X, Y); return new THREE.Matrix4().makeBasis(X.multiplyScalar(k), Y.multiplyScalar(k), Z.multiplyScalar(k)).setPosition(...h.wrist);
};
export const withHands = (s: YouSpec, a: Act, hs: FH[]): Act => { const o = { ...a }; for (const h of hs) { const ik = { hand: toP(h.wrist, a, s.height ?? 1), pole: h.pole ?? [h.side * 0.8, 0.4, -0.5] as V3, rot: [0, 0, 0] as V3 }; if (h.side > 0) o.reachL = ik; else o.reachR = ik; } return o; };
/** hides the mitten (and the bare forearm inside the sleeve). The rig numbers its parts and the numbers shift when the face changes, so React reuses a hidden part as a sleeve (torn arms in the draft 2 render, never in single stills): `Handed` therefore mounts the figure anew on every frame (key = time). */
const HideHands: React.FC<{ left: boolean; right: boolean; children: React.ReactNode }> = ({ left, right, children }) => (
  <group ref={(g: THREE.Group | null) => { const you = g?.children[0]; if (!you) return; you.traverse((o) => { o.visible = true; });
    for (const [fore, hand, off] of [[5, 6, left], [8, 9, right]] as [number, number, boolean][]) { if (you.children[hand]) you.children[hand].visible = !off; const c = you.children[fore]?.children; if (c?.length === 3) c[2].visible = !off; } }}>{children}</group>
);
export const Handed: React.FC<{ s: YouSpec; a: Act; hands: FH[]; seed?: number }> = ({ s, a: a0, hands, seed = 8 }) => {
  const a = withHands(s, a0, hands), M = youMats(placed(s, a));
  return (<><HideHands key={a.t} left={hands.some((h) => h.side > 0)} right={hands.some((h) => h.side < 0)}><You {...placed(s, a)} expr={a.expr} blink={a.blink} seed={seed} light={{ gain: 1, tint: 0.25 }} /></HideHands>
    {hands.map((h, i) => { const m = handM(h), e = new THREE.Vector3().setFromMatrixPosition(M[h.side > 0 ? "elL" : "elR"]), f = e.applyMatrix4(m.clone().invert()).normalize(); return <HandC key={i} matrix={m} pose={h.pose} skin={s.skin} side={h.side} fore={[f.x, f.y, f.z]} gain={1} tint={0.3} res={0.0015} />; })}</>);
};
const up: V3 = [3, 3, 6], dn: V3 = [0, 84, 96];
/** n raised fingers, the rest folded under the thumb */
export const fingers = (n: number): HandPose => handPose({ index: n > 0 ? [7, 3, 6] : dn, middle: n > 1 ? [0, 3, 6] : dn, ring: n > 2 ? [-7, 4, 8] : dn, pinky: [-6, 84, 96], thumb: [0.07, 0.036, 0.004] }); void up;

// ---------------------------------------------------------------- soft contact shadows under shoes and knees
const shTex = () => canvasTex("v11Shadow", 128, 128, (g) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, "rgba(14,16,34,1)"); r.addColorStop(0.45, "rgba(14,16,34,.72)"); r.addColorStop(1, "rgba(14,16,34,0)"); g.clearRect(0, 0, 128, 128); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const shMat = (o: number) => memo(`v11:sh${o}`, () => new THREE.MeshBasicMaterial({ map: shTex(), transparent: true, opacity: o / 10, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
export const Blob: React.FC<{ p: V3; sx: number; sz: number; yaw?: number; o?: number }> = ({ p, sx, sz, yaw = 0, o = 0.6 }) => { const q = Math.round(o * 10); return q < 1 ? null : <mesh position={p} rotation={[-Math.PI / 2, 0, yaw]} scale={[sx, sz, 1]} material={shMat(q)} layers={NOINK} renderOrder={0} geometry={memo("v11:unitP", () => new THREE.PlaneGeometry(1, 1))} />; };
export const Grounded: React.FC<{ s: YouSpec; a: Act; knees?: boolean }> = ({ s, a, knees }) => {
  const m = youMats(placed(s, a)), y = a.rotationY * (Math.PI / 180);
  return <>{(["ftL", "ftR", ...(knees ? ["knL", "knR"] : [])] as ("ftL" | "ftR" | "knL" | "knR")[]).map((b, i) => { const kn = b[0] === "k", p = new THREE.Vector3(0, kn ? 0 : -0.04, kn ? 0 : 0.05).applyMatrix4(m[b]), h = Math.max(0, p.y - (kn ? 0.08 : 0.05)); return <Blob key={b} p={[p.x, 0.0035 + i * 0.0004, p.z]} sx={kn ? 0.3 : 0.25 + h} sz={kn ? 0.34 : 0.42 + h} yaw={y} o={0.75 * (1 - ss(0.02, 0.45, h))} />; })}</>;
};

// ---------------------------------------------------------------- the guard's kit: a patent visor, a cap badge, a radio with an aerial, a key ring
export const GuardKit: React.FC<{ s: YouSpec; a: Act }> = ({ s, a }) => {
  const m = youMats(placed(s, a)), on = (b: "head" | "spine", p: V3, r: V3 = [0, 0, 0]) => m[b].clone().multiply(mtx(p, r));
  const star = facets("v11:capStar", Array.from({ length: 20 }, (_, i) => { const a = (Math.floor(i / 2) / 10) * TAU, r = Math.floor(i / 2) % 2 ? 0.019 : 0.037; return [Math.sin(a) * r, Math.cos(a) * r, i % 2 ? 0.007 : 0] as V3; }));
  return (<>
    <Toon geo={rbox(0.27, 0.02, 0.14, 0.009, 0.03, 35)} color="#0f1526" matrix={on("head", [0, 0.302, 0.215], [0.16, 0, 0])} seed={61} />
    <Toon geo={rbox(0.15, 0.004, 0.022, 0.002)} color="#8fa4d8" matrix={on("head", [0.02, 0.3145, 0.232], [0.16, 0.06, 0])} hull={0} seed={62} shadows={false} />
    <Toon geo={star} color="#f2c63c" matrix={on("head", [0, 0.366, 0.185], [-0.12, 0, 0])} hull={0.55} seed={63} />
    <Toon geo={rbox(0.052, 0.105, 0.036, 0.008)} color="#1a1f2e" matrix={on("spine", [0.19, -0.1, 0.085], [0, 0.5, 0.05])} hull={0.7} seed={64} />
    <Toon geo={rbox(0.011, 0.085, 0.011, 0.004)} color="#1a1f2e" matrix={on("spine", [0.203, -0.015, 0.08], [0, 0.5, 0.05])} hull={0.5} seed={65} />
    <Toon geo={rbox(0.03, 0.03, 0.006, 0.002)} color="#8b96b4" matrix={on("spine", [0.2, -0.085, 0.104], [0, 0.5, 0.05])} hull={0.3} seed={66} />
    <group matrixAutoUpdate={false} matrix={on("spine", [-0.17, -0.185, 0.115], [0, -0.4, 0])}>
      <mesh geometry={memo("v11:keyRing", () => new THREE.TorusGeometry(0.027, 0.0045, 8, 30))} material={memo("v11:keyM", () => std("#e9b93c", 0.3, 0.6, { emissive: new THREE.Color("#7a4c08"), emissiveIntensity: 0.4 }))} layers={NOINK} castShadow />
      {[-0.35, 0.1, 0.5].map((r, i) => <group key={i} position={[0.016 * (i - 1), -0.026, 0.006 * (i - 1)]} rotation={[0, 0, r]}><mesh position={[0, -0.03, 0]} layers={NOINK} material={memo("v11:keyM2", () => std(i === 1 ? "#cfd6e6" : "#e9b93c", 0.3, 0.6, { emissive: new THREE.Color("#6a5a30"), emissiveIntensity: 0.3 }))} geometry={memo("v11:keyG", () => new THREE.BoxGeometry(0.013, 0.06, 0.005))} /></group>)}
    </group>
  </>);
};
/** rubber ridges under the shoes (the jump over the lens) */
export const Treads: React.FC<{ s: YouSpec; a: Act }> = ({ s, a }) => { const m = youMats(placed(s, a)), g = rbox(0.094, 0.014, 0.019, 0.005); return <>{(["ftL", "ftR"] as const).map((b) => <React.Fragment key={b}>{[-0.052, -0.016, 0.02, 0.056, 0.092, 0.128, 0.16].map((z, i) => <Toon key={i} geo={g} color={i % 2 ? "#c79b63" : "#b98a52"} matrix={m[b].clone().multiply(mtx([0, -0.083, z], [0, i % 2 ? 0.16 : -0.16, 0]))} hull={0.4} seed={70 + i} shadows={false} />)}</React.Fragment>)}</>; };

// ---------------------------------------------------------------- the floor: coins, paper straps
const COINS: [number, number][] = [[0.74, 0.62], [0.81, 0.69], [-0.66, 0.25], [1.15, 1.72], [-0.95, 1.55], [0.42, -0.4], [-0.22, -1.1], [0.9, -0.75], [-1.2, -1.9], [0.15, -2.6], [0.72, -3.2], [-0.35, -3.6], [0.66, -3.9], [0.94, -4.2], [-0.5, 2.72], [1.75, 2.62], [-1.3, 0.75], [1.42, 0.1], [0.55, 2.5], [-0.12, -3.95]];
const STRAPS: [number, number, number][] = [[1.28, 0.35, 0.4], [-0.82, 0.95, 1.2], [1.5, -0.45, 2], [0.95, 1.95, 0.2], [-1.15, 2.6, 0.7], [0.5, -1.5, 1.6], [1.62, 1.2, 1]];
export const Litter: React.FC = () => (<>
  <Inst count={COINS.length} cast receive geo={memo("v11:coin", () => new THREE.CylinderGeometry(0.032, 0.032, 0.009, 28))} mat={memo("v11:coinM", () => std("#ffcf3a", 0.25, 0.6, { emissive: new THREE.Color("#b87400"), emissiveIntensity: 0.55 }))} fill={(im) => { const r = rng(6); COINS.forEach(([x, z], i) => setInst(im, i, [x, i === 1 ? 0.011 : 0.006, z], [i === 1 ? 0.16 : 0, r() * 6, 0])); }} />
  <Inst count={COINS.length} receive geo={memo("v11:coinR", () => { const g = new THREE.TorusGeometry(0.0235, 0.0026, 6, 28); g.rotateX(Math.PI / 2); g.translate(0, 0.0046, 0); return g; })} mat={memo("v11:coinRM", () => std("#c88a10", 0.4, 0.5))} fill={(im) => { const r = rng(6); COINS.forEach(([x, z], i) => setInst(im, i, [x, i === 1 ? 0.011 : 0.006, z], [i === 1 ? 0.16 : 0, r() * 6, 0])); }} />
  <Inst count={STRAPS.length} cast receive geo={memo("v11:strap", () => { const g = new THREE.CylinderGeometry(0.052, 0.052, 0.04, 28, 1, true, 0, TAU * 0.86); g.scale(1, 1, 0.5); g.translate(0, 0.021, 0); return g; })} mat={memo("v11:strapM", () => std("#f0b44a", 0.8, 0, { side: THREE.DoubleSide }))} fill={(im) => STRAPS.forEach(([x, z, y], i) => setInst(im, i, [x, 0.001, z], [0, y, 0]))} />
</>);
