// What If 20 "Copy Yourself" (agent K): "I'm the real one!" -> "Look at your arm" -> SEVEN -> the postcard falls. Shots t5, t6, t9 .. t13, e1. Pure functions of the frame.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { You, youMats } from "../../cast/You";
import { ring, smoothNormals, taper, tubePath } from "../../cast/toon";
import { HandC } from "../../world/usb/handC";
import { Toon } from "../../world/vault/props";
import { ArmNo, CopyMan, FridgeDoorArt } from "../../world/copy/kit";
import { Kitchen, KT } from "../../world/copy/kitchen";
import { Act, clamp01, exprs, FH, FIST, gripStick, HAND, handM, handPose, hnd, lerp, lerp3, liveOn, Man, mixPose, move, placed, PoseDef, S, sh, SPLAY, ss, STAND, toW, tt, V3, v3, withHands } from "./act";
import { says } from "../midnight/act";
import { COPY, HERO } from "./cast";
import { beats, CUT, W } from "./timeline";

const mixH = (a: FH, b: FH, t: number): FH => (t <= 0 ? a : t >= 1 ? b : { side: a.side, wrist: lerp3(a.wrist, b.wrist, t), dir: lerp3(a.dir, b.dir, t), palm: lerp3(a.palm, b.palm, t), pose: mixPose(a.pose, b.pose, t), pole: lerp3(a.pole ?? [a.side * 0.9, 0.3, -0.2], b.pole ?? [b.side * 0.9, 0.3, -0.2], t), s: lerp(a.s ?? 1.2, b.s ?? 1.2, t) });
/** the hero at the near end of the table, facing the six */
const HP = { position: KT.hero.p, rotationY: KT.hero.yaw }, hw = (p: V3): V3 => toW(HP, p);
const hero = (f: number, pose: Partial<PoseDef> = {}, act: Partial<Act> = {}, k = 1): Act => ({ pose: liveOn({ ...STAND, ...pose } as Record<string, unknown>, f, k), t: tt(f), ...HP, expr: "grim", ...act });
/** the key light for the faces at the near end (from the lamp over the table) and at the far end */
const LH = { keyDir: [0.62, 0.7, -1] as V3, keyI: 2.7, fill: 0.75 }, LF = { keyDir: [-0.62, 0.8, 1] as V3 };
/** a hit that rings out: 0 before `at`, 1 on it, then a soft decay */
const hit = (f: number, at: number, len = 10) => (f < at - 3 ? 0 : f < at ? ss(at - 3, at, f) : (1 - clamp01((f - at) / len)) ** 2);

// ================================================================ t5: "You can't send me!"
const t5 = sh("t5", CUT.t5, CUT.t6, "interior", move(CUT.t5, CUT.t6, hw([0.2, 1.36, 1.95]), hw([0.12, 1.38, 1.78]), hw([0, 1.27, 0]), hw([0, 1.29, 0]), 50, 48),
  ({ f }) => {
    const u = ss(CUT.t5 - 5, W.cant + 5, f), b = hit(f, W.cant + 1) + hit(f, W.send) + hit(f, W.send + 9), dn = ss(W.meEnd + 6, W.meEnd + 20, f), a = hero(f, { spine: [3 + 5 * b, 0, 2 * S(f / 9)], pelvis: [2, 0, 0], head: [-2 - 3 * b, 0, 0] }, { look: [5 * S(f / 8), 2, 4 * S(f / 11)], ...(f < W.meEnd + 1 ? (f >= W.meEnd - 10 ? { expr: "shout" as const } : says(f, "grim", beats(W.cant, W.meEnd))) : exprs(f, [[0, "grim"], [W.meEnd + 2, "grim"]])) });
    const arm = (q: 1 | -1) => { const low = hnd(a, q, [q * 0.25, 0.98, 0.24], [q * 0.3, 0.3, 0.9], [0, 0.9, -0.3], HAND.open), out = hnd(a, q, [q * 0.33, 1.12 + 0.035 * b, 0.26], [q * 0.5, 0.72, 0.42], [-q * 0.1, 0.45, 0.85], SPLAY, { pole: [q * 0.75, 0.55, -0.35] }), end = hnd(a, q, [q * 0.3, 1.03, 0.27], [q * 0.42, 0.35, 0.8], [-q * 0.1, 0.85, 0.3], HAND.open, { pole: [q * 0.8, 0.5, -0.35] }); return mixH(mixH(low, out, u), end, dn); };
    return (<><Kitchen f={f} target={hw([0, 1.1, 0])} size={2.2} {...LH} /><Man s={HERO} a={a} hands={[arm(1), arm(-1)]} /></>);
  }, { dof: { blur: 2.2, focus: hw([0, 1.45, 0.1]) } });

