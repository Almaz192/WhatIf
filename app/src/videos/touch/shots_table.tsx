// What If 19 "Read by Touch", the table shots r1-e5: the pizza in Italian, the evenings, the notebook that falls, everything it knows. The notebook is CLOSED in every frame.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { NOINK } from "../../engine/ink";
import { youMouth } from "../../cast/You";
import { memo } from "../../world/util";
import { std } from "../../world/ten/motelKit";
import { glowTex } from "../../world/unrob/bank";
import { Tears } from "../../world/unrob/homeProps";
import { Pencil } from "../../world/touch/study";
import { Pizza, Plate, PLATE_H, Slice } from "../../world/touch/kit";
import { Book, BOOK, Page, PageStorm, StormLight, stormKey } from "../../world/touch/books";
import { Guests, TR, Trattoria } from "../../world/touch/trattoria";
import { Act, clamp01, cu, dirW, exprs, faceTo, FH, gripStick, HAND, handM, handPose, hnd, lerp, lerp3, mixPose, move, mtx, pinchPose, placed, PoseDef, S, sh, ss, toW, u01, V3, v3, withHands, youMats, youPoint } from "./act";
import { says } from "../midnight/act";
import { CHEF, HERO, MAN } from "./cast";
import { ChefIn, chefAct, FEET, heroAct, HeroSeated, ManIn, manAct, pathLen, tableHand, walkAct } from "./seat";
import { beats, CUT, W } from "./timeline";

const N3 = (v: V3) => new THREE.Vector3(...v).normalize();
/** a point of the seated hero's person space in the world */
const HQ = { position: [TR.seat[0], 0, TR.seat[2]] as V3, rotationY: 0 }, hw = (p: V3): V3 => toW(HQ, p);
// ================================================================ hands
const mixH = (a: FH, b: FH, t: number): FH => (t <= 0 ? a : t >= 1 ? b : { side: a.side, wrist: lerp3(a.wrist, b.wrist, t), dir: lerp3(a.dir, b.dir, t), palm: lerp3(a.palm, b.palm, t), pose: mixPose(a.pose, b.pose, t), pole: lerp3(a.pole ?? [a.side * 0.9, 0.3, -0.2], b.pole ?? [b.side * 0.9, 0.3, -0.2], t), s: lerp(a.s ?? 1.2, b.s ?? 1.2, t) });
/** all five fingertips together, pointing up: "ma che pizza!" */
const PURSE = pinchPose({ thumb: [0.128, 0.052, 0.012], index: [0.136, 0.042, 0.014], middle: [0.139, 0.043, -0.002], ring: [6, 34, 30], pinky: [14, 34, 30] });
const PEN = pinchPose({ thumb: [0.108, 0.05, 0.037], index: [0.121, 0.046, 0.024], middle: [0.116, 0.053, 0.012], ring: [-2, 58, 70], pinky: [-7, 62, 74] });
const POKE = handPose({ index: [3, 14, 16], middle: [0, 40, 52], ring: [-3, 46, 58], pinky: [-7, 50, 60], thumb: [0.078, 0.044, 0.03] });
/** the tip of the index finger in hand space */
const tipOf = (p: FH["pose"], side: 1 | -1): THREE.Vector3 => { const c = p.f[0], L = [0.034, 0.0235, 0.0195], v = new THREE.Vector3(0.079, 0, 0.0275); c.a.forEach((a, i) => v.add(new THREE.Vector3(...c.e1).multiplyScalar(Math.cos(a) * L[i])).add(new THREE.Vector3(...c.e2).multiplyScalar(S(a) * L[i]))); if (side > 0) v.z *= -1; return v; };
/** a hand whose index fingertip rests on the point T of a surface with the normal n (world) */
const touch = (side: 1 | -1, T: V3, n: V3, dir: V3, palm: V3, up = 0, pole?: V3): FH => { const s = 1.2, h: FH = { side, wrist: [0, 0, 0], dir, palm, pose: POKE, s, pole: pole ?? [side * 0.9, 0.2, -0.3] }, off = tipOf(POKE, side).applyMatrix4(handM(h)); return { ...h, wrist: v3(new THREE.Vector3(...T).addScaledVector(N3(n), 0.0072 * s + up).sub(off)) }; };
/** the closed notebook in the fingers: the thumb on the cover, the fingers under it. B = the matrix of the book (origin = the middle of its bottom cover); lean 0 = the hand holds its lower end, 90 = its long side */
const holdNote = (side: 1 | -1, B: THREE.Matrix4, o: { lean?: number; along?: number; out?: number; s?: number; pole?: V3 } = {}): FH => {
  const s = o.s ?? 1.18, b = BOOK.note, g = gripStick({ roll: 1, lean: o.lean ?? 0, open: 0, size: [b.h / s, b.w / s, b.t / s], along: (o.along ?? -0.04) / s }), e = new THREE.Vector3(Math.cos((41 * Math.PI) / 180), Math.sin((41 * Math.PI) / 180), 0);
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), c = new THREE.Vector3().setFromMatrixPosition(g.stick).addScaledVector(e, (o.out ?? 0) / s); g.stick.extractBasis(X, Y, Z);
  const up = Z.clone().negate(), low = X.clone().negate(), rt = new THREE.Vector3().crossVectors(up, low), k = 1 / s; c.addScaledVector(up, -b.t / 2 / s);
  const G = new THREE.Matrix4().makeBasis(rt.multiplyScalar(k), up.multiplyScalar(k), low.multiplyScalar(k)).setPosition(c); if (side > 0) G.premultiply(new THREE.Matrix4().makeScale(1, 1, -1)).multiply(new THREE.Matrix4().makeScale(-1, 1, 1));
  const H = B.clone().multiply(G.invert()), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(); H.extractBasis(x, y, z); return { side, wrist: v3(new THREE.Vector3().setFromMatrixPosition(H)), dir: v3(x.normalize()), palm: v3(y.normalize()), pose: g.pose, pole: o.pole ?? [side * 0.9, -0.3, -0.2], s };
};
/** the matrix of the notebook: c = the middle of its bottom cover, up = where the front cover looks, top = where its upper edge points (world) */
const noteM = (c: V3, up: V3, top: V3): THREE.Matrix4 => { const y = N3(up), z = N3(top).negate(); z.addScaledVector(y, -z.dot(y)).normalize(); return new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z).setPosition(...c); };
const mixM = (a: THREE.Matrix4, b: THREE.Matrix4, t: number) => { const pa = new THREE.Vector3(), pb = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), sc = new THREE.Vector3(); a.decompose(pa, qa, sc); b.decompose(pb, qb, sc); return new THREE.Matrix4().compose(pa.lerp(pb, t), qa.slerp(qb, t), new THREE.Vector3(1, 1, 1)); };

