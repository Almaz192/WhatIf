// What If 16, agent 3: shots 6-14, his bedroom: the door, "a million dollars", the money on the bed, six foot five, flying, the homework that does itself, the best day, the lips.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import type { GradeParams } from "../../engine/grade";
import { GRADES } from "../../engine/looks";
import { youMats } from "../../cast/You";
import { Cat, PetDog } from "../../cast/say/cat";
import { placed, toP } from "../../world/death/actB";
import { rng } from "../../world/usb/kitB";
import { holdCard } from "../../world/midnight/kit";
import { bedBills, BillPath, Bills, BookPile, Homework, HEAP, MK, RM, Room, SHEET, Sheet, St, Stacks, bedY, floorBills, pendantHit, pile, pileH } from "../../world/say/room";
import { CashPile, STACK } from "../../world/ten/money";
import { Act, clamp01, D2R, exprs, faceTo, FH, FIST, HAND, handPose, Hero, hnd, lerp, lerp3, liveOn, Man, mixPose, move, PoseDef, runPose, S, say, scr, sh, SPLAY, ss, STAND, TAU, tt, u01, V3 } from "./act";
import { HERO, tall } from "./cast";
import { beats, CUT, W } from "./timeline";
import type { YouSpec } from "../../cast/You";

const LOOK = "bank" as const, top = RM.bed.top;
/** real fingers at the end of an arm that the pose already placed */
const poseHand = (a: Act, side: 1 | -1, pose: FH["pose"], s: YouSpec = HERO): FH => {
  const M = youMats(placed(s, a)), ha = M[side > 0 ? "haL" : "haR"], v = (m: THREE.Matrix4, p: V3) => new THREE.Vector3(...p).applyMatrix4(m), o = v(ha, [0, 0, 0]), d = v(ha, [0, -1, 0]).sub(o).normalize(), p = v(ha, [-side, 0, 0.25]).sub(o).normalize(), el = v(M[side > 0 ? "elL" : "elR"], [0, 0, 0]);
  return { side, wrist: o.toArray() as V3, dir: d.toArray() as V3, palm: p.toArray() as V3, pose, pole: toP(el.toArray() as V3, a, s.height ?? 1), s: 1.2 * (s.height ?? 1) };
};
const both = (a: Act, pose: FH["pose"], s: YouSpec = HERO) => [poseHand(a, 1, pose, s), poseHand(a, -1, pose, s)];
const mixH = (a: FH, b: FH, t: number): FH => (t <= 0 ? a : t >= 1 ? b : { ...a, wrist: lerp3(a.wrist, b.wrist, t), dir: lerp3(a.dir, b.dir, t), palm: lerp3(a.palm, b.palm, t), pole: lerp3(a.pole!, b.pole!, t), pose: mixPose(a.pose, b.pose, t) });
const camOf = (s: { cam: Shot["cam"] }, f: number) => { const k = s.cam[0], g = <X,>(v: X | ((f: number) => X)): X => (typeof v === "function" ? (v as (f: number) => X)(f) : v); return { pos: g(k.pos) as V3, look: g(k.look) as V3, fov: g(k.fov ?? 40) as number }; };
/** a note comes nowhere near the line from the lens to the face */
const clear = (paths: BillPath[], fs: number[], eye: (f: number) => V3, face: (f: number) => V3, r: number, n: number) => paths.filter((q) => fs.every((f) => { const e = new THREE.Vector3(...eye(f)), d = new THREE.Vector3(...face(f)).sub(e), L = d.length(); d.divideScalar(L); const x = new THREE.Vector3(...q(f).p).sub(e), s = x.dot(d); return x.length() > 0.55 && (s < 0 || s > L + 0.3 || x.addScaledVector(d, -s).length() > r); })).slice(0, n);

// ================================================================ the money on the bed: 170 bundles, the hit on W.boom
const inBed = (m: number) => (x: number, z: number) => x > RM.bed.x0 + m && x < RM.bed.x1 - m && z > -1.62 && z < RM.bed.z1 - m;
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r() * 0.999)) * Math.cos(TAU * r());
const HEAPS = () => pile("heap", 230, 5, (r) => [HEAP[0] + 0.24 * gauss(r), HEAP[1] + 0.32 * gauss(r)], inBed(0.04), (i, n) => { const u = i / n; return u < 0.42 ? W.boom : Math.round(W.boom + 1 + 17 * ((u - 0.42) / 0.58) ** 1.3); }, (x, z) => 0.03 + 0.4 * Math.exp(-(((x - HEAP[0]) / 0.36) ** 2) - ((z - HEAP[1]) / 0.44) ** 2));
/** depth of the dent: the hit, a deep give, two soft bounces, then it stays a little pressed */
const sag = (f: number) => { const t = f - W.boom; return t < 0 ? 0 : 0.045 * (1 - Math.exp(-t / 2)) + 0.13 * Math.exp(-t / 6.5) * Math.sin(Math.min(1, (t + 0.6) / 2.4) * (Math.PI / 2)) * Math.cos(t * 0.5); };
const onBed = (s: number) => (x: number, z: number) => bedY(x, z, s) + 0.006;
const Money: React.FC<{ f?: number; s?: number }> = ({ f, s = 0.045 }) => <><Stacks list={HEAPS()} f={f} on={onBed(s)} />{f === undefined ? <Bills paths={bedBills(s)} f={0} /> : null}</>;

