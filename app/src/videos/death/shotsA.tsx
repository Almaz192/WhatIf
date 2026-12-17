// What If 10 "Faked Death", agent A: the river (s1a, s1b, s7a), the office (s2b, s3, s13, s14, s15) and the car (s4, s5a).
// shotsA() tiles 0-123, 217-690, 993-1076, 1676-2196. Hard cuts. Everything is a pure function of the frame.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import type { V3 } from "../../engine/camera";
import type { ExprName } from "../../cast/face";
import type { IK, PoseDef, PoseInput } from "../../cast/rig";
import { DIM } from "../../cast/rig";
import { You, YouSpec, youMats } from "../../cast/You";
import { mixHex } from "../../cast/toon";
import { NOINK } from "../../engine/ink";
import { memo, useCamRange } from "../../world/util";
import { HAND, HandC, handPose, HandPose, HideHands, mixPose } from "../../world/usb/handC";
import { Cup, CUP_S, foreOf, HeldCup, holdCup, HS, Hold, wristFor } from "../../world/death/cupA";
import { CamRack, CHAIR, DK, Office, OF, SEATY } from "../../world/death/officeA";
import { Beams, Bubbles, CarState, DockSet, Halo, Splash, WL } from "../../world/death/dockA";
import { SedanA } from "../../world/death/sedanA";
import { BadgeWallet, Cabin, Envelope, SEAT_F, SEAT_R, WHEEL } from "../../world/death/carA";
import { TextPhone } from "../../world/death/textPhoneB";
import { canvasTex } from "../../world/sleep/nightsKit";
import { COP, FIANCEE, HERO_RICH, HERO_SEED, OFFICERS, PARTNER } from "./cast";
import { CUT, TOTAL, W } from "./timeline";

const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const Near: React.FC<{ n?: number; far?: number }> = ({ n = 0.05, far = 1200 }) => { useCamRange(n, far); return null; };
const compose = (p: V3, q: THREE.Quaternion, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(...p), q, new THREE.Vector3(s, s, s));
const quat = (rx: number, ry: number, rz: number, o: THREE.EulerOrder = "YXZ") => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, o));
/** expressions change only on a closed blink of both eyes */
const exprs = (f: number, keys: [number, ExprName][]): { expr: ExprName; blink?: number } => {
  let e = keys[0][1], blink: number | undefined;
  for (let i = 1; i < keys.length; i++) { if (f >= keys[i][0]) e = keys[i][1]; const d = Math.abs(f - keys[i][0]); if (d < 3) blink = Math.max(blink ?? 0, d <= 1 ? 1 : 0.5); }
  return { expr: e, blink };
};
/** one smooth move from a to b over the whole shot (eased, starting a little before and ending a little after it) */
const move = (a: V3, b: V3, f0: number, f1: number, pad = 8) => (f: number): V3 => lerp3(a, b, ss(f0 - pad, f1 + pad, f));

// ---------------------------------------------------------------- people
type Act = { pose: PoseInput; t: number; position: V3; rotationY: number; look?: [number, number, number?]; expr?: ExprName; blink?: number; reachL?: IK; reachR?: IK };
const placed = (s: YouSpec, a: Act) => ({ pose: a.pose, t: a.t, position: a.position, rotationY: a.rotationY, look: a.look, reachL: a.reachL, reachR: a.reachR, spec: s, scale: s.height ?? 1 });
/** a world point -> the person space of an actor (IK goals) */
const toP = (s: YouSpec, w: V3, a: { position: V3; rotationY: number }): V3 => {
  const k = s.height ?? 1, r = -a.rotationY * D2R, x = (w[0] - a.position[0]) / k, z = (w[2] - a.position[2]) / k;
  return [x * Math.cos(r) + z * Math.sin(r), (w[1] - a.position[1]) / k, -x * Math.sin(r) + z * Math.cos(r)];
};
/** the world direction of a direction in person space */
const dirW = (a: { rotationY: number }, d: V3): V3 => { const r = a.rotationY * D2R; return [d[0] * Math.cos(r) + d[2] * Math.sin(r), d[1], -d[0] * Math.sin(r) + d[2] * Math.cos(r)]; };
const fromP = (s: YouSpec, p: V3, a: { position: V3; rotationY: number }): V3 => { const k = s.height ?? 1, d = dirW(a, [p[0] * k, p[1] * k, p[2] * k]); return add(a.position, d); };
/** slow breathing and a sway of the trunk and the head: nobody stands like a statue */
const live = (p: PoseDef, f: number, k = 1): PoseDef => {
  const q = (v: V3 | undefined, d: V3): V3 => add(v ?? [0, 0, 0], [d[0] * k, d[1] * k, d[2] * k]);
  return { ...p, spine: q(p.spine as V3, [1.2 * Math.sin(f / 13), 1.8 * Math.sin(f / 23 + 1), 1.0 * Math.sin(f / 29)]), neck: q(p.neck as V3, [1.0 * Math.sin(f / 17 + 2), 1.3 * Math.sin(f / 21), 0]), head: q(p.head as V3, [1.0 * Math.sin(f / 19), 1.3 * Math.sin(f / 26 + 2), 1.8 * Math.sin(f / 24 + 0.5)]) };
};
const seated = (seat: number, lean: number, o: Partial<PoseDef> = {}): PoseDef => ({
  root: [0, seat + 0.13 - DIM.pelvisY, 0], pelvis: [-4, 0, 0], spine: [lean, 0, 0], neck: [4, 0, 0], head: [0, 0, 0],
  ikFL: { ankle: [0.14, 0.08, 0.36], pole: [0.2, 0.6, 1.2], yaw: 6 }, ikFR: { ankle: [-0.14, 0.08, 0.34], pole: [-0.2, 0.6, 1.2], yaw: 6 }, ...o,
});
const stand = (lean: number, o: Partial<PoseDef> = {}): PoseDef => ({ spine: [lean, 0, 0], shL: [4, 0, 8], shR: [4, 0, -8], elL: -16, elR: -16, hipL: [0, 0, 2.5], hipR: [0, 0, -2.5], ...o });
/** a hand with a cup. at = where the cup's bottom centre goes (world), or wrist = the wrist. The cup leaves the hand when cup = false */
type H = { side: 1 | -1; at: V3; dir: V3; grip?: number; open?: number; cup?: boolean; mark?: boolean; up?: V3; pole?: V3; res?: number; steam?: number };
const holdOf = (h: H): Omit<Hold, "wrist"> => ({ dir: h.dir, side: h.side, grip: h.grip, up: h.up });
const reachCup = (s: YouSpec, a: Act, h: H): IK => ({ hand: toP(s, wristFor(h.at, holdOf(h)), a), pole: h.pole ?? [h.side * 0.7, 0.4, -0.5], rot: [0, 0, 0] });
/** a free close-up hand: the wrist (world), where the fingers point and where the palm looks (world) */
type FH = { side: 1 | -1; wrist: V3; dir: V3; palm: V3; pose: HandPose; pole?: V3; res?: number };
const handM = (h: FH, hs = HS) => {
  const X = new THREE.Vector3(...h.dir).normalize(), Y = new THREE.Vector3(...h.palm); Y.addScaledVector(X, -Y.dot(X)).normalize();
  const Z = new THREE.Vector3().crossVectors(X, Y); return new THREE.Matrix4().makeBasis(X.multiplyScalar(hs), Y.multiplyScalar(hs), Z.multiplyScalar(hs)).setPosition(...h.wrist);
};
const reachFree = (s: YouSpec, a: Act, h: FH): IK => ({ hand: toP(s, h.wrist, a), pole: h.pole ?? [h.side * 0.8, 0.4, -0.5], rot: [0, 0, 0] });
const Person: React.FC<{ s: YouSpec; a: Act; gain: number; tint: number; seed?: number; cups?: H[]; hands?: FH[]; line?: number }> = ({ s, a: a0, gain, tint, seed = 1, cups = [], hands = [] }) => {
  const a = { ...a0 };
  for (const h of cups) { const ik = reachCup(s, a, h); if (h.side > 0) a.reachL = ik; else a.reachR = ik; }
  for (const h of hands) { const ik = reachFree(s, a, h); if (h.side > 0) a.reachL = ik; else a.reachR = ik; }
  const all = [...cups, ...hands], M = all.length ? youMats(placed(s, a)) : null;
  const elbow = (side: 1 | -1) => new THREE.Vector3().setFromMatrixPosition(M![side > 0 ? "elL" : "elR"]);
  const you = <You {...placed(s, a)} expr={a.expr} blink={a.blink} seed={seed} light={{ gain, tint }} />;
  return (
    <>
      {all.length ? <HideHands left={all.some((h) => h.side > 0)} right={all.some((h) => h.side < 0)}>{you}</HideHands> : you}
      {cups.map((h, i) => <HeldCup key={i} h={{ ...holdOf(h), wrist: wristFor(h.at, holdOf(h)) }} skin={s.skin} elbow={elbow(h.side)} open={h.open ?? 0} showCup={h.cup ?? true} mark={h.mark} gain={gain} tint={tint} res={h.res ?? 0.0026} steam={h.steam} />)}
      {hands.map((h, i) => { const m = handM(h); return <HandC key={`h${i}`} matrix={m} pose={h.pose} side={h.side} skin={s.skin} fore={foreOf(m, elbow(h.side), h.side)} res={h.res ?? 0.0026} gain={gain} tint={tint} />; })}
    </>
  );
};
const police = (f: number) => 0.5 + 0.5 * Math.sin((2 * Math.PI * f) / 25);      // smooth, 1.2 Hz
const cupIn = (a: Act, s: YouSpec, side: 1 | -1, p: V3, o: Partial<H> = {}): H => ({ side, at: fromP(s, p, a), dir: dirW(a, [-side * 0.25, 0, 1]), ...o });

