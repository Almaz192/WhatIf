// What If 11 "Bank Vault": every shot (one set, the hero, the guard, the next one in line). Hard cuts; one smooth camera move per shot; pure functions of the frame.
import React from "react";
import * as THREE from "three";
import type { Shot, ShotCtx } from "../../engine/Stage";
import { camQuat } from "../../engine/camera";
import type { IK, PoseDef, PoseInput } from "../../cast/rig";
import { youMats } from "../../cast/You";
import { HandC, HAND } from "../../world/usb/handC";
import { Act, Actor, placed, exprs, toP, handPoint, liveOn } from "../../world/death/actB";
import { V3, clamp01, even01, gl5, lerp, lerp3, ss } from "../../world/usb/kitB";
import { BAR, CASH, GOLD, GoldBar, POUCH, VaultSet } from "../../world/vault/vaultSet";
import { Bundles, bundleFall, D2R, Gems, Glints, BIG, heap, MoneyBurst, mtx, Pouch, Stuffed } from "../../world/vault/props";
import { GUARD, HERO, NEXT } from "./cast";
import { CUT, clockAt, W } from "./timeline";
const TAU = Math.PI * 2, S = Math.sin;
type Ctx = ShotCtx;
const u01 = (f: number, a: number, b: number) => even01(clamp01((f - a) / (b - a)));
/** one smooth move over the shot */
const move = (from: number, to: number, a: V3, b: V3, la: V3, lb: V3, f0: number, f1 = f0) => [{ f: from, cut: true, pos: (f: number) => lerp3(a, b, u01(f, from, to)), look: (f: number) => lerp3(la, lb, u01(f, from, to)), fov: (f: number) => lerp(f0, f1, u01(f, from, to)) }] as Shot["cam"];
const yawTo = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]) / D2R;
const alarmAt = (f: number) => ss(W.ten - 2, W.ten + 8, f) * (1 - ss(W.line + 2, W.line + 12, f));
const Set: React.FC<{ f: number; near?: number; taken?: number; gold?: number; lineK?: number }> = ({ f, ...o }) => <VaultSet f={f} clock={clockAt(f)} alarm={alarmAt(f)} {...o} />;
const Hero: React.FC<{ a: Act; k?: number; pk?: number; rip?: number; f: number }> = ({ a, k = 0, pk = 0, rip = 0, f }) => (<>
  <Actor s={heroSpec(k, rip)} a={a} gain={1} tint={0.25} seed={8} />
  {k > 0.02 || pk > 0.02 || rip > 0 ? <Stuffed m={youMats(placed(heroSpec(k, rip), a)) as unknown as Record<string, THREE.Matrix4>} k={k} pk={pk} rip={rip} top={HERO.hoodie} jeans={HERO.jeans} f={f} /> : null}
</>);
const heroSpec = (k: number, _rip = 0) => (k > 0.02 ? { ...HERO, muscle: 0.75 * ss(0, 1, k) } : HERO);
const Guard: React.FC<{ a: Act }> = ({ a }) => <Actor s={GUARD} a={a} gain={1} tint={0.25} seed={4} />;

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
const barFist = (a: Act, side: 1 | -1, k = 0, tip = 0.15) => mtx(handPoint(heroSpec(k), a, side, HP).add(new THREE.Vector3(0, -BAR.h / 2, 0)), [tip, (a.rotationY + 90 + side * 8) * D2R, 0], 1);
const fall = (f: number, f0: number, p: V3, v: V3, r: V3, w: V3, floor = 0.002): THREE.Matrix4 => {   // a dropped bar: ballistic, one small bounce, then it lies flat
  const t = Math.max(0, f - f0) / 30, T = (v[1] + Math.sqrt(v[1] * v[1] + 19.6 * (p[1] - floor))) / 9.8, q = Math.min(t, T), b = clamp01((t - T) / 0.2), k = 1 - ss(0.5, 1, q / T), sl = ss(0, 0.35, t - T) * 0.07;
  return mtx([p[0] + v[0] * (q + sl), t < T ? p[1] + v[1] * q - 4.9 * q * q : floor + 0.045 * 4 * b * (1 - b), p[2] + v[2] * (q + sl)], [(r[0] + w[0] * q) * k, r[1] + w[1] * q, (r[2] + w[2] * q) * k]);
};
const LINE_Z = 2.95, RIP = W.rips;
const DAY = { look: "day" as const, ink: false, bloom: 0.45 };
const sh = (id: string, from: number, to: number, cam: Shot["cam"], scene: (c: Ctx) => React.ReactNode, o: Partial<Shot> = {}): Shot => ({ id, from, to, cam, ...DAY, scene: scene as Shot["scene"], ...o });
const guardIdle = (f: number, p: V3 = [1.3, 0, 3.0], look: V3 = [0, 0, -1], e: Act["expr"] = "deadpan"): Act => ({ pose: liveOn(GUARD_IDLE, f, 0.5), t: f / 30, position: p, rotationY: yawTo(p, look), expr: e });

