// What If 15, agent A: the rescue, 12..19. One street, one clock: rf(f) = the frame of the world here (stands at FZ while he holds his breath, goes on after the gasp).
import React from "react";
import * as THREE from "three";
import { getInputProps, staticFile } from "remotion";
import type { Shot } from "../../engine/Stage";
import { NOINK } from "../../engine/ink";
import { sunAt } from "../../world/last/sky";
import { Flock, Pigeon } from "../../world/last/birds";
import { SweatDrop } from "../../world/luck/kitB";
import { useImage } from "../../world/death/kitB";
import { Ball, SunTown, WallCam } from "../../world/stop/dayPropsA";
import { Truck } from "../../world/stop/truckA";
import { rbox } from "../../cast/toon";
import { memo } from "../../world/util";
import { Toon } from "../../world/vault/props";
import { youMats } from "../../cast/You";
import { HandC } from "../../world/usb/handC";
import { handM } from "../../world/vault/extras";
import { placed } from "../../world/death/actB";
import { BOY, HERO, TEEN } from "./cast";
import { Act, clamp01, D2R, exprs, FH, HAND, handPose, Hero, hnd, lerp, lerp3, Man, mixPose, move, mtx, PoseDef, runPose, S, sh, ss, STAND, toW, tt, u01, V3, wf, yawTo } from "./act";
import { CAMP } from "./shotsA_day";
import { CUT, W } from "./timeline";

const FZ = W.in3 + 6, RD = -0.15, SUN = sunAt(4, 67);
/** the world's frame number here: runs to FZ, stands, runs on after the gasp */
const rf = (f: number) => FZ + (wf(f) - wf(FZ));
const TZ = 1.6, tx = (r: number) => (r <= FZ ? 1.9 - ((FZ - r) / 30) * 9 : 1.9 + ((r - FZ) / 30) * 12.5);         // the truck's middle (its nose is 3.1 m ahead): it stands 4.6 m from the boy
const Lorry: React.FC<{ r: number; lights?: number }> = ({ r, lights = 1 }) => <Truck position={[tx(r), RD, TZ]} yaw={Math.PI / 2} wheel={tx(r) / 0.43} lights={lights} />;

// ---------------------------------------------------------------- the boy and his ball
const BK = 0.7, KEYS: [number, V3][] = [[770, [2.6, 0, -6.5]], [842, [7.7, 0, -5.45]], [FZ, [10, 0, 1.5]], [FZ + 60, [11.5, 0, 6]]];
const BX: V3 = [10, RD, 1.5];
const boyAt = (r: number) => { let i = 0; while (i < KEYS.length - 2 && r > KEYS[i + 1][0]) i++; const [a, p] = KEYS[i], [b, q] = KEYS[i + 1], t = clamp01((r - a) / (b - a)), v: V3 = lerp3(p, q, t), y1 = yawTo(KEYS[0][1], KEYS[1][1]), y2 = yawTo(KEYS[1][1], KEYS[2][1]), g = v[2]; return { p: [v[0], RD * ss(-5.42, -5.02, g) + 0.16 * Math.exp(-(((g + 5.15) / 0.28) ** 2)), v[2]] as V3, yaw: lerp(y1, y2, ss(832, 852, r)) }; };
const boyPose = (r: number): PoseDef => { const p = runPose((r - FZ) / 30 * 0.82 + 0.045); return { ...p, shL: [(p.shL as V3)[0] * 1.1, 0, 22], shR: [(p.shR as V3)[0] * 1.1, 0, -22] }; };
const Kid: React.FC<{ r: number; e: Act["expr"]; look?: V3; blink?: number }> = ({ r, e, look = [0, 4, 0], blink = 0 }) => { const b = boyAt(r); return <Man s={BOY} seed={71} ground={b.p[2] < -5.2 ? 0 : RD} a={{ pose: boyPose(r), position: b.p, rotationY: b.yaw, t: 100 + r / 30, look, expr: e, blink }} />; };
const ballAt = (r: number): V3 => { const q = boyAt(Math.min(r, FZ) + lerp(13, 20, ss(800, FZ, r))).p, o: V3 = r > FZ ? lerp3([q[0], 0, q[2]], [11.8, 0, 5.1], clamp01((r - FZ) / 26)) : q, h = Math.abs(S(((r - FZ) / 26) * Math.PI + 1.25)) * (r < 830 ? 0.3 : 0.48); return [o[0], (o[2] > -5.1 ? RD : 0) + 0.13 + h, o[2]]; };
const Bally: React.FC<{ r: number }> = ({ r }) => <Ball p={ballAt(r)} rot={[r / 5, 0.5, r / 9]} />;
const AIR: Pigeon[] = [[2.2, -6.2, 0.31], [1.2, -4.9, 0.66], [0.4, -7.6, 0.12], [3.4, 4.2, 0.45], [-1.6, -5.6, 0.8]].map(([x, z, s]) => ({ p: [x, 0, z] as V3, yaw: 90, seed: s }));
const Town: React.FC<{ at: V3; r: number; size?: number; birds?: boolean }> = ({ at, r, size = 9, birds = true }) => (<><SunTown target={at} size={size} sun={SUN} skip={[7, 8, 9]} />{birds ? <Flock birds={AIR} f={r} takeoff={FZ - 21} away={[1, 0, 0.1]} climb={46} scale={1.35} /> : null}</>);