// ================================================================ the river at night
/** the sedan slides off the dock's edge (z = 0), hits the water, floats nose down and sinks. Car space -> world */
const CAR_COL = "#1d2738", CX = 0.05;
const carAt = (f: number): THREE.Matrix4 => {
  // phase 1: the underside slides over the edge; phase 2: in the water
  const u = clamp01((f + 4) / 17), a1 = lerp(17, 50, Math.pow(u, 1.25)) * D2R, c = lerp(-0.55, -2.15, Math.pow(u, 1.5));
  const e: V3 = [CX, -0.24 * Math.cos(a1) + c * Math.sin(a1), -0.24 * Math.sin(a1) - c * Math.cos(a1)];
  const g = f - 13, k = ss(0, 12, g), a = a1 + (-5 * D2R * Math.sin(clamp01(g / 22) * Math.PI)) + ss(20, 110, g) * 12 * D2R;
  const p: V3 = [CX, lerp(e[1], -2.55, k) - 0.35 * Math.sin(clamp01(g / 18) * Math.PI) - 0.9 * ss(20, 110, g), lerp(e[2], 2.75, k) + 0.9 * ss(8, 100, g)];
  return compose(p, quat(a, 0.05 * k, -0.035 * k, "YXZ"));
};
const SPL = 12;
const Sedan: React.FC<{ m: THREE.Matrix4; lights: number; tail?: number; cabin?: number; spin?: number }> = ({ m, lights, tail = 0.9, cabin = 0.6, spin = 0 }) => <group matrixAutoUpdate={false} matrix={m}><SedanA color={CAR_COL} lights={lights} tail={tail} cabin={cabin} spin={spin} /></group>;
const zOf = (m: THREE.Matrix4, l: V3): V3 => { const v = new THREE.Vector3(...l).applyMatrix4(m); return [v.x, v.y, v.z]; };
const s1a: Shot = {
  id: "A1a-car", from: CUT.s1a, to: CUT.s1b, look: "night", ink: false, bloom: 0.75,
  cam: [{ f: 0, pos: (f) => lerp3([5.2, -0.7, 8.0], [4.4, -0.55, 8.2], ss(-6, 64, f)), look: (f) => lerp3([0.3, -0.35, 1.75], [0.15, -0.95, 2.5], ss(0, 34, f)), fov: 46 }],
  dof: { blur: 0 },
  scene: ({ f }) => {
    const m = carAt(f), nose = zOf(m, [0, 0.4, 2.0]);
    const car: CarState = { m, lights: 1, glow: 0.58 };
    return (
      <>
        <Near />
        <DockSet f={f} car={car} light={{ key: [0.6, 0.6, 0.7], keyColor: "#a9c0ff", keyI: 0.9 }} target={[0, -0.5, 0.5]} shadow={6} land mist={[[-5, WL + 0.5, 12, 7], [5, WL + 0.4, -3, 6], [-8, WL + 0.6, 4, 7]]} mistK={0.3}
          fx={{ foam: [CX, 2.9, lerp(0.6, 3.0, ss(SPL, SPL + 30, f)), ss(SPL, SPL + 4, f) * (1 - 0.35 * ss(SPL + 14, 60, f))], ring: [CX, 2.8, Math.max(0, (f - SPL) * 0.14), 0.9 * ss(SPL, SPL + 5, f)], tail: [CX, 1.4, 1.2, 0.25] }} />
        <Sedan m={m} lights={1} spin={(f + 6) * 0.12} />
        <Beams m={m} k={1} f={f} />
        <Splash f={f} f0={SPL} at={[CX, WL, nose[2] + 0.2]} k={1.05} dir={[0.25, 0.55]} />
        <Splash f={f} f0={SPL + 9} at={[CX - 0.2, WL, 2.4]} k={0.8} dir={[-0.5, 0.4]} seed={3} />
        <pointLight position={[3.0, 1.8, 4.2]} color="#b4c6ff" intensity={16} distance={10} decay={1.4} /><pointLight position={[-2.2, 2.6, -0.6]} color="#b8d0ff" intensity={46} distance={9} decay={1.3} />
        <pointLight position={add(nose, [0, 0.9, 1.6])} color="#ffe6b0" intensity={7} distance={5} decay={1.4} />
      </>
    );
  },
};
/** the light under the water: on until ~100, then it dies */
const glowB = (f: number) => (0.95 + 0.12 * Math.sin(f / 5)) * (1 - ss(95, 117, f));
const heroDock = (f: number): Act => ({ pose: live(stand(5), f, 0.8), t: f / 30, position: [-0.25, 0, -0.8], rotationY: 6, look: [lerp(0, 4, ss(80, 100, f)), lerp(-15, -5, ss(84, 102, f))], ...exprs(f, [[0, "wary"], [93, "grim"]]), reachL: { hand: [0.235, 0.72, 0.06], pole: [0.6, 0.9, -0.5], rot: [0, 0, 0] }, reachR: { hand: [-0.235, 0.72, 0.06], pole: [-0.6, 0.9, -0.5], rot: [0, 0, 0] } });
const copDock = (f: number): Act => ({ pose: live(stand(2), f + 40, 0.8), t: f / 30 + 1.3, position: [0.3, 0, -1.25], rotationY: -8, look: [lerp(-4, -22, ss(96, 112, f)), lerp(-14, -5, ss(92, 110, f))], ...exprs(f, [[0, "deadpan"], [104, "grim"]]), reachL: { hand: [0.24, 0.72, 0.05], pole: [0.6, 0.9, -0.5], rot: [0, 0, 0] }, reachR: { hand: [-0.24, 0.72, 0.05], pole: [-0.6, 0.9, -0.5], rot: [0, 0, 0] } });
const s1b: Shot = {
  id: "A1b-alive", from: CUT.s1b, to: CUT.s2a, look: "night", ink: false, bloom: 0.6,
  cam: [{ f: CUT.s1b, pos: (f) => lerp3([0.42, 1.12, 3.1], [0.2, 1.22, 1.95], ss(50, 118, f)), look: (f) => lerp3([0.03, 1.26, -0.9], [0.02, 1.4, -0.95], ss(50, 118, f)), fov: 33 }],
  dof: { blur: 9, focus: [-0.2, 1.45, -0.7] },
  scene: ({ f }) => {
    const m = carAt(f), g = glowB(f);
    return (
      <>
        <Near />
        <DockSet f={f} car={{ m: new THREE.Matrix4().makeTranslation(0.1, 1.2, -7.6).multiply(m), lights: g, glow: 1.5 * g }} light={{ key: [0.12, lerp(-0.3, 0.5, ss(96, 118, f)), 1], keyColor: "#" + new THREE.Color("#8fa6e8").lerp(new THREE.Color("#d8f0a0"), clamp01(g * 1.2)).getHexString(), keyI: lerp(0.35, 1.15, g) }} target={[0, 1.1, -1]} shadow={3} land
          mist={[[-2.6, WL + 0.4, 2.2, 3]]} mistK={0.14} fx={{ foam: [CX, 3.2, 3.2, 0.5 * (1 - ss(57, 120, f))], tail: [CX, 1.9, 1.4, 0.45 * g], bub: [CX, 3.2, 1.4, 0.7], ring: [CX, 3, 6, 0.4] }} />
        <Sedan m={m} lights={g} tail={0.9 * ss(0.1, 0.5, g)} cabin={0.5 * g} />
        <Person s={COP} a={copDock(f)} gain={0.95} tint={0.5} seed={4} />
        <Person s={HERO_RICH} a={heroDock(f)} gain={1} tint={0.5} seed={HERO_SEED} />
        <pointLight position={[0, -0.7, 1.3]} color="#c8e890" intensity={7 * g} distance={5} decay={1.3} />
      </>
    );
  },
};
const carSink = (f: number): THREE.Matrix4 => { const u = clamp01((f - 985) / 80), k = u * u * (1.6 - 0.6 * u); return compose([0.15, lerp(-2.05, -6.0, k), lerp(2.6, 3.0, u)], quat(lerp(50, 68, ss(985, 1060, f)) * D2R, 0.78, lerp(-0.05, -0.13, u), "YXZ")); };
const s7a: Shot = {
  id: "A7a-sink", from: CUT.s7a, to: CUT.s7b, look: "night", ink: false, bloom: 0.8,
  cam: [{ f: CUT.s7a, pos: move([-4.8, -0.75, 8.0], [-4.2, -0.9, 7.2], CUT.s7a, CUT.s7b), look: move([0.2, -1.35, 2.7], [0.25, -1.5, 3.05], CUT.s7a, CUT.s7b), fov: 38 }],
  dof: { blur: 0 },
  scene: ({ f }) => {
    const m = carSink(f), g = (1 - ss(1040, 1058, f)) * (0.9 + 0.08 * Math.sin(f / 5)), gone = ss(1010, 1030, f);
    const py = new THREE.Vector3().setFromMatrixPosition(m).y, ax = Math.max(-2.2, (py - WL) / Math.sin(lerp(50, 68, ss(985, 1060, f)) * D2R)), w0 = zOf(m, [0, 0.6, ax]), at: V3 = [w0[0], WL, w0[2]];
    return (
      <>
        <Near />
        <DockSet f={f} car={{ m, lights: g, glow: 0.85 * g }} light={{ key: [-0.6, 0.6, 0.7], keyColor: "#a9c0ff", keyI: 0.9 }} target={[0, -1, 2]} shadow={5} land mist={[[5, WL + 0.4, -2, 6], [4, WL + 0.5, -9, 8], [-1, WL + 0.3, -4, 5]]} mistK={0.28}
          fx={{ foam: [at[0], at[2], lerp(1.5, 2.1, gone), lerp(0.75, 0.2, ss(1030, 1070, f))], bub: [at[0], at[2], 1.1, ss(1000, 1020, f) * (1 - 0.6 * ss(1050, 1076, f))], ring: [at[0], at[2], 0.8 + (f - 985) * 0.085, 0.85], tail: [at[0], at[2] - 0.4, 0.9, 0.7 * (1 - ss(1012, 1040, f))] }} />
        <Sedan m={m} lights={g} tail={g > 0.5 ? 1 : 0.2} cabin={0.7 * g} />
        {[-0.66, 0.66].map((x) => <Halo key={x} p={zOf(m, [x, 0.83, -2.4])} s={0.9} color="#ff3020" k={0.75 * g * ss(WL - 0.1, WL + 0.2, zOf(m, [x, 0.83, -2.4])[1])} />)}
        <pointLight position={[2.6, 1.4, 0.4]} color="#b8d0ff" intensity={46} distance={9} decay={1.3} />
        <Bubbles f={f} at={[at[0], WL + 0.01, at[2]]} k={ss(1000, 1018, f) * (1 - 0.75 * ss(1050, 1076, f))} />
        <pointLight position={[-2.6, 1.4, 5.0]} color="#b4c6ff" intensity={15} distance={9} decay={1.4} />
      </>
    );
  },
};