// ================================================================ r1: he orders in Italian, the chef stops writing
const CP: V3 = [0.27, 0, -0.64], CY = -40;
const PADW = 0.095, PADH = 0.135;
const Pad: React.FC<{ m: THREE.Matrix4; lines?: number }> = ({ m, lines = 3 }) => (<group matrixAutoUpdate={false} matrix={m}>
  <mesh position={[0, 0.004, 0]} geometry={memo("t19:pad", () => new THREE.BoxGeometry(PADW, 0.008, PADH))} material={memo("t19:padM", () => std("#fbf5e4", 0.9))} castShadow receiveShadow layers={NOINK} />
  <mesh position={[0, -0.0022, 0]} geometry={memo("t19:padB", () => new THREE.BoxGeometry(PADW + 0.004, 0.008, PADH + 0.004))} material={memo("t19:padBM", () => std("#2f6a4a", 0.8))} castShadow layers={NOINK} />
  <mesh position={[0, 0.0075, -PADH / 2 + 0.0055]} geometry={memo("t19:padT", () => new THREE.BoxGeometry(PADW + 0.009, 0.0165, 0.02))} material={memo("t19:padTM", () => std("#b8352a", 0.7))} layers={NOINK} />
  {Array.from({ length: lines }, (_, i) => <mesh key={i} position={[-0.006 * (i % 2), 0.0086, -0.034 + i * 0.02]} geometry={memo(`t19:ln${i}`, () => new THREE.BoxGeometry(0.07 - 0.012 * (i % 3), 0.0008, 0.0045))} material={memo("t19:lnM", () => std("#2a3350", 0.9))} layers={NOINK} />)}
</group>);
const padAt = (a: Act): THREE.Matrix4 => noteM(toW(a, [0.07, 1.075, 0.3], 0.95), dirW(a, [0, 0.78, -0.62]), dirW(a, [0.05, 0.62, 0.78]));
const padHand = (a: Act, m: THREE.Matrix4): FH => { const c = new THREE.Vector3(0.012, -0.004, 0.02).applyMatrix4(m), up = new THREE.Vector3(0, 1, 0).transformDirection(m), dir = N3(dirW(a, [-0.8, 0.28, 0.42])); dir.addScaledVector(up, -dir.dot(up)).normalize(); return { side: 1, wrist: v3(c.addScaledVector(dir, -0.105).addScaledVector(up, -0.03)), dir: v3(dir), palm: v3(up), pose: handPose({ index: [6, 12, 16], middle: [0, 12, 16], ring: [-6, 14, 18], pinky: [-13, 16, 22], thumb: [0.085, 0.052, 0.052] }), pole: [0.9, -0.6, -0.1], s: 1.14 }; };
const penHand = (a: Act, T: V3): { h: FH; m: THREE.Matrix4 } => {
  const s = 1.12, q = new THREE.Vector3(0.116, 0.051, 0.026), t = N3([0.45, 0.86, 0.12]), tl = (v: V3): V3 => { const c = Math.cos(-0.66), n = S(-0.66); return dirW(a, [v[0], v[1] * c - v[2] * n, v[1] * n + v[2] * c]); };
  const h: FH = { side: -1, wrist: T, dir: tl([0.62, -0.18, 0.74]), palm: tl([0.3, -0.93, 0.05]), pose: PEN, pole: [-0.9, -0.4, 0.0], s }, R = handM(h).setPosition(0, 0, 0), off = q.clone().addScaledVector(t, 0.05).applyMatrix4(R); h.wrist = [T[0] - off.x, T[1] - off.y, T[2] - off.z];
  const ax = t.clone().applyMatrix4(R).normalize().negate(), x = new THREE.Vector3(1, 0, 0).addScaledVector(ax, -ax.x).normalize(), z = x.clone().cross(ax); return { h, m: new THREE.Matrix4().makeBasis(x, ax, z).setPosition(...T) };
};
const penMat = () => memo("t19:pen", () => std("#e0a63c", 0.6));
const chefWrites = (f: number, stop: number): { a: Act; hands: FH[]; pad: THREE.Matrix4; pen: THREE.Matrix4 } => {
  const u = ss(stop, stop + 9, f), a = chefAct(f, CP, CY, { spine: [lerp(9, 1, u), 0, 0], neck: [lerp(8, 0, u), 0, 0] }, { look: [lerp(-4, -22, u), lerp(-14, -4, u), lerp(0, 5, ss(stop + 14, stop + 30, f))], ...exprs(f, [[0, "neutral"], [stop + 2, "wonder"], [stop + 34, "ohno"]]) }), pad = padAt(a);
  const on = 1 - u, T = new THREE.Vector3(-0.028 + 0.05 * ((f / 17) % 1) + 0.002 * S(f * 1.7), 0.0095 + 0.03 * u, -0.034 + 0.02 * (Math.floor(f / 17) % 4) + 0.0035 * S(f * 2.3) * on).applyMatrix4(pad), p = penHand(a, v3(T));
  return { a, hands: [padHand(a, pad), p.h], pad, pen: p.m };
};
/** his Italian hands: the purse of fingers bobs on every beat, then both arms fly open, then a kiss from the fingertips */
const R1 = { open: W.italian2 - 3, kiss: W.italian2 + 16 };
const purse = (a: Act, side: 1 | -1, f: number, x = 0.2, y = 0.975): FH => hnd(a, side, [side * x, y + 0.028 * S(f * 0.62 + (side > 0 ? 1.4 : 0)), 0.3], [-side * 0.12, 0.93, 0.1], [side * 0.05, 0.1, -1], PURSE, { pole: [side * 0.95, -0.35, 0.05], s: 1.22 });
const wide = (a: Act, side: 1 | -1, f: number): FH => hnd(a, side, [side * 0.36, 1.06 + 0.012 * S(f / 3), 0.27], [side * 0.62, 0.55, 0.42], [-side * 0.2, 0.5, 0.75], HAND.open, { pole: [side * 0.9, -0.6, 0], s: 1.22 });
const r1 = sh("r1-order", CUT.r1, CUT.r2, "interior", move(CUT.r1, CUT.r2, [1.5, 1.62, 2.85], [0.34, 1.38, 2.45], [0.02, 0.92, -0.5], [-0.17, 0.98, -0.45], 49, 47),
  ({ f }) => {
    const o = ss(R1.open, R1.open + 7, f) * (1 - ss(R1.kiss - 7, R1.kiss, f)), k = ss(R1.kiss - 7, R1.kiss, f) * (1 - ss(R1.kiss + 5, R1.kiss + 11, f)), end = ss(R1.kiss + 5, R1.kiss + 11, f), up = ss(W.restaurant - 6, W.restaurant + 4, f), talk = f >= W.restaurant - 4 && f < W.order ? Math.floor(f / 4) % 3 !== 0 : false;
    const a = heroAct(f, { spine: [5 - 6 * o, 16, -3 * S(f / 9)], head: [0, 0, 5 * S(f * 0.31)] }, { look: [38 + 5 * S(f / 13), 7 + 5 * o, 0], ...(f < W.order ? { expr: talk ? "talk" as const : "smile" as const } : f < R1.kiss - 4 ? says(f, "smile", beats(W.order, W.chef)) : exprs(f, [[0, "relieved"], [R1.kiss + 8, "smile"]])) });
    const mouth = youMouth(placed(HERO, a)), R0 = mixH(tableHand(a, -1), purse(a, -1, f), up), kiss: FH = { ...purse(a, -1, 0), wrist: [mouth.pos.x - 0.02, mouth.pos.y - 0.155, mouth.pos.z + 0.045], dir: [0.05, 1, -0.12], palm: [0.1, -0.1, -1], pole: [-0.95, 0.3, -0.1] };
    const right = mixH(mixH(mixH(R0, wide(a, -1, f), o), kiss, k), wide(a, -1, f), end), left = mixH(mixH(tableHand(a, 1), purse(a, 1, f, 0.33, 0.95), up), wide(a, 1, f), Math.max(o, end * 0.8)), c = chefWrites(f, W.pizza + 5);
    return (<><Trattoria f={f} target={[-0.1, 0.9, -0.3]} size={2.0} /><Guests f={f} /><HeroSeated f={f} a={a} hands={[right, left]} />
      <ChefIn f={f} a={c.a} hands={c.hands} hat={0.25 * ss(W.italian2 + 14, W.italian2 + 24, f)} /><Pad m={c.pad} lines={3} /><group matrixAutoUpdate={false} matrix={c.pen}><Pencil color={penMat()} /></group></>);
  }, { dof: { blur: 2, focus: [-0.2, 1.1, -0.4] } });