// ================================================================ s6: into the room, the door slams, his back against it
const SLAM = CUT.s6 + 17, DX = 0.73, ZD = -2.115;
const doorK = (f: number) => (f < CUT.s6 + 8 ? ss(CUT.s6 - 7, CUT.s6 + 2, f) : 1 - clamp01((f - CUT.s6 - 9) / (SLAM - CUT.s6 - 9)) ** 1.05);
const z6 = (f: number) => (f < CUT.s6 + 11 ? lerp(-2.95, -1.16, clamp01((f - CUT.s6 + 1) / 11) ** 0.85) : lerp(-1.16, ZD, ss(CUT.s6 + 11.5, SLAM + 1.5, f)));
const s6 = sh("6-door", CUT.s6, CUT.s7, LOOK, move(CUT.s6, CUT.s7, [0.3, 1.36, 1.15], [0.36, 1.38, 0.9], [0.66, 1.16, -2.2], [0.68, 1.2, -2.2], 45, 45),
  ({ f }) => {
    const n = (f - CUT.s6) / 30, back = ss(CUT.s6 + 10, SLAM, f), hit = f >= SLAM ? Math.exp(-(f - SLAM) / 3) : 0, pant = f > SLAM ? 0.5 - 0.5 * Math.cos((f - SLAM) / 2.6) : 0;
    const lean: PoseDef = { root: [0, -0.045 - 0.012 * hit, 0], pelvis: [2, 0, 0], spine: [-2 - 3 * pant + 5 * hit, 0, 0], neck: [6, 0, 0], head: [2 - 5 * hit, 0, 0], ikFL: { ankle: [0.15, 0.08, 0.17], yaw: 10 }, ikFR: { ankle: [-0.15, 0.08, 0.11], yaw: 10 }, shL: [12, 0, 28 + 3 * pant], elL: -22, shR: [12, 0, -28 - 3 * pant], elR: -22 };
    const a: Act = { pose: [{ pose: runPose(n * 1.25 + 0.05) }, { pose: lean, w: back }], t: tt(f), position: [DX + 0.02 * Math.sin(n * 9) * (1 - back), 0, z6(f)], rotationY: -6 * back, look: [lerp(0, 16 * S((f - SLAM) / 5.5), ss(SLAM + 2, SLAM + 7, f)), 0], ...exprs(f, [[0, "alarm"], [SLAM + 5, "shock"]]) };
    const fl = (s: 1 | -1) => mixH(poseHand(a, s, FIST), hnd(a, s, [s * 0.35, 0.93, -0.1], [s * 0.4, -0.86, -0.3], [s * 0.1, 0.1, -1], SPLAY, { pole: [s * 0.8, 1.0, 0.3] }), back);
    return (<Room f={f} door={doorK(f)} shake={f >= SLAM ? Math.exp(-(f - SLAM) / 3.5) * S((f - SLAM) * 2.2 + 1) : 0} target={[0.5, 1, -1.6]} sun={[-0.5, 0.6, 0.72]}><Hero a={a} hands={[fl(1), fl(-1)]} /></Room>);
  }, { dof: { blur: 0.7, focus: (f: number) => [DX, 1.4, z6(f)] as V3 } });

