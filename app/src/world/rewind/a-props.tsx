// What If 14 (agent A): what the two boys hold and wear (sandwich halves, red shoelaces, backpacks), the pinching hand and the poses of the bus stop.
// LACES live in the FOOT BONE frame (sole bottom at y -0.08, toe toward +z) of a printed person; the state of the bow comes from bowAt().
import React from "react";
import * as THREE from "three";
import { youMats, YouSpec } from "../../cast/You";
import type { PoseDef } from "../../cast/rig";
import { rbox, sblob, tubePath } from "../../cast/toon";
import { Act, placed, toP } from "../death/actB";
import { FH } from "../vault/extras";
import { D2R, Toon, mtx } from "../vault/props";
import { GRIP, gripStick } from "../usb/handC";
import { V3, clamp01, lerp, lerp3, ss } from "../usb/kitB";
import { Backpack } from "../luck/backpackA";
import { memo } from "../util";

export const KS = 0.92;            // the size of a child's hand
/** a hand whose thumb and two fingers pinch the WORLD point p; dir = where the fingers point, palm = where the palm looks (world) */
const pinchPose0 = (open: number) => gripStick({ roll: 0, lean: 90, open, size: [0.06, 0.012, 0.012] }).pose;
export const PINCH = memo("rew:pinch", () => pinchPose0(0)), PINCH_OPEN = memo("rew:pinchO", () => pinchPose0(1));
export const pinchH = (side: 1 | -1, p: V3, dir: V3, palm: V3, o: { s?: number; pole?: V3; pose?: FH["pose"] } = {}): FH => {
  const s = o.s ?? KS, X = new THREE.Vector3(...dir).normalize(), Y = new THREE.Vector3(...palm); Y.addScaledVector(X, -Y.dot(X)).normalize(); const Z = new THREE.Vector3().crossVectors(X, Y), c = GRIP.c0;
  const w = new THREE.Vector3(...p).addScaledVector(X, -c[0] * s).addScaledVector(Y, -c[1] * s).addScaledVector(Z, -c[2] * s * (side > 0 ? -1 : 1));
  return { side, wrist: [w.x, w.y, w.z], dir, palm, pose: o.pose ?? PINCH, pole: o.pole ?? [side * 0.9, 0.3, -0.2], s };
};