// ================================================================ r2: the chef cries
const r2a = (f: number): Act => chefAct(f, CP, CY, { spine: [2 + 1.5 * S(f / 2.2), 0, 0], neck: [-2, 0, 0], shL: [4, 0, 14] }, { look: [-10, 3 + 2 * S(f / 4), 6 + 3 * S(f / 7)], ...exprs(f, [[0, "ohno"], [W.cries, "cry"]]) });
const R2C = cu({ position: CP, rotationY: CY - 14 }, 1.42, 1.38, 42);
const r2 = sh("r2-cries", CUT.r2, CUT.n1, "interior", R2C.cam(CUT.r2, CUT.n1, 0.12),
  ({ f }) => {
    const a = r2a(f), on = ss(CUT.r2 - 4, CUT.r2 + 8, f), heart = hnd(a, -1, [-0.035, 1.075 + 0.004 * S(f / 2.2), 0.225], [0.93, 0.3, -0.05], [0.12, 0.05, -1], HAND.rest, { k: 0.95, pole: [-0.95, -0.4, 0.15], s: 1.2 }), away = hnd(a, -1, [-0.2, 1.12, 0.32], [0.5, 0.6, 0.3], [0.4, 0, -1], HAND.open, { k: 0.95, pole: [-0.9, -0.5, 0.1] }), H = [mixH(away, heart, on)];
    return (<><Trattoria f={f} target={[0.3, 1.2, -0.6]} size={1.3} /><ChefIn f={f} a={a} hands={H} hat={1} /><Tears m={youMats(placed(CHEF, withHands(CHEF, a, H))).head} f={f} k={2} per={20} /></>);
  }, { dof: { blur: 4, focus: [CP[0], 1.42, CP[2]] } });