// ================================================================ s7: "Okay... I want a million dollars": first careful, then sly
const P7: V3 = [0.32, 0, -1.02], B7 = beats(W.okay, W.dollars + 18);
const s7 = sh("7-wish", CUT.s7, CUT.s8, LOOK, move(CUT.s7, CUT.s8, [1.52, 1.46, 0.3], [1.42, 1.45, 0.2], [0.33, 1.31, -1.03], [0.35, 1.32, -1.03], 41, 40),
  ({ f }) => {
    const sly = ss(W.want1 - 4, W.million, f), q = ss(CUT.s7 - 3, W.okay - 2, f), rub = S((f - W.want1) / 2.6), shr = ss(W.dollars, W.dollars + 6, f);
    const a: Act = { pose: liveOn({ ...STAND, pelvis: [2, 0, 0], spine: [4 + 5 * sly, lerp(-6, 4, sly), -3 * sly], neck: [2 + 3 * sly, 0, 0], head: [2 * sly, 0, -7 * sly], hipL: [-3, 0, 4], hipR: [2, 0, -4], knL: 6 }, f, 0.7), t: tt(f), position: P7, rotationY: 40, look: [lerp(lerp(-34, 6, q), -2 + 7 * shr, sly), lerp(0, 9, sly), 0], ...say(f, f < W.want1 - 3 ? "neutral" : "chew", B7) };
    if (!B7.some(([x, y]) => f >= x - 1 && f <= y)) { const k = exprs(f, [[0, "alarm"], [W.okay - 3, "neutral"], [W.want1 - 5, "chew"], [477, "eyebrow"]]); a.expr = k.expr; a.blink = k.blink; }
    const m = (s: 1 | -1): FH => hnd(a, s, lerp3([s * 0.17, 1.02, 0.25], [s * 0.088, 1.135 + s * 0.012 * rub * sly, 0.27 + s * 0.012 * rub * sly], ss(CUT.s7 + 2, W.want1, f)), lerp3([-s * 0.35, 0.85, 0.35], [-s * 0.42, 0.86, 0.3], sly), [-s * 0.9, -0.1, 0.1], mixPose(HAND.open, HAND.relaxed, sly), { pole: [s * 0.75, 0.75, -0.05], s: 1.15 });
    return (<Room f={f} target={[0.1, 1, -1.2]} sun={[-0.1, 0.6, 0.8]}><Hero a={a} hands={[m(1), m(-1)]} /></Room>);
  }, { dof: { blur: 2.2, focus: [0.36, 1.45, -0.96] } });

// ================================================================ s8: BOOM
const P8: V3 = [-0.33, 0, -1.42], cam8 = move(CUT.s8, CUT.s9, [-0.62, 1.24, 2.05], [-0.66, 1.26, 1.82], [-0.68, 1.1, -1.4], [-0.68, 1.12, -1.4], 47, 47);
const burst = (() => { let c: BillPath[] | null = null; return () => (c ??= clear((() => { const r = rng(88); return Array.from({ length: 170 }, (_, i): BillPath => {
  const x0 = HEAP[0] + 0.2 * gauss(r), z0 = HEAP[1] + 0.25 * gauss(r), a = r() * TAU, v = 0.7 + 2.4 * r(), vy = 3.2 + 4.6 * r(), k = 3, t0 = W.boom + Math.floor(3 * r()), w = [r() * 8 - 4, r() * 7 - 3.5, r() * 8 - 4], ph = r() * 6, end = r() * 6;
  return (f) => { const t = Math.max(0, f - t0) / 30, e = (1 - Math.exp(-k * t)) / k, x = Math.max(RM.x0 + 0.13, x0 + Math.cos(a) * v * e * 1.5 + 0.05 * S(3 * t + ph) * Math.min(1, t)), z = Math.max(RM.z0 + 0.13, z0 + Math.sin(a) * v * e * 1.5), gnd = x < RM.bed.x1 + 0.05 && z < RM.bed.z1 + 0.05 ? 0.62 : 0.02 + i * 0.0002, y = 0.55 + vy * e - 0.85 * (t - e), dn = ss(0.12, 0, y - gnd); return { p: f < t0 ? [x0, -5, z0] : [x, Math.max(gnd, Math.min(RM.h - 0.12, y)), z], r: [w[0] * t * (1 - dn), end + w[1] * t * (1 - dn), w[2] * t * (1 - dn)] }; }; }); })(),
  Array.from({ length: 15 }, (_, i) => CUT.s8 + 7 + i * 3), (f) => camOf({ cam: cam8 }, f).pos, () => [P8[0], 1.48, P8[2] + 0.1], 0.3, 72)); })();