// ================================================================ s1, s2: the hook
const heroLine = (f: number, e: [number, Act["expr"]][], look: [number, number] = [0, 4]): Act => ({ pose: liveOn(STAND, f, 1), t: f / 30, position: [0.12, 0, LINE_Z], rotationY: 180, look, ...exprs(f, e as [number, NonNullable<Act["expr"]>][]) });
const s1 = sh("1-hook", CUT.s1, CUT.s2, [{ f: 0, cut: true, pos: (f) => { const u = gl5(-26, 64, f), v = (u - gl5(-26, 64, 0)) / (1 - gl5(-26, 64, 0)); return [lerp(-0.55, 0.12, v), lerp(0.98, 1.3, v), lerp(-6.1, 0.45, v)] as V3; }, look: (f) => { const v = gl5(-10, 60, f); return [lerp(-0.1, 0.12, v), lerp(1.0, 1.56, v), 2.95] as V3; }, fov: (f) => lerp(48, 42, gl5(0, 64, f)) }],
  ({ f }) => (<><Set f={f} /><Hero f={f} a={{ ...heroLine(f, [[0, "wonder"], [34, "gasp"]], [0, 6]), pose: [{ pose: liveOn(STAND, f, 1) }, { pose: "amazed", w: ss(24, 44, f) * 0.35 }] }} /><Guard a={guardIdle(f)} /><Pouch matrix={mtx(POUCH)} /></>));
const s2 = sh("2-loot", CUT.s2, CUT.s3a, move(CUT.s2, CUT.s3a, [0.62, 0.86, 3.35], [0.42, 0.66, 2.55], [-0.12, 0.42, -2.4], [-0.1, 0.4, -2.4], 52, 48),
  ({ f }) => (<><Set f={f} /><Pouch matrix={mtx(POUCH)} /></>), { dof: { blur: 2, focus: [-0.4, 0.8, -3] } });
// ================================================================ s3: the rule
const s3a = sh("3a-guard", CUT.s3a, CUT.s3b, move(CUT.s3a, CUT.s3b, [0.3, 1.5, 0.95], [0.38, 1.5, 1.12], [1.06, 1.34, 3.0], [1.06, 1.34, 3.0], 43),
  ({ f }) => { const p: V3 = [1.0, 0, 3.0], up = ss(W.rule - 12, W.rule, f), q = guardIdle(f, p, [0.3, 0, 1.2]); return (<><Set f={f} /><Guard a={{ ...q, pose: liveOn({ ...GUARD_IDLE, ikR: { hand: lerp3([-0.05, 0.9, 0.215], [-0.27, 1.34 + 0.015 * S(f / 5), 0.27], up), pole: [-0.8, 0.6, -0.1], rot: [lerp(0, -150, up), lerp(50, 0, up), 0] } }, f, 0.7), ...exprs(f, [[0, "deadpan"], [W.rule - 6, "grim"]]) }} /></>); });
const s3b = sh("3b-line", CUT.s3b, CUT.s4, move(CUT.s3b, CUT.s4, [-1.3, 0.42, 0.75], [-0.6, 0.38, 0.6], [0.0, 0.2, 2.3], [0.12, 0.2, 2.3], 42),
  ({ f }) => (<><Set f={f} near={0.03} lineK={ss(W.yellow - 4, W.yellow + 4, f) * (0.6 + 0.4 * S((f - W.yellow) / 4.5)) * (1 - ss(W.yellow + 30, W.yellow + 44, f))} /><Hero f={f} a={{ ...heroLine(f, [[0, "worried"]]), position: [0.12, 0, 2.6] }} /><Guard a={guardIdle(f, [1.0, 0, 3.0])} /><Pouch matrix={mtx(POUCH)} /></>));
// ================================================================ s4: GO, over the pouch
const READY: PoseDef = { root: [0, -0.16, 0], pelvis: [22, 0, 0], spine: [20, 0, 0], neck: [-10, 0, 0], head: [-22, 0, 0], ikFL: { ankle: [0.1, 0.08, 0.2], yaw: 4 }, ikFR: { ankle: [-0.1, 0.12, -0.24], toe: 24, yaw: 4 }, shL: [30, 0, 14], elL: -70, shR: [-50, 0, -14], elR: -80 };
const TK = 283, LD = 305, GO = W.go + 3;
const leapA = (f: number): Act => {
  const z = f < GO ? 2.62 : f < TK ? lerp(2.62, 1.95, ((f - GO) / (TK - GO)) ** 1.5) : f < LD ? lerp(1.95, 0.42, (f - TK) / (LD - TK)) : 0.42 - ((f - LD) / 30) * 3.1;
  const air = clamp01((f - TK) / (LD - TK)), y = f > TK && f < LD ? 0.5 * 4 * air * (1 - air) : 0, w = ss(TK - 4, TK + 5, f) * (1 - ss(LD - 5, LD + 2, f)), go = ss(GO - 2, GO + 5, f), t = (f - GO) / 30;
  return { pose: [{ pose: READY }, { pose: "run", w: go, t: t * 1.05 + 0.1 }, { pose: LEAP, w }], t, position: [0.12, y, z], rotationY: 180, ...exprs(f, [[0, "determined"], [GO, "shout"], [TK + 4, "wonder"]]) };
};
const s4 = sh("4-go", CUT.s4, CUT.s5, move(CUT.s4, CUT.s5, [-0.5, 0.36, -0.75], [-0.62, 0.42, -2.1], [0.16, 1.05, 2.4], [0.14, 1.0, 1.2], 54),
  ({ f }) => (<><Set f={f} near={0.04} /><Hero f={f} a={leapA(f)} /><Guard a={guardIdle(f)} /><Pouch matrix={mtx(POUCH)} /></>));
