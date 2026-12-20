// What If 12 "Million by Midnight", shots 10-22: $1.07, the candy bar, ten seconds, "Plus tax.", zero, the loop. Hard cuts; one smooth camera move per shot.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { taper } from "../../cast/toon";
import { HandC } from "../../world/usb/handC";
import { Toon } from "../../world/vault/props";
import { handM } from "../../world/vault/extras";
import { Supercar } from "../../world/ten/showroom";
import { CandyBar, Card, GoldWatchB, LedClock, onWrist, Receipt, RC } from "../../world/midnight/kit";
import { Couch, Tv } from "../../world/midnight/loot";
import { BikeAt, CandyRack, Checkout, COUCHES, Hall, HALL, NightTown, RACK, REG } from "../../world/midnight/places";
import { handPoint } from "../../world/death/actB";
import { Act, balance, cardAt, cardW, cu, says, clamp01, CUT, Ex, exprs, faceTo, FH, HAND, Hero, hnd, holdCard, hop, ledAt, lerp, lerp3, liveOn, mixPose, move, mtx, P, POINT, runPose, S, sh, SPLAY, ss, STAND, tt, u01, V3, toW } from "./act";
import { CAM0, Loot, LOOT, StrangerCard } from "./shotsA";
import { CASHIER, HERO } from "./cast";
import { W } from "./timeline";
const e = (f: number, k: [number, Ex][]) => exprs(f, k);
const wob = (f: number) => 0.03 * S(f / 8);

// ================================================================ s10: 11:58; the card
const s10a = sh("10a-1158", CUT.s10a, CUT.s10b, "interior", move(CUT.s10a, CUT.s10b, [0.2, 3.4, -3.2], [0.08, 3.6, -4.0], [0, 4.2, HALL.z0], [0, 4.24, HALL.z0], 46, 45),
  ({ f }) => (<Hall time={f < W.eleven + 5 ? "11:57" : "11:58"} flick={f} target={[0, 2, -6]} />));
const PC: V3 = [0, 0.02, 2.31];
const sitA = (f: number, x: Partial<Act> = {}): Act => ({ pose: liveOn({ root: [0, -0.235, -0.05], pelvis: [-8, 0, 0], spine: [4, 0, 0], neck: [2, 0, 0], head: [2, 0, 0], hipL: [-80, 0, 9], knL: 80, ftL: 0, hipR: [-80, 0, -9], knR: 80, ftR: 0, shL: [10, 0, 22], elL: -50 }, f, 1), t: tt(f), position: PC, rotationY: 4, ...x });
const s10b = sh("10b-check", CUT.s10b, CUT.s11, "interior", move(CUT.s10b, CUT.s11, [0.75, 1.42, 4.35], [0.6, 1.36, 4.1], [-0.06, 1.0, 2.3], [-0.06, 1.02, 2.3], 47, 44),
  ({ f }) => { const u = ss(CUT.s10b, W.check + 6, f), a = sitA(f, { look: [-9 * u, -10 * u], ...e(f, [[0, "laugh"], [W.check + 4, "curious"], [W.card2 + 8, "worried"]]) }), m = faceTo(toW(a, lerp3([-0.3, 0.72, 0.4], [-0.14, 1.06, 0.48], u)), toW(a, [0.02, 1.35, 0.1]), 0, 0), h = holdCard(m, { along: 0.03 });
    return (<><Hall time="11:58" target={[0, 1, 2.2]} skip={[3, 4]} flick={f} /><Hero a={a} hands={[h]} watch={[0, 0.3, 1]} ground={-50} /><Card matrix={m} v={1.07} glow={0} /></>); }, { dof: { blur: 2.5, focus: [0, 1.1, 2.5] } });