const s8 = sh("8-boom", CUT.s8, CUT.s9, LOOK, cam8,
  ({ f }) => {
    const t = f - W.boom, hop = t > 0 && t < 9 ? 0.075 * Math.sin((Math.PI * t) / 9) : 0, jolt = t < 0 ? 0 : ss(0, 4, t), up = ss(W.boom + 13, W.boom + 23, f), joy = ss(W.bed - 4, W.bed + 4, f);
    const a: Act = { pose: liveOn({ ...STAND, pelvis: [-4 * jolt, 0, 0], spine: [2 - 9 * jolt + 6 * joy, 0, 0], neck: [2, 0, 0], head: [4 * (1 - jolt) + 5 * joy, 0, 0], hipL: [-12 * jolt, 0, 7], knL: 14 * jolt, hipR: [4 * jolt, 0, -7], knR: 6 * jolt }, f, 0.6), t: tt(f), position: [P8[0] + 0.05 * jolt, hop, P8[2] - 0.04 * jolt], rotationY: -16, look: [lerp(0, -17, jolt), -5 * jolt], ...exprs(f, [[0, "braceShut"], [W.boom + 1, "alarm"], [W.bed - 3, "laugh"]]) };
    const h = (s: 1 | -1): FH => { const pray = hnd(a, s, [s * 0.05, 1.12, 0.27], [-s * 0.18, 0.96, 0.1], [-s, 0, 0], HAND.open, { pole: [s * 0.8, 0.8, -0.1], s: 1.15 }), out = hnd(a, s, [s * 0.36, 1.27, 0.24], [s * 0.36, 0.9, 0.15], [-s * 0.15, 0.1, 1], SPLAY, { pole: [s * 0.8, 0.9, -0.2] }), head = hnd(a, s, [s * 0.245, 1.43, 0.08], [-s * 0.5, 0.86, -0.05], [-s * 0.86, -0.45, -0.2], HAND.open, { pole: [s * 0.95, 1.05, 0.15] }); return mixH(mixH(pray, out, ss(W.boom, W.boom + 4, f)), head, up); };
    return (<Room f={f} sag={sag(f)} swing={0.05 * S(t / 5) * jolt} target={[-0.8, 0.7, -1.1]} sun={[-0.55, 0.62, 0.66]}><Money f={f} s={sag(f)} /><Bills paths={burst()} f={f} /><Hero a={a} hands={[h(1), h(-1)]} /></Room>);
  }, { dof: { blur: 0.5, focus: [-0.6, 1.2, -1.3] } });

// ================================================================ s9: "I'm six foot five." You are.
const P9: V3 = [0.36, 0, RM.lamp[1]], GROW = 9, B9 = beats(W.six - 12, W.are - 2);
const grow = (f: number) => { const t = clamp01((f - W.are) / GROW); return f < W.are ? 0 : t >= 1 ? 1 + 0.05 * Math.exp(-(f - W.are - GROW) / 2.5) * S((f - W.are - GROW) * 1.3) : t * t * (3 - 2 * t); };
const act9 = (f: number): Act => { const k = grow(f), bump = ss(W.are + 5, W.are + 9, f), pr = ss(CUT.s9 - 2, W.six, f); return { pose: liveOn({ ...STAND, spine: [-3 - 3 * pr + 3 * bump, 0, 0], neck: [-2 + 5 * bump, 0, 0], head: [-3 + 4 * bump, 0, 6 * bump], hipL: [0, 0, 6], hipR: [0, 0, -6] }, f, 0.6), t: tt(f), position: P9, rotationY: 184, look: [lerp(5 * S((f - CUT.s9) / 9), 0, k), lerp(2, -10, clamp01(k)), 0], ...say(f, "smile", B9) }; };
const head9 = (f: number): { c: V3; r: V3 } => { const s = tall(grow(f)), k = s.height ?? 1, c = new THREE.Vector3(0, 0.195, 0).applyMatrix4(youMats(placed(s, act9(f))).head); return { c: [c.x, c.y, c.z], r: [0.185 * k, 0.215 * k, 0.19 * k] }; };
/** the lamp: pushed aside by the head, swings away, knocks twice more, stays leaning on the hair */
const swing9 = (() => { let c: Map<number, number> | null = null; return (f: number) => { c ??= new Map(); if (!c.has(f)) { const q = head9(f), a = pendantHit(q.c, q.r); let t0 = W.are; while (t0 < CUT.s10 && pendantHit(head9(t0).c, head9(t0).r) <= 0) t0++; const t = f - t0; c.set(f, t < 0 ? 0 : a + 0.34 * Math.abs(S(t / 4.2)) * Math.exp(-t / 16) * ss(0, 2, t)); } return c.get(f)!; }; })();
const s9 = sh("9-tall", CUT.s9, CUT.s10, LOOK, move(CUT.s9, CUT.s10, [0.2, 0.72, -2.14], [0.24, 0.72, -2.06], [0.3, 1.36, RM.lamp[1]], [0.33, 1.38, RM.lamp[1]], 57, 57),
  ({ f }) => {
    const k = grow(f), s = tall(k), a = act9(f), hit = ss(W.are + 5, W.are + 8, f); if (f >= W.are - 3) { const e = exprs(f, [[0, "smile"], [W.are, "wonder"], [W.are + 7, "peek"], [W.are + 12, "laugh"]]); a.expr = e.expr; a.blink = e.blink; }
    const H = s.height ?? 1, out = ss(W.are - 1, W.are + 6, f), h = (d: 1 | -1): FH => mixH(hnd(a, d, [d * 0.262, 0.985, 0.03], [-d * 0.78, -0.42, 0.42], [-d * 0.45, -0.3, -0.8], HAND.rest, { k: H, s: 1.18 * H, pole: [d * 0.75, 1.02, -0.32] }), hnd(a, d, [d * 0.4, 0.93, 0.14], [d * 0.32, -0.72, 0.6], [-d * 0.2, -0.75, -0.6], SPLAY, { k: H, s: 1.2 * H, pole: [d * 0.85, 1.1, -0.3] }), out); void hit;
    return (<Room f={f} sag={0.045} swing={swing9(f)} target={[0.3, 1, 0.9]} sun={[-0.55, 0.62, -0.6]}><Bills paths={floorBills()} f={0} /><Man s={s} a={a} hands={[h(1), h(-1)]} /></Room>);
  }, { dof: { blur: 0.6, focus: [P9[0], 1.6, P9[2]] } });