// ---------------------------------------------------------------- the boy as a statue in the hero's arms: m = the frame of his feet
const Statue: React.FC<{ m: THREE.Matrix4; e?: Act["expr"]; pose?: PoseDef; blink?: number; look?: V3 }> = ({ m, e = "shock", pose, blink = 0, look = [0, 4, 0] }) => <group matrixAutoUpdate={false} matrix={m}><Man s={BOY} seed={71} shadow={false} a={{ pose: pose ?? boyPose(FZ), position: [0, 0, 0], rotationY: 0, t: 100 + FZ / 30, look, expr: e, blink }} /></group>;
const A0: V3 = [9.62, RD, 1.12], E: V3 = [16.5, 0, -5.95], DIR = yawTo(A0, E);
const inHero = (a: { position: V3; rotationY: number }, p: V3, r: V3) => new THREE.Matrix4().makeTranslation(...a.position).multiply(new THREE.Matrix4().makeRotationY(a.rotationY * D2R)).multiply(mtx(p, r.map((x) => x * D2R) as V3));
/** no hand further from the shoulder than the arm is long (else the wrist comes off the sleeve) */
const snug = (a: Act, hs: FH[]): FH[] => { const M = youMats(placed(HERO, a)).spine; return hs.map((h) => { const S0 = new THREE.Vector3(h.side * 0.168, 0.31, 0).applyMatrix4(M), w = new THREE.Vector3(...h.wrist).sub(S0), L = w.length(), mx = 0.462 * (HERO.height ?? 1); return L <= mx ? h : { ...h, wrist: S0.addScaledVector(w, mx / L).toArray() as V3 }; }); };
/** carrying: hugged to his right side, a little tilted */
const CARRY: { p: V3; r: V3 } = { p: [0.12, 0.38, 0.2], r: [-2, -4, 30] };
const heavy = (f: number, per = 25): PoseDef => { const p = (f / per) * 3.1416, s = S(p), c = Math.cos(p); return { ground: true, pelvis: [2, 5 * s, 3 * c], spine: [-7, -4 * s, 9], neck: [2, 0, -4], head: [4, 0, -4], hipL: [-19 * s - 5, 0, 5], knL: 16 + 26 * Math.max(0, c), hipR: [19 * s - 5, 0, -7], knR: 16 + 26 * Math.max(0, -c) }; };
const WR: V3 = [-0.33, 0.85, 0.27], WL: V3 = [0.03, 0.86, 0.33], DR: V3 = [0.72, -0.12, 0.42], DL: V3 = [-0.93, 0.02, 0.05], PR: V3 = [0.5, 0.1, -0.85], PL: V3 = [0, 0.1, -1];
const hug = (a: Act): FH[] => snug(a, [hnd(a, -1, WR, DR, PR, HAND.open, { pole: [-0.9, 0.6, -0.1] }), hnd(a, 1, WL, DL, PL, HAND.open, { pole: [0.8, 0.5, 0.1] })]);

