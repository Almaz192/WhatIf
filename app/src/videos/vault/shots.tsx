// What If 11 "Bank Vault": every shot (one set, the hero, the guard, the next one in line). Hard cuts; one smooth camera move per shot; pure functions of the frame.
import { getInputProps } from "remotion";
import React from "react";
import * as THREE from "three";
import type { Shot, ShotCtx } from "../../engine/Stage";
import { camQuat } from "../../engine/camera";
import type { IK, PoseDef, PoseInput } from "../../cast/rig";
import { youMats } from "../../cast/You";
import { HandC, HAND, gripStick, handPose, mixPose } from "../../world/usb/handC";
import { Act, Actor, placed, exprs, toP, handPoint, liveOn } from "../../world/death/actB";
import { V3, clamp01, even01, gl5, lerp, lerp3, ss } from "../../world/usb/kitB";
import { BAR, CASH, GOLD, GoldBar, POUCH, VaultSet } from "../../world/vault/vaultSet";
import { Bundles, bundleFall, clearOf, D2R, Gems, Glints, BIG, heap, Keep, MoneyBurst, mtx, Pouch, Stuffed } from "../../world/vault/props";
import { FH, fingers, Grounded, GuardKit, Handed, handM, Litter, Treads, withHands } from "../../world/vault/extras";
import { GUARD, HERO, NEXT } from "./cast";
import { CUT, clockAt, W } from "./timeline";
const TAU = Math.PI * 2, S = Math.sin;
type Ctx = ShotCtx;
const u01 = (f: number, a: number, b: number) => even01(clamp01((f - a) / (b - a)));
/** one smooth move over the shot */
const move = (from: number, to: number, a: V3, b: V3, la: V3, lb: V3, f0: number, f1 = f0) => [{ f: from, cut: true, pos: (f: number) => lerp3(a, b, u01(f, from, to)), look: (f: number) => lerp3(la, lb, u01(f, from, to)), fov: (f: number) => lerp(f0, f1, u01(f, from, to)) }] as Shot["cam"];
const yawTo = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]) / D2R;
const alarmAt = (f: number) => ss(W.ten - 2, W.ten + 8, f) * (1 - ss(W.line + 2, W.line + 12, f));
const Set: React.FC<{ f: number; alarm?: number; near?: number; taken?: number; gold?: number; lineK?: number }> = ({ f, ...o }) => <><VaultSet f={f} clock={clockAt(f)} alarm={alarmAt(f)} {...o} /><Litter /></>;
const Hero: React.FC<{ a: Act; k?: number; pk?: number; rip?: number; f: number; hands?: FH[]; knees?: boolean }> = ({ a: a0, k = 0, pk = 0, rip = 0, f, hands, knees }) => { const s = heroSpec(k, rip), a = hands ? withHands(s, a0, hands) : a0; return (<>
  {hands ? <Handed s={s} a={a0} hands={hands} /> : <Actor s={s} a={a} gain={1} tint={0.25} seed={8} />}<Grounded s={s} a={a} knees={knees} />
  {k > 0.02 || pk > 0.02 || rip > 0 ? <Stuffed m={youMats(placed(s, a)) as unknown as Record<string, THREE.Matrix4>} k={k} pk={pk} rip={rip} top={HERO.hoodie} jeans={HERO.jeans} f={f} /> : null}
</>); };
const heroSpec = (k: number, _rip = 0) => (k > 0.02 ? { ...HERO, muscle: 0.75 * ss(0, 1, k) } : HERO);
const Guard: React.FC<{ a: Act; hands?: FH[] }> = ({ a, hands }) => { const b = hands ? withHands(GUARD, a, hands) : a; return <>{hands ? <Handed s={GUARD} a={a} hands={hands} seed={4} /> : <Actor s={GUARD} a={a} gain={1} tint={0.25} seed={4} />}<GuardKit s={GUARD} a={b} /><Grounded s={GUARD} a={b} /></>; };
/** person space -> world */
const toW = (a: { position: V3; rotationY: number }, p: V3, k = 1): V3 => { const r = a.rotationY * D2R; return [a.position[0] + (p[0] * Math.cos(r) + p[2] * Math.sin(r)) * k, a.position[1] + p[1] * k, a.position[2] + (-p[0] * Math.sin(r) + p[2] * Math.cos(r)) * k]; };
const dirW = (a: { rotationY: number }, p: V3): V3 => toW({ position: [0, 0, 0], rotationY: a.rotationY }, p);

// ---------------------------------------------------------------- poses
const STAND: PoseDef = { hipL: [0, 0, 3], hipR: [0, 0, -3], spine: [1, 0, 0], shL: [2, 0, 7], elL: -14, shR: [2, 0, -7], elR: -14 };
const GUARD_IDLE: PoseDef = { hipL: [0, 0, 5], hipR: [0, 0, -5], spine: [-1, 0, 0], ikL: { hand: [0.07, 0.86, 0.2], pole: [0.7, 0.8, -0.2], rot: [0, -50, 0] }, ikR: { hand: [-0.05, 0.9, 0.215], pole: [-0.7, 0.8, -0.2], rot: [0, 50, 0] } };
const LEAP: PoseDef = { pelvis: [10, 0, 0], spine: [12, 0, 0], neck: [-4, 0, 0], head: [-12, 0, 0], hipL: [-82, 0, 5], knL: 22, ftL: -10, hipR: [42, 0, -4], knR: 48, ftR: 40, shL: [40, 0, 30], elL: -40, shR: [-95, 0, -24], elR: -30 };
const penguin = (t: number, arms = 1): PoseDef => {
  const p = (TAU * t) / 0.6, s = S(p);
  return { ground: true, root: [0.035 * s, 0, 0], pelvis: [-5, 12 * s, 11 * s], spine: [-6, -8 * s, -9 * s], neck: [4, 0, -2 * s], head: [4, -4 * s, 0], hipL: [-18 * s, 22, 15 - 8 * s], knL: 6 + 22 * Math.max(0, Math.cos(p)), ftL: -2, hipR: [18 * s, -22, -15 - 8 * s], knR: 6 + 22 * Math.max(0, -Math.cos(p)), ftR: -2, shL: [10 + 8 * s, 0, 50 * arms + 6 * s], elL: -16, haL: [0, 0, 24], shR: [10 - 8 * s, 0, -50 * arms + 6 * s], elR: -16, haR: [0, 0, -24] };
};
const squat = (y: number, lean = 22): PoseDef => ({ root: [0, y, -0.05], pelvis: [lean, 0, 0], spine: [lean * 0.35, 0, 0], neck: [-6, 0, 0], head: [-lean * 0.8, 0, 0], ikFL: { ankle: [0.2, 0.08, 0.03], pole: [0.5, 0.5, 1.2], yaw: 18 }, ikFR: { ankle: [-0.2, 0.08, 0.0], pole: [-0.5, 0.5, 1.2], yaw: 18 } });
const KNEEL: PoseDef = { root: [0, -0.4, 0], pelvis: [4, 0, 0], hipL: [-2, 0, 8], knL: 92, ftL: 60, hipR: [-2, 0, -8], knR: 92, ftR: 60, ground: true };
/** both hands hold the two ends of a bar whose centre is at c (person space) */
const hold2 = (c: V3, w = 0.16): { ikL: IK; ikR: IK } => ({ ikL: { hand: [c[0] + w, c[1], c[2] - 0.045], pole: [0.9, 0.5, -0.4], rot: [-70, 0, 12] }, ikR: { hand: [c[0] - w, c[1], c[2] - 0.045], pole: [-0.9, 0.5, -0.4], rot: [-70, 0, -12] } });
const HP: V3 = [0, -0.055, 0.015];
/** the bar between both hands (its long side from hand to hand); pitch = tipped toward the face */
const barHeld = (a: Act, k = 0, pitch = 0) => {
  const s = heroSpec(k), l = handPoint(s, a, 1, HP), r = handPoint(s, a, -1, HP), c = l.clone().add(r).multiplyScalar(0.5), x = l.clone().sub(r).normalize(), up = new THREE.Vector3(0, 1, 0), z = x.clone().cross(up).normalize(), y = z.clone().cross(x);
  const m = new THREE.Matrix4().makeBasis(x, y, z).multiply(new THREE.Matrix4().makeRotationX(pitch)); m.setPosition(c); return m.multiply(new THREE.Matrix4().makeTranslation(0, -BAR.h / 2, 0));
};
/** a bar in one fist: long side forward (person space), slightly nose-down */
const barFist = (a: Act, side: 1 | -1, k = 0, tip = 0.1, turn = 28) => mtx(handPoint(heroSpec(k), a, side, HP).add(new THREE.Vector3(0, -BAR.h / 2, 0)), [tip, (a.rotationY - side * turn) * D2R, side * -0.08], 1);
const fall = (f: number, f0: number, p: V3, v: V3, r: V3, w: V3, floor = 0.002): THREE.Matrix4 => {   // a dropped bar: ballistic, one small bounce, then it lies flat
  const t = Math.max(0, f - f0) / 30, T = (v[1] + Math.sqrt(v[1] * v[1] + 19.6 * (p[1] - floor))) / 9.8, q = Math.min(t, T), b = clamp01((t - T) / 0.2), k = 1 - ss(0.5, 1, q / T), sl = ss(0, 0.35, t - T) * 0.07;
  return mtx([p[0] + v[0] * (q + sl), t < T ? p[1] + v[1] * q - 4.9 * q * q : floor + 0.045 * 4 * b * (1 - b), p[2] + v[2] * (q + sl)], [(r[0] + w[0] * q) * k, r[1] + w[1] * q, (r[2] + w[2] * q) * k]);
};
const LINE_Z = 2.95, RIP = W.rips;
const DAY = { look: "day" as const, ink: false, bloom: 0.45 };
/** QA only: inputProps post.camSub moves the camera by a fraction of a frame while the scene stays (flicker check) */
const SUB = () => (getInputProps() as { post?: { camSub?: number } }).post?.camSub ?? 0;
const subCam = (c: Shot["cam"]): Shot["cam"] => { const d = SUB(); return d ? c.map((k) => ({ ...k, pos: typeof k.pos === "function" ? ((g) => (f: number) => g(f + d))(k.pos) : k.pos, look: typeof k.look === "function" ? ((g) => (f: number) => g(f + d))(k.look) : k.look, fov: typeof k.fov === "function" ? ((g) => (f: number) => g(f + d))(k.fov) : k.fov })) : c; };
const sh = (id: string, from: number, to: number, cam: Shot["cam"], scene: (c: Ctx) => React.ReactNode, o: Partial<Shot> = {}): Shot => ({ id, from, to, cam: subCam(cam), ...DAY, scene: scene as Shot["scene"], ...o });
const guardIdle = (f: number, p: V3 = [1.3, 0, 3.0], look: V3 = [0, 0, -1], e: Act["expr"] = "deadpan"): Act => ({ pose: liveOn(GUARD_IDLE, f, 0.5), t: f / 30, position: p, rotationY: yawTo(p, look), expr: e });