// ================================================================ s10: "I can fly." You can.
const LIFT = W.can2 - 9, B10 = beats(CUT.s10, W.can2 - 14), cam10: Shot["cam"] = [{ f: CUT.s10, cut: true, pos: (f: number) => lerp3([2.95, 1.12, -1.62], [2.86, 1.12, -1.55], u01(f, CUT.s10, CUT.s11)), look: (f: number) => [-0.2, 1.38 + 0.21 * ss(LIFT, CUT.s11 + 2, f), -0.88] as V3, fov: () => 50 }];
const fly = (f: number) => { const u = ss(LIFT + 1, CUT.s11 + 3, f), pre = ss(LIFT - 1, LIFT + 9, f); return { u, y: 0.05 * pre + 0.7 * u, x: -0.2 + 0.1 * pre + 0.12 * u, tilt: 58 * ss(LIFT + 3, CUT.s11 - 2, f) }; };
const act10 = (f: number): Act => { const { y, x, tilt } = fly(f), k = tilt / 58, cr = ss(LIFT - 9, LIFT - 3, f) * (1 - ss(LIFT - 2, LIFT + 3, f)), arms = ss(CUT.s10 + 6, LIFT - 2, f), flap = 5 * S((f - CUT.s10) / 6); return { pose: { root: [0, -0.07 * cr, 0], pelvis: [6 * cr + tilt, 0, 3 * k * S(f / 9)], spine: [-3 - 11 * k, 0, 0], neck: [-14 * k, 0, 0], head: [-26 * k, 0, 3 * S(f / 11)], hipL: [-20 * cr + 8 * k, 0, 4 + 3 * k], knL: 40 * cr + 12 * k + 6 * k * S(f / 5), ftL: -20 * cr + 34 * ss(LIFT - 2, LIFT + 5, f), hipR: [-20 * cr + 4 * k, 0, -4 - 3 * k], knR: 40 * cr + 24 * k - 6 * k * S(f / 5), ftR: -20 * cr + 34 * ss(LIFT - 2, LIFT + 5, f), shL: [4, 0, lerp(16, 80, arms) + flap * arms], elL: -lerp(26, 40, arms), shR: [4, 0, -lerp(16, 80, arms) - flap * arms], elR: -lerp(26, 40, arms) }, t: tt(f), position: [x, y, -0.86], rotationY: 98, look: [0, 0, 0], ...(f < LIFT - 4 ? say(f, "smile", B10) : exprs(f, [[0, "smile"], [LIFT + 1, "wonder"], [W.can2 + 5, "laugh"]])) }; };
const face10 = (f: number): V3 => new THREE.Vector3(0, 0.18, 0.1).applyMatrix4(youMats(placed(HERO, act10(f))).head).toArray() as V3;
const swirl = (() => { let c: BillPath[] | null = null; return () => (c ??= clear((() => { const r = rng(19); return Array.from({ length: 120 }, (): BillPath => { const a0 = r() * TAU, R = 0.55 + 0.75 * r(), h = -0.75 + 1.5 * r(), w = 1.5 + 0.9 * r(), ph = r() * 6, q = [r() * 2 - 1, r() * 2 - 1]; return (f) => { const t = (f - CUT.s10) / 30, u = fly(f), a = a0 + w * t, y = 0.98 + u.y + h * lerp(0.55, 0.8, u.u) + 0.06 * S(2 * t + ph); return { p: [u.x + R * Math.cos(a), Math.min(RM.h - 0.14, Math.max(0.05, y)), Math.max(-2.1, -0.86 + R * Math.sin(a))], r: [0.7 * S(2.4 * t + ph) + q[0], -a, 0.6 * S(1.9 * t + ph) + q[1] * 0.6] }; }; }); })(),
  Array.from({ length: 21 }, (_, i) => CUT.s10 + i * 3), (f) => camOf({ cam: cam10 }, f).pos, face10, 0.27, 44)); })();