// ================================================================ s11: one dollar and seven cents
const A11 = { position: PC, rotationY: 4 }, C11 = cu(A11, 1.32, 1.1);
const s11 = sh("11-107", CUT.s11, CUT.s12, "interior", C11.cam(CUT.s11, CUT.s12, 0.18),
  ({ f }) => { const sk = ss(W.seven1, W.seven1 + 10, f), a = sitA(f, { look: [0, -6], ...e(f, [[0, "worried"], [W.d1 + 4, "shock"], [W.cents1 + 4, "scream"]]) }), p = C11.at(0.44, 0.645, 0.5), c = cardW([p[0], p[1] + 0.004 * sk * S(f * 1.9), p[2]], C11.pos, { roll: 0.02 * S(f / 9) + 0.01 * sk * S(f * 2.2) });
    return (<><Hall time="11:58" target={[0, 1, 2.2]} skip={[3, 4]} flick={f} led={false} /><Hero a={a} hands={[c.h, hnd(a, 1, lerp3([0.3, 0.8, 0.3], [0.27, 1.16, 0.18], sk), [-0.15, 1, 0.1], [-0.9, 0, 0.3], SPLAY)]} ground={-50} /><Card matrix={c.m} v={1.07} glow={0.8} k={1.2} /></>); }, { dof: { blur: 2.5, focus: [0, 1.15, 2.7] } });
// ================================================================ the till: the cashier behind it
const CP: V3 = [0.5, 0, -4.78];
const cash = (f: number, ex: [number, Ex][] = [[0, "deadpan"]], look: [number, number] = [-8, 0]): Act => ({ pose: liveOn({ ...STAND, shL: [-24, 0, 14], elL: -42, shR: [-24, 0, -14], elR: -42 }, f, 0.5), t: tt(f), position: CP, rotationY: -12, look, ...e(f, ex) });
const Cashier: React.FC<{ a: Act }> = ({ a }) => <P s={CASHIER} a={a} seed={6} />;
const HT: V3 = [-0.2, 0, -2.98];                          // the hero at the gap in the counter
const s12 = sh("12-run", CUT.s12, CUT.s13, "interior", move(CUT.s12, CUT.s13, [-0.28, 1.42, -4.5], [-0.22, 1.42, -4.42], [-0.85, 1.15, 0], [-0.5, 1.22, -1], 56, 52),
  ({ f }) => { const t = (f - CUT.s12) / 30, D = 1.25, u = clamp01(t / D), st = ss(D - 0.12, D + 0.06, t), z = lerp(3.2, -2.75, u), x = lerp(-1.0, -0.42, ss(0.55, 1, u)), a: Act = { pose: [{ pose: runPose, t }, { pose: { ...STAND, spine: [16, 0, 0], head: [-10, 0, 0], shL: [-60, 0, 12], elL: -30, shR: [-60, 0, -12], elR: -30 }, w: st }], t: tt(f), position: [x, 0, z], rotationY: 180 - 6 * (1 - st), ...e(f, [[0, "panic"], [W.register + 4, "shout"]]) };
    return (<><Checkout time="11:58" target={[-0.8, 1, 0]} size={7} out /><Hero a={a} watch={[0, 0, -1]} /></>); });