// ================================================================ s1, s2: the hook
const heroLine = (f: number, e: [number, Act["expr"]][], look: [number, number] = [0, 4]): Act => ({ pose: liveOn(STAND, f, 1), t: f / 30, position: [0.12, 0, LINE_Z], rotationY: 180, look, ...exprs(f, e as [number, NonNullable<Act["expr"]>][]) });
const CAM0 = { pos: [-0.55, 0.98, -6.1] as V3, look: [-0.06, 1.5, 3.7] as V3, fov: 48 };
const s1 = sh("1-hook", CUT.s1, CUT.s2, [{ f: 0, cut: true, pos: (f) => { const v = (gl5(-26, 62, f) - gl5(-26, 62, 0)) / (1 - gl5(-26, 62, 0)); return lerp3(CAM0.pos, [0.12, 1.0, -2.1], v); }, look: (f) => lerp3(CAM0.look, [0.04, 1.97, 3.7], (gl5(-26, 62, f) - gl5(-26, 62, 0)) / (1 - gl5(-26, 62, 0))), fov: (f) => lerp(CAM0.fov, 45, (gl5(-26, 62, f) - gl5(-26, 62, 0)) / (1 - gl5(-26, 62, 0))) }],
  ({ f }) => { const a: Act = { ...heroLine(f, [[0, "wonder"], [34, "gasp"]], [0, 2]), pose: liveOn({ ...STAND, head: [2, 10 * S(f / 12), 0], shL: [2, 0, 10 + 26 * ss(24, 40, f)], elL: -14 - 46 * ss(24, 40, f), shR: [2, 0, -10 - 26 * ss(24, 40, f)], elR: -14 - 46 * ss(24, 40, f) }, f, 1) }; return (<><Set f={f} /><Hero f={f} a={a} /><Guard a={guardIdle(f)} /><Pouch matrix={mtx(POUCH)} /></>); });
const s2 = sh("2-loot", CUT.s2, CUT.s3a, move(CUT.s2, CUT.s3a, [0.62, 0.86, 3.35], [0.42, 0.66, 2.55], [-0.12, 0.56, -2.4], [-0.1, 0.56, -2.4], 54, 50),
  ({ f }) => (<><Set f={f} /><Pouch matrix={mtx(POUCH)} /></>), { dof: { blur: 2, focus: [-0.4, 0.8, -3] } });
// ================================================================ s3: the rule
const POINT = handPose({ index: [3, 2, 5], middle: [0, 84, 96], ring: [-3, 86, 96], pinky: [-7, 88, 96], thumb: [0.078, 0.04, 0.0] });
const s3a = sh("3a-guard", CUT.s3a, CUT.s3b, move(CUT.s3a, CUT.s3b, [0.3, 1.5, 0.95], [0.38, 1.5, 1.12], [1.02, 1.36, 3.0], [1.02, 1.36, 3.0], 43),
  ({ f }) => { const p: V3 = [1.0, 0, 3.0], up = ss(W.rule - 14, W.rule - 3, f), a: Act = { ...guardIdle(f, p, [0.3, 0, 1.2]), ...exprs(f, [[0, "deadpan"], [W.rule - 8, "grim"]]) }, wag = 10 * S((f - W.rule) / 3.2) * ss(W.rule, W.rule + 5, f) * (1 - ss(W.rule + 18, W.rule + 26, f));
    const h: FH = { side: -1, wrist: toW(a, lerp3([-0.16, 0.95, 0.24], [-0.3, 1.36, 0.3], up), 1.03), dir: dirW(a, lerp3([0.5, -0.3, 0.6], [S(wag * D2R), 1, 0.06], up)), palm: dirW(a, lerp3([0.2, -0.8, -0.4], [0, 0, 1], up)), pose: mixPose(HAND.relaxed, POINT, up), pole: [-0.9, 0.3, -0.2], s: 1.2 };
    return (<><Set f={f} /><Guard a={a} hands={[h]} /></>); });
const creep = (f: number) => 2.78 - 0.16 * ss(CUT.s3b + 4, CUT.s3b + 14, f) - 0.14 * ss(W.yellow + 16, W.yellow + 26, f);
const s3b = sh("3b-line", CUT.s3b, CUT.s4, move(CUT.s3b, CUT.s4, [-1.15, 0.5, 0.95], [-0.75, 0.46, 0.82], [0.1, 0.24, 2.45], [0.14, 0.24, 2.45], 52),
  ({ f }) => { const z = creep(f), st1 = S(Math.PI * clamp01((f - CUT.s3b - 4) / 10)), st2 = S(Math.PI * clamp01((f - W.yellow - 16) / 10)), tap = Math.max(0, S((TAU * (f - W.yellow)) / 12)) * ss(W.yellow - 3, W.yellow, f) * (1 - ss(W.yellow + 22, W.yellow + 25, f)), G: V3 = [0.86, 0, 2.62];
    const g = guardIdle(f, G, [0.86, 0, 0]), q: PoseDef = { ...STAND, hipL: 0, hipR: 0, ikFL: { ankle: [0.1, 0.08 + 0.05 * st1 + 0.04 * st2, 0.02], yaw: 5 }, ikFR: { ankle: [-0.1, 0.08 + 0.03 * st2 + 0.02 * st1, -0.02], yaw: 5 } };
    return (<><Set f={f} near={0.03} lineK={ss(W.yellow - 4, W.yellow + 4, f) * (1 - ss(W.yellow + 30, W.yellow + 44, f))} /><Hero f={f} a={{ ...heroLine(f, [[0, "worried"]]), pose: liveOn(q, f, 1), position: [0.1, 0, z] }} /><Guard a={{ ...g, pose: liveOn({ ...GUARD_IDLE, hipL: 0, hipR: 0, ikFL: { ankle: [0.1, 0.08, 0.0], yaw: 8 }, ikFR: { ankle: [-0.09, 0.085 + 0.02 * tap, 0.2], yaw: 4, toe: -16 * tap } }, f, 0.5) }} /><Pouch matrix={mtx(POUCH)} /></>); });