const s10 = sh("10-fly", CUT.s10, CUT.s11, LOOK, cam10,
  ({ f }) => { const a = act10(f); return (<Room f={f} cut={["R"]} sag={0.045} swing={0.12 * S(f / 6) * Math.exp(-(f - CUT.s10) / 50)} target={[-0.4, 1.1, -0.9]} sun={[0.5, 0.66, 0.5]} keyI={1.75} size={3.8}><Money /><Bills paths={floorBills()} f={0} /><Bills paths={swirl()} f={f} /><Hero a={a} hands={both(a, mixPose(HAND.relaxed, SPLAY, ss(LIFT - 8, LIFT, f)))} /></Room>); },
  { dof: { blur: 0.7, focus: (f: number) => face10(f) } });

// ================================================================ s11: the exercise book writes itself
const FL0 = CUT.s11 + 9, FL1 = CUT.s11 + 18;
const s11 = sh("11-homework", CUT.s11, CUT.s12, LOOK, move(CUT.s11, CUT.s12, [1.1, 1.44, 0.06], [1.17, 1.38, 0.09], [1.5, 0.75, 0.075], [1.505, 0.75, 0.09], 43, 41),
  ({ f }) => (<Room f={f} target={[1.5, 0.75, 0.05]} size={1.2} sun={[0.15, 0.8, -0.6]} keyI={1.7} keyColor="#ffe9c8"><Homework f={f} p1={lerp(3, 7, clamp01((f - CUT.s11 + 1) / (FL0 - CUT.s11 - 1)))} flip={ss(FL0, FL1, f)} p2={7 * clamp01((f - FL1) / (W.done - 1 - FL1))} mark={clamp01((f - W.done) / 9)} /><BookPile p={[1.765, RM.desk.top + 0.001, 0.29]} n={Math.min(5, 1 + Math.floor((f - CUT.s11) / 10))} /></Room>), { dof: { blur: 1.2, focus: [1.5, 0.76, 0.05] } });

// ================================================================ s12: he and the finished pile
const P12: V3 = [1.0, 0, 0.02], PB: V3 = [1.44, RM.desk.top + 0.001, 0.03], TOPB = PB[1] + pileH(12), cam12 = move(CUT.s12, CUT.s13, [2.86, 1.45, 1.0], [2.76, 1.44, 0.92], [1.0, 1.28, 0.13], [1.0, 1.3, 0.13], 40, 39);
const s12 = sh("12-proud", CUT.s12, CUT.s13, LOOK, cam12,
  ({ f }) => {
    const up = ss(CUT.s12 + 14, W.itis - 3, f), pr = ss(W.itis - 6, W.itis + 5, f), c = camOf({ cam: cam12 }, f), bob = 0.012 * pr * Math.abs(S((f - W.itis) / 4));
    const a: Act = { pose: liveOn({ ...STAND, pelvis: [3 - 3 * pr, 0, 0], spine: [11 - 14 * pr, -4 * pr, 0], neck: [2 - 2 * pr, 0, 0], head: [2 - 5 * pr, 0, 5 * pr], root: [0, bob, 0] }, f, 0.7), t: tt(f), position: P12, rotationY: 74, look: [lerp(6, -8, up), lerp(-9, 2, up), 0], ...exprs(f, [[0, "shock"], [CUT.s12 + 16, "wonder"], [W.itis - 7, "smile"]] ) };
    const lie = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)).setPosition(PB[0], TOPB + 0.006, PB[2]), show = faceTo(scr(c.pos, c.look, c.fov, 0.19, 0.5, 1.6), c.pos, 0.09 + 0.03 * S(f / 9), -0.04), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), one = new THREE.Vector3(); lie.decompose(p0, q0, one); show.decompose(p1, q1, one); const m = new THREE.Matrix4().compose(p0.lerp(p1, up).add(new THREE.Vector3(-0.055, -0.045, 0.13).multiplyScalar(Math.sin(Math.PI * up))), q0.slerp(q1, up), new THREE.Vector3(1, 1, 1));
    const R = holdCard(m, { h: SHEET.h, along: -0.03, up: 0.02, s: 1.15, pole: [-0.75, 0.75, 0.05] }), wait = hnd(a, -1, [-0.2, 1.16, 0.26], [0.05, 0.9, 0.3], [0.2, 0.1, 1], SPLAY, { pole: [-0.75, 0.7, -0.1], s: 1.15 }), L = mixH(hnd(a, 1, [0.2, 1.15, 0.27], [-0.05, 0.9, 0.3], [-0.2, 0.1, 1], SPLAY, { pole: [0.75, 0.7, -0.1], s: 1.15 }), hnd(a, 1, [0.262, 0.985, 0.03], [-0.78, -0.42, 0.42], [-0.45, -0.3, -0.8], HAND.rest, { pole: [0.75, 1.02, -0.32], s: 1.15 }), pr);
    return (<Room f={f} cut={["R"]} sag={0.045} target={[0.9, 1, -0.1]} sun={[0.55, 0.62, 0.55]} keyI={1.8} keyColor="#fbe9cf"><Money /><Bills paths={floorBills()} f={0} /><BookPile p={PB} /><Sheet matrix={m} /><Hero a={a} hands={[L, mixH(wait, R, ss(CUT.s12 + 6, CUT.s12 + 14, f))]} /></Room>);
  }, { dof: { blur: 1.7, focus: [1.12, 1.4, 0.1] } });