// ---------------------------------------------------------------- half a sandwich: a triangle of bread, lettuce, tomato, cheese; origin at its centre, the cut side up, thickness along z
const tri = (k: string, s: number, d: number, bite: boolean) => memo(`rew:tri:${k}`, () => {
  const h = new THREE.Shape(); h.moveTo(-s, -s * 0.5); h.lineTo(s, -s * 0.5); if (bite) { h.lineTo(s * 0.42, s * 0.08); h.absarc(s * 0.12, s * 0.42, s * 0.36, -0.86, -2.6, true); h.lineTo(-s * 0.3, s * 0.2); } else h.lineTo(0, s * 0.5); h.closePath();
  const g = new THREE.ExtrudeGeometry(h, { depth: d, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -d / 2); g.computeVertexNormals(); return g;
});
export const Sandwich: React.FC<{ matrix: THREE.Matrix4; bite?: boolean }> = ({ matrix, bite = false }) => {
  const at = (z: number, k = 1) => matrix.clone().multiply(mtx([0, 0, z], [0, 0, 0], k)), b = bite ? "b" : "";
  return (<>{[-1, 1].map((s) => <Toon key={s} geo={tri(`bread${b}`, 0.088, 0.013, bite)} color="#f3cf8e" matrix={at(s * 0.019)} hull={0.6} gain={1} tint={0.25} seed={5 + s} />)}
    <Toon geo={tri(`let${b}`, 0.095, 0.005, bite)} color="#6fbf4a" matrix={at(0.006)} hull={0.3} gain={1} tint={0.25} seed={8} /><Toon geo={tri(`tom${b}`, 0.086, 0.005, bite)} color="#e2503a" matrix={at(-0.005)} hull={0.3} gain={1} tint={0.25} seed={9} /></>);
};

// ---------------------------------------------------------------- the shoelace
export const LACE = "#e2432c";
const K: V3 = [0, 0.036, 0.06];
/** one side of the bow: A = the far point of the loop (= K: no loop), w = its half width, E = the end of the lace, drape 0 = a tight line .. 1 = lies over the shoe */
export type Half = { A: V3; w: number; E: V3; drape: number };
export const BOW = { A: [0.078, 0.047, 0.05] as V3, w: 0.02, E: [0.055, -0.002, 0.128] as V3, loose: [0.112, -0.071, 0.13] as V3 };
export const half = (s: 1 | -1, o: Partial<Half> = {}): Half => { const m = (v: V3): V3 => [s * v[0], v[1], v[2]]; return { A: m(BOW.A), w: BOW.w, E: m(BOW.E), drape: 1, ...o }; };
export const looseHalf = (s: 1 | -1): Half => ({ A: K, w: 0, E: [s * BOW.loose[0], BOW.loose[1], BOW.loose[2]], drape: 1 });
export const mixHalf = (a: Half, b: Half, t: number): Half => ({ A: lerp3(a.A, b.A, t), w: lerp(a.w, b.w, t), E: lerp3(a.E, b.E, t), drape: lerp(a.drape, b.drape, t) });
export const knotAt = K;
const V = (a: V3) => new THREE.Vector3(...a);
const tube = (pts: THREE.Vector3[], r: number, n: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), n, r, 9, false);
const loopGeo = (h: Half) => { const k = V(K), d = V(h.A).sub(k), L = d.length(); if (L < 0.006) return null; const u = d.clone().divideScalar(L), n = new THREE.Vector3(0, 0.55, 1); n.addScaledVector(u, -n.dot(u)).normalize(); const up = new THREE.Vector3(0, 1, 0), at = (q: number, w: number, y: number) => k.clone().addScaledVector(d, q).addScaledVector(n, w * h.w).addScaledVector(up, y * L * (h.w > 0.001 ? 1 : 0)); return tube([k.clone(), at(0.3, 0.75, 0.1), at(0.7, 1, 0.1), at(0.96, 0.5, 0.03), at(1, 0, 0), at(0.94, -0.6, 0), at(0.62, -1, 0.02), at(0.25, -0.6, 0.02), k.clone()], 0.0058, 44); };
const tailGeo = (s: number, h: Half) => { const k = V(K), e = V(h.E); if (k.distanceTo(e) < 0.006) return null; const d1 = new THREE.Vector3(s * 0.034, 0.034, 0.085), d2 = e.y < -0.03 ? new THREE.Vector3(s * 0.071, -0.012, 0.11) : k.clone().lerp(e, 0.72).add(new THREE.Vector3(0, 0.008, 0)); const m = (q: number, d: THREE.Vector3) => k.clone().lerp(e, q).lerp(d, h.drape); return tube([k, m(0.33, d1), m(0.68, d2), e], 0.0058, 26); };
export const Laces: React.FC<{ ft: THREE.Matrix4; L?: Half; R?: Half; knot?: number }> = ({ ft, L = half(1), R = half(-1), knot = 1 }) => {
  const T = (g: THREE.BufferGeometry | null, k: string, hull = 0.55) => (g ? <Toon key={k} geo={g} color={LACE} matrix={ft} hull={hull} gain={1} tint={0.2} seed={31} /> : null);
  const bars = [0.082, 0.106, 0.13].map((z, i) => { const y = 0.026 + 0.32 * (z - 0.085), q = i % 2 ? 1 : -1; return tubePath(`rew:lbar${i}`, [[-0.044, y - 0.012, z - 0.006 * q], [-0.03, y + 0.004, z - 0.004 * q], [0, y + 0.007, z], [0.03, y + 0.004, z + 0.004 * q], [0.044, y - 0.012, z + 0.006 * q]], 0.0056, 18); });
  const kn = 0.6 + 0.4 * knot;
  return (<>{bars.map((g, i) => T(g, `b${i}`))}{T(tubePath("rew:lneck", [[-0.05, 0.012, 0.03], [-0.03, 0.033, 0.045], [0, 0.036, 0.058], [0.03, 0.033, 0.045], [0.05, 0.012, 0.03]], 0.0056, 20), "neck")}
    {T(loopGeo(L), "lL")}{T(loopGeo(R), "lR")}{T(tailGeo(1, L), "tL")}{T(tailGeo(-1, R), "tR")}
    <Toon geo={sblob(0.013, 0.011, 0.012, 2.3, 0.05, 71, 16)} color={LACE} matrix={ft.clone().multiply(mtx(K, [0, 0, 0], kn))} hull={0.6} gain={1} tint={0.2} seed={32} />
    {[[L, 1], [R, -1]].map(([h, s]) => { const e = (h as Half).E; return V(e).distanceTo(V(K)) > 0.01 ? <Toon key={`e${s}`} geo={sblob(0.0072, 0.0072, 0.011, 2.4, 0, 72, 12)} color="#fff3dc" matrix={ft.clone().multiply(mtx(e))} hull={0.4} gain={1} tint={0.2} seed={33} /> : null; })}</>);
};
/** the laces (tied) on both shoes of a person */
export const TiedShoes: React.FC<{ s: YouSpec; a: Act }> = ({ s, a }) => { const m = youMats(placed(s, a)); return <><Laces ft={m.ftL} /><Laces ft={m.ftR} /></>; };
export const footM = (s: YouSpec, a: Act, side: "ftL" | "ftR") => youMats(placed(s, a))[side];