// ================================================================ s4: GO, over the pouch
const READY: PoseDef = { root: [0, -0.16, 0], pelvis: [22, 0, 0], spine: [20, 0, 0], neck: [-10, 0, 0], head: [-22, 0, 0], ikFL: { ankle: [0.1, 0.08, 0.2], yaw: 4 }, ikFR: { ankle: [-0.1, 0.12, -0.24], toe: 24, yaw: 4 }, shL: [30, 0, 14], elL: -70, shR: [-50, 0, -14], elR: -80 };
const TK = 283, LD = 305, GO = W.go + 3;
const leapA = (f: number): Act => {
  const z = f < GO ? 2.62 : f < TK ? lerp(2.62, 1.95, ((f - GO) / (TK - GO)) ** 1.5) : f < LD ? lerp(1.95, 0.42, (f - TK) / (LD - TK)) : 0.42 - ((f - LD) / 30) * 3.1;
  const air = clamp01((f - TK) / (LD - TK)), y = f > TK && f < LD ? 0.5 * 4 * air * (1 - air) : 0, w = ss(TK - 4, TK + 5, f) * (1 - ss(LD - 5, LD + 2, f)), go = ss(GO - 2, GO + 5, f), t = (f - GO) / 30;
  return { pose: [{ pose: READY }, { pose: "run", w: go, t: t * 1.05 + 0.1 }, { pose: LEAP, w }], t, position: [0.12, y, z], rotationY: 180, ...exprs(f, [[0, "determined"], [GO, "shout"], [TK + 4, "wonder"]]) };
};
const s4 = sh("4-go", CUT.s4, CUT.s5, move(CUT.s4, CUT.s5, [-0.95, 0.56, -0.75], [-1.05, 0.66, -2.1], [0.06, 1.12, 2.4], [0.0, 1.08, 1.2], 56),
  ({ f }) => (<><Set f={f} near={0.04} /><Hero f={f} a={leapA(f)} /><Treads s={HERO} a={leapA(f)} /><Guard a={guardIdle(f)} /><Pouch matrix={mtx(POUCH)} /></>));
// ================================================================ s5: to the gold
const runGold = (f: number): Act => {
  const stop = 352, z0 = -1.0, z1 = -4.02, v = 3.1 / 30, zr = z0 - (f - CUT.s5) * v, u = ss(stop - 8, stop + 2, f), z = Math.max(z1, zr);
  return { pose: [{ pose: "run", t: (f - CUT.s5) / 30 }, { pose: "amazed", w: u * 0.8 }, { pose: STAND, w: u * 0.5 }], t: 0, position: [-0.5, 0, z], rotationY: 180, look: [0, 8 * u], ...exprs(f, [[0, "determined"], [stop, "wonder"]]) };
};
const s5 = sh("5-gold", CUT.s5, CUT.s6a, move(CUT.s5, CUT.s6a, [-1.55, 1.2, -6.2], [-1.4, 1.24, -6.1], [-0.72, 1.06, -3.4], [-0.7, 1.1, -3.6], 50, 47),
  ({ f }) => (<><Set f={f} near={0.04} /><Hero f={f} a={runGold(f)} /><Guard a={guardIdle(f)} /><Pouch matrix={mtx(POUCH)} /></>));
// ================================================================ s6: one bar
const HX = -0.5, HZ = -4.06;
const liftA = (f: number): Act => {
  const bend = ss(CUT.s6a - 14, CUT.s6a + 2, f) * (1 - ss(W.weighs + 4, W.twenty7 + 22, f)), up = ss(W.weighs + 4, W.twenty7 + 22, f), dip = 0.05 * S((f - W.twenty7) / 3.4) * ss(W.twenty7, W.twenty7 + 6, f) * (1 - ss(W.twenty7 + 18, W.twenty7 + 30, f));
  const b: PoseDef = { root: [0, -0.1 * bend - 0.03 * up, -0.08 * bend - 0.04 * up], pelvis: [lerp(2, 34, bend) - 5 * up, 0, 0], spine: [lerp(2, 30, bend) - 7 * up, 0, 0], neck: [-4, 0, 0], head: [lerp(6, -20, bend), 0, 0], ikFL: { ankle: [0.14, 0.08, 0.0], yaw: 10 }, ikFR: { ankle: [-0.14, 0.08, 0], yaw: 10 }, ...hold2(lerp3([0, 0.5, 0.6], [0, 0.98 + dip, 0.3], up)) };
  return { pose: b, t: f / 30, position: [HX, 0, HZ], rotationY: 180, ...exprs(f, [[0, "determined"], [W.weighs + 4, "strain"]]) };
};
const s6a = sh("6a-heavy", CUT.s6a, CUT.s6b, move(CUT.s6a, CUT.s6b, [0.62, 1.22, -6.0], [0.42, 1.28, -5.98], [-0.48, 0.95, -4.2], [-0.48, 1.22, -4.2], 52, 50),
  ({ f }) => { const a = liftA(f); return (<><Set f={f} near={0.04} /><Hero f={f} a={a} /><GoldBar matrix={barHeld(a)} /></>); });
const admireA = (f: number): Act => {
  const u = ss(CUT.s6b - 10, CUT.s6b + 14, f);
  return { pose: liveOn({ root: [0, -0.03, -0.03], pelvis: [-3, 0, 0], spine: [-5, 0, 0], neck: [0, 0, 0], head: [4, 0, 3], ikFL: { ankle: [0.14, 0.08, 0.0], yaw: 10 }, ikFR: { ankle: [-0.14, 0.08, 0], yaw: 10 }, ...hold2(lerp3([0, 1.0, 0.3], [0, 1.13, 0.3], u)) }, f, 0.8), t: f / 30, position: [HX, 0, HZ], rotationY: 180, look: [0, -10], ...exprs(f, [[0, "strain"], [W.million - 8, "curious"], [W.million, "gasp"]]) };
};
const s6b = sh("6b-million", CUT.s6b, CUT.s7, move(CUT.s6b, CUT.s7, [0.12, 1.5, -5.62], [0.02, 1.52, -5.46], [-0.49, 1.47, -4.2], [-0.49, 1.48, -4.2], 41, 39),
  ({ f }) => { const a = admireA(f); return (<><Set f={f} near={0.04} /><Hero f={f} a={a} /><GoldBar matrix={barHeld(a, 0, -0.75)} /></>); }, { dof: { blur: 3, focus: [-0.5, 1.3, -4.3] } });
// ================================================================ s7, s8: five bars
const P7: V3 = [0.5, 0, -3.35];
const CR = 0.235;                                  // the stack's distance in front of the pelvis
const PUT = [-99, -99, CUT.s7 + 6, CUT.s7 + 16, CUT.s7 + 27];            // when each bar lands on the stack
const loadY = (f: number) => { const tr = ss(W.cant - 4, W.up, f) * (1 - ss(W.up + 2, W.up + 12, f)); let d = 0; for (const p of PUT.slice(2)) if (f > p) d += 0.06 * Math.exp(-(f - p) / 5) * S(Math.min(Math.PI, (f - p) / 2.2)) + 0.026 * ss(0, 5, f - p); return -0.32 - d + tr * (0.12 + 0.016 * S(f / 2.3)); };
const DROP = [W.three - 2, W.three + 1, W.three + 4];
const loadA = (f: number): Act => {
  const up = ss(W.three + 4, W.three + 16, f), y = lerp(loadY(f), -0.03, up), q = squat(y, lerp(16, 4, up)), shake = ss(W.cant, W.cant + 12, f) * (1 - ss(W.up + 4, W.up + 14, f));
  const R: V3 = [-0.11, 0.86 + y, CR - 0.02], i = PUT.findIndex((p) => f <= p), n = i < 0 ? 4 : i, p1 = PUT[n], p0 = n > 2 ? PUT[n - 1] : CUT.s7 - 5, u = clamp01((f - p0) / (p1 - p0)), side: V3 = [-0.4, 1.0 + y, 0.34], top: V3 = [-0.14, 0.94 + y + n * 0.062, CR], hi: V3 = [-0.3, 1.36 + y, 0.36];
  const path = u < 0.45 ? lerp3(n > 2 ? [-0.14, 0.94 + y + (n - 1) * 0.062, CR] : side, side, ss(0, 0.45, u)) : u < 0.75 ? lerp3(side, hi, ss(0.45, 0.75, u)) : lerp3(hi, top, ss(0.75, 1, u)), out = ss(PUT[4] + 2, PUT[4] + 12, f);
  const lh: IK = { hand: [0.12, 0.86 + y, CR - 0.02], pole: [0.9, 0.5, -0.2], rot: [-80, -20, 0] }, rh: IK = { hand: f > PUT[4] ? lerp3(top, R, out) : path, pole: [-0.9, 0.5, -0.2], rot: [-80, 20, 0] };
  return { pose: { ...q, root: [0.007 * shake * S(f / 1.5), y, -0.05], spine: [(q.spine as V3)[0], 0, 2.5 * shake * S(f / 4.2)], ikL: lh, ikR: rh }, t: f / 30, position: P7, rotationY: 0, ...exprs(f, [[0, "determined"], [PUT[3] + 1, "curious"], [PUT[4] + 3, "smirk"], [W.cant - 4, "strain"], [W.up + 4, "panic"], [W.drop3 + 2, "grim"], [W.three + 12, "worried"]]) };
};
const stackBars = (f: number): THREE.Matrix4[] => {
  const a = loadA(f), l = handPoint(HERO, a, 1, HP), z = P7[2] + CR + 0.06, y0 = l.y + 0.035, out: THREE.Matrix4[] = [], up = ss(W.three + 4, W.three + 16, f);
  for (let i = 0; i < 5; i++) {
    const sw = ss(W.cant, W.cant + 12, f) * (1 - ss(W.three - 8, W.three - 2, f)), p: V3 = [P7[0] + (i % 2 ? 0.008 : -0.008) + sw * 0.0065 * i * S(f / 4.2 - i * 0.35), y0 + i * 0.0615, z], r: V3 = [0, (i % 2 ? 1 : -1) * 0.03 + sw * 0.02 * i * S(f / 5), -sw * 0.012 * i * S(f / 4.2 - i * 0.35)];
    if (f < PUT[i]) { const p0 = i > 2 ? PUT[i - 1] : CUT.s7 - 5; if ((f - p0) / (PUT[i] - p0) > 0.42) { const h = handPoint(HERO, a, -1, HP), q = ss(PUT[i] - 4, PUT[i], f); out.push(mtx([lerp(h.x + 0.12, p[0], q), lerp(h.y - 0.02, p[1], q), lerp(h.z, p[2], q)], [0, 0, -0.16 * (1 - q)])); } continue; }
    const d = i === 4 ? 0 : i === 3 ? 1 : i === 2 ? 2 : -1;
    if (d >= 0 && f > DROP[d]) { const a0 = loadA(DROP[d]), y1 = handPoint(HERO, a0, 1, HP).y + 0.035 + i * 0.0615; out.push(fall(f, DROP[d], [p[0], y1, z], [[0.35, 0.7, 1.0], [-0.75, 0.6, 1.2], [0.05, 0.5, 1.75]][d] as V3, r, [[7, 1, 3], [6, -2, -4], [8, 0.5, 1]][d] as V3)); } else out.push(mtx(p, r));
  }
  void up; return out;
};
const s7 = sh("7-five", CUT.s7, CUT.s8, move(CUT.s7, CUT.s8, [0.1, 1.06, -1.05], [0.2, 0.98, -1.3], [0.5, 0.84, -3.2], [0.5, 0.82, -3.2], 42, 38),
  ({ f }) => (<><Set f={f} taken={5} /><Hero f={f} a={loadA(f)} />{stackBars(f).map((m, i) => <GoldBar key={i} matrix={m} />)}</>));