// ================================================================ s5: to the gold
const runGold = (f: number): Act => {
  const stop = 352, z0 = -1.0, z1 = -4.02, v = 3.1 / 30, zr = z0 - (f - CUT.s5) * v, u = ss(stop - 8, stop + 2, f), z = Math.max(z1, zr);
  return { pose: [{ pose: "run", t: (f - CUT.s5) / 30 }, { pose: "amazed", w: u * 0.8 }, { pose: STAND, w: u * 0.5 }], t: 0, position: [-0.5, 0, z], rotationY: 180, look: [0, 8 * u], ...exprs(f, [[0, "determined"], [stop, "wonder"]]) };
};
const s5 = sh("5-gold", CUT.s5, CUT.s6a, move(CUT.s5, CUT.s6a, [-0.95, 1.2, -6.2], [-0.8, 1.24, -6.1], [-0.5, 1.02, -3.4], [-0.5, 1.06, -3.6], 50, 46),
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
const s6b = sh("6b-million", CUT.s6b, CUT.s7, move(CUT.s6b, CUT.s7, [-0.28, 1.6, -5.72], [-0.36, 1.62, -5.52], [-0.5, 1.37, -4.2], [-0.5, 1.38, -4.2], 38, 36),
  ({ f }) => { const a = admireA(f); return (<><Set f={f} near={0.04} /><Hero f={f} a={a} /><GoldBar matrix={barHeld(a, 0, -0.75)} /></>); }, { dof: { blur: 3, focus: [-0.5, 1.3, -4.3] } });
// ================================================================ s7, s8: five bars
const P7: V3 = [0.5, 0, -3.35];
const CR = 0.235;                                  // the stack's distance in front of the pelvis
const loadY = (f: number) => { const tr = ss(W.cant - 4, W.up, f) * (1 - ss(W.up + 2, W.up + 12, f)); return -0.4 + tr * (0.1 + 0.014 * S(f / 2.6)); };
const DROP = [W.three - 2, W.three + 1, W.three + 4];
const loadA = (f: number): Act => {
  const put = ss(W.five - 5, W.five + 1, f), up = ss(W.three + 4, W.three + 16, f), y = lerp(loadY(f), -0.03, up), q = squat(y, lerp(16, 4, up));
  const R: V3 = [-0.11, 0.86 + y, CR - 0.02], place: V3 = [-0.3, 1.36 + y, 0.34], b4 = f < W.five + 4, out = ss(W.five + 3, W.five + 13, f);
  const lh: IK = { hand: [0.12, 0.86 + y, CR - 0.02], pole: [0.9, 0.5, -0.2], rot: [-80, -20, 0] }, rh: IK = { hand: b4 ? lerp3(place, [-0.16, 1.14 + y, CR], put) : lerp3([-0.16, 1.14 + y, CR], R, out), pole: [-0.9, 0.5, -0.2], rot: [-80, 20, 0] };
  return { pose: { ...q, ikL: lh, ikR: rh }, t: f / 30, position: P7, rotationY: 0, ...exprs(f, [[0, "determined"], [W.five + 8, "smirk"], [W.cant - 4, "strain"], [W.up + 4, "panic"], [W.drop3 + 2, "grim"], [W.three + 12, "worried"]]) };
};
const stackBars = (f: number): THREE.Matrix4[] => {
  const a = loadA(f), l = handPoint(HERO, a, 1, HP), z = P7[2] + CR + 0.06, y0 = l.y + 0.035, out: THREE.Matrix4[] = [], up = ss(W.three + 4, W.three + 16, f);
  for (let i = 0; i < 5; i++) {
    const p: V3 = [P7[0] + (i % 2 ? 0.008 : -0.008), y0 + i * 0.0615, z], r: V3 = [0, (i % 2 ? 1 : -1) * 0.03, 0];
    if (i === 4 && f < W.five) { const h = handPoint(HERO, a, -1, HP); out.push(mtx([h.x + 0.15, h.y - 0.02, h.z], [0, 0, -0.15 * (1 - ss(W.five - 5, W.five, f))])); continue; }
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
const s9 = sh("9-cash", CUT.s9, CUT.s10, move(CUT.s9, CUT.s10, [1.95, 1.6, 0.75], [1.85, 1.5, 0.5], [1.5, 1.1, -1.8], [1.46, 1.14, -1.8], 50, 46),
  ({ f }) => { const a = seeA(f); return (<><Set f={f} taken={5} /><Hero f={f} a={a} /><GoldBar matrix={barFist(a, 1)} /><GoldBar matrix={barFist(a, -1)} /></>); });
const stuffK = (f: number) => clamp01((f - W.hoodie + 10) / 26), pantsK = (f: number) => clamp01((f - W.pants + 12) / 24);
const stuffA = (f: number): Act => {
  const c = (f - CUT.s10) / 9, pants = ss(W.pants - 14, W.pants - 6, f), rel = P9, sc = 1;
  const tab = toP([1.86, 1.0, -1.45], { position: rel, rotationY: 14 }, sc), belly: V3 = [0.06, lerp(1.22, 0.86, pants), lerp(0.22, 0.2, pants) + 0.1 * stuffK(f)];
  const ph = (x: number) => { const u = x - Math.floor(x); return u < 0.5 ? ss(0, 0.5, u) : 1 - ss(0.5, 1, u); };      // 0 at the pile, 1 at the belly
  const l = ph(c), r = ph(c + 0.5), done = ss(CUT.s11 - 12, CUT.s11 - 5, f);
  const lh = lerp3(lerp3(tab, belly, l), [0.45, 0.95, 0.15], done), rh = lerp3(lerp3([-0.3, 1.0, 0.32], [-0.08, belly[1] - 0.04, belly[2]], r), [-0.45, 0.95, 0.15], done);
  return { pose: { ground: true, root: [0, 0, 0], pelvis: [3, 8 * (1 - l), 0], spine: [6 - 6 * stuffK(f), 12 * (1 - l) - 4, -5 * (1 - l)], neck: [4, 0, 0], head: [10, 6 * (1 - l), 3 * S(c * TAU)], hipL: [-6, 0, 10], hipR: [-2, 0, -10], knL: 14, knR: 10, ftL: -8, ftR: -8, ikL: { hand: lh, pole: [0.9, 0.7, -0.3], rot: [-60, -30, 0] }, ikR: { hand: rh, pole: [-0.9, 0.7, -0.3], rot: [-60, 30, 0] } }, t: f / 30, position: P9, rotationY: 14, look: [8 * (1 - l), -8], ...exprs(f, [[0, "laugh"], [W.hoodie - 8, "determined"], [W.pants - 8, "strain"], [W.pants + 10, "smirk"]]) };
};
const s10 = sh("10-stuff", CUT.s10, CUT.s11, move(CUT.s10, CUT.s11, [0.72, 1.18, 1.0], [0.82, 1.1, 0.75], [1.26, 0.92, -1.75], [1.24, 0.9, -1.75], 44),
  ({ f }) => { const a = stuffA(f), c = (f - CUT.s10) / 9, k = stuffK(f), sp = heroSpec(k), out: THREE.Matrix4[] = [];
    const u = c - Math.floor(c), u2 = c + 0.5 - Math.floor(c + 0.5);
    if (u < 0.46 && f < CUT.s11 - 12) out.push(mtx(handPoint(sp, a, 1, [0, -0.07, 0.02]), [0.3, 0.5, 0.2])); if (u2 < 0.46 && f < CUT.s11 - 12) out.push(mtx(handPoint(sp, a, -1, [0, -0.07, 0.02]), [0.4, -0.4, -0.2]));
    return (<><Set f={f} taken={5} /><Hero f={f} a={a} k={k} pk={pantsK(f)} /><Bundles list={out} /><GoldBar matrix={mtx([0.72, 0.002, -1.3], [0, 0.5, 0])} /><GoldBar matrix={mtx([0.98, 0.002, -1.12], [0, -0.25, 0])} /></>); });
// ================================================================ s11, s12: the penguin, the rip
const pengA = (f: number): Act => {
  const z = f < CUT.s12a ? lerp(-2.3, -0.5, (f - CUT.s11) / (CUT.s12a - CUT.s11)) : lerp(-0.5, 0.45, clamp01((f - CUT.s12a) / (CUT.s12b - CUT.s12a)));
  return { pose: (t) => penguin(t), t: (f - CUT.s11) / 30, position: [0.35, 0, z], rotationY: 0, ...exprs(f, [[0, "determined"], [W.penguin - 8, "strain"], [W.ten + 6, "panic"]]) } as Act;
};
const s11 = sh("11-penguin", CUT.s11, CUT.s12a, move(CUT.s11, CUT.s12a, [0.05, 0.8, 1.0], [0.1, 0.8, 2.55], [0.35, 0.82, -2.2], [0.35, 0.84, -0.6], 46),
  ({ f }) => { const a = pengA(f); return (<><Set f={f} taken={5} /><Hero f={f} a={a} k={1} pk={1} /><GoldBar matrix={barFist(a, 1, 1)} /><GoldBar matrix={barFist(a, -1, 1)} /></>); });
const s12a = sh("12a-ten", CUT.s12a, CUT.s12b, move(CUT.s12a, CUT.s12b, [1.45, 0.95, 1.75], [1.5, 1.0, 2.6], [0.52, 1.55, -0.5], [0.62, 1.55, 0.35], 60),
  ({ f }) => { const a = pengA(f); return (<><Set f={f} taken={5} /><Hero f={f} a={a} k={1} pk={1} /><GoldBar matrix={barFist(a, 1, 1)} /><GoldBar matrix={barFist(a, -1, 1)} /></>); });
const P12: V3 = [0.35, 0, 0.5];
const ripK = (f: number) => ss(RIP - 1, RIP + 4, f), sackK = (f: number) => (f < CUT.s12c ? 1 + 0.04 * S(f / 2) * ss(RIP - 12, RIP, f) * (1 - ripK(f)) : 1 - ss(CUT.s12c, CUT.s12c + 22, f));
const ripA = (f: number): Act => {
  const o = ss(RIP - 2, RIP + 5, f), w = ss(CUT.s12c - 2, CUT.s12c + 8, f);
  return { pose: [{ pose: { ground: true, hipL: [-4, 12, 12], hipR: [-4, -12, -12], knL: 8, knR: 8, ftL: -4, ftR: -4, pelvis: [-4, 0, 0], spine: [-4 - 6 * o, 0, 0], neck: [8, 0, 0], head: [14 - 6 * o, 0, 4 * S(f / 9)], shL: [0, 0, 50 + 16 * o], elL: -20, shR: [0, 0, -50 - 16 * o], elR: -20 } }, { pose: { ground: true, hipL: [-6, 10, 10], hipR: [-6, -10, -10], knL: 16, knR: 16, ftL: -10, ftR: -10, pelvis: [2, 0, 0], spine: [-8, 0, 0], neck: [-6, 0, 0], head: [-14, 10 * S(f / 11), 0], shL: [-30, 0, 62], elL: -50, shR: [-30, 0, -62], elR: -50 }, w }], t: f / 30, position: P12, rotationY: 0, look: [0, f < CUT.s12c ? -14 : 8], ...exprs(f, [[0, "strain"], [RIP - 3, "gasp"], [RIP + 9, "shock"], [CUT.s12c + 14, "ohno"]]) };
};
const BAT: V3 = [P12[0], 1.0, P12[2] + 0.28];
const Money: React.FC<{ f: number }> = ({ f }) => (<><MoneyBurst t={(f - RIP) / 30} at={BAT} /><Bundles list={[...bundleFall((f - RIP) / 30, BAT, 10, 5, 0.8), ...bundleFall((f - CUT.s12c) / 30, BAT, 22, 9, 1.35)]} /></>);
const s12b = sh("12b-rip", CUT.s12b, CUT.s12c, move(CUT.s12b, CUT.s12c, [-0.15, 1.12, 2.55], [-0.02, 1.12, 2.35], [0.35, 1.12, 0.6], [0.35, 1.12, 0.6], 38, 36),
  ({ f }) => { const a = ripA(f); return (<><Set f={f} taken={5} /><Hero f={f} a={a} k={sackK(f)} pk={1} rip={ripK(f)} /><GoldBar matrix={barFist(a, 1, 1)} /><GoldBar matrix={barFist(a, -1, 1)} /><Money f={f} /></>); });
const s12c = sh("12c-money", CUT.s12c, CUT.s13, move(CUT.s12c, CUT.s13, [0.05, 1.0, 3.0], [0.1, 1.1, 3.6], [0.35, 1.22, 0.4], [0.33, 1.3, 0.4], 56),
  ({ f }) => { const a = ripA(f), k = sackK(f); return (<><Set f={f} taken={5} /><Hero f={f} a={a} k={k} pk={1} rip={1} /><GoldBar matrix={barFist(a, 1, k)} /><GoldBar matrix={barFist(a, -1, k)} /><Money f={f} /><Pouch matrix={mtx(POUCH)} /></>); });
// ================================================================ s13, s14: three, two, the dive
const s13 = sh("13-clock", CUT.s13, CUT.s14a, move(CUT.s13, CUT.s14a, [-0.25, 1.15, -0.9], [-0.1, 1.2, -0.45], [0.12, 1.62, 4], [0.12, 1.72, 4], 68, 66),
  ({ f }) => (<><Set f={f} taken={5} /><Guard a={guardIdle(f, [1.08, 0, 3.0], [0, 0, 0])} /><Money f={f} /><Pouch matrix={mtx(POUCH)} /></>));
const hugBar = (f: number, w = 1) => hold2([0, 1.12 + 0.01 * S(f / 3), 0.26], 0.15 * w);
const dropA = (f: number): Act => {
  const open = ss(W.drop2 - 8, W.drop2 - 1, f) * (1 - ss(W.every + 3, W.every + 10, f)), run = ss(W.every + 6, W.every + 13, f), z = 0.5 + Math.max(0, f - (W.every + 8)) ** 1.35 * 0.016;
  const body: PoseDef = { ground: true, hipL: [-6, 10, 9], hipR: [-6, -10, -9], knL: 12, knR: 12, ftL: -6, ftR: -6, spine: [4, 0, 0], head: [-4, 0, 0], ikL: { hand: lerp3([0.3, 0.95, 0.16], [0.52, 1.0, 0.1], open), rot: [0, 0, 30 * open] }, ikR: { hand: lerp3([-0.3, 0.95, 0.16], [-0.52, 1.0, 0.1], open), rot: [0, 0, -30 * open] } };
  const hug: PoseDef = { ...hugBar(f) }, t = (f - W.every - 4) / 30;
  return { pose: [{ pose: body }, { pose: (q: number) => ({ ...(runPose(q)), ...hug }), w: run, t }], t, position: [0.28, 0, z], rotationY: 0, ...exprs(f, [[0, "panic"], [W.drop2, "determined"], [W.every + 10, "shout"]]) };
};
const runPose = (t: number): PoseDef => { const p = (TAU * t) / 0.6, s = S(p), c = Math.cos(p); return { root: [0, -0.07 + 0.045 * Math.abs(s) ** 0.7, 0], pelvis: [10, 7 * s, 0], spine: [12, -7 * s, 0], neck: [-4, 0, 0], head: [-14, 0, 0], hipL: [-40 * s - 10, 0, 3], knL: 18 + 92 * Math.max(0, c) ** 1.4 + 22 * Math.max(0, -c) ** 2, ftL: 4, hipR: [40 * s - 10, 0, -3], knR: 18 + 92 * Math.max(0, -c) ** 1.4 + 22 * Math.max(0, c) ** 2, ftR: 4 }; };
const s14a = sh("14a-drop", CUT.s14a, CUT.s14b, move(CUT.s14a, CUT.s14b, [0.02, 0.92, 2.95], [0.06, 0.98, 3.35], [0.28, 0.98, 0.5], [0.28, 1.02, 0.8], 48),
  ({ f }) => { const a = dropA(f), a0 = dropA(W.drop2), lp = handPoint(HERO, a0, 1, HP), run = ss(W.every + 2, W.every + 10, f), pk = 1 - ss(W.drop2, W.every + 6, f), one = barFist(a, -1, 0), two = barHeld(a);
    const p = new THREE.Vector3().setFromMatrixPosition(one).lerp(new THREE.Vector3().setFromMatrixPosition(two), run), q = new THREE.Quaternion().setFromRotationMatrix(one).slerp(new THREE.Quaternion().setFromRotationMatrix(two), run);
    return (<><Set f={f} taken={5} /><Hero f={f} a={a} pk={pk} rip={1} /><GoldBar matrix={new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1))} />{f <= W.drop2 ? <GoldBar matrix={barFist(a, 1, 0)} /> : <GoldBar matrix={fall(f, W.drop2, [lp.x, lp.y - 0.03, lp.z], [0.35, 0.25, 0.3], [0.15, 1.7, 0], [1, 0.6, 2])} />}
      <Money f={f} /><Bundles list={bundleFall((f - W.drop2) / 30, [0.28, 0.75, 0.5], 12, 21, 0.9)} /><Pouch matrix={mtx(POUCH)} /></>); });
const DIVE: PoseDef = { root: [0, -0.5, -0.25], pelvis: [80, 0, 0], spine: [2, 0, 0], neck: [-26, 0, 0], head: [-44, 0, 0], hipL: [2, 0, 6], knL: 20, ftL: 42, hipR: [12, 0, -6], knR: 34, ftR: 42, ikL: { hand: [0.14, 0.4, 0.88], pole: [0.9, 0.1, 0.4], rot: [-80, 0, 0] }, ikR: { hand: [-0.14, 0.4, 0.88], pole: [-0.9, 0.1, 0.4], rot: [-80, 0, 0] } };
const SLIDE: PoseDef = { root: [0, -0.725, -0.25], pelvis: [88, 0, 0], spine: [-10, 0, 0], neck: [-18, 0, 0], head: [-30, 0, 0], hipL: [0, 0, 8], knL: 10, ftL: 60, hipR: [0, 0, -8], knR: 26, ftR: 60, ikL: { hand: [0.15, 0.075, 0.9], pole: [0.9, 0.3, 0.4], rot: [-85, 0, 0] }, ikR: { hand: [-0.15, 0.075, 0.9], pole: [-0.9, 0.3, 0.4], rot: [-85, 0, 0] } };
const LAND = CUT.s15a + 4;
const diveA = (f: number): Act => {
  const a = CUT.s14b, u = clamp01((f - a) / (LAND - a)), z = f < LAND ? lerp(0.42, 1.18, u) : 1.18 + 0.8 * (1 - Math.exp(-(f - LAND) / 13)), up = ss(a - 2, a + 12, f), dn = ss(LAND - 9, LAND, f);
  const RUNW: PoseDef = { ...runPose(0.12), ...hugBar(f) };
  return { pose: [{ pose: RUNW }, { pose: DIVE, w: up }, { pose: SLIDE, w: dn }], t: 0, position: [0.12, 0.36 * 4 * u * (1 - u) * (u < 1 ? 1 : 0), z], rotationY: 0, ...exprs(f, [[0, "shout"], [LAND, "strain"]]) };
};
const s14b = sh("14b-dive", CUT.s14b, CUT.s15a, move(CUT.s14b, CUT.s15a, [-2.95, 0.8, 0.55], [-2.95, 0.7, 1.2], [0.1, 0.76, 0.5], [0.1, 0.6, 1.15], 64),
  ({ f }) => { const a = diveA(f); return (<><Set f={f} taken={5} /><Hero f={f} a={a} rip={1} /><GoldBar matrix={barHeld(a)} /><Money f={f} /><Pouch matrix={mtx(POUCH)} /></>); });
// ================================================================ s15: across; a millionaire
const s15a = sh("15a-cross", CUT.s15a, CUT.s15b, move(CUT.s15a, CUT.s15b, [-0.72, 0.3, 3.1], [-0.62, 0.28, 3.2], [0.1, 0.14, 2.25], [0.1, 0.16, 2.4], 44),
  ({ f }) => { const a = diveA(f); return (<><Set f={f} taken={5} near={0.03} lineK={ss(W.crosses + 4, W.crosses + 9, f) * (1 - 0.6 * ss(W.crosses + 12, CUT.s15b, f))} /><Hero f={f} a={a} rip={1} /><GoldBar matrix={barHeld(a)} /><Money f={f} /></>); });
const P15: V3 = [0.05, 0, 2.95];
const winA = (f: number): Act => {
  const u = ss(CUT.s15b - 5, CUT.s15b + 12, f), wide = 0.26 * S(Math.PI * u), b = Math.abs(S((f - CUT.s15b) / 5)) * ss(W.youre2, W.youre2 + 8, f);
  return { pose: { ...KNEEL, spine: [lerp(14, -6, u), 0, 0], neck: [-4, 0, 0], head: [lerp(6, -10, u), 0, 3 * S(f / 9)], ...hold2((([x, y, z]) => [x, y, z + wide] as V3)(lerp3([0, 0.8, 0.34], [0, 1.95 + 0.03 * b, 0.12], u)), 0.15) }, t: f / 30, position: P15, rotationY: 0, look: [0, 4], ...exprs(f, [[0, "gasp"], [W.youre2 - 2, "laugh"]]) };
};
const s15b = sh("15b-win", CUT.s15b, CUT.s16a, move(CUT.s15b, CUT.s16a, [0.68, 1.0, 4.42], [0.66, 1.02, 4.32], [0.28, 1.24, 2.7], [0.27, 1.24, 2.7], 64, 63),
  ({ f }) => { const a = winA(f); return (<><Set f={f} taken={5} /><Hero f={f} a={a} rip={1} /><GoldBar matrix={barHeld(a, 0, 0.5)} /><Money f={f} /><Pouch matrix={mtx(POUCH)} /></>); });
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
const cheerA = (f: number): Act => { const b = Math.abs(S(f / 5)); return { pose: { root: [0, 0.03 * b, 0], hipL: [0, 0, 6], hipR: [0, 0, -6], spine: [-6, 0, 3 * S(f / 5)], head: [-10, 0, 0], ...hold2([0, 1.95 + 0.02 * b, 0.12], 0.15) }, t: f / 30, position: [-0.36, 0.03 * b, 3.05], rotationY: 178, expr: "laugh" }; };
const s16a = sh("16a-pick", CUT.s16a, CUT.s16b, move(CUT.s16a, CUT.s16b, [-0.42, 0.42, -0.55], [-0.4, 0.62, -0.5], [0.14, 0.78, 1.6], [0.16, 0.98, 1.6], 56, 52),
  ({ f }) => { const g = pickA(f), a = cheerA(f); return (<><Set f={f} taken={5} near={0.04} /><Hero f={f} a={a} rip={1} /><GoldBar matrix={barHeld(a)} /><Guard a={g} /><Money f={f} /><Pouch matrix={f < GRAB + 3 ? mtx(POUCH, [0, 0.5 * 0, 0]) : pouchHang(g)} /></>); }, { dof: { blur: 2.5, focus: [0.2, 0.9, 1.6] } });
const openA = (f: number): Act => {
  const o = ss(W.opens - 4, W.opens + 8, f);
  return { pose: liveOn({ ...GUARD_IDLE, spine: [2, 0, 0], neck: [2, 0, 0], head: [5, 0, 0], ikL: { hand: [0.06, 0.96, 0.3], pole: [0.9, 0.6, -0.2], rot: [-80, -40, 0] }, ikR: { hand: lerp3([-0.06, 1.2, 0.3], [-0.2, 1.2, 0.3], o), pole: [-0.9, 0.7, -0.2], rot: [-50, 30, 0] } }, f, 0.5), t: f / 30, position: GP, rotationY: GY, look: [0, -8], ...exprs(f, [[0, "deadpan"], [W.opens + 8, "eyebrow"]]) };
};
const palmPouch = (a: Act) => { const h = handPoint(GUARD, a, 1, [0, -0.06, 0.02]); return mtx([h.x - 0.0, h.y + 0.035, h.z], [0, 0.5, 0]); };
const facing = (d: number, y: number, side = 0): V3 => [GP[0] + Math.sin(GY * D2R) * d + Math.cos(GY * D2R) * side, y, GP[2] + Math.cos(GY * D2R) * d - Math.sin(GY * D2R) * side];
const s16b = sh("16b-open", CUT.s16b, CUT.s17a, move(CUT.s16b, CUT.s17a, facing(1.8, 1.44, -0.35), facing(1.65, 1.46, -0.3), [GP[0] - 0.03, 1.33, GP[2] - 0.1], [GP[0] - 0.03, 1.33, GP[2] - 0.1], 40),
  ({ f, cam }) => { const a = openA(f), m = palmPouch(a), o = ss(W.opens - 4, W.opens + 8, f), g = heap(); return (<><Set f={f} taken={5} near={0.04} /><Guard a={a} /><Pouch matrix={m} open={o} />{o > 0.3 ? <Gems list={g} matrix={m} /> : null}
    {o > 0.3 ? <><Glints f={f} q={camQuat(cam)} s={0.16} pts={g.slice(0, 7).map((d) => { const v = new THREE.Vector3(d.p[0], d.p[1] + 0.02, d.p[2]).applyMatrix4(m); return [v.x, v.y, v.z] as V3; })} /><pointLight position={[GP[0] - 0.12, 1.36, GP[2] - 0.3]} color="#cfeaff" intensity={1.6 * o} distance={1.6} decay={1.5} /></> : null}<Money f={f} /></>); }, { dof: { blur: 2.5, focus: [GP[0], 1.4, GP[2]] } });
// ================================================================ s17: forty million
const PALM: V3 = [0.1, 1.2, 1.2];
const s17a = sh("17a-diamonds", CUT.s17a, CUT.s17b, move(CUT.s17a, CUT.s17b, [0.02, 1.62, 0.86], [0.06, 1.55, 0.92], [0.1, 1.29, 1.23], [0.1, 1.3, 1.23], 47, 42),
  ({ f, cam }) => { const H = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1)), hm = H.clone().scale(new THREE.Vector3(1.35, 1.35, 1.35)).setPosition(PALM[0] + 0.12, PALM[1] - 0.02, PALM[2] + 0.01), m = mtx([PALM[0], PALM[1] + 0.012, PALM[2]], [0, 0.4, 0]), g = [...heap(34, 3, 0.07, 0.12, 0.034), ...BIG];
    return (<><Set f={f} taken={5} near={0.02} /><HandC matrix={hm} pose={HAND.open} skin={GUARD.skin} side={1} res={0.0018} /><Pouch matrix={m} open={1} /><Gems list={g} matrix={m} />
      <Glints f={f} q={camQuat(cam)} s={0.085} pts={g.filter((_, i) => i % 5 === 0).map((d) => { const v = new THREE.Vector3(d.p[0], d.p[1] + 0.01, d.p[2]).applyMatrix4(m); return [v.x, v.y, v.z] as V3; })} /><pointLight position={[-0.15, 1.75, 1.0]} color="#ffffff" intensity={1.1} distance={2} decay={1.4} /></>); }, { dof: { blur: 5, focus: [0.1, 1.3, 1.2] } });