// ================================================================ the office by day
const DAYLOOK = { look: "interior" as const, ink: false };
const heroProud = (f: number): Act => {
  const a: Act = { pose: live(stand(13, { hipL: [2, 0, 5], hipR: [2, 0, -5] }), f, 1), t: f / 30, position: [-0.3, 0, -0.78], rotationY: 22, look: [lerp(-22, 18, ss(222, 250, f)), lerp(2, 5, ss(222, 250, f))], ...exprs(f, [[0, "neutral"], [243, "smile"]]) };
  return a;
};
const FLAT = HAND.rest;
const deskHand = (side: 1 | -1, p: V3, dir: V3, res = 0.0024): FH => ({ side, wrist: [p[0], DK.top + 0.034, p[2]], dir: [dir[0], -0.1, dir[2]], palm: [0, -1, 0], pose: FLAT, res });
const s2b: Shot = {
  id: "A2b-office", from: CUT.s2b, to: CUT.s3a, ...DAYLOOK, bloom: 0.4,
  cam: [{ f: CUT.s2b, pos: move([1.75, 1.32, 1.55], [1.3, 1.36, 1.4], CUT.s2b, CUT.s3a), look: move([-0.75, 1.23, -0.95], [-0.72, 1.24, -1.0], CUT.s2b, CUT.s3a), fov: 52 }],
  dof: { blur: 10, focus: [-0.3, 1.35, -0.7] },
  scene: ({ f }) => (
    <>
      <Near />
      <Office light={{ key: [0.75, 0.55, 0.8], keyColor: "#fff0d8", keyI: 0.95 }} chairAt={[0.95, 0, -1.75]} chair={-35} laptop={false} mug={[0.42, DK.top, -0.2]} coat={[-2.35, 0, -2.75]} />
      <Person s={HERO_RICH} a={heroProud(f)} gain={1.02} tint={0.22} seed={HERO_SEED} hands={[deskHand(1, [0.12, 0, -0.36], [0.3, 0, 1]), deskHand(-1, [-0.5, 0, -0.26], [0.15, 0, 1])]} />
      <CamRack id="s2b" position={[0.42, 0.86, 0.72]} yaw={0.95} kinds={[3, 0, 2, 1]} gap={0.24} scale={1.5} />
    </>
  ),
};
// ---- s3a: the partner comes in with two coffees behind the hero's chair
const C3A = { pos: [0.42, 1.56, -3.3] as V3, look: [-0.2, 1.14, 0.2] as V3 };
const DAYKEY = { key: [0.35, 0.5, -1] as V3, keyColor: "#fff1dc", keyI: 0.9 };
const walker = (s: YouSpec, f: number, p0: V3, p1: V3, f0: number, f1: number): Act & { u: number } => {
  const u0 = clamp01((f - f0) / (f1 - f0)), u = u0 < 0.75 ? u0 / 0.875 : (0.75 + (u0 - 0.75) * (1 - (u0 - 0.75) * 2)) / 0.875, d = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
  const st = ss(0.86, 1, u0), p = lerp3(p0, p1, Math.min(1, u)), yaw = Math.atan2(p1[0] - p0[0], p1[2] - p0[2]) / D2R;
  return { u, pose: ["walk", { pose: live(stand(3), f, 0.8), w: st }], t: (d * Math.min(1, u)) / (1.22 * (s.height ?? 1)) + 0.1, position: p, rotationY: yaw };
};
const partnerIn = (f: number): Act => {
  const w = walker(PARTNER, f, [-0.36, 0, 4.2], [-0.9, 0, 0.75], 282, 384);
  return { ...w, rotationY: w.rotationY, look: [lerp(0, -8, ss(330, 350, f)), lerp(2, -6, ss(340, 372, f))], ...exprs(f, [[0, "neutral"], [316, "smile"]]) };
};
const bob = (f: number, k = 1) => 0.008 * k * Math.sin((f / 30) * 4 * Math.PI);
const heroChair = (f: number): Act => {
  const t = ss(328, 350, f);
  const a: Act = { pose: live(seated(SEATY, lerp(9, 1, t)), f, 1), t: f / 30, position: [CHAIR[0] + 0.31, 0, CHAIR[2] + 0.02], rotationY: 152, look: [lerp(-8, 42, t), lerp(-18, 5, t)], ...exprs(f, [[0, "neutral"], [332, "curious"], [352, "smile"]]) };
  a.reachL = { hand: [0.16, 0.78, 0.3], pole: [0.9, 0.5, -0.2], rot: [-50, -20, 0] }; a.reachR = { hand: [-0.16, 0.78, 0.3], pole: [-0.9, 0.5, -0.2], rot: [-50, 20, 0] };
  return a;
};
const s3a: Shot = {
  id: "A3a-coffees", from: CUT.s3a, to: CUT.s3b, ...DAYLOOK, bloom: 0.4,
  cam: [{ f: CUT.s3a, pos: move(C3A.pos, [0.38, 1.53, -3.12], CUT.s3a, CUT.s3b), look: move(C3A.look, [-0.21, 1.15, 0.2], CUT.s3a, CUT.s3b), fov: 47 }],
  dof: { blur: 5, focus: (f) => lerp3([0.2, 1.2, -1.0], [-0.4, 1.3, 1.0], ss(340, 380, f)) },
  scene: ({ f }) => {
    const p = partnerIn(f), h = heroChair(f), b = bob(f) * (1 - ss(370, 384, f));
    return (
      <>
        <Near />
        <Office door={1} windows={false} light={DAYKEY} chairAt={[CHAIR[0] + 0.31, 0, CHAIR[2]]} chair={152} chairY={0.9} laptop={false} />
        <Person s={PARTNER} a={p} gain={1} tint={0.2} seed={3} cups={[cupIn(p, PARTNER, 1, [0.215, 0.98 + b, 0.33]), cupIn(p, PARTNER, -1, [-0.215, 0.98 + b, 0.33], { mark: true })]} />
        <Person s={HERO_RICH} a={h} gain={1.02} tint={0.2} seed={HERO_SEED} />
      </>
    );
  },
};
// ---- s3b: two cups on the desk
const CUP1: V3 = [0.1, DK.top + 0.0015, 0.08], CUP2A: V3 = [-0.1, DK.top + 0.0015, 0.12], CUP2B: V3 = [-0.105, DK.top + 0.0015, -0.14];
const s3b: Shot = {
  id: "A3b-cups", from: CUT.s3b, to: CUT.s4a, ...DAYLOOK, bloom: 0.35,
  cam: [{ f: CUT.s3b, pos: move([0.12, 1.16, -0.98], [0.06, 1.13, -0.95], CUT.s3b, CUT.s4a), look: move([0.0, 0.9, 0.05], [-0.01, 0.885, -0.02], CUT.s3b, CUT.s4a), fov: 36 }],
  dof: { blur: 14, focus: (f) => lerp3(CUP1, [0, 0.85, -0.06], ss(408, 430, f)) },
  scene: ({ f }) => {
    const land = ss(386, 400, f), away1 = ss(404, 416, f), slide = ss(420, 430, f), away2 = ss(430, 440, f), land2 = ss(390, 406, f);
    const c1: V3 = [CUP1[0], CUP1[1] + 0.13 * (1 - land), CUP1[2] + 0.05 * (1 - land)], c2: V3 = add(lerp3(CUP2A, CUP2B, slide), [0, 0.13 * (1 - land2), 0.05 * (1 - land2)]);
    const p: Act = { pose: live(stand(16), f, 0.5), t: f / 30, position: [0.02, 0, 0.82], rotationY: 180, look: [0, -10], expr: "smile" };
    const h: Act = { pose: live(seated(SEATY, 8), f, 0.5), t: f / 30, position: [-0.52, 0, -0.86], rotationY: 24, expr: "smile" };
    const h1 = { side: -1 as const, at: add(c1, [0.07 * away1, 0.06 * away1, 0.16 * away1]), dir: [0.12, 0, -1] as V3, open: ss(400, 407, f), cup: false, res: 0.0016, grip: 0.07 };
    const h2 = { side: 1 as const, at: add(c2, [-0.05 * away2, 0.05 * away2, 0.13 * away2]), dir: [-0.12, 0, -1] as V3, open: ss(429, 434, f), cup: false, res: 0.0016, grip: 0.07 };
    const take = ss(417, 431, f), w = wristFor(CUP2B, { dir: [0.55, 0, 0.8], side: -1, grip: 0.045 });
    const hh: H = { side: -1, at: add(CUP2B, [-0.11 * (1 - take), 0.0, -0.1 * (1 - take)]), dir: [0.55, 0, 0.8], open: 1 - ss(427, 434, f), cup: false, res: 0.0016, grip: 0.045 };
    void w;
    return (
      <>
        <Near />
        <Office door={1} windows={false} light={{ key: [0.5, 0.9, -0.7], keyColor: "#fff1dc", keyI: 0.9 }} target={[0, 0.8, 0]} shadowSize={1.6} chair={null} laptop={false} mug={null} photo={false} />
        <Bx c={[0.07, DK.top + 0.009, -0.36]} s={[0.17, 0.017, 0.23]} m={cabM().n} r={[0, 0.22, 0]} /><Bx c={[0.07, DK.top + 0.0195, -0.36]} s={[0.15, 0.003, 0.21]} m={cabM().p} r={[0, 0.22, 0]} />
        <Pen tip={[0.01, DK.top + 0.028, -0.28]} dir={[0.6, 0.0, -1]} />
        <Cup position={c1} rotY={Math.PI + 0.1} steam={f / 30} /><Cup position={c2} rotY={Math.PI - 0.1} mark steam={f / 30 + 0.7} />
        <Person s={PARTNER} a={p} gain={1} tint={0.2} seed={3} cups={[h1, h2]} />
        <Person s={HERO_RICH} a={h} gain={1.02} tint={0.2} seed={HERO_SEED} cups={[hh]} />
      </>
    );
  },
};