// ================================================================ t6: "I'm the real one!": the fist on the chest
const t6 = sh("t6", CUT.t6, CUT.t7, "interior", move(CUT.t6, CUT.t7, hw([-0.42, 1.3, 1.34]), hw([-0.3, 1.33, 1.16]), hw([0, 1.34, 0]), hw([0, 1.36, 0]), 43, 42),
  ({ f }) => {
    const A = hit(f, W.im + 1, 8), B = hit(f, W.real + 1, 9), b = Math.max(A, B), up = ss(CUT.t6 - 8, W.im - 3, f), proud = ss(W.realEnd, W.realEnd + 10, f);
    const a = hero(f, { spine: [2 - 4 * b - 3 * proud, -4, 0], head: [-3 * proud, 0, 0] }, { look: [-8 + 3 * S(f / 10), 3 + 4 * proud, 0], ...(f < W.realEnd + 2 ? (f >= W.real && f < W.real + 9 ? { expr: "shout" as const } : says(f, "grim", beats(W.im, W.realEnd))) : exprs(f, [[0, "grim"], [W.realEnd + 4, "grim"]])) });
    const on = Math.max(ss(W.im - 4, W.im + 1, f) - 0.75 * ss(W.im + 5, W.real - 4, f) + 0.75 * ss(W.real - 3, W.real + 1, f), 0), far = hnd(a, -1, [-0.13, 1.1, 0.33], [0.85, 0.35, 0.1], [0.05, 0, -1], FIST, { pole: [-0.85, 0.7, -0.1] }), at = hnd(a, -1, [-0.085, 1.135, 0.185], [0.93, 0.28, 0.02], [0.05, 0, -1], FIST, { pole: [-0.85, 0.75, -0.1] });
    const left = mixH(hnd(a, 1, [0.33, 1.03, 0.26], [0.5, 0.35, 0.72], [-0.1, 0.85, 0.3], HAND.open), hnd(a, 1, [0.27, 0.86, 0.1], [0.05, -1, 0.15], [-1, 0, 0], FIST), up);
    return (<><Kitchen f={f} target={hw([0, 1.2, 0])} size={1.8} {...LH} /><Man s={HERO} a={a} hands={[mixH(far, at, on), left]} /></>);
  }, { dof: { blur: 3, focus: hw([0, 1.45, 0.1]) } });