// ================================================================ s13: the cheapest thing there is
const TGT = (i: number): V3 => { const p = RACK.tag(i); return [p[0] + 0.05, p[1] - 0.04, p[2] + 0.03]; };
const STEP = [W.cheapest + 2, W.cheapest + 12, W.cheapest + 22, W.candy - 4];
const fingerAt = (f: number): V3 => { let p = TGT(0); p = [p[0] - 0.12, p[1] - 0.05, p[2] + 0.1]; for (let i = 0; i < 4; i++) { const q = ss(STEP[i] - 7, STEP[i], f); const g = TGT(i); p = [lerp(p[0], g[0], q), lerp(p[1], g[1], q) , lerp(p[2], g[2] + 0.045 * S(Math.PI * q), q)]; } return p; };
const s13 = sh("13-candy", CUT.s13, CUT.s14, "interior", [{ f: CUT.s13, cut: true, pos: (f) => lerp3([-1.12, 1.5, -2.05], [-0.74, 1.24, -2.72], ss(W.candy - 14, W.ninety + 2, f) * 0.94 + 0.06 * u01(f, CUT.s13, CUT.s14)), look: (f) => lerp3([-1.1, 1.14, -3.6], [-0.69, 1.02, -3.45], ss(W.candy - 14, W.ninety + 2, f)), fov: (f) => lerp(50, 42, ss(W.candy - 14, W.ninety + 2, f)) }],
  ({ f }) => { const tip = fingerAt(f), tap = 0.012 * Math.max(0, S((f - W.ninety) / 2.4)) * ss(W.ninety - 2, W.ninety, f) * (1 - ss(W.ninety + 14, W.ninety + 18, f)), dir = new THREE.Vector3(-0.32, 0.42, -0.85).normalize(), s = 1.2, L = 0.158 * s, w: V3 = [tip[0] - dir.x * (L + tap), tip[1] - dir.y * (L + tap), tip[2] - dir.z * (L + tap)];
    const h: FH = { side: -1, wrist: w, dir: [dir.x, dir.y, dir.z], palm: [-0.55, -0.75, -0.2], pose: POINT, s }, M = handM(h), X = new THREE.Vector3().setFromMatrixColumn(M, 0).normalize(), sl = new THREE.Matrix4().compose(new THREE.Vector3(...w).addScaledVector(X, -0.22), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), X), new THREE.Vector3(1, 1, 1));
    return (<><Checkout time="11:59" target={[-1, 1, -3.4]} size={3} /><CandyRack hot={ss(W.candy - 6, W.candy + 4, f)} bump={ss(W.ninety, W.ninety + 4, f) * (1 - ss(W.ninety + 6, W.ninety + 14, f))} /><Cashier a={cash(f, [[0, "deadpan"]], [30, -10])} />
      <HandC matrix={M} pose={POINT} skin={HERO.skin} side={-1} /><Toon geo={taper(0.062, 0.05, 0.4, 0.04, 3)} color={HERO.hoodie} matrix={sl.multiply(new THREE.Matrix4().makeTranslation(0, -0.2, 0))} seed={12} /></>); }, { dof: { blur: 2, focus: [-0.9, 1.05, -3.45] } });

// ================================================================ s14: the math
const A14 = { position: HT, rotationY: 180 }, C14 = cu(A14, 1.6, 1.41);
const s14 = sh("14-math", CUT.s14, CUT.s15a, "interior", C14.cam(CUT.s14, CUT.s15a, 0.14),
  ({ f }) => { const think = 1 - ss(W.left2 - 4, W.left2 + 4, f), a: Act = { pose: liveOn({ ...STAND, head: [lerp(4, -10, think), 0, lerp(0, 6, think)] }, f, 1), t: tt(f), ...A14, look: [0, 0], ...e(f, [[0, "curious"], [W.eight - 2, "worried"], [W.left2 + 2, "shock"]]) }, c = cardW(C14.at(0.27, 0.65, 0.48), C14.pos), p = C14.at(0.75, 0.655, 0.48), b = faceTo(p, C14.pos, 0.1 + wob(f), 0, 1.1), w = p.map((v, i) => v - a.position[i]) as V3, lp: V3 = [-w[0], w[1], -w[2]];
    return (<><Checkout time="11:59" target={[-0.3, 1, -2.8]} size={5} out /><Hero a={a} hands={[c.h, hnd(a, 1, [lp[0] + 0.03, lp[1] - 0.17, lp[2] - 0.05], [-0.15, 1, 0.12], [-0.05, 0.1, 1], mixPose(HAND.open, HAND.relaxed, 0.6))]} /><Card matrix={c.m} v={1.07} glow={0.35} /><CandyBar matrix={b} glow={0.25} /></>); }, { dof: { blur: 2.5, focus: [-0.2, 1.4, -3.2] } });