const s8 = sh("8-drop", CUT.s8, CUT.s9, move(CUT.s8, CUT.s9, [0.62, 0.42, -1.1], [0.6, 0.46, -0.85], [0.38, 1.42, -3.6], [0.4, 1.4, -3.6], 64),
  ({ f }) => (<><Set f={f} taken={5} near={0.03} /><Hero f={f} a={loadA(f)} />{stackBars(f).map((m, i) => <GoldBar key={i} matrix={m} />)}</>));
// ================================================================ s9, s10: the cash
const P9: V3 = [1.12, 0, -1.75];
const seeA = (f: number): Act => {
  const t = ss(W.cash - 14, W.cash - 2, f), q = ss(W.cash - 4, W.cash + 10, f);
  return { pose: liveOn({ ...STAND, spine: [1 - 4 * q, 24 * t, 0], neck: [0, 18 * t, 0], head: [0, 20 * t, 0], shL: [4, 0, 12 + 10 * q], elL: -22, shR: [4, 0, -12 - 10 * q], elR: -22 }, f, 0.8), t: f / 30, position: [1.0, 0, -1.9], rotationY: 8, look: [10 * t, -4 * t], ...exprs(f, [[0, "worried"], [W.cash - 12, "curious"], [W.cash - 1, "wonder"], [W.cash + 10, "laugh"]]) };
};
const s9 = sh("9-cash", CUT.s9, CUT.s10, move(CUT.s9, CUT.s10, [1.95, 1.6, 0.75], [1.85, 1.5, 0.5], [1.34, 1.34, -1.8], [1.32, 1.36, -1.8], 52, 49),
  ({ f }) => { const a = seeA(f); return (<><Set f={f} taken={5} /><Hero f={f} a={a} /><GoldBar matrix={barFist(a, 1, 0, 0.1, 55)} /><GoldBar matrix={barFist(a, -1, 0, 0.1, 55)} /></>); });
const stuffK = (f: number) => clamp01((f - W.hoodie + 10) / 26), pantsK = (f: number) => clamp01((f - W.pants + 12) / 24);
const GR = gripStick({ roll: 1, lean: 12, open: 0.1, size: [0.21, 0.09, 0.029], along: -0.06 }), GRO = gripStick({ roll: 1, lean: 12, open: 1, size: [0.21, 0.09, 0.029] }).pose;
const phL = (c: number) => { const u = c - Math.floor(c); return u < 0.5 ? ss(0, 0.5, u) : 1 - ss(0.5, 1, u); };      // 0 at the pile, 1 at the clothes
const stuffA = (f: number): Act => {
  const c = (f - CUT.s10) / 11, l = phL(c);
  return { pose: { ground: true, pelvis: [3, 10 * (1 - l), 0], spine: [5 - 6 * stuffK(f), 12 * (1 - l) - 4, -5 * (1 - l)], neck: [4, 0, 0], head: [8, 10 * (1 - l) - 4, 3 * S(c * TAU)], hipL: [-6, 0, 10], hipR: [-2, 0, -10], knL: 14, knR: 10, ftL: -8, ftR: -8 }, t: f / 30, position: P9, rotationY: 14, look: [8 * (1 - l), -6], ...exprs(f, [[0, "laugh"], [W.hoodie - 8, "determined"], [W.pants - 8, "strain"], [W.pants + 10, "smirk"]]) };
};
const stuffHands = (f: number): { hands: FH[]; held: THREE.Matrix4[] } => {
  const a = stuffA(f), c = (f - CUT.s10) / 11, pants = ss(W.pants - 14, W.pants - 5, f), done = ss(CUT.s11 - 11, CUT.s11 - 3, f), kz = 0.05 * stuffK(f), hands: FH[] = [], held: THREE.Matrix4[] = [];
  for (const side of [1, -1] as const) {
    const cc = c + (side < 0 ? 0.5 : 0), l = phL(cc), u = cc - Math.floor(cc), full = u < 0.47 && done < 0.1;
    const pile: V3 = side > 0 ? [0.6, 1.04, 0.3] : [-0.46, 1.06, 0.42], coat: V3 = lerp3([side * 0.22, 1.2, 0.42 + kz], [side * 0.24, 0.98, 0.4 + kz], pants), w = lerp3(lerp3(pile, coat, l), [side * 0.46, 0.96, 0.16], done);
    const d = lerp3(lerp3(side > 0 ? [0.8, -0.35, 0.4] : [0.1, -0.2, 0.9], lerp3([-side * 0.62, -0.2, -0.75], [-side * 0.3, -0.85, -0.5], pants), l), [side * 0.25, -0.95, 0.1], done), pm = lerp3(lerp3([0, -1, 0], [-side * 0.5, 0.15, 0.5], l), [-side, 0, 0], done);
    const h: FH = { side, wrist: toW(a, w), dir: dirW(a, d), palm: dirW(a, pm), pose: full ? GR.pose : mixPose(GRO, HAND.relaxed, done), pole: [side * 0.95, 0.75, -0.1], s: 1.2 }; hands.push(h);
    if (full) { const m = side > 0 ? new THREE.Matrix4().makeScale(1, 1, -1).multiply(GR.stick).multiply(new THREE.Matrix4().makeScale(1, 1, -1)) : GR.stick; held.push(handM(h).multiply(m).multiply(new THREE.Matrix4().makeScale(0.84, 0.84, 0.84)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0, -0.017, 0))); }
  }
  return { hands, held };
};
const s10 = sh("10-stuff", CUT.s10, CUT.s11, move(CUT.s10, CUT.s11, [0.62, 1.78, 0.95], [0.74, 1.72, 0.72], [1.22, 0.98, -1.75], [1.2, 0.96, -1.75], 44),
  ({ f }) => { const a = stuffA(f), k = stuffK(f), q = stuffHands(f); return (<><Set f={f} taken={5} /><Hero f={f} a={a} k={k} pk={pantsK(f)} hands={q.hands} /><Bundles list={q.held} /><GoldBar matrix={mtx([0.62, 0.002, -1.2], [0, 0.5, 0])} /><GoldBar matrix={mtx([0.92, 0.002, -1.02], [0, -0.25, 0])} /></>); });