// ================================================================ t9, t10: number four is sorry for him
const FP = { position: KT.seat[4].p, rotationY: KT.seat[4].yaw }, fw = (p: V3): V3 => toW(FP, p);
const SIT: PoseDef = { root: [0, -0.28, 0], pelvis: [0, 0, 0], spine: [5, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], ikFL: { ankle: [0.13, 0.08, 0.34], yaw: 8 }, ikFR: { ankle: [-0.13, 0.08, 0.34], yaw: 8 }, shL: [-24, 0, 12], elL: -62, shR: [-24, 0, -12], elR: -62 };
const four = (f: number, pose: Partial<PoseDef> = {}, act: Partial<Act> = {}): Act => ({ pose: liveOn({ ...SIT, ...pose } as Record<string, unknown>, f, 0.7), t: tt(f), ...FP, expr: "sad", ...act });
/** a soft voice. One short word: the big sorry eyes stay (blowOpen). A phrase: a clean open mouth (talk), closed for the 2-3 frames between the words (neutral, the same eyes); before the first and after the last word the sorry face */
const pity = (f: number, b: [number, number][], phrase = false) => ({ expr: b.some(([x, y]) => f >= x && f < y) ? (phrase ? "talk" as const : "blowOpen" as const) : phrase && f >= b[0][0] && f < b[b.length - 1][1] ? "neutral" as const : "worried" as const });
/** the brows of a man who is sorry: the inner ends up. The fringe hides the painted ones, so these lie on top of it, with a rim of skin */
const SorryBrows: React.FC<{ a: Act }> = ({ a }) => { const m = youMats(placed(COPY[4], a)).head; return (<>{([1, -1] as const).flatMap((q) => ([["#f1c6a2", 0.0098, 0], ["#2b1e18", 0.0062, 0.0075]] as [string, number, number][]).map(([c, w, z]) => <Toon key={`${q}${c}`} geo={tubePath(`k20brow${q}${z}`, [[q * 0.112, 0.047, 0.158 + z], [q * 0.088, 0.063, 0.171 + z], [q * 0.058, 0.077, 0.18 + z], [q * 0.032, 0.088, 0.184 + z]], w, 20)} color={c} matrix={m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.18, 0))} hull={0} seed={3} shadows={false} />))}</>); };
const lap = (a: Act, q: 1 | -1): FH => hnd(a, q, [q * 0.115, KT.table.y + (q > 0 ? 0.045 : 0.075), 0.335 + (q > 0 ? 0 : 0.02)], [-q * 0.93, q > 0 ? -0.08 : -0.16, 0.36], [0, -1, -0.1], HAND.rest, { pole: [q * 0.95, 0.7, -0.35], s: 1.16 });
/** his left forearm stands upright beside his face, the elbow at the edge of the table: the printed 4 looks straight at the camera; near = the hand leans to his cheek */
const showNo = (a: Act, near: number): FH => hnd(a, 1, [0.2, 1.01, 0.31], [-0.1 * near, 0.97, 0.06], [-0.55, 0, -0.83], HAND.relaxed, { pole: [0.5, -0.9, 0.2], s: 1.12 });
const t9 = sh("t9", CUT.t9, CUT.t10, "interior", move(CUT.t9, CUT.t10, fw([0.1, 1.2, 1.54]), fw([0.08, 1.2, 1.44]), fw([0.045, 1.03, 0]), fw([0.045, 1.03, 0]), 49, 49),
  ({ f }) => {
    const n = ss(CUT.t9, W.buddy, f), a = four(f, { spine: [6 + 4 * n, 0, 2 * n], head: [0, 0, 4 * n] }, { look: [2 + 4 * S((f - W.buddyEnd) / 6) * ss(W.buddyEnd + 4, W.buddyEnd + 12, f), -3 * n, 4 * n], ...(f < W.buddyEnd + 3 ? pity(f, beats(W.buddy, W.buddyEnd)) : exprs(f, [[0, "worried"], [W.buddyEnd + 16, "worried"]])) });
    return (<><Kitchen f={f} target={fw([0, 1, 0.2])} size={1.8} {...LF} /><CopyMan n={4} f={f} a={a} hands={[showNo(a, 1), lap(a, -1)]} /><SorryBrows a={a} /></>);
  }, { dof: { blur: 3, focus: fw([0, 1.2, 0.1]) } });
const DOWN = handPose({ index: [3, 4, 8], middle: [0, 58, 72], ring: [-3, 66, 80], pinky: [-7, 70, 82], thumb: [0.082, 0.036, 0.028] });
const t10 = sh("t10", CUT.t10, CUT.t11, "interior", move(CUT.t10, CUT.t11, fw([0.02, 1.2, 1.56]), fw([0.04, 1.19, 1.46]), fw([0.055, 1.02, 0.1]), fw([0.055, 1.02, 0.1]), 41, 41),
  ({ f }) => {
    const u = ss(CUT.t10 - 3, W.look + 5, f), nod = hit(f, W.look + 2, 9) + hit(f, W.arm2, 9), a = four(f, { spine: [11, 4, 0], head: [1.2 * nod, 0, 2] }, { look: [2, 4 - 3 * ss(W.arm2 - 7, W.arm2 + 2, f), 4], ...pity(f, beats(W.look, W.arm2End), true) });
    // the right forefinger points at the number from the side and taps toward it on the two words
    const show = hnd(a, -1, [-0.075 + 0.014 * nod, 0.9, 0.385], [0.97, -0.03, -0.08], [0.05, -0.35, -0.93], DOWN, { pole: [-0.9, -0.3, 0.1], s: 1.12 });
    return (<><Kitchen f={f} target={fw([0, 1, 0.2])} size={1.8} {...LF} /><CopyMan n={4} f={f} a={a} hands={[showNo(a, 1 - u), mixH(lap(a, -1), show, u)]} /><SorryBrows a={a} /></>);
  }, { dof: { blur: 2.6, focus: fw([0, 1.15, 0.2]) } });