// ================================================================ inside the car
const CABLOOK = { look: "night" as const, ink: false };
const COOL = "#a8c4ff", WARMC = "#ffd9a0";
const cabKey = (lamp: number) => ({ key: [lerp(0.35, 0.1, lamp), lerp(0.15, 0.55, lamp), 1] as V3, keyColor: "#" + new THREE.Color("#9fd8e0").lerp(new THREE.Color(WARMC), lamp).getHexString(), keyI: lerp(0.42, 0.75, lamp) });
const DRIVER: V3 = [0.38, 0.12, -0.04];
const driver = (f: number, o: Partial<Act>): Act => {
  const a: Act = { pose: live(seated(SEAT_F - 0.12, 0), f, 0.7), t: f / 30, position: DRIVER, rotationY: 0, look: [0, 0], ...o };
  const wheel = (s: 1 | -1): IK => ({ hand: toP(HERO_RICH, [WHEEL[0] + s * 0.135, WHEEL[1] + 0.02, WHEEL[2] - 0.1], a), pole: [s * 0.7, 0.4, -0.2], rot: [-35, 0, 0] });
  a.reachL = o.reachL ?? wheel(1); a.reachR = o.reachR ?? wheel(-1);
  return a;
};
const lampA = (f: number) => ss(474, 484, f);
const s4a: Shot = {
  id: "A4a-stranger", from: CUT.s4a, to: CUT.s4b, ...CABLOOK, bloom: 0.5,
  cam: [{ f: CUT.s4a, pos: move([0.08, 1.27, 1.74], [0.1, 1.27, 1.62], CUT.s4a, CUT.s4b), look: move([0.15, 1.14, -0.5], [0.15, 1.14, -0.5], CUT.s4a, CUT.s4b), fov: 54 }],
  dof: { blur: 6, focus: (f) => [0.3, 1.2, lerp(0, -0.5, ss(484, 500, f))] },
  scene: ({ f }) => {
    const L = lampA(f), open = ss(468, 482, f) * (1 - ss(503, 515, f)), inn = ss(478, 506, f);
    const h = driver(f, { look: [lerp(lerp(6, -4, ss(448, 466, f)), -20, ss(484, 489, f)), lerp(-4, 6, ss(484, 489, f))], ...exprs(f, [[0, "neutral"], [485, "wary"], [504, "tense"]]) });
    const c: Act = { pose: live(seated(SEAT_R - 0.12, lerp(26, 6, inn), { spine: [lerp(26, 6, inn), 0, lerp(-10, 0, inn)] }), f + 20, 0.6), t: f / 30, position: [lerp(-1.5, -0.1, inn), 0.12 + 0.06 * Math.sin(Math.PI * inn), -1.0], rotationY: lerp(60, 8, inn), look: [lerp(0, 14, ss(500, 512, f)), lerp(-8, 0, inn)], expr: "deadpan" };
    return (
      <>
        <Near />
        <Cabin f={f} lamp={L * (1 - 0.35 * ss(506, 516, f))} rear={open} light={cabKey(L * (1 - 0.35 * ss(506, 516, f)))} />
        <Person s={HERO_RICH} a={h} gain={1.14} tint={0.4} seed={HERO_SEED} />
        {f >= 466 ? <Person s={COP} a={c} gain={1.14} tint={0.4} seed={4} /> : null}
      </>
    );
  },
};
const TALK: [number, number][] = [[519, 536], [541, 566], [570, 588], [592, 606]];
const talking = (f: number) => TALK.some(([a, b]) => f >= a && f < b) && Math.floor((f - 519) / 3) % 2 === 0;
const ENV: V3 = [0.02, 0.664, 0.03];
const s4b: Shot = {
  id: "A4b-fifty", from: CUT.s4b, to: CUT.s5a, ...CABLOOK, bloom: 0.45,
  cam: [{ f: CUT.s4b, pos: move([0.1, 1.3, 1.6], [0.12, 1.3, 1.5], CUT.s4b, CUT.s5a), look: move([0.15, 1.1, -0.3], [0.16, 1.11, -0.3], CUT.s4b, CUT.s5a), fov: 56 }],
  dof: { blur: 5, focus: [0.15, 1.15, -0.15] },
  scene: ({ f }) => {
    const lean = ss(513, 534, f), put = ss(529, 540, f), drop = ss(538, 541, f), back = ss(546, 562, f);
    const h = driver(f, { look: [lerp(-22, lerp(-30, -8, ss(588, 600, f)), ss(528, 538, f)), lerp(4, lerp(-18, 0, ss(556, 568, f)), ss(532, 542, f))], ...exprs(f, [[0, "tense"], [548, "worried"], [593, "shock"]]) });
    const c: Act = { pose: live(seated(SEAT_R - 0.12, lerp(10, 30, lean), { neck: [-8 * lean, 0, 0], head: [-10 * lean, 0, 0] }), f + 20, 0.6), t: f / 30, position: [lerp(-0.1, -0.12, lean), 0.12, lerp(-1.0, -0.58, lean)], rotationY: 6, look: [lerp(14, 20, lean), 0], blink: Math.abs(f - 607) < 3 ? 1 : undefined, expr: f >= 607 ? "deadpan" : talking(f) ? "talk" : "neutral" };
    const e: V3 = add(ENV, [0, 0.16 * (1 - put) + 0.035 * (1 - drop), -0.06 * (1 - put)]);
    const hw: V3 = add(lerp3(e, add(ENV, [-0.05, 0.02, -0.2]), back), [-0.015, 0.072, -0.12]);
    const hand: FH = { side: -1, wrist: hw, dir: [0.12, -0.25, 1], palm: [0, -1, 0], pose: handPose({ index: [4, 26, 30], middle: [0, 28, 32], ring: [-4, 30, 34], pinky: [-8, 32, 36], thumb: [0.09, 0.055, 0.06] }), res: 0.002, pole: [-0.9, 0.5, -0.1] };
    return (
      <>
        <Near />
        <Cabin f={f} lamp={0.65} light={cabKey(0.65)} />
        <Person s={COP} a={c} gain={1.14} tint={0.4} seed={4} hands={[hand]} />
        <Person s={HERO_RICH} a={h} gain={1.14} tint={0.4} seed={HERO_SEED} />
        <Envelope m={compose(e, quat(0, -1.15, 0), 1.4)} />
        <pointLight position={[0.05, 1.05, 0.5]} color="#ffdca8" intensity={0.9} distance={1.2} decay={1.3} />
      </>
    );
  },
};
const s5a: Shot = {
  id: "A5a-badge", from: CUT.s5a, to: CUT.s5b, ...CABLOOK, bloom: 0.5,
  cam: [{ f: CUT.s5a, pos: move([-0.56, 1.28, 1.58], [-0.52, 1.28, 1.48], CUT.s5a, CUT.s5b), look: move([0.13, 1.18, -0.2], [0.135, 1.18, -0.2], CUT.s5a, CUT.s5b), fov: 59 }],
  dof: { blur: 7, focus: (f) => lerp3([0.0, 1.0, -0.1], [0.3, 1.2, 0.0], ss(654, 668, f)) },
  scene: ({ f, cam }) => {
    const up = ss(612, 627, f), op = ss(624, 632, f);
    const w: V3 = [-0.02, lerp(0.86, 1.0, up), lerp(-0.2, -0.04, up)], d = [cam.pos[0] - w[0], cam.pos[1] - w[1], cam.pos[2] - w[2]], yaw = Math.atan2(d[0], d[2]) + 0.22;
    const h = driver(f, { look: [lerp(-34, lerp(-38, -14, ss(658, 672, f)), up), lerp(-4, lerp(-16, -2, ss(658, 672, f)), up)], ...exprs(f, [[0, "shock"], [638, "relieved"], [664, "worried"]]) });
    const c: Act = { pose: live(seated(SEAT_R - 0.12, 24, { neck: [-6, 0, 0], head: [-8, 0, 0] }), f + 20, 0.6), t: f / 30, position: [-0.14, 0.12, -0.66], rotationY: -4, look: [lerp(20, 8, ss(640, 655, f)), 0], ...exprs(f, [[0, "deadpan"]]) };
    const q = quat(-0.12, yaw, 0), m = compose(w, q, 1.45), F = new THREE.Vector3(0, 0, 1).applyQuaternion(q), R = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    // held from below: the fingers behind the lower flap, the thumb on its front
    const wr = new THREE.Vector3(...w).addScaledVector(new THREE.Vector3(0, 1, 0), lerp(-0.1, -0.235, op)).addScaledVector(F, -0.045).addScaledVector(R, -0.03);
    const hand: FH = { side: -1, wrist: [wr.x, wr.y, wr.z], dir: [R.x * 0.12, 1, R.z * 0.12], palm: [F.x, F.y, F.z], pose: handPose({ index: [5, 6, 10], middle: [1, 6, 10], ring: [-4, 8, 12], pinky: [-9, 10, 14], thumb: [0.105, 0.056, 0.03] }), res: 0.0018, pole: [-0.9, 0.4, -0.2] };
    return (
      <>
        <Near />
        <Cabin f={f} lamp={0.7} light={{ ...cabKey(0.7), key: [-0.35, 0.45, 1] }} />
        <Person s={COP} a={c} gain={1.14} tint={0.4} seed={4} hands={[hand]} />
        <Person s={HERO_RICH} a={h} gain={1.14} tint={0.4} seed={HERO_SEED} />
        <BadgeWallet m={m} open={op} />
        <Envelope m={compose(ENV, quat(0, -1.15, 0), 1.4)} />
        <pointLight position={[-0.3, 1.2, 0.5]} color="#ffe2b4" intensity={1.5 * op + 0.2} distance={1.2} decay={1.3} />
      </>
    );
  },
};