const CL = W.forty2 + 36;
const shockA = (f: number): Act => {
  const u = ss(CUT.s17b + 4, CUT.s17b + 22, f), c = lerp3([0, 0.86, 0.3], [0, 0.6, 0.3], u), lose = ss(CL - 3, CL + 3, f);
  return { pose: { ...KNEEL, spine: [lerp(-2, 8, u), 0, 0], neck: [0, 0, 0], head: [lerp(-4, -12, u), 0, lerp(0, 4, u)], ...hold2([c[0], c[1] - 0.08 * lose, c[2]], lerp(0.15, 0.2, lose)) }, t: f / 30, position: P15, rotationY: 0, look: [0, 2], ...exprs(f, [[0, "laugh"], [CUT.s17b + 9, "deadpan"], [W.forty2 + 22, "shock"]]) };
};
const s17b = sh("17b-shock", CUT.s17b, CUT.s18a, move(CUT.s17b, CUT.s18a, [0.22, 1.42, 4.42], [0.14, 1.44, 4.18], [0.04, 1.1, 2.8], [0.04, 1.16, 2.8], 52, 48),
  ({ f }) => { const a = shockA(f), a0 = shockA(CL), p = new THREE.Vector3().setFromMatrixPosition(barHeld(a0)); return (<><Set f={f} taken={5} /><Hero f={f} a={a} rip={1} />{f <= CL ? <GoldBar matrix={barHeld(a)} /> : <GoldBar matrix={fall(f, CL, [p.x, p.y, p.z], [0.02, 0.1, 0.32], [0, 0, 0], [3, 0.5, 1])} />}<Money f={f} /></>); });