// ================================================================ t11: the anger leaves his face
/** the left arm up in front of the chest: the forearm slants from the elbow (his left) up to the hand (under his chin) */
const WR: V3 = [0.05, 1.17, 0.37], WR11: V3 = [0.075, 1.135, 0.31];
const armUp = (a: Act, f: number, w = WR): FH => hnd(a, 1, [w[0], w[1] + 0.003 * S(f / 9), w[2]], [-0.93, w === WR ? -0.36 : 0.38, 0.32], [-0.3, 0.05, -0.95], handPose({ index: [4, 30, 40], middle: [1, 34, 44], ring: [-3, 38, 48], pinky: [-8, 42, 50], thumb: [0.088, 0.038, 0.04] }), { pole: [0.42, 0.85, 0.3], s: 1.08 });
const t11 = sh("t11", CUT.t11, CUT.t12, "interior", move(CUT.t11, CUT.t12, hw([0.16, 1.4, 1.22]), hw([0.1, 1.4, 1.12]), hw([0.01, 1.4, 0]), hw([0.02, 1.36, 0]), 38, 38),
  ({ f }) => {
    const d0 = CUT.t11 + 15, down = ss(d0 + 9, d0 + 24, f), up = ss(d0 + 11, d0 + 32, f), a = hero(f, { spine: [2 + 3 * down, 3 * down, 0], neck: [5 * down, 0, 0], shR: [2, 0, -10] }, { look: [lerp(-2, 15, down), lerp(3, -12, down), lerp(0, 5, down)], ...exprs(f, [[0, "grim"], [d0, "neutral"], [d0 + 11, "worried"]]) }, 0.7);
    const rest = hnd(a, 1, [0.27, 0.88, 0.12], [0.05, -1, 0.15], [-1, 0, 0], HAND.relaxed);
    return (<><Kitchen f={f} target={hw([0, 1.3, 0])} size={1.5} {...LH} /><Man s={HERO} a={a} hands={[mixH(rest, armUp(a, f, WR11), up)]} /></>);
  }, { dof: { blur: 3.4, focus: hw([0, 1.46, 0.12]) } });