// ================================================================ s13: 8:00 AM
const partnerCctv = (f: number): Act => { const w = walker(PARTNER, f, [-0.02, 0, 3.75], [-0.3, 0, 0.95], 1668, 1764); return { ...w, look: [0, -2], ...exprs(f, [[0, "neutral"], [1712, "smile"]]) }; };
const s13a: Shot = {
  id: "A13a-camera", from: CUT.s13a, to: CUT.s13b, ...DAYLOOK, bloom: 0.3,
  // the security camera picture: less colour, colder, lifted blacks (our own grade)
  grade: { ky: [0.045, 0.13, 0.265, 0.5, 0.745, 0.885, 0.965], sat: [0.55, 0.72, 0.72], tintS: [0.03, -0.012], tintM: [0.012, -0.016], tintH: [0.0, -0.01], vig: [0.34, 0.3] } as never,
  cam: [{ f: CUT.s13a, pos: move([1.15, 2.6, -3.2], [1.1, 2.56, -3.05], CUT.s13a, CUT.s13b), look: move([-0.12, 1.1, 0.9], [-0.14, 1.06, 0.8], CUT.s13a, CUT.s13b), fov: 40 }],
  dof: { blur: 0 },
  scene: ({ f }) => {
    const p = partnerCctv(f), b = bob(f) * (1 - ss(1752, 1764, f));
    return (
      <>
        <Near />
        <Office door={1} windows={false} light={{ key: [0.6, 0.7, -0.8], keyColor: "#e6eef4", keyI: 0.8 }} chair={-62} coat={[-2.5, 0, 2.95]} mug={[0.6, DK.top, -0.2]} sun={1.4} />
        <Person s={PARTNER} a={p} gain={0.95} tint={0.2} seed={3} cups={[cupIn(p, PARTNER, 1, [0.2, 1.0 + b, 0.34], { grip: 0.026 }), cupIn(p, PARTNER, -1, [-0.2, 1.0 + b, 0.34], { mark: true, grip: 0.026 })]} />
        <pointLight position={[p.position[0] + 0.3, 1.9, p.position[2] - 1.1]} color="#ffffff" intensity={1.6} distance={2.4} decay={1.3} />
      </>
    );
  },
};
// ---- s13b: THE TWIST
const TURN = { a: 1800, b: 1825 };
const twistYaw = (f: number) => lerp(-18, 168, ss(TURN.a - 2, TURN.b, f));
const s13b: Shot = {
  id: "A13b-twist", from: CUT.s13b, to: CUT.s14a, ...DAYLOOK, bloom: 0.45,
  cam: [{ f: CUT.s13b, pos: move([0.34, 1.34, -3.3], [0.22, 1.33, -3.0], CUT.s13b, 1846), look: move([-0.4, 1.12, -0.8], [-0.27, 1.13, -0.9], CUT.s13b, 1846), fov: 46 }],
  dof: { blur: 5, focus: (f) => lerp3([-0.6, 1.15, -0.8], [0, 1.15, -1.25], ss(1806, 1824, f)) },
  scene: ({ f }) => {
    const give = ss(1774, 1789, f), back = ss(1804, 1820, f), got = f >= 1801, yaw = twistYaw(f);
    const p: Act = { pose: live(stand(lerp(3, 9, give * (1 - back))), f, 0.7), t: f / 30, position: [-0.86, 0, -0.62], rotationY: lerp(118, 132, back), look: [lerp(4, 26, 0), lerp(-8, -12, give)], ...exprs(f, [[0, "neutral"], [1776, "smile"], [1832, "smirk"]]) };
    const s: Act = { pose: live(seated(SEATY, lerp(8, 2, ss(TURN.a, TURN.b, f))), f, 0.6), t: f / 30, position: [CHAIR[0], 0, CHAIR[2] + 0.02], rotationY: yaw, look: [lerp(0, lerp(26, 4, ss(1834, 1842, f)), ss(1812, 1824, f)), lerp(0, 3, ss(1812, 1824, f))], ...exprs(f, [[0, "neutral"], [1829, "smirk"]]) };
    // the second cup: his right hand brings it, her right hand takes it lower down, and it comes to her chest as the chair turns
    const meet: V3 = [-0.49, 1.0, -0.92], rest = fromP(PARTNER, [-0.15, 1.02, 0.36], p);
    const toChest = ss(TURN.a, TURN.b - 2, f), sip = ss(1842, 1853, f), chest = fromP(FIANCEE, lerp3([-0.06, 0.93, 0.35], [-0.015, 0.985, 0.275], sip), s);
    const at = got ? lerp3(meet, chest, toChest) : lerp3(rest, meet, give);
    const his: H = { side: -1, at: got ? lerp3(meet, fromP(PARTNER, [-0.27, 0.74, 0.16], p), back) : at, dir: dirW(p, [0.2, 0, 1]), grip: 0.092, open: 0.8 * ss(1800, 1804, f), cup: false, res: 0.002 };
    const own = cupIn(p, PARTNER, 1, [lerp(0.23, 0.08, back), lerp(0.9, 0.95, back), lerp(0.25, 0.33, back)], { res: 0.0024 });
    const reach = ss(1782, 1797, f), hd = dirW(s, [0.1, 0, 1]), hdA: V3 = [-0.95, 0, 0.3], dir = lerp3(hdA, hd, toChest) as V3;
    const start: V3 = fromP(FIANCEE, [-0.2, 0.86, 0.16], s);
    const hers: H = { side: -1, at: got ? at : lerp3(start, meet, reach), dir, grip: 0.034, open: got ? 0 : 1 - ss(1796, 1801, f), cup: false, res: 0.0018, pole: [-0.8, 0.5, -0.3] };
    s.reachL = { hand: [0.2, 0.74, 0.26], pole: [0.8, 0.4, -0.3], rot: [-60, 0, 0] };
    const tilt = 0.28 * ss(1846, 1854, f), cupYaw = Math.atan2(0.3 - at[0], -2.8 - at[2]);
    void tilt;
    return (
      <>
        <Near />
        <Office windows={false} door={0} light={DAYKEY} chair={yaw} laptop={false} mug={[0.6, DK.top, -0.2]} />
        <Person s={PARTNER} a={p} gain={1} tint={0.2} seed={3} cups={[own, his]} />
        <Person s={FIANCEE} a={s} gain={1.02} tint={0.2} seed={5} cups={[hers]} />
        <Cup position={at} rotY={cupYaw} mark steam={f / 30} />
      </>
    );
  },
};