// ================================================================ s11, s12: the penguin, the rip
const pengA = (f: number): Act => {
  const z = f < CUT.s12a ? lerp(-1.9, -0.5, (f - CUT.s11) / (CUT.s12a - CUT.s11)) : lerp(-0.5, 0.45, clamp01((f - CUT.s12a) / (CUT.s12b - CUT.s12a)));
  return { pose: (t) => penguin(t), t: (f - CUT.s11) / 30, position: [0.35, 0, z], rotationY: 0, ...exprs(f, [[0, "determined"], [W.penguin - 8, "strain"], [W.ten + 6, "panic"]]) } as Act;
};
const LOST = [CUT.s11 + 6, CUT.s11 + 15, CUT.s11 + 24, CUT.s11 + 33, CUT.s11 + 41];
const lost = (f: number) => LOST.flatMap((t0, i) => { const z = pengA(t0).position[2]; return bundleFall((f - t0) / 30 + 0.1, [0.35 + (i % 2 ? 0.22 : -0.24), 0.82, z + 0.05], 1, 31 + i, 0.5); });
const s11 = sh("11-penguin", CUT.s11, CUT.s12a, move(CUT.s11, CUT.s12a, [-1.45, 0.92, 0.0], [-1.42, 0.92, 1.12], [0.4, 0.86, -1.75], [0.42, 0.88, -0.62], 47),
  ({ f }) => { const a = pengA(f); return (<><Set f={f} taken={5} /><Hero f={f} a={a} k={1} pk={1} /><GoldBar matrix={barFist(a, 1, 1)} /><GoldBar matrix={barFist(a, -1, 1)} /><Bundles list={lost(f)} /></>); });
const s12a = sh("12a-ten", CUT.s12a, CUT.s12b, move(CUT.s12a, CUT.s12b, [1.45, 0.95, 1.75], [1.5, 1.0, 2.6], [0.52, 1.55, -0.5], [0.62, 1.55, 0.35], 60),
  ({ f }) => { const a = pengA(f); return (<><Set f={f} taken={5} /><Hero f={f} a={a} k={1} pk={1} /><GoldBar matrix={barFist(a, 1, 1)} /><GoldBar matrix={barFist(a, -1, 1)} /></>); });
const P12: V3 = [0.35, 0, 0.5];
const ripK = (f: number) => ss(RIP - 1, RIP + 4, f), sackK = (f: number) => (f < CUT.s12c ? 1 + 0.04 * S(f / 2) * ss(RIP - 12, RIP, f) * (1 - ripK(f)) : 1 - ss(CUT.s12c, CUT.s12c + 22, f));
const ripA = (f: number): Act => {
  const o = ss(RIP - 2, RIP + 5, f), w = ss(CUT.s12c - 2, CUT.s12c + 8, f);
  return { pose: [{ pose: { ground: true, hipL: [-4, 12, 12], hipR: [-4, -12, -12], knL: 8, knR: 8, ftL: -4, ftR: -4, pelvis: [-4, 0, 0], spine: [-4 - 6 * o, 0, 0], neck: [8, 0, 0], head: [14 - 6 * o, 0, 4 * S(f / 9)], shL: [0, 0, 50 + 16 * o], elL: -20, shR: [0, 0, -50 - 16 * o], elR: -20 } }, { pose: { ground: true, hipL: [-6, 10, 10], hipR: [-6, -10, -10], knL: 16, knR: 16, ftL: -10, ftR: -10, pelvis: [2, 0, 0], spine: [-8, 0, 0], neck: [-6, 0, 0], head: [-14, 10 * S(f / 11), 0], shL: [-30, 0, 62], elL: -50, shR: [-30, 0, -62], elR: -50 }, w }], t: f / 30, position: P12, rotationY: 0, look: [0, f < CUT.s12c ? -14 : 8], ...exprs(f, [[0, "strain"], [RIP - 3, "gasp"], [RIP + 9, "shock"], [CUT.s12c + 14, "ohno"]]) };
};
const BAT: V3 = [P12[0], 1.0, P12[2] + 0.28];
const Money: React.FC<{ f: number; keep?: Keep }> = ({ f, keep = [] }) => (<><MoneyBurst t={(f - RIP) / 30} at={BAT} keep={keep} /><Bundles list={[...bundleFall((f - RIP) / 30, BAT, 10, 5, 0.8), ...bundleFall((f - CUT.s12c) / 30, BAT, 22, 9, 1.35)].map((m) => { if (!keep.length) return m; const p = new THREE.Vector3().setFromMatrixPosition(m); return p.y < 0.06 ? m : m.clone().setPosition(...clearOf([p.x, p.y, p.z], keep)); })} /></>);
const faceKeep = (eye: V3, a: Act, r = 0.27): Keep => { const p = new THREE.Vector3(0, 0.17, 0.16).applyMatrix4(youMats(placed(HERO, a)).head); return [{ eye, p: [p.x, p.y, p.z], r }]; };
const LED_DOOR: V3 = [0, 2.58, 3.66], LED_BACK: V3 = [0, 3.08, -6.38];
const camP = (a: V3, b: V3, from: number, to: number) => (f: number) => lerp3(a, b, u01(f, from, to));
const C12b: [V3, V3] = [[-1.0, 1.2, 2.45], [-0.86, 1.2, 2.2]], C12c: [V3, V3] = [[-0.3, 1.0, 3.0], [-0.25, 1.1, 3.6]];
const s12b = sh("12b-rip", CUT.s12b, CUT.s12c, move(CUT.s12b, CUT.s12c, ...C12b, [0.35, 1.14, 0.55], [0.35, 1.16, 0.55], 37, 35),
  ({ f }) => { const a = ripA(f); return (<><Set f={f} taken={5} /><Hero f={f} a={a} k={sackK(f)} pk={1} rip={ripK(f)} /><GoldBar matrix={barFist(a, 1, 1)} /><GoldBar matrix={barFist(a, -1, 1)} /><Money f={f} keep={faceKeep(camP(...C12b, CUT.s12b, CUT.s12c)(f), a, 0.3)} /></>); });
const s12c = sh("12c-money", CUT.s12c, CUT.s13, move(CUT.s12c, CUT.s13, ...C12c, [0.08, 1.36, 0.4], [0.1, 1.5, 0.4], 60),
  ({ f }) => { const a = ripA(f), k = sackK(f), eye = camP(...C12c, CUT.s12c, CUT.s13)(f); return (<><Set f={f} taken={5} /><Hero f={f} a={a} k={k} pk={1} rip={1} /><GoldBar matrix={barFist(a, 1, k)} /><GoldBar matrix={barFist(a, -1, k)} /><Money f={f} keep={[...faceKeep(eye, a, 0.25), { eye, p: LED_BACK, r: 1.0 }]} /><Pouch matrix={mtx(POUCH)} /></>); });
// ================================================================ s13, s14: three, two, the dive
const C13: [V3, V3] = [[0.1, 1.3, -0.95], [0.14, 1.4, -0.35]];
const countA = (f: number): { a: Act; h: FH } => {
  const a: Act = { ...guardIdle(f, [0.46, 0, 2.7], [0.1, 0, -0.8]), look: [0, -2], ...exprs(f, [[0, "grim"], [W.c3, "talk"], [W.c3 + 9, "eyebrow"], [W.c2, "talk"], [W.c2 + 8, "smirk"]]) }, pop = 0.04 * (Math.exp(-Math.max(0, f - W.c3) / 4) * ss(W.c3 - 3, W.c3, f) + Math.exp(-Math.max(0, f - W.c2) / 4) * ss(W.c2 - 3, W.c2, f));
  return { a, h: { side: -1, wrist: toW(a, [-0.33, 1.34 + pop, 0.3 + pop], 1.03), dir: dirW(a, [-0.1, 1, 0.04]), palm: dirW(a, [0.05, 0, 1]), pose: mixPose(fingers(3), fingers(2), ss(W.c2 - 5, W.c2, f)), pole: [-0.9, 0.3, -0.2], s: 1.35 } };
};
const s13 = sh("13-clock", CUT.s13, CUT.s14a, move(CUT.s13, CUT.s14a, ...C13, [0.24, 1.82, 3.3], [0.26, 1.82, 3.3], 58, 54),
  ({ f }) => { const { a, h } = countA(f), eye = camP(...C13, CUT.s13, CUT.s14a)(f), red = 0.25 + 0.45 * ss(W.c3 - 2, W.c3 + 2, f) + 0.5 * ss(W.c2 - 2, W.c2 + 2, f); return (<><Set f={f} taken={5} alarm={red} /><Guard a={a} hands={[h]} /><Money f={f} keep={[{ eye, p: LED_DOOR, r: 0.82 }, { eye, p: [a.position[0], 1.6, 2.75], r: 0.34 }, { eye, p: h.wrist, r: 0.26 }]} /><Pouch matrix={mtx(POUCH)} /></>); });