// ================================================================ t12, t13: the sleeve
const CORAL = HERO.hoodie, CUFFW = 0.036, LOOSE = 0.216;
/** the sleeve of the forearm bone: `e` = how far from the elbow its edge sits (0.216 at the wrist .. 0.06 pushed up); the cloth between the elbow and the cuff piles up in folds behind the cuff; tp = the angle of the pinch, k = how hard the fingers pull the cuff out */
const sleeveGeo = (e: number, tp: number, k: number): { cloth: THREE.BufferGeometry; cuff: THREE.BufferGeometry; edge: (t: number) => { r: number; y: number } } => {
  const L0 = LOOSE - 0.026, c = e - 0.026, q = clamp01((L0 - c) / 0.16), y0 = 0.03 * q, len = c + y0, rho = Math.min(1, 0.92 * (len / L0)) * (1 - 0.72 * q) + 0.0, NS = 150, NT = 84;
  const wr = (d: number) => Math.atan2(S(d), Math.cos(d)), lead = (t: number) => k * 0.011 * Math.exp(-(wr(t - tp) ** 2) / 0.7), bump = (t: number) => k * (0.0125 * Math.exp(-(wr(t - tp) ** 2) / 0.03) - 0.0022 * Math.exp(-(wr(Math.abs(wr(t - tp)) - 0.55) ** 2) / 0.06));
  // how the cloth is spread along the arm: 1 = stretched, rho = piled up (behind the cuff first)
  const place = (s0: number) => { const Y = [0]; for (let i = 1; i <= NS; i++) { const s = (i - 0.5) / NS; Y.push(Y[i - 1] + (L0 / NS) * lerp(1, rho, ss(s0 - 0.09, s0 + 0.09, s))); } return Y; };
  let lo = -0.2, hi = 1.2; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (place(m)[NS] > len) hi = m; else lo = m; } const s0 = (lo + hi) / 2, Y = place(s0), fit = len / Y[NS];
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NS; i++) for (let j = 0; j <= NT; j++) {
    const s = i / NS, t = (j / NT) * Math.PI * 2, pile = ss(s0 - 0.1, s0 + 0.12, s) * q ** 0.55, cap = Math.sqrt(1 - (1 - Math.min(1, s / 0.07)) ** 2), end = 1 - ss(0.93, 1, s), ph = 2 * Math.PI * 4.6 * s + 0.75 * S(t + 0.6) + 0.45 * S(2 * t + 2.1) + 0.2 * S(3 * t);
    const w = (0.5 + 0.5 * Math.cos(ph)) ** 0.8, soft = 0.0016 * S(ph * 0.5 + 2 * t) * (1 - pile), am = (0.0155 + 0.003 * S(t * 2 + s * 9)) * pile * (0.35 + 0.65 * end), near = Math.exp(-(wr(t - tp) ** 2) / 0.25) * ss(0.75, 1, s) * k;
    const r = lerp(0.06, 0.0475, s) * (0.25 + 0.75 * cap) + am * w + soft + 0.006 * near, y = -(Y[i] * fit - y0) - 0.006 * pile * end * S(ph) + lead(t) * ss(0.6, 1, s);
    const cc = Math.cos(t), sn = S(t), sq = 1 / Math.pow(Math.abs(cc) ** 2.5 + Math.abs(sn) ** 2.5, 1 / 2.5), m = lerp(sq, 1, Math.max(pile, s)); pos.push(cc * r * m, y, sn * r * m);
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const mk = (P: number[], I: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return smoothNormals(g); };
  const cloth = mk(pos, idx), rc = 0.0445, edge = (t: number) => ({ r: rc + 0.0075 + bump(t), y: -(e - CUFFW / 2) + lead(t) });
  // the ribbed cuff: a closed band (outside, the rolled edge, inside)
  const PR: [number, number][] = [[0.0, 0.5], [0.0055, 0.5], [0.0078, 0.38], [0.0082, 0.12], [0.0082, -0.14], [0.0078, -0.38], [0.005, -0.5], [0.0006, -0.47], [-0.001, -0.3], [-0.001, 0.3], [0.0, 0.5]], cp: number[] = [], ci: number[] = [], MT = 168;
  PR.forEach(([dr, v]) => { for (let j = 0; j <= MT; j++) { const t = (j / MT) * Math.PI * 2, rib = dr > 0.006 ? 0.0007 * Math.cos(t * 28) : 0, r = rc + dr + bump(t) + rib; cp.push(Math.cos(t) * r, -(e - CUFFW / 2) + v * CUFFW + lead(t), S(t) * r); } });
  for (let i = 0; i < PR.length - 1; i++) for (let j = 0; j < MT; j++) { const a = i * (MT + 1) + j, b = a + MT + 1; ci.push(a, a + 1, b, b, a + 1, b + 1); }
  return { cloth, cuff: mk(cp, ci), edge };
};
/** the hero whose left forearm is built here: bare skin, the printed 7, the sleeve and both real hands. e = the edge of the sleeve; eye = the camera (the number looks at it); grab 0..1 = the right hand has the cuff */
const Seven: React.FC<{ f: number; a: Act; e: number; eye: V3; grab?: number }> = ({ f, a: a0, e, eye, grab = 1 }) => {
  const L = armUp(a0, f), aL = withHands(HERO, a0, [L]), M = youMats(placed(HERO, aL)).elL, I = M.clone().invert(), c = new THREE.Vector3(...eye).applyMatrix4(I), dn = new THREE.Vector3(0, -1, 0).transformDirection(I), tc = Math.atan2(c.z, c.x), td = Math.atan2(dn.z, dn.x), tp = td + 0.42 * Math.atan2(S(tc - td), Math.cos(tc - td));
  const g = useMemo(() => sleeveGeo(e, tp, grab), [e, tp, grab]);
  // the right hand: the thumb behind the cuff, the fingers in front, coming from below
  const s = 1.08, q = g.edge(tp), n = new THREE.Vector3(Math.cos(tp), 0, S(tp)).transformDirection(M), P = new THREE.Vector3(Math.cos(tp) * (q.r - 0.003), q.y, S(tp) * (q.r - 0.003)).applyMatrix4(M).addScaledVector(n, 0.05 * (1 - grab)), E = n.clone().negate(), ax = new THREE.Vector3(0, 1, 0).transformDirection(M), G = new THREE.Vector3().crossVectors(ax, E).normalize(); if (G.dot(new THREE.Vector3(...eye).sub(P)) > 0) G.negate(); G.applyAxisAngle(E, 0.65);
  const grip = gripStick({ roll: 1, lean: 0, open: 0.55 * (1 - grab), size: [0.03, 0.03, 0.011], ring: [-3, 46, 56], pinky: [-8, 52, 60] }), ta = (41 * Math.PI) / 180, X = E.clone().multiplyScalar(Math.cos(ta)).addScaledVector(G, -S(ta)), Yh = E.clone().multiplyScalar(S(ta)).addScaledVector(G, Math.cos(ta)), R: FH = { side: -1, wrist: [0, 0, 0], dir: v3(X), palm: v3(Yh), pose: grip.pose, pole: [-0.55, 0.72, 0.12], s }, off = new THREE.Vector3(0.1135, 0.062, 0.016).applyMatrix4(handM(R)); R.wrist = v3(P.sub(off));
  const a = withHands(HERO, a0, [L, R]), Q = youMats(placed(HERO, a)), hand = (h: FH) => { const m = handM(h), z = new THREE.Vector3().setFromMatrixPosition(Q[h.side > 0 ? "elL" : "elR"]).applyMatrix4(m.clone().invert()).normalize(); return <HandC matrix={m} pose={h.pose} skin={HERO.skin} side={h.side} fore={[z.x, z.y, -h.side * z.z]} gain={1} tint={0.3} res={0.0012} />; };
  return (<>
    <group key={a.t} ref={(G0: THREE.Group | null) => { const you = G0?.children[0]; if (!you) return; for (const i of [5, 6, 9]) if (you.children[i]) you.children[i].visible = false; const fo = you.children[8]?.children; fo?.forEach((c) => { c.visible = false; }); }}><You {...placed(HERO, a)} expr={a.expr} blink={a.blink} seed={8} light={{ gain: 1, tint: 0.25 }} /></group>
    {hand(L)}{hand(R)}
    <Toon geo={taper(0.04, 0.034, 0.23, 0.03, 64, 0.6)} color={HERO.skin} matrix={Q.elL} gain={1} tint={0.25} seed={5} />
    {/* the right sleeve: the one of <You> ends in a closed dome, so here is an open one: elbow, cloth, cuff and the dark inside */}
    <Toon geo={taper(0.06, 0.06, 0.002, 0, 22, 0.6, 2.6)} color={CORAL} matrix={Q.elR} gain={1} tint={0.25} hull={0.8} seed={22} /><Toon geo={taper(0.06, 0.0505, 0.186, 0.02, 22, 0, 2.6)} color={CORAL} matrix={Q.elR} gain={1} tint={0.25} hull={0.8} seed={22} />
    <Toon geo={ring(0.049, 0.047, 0.036, 0.009, 0, 41, 2.6)} color={CORAL} matrix={Q.elR.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.18, 0))} gain={1} tint={0.25} hull={0.8} seed={41} />
    <Toon geo={taper(0.0478, 0.0478, 0.003, 0, 43, 0, 2.6)} color="#2b1814" matrix={Q.elR.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.187, 0))} hull={0} seed={43} shadows={false} />
    <ArmNo s={HERO} a={a} n={7} toward={eye} />
    <Toon geo={g.cloth} color={CORAL} matrix={Q.elL} gain={1} tint={0.25} seed={7} /><Toon geo={g.cuff} color={CORAL} matrix={Q.elL} gain={1} tint={0.25} hull={0.8} seed={9} />
  </>);
};
/** the edge of the sleeve: loose, the first pull shows only the black top of the number (t12), the second one uncovers it by the word "Seven" (t13) */
const edgeAt = (f: number) => { const a = W.pull, b = CUT.t13 - 8, c = W.seven - 1; return f < CUT.t13 ? lerp(LOOSE, 0.139, ss(a, b, f)) : lerp(0.137, 0.058, ss(CUT.t13 - 1, c, f)); };
const macro = (f: number): Act => { const g = ss(W.seven + 2, W.seven + 12, f); return hero(f, { spine: [-7.5 - 2 * g, 3, 0], shR: [2, 0, -10] }, { look: [8, lerp(-8, -5, g), lerp(4, 1, g)], expr: f < W.seven + 2 ? "worried" : "shock", blink: f < CUT.t13 ? undefined : 0 }, 0.5); };
const MID: V3 = [0.108, 1.15, 0.285], E12 = hw([-0.02, 1.04, 0.78]), E13 = hw([0.13, 0.98, 0.66]);
const t12 = sh("t12", CUT.t12, CUT.t13, "interior", move(CUT.t12, CUT.t13, hw([-0.05, 1.05, 0.86]), E12, hw([0.072, 1.208, 0.28]), hw([0.076, 1.2, 0.28]), 44, 42.5),
  ({ f }) => (<><Kitchen f={f} target={hw([0, 1.25, 0.1])} size={0.9} empty={false} {...LH} /><Seven f={f} a={macro(f)} e={edgeAt(f)} eye={E12} grab={ss(CUT.t12 - 6, CUT.t12 + 7, f)} /></>), { dof: { blur: 12, focus: hw(MID) } });
