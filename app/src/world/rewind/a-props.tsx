// What If 14 (agent A): what the two boys hold and wear (sandwich halves, backpacks), the pinching hand and the poses of the bus stop.
import React from "react";
import * as THREE from "three";
import { youMats, YouSpec } from "../../cast/You";
import type { PoseDef } from "../../cast/rig";
import { rbox } from "../../cast/toon";
import { Act, placed } from "../death/actB";
import { FH } from "../vault/extras";
import { Toon, mtx } from "../vault/props";
import { GRIP, gripStick } from "../usb/handC";
import { V3, lerp } from "../usb/kitB";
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

/** the matrix of a foot (the frame of world/rewind/a-shoe.tsx) */
export const footM = (s: YouSpec, a: Act, side: "ftL" | "ftR") => youMats(placed(s, a))[side];

// ---------------------------------------------------------------- backpacks: the hero's is navy, the friend's is tan
export const Bag: React.FC<{ s: YouSpec; a: Act; color: string }> = ({ s, a, color }) => <Backpack at={{ ...placed(s, a), spec: s }} color={color} />;
export const NAVY = "#33477f", TAN = "#c99a52";

// ---------------------------------------------------------------- poses
/** a child on a bench: seat = its height (m), k = the child's height factor; the feet do not reach the ground, sw = the swing of the legs (radians) */
export const kidSit = (seat: number, k: number, sw: number, o: Partial<PoseDef> = {}): PoseDef => ({ root: [0, seat / k - 0.725, 0], pelvis: [-3, 0, 0], spine: [5, 0, 0], neck: [2, 0, 0], head: [2, 0, 0], hipL: [-86, 0, 5], hipR: [-86, 0, -5], knL: 74 + 20 * Math.sin(sw), knR: 74 - 20 * Math.sin(sw), ftL: 6, ftR: 6, shL: [-18, 0, 10], elL: -52, shR: [-18, 0, -10], elR: -52, ...o });
/** on one knee (the left one), the right foot flat in front, bent over that shoe; up 0 = looks at the shoe .. 1 = the back straight, the face raised */
export const kneel = (up: number): PoseDef => ({ root: [0, lerp(-0.47, -0.44, up), -0.03], pelvis: [lerp(16, 4, up), 0, 0], spine: [lerp(36, 8, up), lerp(-6, 0, up), 0], neck: [lerp(8, 0, up), 0, 0], head: [lerp(10, -6, up), 0, 0], ikFL: { ankle: [0.1, 0.12, -0.3], pole: [0.14, 0.02, 1.2], toe: 62 }, ikFR: { ankle: [-0.09, 0.08, 0.26], pole: [-0.2, 1.4, 1.0], yaw: 4 }, shL: [-30, 0, 8], elL: -60, shR: [-30, 0, -8], elR: -60 });
/** the driver's cap: a stiff visor and a pale badge on the printed dome (hairStyle "cap", capHigh) */
export const CapVisor: React.FC<{ s: YouSpec; a: Act }> = ({ s, a }) => { const h = youMats(placed(s, a)).head, on = (p: V3, r: V3) => h.clone().multiply(mtx(p, r)); return <><Toon geo={rbox(0.27, 0.02, 0.15, 0.009, 0.03, 35)} color="#1f4488" matrix={on([0, 0.318, 0.215], [0.14, 0, 0])} seed={61} gain={1} tint={0.25} /><Toon geo={rbox(0.07, 0.05, 0.012, 0.005)} color="#ffd23a" matrix={on([0, 0.385, 0.178], [-0.3, 0, 0])} hull={0.5} seed={62} gain={1} tint={0.25} /></>; };
