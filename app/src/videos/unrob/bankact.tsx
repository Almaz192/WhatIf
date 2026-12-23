// What If 17: helpers of the bank scenes (coordinator): grips, the hero with the mop, a stack in two hands, the big bag.
import React from "react";
import * as THREE from "three";
import { axisM, LootBag, Mop, MOP } from "../../world/unrob/props";
import { Grounded, GuardKit, handM, withHands } from "../../world/vault/extras";
import { You, YouSpec, youMats } from "../../cast/You";
import { HandC, HideHands } from "../../world/usb/handC";
import { placed } from "../../world/death/actB";
import { memo } from "../../world/util";
import { std } from "../../world/ten/motelKit";
import { NOINK } from "../../engine/ink";
import { Act, dirW, FH, FIST, HAND, handPose, mtx, toW, V3 } from "./act";
export const v3 = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
const N = (v: V3) => new THREE.Vector3(...v).normalize();
/** a fist round a pole: pt = the point of the pole in the palm, axis = the pole's direction on the thumb side, palm = where the palm looks (all world) */
export const gripPole = (side: 1 | -1, pt: V3, axis: V3, palm: V3, o: { pole?: V3; s?: number; pose?: FH["pose"] } = {}): FH => {
  const s = o.s ?? 1.12, Z = N(axis), Y = N(palm); Y.addScaledVector(Z, -Y.dot(Z)).normalize(); const X = new THREE.Vector3().crossVectors(Y, side < 0 ? Z : Z.clone().negate());
  const w = new THREE.Vector3(...pt).addScaledVector(X, -0.082 * s).addScaledVector(Y, -0.034 * s); return { side, wrist: v3(w), dir: v3(X), palm: v3(Y), pose: o.pose ?? FIST, pole: o.pole ?? [side * 0.9, 0.3, -0.4], s };
};
/** both hands on a mop (its head at `head`, the pole toward `up`): u1 / u2 = how far up the pole the lower / the upper hand holds. top = the side that holds the upper end */
export const mopHands = (a: Act, head: V3, up: V3, u1: number, u2: number, top: 1 | -1 = 1, o: { palmA?: V3; palmB?: V3 } = {}): FH[] => {
  const d = N(up), at = (u: number): V3 => v3(new THREE.Vector3(...head).addScaledVector(d, u)), low = (-top) as 1 | -1, dn = v3(d.clone().negate()); void dn;
  return [gripPole(low, at(u1), v3(d), o.palmA ?? dirW(a, [0.35 * -low, -0.15, -0.6])), gripPole(top, at(u2), v3(d), o.palmB ?? dirW(a, [0.35 * -top, -0.4, -0.6]))];
};
export const mopM = (head: V3, up: V3, x: V3 = [1, 0, 0]) => axisM(head, up, x);
/** open hands on the two short ends of a stack that lies along the person's x axis; c = the middle of its bottom in person space, h = its height */
export const FLAT = handPose({ index: [4, 10, 12], middle: [0, 11, 13], ring: [-5, 13, 15], pinky: [-11, 16, 18], thumb: [0.07, 0.03, 0.07] });
export const stackHands = (a: Act, c: V3, h = 0.14, o: { w?: number; k?: number; spread?: number; tilt?: number } = {}): FH[] => ([1, -1] as const).map((s) => { const x = s * ((o.w ?? 0.25) / 2 + 0.016 + (o.spread ?? 0)); return { side: s, wrist: toW(a, [c[0] + x + s * 0.024, c[1] + h * 0.45, c[2] - 0.1], o.k ?? 1), dir: dirW(a, [-s * 0.1, 0.1 + (o.tilt ?? 0), 1]), palm: dirW(a, [-s, 0, 0]), pose: FLAT, pole: [s * 0.8, -0.35, -0.2] as V3, s: 1.12 }; });
export const stackM = (a: Act, c: V3, k = 1) => mtx(toW(a, c, k), [0, (a.rotationY * Math.PI) / 180, 0]);
/** the big money bag; `slack` 1 = empty */
export const BIG = 1.42;
export const BigBag: React.FC<{ matrix: THREE.Matrix4; fill?: number; open?: number; handles?: boolean }> = ({ matrix, fill = 1, open = 0, handles }) => <LootBag matrix={matrix.clone().multiply(new THREE.Matrix4().makeScale(BIG, BIG, BIG))} fill={fill} open={open} handles={handles} />;
/** a police officer: the uniform kit follows the free hands */
export const Cop: React.FC<{ s: YouSpec; a: Act; hands?: FH[]; seed?: number }> = ({ s, a, hands = [], seed }) => <><Man s={s} a={a} hands={hands} seed={seed} /><GuardKit s={s} a={hands.length ? withHands(s, a, hands) : a} /></>;
export { HAND, MOP, Mop };