// ---------------------------------------------------------------- 19: the phone (landscape) in the teenager's hands
const PH = { w: 0.166, h: 0.08, d: 0.009 };
const useRec = () => { const a = useImage(staticFile("stoptime/rec211.jpg")), b = useImage(staticFile("stoptime/rec212.jpg")); if (!a || !b) return null; return [a, b].map((im, i) => memo(`stop:rec${i}`, () => { const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return new THREE.MeshBasicMaterial({ map: t }); })); };
const PHG = handPose({ index: [4, 6, 12], middle: [0, 6, 12], ring: [-3, 8, 14], pinky: [-7, 10, 16], thumb: [0.088, 0.038, 0.034] });
const RecPhone: React.FC<{ m: THREE.Matrix4; second: boolean; f: number }> = ({ m, second, f }) => {
  const rec = useRec(); if (!rec) return null;
  const w = PH.w - 0.018, h = PH.h - 0.007, H2 = w / 1.7778, on = f % 24 < 15;
  return (<><Toon geo={rbox(PH.w, PH.h, PH.d, 0.0042)} color="#2a3040" matrix={m} hull={0.5} seed={81} /><group matrixAutoUpdate={false} matrix={m}>
    <mesh position={[0, 0, PH.d / 2 + 0.0016]} layers={NOINK} material={memo("stop:phBlack", () => new THREE.MeshBasicMaterial({ color: "#07080b" }))}><planeGeometry args={[PH.w - 0.007, h]} /></mesh>
    <mesh position={[0, 0, PH.d / 2 + 0.0026]} layers={NOINK} material={rec[second ? 1 : 0]}><planeGeometry args={[w * Math.min(1, h / H2), Math.min(h, H2)]} /></mesh>
    {on ? <mesh position={[-w / 2 + 0.047, h / 2 - 0.0115, PH.d / 2 + 0.0044]} layers={NOINK} material={memo("stop:recDot", () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.03, 0.02) }))}><circleGeometry args={[0.0048, 32]} /></mesh> : null}
    <mesh position={[-w / 2 + 0.047, h / 2 - 0.0115, PH.d / 2 + 0.0036]} layers={NOINK} material={memo("stop:recRing", () => new THREE.MeshBasicMaterial({ color: "#ffffff" }))}><ringGeometry args={[0.0062, 0.0074, 32]} /></mesh>
  </group></>);
};