// ================================================================ n1: every night: the stack of empty plates, the cheese that does not end
const PST: V3 = [-0.235, TR.top + 0.003, 0.17], PZ: V3 = [-0.655, TR.top + 0.003, 0.08];
const Plates: React.FC<{ n: number }> = ({ n }) => <>{Array.from({ length: n }, (_, i) => <Plate key={i} p={[PST[0] + 0.004 * S(i * 2.3), PST[1] + i * PLATE_H, PST[2] + 0.004 * S(i * 1.7 + 1)]} />)}</>;
/** a slice in the right hand whose tip is `gap` away from the mouth */
const sliceAt = (a: Act, gap: number, drop = 0.3): { m: THREE.Matrix4; h: FH; pull: V3 } => {
  const q = youMouth(placed(HERO, a)), o = N3([-0.34, -drop, 0.9]), mouth = q.pos.clone().addScaledVector(q.dir, 0.004), L = 0.155 * 0.8, c = mouth.clone().addScaledVector(o, gap + L), z = o.clone().negate(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), m = new THREE.Matrix4().makeBasis(x, y, z).setPosition(c);
  const dir = N3([0.62, 0.28, -0.5]); dir.addScaledVector(y, -dir.dot(y)).normalize(); const pose = pinchPose({ thumb: [0.112, 0.068, 0.02], index: [0.124, 0.042, 0.022], middle: [0.123, 0.042, 0.002], ring: [-2, 40, 50], pinky: [-7, 44, 54] }), h: FH = { side: -1, wrist: [0, 0, 0], dir: v3(dir), palm: v3(y), pose, s: 1.18, pole: [-0.95, -0.5, 0.15] }, off = new THREE.Vector3(0.119, 0.054, 0.014).applyMatrix4(handM(h)), G = c.clone().addScaledVector(z, 0.016).addScaledVector(y, 0.008); h.wrist = v3(G.sub(off));
  return { m, h, pull: v3(mouth.applyMatrix4(m.clone().invert())) };
};
const n1 = sh("n1-everynight", CUT.n1, CUT.n2, "interior", move(CUT.n1, CUT.n2, [-0.06, 1.32, 1.5], [-0.12, 1.29, 1.34], [-0.44, 1.02, -0.25], [-0.44, 1.03, -0.25], 42, 41),
  ({ f }) => {
    const b = CUT.n1 + 7, u = ss(b, b + 20, f), a = heroAct(f, { spine: [9 - 6 * u, 0, 1.5 * S(f / 6)], head: [-4 * u, 0, 3 * S(f / 8)] }, { look: [-3, lerp(-4, 4, u), 0], ...exprs(f, [[0, "munch"], [b - 1, "relieved"], [b + 26, "smile"]]) }), s = sliceAt(a, lerp(0.004, 0.13, u), lerp(0.16, 0.42, u));
    return (<><Trattoria f={f} target={[-0.4, 1, -0.1]} size={1.4} skip={["glass"]} /><Guests f={f + 400} /><HeroSeated f={f} a={a} hands={[s.h, tableHand(a, 1, 0.13, 0.33, 0.5)]} /><Slice matrix={s.m} sag={0.12} bite={0.25} pull={u > 0.02 ? s.pull : undefined} /><Pizza p={PZ} yaw={0.6} gone={3} /><Plates n={7} /></>);
  }, { dof: { blur: 3, focus: [-0.5, 1.1, -0.2] } });

// ================================================================ n2: the man gets up and walks past
const PATH: V3[] = [[1.32, 0, -1.22], [0.92, 0, -0.86], [0.44, 0, -0.22], [0.52, 0, 0.7], [0.95, 0, 1.75], [1.5, 0, 2.6]];
const WALK = { go: W.man1 - 6, v: 0.036 };
/** metres walked at the frame f (one clock for n2 and n3) */
const walked = (f: number) => { const t = Math.max(0, f - WALK.go), r = 12; return Math.min(pathLen(PATH), WALK.v * (t < r ? (t * t) / (2 * r) : t - r / 2)); };
const manWalk = (f: number, pose: Partial<PoseDef> = {}): Act => walkAct(MAN, PATH, walked(f), f, { pose, act: { look: [0, -2, 0], expr: "deadpan" } });
/** the notebook in his right pocket: half of it looks out */
const pocketM = (a: Act, out: number) => youMats(placed(MAN, a)).pelvis.clone().multiply(mtx([-0.226, -0.1 + out, 0.055], [0, 0, 0])).multiply(new THREE.Matrix4().makeBasis(new THREE.Vector3(-0.3, 0.1, 0.95).normalize(), new THREE.Vector3(-0.95, 0.06, -0.3).normalize(), new THREE.Vector3(0, -1, 0)));
const Welt: React.FC<{ a: Act }> = ({ a }) => <mesh matrixAutoUpdate={false} matrix={youMats(placed(MAN, a)).pelvis.clone().multiply(mtx([-0.236, -0.085, 0.052], [0.02, -1.27, 0]))} geometry={memo("t19:welt", () => new THREE.BoxGeometry(0.125, 0.032, 0.014))} material={memo("t19:weltM", () => std("#3a3f52", 0.9))} castShadow layers={NOINK} />;
/** he eats and does not look: the jaw goes, the slice waits in his hand */
const eats = (f: number, look: V3 = [-6, -8, 0]): Act => heroAct(f, { spine: [8, 0, 1.2 * S(f / 9)], head: [1.5 * S(f / 2.6), 0, 2 * S(f / 12)] }, { look, expr: Math.floor(f / 5) % 2 ? "chew" : "neutral" }, 0.6);
const n2 = sh("n2-leaves", CUT.n2, CUT.n3, "interior", move(CUT.n2, CUT.n3, [-1.62, 1.46, 1.98], [-1.5, 1.4, 1.8], [0.16, 0.99, -0.62], [0.13, 1.0, -0.42], 47, 48),
  ({ f }) => {
    const up = ss(CUT.n2 + 2, WALK.go - 2, f), a = eats(f), s = sliceAt(a, 0.09 + 0.01 * S(f / 7), 0.6), bend: Partial<PoseDef> = up < 1 ? { root: [0, lerp(-0.2, -0.012, up), lerp(-0.1, 0, up)], pelvis: [lerp(20, 0, up), 0, 0], spine: [lerp(24, 2, up), 0, 0], head: [lerp(-14, 0, up), 0, 0] } : {}, m = manWalk(f, bend), lean = hnd(m, 1, [0.2, 0.8, 0.33], [0.1, -0.25, 1], [0, -1, -0.2], HAND.rest, { pole: [0.9, 0.3, -0.5] }), H = up < 0.75 ? [mixH(lean, hnd(m, 1, [0.27, 0.84, 0.06], [0.05, -1, 0.1], [-1, 0, 0], HAND.relaxed), ss(0.4, 0.75, up))] : [];
    return (<><Trattoria f={f} target={[0.2, 0.9, -0.4]} size={2.1} skip={["glass", "candle"]} /><HeroSeated f={f} a={a} hands={[s.h, tableHand(a, 1, 0.15, 0.33, 0.4)]} /><Slice matrix={s.m} sag={0.5} bite={0.4} /><Pizza p={PZ} yaw={0.6} gone={5} /><Plates n={7} />
      <ManIn f={f} a={m} hands={H} sway={ss(WALK.go, WALK.go + 12, f)} /><Welt a={m} /><Book kind="note" matrix={pocketM(m, 0.034 * ss(WALK.go + 8, CUT.n3, f))} /></>);
  }, { dof: { blur: 2, focus: [0, 1, -0.4] } });