/** a person with free hands (the forearm of a LEFT hand is mirrored in z, else the wrist stub pokes out of the sleeve as a ball). A wrist beyond the arm's reach is pulled back onto the arm (the sleeve never tears off the hand); tells (console) when that was more than 2.5 cm or a sole is under the floor */
export const Man: React.FC<{ s: YouSpec; a: Act; hands?: FH[]; seed?: number; ground?: number; chest?: number }> = (p) => {
  const k = p.s.height ?? 1, R = 0.474 * k, M0 = youMats(placed(p.s, p.a)), out: string[] = [];
  const hands = p.hands?.map((h) => { const s = new THREE.Vector3().setFromMatrixPosition(M0[h.side > 0 ? "shL" : "shR"]), w = new THREE.Vector3(...h.wrist), d = w.distanceTo(s); if (d <= R) return h; if (d > R + 0.025) out.push(`reach ${h.side > 0 ? "L" : "R"} +${(d - R).toFixed(3)}`); return { ...h, wrist: v3(s.add(w.sub(s).multiplyScalar(R / d))) }; });
  const M = hands?.length ? youMats(placed(p.s, withHands(p.s, p.a, hands))) : M0;
  if ((p.ground ?? 0) > -1) for (const b of ["ftL", "ftR"] as const) for (const z of [-0.05, 0.17]) { const y = new THREE.Vector3(0, -0.08, z).applyMatrix4(M[b]).y - (p.ground ?? 0); if (y < -0.03) out.push(`${b} ${z > 0 ? "toe" : "heel"} under the floor ${y.toFixed(3)}`); }
  if (out.length) console.error(`W17 t${((p.a.t - 100) * 30).toFixed(0)} ${p.s.hoodie}: ${out.join("; ")}`);
  const a = hands?.length ? withHands(p.s, p.a, hands) : p.a, g = p.ground ?? 0, you = <You {...placed(p.s, a)} expr={a.expr} blink={a.blink} seed={p.seed ?? 8} light={{ gain: 1, tint: 0.25 }} chest={p.chest ?? 0} />;
  return (<>{hands?.length ? <HideHands key={a.t} left={hands.some((h) => h.side > 0)} right={hands.some((h) => h.side < 0)}>{you}</HideHands> : you}
    {hands?.map((h, i) => { const m = handM(h), q = new THREE.Vector3().setFromMatrixPosition(M[h.side > 0 ? "elL" : "elR"]).applyMatrix4(m.clone().invert()).normalize(); return <HandC key={i} matrix={m} pose={h.pose} skin={p.s.skin} side={h.side} fore={[q.x, q.y, -h.side * q.z]} gain={1} tint={0.3} res={0.0015} />; })}
    <group position={[0, g, 0]}><Grounded s={p.s} a={g ? { ...a, position: [a.position[0], a.position[1] - g, a.position[2]] } : a} /></group></>);
};
/** world point -> the person space of an actor (for ikFL / ikFR / ikL / ikR) */
export const inP = (a: { position: V3; rotationY: number }, w: V3, k = 1): V3 => { const r = (-a.rotationY * Math.PI) / 180, x = w[0] - a.position[0], z = w[2] - a.position[2]; return [(x * Math.cos(r) + z * Math.sin(r)) / k, (w[1] - a.position[1]) / k, (-x * Math.sin(r) + z * Math.cos(r)) / k]; };
/** the straps of the bag on his shoulders (spine space) */
const strapGeo = () => memo("w17:straps", () => [1, -1].map((s) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(([[0.125, 0.33, -0.2], [0.13, 0.385, -0.07], [0.13, 0.36, 0.08], [0.135, 0.22, 0.16], [0.15, 0.08, 0.13], [0.175, 0.03, -0.02], [0.15, 0.03, -0.19]] as V3[]).map(([x, y, z]) => new THREE.Vector3(x * s, y, z))), 48, 0.017, 10)));
/** the hero with THE bag on his back; fill 1 = ten million, 0.06 = empty. hands default: fists on the straps */
export const Loaded: React.FC<{ s: YouSpec; a: Act; hands?: FH[]; fill?: number; ground?: number; k?: number; dy?: number }> = ({ s, a, hands = [], fill = 1, ground, k = 1, dy = 0 }) => {
  const M = youMats(placed(s, hands.length ? withHands(s, a, hands) : a)).spine;
  return (<><Man s={s} a={a} hands={hands} ground={ground} /><BigBag matrix={M.clone().multiply(fill > 0.5 ? mtx([0, -0.06 + dy, -0.405], [0, 0, 0], k) : mtx([0, 0.16, -0.158], [-Math.PI / 2, 0, 0], 0.62))} fill={fill} open={fill > 0.5 ? 1 : 0} handles={false} />
    <group matrixAutoUpdate={false} matrix={M}>{strapGeo().map((g, i) => <mesh key={i} geometry={g} material={memo("w17:strapM", () => std("#34435a", 0.8))} castShadow receiveShadow layers={NOINK} />)}</group></>);
};
/** fists on the straps in front of the chest */
export const strapHands = (s: YouSpec, a: Act): FH[] => { const M = youMats(placed(s, a)).spine; return ([1, -1] as const).map((q) => { const p = new THREE.Vector3(q * 0.135, 0.215, 0.178).applyMatrix4(M), ax = new THREE.Vector3(0, 1, -0.15).transformDirection(M), pm = new THREE.Vector3(-q * 0.25, 0, -1).transformDirection(M); return gripPole(q, v3(p), v3(ax), v3(pm), { pole: [q * 0.9, -0.5, 0.1] }); }); };