// ================================================================ s13: the best day; s14: the lips
/** on the bed: teal socks instead of the shoes */
const LAZY: YouSpec = { ...HERO, shoe: "#3f938b", sole: "#357f79" };
const LX = -1.24, PEL: V3 = [LX, top + 0.115, -1.35];
const CATP: V3 = [-1.61, top + 0.008, -1.24], DOGP: V3 = [-0.86, top + 0.008, -0.72];
const free13 = (x: number, z: number) => inBed(0.03)(x, z) && !(Math.abs(x - LX) < (z < -1.15 ? 0.2 : 0.235) && z < -0.42) && Math.hypot((x - CATP[0]) / 0.15, (z - CATP[2]) / 0.27) > 1 && Math.hypot((x - DOGP[0]) / 0.17, (z - DOGP[2]) / 0.34) > 1 && !(z < -1.5 && Math.abs(x - LX) < 0.42);
const RICH = (): St[] => pile("rich", 210, 14, (r) => [lerp(RM.bed.x0, RM.bed.x1, r()), lerp(-1.72, RM.bed.z1, r())], free13, undefined, (x, z) => (x < LX ? (z > -1 ? 0.1 : 0.25) : z < -1.05 ? 0.3 : 0.16));
const act13 = (f: number): Act => { const b = S((f - CUT.s13) / 14), w = S((f - CUT.s13) / 7); return { pose: { pelvis: [-66, 0, 0], spine: [9 + 0.8 * b, 0, 0], neck: [15, 0, 0], head: [13 + 0.6 * b, 0, 2], hipL: [-23, 0, 5], knL: 2, ftL: [4, 0, 0], hipR: [-29, 0, 7], knR: 6, ftR: [4 + 7 * w, 0, 0] }, t: tt(f), position: [PEL[0], PEL[1] - 0.86, PEL[2]], rotationY: 0, look: [0, 0, 0], expr: "smile" }; };
/** hands folded behind the head: wrists and fingers in the space of the head, so that they never leave it */
const behind = (a: Act, s: 1 | -1): FH => { const M = youMats(placed(HERO, a)), h = M.head, v = (p: V3, w = 1) => { const q = new THREE.Vector4(...p, w).applyMatrix4(h); return [q.x, q.y, q.z] as V3; }, sh0 = M[s > 0 ? "shL" : "shR"], e = new THREE.Vector3(s * 0.62, 0.12, 0.02).applyMatrix4(M.spine), o = new THREE.Vector3().setFromMatrixPosition(sh0); void o; return { side: s, wrist: v([s * 0.196, 0.17, -0.1]), dir: v([-s * 0.62, 0.62, -0.42], 0), palm: v([-s * 0.45, 0.05, 0.88], 0), pose: HAND.open, pole: toP([e.x, e.y + 0.45, e.z], a), s: 1.15 }; };
const onHim = (a: Act): THREE.Matrix4[] => { const M = youMats(placed(HERO, a)); return [["spine", [0.05, 0.1, 0.137], 0.5], ["pelvis", [-0.05, -0.02, 0.135], -0.3]].map(([b, p, r]) => M[b as "spine"].clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(...(p as V3))).multiply(new THREE.Matrix4().makeRotationY(r as number))); };
const cam13 = move(CUT.s13, CUT.s14, [-1.02, 2.3, 1.5], [-1.08, 2.22, 1.32], [-1.21, 0.68, -1.38], [-1.22, 0.7, -1.41], 40, 40);
const fall13 = (() => { let c: BillPath[] | null = null; return () => (c ??= clear((() => { const r = rng(52); return Array.from({ length: 34 }, (): BillPath => { const x = -1.7 + 1.7 * r(), z = -2.0 + 1.5 * r(), y0 = 1.2 + 1.5 * r(), v = 0.32 + 0.16 * r(), ph = r() * 6; return (f) => { const t = (f - CUT.s13) / 30, g = x < RM.bed.x1 ? 0.82 : 0.02; return { p: [x + 0.09 * S(2.1 * t + ph), Math.max(g, y0 - v * t), z + 0.05 * S(1.7 * t + ph)], r: [0.5 * S(2.1 * t + ph + 1.4), ph + 0.6 * t, 0.6 * S(2.1 * t + ph)] }; }; }); })(), Array.from({ length: 14 }, (_, i) => CUT.s13 + i * 4), (f) => camOf({ cam: cam13 }, f).pos, () => [LX, 1.0, -1.72], 0.33, 14)); })();
const Bed13: React.FC<{ f: number; a: Act; cold?: number; warm?: number; full?: boolean }> = ({ f, a, cold = 0, warm = 1.15, full = true }) => { const hs = [behind(a, 1), behind(a, -1)], s = 0.02, t = tt(f); return (
  <Room f={f} sag={s} cold={cold} warm={warm} target={[-1.2, 0.7, -1.3]} size={2.4} sun={[0.14, 0.74, 0.62]}>
    <Stacks list={RICH()} on={onBed(s)} /><Bills paths={bedBills(s)} f={0} />{full ? <>
      <CashPile nx={2} nz={3} layers={14} scale={MK} position={[-0.34, RM.stand.h - 0.549, -1.5]} rotation={[0, 0.1, 0]} seed={3} /><CashPile nx={2} nz={3} layers={9} scale={MK} position={[-0.32, 0.001, -1.12]} rotation={[0, -0.12, 0]} seed={4} /><Bills paths={floorBills()} f={0} /><Bills paths={fall13()} f={f} />
      <Cat t={t} pose="lie" position={CATP} rotationY={14} look={[8, 14]} blink={0.62 + 0.38 * ss(-0.2, 0.6, S((f - CUT.s13) / 13))} color="#e2a052" patch="#a85f2c" /><PetDog t={t} pose="lie" position={DOGP} rotationY={-16} look={[-6, 20]} color="#c9a06a" patch="#6e4430" tail={2} /></> : null}
    {onHim(a).map((m, i) => <Bills key={i} paths={[() => { const p = new THREE.Vector3(), q = new THREE.Quaternion(), k = new THREE.Vector3(); m.decompose(p, q, k); const e = new THREE.Euler().setFromQuaternion(q); return { p: p.toArray() as V3, r: [e.x, e.y, e.z] }; }]} f={0} />)}
    <Man s={LAZY} a={a} hands={hs} ground={-50} shadow={false} /></Room>); };