// ================================================================ s15: the car, the watch, everything
const CARO: V3 = [-0.9, -0.18, 11.3], T15 = W.car2 - 4;
const yank = (f: number, t0: number) => { const t = Math.max(0, f - t0) / 30; return 11 * t * t; };
const s15a = sh("15a-car", CUT.s15a, CUT.s15b, "interior", move(CUT.s15a, CUT.s15b, [-0.95, 1.5, 0.9], [-0.95, 1.55, 1.5], [-0.95, 1.2, 9], [-0.95, 1.45, 9], 48, 47),
  ({ f }) => { const q = yank(f, T15), sk = ss(CUT.s15a + 2, T15, f) * 0.02 * S(f * 1.7), r = ss(T15 - 2, T15 + 8, f), a: Act = { pose: liveOn({ ...STAND, spine: [6 - 10 * r, 0, 0], head: [-10 * r, 0, 0], shL: [-60 - 60 * r, 0, 20], elL: -16, shR: [-60 - 60 * r, 0, -20], elR: -16 }, f, 1), t: tt(f), position: [-0.45, 0, 3.6], rotationY: -10, expr: "shock" };
    return (<><Checkout time="11:59" target={[-0.9, 1, 4]} size={8} out open={0} /><group position={[CARO[0], CARO[1] + q, CARO[2]]} rotation={[sk, 1.35, sk + 0.25 * Math.min(1, q / 3)]}><Supercar color="#c4151b" /></group><Hero a={a} watch={[1, 0, 0]} /></>); });
const POP = W.watch2 + 5, ALL = W.everything2;
const C15 = cu(A14, 1.45, 1.36);
const s15b = sh("15b-everything", CUT.s15b, CUT.s16a, "interior", C15.cam(CUT.s15b, CUT.s16a, 0.14),
  ({ f }) => { const n = Math.max(0, f - POP) / 30, d = ss(ALL + 4, ALL + 16, f), a: Act = { pose: liveOn({ ...STAND, head: [lerp(-2, 6, d), 0, 4 * d], spine: [4 * d, 0, 0] }, f, 1), t: tt(f), ...A14, look: [8 * (1 - d), -4 * d], ...e(f, [[0, "shock"], [ALL + 6, "sad"]]) }, w = ss(ALL + 2, ALL + 12, f), L = hnd(a, 1, lerp3([0.22, 1.3, 0.3], [0.3, 0.86, 0.1], w), lerp3([-0.12, 1, -0.05], [0, -1, 0.1], w), lerp3([0.1, 0, -1], [-1, 0, 0], w), mixPose(SPLAY, HAND.relaxed, w), { pole: [0.55, 0.3, 0.35] });
    const c = cardW(C15.at(0.3, 0.65, 0.47), C15.pos), wm = onWrist(HERO, a, [L, c.h], [0, 0, -1]), q = 10 * n * n, wp = new THREE.Vector3().setFromMatrixPosition(wm), gone = f >= POP, wr = new THREE.Matrix4().makeRotationY(Math.PI + n * 14).multiply(new THREE.Matrix4().makeRotationX(n * 9));
    return (<><Checkout time="11:59" target={[-0.3, 1, -2.8]} size={5} out /><Hero a={a} hands={[c.h, L]} /><Card matrix={c.m} v={1.07} glow={0.35} />{q < 3 ? <GoldWatchB matrix={gone ? new THREE.Matrix4().makeTranslation(wp.x + 0.1 * n, wp.y + q + 0.06 * ss(0, 0.1, n), wp.z - 0.12 * ss(0, 0.2, n)).multiply(wr) : wm} t={11.99} /> : null}</>); }, { dof: { blur: 1.5, focus: [-0.2, 1.4, -3.1] } });
// ================================================================ s16, s17: ten seconds; buy it anyway
const s16a = sh("16a-ten", CUT.s16a, CUT.s16b, "interior", move(CUT.s16a, CUT.s16b, [0.05, 1.95, -2.7], [-0.12, 2.1, -3.1], [-0.2, 2.34, -5.88], [-0.2, 2.38, -5.88], 45, 43),
  ({ f }) => (<><Checkout time={ledAt(f)} pulse={Math.max(0, S(((f - W.ten) / 31) * Math.PI * 2))} /><Cashier a={cash(f)} /></>));