/** the end of the rescue on the sidewalk at frame f (also the second recorded frame) */
const Landing: React.FC<{ f: number; look?: V3; e?: Act["expr"]; rot?: number }> = ({ f, look, e, rot }) => {
  const r = rf(f), k = u01(f, CUT.s18 - 26, W.sidewalk + 14), at: V3 = lerp3(lerp3(A0, E, 0.72), E, k), y = RD * ss(-4.95, -5.45, at[2]), down = ss(W.sidewalk + 12, (W.gasp - 3) - 5, f), g = ss(W.gasp - 1, W.gasp + 5, f), pant = g * S((f - W.gasp) / 4);
  const a: Act = { pose: [heavy(f), { pose: { ground: true, pelvis: [6, 0, 0], spine: [lerp(22, 30, g) - 3 * pant, 0, 6 * (1 - g)], neck: [-8, 0, 0], head: [lerp(-8, -24, g) + 2 * pant, 0, 0], hipL: [-34 + 10 * g, 0, 6], knL: 46 - 14 * g, hipR: [-34 + 10 * g, 0, -6], knR: 46 - 14 * g }, w: down }], position: [at[0], y, at[2]], rotationY: rot ?? lerp(DIR, 122, k), t: tt(f), look: look ?? [0, 4, 0], ...(e ? { expr: e, blink: 0 } : f >= W.gasp ? { expr: (f > W.gasp + 15 && Math.floor((f - W.gasp) / 6) % 2 ? "blowOut" : "gasp") as Act["expr"], blink: 0 } : exprs(f, [[0, "holdHurt"], [W.sidewalk + 2, "holdWide"], [(W.gasp - 3) - 6, "holdHurt"]])) };
  const w = { position: a.position, rotationY: a.rotationY }, feet = toW(w, [-0.5, 0, 0.14]), fm = new THREE.Matrix4().makeTranslation(feet[0], 0, feet[2]).multiply(new THREE.Matrix4().makeRotationY((a.rotationY + 14) * D2R)), cm = inHero(w, CARRY.p, CARRY.r), mix = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), s0 = new THREE.Vector3();
  cm.decompose(p0, q0, s0); fm.decompose(p1, q1, s0); mix.compose(p0.lerp(p1, down), q0.slerp(q1, down), new THREE.Vector3(1, 1, 1));
  const live = f >= W.gasp, st = ss(W.gasp, W.gasp + 9, f), kid = live ? { ...boyPose(FZ + (f - W.gasp) * 0.5 * (1 - st)) } : boyPose(FZ), bl = [W.gasp + 3, W.gasp + 9].reduce((m, c) => Math.max(m, Math.abs(f - c) <= 1 ? 1 : Math.abs(f - c) === 2 ? 0.5 : 0), 0);
  const kn = ss(W.gasp - 4, W.gasp + 6, f), L = hnd(a, 1, lerp3(lerp3(WL, [-0.1, 0.72, 0.36], down), [0.17, 0.6, 0.3], kn), lerp3(DL, [-0.05, -0.8, 0.5], kn), lerp3([0, 0.1, -1], [0, -0.5, -0.8], kn), HAND.open, { pole: [0.8, 0.6, 0] }), R = hnd(a, -1, lerp3(lerp3(WR, [-0.34, 0.74, 0.3], down), [-0.17, 0.6, 0.3], kn), lerp3(DR, [0.05, -0.8, 0.5], kn), lerp3(PR, [0, -0.5, -0.8], kn), HAND.open, { pole: [-0.8, 0.6, 0] }); 
  return (<><Hero f={f} a={a} ground={0} hands={snug(a, [R, L])} red={f < W.gasp ? 1 : 1 - 0.7 * ss(W.gasp, W.gasp + 22, f)} />
    <group matrixAutoUpdate={false} matrix={mix}><Man s={BOY} seed={71} shadow={down > 0.9} a={{ pose: live ? [kid, { pose: STAND, w: st }] : kid, position: [0, 0, 0], rotationY: 0, t: 100 + r / 30, look: [0, 4 + 6 * st, 0], expr: live && f > W.gasp + 9 ? "wonder" : "shock", blink: live ? bl : 0 }} /></group></>);
};
/** the two frames the teenager's phone has recorded (stills are taken with inputProps.rec = 211 | 212) */
/** 19: along the teenager's look: k metres behind (+) / before (-) his lens */
const Y19 = -71, at19 = (k: number, y: number, s: number): V3 => [20.4 - Math.sin(Y19 * D2R) * k - Math.cos(Y19 * D2R) * s, y, -7.0 - Math.cos(Y19 * D2R) * k + Math.sin(Y19 * D2R) * s];
const RecScene: React.FC<{ n: number }> = ({ n }) => (<><Town at={[13, 0.5, -2]} r={FZ} size={13} birds={false} />
  {n === 211 ? <><Truck position={[-3.5, RD, TZ]} yaw={Math.PI / 2} lights={1} /><Kid r={FZ} e="shock" look={[30, 4, 0]} /><Bally r={FZ} /></> : <><Truck position={[1.6, RD, TZ]} yaw={Math.PI / 2} lights={1} /><Landing f={W.gasp + 6} e="alarm" rot={112} look={[0, 10, 0]} /><Bally r={FZ + 4} /></>}</>);