// ================================================================ s18: "Everybody jumps over it."
const sayA = (f: number): Act => ({ pose: liveOn({ ...GUARD_IDLE, spine: [0, 0, 0], head: [0, 0, 0], shL: [2, 0, 8], elL: -14, ikL: undefined, ikR: { hand: [-0.2, 1.16 + 0.012 * S(f / 8), 0.36], pole: [-0.9, 0.6, -0.2], rot: [-30, 20, 0] } }, f, 0.9), t: f / 30, position: GP, rotationY: GY, look: [0, 0], ...exprs(f, [[0, "deadpan"], [W.funny, "talk"], [W.funny + 12, "eyebrow"]]) });
const s18a = sh("18a-funny", CUT.s18a, CUT.s18b, move(CUT.s18a, CUT.s18b, facing(1.75, 1.5, 0.2), facing(1.55, 1.52, 0.16), [GP[0], 1.38, GP[2] - 0.06], [GP[0], 1.4, GP[2] - 0.06], 38),
  ({ f }) => { const a = sayA(f); return (<><Set f={f} taken={5} near={0.04} /><Guard a={a} /><Pouch matrix={pouchHang(a)} /><Money f={f} /></>); }, { dof: { blur: 2.5, focus: [GP[0], 1.5, GP[2]] } });