const SLAM = W.buy2 + 3, SPOT: V3 = [-0.12, 0.966, -3.84];
const s16b = sh("16b-buy", CUT.s16b, CUT.s17, "interior", move(CUT.s16b, CUT.s17, [-0.3, 1.42, -4.86], [-0.28, 1.4, -4.74], [-0.25, 1.03, -3.3], [-0.25, 1.01, -3.3], 57, 55),
  ({ f }) => { const d = ss(SLAM - 5, SLAM, f), n = Math.max(0, f - SLAM), j = 0.02 * Math.exp(-n / 3) * Math.abs(S(n / 1.4)) * (f > SLAM ? 1 : 0), a: Act = { pose: liveOn({ ...STAND, spine: [lerp(-4, 20, d), 0, 0], head: [lerp(-4, -14, d), 0, 0] }, f, 0.6), t: tt(f), position: [-0.2, 0, -3.02], rotationY: 180, ...e(f, [[0, "determined"], [SLAM, "shout"], [W.buy2 + 16, "grim"]]) };
    const p = lerp3([-0.06, 1.5, -3.4], SPOT, d), bm = mtx([p[0], p[1] + j, p[2]], [lerp(-0.3, -Math.PI / 2, d), Math.PI + 0.1, 0], 1.15), R: FH = { side: -1, wrist: [p[0] + 0.03, p[1] + 0.055 + j, p[2] + 0.2], dir: [-0.1, -0.12 - 0.1 * (1 - d), -1], palm: [0, -1, 0.1], pose: mixPose(HAND.open, HAND.rest, d), pole: [-0.9, 0.4, -0.3], s: 1.2 };
    const card = mtx(lerp3([-0.5, 1.3, -3.4], [-0.39, 0.956, -3.88], d), [lerp(-0.3, -Math.PI / 2, d), Math.PI - 0.14, 0]), L: FH = { side: 1, wrist: lerp3([-0.5, 1.2, -3.3], [-0.42, 1.005, -3.66], d), dir: [0.1, -0.15, -1], palm: [0, -1, 0.1], pose: HAND.rest, pole: [0.9, 0.4, -0.3], s: 1.2 };
    return (<><Checkout time={ledAt(f)} target={[-0.3, 1, -3]} size={4} out /><Hero a={a} hands={[R, L]} /><CandyBar matrix={bm} glow={0.3} /><Card matrix={card} v={1.07} glow={0.2} /></>); });
const s17 = sh("17-eyes", CUT.s17, CUT.s18a, "interior", move(CUT.s17, CUT.s18a, [-0.2, 1.5, -4.35], [-0.2, 1.5, -4.18], [-0.2, 1.5, -3], [-0.2, 1.5, -3], 40, 36),
  ({ f }) => { const c = ss(W.close, W.eyes, f), a: Act = { pose: liveOn({ ...STAND, spine: [4, 0, 0.8 * S(f * 1.6) * c], head: [4 * c, 0, 1.2 * S(f * 1.3) * c], root: [0, 0.01 * c, 0] }, f, 0.6), t: tt(f), position: HT, rotationY: 180, ...e(f, [[0, "worried"], [W.close + 3, "braceShut"]]) }, H = [1, -1].map((s) => hnd(a, s as 1 | -1, lerp3([s * 0.3, 0.9, 0.2], [s * 0.1, 1.1, 0.34], c), [-s * 0.3, 1, 0.1], [-s, 0, -0.1], FISTY));
    return (<><Checkout time={ledAt(f)} target={[-0.3, 1, -2.8]} size={5} out /><Hero a={a} hands={H} /></>); }, { dof: { blur: 3, focus: [-0.2, 1.5, -3.1] } });