export const shotsSave = (): Shot[] => {
  const K = (f: number) => boyAt(f).p, p12 = (f: number): V3 => { const k = K(f), t = u01(f, CUT.s12, CUT.s13); return [k[0] + lerp(2.7, 3.0, t), lerp(0.42, 0.62, t), lerp(-4.95, -3.95, t)]; }, l12 = (f: number): V3 => { const k = K(f), t = u01(f, CUT.s12, CUT.s13); return [k[0] - 0.5, lerp(0.72, 0.62, t), lerp(K(Math.min(f, 836))[2] + 0.05, -5.0, ss(818, CUT.s13 + 14, f))]; };
  const hx14 = (f: number): V3 => lerp3([-4.7, 0, -7.0], [-4.35, 0, -6.95], ss(CUT.s14, CUT.s14 + 24, f)), F14 = { position: [-4.35, 0, -6.95] as V3, rotationY: 58 };
  const T16 = (f: number) => lerp(0.13, 0.72, (f - CUT.s16) / (CUT.s18 - 26 - CUT.s16)), P16 = (f: number): V3 => lerp3(A0, E, T16(f));
  const at16 = (f: number): Act => ({ pose: heavy(f), position: P16(f), rotationY: DIR - 12, t: tt(f), look: [0, 2, 0], expr: "holdBig" });
  const LK = { position: E, rotationY: 160 };
  return [
    sh("s12", CUT.s12, CUT.s13, "day", [{ f: CUT.s12, cut: true, pos: p12, look: l12, fov: 46 }], ({ f }) => {
      const run = ss(W.into + 4, W.street + 8, f), h: Act = { pose: [STAND, { pose: runPose(tt(f)), w: run }], position: [lerp(-5.7, -2.6, ss(W.into + 4, CUT.s13 + 20, f)), 0, lerp(-8.2, -7.2, ss(W.kid, W.into, f))], rotationY: lerp(20, 84, ss(W.kid, W.into - 4, f)), t: tt(f), ...exprs(f, [[0, "neutral"], [W.ball, "alarm"]]) };
      return (<><Town at={[boyAt(f).p[0] - 2, 0.5, -5]} r={f - 90} size={9} birds={false} /><Hero f={f} a={h} cheeks={0} /><Kid r={f} e={f % 40 < 38 ? "smile" : "laugh"} look={[0, -6, 0]} /><Bally r={f} /></>);
    }),
    sh("s13", CUT.s13, CUT.s14, "day", move(CUT.s13, CUT.s14, [19.4, 0.98, -2.75], [19.1, 1.0, -2.15], [6, 1.0, -2.6], [6, 1.0, -1.55], 28), ({ f }) => (<><Town at={[8, 0.5, -1]} r={f - 90} size={9} birds={false} /><Lorry r={f} lights={f % 16 < 10 ? 1 : 0.25} /><Kid r={f} look={[lerp(20, -30, ss(CUT.s13 + 8, CUT.s13 + 20, f)), 6, 0]} e={f < CUT.s13 + 12 ? "smile" : "shock"} /><Bally r={f} /></>)),
    sh("s14", CUT.s14, CUT.s15, "day", [{ f: CUT.s14, cut: true, pos: (f: number) => toW(F14, [0.1, 1.47, lerp(2.35, 1.42, u01(f, CUT.s14, CUT.s15))]), look: (f: number) => toW(F14, [-0.12 + 0.1 * u01(f, CUT.s14, CUT.s15), lerp(1.53, 1.45, u01(f, CUT.s14, CUT.s15)), 0]), fov: 42 }], ({ f }) => {
      const up = ss(CUT.s14 + 3, CUT.s14 + 9, f) - ss(W.check2 - 2, W.check2 + 5, f), inh = ss(W.breathe3, FZ - 2, f), a: Act = { pose: { ...STAND, spine: [5 - 9 * inh, 0, 0], shL: [-6, 0, 12 + 6 * inh], shR: [8, 0, -12 - 6 * inh], elL: -30, elR: -30 }, position: hx14(f), rotationY: F14.rotationY, t: tt(f), look: [lerp(14, -50, up), lerp(0, 24, up), 0], ...exprs(f, [[0, "alarm"], [CUT.s14 + 7, "wary"], [W.check2 + 2, "determined"], [W.breathe3 + 1, "talk"], [FZ - 11, "holdWide"]]) };
      return (<><Town at={[-5, 1, -7]} r={rf(f)} size={6} /><WallCam p={[-10.4, 2.75, -8.52]} pan={48} tilt={-24} on /><Hero f={f} a={a} /></>);
    }),
    sh("s15", CUT.s15, CUT.s16, "day", move(CUT.s15, CUT.s16, [15.2, 1.95, 4.0], [14.1, 1.7, 3.0], [8.0, 0.75, 1.5], [8.6, 0.88, 1.42], 46), ({ f }) => {
      const up = ss(CUT.s15 + 10, W.heavier + 24, f) * 0.95 + 0.05 * S(f / 3) * ss(CUT.s15 + 10, CUT.s15 + 20, f), sag = ss(CUT.s15 + 14, CUT.s15 + 22, f) - 0.55 * ss(CUT.s15 + 26, CUT.s15 + 38, f), g = ss(CUT.s15, CUT.s15 + 8, f), b = boyAt(FZ);
      const pos: V3 = [9.5, RD, 1.38], a: Act = { pose: { ground: true, pelvis: [4, 0, 0], spine: [lerp(16, -10, up), 0, 0], neck: [-4, 0, 0], head: [-6, 0, 0], hipL: [-24 - 22 * sag, 0, 12], knL: 30 + 40 * sag, hipR: [-24 - 22 * sag, 0, -12], knR: 30 + 40 * sag }, position: pos, rotationY: 78, t: tt(f), look: [-4, lerp(-4, 4, up), 0], ...exprs(f, [[0, "holdBig"], [W.heavier + 6, "holdHurt"], [W.looks - 2, "holdWide"]]) };
      const m = new THREE.Matrix4().makeTranslation(b.p[0] - 0.02 * up, RD + 0.22 * up, b.p[2] + 0.2 * up).multiply(mtx([0, 0, 0], [0, b.yaw * D2R, 0])).multiply(mtx([0, 0, 0], [-0.12 * up, 0, 0.16 * up + 0.02 * S(f / 2.6) * up])), hy = 0.62 + 0.3 * up;
      const hs = [hnd(a, -1, [-0.19 - 0.15 * up, hy, lerp(0.22, 0.3, g)], [0.35, 0.05, 0.95], [0.95, 0, -0.3], HAND.open), hnd(a, 1, [0.2 - 0.17 * up, hy, lerp(0.22, 0.3, g)], [-0.35, 0.05, 0.95], [-0.95, 0, -0.3], HAND.open)];
      return (<><Town at={[7.5, 0.5, 1]} r={FZ} size={8} /><Lorry r={FZ} /><Bally r={FZ} /><Hero f={f} a={a} ground={RD} hands={snug(a, hs)} red={0.35} /><Statue m={m} /></>);
    }),
    sh("s16", CUT.s16, CUT.s17, "day", [{ f: CUT.s16, cut: true, pos: (f: number) => { const p = P16(f), k = u01(f, CUT.s16, CUT.s17); return [p[0] + lerp(2.5, 2.25, k), 1.42, p[2] - lerp(1.75, 1.6, k)] as V3; }, look: (f: number) => { const p = P16(f); return [p[0] - 0.05, 1.08, p[2] + 0.1] as V3; }, fov: 46 }], ({ f }) => {
      const a = { ...at16(f), ...exprs(f, [[0, "holdBig"], [W.thirty3 - 4, "holdWide"]]) };
      return (<><Town at={[10, 0.5, 0]} r={FZ} size={9} /><Lorry r={FZ} /><Bally r={FZ} /><Statue m={inHero(a, CARRY.p, CARRY.r)} /><Hero f={f} a={a} ground={RD} hands={hug(a)} red={lerp(0.45, 0.95, u01(f, CUT.s16, CUT.s17))} /></>);
    }),
    sh("s17", CUT.s17, CUT.s18, "day", [{ f: CUT.s17, cut: true, pos: (f: number) => toW({ position: P16(f), rotationY: DIR - 12 }, [-0.22, 1.5, lerp(1.9, 1.76, u01(f, CUT.s17, CUT.s18))]), look: (f: number) => toW({ position: P16(f), rotationY: DIR - 12 }, [-0.2, 1.42, 0]), fov: 38 }], ({ f }) => {
      const a = { ...at16(f), expr: "holdHurt" as const, blink: 0, look: [0, 0, 1.6 * S(f / 1.7)] as V3 }, m = inHero(a, [-0.17, 0.43, 0.1], [-2, 4, 17]);
      const D: [number, number, number, number][] = [[0.09, 1.66, 0.185, 0], [-0.07, 1.68, 0.18, 19], [0.17, 1.55, 0.13, 32], [-0.15, 1.6, 0.15, 44]];
      return (<><Town at={[P16(f)[0], 0.5, P16(f)[2]]} r={FZ} size={8} /><Lorry r={FZ} /><Bally r={FZ} /><Statue m={m} look={[14, 4, 0]} /><Hero f={f} a={a} ground={RD} hands={[hnd(a, -1, [-0.2, 0.74, -0.06], [0, -1, 0.2], [1, 0, 0], HAND.relaxed)]} red={1} />{D.map(([x, y, z, ph], i) => { const t = ((f + ph) % 52) / 52; return <SweatDrop key={i} at={toW(a, [x + 0.02 * t, y - 0.16 * t * t - 0.04, z + 0.03])} size={0.028} alpha={Math.min(1, t * 6, (1 - t) * 6)} />; })}</>);
    }),
    sh("s18", CUT.s18, CUT.s19, "day", [{ f: CUT.s18, cut: true, pos: (f: number) => lerp3([19.25, 1.42, -7.75], [18.95, 1.38, -7.55], 1 - (1 - u01(f, CUT.s18, CUT.s19)) ** 2), look: (f: number) => lerp3([16.0, 1.12, -5.55], [16.5, 1.0, -5.72], 1 - (1 - u01(f, CUT.s18, CUT.s19)) ** 2), fov: 47 }], ({ f }) => {
      const n = (getInputProps() as { rec?: number }).rec; if (n) return <RecScene n={n} />;
      const r = rf(f); return (<><Town at={[15, 0.5, -4]} r={r} size={10} /><Truck position={[f < W.gasp ? 1.9 : 1.9 + ((f - W.gasp) / 30) * 15, RD, TZ]} yaw={Math.PI / 2} wheel={(f - W.gasp) / 0.9} lights={1} /><Bally r={r} /><Landing f={f} /></>);
    }),
    sh("s19", CUT.s19, CUT.s20, "day", [{ f: CUT.s19, cut: true, pos: (f: number) => at19(lerp(0.07, 0.02, u01(f, CUT.s19, CUT.s20)), 1.52, 0), look: at19(-4, 1.0, 0), fov: 52 }], ({ f }) => {
      const c = at19(-0.4, 1.417, 0), m = new THREE.Matrix4().compose(new THREE.Vector3(c[0], c[1] + 0.0012 * S(f / 9), c[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.13, (180 + Y19) * D2R, 0.012 * S(f / 13), "YXZ")), new THREE.Vector3(1, 1, 1));
      const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(m), d = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).transformDirection(m).toArray() as V3;
      const arm = (s: 1 | -1) => { const x = -s, h: FH = { side: s, wrist: at(x * 0.142, -0.022, -0.02).toArray() as V3, dir: d(-x, 0.1, -0.04), palm: d(-x * 0.04, 0, 1), pose: PHG, s: 0.95 }, W0 = new THREE.Vector3(...h.wrist), el = at(x * 0.33, -0.22, 0.1), q = el.clone().applyMatrix4(handM(h).clone().invert()).normalize(), dir = el.clone().sub(W0).normalize(), mid = W0.clone().addScaledVector(dir, 0.19);
        return <React.Fragment key={s}><HandC matrix={handM(h)} pose={h.pose} skin={TEEN.skin} side={s} fore={[q.x, q.y, q.z]} gain={1} tint={0.3} res={0.0015} /><Toon geo={memo("stop:sleeve", () => new THREE.CylinderGeometry(0.052, 0.04, 0.3, 28, 1))} color={TEEN.hoodie ?? "#4f7fd0"} matrix={new THREE.Matrix4().compose(mid, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), new THREE.Vector3(1, 1, 1))} hull={0.6} seed={82} /></React.Fragment>; };
      return (<><Town at={[18, 0.5, -5]} r={rf(f)} size={10} birds={false} /><Landing f={Math.min(f, CUT.s19 + 30)} e={f % 30 < 15 ? "alarm" : "shock"} rot={112} look={[0, 8, 0]} />{arm(1)}{arm(-1)}<RecPhone m={m} second={f >= W.somebody + 12} f={f} /></>);
    }, { dof: { focus: 0.44, blur: 2.5 } }),
  ];
};
void BX; void BK;