// ================================================================ n3: the floor: the notebook lands beside the untied shoe
const FALL = { from: W.falls - 11, hit: W.falls + 1 }, NYAW = -1.67;
const floorM = (y = 0, tip: [number, number] = [0, 0]) => mtx([TR.drop[0] + 0.02, y, TR.drop[2]], [tip[0], NYAW, tip[1]]);
const fallM = (f: number): THREE.Matrix4 => {
  const t = f - FALL.hit; if (t < 0) { const u = clamp01((f - FALL.from) / (FALL.hit - FALL.from)), A = pocketM(manWalk(FALL.from), 0.034), B = floorM(0.004, [0.1, -0.16]), M = mixM(A, B, u), p = new THREE.Vector3().setFromMatrixPosition(A), q = new THREE.Vector3().setFromMatrixPosition(B); M.setPosition(lerp(p.x, q.x, u), p.y + (q.y - p.y) * u * u, lerp(p.z, q.z, u)); return M; }
  const hop = t < 8 ? 0.05 * 4 * (t / 8) * (1 - t / 8) : t < 12 ? 0.011 * 4 * ((t - 8) / 4) * (1 - (t - 8) / 4) : 0, w = Math.max(0, 1 - t / 12); return floorM(0.004 + hop, [0.1 * w * Math.cos(t * 0.8), -0.16 * w * Math.cos(t * 0.8)]);
};
const n3 = sh("n3-falls", CUT.n3, CUT.p1, "interior", move(CUT.n3, CUT.p1, [0.16, 0.62, 1.62], [0.13, 0.57, 1.54], [0.035, 0.18, -0.05], [-0.08, 0.16, -0.045], 38, 35.5),
  ({ f }) => { const a = eats(f), m = manWalk(f); return (<><Trattoria f={f} target={[-0.1, 0.2, 0]} size={1.0} keyI={3} fillI={1.7} skip={["glass", "table2"]} /><pointLight position={[0.15, 1.0, 1.0]} color="#ffdcb0" intensity={2.6} distance={3} decay={1.4} /><HeroSeated f={f} a={a} />{f < FALL.hit + 26 ? <ManIn f={f} a={m} sway={1} /> : null}{f >= FALL.from ? <Book kind="note" matrix={fallM(f)} /> : null}</>); }, { dof: { blur: 2.5, focus: [-0.1, 0.05, 0] } });

// ================================================================ p1: he picks it up: "hey, you dropped this"
const P1 = { grab: W.pick + 1, up: W.up + 5, out: W.give + 3 };
/** the notebook in his left hand: on the floor, in front of him, held out toward the door */
const giveB = (f: number) => noteM(hw([0.57, 1.0 + 0.006 * S(f / 6), 0.32]), [-0.33, 0.3, -0.9], [0.26, 0.94, 0.22]);
const p1B = (f: number): THREE.Matrix4 => { const q = 0.6 * ss(P1.grab - 5, P1.grab, f), F = noteM([TR.drop[0] + 0.02, 0.004 + 0.071 * S(q), TR.drop[2]], [S(q), Math.cos(q), 0], [Math.cos(q), -S(q), 0.1]), M = noteM(hw([0.54, 0.9, 0.24]), [-0.33, 0.4, -0.86], [0.4, 0.88, 0.25]); return mixM(mixM(F, M, ss(P1.grab, P1.up, f)), giveB(f), ss(P1.up - 2, P1.out, f)); };
const p1 = sh("p1-giveback", CUT.p1, CUT.b1, "interior", move(CUT.p1, CUT.b1, [0.98, 1.16, 1.62], [0.72, 1.3, 1.42], [-0.2, 0.72, -0.35], [-0.29, 1.03, -0.3], 48, 47),
  ({ f }) => {
    const dn = ss(CUT.p1 - 18, P1.grab - 1, f) * (1 - ss(P1.grab + 1, P1.up + 2, f)), g = ss(P1.up - 2, P1.out, f), wave = g * S(f / 5);
    const a = heroAct(f, { root: [0.1 * dn, -0.28, 0.03 * dn], pelvis: [0, 0, -30 * dn], spine: [lerp(6, 10, dn), -8 * g, -74 * dn - 7 * g], neck: [0, 0, 22 * dn], head: [-4 * g, 0, 24 * dn] }, { look: [lerp(20, 26, g), lerp(-10, 9, g), 0], ...exprs(f, [[0, "curious"], [P1.up - 1, "smile"], [P1.out + 1, "munch"], [P1.out + 11, "smile"]]), ...(f >= P1.out + 14 ? { blink: 0 } : {}) }, 1 - dn), B = p1B(f), left = mixH(hnd(a, 1, [0.3, 0.42, 0.34], [-0.8, -0.2, 0.5], [-0.3, -0.1, -0.95], HAND.open, { pole: [0.3, 0.2, 0.9] }), holdNote(1, B.clone().premultiply(mtx([0, 0.24 * (1 - ss(CUT.p1 - 1, P1.grab - 1, f)), 0])), { along: -0.04, pole: lerp3([0.9, -0.6, -0.4], lerp3([0.3, 0.2, 0.9], [-0.2, 0.9, 0.6], ss(P1.grab, P1.grab + 4, f)), dn) }), ss(CUT.p1 - 3, P1.grab - 1, f));
    const right = mixH(tableHand(a, -1, lerp(0.2, -0.14, dn), 0.33, 0.3), hnd(a, -1, [-0.24, 1.0 + 0.012 * wave, 0.27], [-0.1, 0.95, 0.25], [0.2, 0.1, 1], HAND.open, { pole: [-0.9, -0.6, 0] }), g);
    return (<><Trattoria f={f} target={[-0.2, 0.8, -0.1]} size={1.6} skip={["glass"]} /><Guests f={f} /><HeroSeated f={f} a={a} hands={[left, right]} /><Book kind="note" matrix={B} /><Pizza p={PZ} yaw={0.6} gone={7} /><Plates n={7} /></>);
  }, { dof: { blur: 2, focus: [-0.4, 1.1, -0.2] } });