const hugBar = (f: number, w = 1) => hold2([0, 1.12 + 0.01 * S(f / 3), 0.26], 0.15 * w);
const lookM = (f: number) => ss(CUT.s14a - 4, CUT.s14a + 3, f) * (1 - ss(W.drop2 + 4, W.drop2 + 10, f)), lookC = (f: number) => ss(W.drop2 + 4, W.drop2 + 10, f) * (1 - ss(W.every + 2, W.every + 8, f));
const dropA = (f: number): Act => {
  const open = ss(W.drop2 - 8, W.drop2 - 1, f) * (1 - ss(W.every + 3, W.every + 10, f)), run = ss(W.every + 6, W.every + 13, f), z = 0.5 + Math.max(0, f - (W.every + 8)) ** 1.35 * 0.016;
  const body: PoseDef = { ground: true, hipL: [-6, 10, 9], hipR: [-6, -10, -9], knL: 12, knR: 12, ftL: -6, ftR: -6, spine: [4, 8 * lookM(f), 0], neck: [0, 10 * lookM(f), 0], head: [-4 + 12 * lookM(f) - 8 * lookC(f), 18 * lookM(f), 0], ikL: { hand: lerp3([0.3, 0.95, 0.16], [0.52, 1.0, 0.1], open), rot: [0, 0, 30 * open] }, ikR: { hand: lerp3([-0.3, 0.95, 0.16], [-0.52, 1.0, 0.1], open), rot: [0, 0, -30 * open] } };
  const hug: PoseDef = { ...hugBar(f) }, t = (f - W.every - 4) / 30;
  return { pose: [{ pose: body }, { pose: (q: number) => ({ ...(runPose(q)), ...hug }), w: run, t }], t, position: [0.28, 0, z], rotationY: 0, ...exprs(f, [[0, "ohno"], [W.drop2 + 6, "shock"], [W.every + 1, "determined"], [W.every + 12, "shout"]]) };
};
const runPose = (t: number): PoseDef => { const p = (TAU * t) / 0.6, s = S(p), c = Math.cos(p); return { root: [0, -0.07 + 0.045 * Math.abs(s) ** 0.7, 0], pelvis: [10, 7 * s, 0], spine: [12, -7 * s, 0], neck: [-4, 0, 0], head: [-14, 0, 0], hipL: [-40 * s - 10, 0, 3], knL: 18 + 92 * Math.max(0, c) ** 1.4 + 22 * Math.max(0, -c) ** 2, ftL: 4, hipR: [40 * s - 10, 0, -3], knR: 18 + 92 * Math.max(0, -c) ** 1.4 + 22 * Math.max(0, c) ** 2, ftR: 4 }; };
const s14a = sh("14a-drop", CUT.s14a, CUT.s14b, move(CUT.s14a, CUT.s14b, [-0.3, 0.92, 2.95], [-0.26, 0.98, 3.35], [0.15, 1.0, 0.5], [0.15, 1.04, 0.8], 50),
  ({ f }) => { const a = dropA(f), a0 = dropA(W.drop2), lp = handPoint(HERO, a0, 1, HP), run = ss(W.every + 2, W.every + 10, f), pk = 1 - ss(W.drop2, W.every + 6, f), one = barFist(a, -1, 0), two = barHeld(a);
    const p = new THREE.Vector3().setFromMatrixPosition(one).lerp(new THREE.Vector3().setFromMatrixPosition(two), run), q = new THREE.Quaternion().setFromRotationMatrix(one).slerp(new THREE.Quaternion().setFromRotationMatrix(two), run);
    return (<><Set f={f} taken={5} /><Hero f={f} a={a} pk={pk} rip={1} /><GoldBar matrix={new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1))} />{f <= W.drop2 ? <GoldBar matrix={barFist(a, 1, 0)} /> : <GoldBar matrix={fall(f, W.drop2, [lp.x, lp.y - 0.03, lp.z], [0.35, 0.25, 0.3], [0.15, 1.7, 0], [1, 0.6, 2])} />}
      <Money f={f} keep={[{ eye: camP([-0.3, 0.92, 2.95], [-0.26, 0.98, 3.35], CUT.s14a, CUT.s14b)(f), p: LED_BACK, r: 1.0 }, ...faceKeep(camP([-0.3, 0.92, 2.95], [-0.26, 0.98, 3.35], CUT.s14a, CUT.s14b)(f), dropA(f), 0.24)]} /><Bundles list={bundleFall((f - W.drop2) / 30, [0.28, 0.75, 0.5], 12, 21, 0.9)} /><Pouch matrix={mtx(POUCH)} /></>); });
const DIVE: PoseDef = { root: [0, -0.5, -0.25], pelvis: [80, 0, 0], spine: [2, 0, 0], neck: [-26, 0, 0], head: [-44, 0, 0], hipL: [2, 0, 6], knL: 20, ftL: 42, hipR: [12, 0, -6], knR: 34, ftR: 42, ikL: { hand: [0.14, 0.4, 0.88], pole: [0.9, 0.1, 0.4], rot: [-80, 0, 0] }, ikR: { hand: [-0.14, 0.4, 0.88], pole: [-0.9, 0.1, 0.4], rot: [-80, 0, 0] } };
const SLIDE: PoseDef = { root: [0, -0.725, -0.25], pelvis: [88, 0, 0], spine: [-10, 0, 0], neck: [-18, 0, 0], head: [-30, 0, 0], hipL: [0, 0, 8], knL: 10, ftL: 60, hipR: [0, 0, -8], knR: 26, ftR: 60, ikL: { hand: [0.15, 0.075, 0.9], pole: [0.9, 0.3, 0.4], rot: [-85, 0, 0] }, ikR: { hand: [-0.15, 0.075, 0.9], pole: [-0.9, 0.3, 0.4], rot: [-85, 0, 0] } };
const LAND = CUT.s15a + 4;
const diveA = (f: number): Act => {
  const a = CUT.s14b, u = clamp01((f - a) / (LAND - a)), z = f < LAND ? lerp(0.42, 1.18, u) : 1.18 + 0.8 * (1 - Math.exp(-(f - LAND) / 13)), up = ss(a - 2, a + 12, f), dn = ss(LAND - 9, LAND, f);
  const RUNW: PoseDef = { ...runPose(0.12), ...hugBar(f) };
  return { pose: [{ pose: RUNW }, { pose: DIVE, w: up }, { pose: SLIDE, w: dn }], t: 0, position: [0.12, 0.36 * 4 * u * (1 - u) * (u < 1 ? 1 : 0), z], rotationY: 0, ...exprs(f, [[0, "shout"], [LAND, "strain"]]) };
};
const C14b: [V3, V3] = [[1.95, 0.82, 3.0], [1.8, 0.72, 3.25]];
const s14b = sh("14b-dive", CUT.s14b, CUT.s15a, move(CUT.s14b, CUT.s15a, ...C14b, [0.14, 0.72, 0.95], [0.12, 0.6, 1.3], 54),
  ({ f, cam }) => { const a = diveA(f), m = barHeld(a), eye = camP(...C14b, CUT.s14b, CUT.s15a)(f), b = new THREE.Vector3().setFromMatrixPosition(m); return (<><Set f={f} taken={5} alarm={0.8} /><Hero f={f} a={a} rip={1} /><GoldBar matrix={m} /><Glints f={f} q={camQuat(cam)} s={0.26} pts={[[b.x - 0.1, b.y + 0.05, b.z + 0.04], [b.x + 0.12, b.y + 0.05, b.z + 0.03]]} /><Money f={f} keep={[...faceKeep(eye, a, 0.26), { eye, p: [b.x, b.y, b.z], r: 0.28 }]} /><Pouch matrix={mtx(POUCH)} /></>); });
// ================================================================ s15: across; a millionaire
const s15a = sh("15a-cross", CUT.s15a, CUT.s15b, move(CUT.s15a, CUT.s15b, [-0.72, 0.3, 3.1], [-0.62, 0.28, 3.2], [-0.08, 0.19, 2.2], [-0.03, 0.18, 2.32], 47),
  ({ f }) => { const a = diveA(f); return (<><Set f={f} taken={5} near={0.03} lineK={ss(W.crosses + 4, W.crosses + 9, f) * (1 - 0.6 * ss(W.crosses + 12, CUT.s15b, f))} /><Hero f={f} a={a} rip={1} /><GoldBar matrix={barHeld(a)} /><Money f={f} /></>); });
const P15: V3 = [0.05, 0, 2.95];
const KISS = W.youre2 + 19;
const winA = (f: number): Act => {
  const u = ss(CUT.s15b - 5, CUT.s15b + 11, f), wide = 0.26 * S(Math.PI * u), b = Math.abs(S((f - CUT.s15b) / 5)) * ss(W.youre2, W.youre2 + 8, f), ki = ss(KISS - 8, KISS - 1, f) * (1 - ss(KISS + 8, KISS + 15, f));
  const c = lerp3([0, 0.8, 0.34], [0, 1.95 + 0.03 * b, 0.12], u), h = lerp3([c[0], c[1], c[2] + wide], [0, 1.04, 0.3], ki);
  return { pose: { ...KNEEL, spine: [lerp(14, -6, u) + 8 * ki, 0, 0], neck: [-4, 0, 0], head: [lerp(6, -10, u) + 10 * ki, 0, 3 * S(f / 9)], ...hold2([h[0], h[1], h[2] + 0.2 * S(Math.PI * ki)], 0.15) }, t: f / 30, position: P15, rotationY: 0, look: [0, 4], ...exprs(f, [[0, "gasp"], [W.youre2 - 2, "laugh"], [KISS - 5, "blowOut"], [KISS + 8, "laugh"]]) };
};
const s15b = sh("15b-win", CUT.s15b, CUT.s16a, move(CUT.s15b, CUT.s16a, [0.68, 1.0, 4.42], [0.66, 1.02, 4.32], [0.2, 1.24, 2.7], [0.19, 1.24, 2.7], 65, 64),
  ({ f }) => { const a = winA(f); return (<><Set f={f} taken={5} /><Hero f={f} a={a} rip={1} /><GoldBar matrix={barHeld(a, 0, 0.5 + 0.6 * ss(KISS - 8, KISS - 1, f) * (1 - ss(KISS + 8, KISS + 15, f)))} /><Money f={f} /><Pouch matrix={mtx(POUCH)} /></>); });