// ---------------------------------------------------------------- backpacks: the hero's is navy, the friend's is tan
export const Bag: React.FC<{ s: YouSpec; a: Act; color: string }> = ({ s, a, color }) => <Backpack at={{ ...placed(s, a), spec: s }} color={color} />;
export const NAVY = "#33477f", TAN = "#c99a52";

// ---------------------------------------------------------------- poses
/** a child on a bench: seat = its height (m), k = the child's height factor; the feet do not reach the ground, sw = the swing of the legs (radians) */
export const kidSit = (seat: number, k: number, sw: number, o: Partial<PoseDef> = {}): PoseDef => ({ root: [0, seat / k - 0.725, 0], pelvis: [-3, 0, 0], spine: [5, 0, 0], neck: [2, 0, 0], head: [2, 0, 0], hipL: [-86, 0, 5], hipR: [-86, 0, -5], knL: 74 + 20 * Math.sin(sw), knR: 74 - 20 * Math.sin(sw), ftL: 6, ftR: 6, shL: [-18, 0, 10], elL: -52, shR: [-18, 0, -10], elR: -52, ...o });
/** on one knee (the left one), the right foot flat in front, bent over that shoe; up 0 = looks at the shoe .. 1 = the back straight, the face raised */
export const kneel = (up: number): PoseDef => ({ root: [0, lerp(-0.47, -0.44, up), -0.03], pelvis: [lerp(16, 4, up), 0, 0], spine: [lerp(36, 8, up), lerp(-6, 0, up), 0], neck: [lerp(8, 0, up), 0, 0], head: [lerp(10, -6, up), 0, 0], ikFL: { ankle: [0.1, 0.12, -0.3], pole: [0.14, 0.02, 1.2], toe: 62 }, ikFR: { ankle: [-0.09, 0.08, 0.26], pole: [-0.2, 1.4, 1.0], yaw: 4 }, shL: [-30, 0, 8], elL: -60, shR: [-30, 0, -8], elR: -60 });
void toP; void clamp01; void ss; void D2R; void rbox;