// ================================================================ the dark: the hall goes out, the notebook shines and stays shut
const HOLD: V3 = [0.03, 0.925, 0.35];
const heldB = (f: number, c: V3 = HOLD) => noteM(hw([c[0], c[1] + 0.003 * S(f / 9), c[2]]), [0, 0.93, -0.36], [0, 0.36, 0.93]);
const topOf = (B: THREE.Matrix4) => v3(new THREE.Vector3(0, BOOK.note.t, 0).applyMatrix4(B));
const spineHand = (B: THREE.Matrix4) => holdNote(1, B, { lean: 90, along: 0, out: 0.016, pole: [0.95, -0.35, -0.1] });
const fingerOn = (B: THREE.Matrix4, up = 0): FH => touch(-1, v3(new THREE.Vector3(0.014, BOOK.note.t, 0.012).applyMatrix4(B)), v3(new THREE.Vector3(0, 1, 0).transformDirection(B)), [0.88, -0.24, 0.42], [0.1, -0.9, -0.42], up, [-0.95, -0.3, -0.1]);
const headOf = (a: Act): V3 => v3(youPoint(placed(HERO, a), "head", [0, 0.16, 0]));
/** the hall while it knows: dark and cold. The key only paints the room (people are printed: their brightness does not follow keyI), so it is almost out; warm = the notebook, the pages, the far oven */
const Dark: React.FC<{ f: number; d: number; book: V3; head: V3; size?: number; k?: number; skip?: string[] }> = ({ f, d, book, head, size = 1.4, k = 1, skip = [] }) => { const q = stormKey(book, head), day: V3 = [0.72, 0.95, 0.42]; return (<><Trattoria f={f} dim={d} target={head} size={size} skip={["glass", ...skip]} keyDir={lerp3(day, q.sunWorld, d)} keyI={lerp(2, 2.2 * k, d)} fillI={lerp(0.72, 1.5, d)} />
  <pointLight position={[0.3, 2.35, -1.9]} color="#5f7cff" intensity={3.4 * d} distance={5} decay={1.2} /><pointLight position={[-1.7, 2.1, 1.3]} color="#6c86ff" intensity={2.2 * d} distance={4.5} decay={1.2} /></>); };
const Storm: React.FC<{ f: number; from: number; B: THREE.Matrix4; a: Act; k?: number; n?: number; r?: number; h?: number; near?: number; signs?: number; clear?: number; eye?: V3; seed?: number; light?: number }> = ({ f, from, B, a, k = 1, n = 80, r = 0.62, h = 1.15, near, signs, clear, eye, seed = 3, light = 1 }) => { const b = topOf(B), c = headOf(a); return (<><PageStorm kind="note" f={f} from={from} book={b} center={c} k={k} n={n} r={r} h={h} near={near} signs={signs} clear={clear} eye={eye} seed={seed} /><StormLight f={f} from={from} book={b} center={c} k={0.55 * k * light} /></>); };
const OnTable = () => <><Pizza p={PZ} yaw={0.6} gone={7} /><Plates n={7} /></>;

// ================================================================ b1: "But you touched it"
const B1 = { hit: W.touched, go: W.touched + 2 };
const b1 = sh("b1-touched", CUT.b1, CUT.b2, "interior", move(CUT.b1, CUT.b2, [-0.74, 1.36, 0.98], [-0.69, 1.35, 0.84], [-0.49, 1.055, -0.25], [-0.49, 1.055, -0.25], 46, 45),
  ({ f, cam }) => {
    const d = ss(B1.hit - 2, B1.hit + 9, f), t = ss(CUT.b1, B1.hit, f), B = heldB(f), a = heroAct(f, { spine: [3 - 3 * ss(B1.go, B1.go + 8, f), 0, 0] }, { look: [0, lerp(-13, -11, d), 0], ...(f < B1.hit ? { expr: "smile" as const, blink: 0 } : exprs(f, [[0, "smile"], [B1.hit + 2, "worried"], [B1.hit + 11, "alarm"]])) }, 0.6), h = headOf(a);
    return (<><Dark f={f} d={d} book={topOf(B)} head={h} size={1.1} k={0.6} /><Guests f={f} dim={d} /><HeroSeated f={f} a={a} hands={[spineHand(B), fingerOn(B, 0.035 * (1 - t))]} /><Book kind="note" matrix={B} glow={0.8 * d} /><OnTable /><Storm f={f} from={B1.go} B={B} a={a} n={64} r={0.5} h={0.95} near={2} eye={cam.pos} light={0.55} /></>);
  }, { dof: { blur: 3, focus: [-0.5, 1.15, -0.2] }, bloom: 0.55 });