// ================================================================ s14: that night
const nightKey = (k: V3): { key: V3; keyColor: string; keyI: number } => ({ key: k, keyColor: "#ffcf92", keyI: 0.75 });
const paperTex = () => canvasTex("deathA:contract", 512, 724, (g) => {
  g.fillStyle = "#faf6ec"; g.fillRect(0, 0, 512, 724); g.fillStyle = "#2c2f38"; g.fillRect(110, 46, 292, 20);
  let k = 7; const r = () => { k = (k * 16807) % 2147483647; return k / 2147483647; };
  g.fillStyle = "#8d8f96"; for (let y = 106; y < 560; y += 25) { const w = 380 + 40 * r() - (r() < 0.2 ? 170 : 0); g.fillRect(48, y, w, 8); }
  g.fillStyle = "#2c2f38"; g.fillRect(48, 650, 180, 4); g.fillRect(290, 650, 180, 4);
});
const paperM = () => memo("deathA:paperM", () => new THREE.MeshStandardMaterial({ map: paperTex(), roughness: 0.9 }));
const blankM = () => memo("deathA:blankM", () => new THREE.MeshStandardMaterial({ color: "#f4efe2", roughness: 0.9 }));
const penM = () => memo("deathA:penM", () => new THREE.MeshStandardMaterial({ color: "#1c2a4c", roughness: 0.3, metalness: 0.3 }));
const inkM = () => memo("deathA:inkM", () => new THREE.MeshStandardMaterial({ color: "#1a2f7a", roughness: 0.7 }));
/** the contract: a stack of pages; its top edge points to -z (read from the +z side) or +z */
const Contract: React.FC<{ p: V3; yaw: number; sign?: number }> = ({ p, yaw, sign = 0 }) => {
  const sig = memo("deathA:sig", () => { const pts = Array.from({ length: 40 }, (_, i) => { const u = i / 39; return new THREE.Vector3(0.02 + 0.075 * u, 0, 0.105 - 0.012 * Math.sin(u * 19) * (1 - 0.5 * u) - 0.004 * Math.sin(u * 41)); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 150, 0.0011, 5); });
  const g = memo("deathA:sigN", () => sig.index!.count), geo = memo("deathA:sigG", () => Array.from({ length: 21 }, (_, i) => { const c = sig.clone(); c.setDrawRange(0, Math.floor((g * i) / 20 / 30) * 30); return c; }));
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      {[0, 1].map((i) => <mesh key={i} material={blankM()} position={[0.004 * i, 0.002 + 0.0042 * i, 0.003 * i]} rotation={[0, 0.03 * (1 - i), 0]} castShadow receiveShadow layers={NOINK}><boxGeometry args={[0.215, 0.004, 0.3]} /></mesh>)}
      <mesh material={paperM()} position={[0.004, 0.0094, 0.003]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow layers={NOINK}><planeGeometry args={[0.212, 0.297]} /></mesh>
      {sign > 0 ? <mesh geometry={geo[Math.round(20 * sign)]} material={inkM()} position={[-0.01, 0.0105, 0.018]} layers={NOINK} /> : null}
    </group>
  );
};
const Pen: React.FC<{ tip: V3; dir: V3 }> = ({ tip, dir }) => { const d = new THREE.Vector3(...dir).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); return <group position={tip} quaternion={q}><mesh material={penM()} position={[0, 0.085, 0]} castShadow layers={NOINK}><cylinderGeometry args={[0.006, 0.0055, 0.13, 12]} /></mesh><mesh material={penM()} position={[0, 0.01, 0]} layers={NOINK}><cylinderGeometry args={[0.0055, 0.001, 0.02, 12]} /></mesh></group>; };
const CON: V3 = [-0.14, DK.top + 0.0005, -0.2];
const s14a: Shot = {
  id: "A14a-signing", from: CUT.s14a, to: CUT.s14b, look: "night", ink: false, bloom: 0.6,
  cam: [{ f: CUT.s14a, pos: move([0.45, 1.36, 2.0], [0.3, 1.3, 1.62], CUT.s14a, CUT.s14b), look: move([0.1, 1.04, -0.7], [0.1, 1.02, -0.7], CUT.s14a, CUT.s14b), fov: 44 }],
  dof: { blur: 5, focus: [0.05, 1.1, -0.7] },
  scene: ({ f }) => {
    const w = ss(1908, 1914, f), s = clamp01((f - 1914) / 20), up = ss(1936, 1943, f);
    const c: Act = { pose: live(seated(SEATY, lerp(20, 12, up)), f, 0.6), t: f / 30, position: [-0.16, 0, -0.8], rotationY: 4, look: [lerp(0, 26, ss(1938, 1946, f)), lerp(-20, 2, ss(1936, 1946, f))], ...exprs(f, [[0, "neutral"], [1896, "determined"], [1940, "smile"]]) };
    // the line she signs on (contract space -> world, the page is turned to her)
    const tip0: V3 = [CON[0] - 0.012 - 0.075 * s + 0.005, CON[1] + 0.011, CON[2] - 0.122 + 0.006 * Math.sin(s * 19) * (s > 0 && s < 1 ? 1 : 0)];
    const tip = add(tip0, [-0.02 * (1 - w) - 0.03 * up, 0.035 * (1 - w) + 0.04 * up, 0]);
    const dir: V3 = [-0.35, 1, -0.55], dn = Math.hypot(...dir), g: V3 = add(tip, [(dir[0] / dn) * 0.04, (dir[1] / dn) * 0.04, (dir[2] / dn) * 0.04]);
    const hand: FH = { side: -1, wrist: add(g, [-0.045, 0.035, -0.115]), dir: [0.35, -0.4, 0.9], palm: [0.75, -0.6, -0.1], pose: handPose({ index: [4, 34, 34], middle: [0, 44, 42], ring: [-3, 52, 50], pinky: [-7, 56, 54], thumb: [0.098, 0.045, 0.022] }), res: 0.002, pole: [-0.9, 0.4, -0.3] };
    const left = deskHand(1, [0.02, 0, -0.42], [-0.35, 0, 1]);
    const p: Act = { pose: live(stand(19, { hipL: [3, 0, 4], hipR: [3, 0, -4] }), f + 30, 0.7), t: f / 30 + 0.8, position: [0.46, 0, -0.86], rotationY: -16, look: [lerp(-20, -34, ss(1938, 1950, f)), lerp(-20, -10, ss(1932, 1946, f))], ...exprs(f, [[0, "neutral"], [1926, "smile"]]) };
    return (
      <>
        <Near />
        <Office night door={0} chairAt={[-0.16, 0, -0.86]} chair={4} light={nightKey([0.6, 0.15, 1])} laptop={false} mug={[0.62, DK.top, 0.16]} corridor={0.25} fill={0.5} />
        <pointLight position={[0.5, 1.25, 0.3]} color="#ffcf92" intensity={1.8} distance={2.6} decay={1.3} />
        <Person s={FIANCEE} a={c} gain={1} tint={0.45} seed={5} hands={[hand, left]} />
        <Person s={PARTNER} a={p} gain={1} tint={0.45} seed={3} hands={[deskHand(-1, [0.32, 0, -0.4], [-0.15, 0, 1]), deskHand(1, [0.72, 0, -0.42], [0.1, 0, 1])]} />
        <Contract p={CON} yaw={Math.PI + 0.06} sign={s} /><Pen tip={tip} dir={dir} />
      </>
    );
  },
};
// ---- s14b: the hidden phone, and the window behind it
const ZW = OF.z0;
const DRW: V3 = [0.02, 0.66, -2.62];            // the open drawer of the low cabinet under the window
const cabM = () => memo("deathA:cabM", () => ({ w: new THREE.MeshStandardMaterial({ color: "#7a5032", roughness: 0.5 }), d: new THREE.MeshStandardMaterial({ color: "#3c2617", roughness: 0.7 }), b: new THREE.MeshStandardMaterial({ color: "#c79a4c", roughness: 0.35, metalness: 0.6 }), p: new THREE.MeshStandardMaterial({ color: "#f2ecde", roughness: 0.9 }), n: new THREE.MeshStandardMaterial({ color: "#2f6f8a", roughness: 0.7 }) }));
const Bx: React.FC<{ c: V3; s: V3; m: THREE.Material; r?: V3 }> = ({ c, s, m, r }) => <mesh position={c} rotation={r} material={m} castShadow receiveShadow layers={NOINK}><boxGeometry args={s} /></mesh>;
const DrawerSet: React.FC = () => {
  const m = cabM(), y = 0.74;
  return (
    <>
      <Bx c={[0, y - 0.015, -3.05]} s={[2.9, 0.035, 0.52]} m={m.w} /><Bx c={[0, 0.28, -3.06]} s={[2.84, 0.5, 0.48]} m={m.d} />
      {[-0.95, 0.95].map((x) => <React.Fragment key={x}><Bx c={[x, 0.62, -2.808]} s={[0.9, 0.17, 0.02]} m={m.w} /><Bx c={[x, 0.62, -2.79]} s={[0.16, 0.014, 0.02]} m={m.b} /></React.Fragment>)}
      <Bx c={[DRW[0], 0.575, DRW[2]]} s={[0.62, 0.015, 0.42]} m={m.d} /><Bx c={[DRW[0], 0.625, DRW[2] + 0.215]} s={[0.66, 0.15, 0.022]} m={m.w} /><Bx c={[DRW[0], 0.66, DRW[2] + 0.235]} s={[0.16, 0.014, 0.02]} m={m.b} />
      {[-1, 1].map((s) => <Bx key={s} c={[DRW[0] + s * 0.305, 0.625, DRW[2]]} s={[0.016, 0.12, 0.42]} m={m.d} />)}
      <Bx c={[DRW[0] - 0.14, 0.592, DRW[2] + 0.03]} s={[0.23, 0.02, 0.3]} m={m.p} r={[0, 0.12, 0]} /><Bx c={[DRW[0] - 0.15, 0.612, DRW[2] + 0.05]} s={[0.16, 0.016, 0.22]} m={m.n} r={[0, -0.2, 0]} />
    </>
  );
};
const doorGlow = () => canvasTex("deathA:doorGlow", 512, 1024, (g) => {
  g.clearRect(0, 0, 512, 1024); const q = g.createLinearGradient(0, 0, 0, 1024); q.addColorStop(0, "#ffd9a0"); q.addColorStop(0.7, "#e0a468"); q.addColorStop(1, "#8a5a38"); g.fillStyle = q; g.fillRect(40, 20, 432, 990);
  g.fillStyle = "rgba(70,40,24,0.35)"; for (let x = 60; x < 470; x += 46) g.fillRect(x, 20, 12, 990); g.strokeStyle = "#1a1512"; g.lineWidth = 16; g.strokeRect(40, 20, 432, 990);
});
const CUTW = 1992;      // a hard cut from the drawer to the phone in front of the window (a fast tilt strobes)
const s14b: Shot = {
  id: "A14b-phone", from: CUT.s14b, to: CUT.s15a, look: "night", ink: false, bloom: 0.6,
  cam: [{ f: CUT.s14b, pos: move([0.2, 1.42, -1.72], [0.1, 1.36, -1.86], CUT.s14b, 2012), look: (f) => f < CUTW ? [0.06, 0.64, -2.8] : lerp3([0.02, 1.11, -2.9], [0.0, 1.15, -2.9], ss(CUTW, 2036, f)), fov: 46 }],
  dof: { blur: 8, focus: (f) => f < CUTW ? [0.1, 0.62, -2.6] : [0.05, 1.2, -2.3] },
  scene: ({ f, cam }) => {
    const on = ss(1973, 1978, f), go = ss(1976, 1986, f), up = f < CUTW ? 0.3 * ss(1984, CUTW + 6, f) : lerp(0.9, 1, ss(CUTW, CUTW + 12, f)), rise = ss(1986, 2016, f);
    const inD: V3 = [DRW[0] + 0.14, 0.592, DRW[2] + 0.02], held: V3 = [0.09, 1.18, -2.26];
    const pos = lerp3(inD, held, up), face = quat(-Math.atan2(cam.pos[1] - held[1], cam.pos[2] - held[2]), Math.atan2(cam.pos[0] - held[0], cam.pos[2] - held[2]), -0.05), lie = quat(-Math.PI / 2, 0, 0).multiply(quat(0, 0, 0.12));
    const q = lie.clone().slerp(face, up), pm = compose(pos, q, 1.3);
    const X = new THREE.Vector3(1, 0, 0).applyQuaternion(q), Y = new THREE.Vector3(0, 1, 0).applyQuaternion(q), Z = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    const wr = new THREE.Vector3(...pos).addScaledVector(X, 0.066).addScaledVector(Y, -0.092).addScaledVector(Z, -0.026);
    wr.add(new THREE.Vector3(0.1, 0.2, 0.14).multiplyScalar(1 - go));
    const hand: FH = { side: -1, wrist: [wr.x, wr.y, wr.z], dir: [-X.x + Y.x * 0.12, -X.y + Y.y * 0.12, -X.z + Y.z * 0.12], palm: [Z.x, Z.y, Z.z], pose: handPose({ index: [3, 38, 46], middle: [0, 42, 50], ring: [-3, 46, 52], pinky: [-7, 50, 54], thumb: [0.02, 0.036, 0.066] }), res: 0.0016, pole: [-0.9, 0.5, -0.1] };
    const m = handM(hand), p: Act = { pose: live(stand(14), f, 0.5), t: f / 30, position: [0.62, 0, -1.98], rotationY: 200, look: [10, -18], expr: "neutral" };
    const hero: Act = { pose: live(stand(0), f, 0.5), t: f / 30, position: [-1.42, 0, 2 * ZW - 1.2], rotationY: 0, look: [0, 0], expr: "deadpan" };
    const gl = 0.35 + 0.65 * ss(1984, 2012, f);
    void m; void rise;
    return (
      <>
        <Near />
        <Office night door={0} chair={null} light={{ key: [0.15, 0.25, 1], keyColor: "#ffd2a0", keyI: 0.7 }} target={[0.1, 0.9, -2.5]} shadowSize={1.6} coat={null} photo={false} corridor={0.3} fill={0.45} />
        <DrawerSet />
        {/* what the dark window mirrors: the lit doorway and the man in it */}
        <mesh position={[-1.42, 1.13, 2 * ZW - 1.65]} layers={NOINK}><planeGeometry args={[1.25, 2.4]} /><meshBasicMaterial map={doorGlow()} transparent opacity={0.85 * gl} fog={false} /></mesh>
        <Person s={HERO_RICH} a={hero} gain={0.5 + 0.3 * gl} tint={0.5} seed={HERO_SEED} cups={[cupIn(hero, HERO_RICH, 1, [0.2, 0.96, 0.3]), cupIn(hero, HERO_RICH, -1, [-0.2, 0.96, 0.3])]} />
        <TextPhone matrix={pm} title="UNKNOWN" lines={f < W.turn ? [{ text: ". . .", side: "in", at: W.lights }] : [{ text: "Turn around.", side: "in", at: W.turn }]} f={f} on={on} glow={1.2} />
        <pointLight position={[pos[0], pos[1] + 0.12, pos[2] + 0.12]} color="#a8ccff" intensity={1.3 * on} distance={1.3} decay={1.3} />
        <pointLight position={[0.45, 1.5, -1.9]} color="#ffcf92" intensity={2.6} distance={2.6} decay={1.3} />
        <Person s={PARTNER} a={p} gain={0.95} tint={0.45} seed={3} hands={[hand]} />
      </>
    );
  },
};