const REL = W.every2 + 10, GP2: V3 = [0.52, 0, 1.62], GY2 = yawTo(GP2, [0.12, 0, 1.2]);
const putA = (f: number): Act => { const sc = GUARD.height ?? 1, a0 = { position: GP2, rotationY: GY2 }, hi = toP([POUCH[0], 0.95, POUCH[2]], a0, sc), away = ss(REL + 6, REL + 20, f); return { pose: liveOn({ ...STAND, spine: [8 * (1 - away), 0, 0], head: [8, 0, 0], ikR: { hand: lerp3(hi, [-0.22, 0.86, 0.1], away), pole: [-0.9, 0.6, -0.3], rot: [-20, 0, 0] } }, f, 0.6), t: f / 30, ...a0, look: [0, -6 * (1 - away)], ...exprs(f, [[0, "deadpan"], [REL + 14, "smirk"]]) }; };
const s18b = sh("18b-loop", CUT.s18b, CUT.end, move(CUT.s18b, CUT.end, [-0.42, 0.4, -0.85], [-0.36, 0.34, -0.6], [0.12, 1.1, 2.4], [0.12, 1.02, 2.4], 57, 56),
  ({ f }) => { const g = putA(f), h0 = handPoint(GUARD, putA(REL), -1, [0, -0.06, 0.02]), t = Math.max(0, f - REL) / 30, y0 = h0.y - 0.155, y = Math.max(0, y0 - 4.9 * t * t), sit: Act = { pose: { ...KNEEL, spine: [16, 0, 0], head: [2, -18, 0], ikL: { hand: [0.2, 0.62, 0.22], rot: [-30, 0, 0] }, ikR: { hand: [-0.2, 0.62, 0.22], rot: [-30, 0, 0] } }, t: f / 30, position: [-0.6, 0, 2.75], rotationY: 165, expr: "shock" };
    return (<><Set f={f} taken={5} near={0.04} /><Hero f={f} a={sit} rip={1} /><Guard a={g} /><Actor s={NEXT} a={{ pose: liveOn(STAND, f, 1), t: f / 30, position: [0.05, 0, LINE_Z], rotationY: 180, look: [0, 4], expr: "wonder" }} gain={1} tint={0.25} seed={9} /><Pouch matrix={f <= REL ? pouchHang(g) : mtx([lerp(h0.x, POUCH[0], ss(0, 0.3, t)), y, lerp(h0.z, POUCH[2], ss(0, 0.3, t))], [0, 0.5 * (1 - ss(0, 0.3, t)), 0])} /></>); });

export const vaultShots = (): Shot[] => [s1, s2, s3a, s3b, s4, s5, s6a, s6b, s7, s8, s9, s10, s11, s12a, s12b, s12c, s13, s14a, s14b, s15a, s15b, s16a, s16b, s17a, s17b, s18a, s18b];
void BAR; void CASH; void GOLD; type _P = PoseInput; export type { _P };