// ================================================================ b2: "And it's in Italian": over his shoulder
const PG = { b2: hw([-0.05, 1.2, 0.62]) };
const pageM = (p: V3, eye: V3, k: number, roll = 0, tip = 0) => faceTo(p, eye, roll, tip, k);
const b2 = sh("b2-italian", CUT.b2, CUT.e1, "interior", move(CUT.b2, CUT.e1, hw([-0.52, 1.36, -0.2]), hw([-0.47, 1.34, -0.14]), hw([-0.045, 1.15, 0.6]), hw([-0.045, 1.147, 0.6]), 43, 42),
  ({ f, cam }) => {
    const B = heldB(f), a = heroAct(f, { spine: [3, 0, 0] }, { look: [8, 0, 0], expr: "alarm" }, 0.6), p = PG.b2, M = pageM([p[0], p[1] + 0.006 * S(f / 8), p[2]], lerp3(cam.pos, headOf(a), 0.35), 1.17, 0.03 + 0.015 * S(f / 11));
    return (<><Dark f={f} d={1} book={topOf(B)} head={headOf(a)} /><HeroSeated f={f} a={a} hands={[spineHand(B), fingerOn(B)]} /><Book kind="note" matrix={B} glow={0.8} /><Page tex="italian" matrix={M} p={lerp(0.45, 1, u01(f, CUT.b2, W.italian3 + 2))} glow={0.55} /><PageStorm kind="note" f={f} from={B1.go - 60} book={topOf(B)} center={p} eye={cam.pos} n={34} r={0.75} h={1.1} near={0} signs={0} clear={0.42} seed={5} /></>);
  }, { dof: { blur: 2, focus: PG.b2 }, bloom: 0.5 });

// ================================================================ e1: everything
const fear = (a: Act, f: number): FH => hnd(a, -1, [-0.31 + 0.004 * S(f * 1.9), 1.12, 0.2], [-0.12, 0.95, 0.12], [0.35, 0.05, 1], HAND.open, { pole: [-0.9, -0.6, 0], s: 1.2 });
const e1 = sh("e1-everything", CUT.e1, CUT.e2, "interior", move(CUT.e1, CUT.e2, hw([0.62, 1.12, 1.92]), hw([0.24, 1.14, 1.86]), hw([0.02, 1.13, 0]), hw([0.0, 1.14, 0]), 45, 43),
  ({ f, cam }) => {
    const B = heldB(f), a = heroAct(f, { spine: [-1, 0, 0] }, { look: [14 * S((f - CUT.e1) / 7), 3 * S(f / 5), 2 * S(f / 9)], ...exprs(f, [[0, "alarm"], [W.everything, "scared"]]) });
    return (<><Dark f={f} d={1} book={topOf(B)} head={headOf(a)} size={1.8} /><Guests f={f} dim={1} /><HeroSeated f={f} a={a} hands={[spineHand(B), fear(a, f)]} /><Book kind="note" matrix={B} glow={0.8} /><OnTable /><Storm f={f} from={B1.go - 40} B={B} a={a} n={110} h={1.3} r={0.68} clear={0.28} seed={57} eye={cam.pos} /></>);
  }, { dof: { blur: 3, focus: [-0.5, 1.2, -0.3] }, bloom: 0.6 });

// ================================================================ e2: every name
const e2 = sh("e2-names", CUT.e2, CUT.e3, "interior", move(CUT.e2, CUT.e3, hw([0.32, 1.27, 1.78]), hw([0.29, 1.26, 1.64]), hw([-0.16, 1.12, 0.2]), hw([-0.16, 1.12, 0.2]), 43, 42),
  ({ f, cam }) => {
    const B = heldB(f), a = heroAct(f, { spine: [2, -8, 0] }, { look: [-34, -6, 0], expr: "alarm" }, 0.6), M = pageM(hw([-0.27, 1.18 + 0.005 * S(f / 8), 0.42]), hw([0.5, 1.25, 1.3]), 1.08, 0.03);
    return (<><Dark f={f} d={1} book={topOf(B)} head={headOf(a)} /><HeroSeated f={f} a={a} hands={[spineHand(B), fear(a, f)]} /><Book kind="note" matrix={B} glow={0.8} /><Page tex="names" matrix={M} p={0.3 + 0.7 * u01(f, CUT.e2, W.name + 6)} glow={0.55} /><Storm f={f} from={B1.go - 60} B={B} a={a} n={26} near={0} signs={8} r={0.85} clear={0.25} seed={61} eye={cam.pos} light={0.3} /></>);
  }, { dof: { blur: 2, focus: hw([-0.15, 1.15, 0.3]) }, bloom: 0.5 });

// ================================================================ e3: every bank his gang robbed: struck out one after another
const e3t = () => { const d = (W.robbed - W.bank) / 2; return [W.bank, W.bank + d, W.robbed, W.robbed + Math.min(d, 9)]; };
const strikes = (f: number) => { let p = 0.012; e3t().forEach((t, i) => { if (f >= t - 1) p = lerp((i + 0.1) / 4, (i + 0.86) / 4, clamp01((f - t + 1) / 7)); }); return p; };
const BKP = hw([0.0, 1.17, 0.5]);
const e3 = sh("e3-banks", CUT.e3, CUT.e4, "interior", move(CUT.e3, CUT.e4, hw([-0.34, 1.3, -0.42]), hw([-0.21, 1.25, -0.43]), hw([0.02, 1.106, 0.5]), hw([0.0, 1.112, 0.5]), 37, 37),
  ({ f, cam }) => {
    const B = heldB(f), a = heroAct(f), M = pageM([BKP[0], BKP[1] + 0.004 * S(f / 9), BKP[2]], hw([-0.3, 1.24, -0.4]), 1.1, -0.02 + 0.012 * S(f / 13));
    return (<><Dark f={f} d={1} book={topOf(B)} head={headOf(a)} /><Page tex="banks" matrix={M} p={strikes(f)} glow={0.55} /><PageStorm kind="note" f={f} from={B1.go - 60} book={topOf(B)} center={BKP} eye={cam.pos} n={34} r={0.8} h={1.1} near={0} signs={0} clear={0.42} seed={7} /><StormLight f={f} from={0} book={topOf(B)} center={BKP} k={0} /></>);
  }, { dof: { blur: 2, focus: BKP }, bloom: 0.5 });