// ================================================================ s15: two coffees
const Flash: React.FC<{ f: number; k?: number }> = ({ f, k = 1 }) => { const p = police(f); return <><pointLight position={[-2.1, 1.9, 4.5]} color="#ff3a30" intensity={22 * p * k} distance={5} decay={1.3} /><pointLight position={[2.0, 1.9, 4.5]} color="#3a6cff" intensity={30 * (1 - p) * k} distance={5} decay={1.3} /></>; };
const heroDoor = (f: number): Act => ({ pose: live(stand(0), f, 0.6), t: f / 30, position: [0, 0, 3.12], rotationY: 180, look: [0, -2], ...exprs(f, [[0, "determined"], [2072, "grim"]]) });
const s15a: Shot = {
  id: "A15a-there", from: CUT.s15a, to: CUT.s15b, look: "night", ink: false, bloom: 0.6,
  cam: [{ f: CUT.s15a, pos: move([0.02, 1.5, -3.25], [0.0, 1.48, -2.9], CUT.s15a, CUT.s15b, 5), look: move([0, 1.16, 3.1], [0, 1.2, 3.1], CUT.s15a, CUT.s15b, 5), fov: (f) => lerp(27, 21, ss(CUT.s15a - 4, CUT.s15b + 4, f)) }],
  dof: { blur: 12, focus: [0, 1.4, 3.1] },
  scene: ({ f }) => {
    const h = heroDoor(f);
    const back = (x: number, yaw: number, t: number): Act => ({ pose: live(stand(1), f + t, 0.6), t: f / 30 + t, position: [x, 0, -0.95], rotationY: yaw, look: [0, 0], expr: "shock" });
    const man = (x: number, z: number, yaw: number, t: number): Act => ({ pose: live(stand(0), f + t, 0.7), t: f / 30 + t, position: [x, 0, z], rotationY: yaw, look: [0, 0], expr: "grim" });
    return (
      <>
        <Near />
        <Office night door={1} chair={null} windows={false} light={{ key: [0.05, 0.35, -1], keyColor: "#ffd8a8", keyI: 0.75 }} target={[0, 1, 2.6]} shadowSize={3} corridor={1.25} laptop={false} coat={[-1.75, 0, 2.95]} />
        <Flash f={f} />
        <pointLight position={[0, 1.35, 2.1]} color="#fff0dc" intensity={1.5} distance={1.6} decay={1.2} />
        <Person s={HERO_RICH} a={h} gain={1} tint={0.4} seed={HERO_SEED} cups={[cupIn(h, HERO_RICH, 1, [0.2, 1.0, 0.33], { mark: true, grip: 0.026 }), cupIn(h, HERO_RICH, -1, [-0.2, 1.0, 0.33], { grip: 0.026 })]} />
        <Person s={COP} a={man(0.62, 4.15, 186, 20)} gain={0.85} tint={0.5} seed={4} />
        <Person s={OFFICERS[0]} a={man(-0.68, 4.3, 172, 50)} gain={0.8} tint={0.5} seed={6} />
        <Person s={OFFICERS[1]} a={man(-1.25, 4.5, 165, 80)} gain={0.8} tint={0.5} seed={7} />
        <Person s={PARTNER} a={back(-0.53, 4, 10)} gain={0.5} tint={0.5} seed={3} />
        <Person s={FIANCEE} a={back(0.5, -4, 33)} gain={0.5} tint={0.5} seed={5} />
      </>
    );
  },
};
const PALE_P: YouSpec = { ...PARTNER, skin: mixHex(PARTNER.skin, "#eef0ea", 0.38) }, PALE_F: YouSpec = { ...FIANCEE, skin: mixHex(FIANCEE.skin, "#eef0ea", 0.42) };      // the blood has left their faces
const FC1: V3 = [-0.33, DK.top + 0.0015, 0.07], FC2: V3 = [-0.6, DK.top + 0.0015, 0.07], LAND: V3 = [-0.88, DK.top + 0.0015, -0.2], LAND2: V3 = [-0.9, DK.top + 0.0015, -0.16];
const s15b: Shot = {
  id: "A15b-end", from: CUT.s15b, to: TOTAL, look: "night", ink: false, bloom: 0.55,
  cam: [{ f: CUT.s15b, pos: (f) => { const u = 0.4 * ss(2092, 2146, f) + 0.6 * ss(2110, 2226, f); return lerp3([-0.65, 1.5, 2.2], [-0.6, 1.5, 1.62], u); }, look: (f) => { const u = 0.4 * ss(2092, 2146, f) + 0.6 * ss(2110, 2226, f); return lerp3([-0.65, 1.0, -0.5], [-0.6, 1.02, -0.5], u); }, fov: 50 }],
  dof: { blur: 4, focus: (f) => lerp3([-0.5, 1.3, -0.5], [-0.4, 1.1, -0.15], ss(2138, 2170, f)) },
  scene: ({ f }) => {
    // cup 1: set down at LAND (2108), slid along the desk to the partner (2113); cup 2: set down in front of her (2138)
    const l1 = ss(2099, 2107, f), sl = ss(2106, 2114, f), off1 = ss(2114, 2124, f), l2 = ss(2117, 2129, f), sl2 = ss(2128, 2138, f), off2 = ss(2139, 2150, f);
    const h: Act = { pose: live(stand(lerp(lerp(6, 12, l1), 2, off2)), f, 0.6), t: f / 30, position: [lerp(-1.19, -1.07, off2), 0, -0.6], rotationY: lerp(38, 48, off2), look: [lerp(14, 6, off2), lerp(-12, 0, off2)], ...exprs(f, [[0, "determined"], [2146, "grim"]]) };
    const r1 = fromP(HERO_RICH, [0.16, 1.0, 0.34], h), r2 = fromP(HERO_RICH, [-0.18, 1.0, 0.33], h);
    const c1 = l1 < 1 ? lerp3(r1, LAND, l1) : lerp3(LAND, FC1, sl), c2 = l2 < 1 ? lerp3(r2, LAND2, l2) : lerp3(LAND2, FC2, sl2), push2 = lerp3(LAND2, add(LAND2, [0.03, 0, 0.03]), sl2);
    const push = lerp3(LAND, add(LAND, [0.03, 0, 0.03]), sl);
    // the empty hand leaves over the desk edge in an arc, never through the top
    const away = (a: V3, b: V3, u: number): V3 => { const c: V3 = [b[0], a[1] + 0.2, b[2]]; return lerp3(lerp3(a, c, u), lerp3(c, b, u), u); };
    const hl: H = { side: 1, at: away(l1 < 1 ? c1 : push, fromP(HERO_RICH, [0.25, 0.56, 0.06], h), off1), dir: lerp3(dirW(h, [-0.2, 0, 1]), [0.3, -1, 0], ss(0.5, 1, off1)), open: ss(2107, 2112, f), cup: false, res: 0.002, up: lerp3([0, 1, 0], [1, 0.3, 0], off1) };
    const hr: H = { side: -1, at: away(l2 < 1 ? c2 : push2, fromP(HERO_RICH, [-0.25, 0.56, 0.06], h), off2), dir: lerp3(dirW(h, [0.2, 0, 1]), [0.3, -1, 0], ss(0.5, 1, off2)), open: ss(2129, 2134, f), cup: false, res: 0.002, up: lerp3([0, 1, 0], [1, 0.3, 0], off2) };
    const w: Act = { pose: live(stand(-3), f + 12, 0.6), t: f / 30 + 0.5, position: [-0.55, 0, -1.02], rotationY: -10, look: [lerp(-26, lerp(-8, -28, ss(2148, 2158, f)), ss(2126, 2136, f)), lerp(0, lerp(-18, 1, ss(2148, 2158, f)), ss(2126, 2136, f))], ...exprs(f, [[0, "shock"], [2129, "worried"], [2149, "tense"]]) };
    const p: Act = { pose: live(stand(-2), f + 44, 0.6), t: f / 30 + 1.1, position: [-0.13, 0, -1.1], rotationY: -14, look: [lerp(-24, lerp(0, -28, ss(2130, 2142, f)), ss(2106, 2114, f)), lerp(0, lerp(-20, 1, ss(2130, 2142, f)), ss(2106, 2114, f))], ...exprs(f, [[0, "shock"], [2108, "worried"], [2133, "tense"]]) };
    return (
      <>
        <Near />
        <Office night door={1} chair={20} chairAt={[0.9, 0, -1.35]} light={nightKey([0.3, 0.32, 1])} laptop={false} photo={false} mug={[0.6, DK.top, 0.05]} sample={false} partition={false} corridor={0.5} fill={0.5} />
        <pointLight position={[-0.1, 1.3, 0.9]} color="#ffd2a0" intensity={2.2} distance={3} decay={1.3} />
        <pointLight position={[-1.2, 2.0, 2.4]} color="#ff4a3a" intensity={2.6 * police(f)} distance={5} decay={1.2} /><pointLight position={[0.8, 2.0, 2.4]} color="#3a6cff" intensity={4 * (1 - police(f))} distance={5} decay={1.2} />
        <Person s={PALE_P} a={p} gain={1.2} tint={0.3} seed={3} />
        <Person s={PALE_F} a={w} gain={1.04} tint={0.42} seed={5} />
        <Person s={HERO_RICH} a={h} gain={1} tint={0.42} seed={HERO_SEED} cups={[hl, hr]} />
        <Cup position={c1} rotY={0.15} steam={f / 30} /><Cup position={c2} rotY={-0.1} mark steam={f / 30 + 0.8} />
        <Contract p={[-0.2, DK.top + 0.0005, -0.27]} yaw={Math.PI + 0.12} sign={1} />
      </>
    );
  },
};

export const shotsA = (): Shot[] => [s1a, s1b, s2b, s3a, s3b, s4a, s4b, s5a, s7a, s13a, s13b, s14a, s14b, s15a, s15b];
void holdCup; void mixPose; void CUP_S;