const s13 = sh("13-best-day", CUT.s13, CUT.s14, LOOK, cam13,
  ({ f }) => { const a = act13(f), e = exprs(f, [[0, "relieved"], [CUT.s13 + 24, "smile"]]); return <Bed13 f={f} a={{ ...a, ...e }} />; }, { dof: { blur: 0.4, focus: [-1.2, 0.8, -1.5] } });

const COLD: GradeParams = (() => { const g = GRADES[LOOK]; return { ky: g.ky, sat: [g.sat[0] * 0.78, g.sat[1] * 0.7, g.sat[2] * 0.76], tintS: [g.tintS[0] + 0.02, g.tintS[1] - 0.006], tintM: [g.tintM[0] + 0.034, g.tintM[1] - 0.008], tintH: [g.tintH[0] + 0.006, g.tintH[1]], vig: [g.vig[0] + 0.14, g.vig[1]] }; })();
/** the lens in the space of the resting head: from the whole lower face to the lips alone */
const lips = (f: number, p: V3): V3 => new THREE.Vector3(...p).applyMatrix4(youMats(placed(HERO, act13(CUT.s14))).head).toArray() as V3;
const s14 = sh("14-lips", CUT.s14, CUT.s15, LOOK, [{ f: CUT.s14, cut: true, pos: (f: number) => lips(f, lerp3([0.12, 0.14, 1.12], [0.05, 0.1, 0.86], u01(f, CUT.s14, CUT.s15))), look: (f: number) => lips(f, lerp3([0.004, 0.13, 0.165], [0.004, 0.115, 0.165], u01(f, CUT.s14, CUT.s15))), fov: (f: number) => lerp(27, 25, u01(f, CUT.s14, CUT.s15)) }],
  ({ f }) => { const c = ss(W.until + 4, W.mean, f), a: Act = { ...act13(CUT.s14), t: tt(CUT.s14) + 0.35 * S((f - CUT.s14) / 24), ...exprs(f, [[0, "smile"], [W.until + 13, "chew"], [W.until + 27, "neutral"], [W.mean - 2, "worried"]]) }; return <Bed13 f={f} a={a} cold={c} warm={lerp(1.1, 0.3, c)} full={false} />; },
  { grade: (f: number) => ({ from: LOOK, to: COLD, t: ss(W.until + 4, W.mean, f) }), dof: { blur: 1.6, focus: (f: number) => lips(f, [0.004, 0.08, 0.17]) } });
void D2R; void handPose; void STACK;
export const shotsRoom = (): Shot[] => [s6, s7, s8, s9, s10, s11, s12, s13, s14];