const t13 = sh("t13", CUT.t13, CUT.e1, "interior", move(CUT.t13, CUT.e1, hw([0.13, 0.98, 0.7]), hw([0.13, 0.98, 0.655]), hw([0.088, 1.176, 0.28]), hw([0.088, 1.172, 0.28]), 43, 41.5),
  ({ f }) => (<><Kitchen f={f} target={hw([0, 1.25, 0.1])} size={0.9} empty={false} {...LH} /><Seven f={f} a={macro(f)} e={edgeAt(f)} eye={E13} /></>), { dof: { blur: 20, focus: hw(MID) } });

// ================================================================ e1: the postcard slides down
const fd = (p: V3): V3 => v3(new THREE.Vector3(...p).applyMatrix4(KT.fridgeDoor));
const SL = { at: CUT.e1 + 5, len: 14 };
/** falls faster and faster, bounces a little on the magnet */
export const slideAt = (f: number) => { const u = clamp01((f - SL.at) / (SL.len - 5)), t = f - SL.at - (SL.len - 5); return t < 0 ? u * u : 1 - 0.055 * Math.abs(S((t / 5) * Math.PI)) * Math.exp(-t / 3.2); };
const e1 = sh("e1", CUT.e1, CUT.end, "interior", move(CUT.e1, CUT.end, fd([0, -0.1, 1.62]), fd([0, -0.09, 1.44]), fd([0, -0.085, 0]), fd([0, -0.085, 0]), 34.5, 34.5),
  ({ f }) => (<><Kitchen f={f} target={fd([0, 0, 0])} size={1.4} keyDir={[-1, 0.75, -0.55]} keyI={2.6} fill={0.8} /><FridgeDoorArt matrix={KT.fridgeDoor} slide={slideAt(f)} /></>));


export const shots_seven = (): Shot[] => [t5, t6, t9, t10, t11, t12, t13, e1];