// ================================================================ e4: the drawing of the barrel, and the real barrel lights up behind it
const halo = (q: number) => memo(`t19:halo${q}`, () => new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color("#ffc46a"), transparent: true, opacity: q / 40, depthWrite: false, blending: THREE.AdditiveBlending }));
const e4 = sh("e4-money", CUT.e4, CUT.e5, "interior", move(CUT.e4, CUT.e5, [-1.66, 1.8, 1.22], [-1.5, 1.72, 1.06], [0.02, 0.98, -0.5], [0.08, 0.99, -0.54], 43, 42),
  ({ f, cam }) => {
    const l = 0.12 * ss(W.hid1 - 4, W.money - 3, f) + 0.88 * ss(W.money - 2, W.money + 5, f), t = ss(W.money - 2, W.money + 9, f), B = heldB(f), a = heroAct(f, { spine: [2, 6 * t + 4, 0] }, { look: [lerp(24, 36, t), lerp(-14, 2, t), 0], ...exprs(f, [[0, "wonder"], [W.money + 1, "shock"]]) }, 0.6), M = pageM(hw([0.34, 0.955 + 0.004 * S(f / 8), 0.5]), [-1.45, 1.6, 0.75], 0.84, -0.05);
    return (<><Dark f={f} d={1} book={topOf(B)} head={headOf(a)} size={1.6} skip={["candle"]} /><HeroSeated f={f} a={a} hands={[spineHand(B), tableHand(a, -1, 0.2, 0.33)]} /><Book kind="note" matrix={B} glow={0.8} /><Page tex="money" matrix={M} p={0.35 + 0.65 * u01(f, CUT.e4, W.money + 2)} glow={0.55} />
      <pointLight position={[1.75, 1.6, -1.25]} color="#ffd08a" intensity={11 * l} distance={3.2} decay={1.4} /><pointLight position={[TR.bill[0] - 0.15, TR.bill[1] + 0.35, TR.bill[2] + 0.2]} color="#ffe7b0" intensity={2.4 * l} distance={1.4} decay={1.5} /><sprite position={[2.45, 1.05, -2.25]} scale={[1.9, 1.5, 1]} material={halo(Math.round(16 * l))} renderOrder={4} />
      <PageStorm kind="note" f={f} from={B1.go - 60} book={[1.0, 0.9, -0.3]} center={[1.0, 1.4, -0.5]} eye={cam.pos} n={12} r={0.55} h={1.1} near={0} signs={0} clear={0.5} seed={6} /><StormLight f={f} from={0} book={topOf(B)} center={headOf(a)} k={0.3} /></>);
  }, { dof: { blur: 1.2, focus: [0.4, 1, -0.8] }, bloom: 0.5 });

// ================================================================ e5: where they hid Tony: the plan with the cross; he understands and looks down
const e5 = sh("e5-tony", CUT.e5, CUT.e6, "interior", move(CUT.e5, CUT.e6, [0.18, 1.12, 1.72], [0.15, 1.12, 1.67], [-0.55, 1.04, -0.15], [-0.55, 1.04, -0.15], 43, 42.5),
  ({ f, cam }) => {
    const dn = ss(W.tony + 1, W.tony + 8, f), B = heldB(f), a = heroAct(f, { spine: [2, 0, 0] }, { look: [lerp(-16, 0, dn), lerp(-8, -28, dn), 0], ...exprs(f, [[0, "alarm"], [W.tony + 4, "panic"]]) }, 0.6), M = pageM(hw([-0.29, 1.04 + 0.005 * S(f / 8), 0.42]), [0.0, 1.2, 1.2], 1.0, 0.05);
    return (<><Dark f={f} d={1} book={topOf(B)} head={headOf(a)} size={1.4} /><HeroSeated f={f} a={a} hands={[spineHand(B), tableHand(a, -1, 0.2, 0.33)]} /><Book kind="note" matrix={B} glow={0.8} /><OnTable /><Page tex="tony" matrix={M} p={0.5 + 0.5 * u01(f, CUT.e5, W.tony - 1)} glow={0.55} />
      <Storm f={f} from={B1.go - 60} B={B} a={a} n={26} near={0} signs={8} clear={0.48} seed={71} light={0.4} eye={cam.pos} /></>);
  }, { dof: { blur: 1.5, focus: [-0.4, 1.05, 0] }, bloom: 0.5 });

// ================================================================ e6: under the table: the fresh patch in the floor, both feet slowly go up, the lace hangs
const E6 = { up: CUT.e6 + 3 };
const e6 = sh("e6-feet", CUT.e6, CUT.c1, "interior", move(CUT.e6, CUT.c1, [0.42, 0.5, 1.5], [0.4, 0.49, 1.46], [-0.38, 0.3, 0.02], [-0.38, 0.3, 0.02], 42, 42),
  ({ f }) => {
    const up = ss(E6.up, E6.up + 22, f), lift = 0.2 * up + up * 0.004 * S(f * 2.1), B = heldB(f);
    const a = heroAct(f, { spine: [2 - 6 * up, 0, 0], ikFL: { ankle: [FEET.L[0], FEET.L[1] + lift, FEET.L[2] + 0.02 * up], yaw: 9, toe: -6 * up }, ikFR: { ankle: [FEET.R[0], FEET.R[1] + lift * 0.94, FEET.R[2] + 0.03 * up], yaw: 11, toe: -4 * up } }, { look: [0, -28, 0], expr: "panic" }, 0.6);
    return (<><Dark f={f} d={1} book={topOf(B)} head={[-0.45, 0.4, -0.1]} size={1.4} /><HeroSeated f={f} a={a} hands={[spineHand(B), tableHand(a, -1, 0.2, 0.33)]} /><Book kind="note" matrix={B} glow={0.8} /><OnTable />
      <pointLight position={[0.15, 0.36, 0.86]} color="#ffe6c8" intensity={4.2} distance={2.2} decay={1.5} /></>);
  }, { dof: { blur: 1.5, focus: [-0.45, 0.2, 0] }, bloom: 0.5 });
void manAct; void tableHand; void PG;
export const shots_table = (): Shot[] => [r1, r2, n1, n2, n3, p1, b1, b2, e1, e2, e3, e4, e5, e6];