import { FIST as FISTY } from "./act";

// ================================================================ s18: two words
const tax = (f: number) => says(f, "deadpan", [[W.plus - 1, W.plus + 7], [W.tax - 1, W.taxEnd - 4]]);
const s18a = sh("18a-cashier", CUT.s18a, CUT.s18b, "interior", move(CUT.s18a, CUT.s18b, [0.0, 1.5, -2.75], [0.16, 1.52, -3.2], [0.42, 1.36, -4.8], [0.46, 1.38, -4.8], 45, 40),
  ({ f }) => (<><Checkout time={ledAt(f)} target={[0.4, 1, -4.4]} size={3.5} led={false} /><CandyRack taken /><Cashier a={{ ...cash(f, [[0, "deadpan"]], [2, 0]), ...tax(f) }} /><CandyBar matrix={mtx([-0.17, 0.966, -3.72], [-Math.PI / 2, 0.1, 0], 1.15)} /></>), { dof: { blur: 2, focus: [0.45, 1.5, -4.7] } });
const s18b = sh("18b-tax", CUT.s18b, CUT.s19, "interior", move(CUT.s18b, CUT.s19, [0.3, 1.47, -3.55], [0.32, 1.46, -3.72], [0.49, 1.43, -4.8], [0.49, 1.42, -4.8], 32, 27),
  ({ f }) => (<><Checkout time={ledAt(f)} target={[0.4, 1, -4.4]} size={3.5} led={false} /><Cashier a={{ ...cash(f, [[0, "deadpan"]], [3, 0]), ...tax(f) }} /></>), { dof: { blur: 4, focus: [0.48, 1.45, -4.62] } });

// ================================================================ s19: the receipt
const PR: V3 = [REG[0] - 0.165, REG[1] + 0.213, REG[2] + 0.16];
const s19 = sh("19-receipt", CUT.s19, CUT.s20, "interior", move(CUT.s19, CUT.s20, [0.1, 1.42, -2.86], [0.16, 1.36, -3.02], [PR[0] + 0.01, PR[1] + 0.13, PR[2]], [PR[0] + 0.005, PR[1] + 0.12, PR[2]], 40, 36),
  ({ f }) => { const q = clamp01((f - CUT.s19 + 8) / 44), st = Math.floor(q * 12) / 12 + ss(0.4, 1, (q * 12) % 1) / 12; return (<><Checkout time={ledAt(f)} target={[0.2, 1, -3.6]} size={2.5} /><Cashier a={cash(f, [[0, "deadpan"]], [0, -6])} /><Receipt matrix={mtx([PR[0], PR[1], PR[2]], [-0.1, -0.06, 0.004 * S(f * 2)])} u={Math.min(1, st)} curl={0.6} /></>); }, { dof: { blur: 3.5, focus: PR } });

// ================================================================ s20: zero
const A20 = { position: HT, rotationY: 180 }, C20 = cu(A20);
const s20 = sh("20-zero", CUT.s20, CUT.s21, "interior", C20.cam(CUT.s20, CUT.s21, 0.16),
  ({ f }) => { const z = ss(W.zero + 4, W.zero + 10, f), a: Act = { pose: liveOn({ ...STAND, head: [2, 0, 0], spine: [-2 * z, 0, 0] }, f, 1), t: tt(f), ...A20, look: [-2, -6], ...e(f, [[0, "worried"], [W.zero + 3, "gasp"]]) }, c = cardW(C20.at(0.44, 0.645), C20.pos, { roll: 0.012 * S(f * 1.6) * (1 - z) });
    return (<><Checkout time={ledAt(f)} target={[-0.3, 1, -2.8]} size={5} out /><Hero a={a} hands={[c.h]} /><Card matrix={c.m} v={balance(f)} glow={0.6 + 0.4 * z} k={1.2} /><pointLight position={[-0.2, 1.3, -3.9]} color="#5dff86" intensity={0.6 * z} distance={2.2} decay={1.4} /></>); }, { dof: { blur: 2.5, focus: [-0.2, 1.35, -3.35] } });