// ================================================================ s16: the guard and the pouch
const GP: V3 = [0.36, 0, 1.78], GY = yawTo(GP, [0.12, 0, 1.2]), GRAB = W.picks + 8;
const NECK: V3 = [POUCH[0], 0.15, POUCH[2]];
const pickA = (f: number): Act => {
  const st = CUT.s16a + 20, u = clamp01((f - CUT.s16a + 14) / 34), p = lerp3([0.95, 0, 2.75], GP, u), mv = 1 - ss(st - 8, st, f), bend = ss(st - 2, GRAB, f) * (1 - ss(GRAB + 4, GRAB + 24, f)), a0 = { position: p, rotationY: lerp(yawTo([0.95, 0, 2.75], GP), GY, ss(st - 12, st, f)) }, sc = GUARD.height ?? 1;
  const reach = toP([NECK[0], NECK[1] + 0.05, NECK[2] + 0.03], a0, sc), up: V3 = [-0.12, 1.04, 0.34], rest: V3 = [-0.22, 0.85, 0.1];
  const h = f < GRAB + 2 ? lerp3(rest, reach, ss(st - 4, GRAB, f)) : lerp3(reach, up, ss(GRAB + 3, GRAB + 24, f));
  const B: PoseDef = { root: [0, -0.2 * bend, -0.16 * bend], pelvis: [46 * bend, 0, 0], spine: [34 * bend, 0, 0], neck: [4 * bend, 0, 0], head: [10 * bend + 8 * (1 - bend) * ss(GRAB, GRAB + 24, f), 0, 0], ikFL: { ankle: [0.11, 0.08, 0.06], yaw: 8 }, ikFR: { ankle: [-0.11, 0.08, -0.04], yaw: 8 }, shL: [-8 * bend, 0, 9], elL: -20, ikR: { hand: h, pole: [-0.9, 0.6, -0.3], rot: [lerp(0, -20, ss(st, GRAB, f)), 0, 0] } };
  return { pose: [{ pose: "walk", t: (f - CUT.s16a) / 30 }, { pose: B, w: 1 - mv }], t: 0, ...a0, look: [0, -6], ...exprs(f, [[0, "deadpan"], [GRAB + 16, "eyebrow"]]) };
};
const pouchHang = (a: Act, side: 1 | -1 = -1) => { const h = handPoint(GUARD, a, side, [0, -0.06, 0.02]); return mtx([h.x, h.y - 0.155, h.z], [0, 0.5, 0]); };
const SEE = W.picks + 12;
const cheerA = (f: number): Act => { const see = ss(SEE - 4, SEE + 6, f), t = ((f - CUT.s16a) % 17) / 17, j = 4 * t * (1 - t) * (f < SEE - 4 ? 1 : 1 - see), crouch = Math.max(0, 1 - Math.min(t, 1 - t) * 8) * (1 - see); return { pose: { ground: true, pelvis: [2, 0, 0], hipL: [-8 - 18 * crouch - 12 * j, 0, 6], hipR: [-8 - 18 * crouch - 4 * j, 0, -6], knL: 10 + 34 * crouch + 34 * j, knR: 10 + 34 * crouch + 12 * j, ftL: -6, ftR: -6, spine: [-6 + 8 * see, 0, 4 * S(f / 5) * (1 - see)], neck: [0, 16 * see, 0], head: [-10 + 14 * see, 24 * see, 0], ...hold2(lerp3([0, 1.93, 0.14], [0, 1.1, 0.3], see), 0.15) }, t: f / 30, position: [-0.36, 0.17 * j, 3.05], rotationY: 176, look: [5 * see, 0], ...exprs(f, [[0, "laugh"], [SEE - 2, "curious"], [SEE + 16, "worried"]]) }; };
const s16a = sh("16a-pick", CUT.s16a, CUT.s16b, move(CUT.s16a, CUT.s16b, [-0.42, 0.42, -0.55], [-0.4, 0.62, -0.5], [0.0, 0.8, 1.6], [-0.02, 1.0, 1.6], 59, 57),
  ({ f }) => { const g = pickA(f), a = cheerA(f); return (<><Set f={f} taken={5} near={0.04} /><Hero f={f} a={a} rip={1} /><GoldBar matrix={barHeld(a)} /><Guard a={g} /><Money f={f} /><Pouch matrix={f < GRAB + 3 ? mtx(POUCH, [0, 0.5 * 0, 0]) : pouchHang(g)} /></>); }, { dof: { blur: 2.5, focus: [0.2, 0.9, 1.6] } });
const openA = (f: number): Act => {
  const o = ss(W.opens - 4, W.opens + 8, f);
  return { pose: liveOn({ ...GUARD_IDLE, spine: [2, 0, 0], neck: [2, 0, 0], head: [5, 0, 0], ikL: { hand: [0.06, 0.96, 0.3], pole: [0.9, 0.6, -0.2], rot: [-80, -40, 0] }, ikR: { hand: lerp3([-0.06, 1.2, 0.3], [-0.2, 1.2, 0.3], o), pole: [-0.9, 0.7, -0.2], rot: [-50, 30, 0] } }, f, 0.5), t: f / 30, position: GP, rotationY: GY, look: [0, -8], ...exprs(f, [[0, "deadpan"], [W.opens + 8, "eyebrow"]]) };
};
const palmPouch = (a: Act) => { const h = handPoint(GUARD, a, 1, [0, -0.06, 0.02]); return mtx([h.x - 0.0, h.y + 0.035, h.z], [0, 0.5, 0]); };
const facing = (d: number, y: number, side = 0): V3 => [GP[0] + Math.sin(GY * D2R) * d + Math.cos(GY * D2R) * side, y, GP[2] + Math.cos(GY * D2R) * d - Math.sin(GY * D2R) * side];
const s16b = sh("16b-open", CUT.s16b, CUT.s17a, move(CUT.s16b, CUT.s17a, facing(1.8, 1.78, -0.35), facing(1.65, 1.78, -0.3), [GP[0] - 0.03, 1.33, GP[2] - 0.1], [GP[0] - 0.03, 1.33, GP[2] - 0.1], 40),
  ({ f, cam }) => { const a = openA(f), m = palmPouch(a), o = ss(W.opens - 4, W.opens + 8, f), g = heap(); return (<><Set f={f} taken={5} near={0.04} /><Guard a={a} /><Pouch matrix={m} open={o} />{o > 0.3 ? <Gems list={g} matrix={m} /> : null}
    {o > 0.3 ? <><Glints f={f} q={camQuat(cam)} s={0.16} pts={g.slice(0, 7).map((d) => { const v = new THREE.Vector3(d.p[0], d.p[1] + 0.02, d.p[2]).applyMatrix4(m); return [v.x, v.y, v.z] as V3; })} /><pointLight position={[GP[0] - 0.12, 1.36, GP[2] - 0.3]} color="#cfeaff" intensity={1.6 * o} distance={1.6} decay={1.5} /></> : null}<Money f={f} /></>); }, { dof: { blur: 2.5, focus: [GP[0], 1.4, GP[2]] } });
// ================================================================ s17: forty million
const PALM: V3 = [0.1, 1.2, 1.2];
const s17a = sh("17a-diamonds", CUT.s17a, CUT.s17b, move(CUT.s17a, CUT.s17b, [0.02, 1.6, 0.84], [0.06, 1.53, 0.9], [0.1, 1.31, 1.21], [0.1, 1.325, 1.21], 41, 35),
  ({ f, cam }) => { const H = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1)), hm = H.clone().scale(new THREE.Vector3(1.35, 1.35, 1.35)).setPosition(PALM[0] + 0.12, PALM[1] - 0.02, PALM[2] + 0.01), m = mtx([PALM[0], PALM[1] + 0.012, PALM[2]], [0, 0.4, 0]), g = [...heap(22, 5, 0.054, 0.138, 0.027), ...BIG];
    return (<><Set f={f} taken={5} near={0.02} /><HandC matrix={hm} pose={HAND.open} skin={GUARD.skin} side={1} res={0.0018} /><Pouch matrix={m} open={1} /><Gems list={g} matrix={m} />
      <Glints f={f} q={camQuat(cam)} s={0.085} pts={g.filter((_, i) => i % 5 === 0).map((d) => { const v = new THREE.Vector3(d.p[0], d.p[1] + 0.01, d.p[2]).applyMatrix4(m); return [v.x, v.y, v.z] as V3; })} /><pointLight position={[-0.15, 1.75, 1.0]} color="#ffffff" intensity={1.1} distance={2} decay={1.4} /><pointLight position={[0.1, 1.5, 1.14]} color="#9fd4ff" intensity={0.5} distance={0.8} decay={1.6} /></>); }, { dof: { blur: 5, focus: [0.1, 1.3, 1.2] } });
