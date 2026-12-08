// What If 02 "Invisible", agent A: the people of the hook (stadium gate) and the finale (the girlfriend), all built
// from the hero model (cast/people.tsx Person, recoloured): fans in made-up team colours walking to the gate, a queue
// at the turnstiles, the ticket checker with a handheld scanner, a steward in the service corridor, the girlfriend.
import React from "react";
import * as THREE from "three";
import { Person, PEOPLE } from "../../cast/people";
import type { YouSpec } from "../../cast/You";
import { WALK } from "../../cast/rig";
import type { PoseDef, PoseInput } from "../../cast/rig";
import type { ExprName } from "../../cast/face";

export type V3 = [number, number, number];
const mixHex = (a: string, b: string, t: number) => {
  const A = new THREE.Color(a), B = new THREE.Color(b);
  return "#" + A.lerp(B, t).getHexString();
};
const TEAM_A = { top: "#1f8a86", acc: "#f2b33d" }, TEAM_B = { top: "#e0603e", acc: "#22305a" };

/** fans: the passer-by presets re-dressed in team colours (tees / jackets / caps), never identical to the hero */
export const FANS: YouSpec[] = [
  { ...PEOPLE.dad, top: "tee", hoodie: TEAM_A.top, top2: TEAM_A.acc, jeans: "#3b4660" },
  { ...PEOPLE.teen, hoodie: TEAM_B.top, top2: "#f7efdc", bottom: "jeans", jeans: "#5a6f92" },
  { ...PEOPLE.jogger, hairStyle: "cap", cap: TEAM_A.acc, top: "jacket", hoodie: TEAM_A.top, top2: TEAM_A.acc, bottom: "jeans", jeans: "#2f3442" },
  { ...PEOPLE.walker, bottom: "jeans", jeans: "#41557a", top: "jacket", hoodie: TEAM_B.acc, top2: TEAM_B.top, legs: undefined },
  { ...PEOPLE.curly, top: "tee", hoodie: TEAM_B.top, top2: TEAM_B.acc, jeans: "#2f3442" },
  { ...PEOPLE.grandpa, hairStyle: "cap", cap: TEAM_B.top, hoodie: TEAM_B.acc, top2: "#f7efdc", jeans: "#5c5a55" },
  { ...PEOPLE.mum, hoodie: TEAM_A.top, top2: TEAM_A.acc, jeans: "#2f3442" },
  { ...PEOPLE.you, skin: "#c98c5d", hair: "#1d1512", hairDots: "#120a06", hairStyle: "buzz", top: "tee", hoodie: TEAM_A.acc, top2: TEAM_A.top, jeans: "#41557a", shoe: "#2b1e18", sole: "#3a2a22", height: 1.03 },
];
/** the ticket checker: staff jacket (mustard hi-vis feel, no text), cap */
export const CHECKER: YouSpec = { ...PEOPLE.dad, beard: undefined, glasses: undefined, hairStyle: "cap", cap: "#22305a", top: "jacket", hoodie: "#e8b62c", top2: "#22305a", jeans: "#2f3442", shoe: "#2b1e18", sole: "#3a2a22", build: 1.1, height: 1.02 };
/** a steward in the corridor */
export const STEWARD: YouSpec = { ...PEOPLE.grandpa, hairStyle: "short", hair: "#2e2420", glasses: undefined, top: "jacket", hoodie: "#22305a", top2: "#e8b62c", jeans: "#2f3442", height: 1.0 };
/** the girlfriend (finale): long hair, a soft cardigan over a tee, lashes */
export const GIRL: YouSpec = { ...PEOPLE.mum, skin: "#f0c09a", hair: "#7a3b22", hairDots: mixHex("#7a3b22", "#120a06", 0.45), hairStyle: "long", lashes: true, freckles: true, top: "jacket", hoodie: "#c7b6d8", top2: "#f7efdc", bottom: "jeans", jeans: "#4b5d82", shoe: "#f7efdc", sole: "#e8dcc4", accent: "#c7b6d8", build: 0.9, height: 0.95 };