// ================================================================ s21, s22: everything is his; the loop
const DROP = [0, 1, 2, 4, 5, 3, -3].map((o) => CUT.s21 + 3 + o * 4);
const dropY = (i: number, f: number) => { const t = (DROP[i] + 8 - f) / 30, n = Math.max(0, f - DROP[i] - 8); return t > 0 ? 26 * t * t + 5 * t : 0.14 * Math.exp(-n / 4) * Math.abs(S(n / 2.7)); };
const s21 = sh("21-all", CUT.s21, CUT.s22, "night", move(CUT.s21, CUT.s22, [-3.2, 1.3, -3.5], [-2.75, 1.3, -3.4], [1.2, 1.4, -3.3], [1.2, 1.38, -3.3], 53, 50),
  ({ f }) => { const j = hop(f, 16, 0.24), a: Act = { pose: j.pose, t: tt(f), position: [0.35, -0.15 + j.y, -3.25], rotationY: -90, expr: "laugh" }, r = handPoint(HERO, a, -1, [0, -0.05, 0.03]).toArray() as V3;
    return (<><NightTown target={[1, 1, -3.2]} t={12.02} /><Hero a={a} watch={[-1, 0, 0]} wt={12.02} ground={-0.15} /><Loot dy={(i) => dropY(i, f)} /><Receipt matrix={mtx(r, [0.1, -Math.PI / 2, 0.1 * S(f / 3)])} curl={0.8} /></>); });
void LOOT; void RC; void LedClock; void Tv;
const PE: V3 = [0.45, 0, -5.95];
const A22 = { position: PE, rotationY: -90 }, C22 = cu(A22, 1.42, 1.25);
const back = (f: number) => u01(f, W.taxes + 8, CUT.end - 4);
const s22 = sh("22-loop", CUT.s22, CUT.end, "night", [{ f: CUT.s22, cut: true, pos: (f) => lerp3(lerp3(toW(A22, [0, 1.25, 1.56]), C22.pos, u01(f, CUT.s22, W.taxes + 8)), CAM0.pos, back(f)), look: (f) => lerp3(C22.look, CAM0.look, back(f)), fov: (f) => lerp(43, CAM0.fov, back(f)) }],
  ({ f }) => { const g = f - CUT.end, a: Act = { pose: liveOn({ ...STAND, spine: [-2, 0, 3 * S(f / 9)], head: [4, 0, 6 * S(f / 9)] }, f, 1), t: tt(f), ...A22, look: [0, -4], ...says(f, f < W.thank ? "tender" : f >= W.taxesEnd ? "smile" : "neutral", [[W.thank, W.thank + 8], [W.thank + 11, W.taxes - 3], [W.taxes, W.taxes + 8], [W.taxes + 11, W.taxesEnd - 2]]) };
    const q = C22.at(0.5, 0.745, 0.36), m = mtx([q[0], q[1], q[2]], [0.02, -Math.PI / 2, 0.03 * S(f / 9)]), ly = q[1];
    const H = [1, -1].map((s) => hnd(a, s as 1 | -1, [s * 0.2, ly + 0.015, 0.32], [-s * 0.75, 0.35, 0.3], [-s * 0.3, 0, -1], HAND.relaxed));
    return (<><NightTown target={[0, 1, -6.6]} t={12.03} clock={false} /><Hero a={a} hands={H} /><Receipt matrix={m} curl={0.3} /><StrangerCard f={g} v={balance(f)} /></>); }, { dof: { blur: (f) => lerp(2.5, 5, back(f)), focus: (f: number) => lerp3([0.3, 1.45, -5.97], [0.1, 1.5, -7.1], back(f)) } as Shot["dof"] });
export const shotsB = (): Shot[] => [s10a, s10b, s11, s12, s13, s14, s15a, s15b, s16a, s16b, s17, s18a, s18b, s19, s20, s21, s22];