const CL = W.forty2 + 36;
const shockA = (f: number): Act => {
  const u = ss(CUT.s17b + 4, CUT.s17b + 22, f), c = lerp3([0, 0.86, 0.3], [0, 0.6, 0.3], u), lose = ss(CL - 3, CL + 3, f);
  return { pose: { ...KNEEL, spine: [lerp(-2, 8, u), 0, 0], neck: [0, 0, 0], head: [lerp(-4, -12, u), 0, lerp(0, 4, u)], ...hold2([c[0], c[1] - 0.08 * lose, c[2]], lerp(0.15, 0.2, lose)) }, t: f / 30, position: P15, rotationY: 0, look: [0, 2], ...exprs(f, [[0, "laugh"], [CUT.s17b + 9, "deadpan"], [W.forty2 + 22, "shock"]]) };
};
const s17b = sh("17b-shock", CUT.s17b, CUT.s18a, move(CUT.s17b, CUT.s18a, [0.2, 1.76, 4.3], [0.12, 1.74, 4.05], [0.05, 1.12, 2.8], [0.05, 1.16, 2.8], 46, 43),
  ({ f }) => { const a = shockA(f), a0 = shockA(CL), p = new THREE.Vector3().setFromMatrixPosition(barHeld(a0)); return (<><Set f={f} taken={5} /><Hero f={f} a={a} rip={1} />{f <= CL ? <GoldBar matrix={barHeld(a)} /> : <GoldBar matrix={fall(f, CL, [p.x, p.y, p.z], [0.02, 0.1, 0.32], [0, 0, 0], [3, 0.5, 1])} />}<Money f={f} /></>); }, { dof: { blur: 5, focus: [0.05, 1.1, 2.95] } });
// ================================================================ s18: "Everybody jumps over it."
const sayA = (f: number): Act => ({ pose: liveOn({ ...GUARD_IDLE, spine: [0, 0, 0], head: [0, 0, 0], shL: [2, 0, 8], elL: -14, ikL: undefined, ikR: { hand: [-0.2, 1.16 + 0.012 * S(f / 8), 0.36], pole: [-0.9, 0.6, -0.2], rot: [-30, 20, 0] } }, f, 0.9), t: f / 30, position: GP, rotationY: GY, look: [0, 0], ...exprs(f, [[0, "deadpan"], [W.funny, "talk"], [W.funny + 12, "eyebrow"]]) });
const s18a = sh("18a-funny", CUT.s18a, CUT.s18b, move(CUT.s18a, CUT.s18b, facing(1.75, 1.5, 0.2), facing(1.55, 1.52, 0.16), [GP[0], 1.38, GP[2] - 0.06], [GP[0], 1.4, GP[2] - 0.06], 38),
  ({ f }) => { const a = sayA(f); return (<><Set f={f} taken={5} near={0.04} /><Guard a={a} /><Pouch matrix={pouchHang(a)} /><Money f={f} /></>); }, { dof: { blur: 2.5, focus: [GP[0], 1.5, GP[2]] } });
const REL = W.every2 + 10, GP2: V3 = [0.52, 0, 1.62], GY2 = yawTo(GP2, [0.12, 0, 1.2]);
const putA = (f: number): Act => { const sc = GUARD.height ?? 1, a0 = { position: GP2, rotationY: GY2 }, hi = toP([POUCH[0], 0.95, POUCH[2]], a0, sc), away = ss(REL + 5, REL + 18, f), back = ss(REL + 16, CUT.end - 6, f), p = lerp3(GP2, [1.3, 0, 3.0], back);
  return { pose: [{ pose: liveOn({ ...STAND, spine: [8 * (1 - away), 0, 0], head: [6, -14 * away * (1 - back), 0], ikR: { hand: lerp3(hi, [-0.22, 0.86, 0.1], away), pole: [-0.9, 0.6, -0.3], rot: [-20, 0, 0] } }, f, 0.6) }, { pose: "walk", t: (f - REL) / 30, mask: "legs", w: back > 0.01 && back < 0.97 ? ss(0, 0.1, back) * (1 - ss(0.85, 0.97, back)) : 0 }], t: f / 30, position: p, rotationY: lerp(GY2, yawTo([1.3, 0, 3.0], [0, 0, -1]), ss(REL + 10, REL + 30, f)), look: [0, -4 * (1 - away)], ...exprs(f, [[0, "deadpan"], [REL + 6, "peek"], [REL + 20, "smirk"]]) }; };
const nextA = (f: number): Act => { const u = clamp01((f - CUT.s18b) / 34), st = ss(CUT.s18b + 26, CUT.s18b + 36, f); return { pose: [{ pose: "walk", t: (f - CUT.s18b) / 30 }, { pose: liveOn(STAND, f, 1), w: st }], t: f / 30, position: [0.12, 0, lerp(4.15, LINE_Z, u)], rotationY: 180, look: [0, 2], ...exprs(f, [[0, "curious"], [CUT.s18b + 26, "wonder"]]) }; };
/** the loser by the line: one knee down, one hand out: "don't!" */
const noA = (f: number): Act => ({ pose: { ...KNEEL, pelvis: [10, 0, 0], spine: [14 + 3 * S(f / 6), 0, 0], neck: [-4, 0, 0], head: [-6, 10 * S(f / 4), 0], hipL: [-88, 0, 10], knL: 88, ftL: 0, ikR: { hand: [-0.2, 0.62, 0.24], rot: [-30, 0, 0] } }, t: f / 30, position: [-0.72, 0, 2.72], rotationY: 158, ...exprs(f, [[0, "shock"], [REL - 2, "scream"], [REL + 20, "ohno"]]) });
const s18b = sh("18b-loop", CUT.s18b, CUT.end, [{ f: CUT.s18b, cut: true, pos: (f) => { const v = u01(f, CUT.s18b + 8, CUT.end - 1); return [lerp(-0.4, CAM0.pos[0], v), lerp(0.62, CAM0.pos[1], ss(0, 0.5, v)), lerp(-1.35, CAM0.pos[2], v)] as V3; }, look: (f) => lerp3([0.0, 1.36, 3.7], CAM0.look, u01(f, CUT.s18b + 8, CUT.end - 1)), fov: (f) => lerp(54, CAM0.fov, u01(f, CUT.s18b + 8, CUT.end - 1)) }],
  ({ f }) => { const g = putA(f), h0 = handPoint(GUARD, putA(REL), -1, [0, -0.06, 0.02]), t = Math.max(0, f - REL) / 30, y0 = h0.y - 0.155, y = Math.max(0, y0 - 4.9 * t * t), sit = noA(f), sh2 = 0.03 * S(f / 2.4);
    const h: FH = { side: 1, wrist: toW(sit, [0.24 + sh2, 1.12, 0.46]), dir: dirW(sit, [0.1, 0.75, 0.65]), palm: dirW(sit, [0, -0.65, 0.75]), pose: handPose({ index: [12, 4, 8], middle: [3, 4, 8], ring: [-7, 5, 10], pinky: [-16, 8, 12], thumb: [0.075, 0.02, 0.085] }), s: 1.25 };
    return (<><Set f={f} taken={0} near={0.04} /><Hero f={f} a={sit} rip={1} hands={[h]} knees /><Guard a={g} /><Actor s={NEXT} a={nextA(f)} gain={1} tint={0.25} seed={9} /><Grounded s={NEXT} a={nextA(f)} /><Pouch matrix={f <= REL ? pouchHang(g) : mtx([lerp(h0.x, POUCH[0], ss(0, 0.3, t)), y, lerp(h0.z, POUCH[2], ss(0, 0.3, t))], [0, 0.5 * (1 - ss(0, 0.3, t)), 0])} /></>); });

export const vaultShots = (): Shot[] => [s1, s2, s3a, s3b, s4, s5, s6a, s6b, s7, s8, s9, s10, s11, s12a, s12b, s12c, s13, s14a, s14b, s15a, s15b, s16a, s16b, s17a, s17b, s18a, s18b];
void BAR; void CASH; void GOLD; type _P = PoseInput; export type { _P };