export type Walker = { spec: number; from: V3; heading: number; speed?: number; phase?: number; f0?: number; expr?: ExprName; look?: [number, number] };
/** a fan walking along a straight line (heading deg, 0 = +z), the walk cycle locked to the speed (no foot sliding) */
export const WalkerP: React.FC<{ w: Walker; f: number }> = ({ w, f }) => {
  const sp = w.speed ?? 1;
  const t = (f - (w.f0 ?? 0)) / 30 + (w.phase ?? 0);
  const d = t * WALK.speed * sp, a = (w.heading * Math.PI) / 180;
  const pos: V3 = [w.from[0] + Math.sin(a) * d, 0, w.from[2] + Math.cos(a) * d];
  return <Person spec={FANS[w.spec % FANS.length]} pose="walk" t={t * sp} position={pos} rotationY={w.heading} expr={w.expr ?? "neutral"} look={w.look ? [w.look[0], w.look[1]] : undefined} seed={11 + w.spec * 5} />;
};
/** a standing person (queue, idle), small weight shifts from t */
export const Stander: React.FC<{ spec: YouSpec; pos: V3; rotY: number; f: number; pose?: PoseInput; expr?: ExprName; look?: [number, number, number?]; seed?: number; reachL?: PoseDef["ikL"]; reachR?: PoseDef["ikR"] }> = (p) => (
  <Person spec={p.spec} pose={p.pose ?? "stand"} t={p.f / 30 + (p.seed ?? 0)} position={p.pos} rotationY={p.rotY} expr={p.expr ?? "neutral"} look={p.look} seed={p.seed} reachL={p.reachL} reachR={p.reachR} />
);

// ---------------------------------------------------------------- props held in a hand (follow the hand bone)
import { youMats } from "../../cast/You";
import type { YouProps } from "../../cast/You";
type Placed = Pick<YouProps, "pose" | "t" | "look" | "reachL" | "reachR" | "position" | "rotationY" | "scale" | "breathe" | "shiver">;
const PROP_MATS = new Map<string, THREE.Material>();
const pmat = (key: string, make: () => THREE.Material) => { let m = PROP_MATS.get(key); if (!m) { m = make(); PROP_MATS.set(key, m); } return m; };
const PROP_GEO = new Map<string, THREE.BufferGeometry>();
const pgeo = (key: string, make: () => THREE.BufferGeometry) => { let g = PROP_GEO.get(key); if (!g) { g = make(); PROP_GEO.set(key, g); } return g; };
/** world matrix of a point in a hand (side +1 = left) of a placed person (spec height included in `scale`) */
export function handMatrix(p: Placed, side: 1 | -1, local: V3 = [0, -0.07, 0.02], rot: V3 = [0, 0, 0]) {
  const m = youMats(p)[side > 0 ? "haL" : "haR"];
  return m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...local), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
}
/** a phone (dark slab, lit screen on +z) */
export const Phone: React.FC<{ matrix: THREE.Matrix4; screen?: string }> = ({ matrix, screen = "#9fd8ff" }) => (
  <group matrixAutoUpdate={false} matrix={matrix}>
    <mesh geometry={pgeo("phone", () => new THREE.BoxGeometry(0.072, 0.148, 0.009))} material={pmat("phoneBody", () => new THREE.MeshStandardMaterial({ color: "#1b1d22", roughness: 0.35, metalness: 0.4 }))} castShadow />
    <mesh geometry={pgeo("phoneScr", () => new THREE.PlaneGeometry(0.064, 0.136))} material={pmat(`phoneScr${screen}`, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(screen).multiplyScalar(1.6) }))} position={[0, 0, 0.0047]} />
  </group>
);
/** a handheld ticket scanner (grip + head with a red window) */
export const Scanner: React.FC<{ matrix: THREE.Matrix4; beam?: number }> = ({ matrix, beam = 0 }) => (
  <group matrixAutoUpdate={false} matrix={matrix}>
    <mesh geometry={pgeo("scanGrip", () => new THREE.BoxGeometry(0.04, 0.11, 0.045))} material={pmat("scanBody", () => new THREE.MeshStandardMaterial({ color: "#2b2f35", roughness: 0.5 }))} castShadow />
    <mesh geometry={pgeo("scanHead", () => new THREE.BoxGeometry(0.06, 0.05, 0.12))} material={pmat("scanBody", () => new THREE.MeshStandardMaterial({ color: "#2b2f35", roughness: 0.5 }))} position={[0, 0.07, 0.04]} castShadow />
    <mesh geometry={pgeo("scanWin", () => new THREE.PlaneGeometry(0.045, 0.03))} material={pmat("scanWin", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff3a2a").multiplyScalar(2.2) }))} position={[0, 0.07, 0.1005]} />
    {beam > 0 ? <mesh geometry={pgeo("scanBeam", () => new THREE.PlaneGeometry(0.004, 0.32).rotateX(Math.PI / 2).translate(0, 0, 0.16))} material={pmat("scanBeamM", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff2a1a").multiplyScalar(3), transparent: true, opacity: 0.8, depthWrite: false }))} position={[0, 0.07, 0.1]} /> : null}
  </group>
);
