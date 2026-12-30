// What If 20 "Copy Yourself" (agent T): the kitchen. g3 the dishes, k1-k5 he comes home to a dark kitchen and turns on the light, t1-t4 the meeting, t7 nobody says anything, t8 number two looks at the floor.
// All six sit on KT.seat; sitAct = the seated body, armsOf = what each of them does with his hands (one character each), aim = the head turns to a world point.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { NOINK } from "../../engine/ink";
import { You, YouSpec } from "../../cast/You";
import { rbox, ring } from "../../cast/toon";
import { memo } from "../../world/util";
import { HandC, HideHands } from "../../world/usb/handC";
import { Toon } from "../../world/vault/props";
import { onFace } from "../../world/unrob/homeProps";
import { Inst, rng, setInst } from "../../world/usb/kitB";
import { std } from "../../world/ten/motelKit";
import { ArmNo, CopyMan, copySpec, FridgeDoorArt } from "../../world/copy/kit";
import { Kitchen, KT } from "../../world/copy/kitchen";
import { says } from "../midnight/act";
import { Act, clamp01, dirW, Ex, exprs, FH, FIST, HAND, handM, handPose, hnd, inP, lerp, lerp3, liveOn, Man, mixPose, move, mtx, placed, POINT, PoseDef, S, scr, sh, ss, STAND, toW, tt, u01, V3, v3, withHands, yawTo, youMats, youPoint } from "./act";
import { COPY, CopyNo, HERO } from "./cast";
import { beats, CUT, W } from "./timeline";

const ALL: CopyNo[] = [1, 2, 3, 4, 5, 6], D2R = Math.PI / 180;
const N3 = (v: V3) => new THREE.Vector3(...v).normalize();
const mixH = (a: FH, b: FH, t: number): FH => (t <= 0 ? a : t >= 1 ? b : { side: a.side, wrist: lerp3(a.wrist, b.wrist, t), dir: lerp3(a.dir, b.dir, t), palm: lerp3(a.palm, b.palm, t), pose: mixPose(a.pose, b.pose, t), pole: lerp3(a.pole ?? [a.side * 0.9, 0.3, -0.2], b.pole ?? [b.side * 0.9, 0.3, -0.2], t), s: lerp(a.s ?? 1.2, b.s ?? 1.2, t) });
const wrap = (x: number) => ((x + 540) % 360) - 180;
/** head turn (yaw, pitch) toward a world point; the spine's own yaw is taken off */
const aim = (p: V3, yaw: number, to: V3, headY = 1.2, spineYaw = 0): [number, number] => { const d = Math.hypot(to[0] - p[0], to[2] - p[2]); return [Math.max(-72, Math.min(72, wrap(yawTo(p, to) - yaw - spineYaw))), Math.atan2(to[1] - p[1] - headY, d) / D2R]; };

// ================================================================ six people at a table
const SEAT: PoseDef = { root: [0, -0.28, 0], pelvis: [0, 0, 0], spine: [8, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], ikFL: { ankle: [0.142, 0.08, 0.33], yaw: 8 }, ikFR: { ankle: [-0.15, 0.08, 0.3], yaw: 10 }, shL: [-24, 0, 12], elL: -62, shR: [-24, 0, -12], elR: -62 };
type Body = { lean: number; turn: number; roll: number; tilt: number; nod: number };
/** how each of them sits: lean forward, turned, slumped to a side, the head tilted (roll), the chin down */
const BODY: Record<CopyNo, Body> = {
  1: { lean: 7, turn: -4, roll: 0, tilt: 0, nod: 0 }, 2: { lean: 24, turn: 6, roll: 8, tilt: -3, nod: 5 }, 3: { lean: 15, turn: 0, roll: -7, tilt: -13, nod: 6 },
  4: { lean: 11, turn: 0, roll: 0, tilt: 0, nod: 0 }, 5: { lean: 5, turn: 0, roll: -4, tilt: 7, nod: -3 }, 6: { lean: 18, turn: 2, roll: 7, tilt: -4, nod: 9 },
};
const FACE: Record<CopyNo, Ex> = { 1: "neutral", 2: "worried", 3: "tired", 4: "deadpan", 5: "smile", 6: "sad" };
const sitAct = (n: CopyNo, f: number, at: V3, o: { pose?: Partial<PoseDef>; act?: Partial<Act>; k?: number; look?: [number, number]; b?: Partial<Body> } = {}): Act => {
  const s = KT.seat[n], b = { ...BODY[n], ...o.b }, l = aim(s.p, s.yaw, at, 1.2, b.turn);
  return { pose: liveOn({ ...SEAT, spine: [b.lean, b.turn, b.roll], neck: [-b.lean * 0.4, 0, 0], head: [-b.lean * 0.5 + b.nod, 0, 0], ...o.pose } as Record<string, unknown>, f + n * 31, o.k ?? 0.5), t: tt(f), position: s.p, rotationY: s.yaw, look: [l[0] + (o.look?.[0] ?? 0), l[1] + (o.look?.[1] ?? 0), b.tilt], expr: FACE[n], ...o.act };
};
const TY = KT.table.y;
const CURL = handPose({ index: [3, 52, 62], middle: [0, 56, 64], ring: [-3, 58, 66], pinky: [-7, 60, 68], thumb: [0.09, 0.045, 0.012] });
const H = (a: Act, side: 1 | -1, w: V3, d: V3, p: V3, pose: FH["pose"], pole?: V3): FH => hnd(a, side, w, d, p, pose, { pole: pole ?? [side * 0.42, 0.3, 0.42], s: 1.18 });
/** both hands clasped above the table, the elbows on it */
const clasp = (a: Act, y = 0.98, z = 0.37): FH[] => [H(a, 1, [0.075, y, z], [-0.62, 0.62, 0.3], [-0.72, -0.5, -0.3], CURL), H(a, -1, [-0.075, y - 0.012, z + 0.012], [0.62, 0.62, 0.3], [0.72, -0.5, -0.3], CURL)];
const flat = (a: Act, side: 1 | -1, x: number, z: number, yaw = 0.5): FH => H(a, side, [side * x, TY + 0.046, z], [-side * S(yaw), -0.1, Math.cos(yaw)], [0, -1, -0.1], HAND.rest, [side * 0.95, 0.75, -0.2]);
const flats = (a: Act): FH[] => [flat(a, 1, 0.06, 0.4, 0.7), flat(a, -1, 0.1, 0.35, 0.7)];
/** the calm pose of each one: the left forearm stands on its elbow so that the number reads */
const armsOf = (n: CopyNo, a: Act, f: number): FH[] => {
  if (n === 1) return [H(a, 1, [0.235, 1.0, 0.33], [-0.05, 1, 0.05], [-0.1, -0.05, 1], POINT), flat(a, -1, 0.05, 0.4, 0.9)];                                                    // the good pupil: a finger up, the other arm folded
  if (n === 2) return [H(a, 1, [0.06, 0.965, 0.32], [-0.42, 0.85, 0.1], [-0.55, -0.1, -0.8], CURL), H(a, -1, [-0.06, 0.95, 0.335], [0.42, 0.85, 0.1], [0.55, -0.1, -0.8], CURL)];  // his fists under his chin
  if (n === 3) return [H(a, 1, [0.215, 1.03, 0.255], [-0.12, 0.98, -0.12], [-0.95, 0.05, -0.3], HAND.open), flat(a, -1, 0.1, 0.38, 0.7)];                                          // the cheek in his palm
  if (n === 5) return [H(a, 1, [0.41, 1.12, 0.15], [0.12 + 0.14 * S(f / 4.5), 0.98, 0.05], [-0.1, -0.05, 1], HAND.open), flat(a, -1, 0.12, 0.4, 0.6)];                              // a little wave
  if (n === 6) return [H(a, 1, [0.015, 0.985, 0.37], [-0.12, 0.98, -0.1], [-0.2, -0.05, -1], CURL, [0.2, 0.3, 0.6]), flat(a, -1, 0.02, 0.33, 0.9)];                                       // hides behind his fist
  return clasp(a);
};
const Six: React.FC<{ f: number; who?: CopyNo[]; act: (n: CopyNo) => Act; hands?: (n: CopyNo, a: Act) => FH[]; toward?: V3 }> = ({ f, who = ALL, act, hands, toward }) => <>{who.map((n) => { const a = act(n); return <CopyMan key={n} n={n} f={f} a={a} hands={hands ? hands(n, a) : armsOf(n, a, f)} toward={toward} />; })}</>;

// ================================================================ people in the dark: the same model with less light on it
const Dim: React.FC<{ s: YouSpec; a: Act; hands?: FH[]; gain?: number; tint?: number; seed?: number }> = ({ s, a: a0, hands = [], gain = 0.2, tint = 0.9, seed = 8 }) => {
  const a = hands.length ? withHands(s, a0, hands) : a0, M = youMats(placed(s, a));
  return (<><HideHands key={a.t} left={hands.some((h) => h.side > 0)} right={hands.some((h) => h.side < 0)}><You {...placed(s, a)} expr={a.expr} blink={a.blink} seed={seed} light={{ gain, tint }} /></HideHands>
    {hands.map((h0, i) => { const h = { ...h0, wrist: v3(new THREE.Vector3().setFromMatrixPosition(M[h0.side > 0 ? "haL" : "haR"])) }, m = handM(h), q = new THREE.Vector3().setFromMatrixPosition(M[h.side > 0 ? "elL" : "elR"]).applyMatrix4(m.clone().invert()).normalize(); return <HandC key={i} matrix={m} pose={h.pose} skin={s.skin} side={h.side} fore={[q.x, q.y, -h.side * q.z]} gain={gain} tint={tint} res={0.0015} />; })}</>);
};
const eyeG = () => memo("t20:eye", () => new THREE.SphereGeometry(1, 28, 20));
/** white eyes that open in the dark: k 0 = shut .. 1 = open; look = where the pupils go (-1..1) */
const Eyes: React.FC<{ s: YouSpec; a: Act; k: number; look?: [number, number] }> = ({ s, a, k, look = [0, 0] }) => {
  if (k < 0.06) return null; const m = youMats(placed(s, a)).head, u = 0.165 / 42;
  return (<group matrixAutoUpdate={false} matrix={m}>{([[-15.5, 1, 1], [16.5, 2.2, 0.94]] as V3[]).map(([x, y, q], i) => { const p = onFace(x * u, y * u, -0.004); return (<group key={i} position={p} scale={[q, q, 1]}>
    <mesh geometry={eyeG()} scale={[0.044, 0.052 * k, 0.012]} layers={NOINK} material={memo("t20:eyeW", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#fbfaf0").multiplyScalar(1.15) }))} />
    <mesh geometry={eyeG()} position={[0.012 * look[0], 0.013 * look[1] * k, 0.009]} scale={[0.0165, 0.02 * Math.min(1, k * 1.15), 0.008]} layers={NOINK} material={memo("t20:eyeB", () => new THREE.MeshBasicMaterial({ color: "#0c0a10" }))} /></group>); })}</group>);
};

// ================================================================ g3: number three and the tower of plates
const PLATE = memo("t20:plateG", () => new THREE.LatheGeometry(([[0, 0.002], [0.062, 0.002], [0.068, 0.006], [0.122, 0.022], [0.126, 0.026], [0.121, 0.028], [0.066, 0.012], [0, 0.01]] as [number, number][]).map(([a, b]) => new THREE.Vector2(a, b)), 48));
const RIM = memo("t20:plateR", () => new THREE.LatheGeometry(([[0.098, 0.0185], [0.108, 0.0228], [0.11, 0.0252], [0.097, 0.0212]] as [number, number][]).map(([a, b]) => new THREE.Vector2(a, b)), 48));
const plateM = () => memo("t20:plateM", () => std("#e6dfcd", 0.25)), rimM = (i: number) => memo(`t20:rim${i % 3}`, () => std(["#3f7890", "#b8452f", "#d29a35"][i % 3], 0.35));
const PL = 0.0205, NP = 42, TOW: V3 = [0.46, KT.counter.y + 0.002, -2.52];
/** the tower sways: the matrix of plate i */
const plateAt = (i: number, f: number): THREE.Matrix4 => { const r = rng(40 + i), u = i / NP, sw = 0.075 * S(f / 6.2) + 0.03 * S(f / 3.7 + 1), x = sw * u * u + 0.012 * (r() - 0.5) + 0.02 * S(i * 0.7) * u, z = 0.03 * S(f / 8 + 1) * u * u + 0.012 * (r() - 0.5); return mtx([TOW[0] + x, TOW[1] + i * PL, TOW[2] + z], [0.02 * (r() - 0.5), r() * 6, -sw * u * 0.9 + 0.03 * (r() - 0.5)]); };
const Tower: React.FC<{ f: number }> = ({ f }) => <>{Array.from({ length: NP }, (_, i) => { const m = plateAt(i, f); return <group key={i} matrixAutoUpdate={false} matrix={m}><mesh geometry={PLATE} material={plateM()} castShadow receiveShadow layers={NOINK} /><mesh geometry={RIM} material={rimM(i)} layers={NOINK} receiveShadow /></group>; })}</>;
const Foam: React.FC<{ f: number }> = ({ f }) => {
  const m = memo("t20:foam", () => std("#e9f0f2", 0.45, 0, { emissive: new THREE.Color("#8fb4c8"), emissiveIntensity: 0.12 })), bm = memo("t20:bub", () => new THREE.MeshPhysicalMaterial({ color: "#eaf6ff", roughness: 0.05, transparent: true, opacity: 0.42, depthWrite: false, clearcoat: 1 }));
  return (<><Inst count={150} cast receive geo={memo("t20:foamG", () => new THREE.SphereGeometry(1, 14, 10))} mat={m} fill={(im) => { const r = rng(8); for (let i = 0; i < 150; i++) { const x = (r() - 0.5) * 0.72, z = -2.66 + (r() - 0.5) * 0.4, q = 1 - Math.hypot(x / 0.4, (z + 2.66) / 0.24); setInst(im, i, [x, 0.885 + 0.075 * Math.max(0, q) * (0.6 + r() * 0.8), z], [0, 0, 0], 0.022 + r() * 0.034); } }} />
    <Inst key={`b${f}`} count={9} geo={memo("t20:foamG", () => new THREE.SphereGeometry(1, 14, 10))} mat={bm} fill={(im) => { const r = rng(21); for (let i = 0; i < 9; i++) { const p = r(), u = (f / 90 + p) % 1; setInst(im, i, [(r() - 0.5) * 0.9 + 0.05 * S(f / 14 + i), 1.0 + u * 0.95, -2.62 + (r() - 0.5) * 0.4], [0, 0, 0], (0.012 + r() * 0.016) * Math.min(1, (1 - u) * 6)); } }} /></>);
};
const g3 = sh("g3", CUT.g3, CUT.g4, "interior", move(CUT.g3, CUT.g4, [0.1, 1.46, -4.75], [0.17, 1.5, -4.5], [0.22, 1.4, -2.3], [0.23, 1.42, -2.3], 46, 45),
  ({ f }) => {
    const sw = 0.075 * S((f - 3) / 6.2), set0 = ss(CUT.g3, W.dishes, f), p: V3 = [0.03, 0, -2.15], a: Act = { pose: liveOn({ ...STAND, spine: [5, 4, lerp(3, 9, set0) + 50 * sw], neck: [0, 0, 0], head: [0, 0, 20 * sw], root: [0, 0.03, 0], hipL: [0, 0, 5], hipR: [0, 0, -5], ftL: 12, ftR: 12 }, f, 0.6), t: tt(f), position: p, rotationY: 180, look: [-26 - 60 * sw, 13], ...exprs(f, [[0, "strain"], [CUT.g3 + 7, "ohno"], [W.dishes - 2, "panic"], [W.dishesEnd + 4, "forced"]]) };
    // the last plate: his left hand (the tower's side) lowers it onto the top; the right one holds a soapy plate
    const top = plateAt(NP - 1, f), set = ss(CUT.g3, W.dishes, f), last = mtx([lerp(-0.2, -0.165, set), lerp(0.06, 0.03, set) + 0.006 * S(f * 0.9), 0.03], [0, 0, 0.07 * S(f / 4) + 1.2 * sw]).premultiply(new THREE.Matrix4().makeTranslation(...v3(new THREE.Vector3().setFromMatrixPosition(top)))), c = new THREE.Vector3().setFromMatrixPosition(last);
    // the plate stands on the tips of his fingers like on a waiter's hand
    const d3 = N3([0.2, 0.96, -0.18]), L: FH = { side: -1, wrist: [c.x - d3.x * 0.178 - 0.01, c.y - d3.y * 0.178, c.z - d3.z * 0.178 + 0.01], dir: v3(d3), palm: [0.95, -0.2, -0.1], pose: handPose({ index: [14, 6, 14], middle: [3, -6, 12], ring: [-9, 6, 14], pinky: [-18, 10, 18], thumb: [0.115, 0.05, 0.075] }), pole: [-0.9, 0.9, 0.1], s: 1.15 };
    const R = hnd(a, 1, [0.2, 0.99 + 0.012 * S(f / 2.4), 0.42], [-0.3, 0.1, 1], [-0.5, -0.8, 0.1], CURL, { pole: [0.8, 0.5, -0.1], s: 1.15 });
    return (<><Kitchen f={f} mode="day" target={[0.2, 1.2, -2.3]} size={1.7} skip={["back", "garden", "lamp"]} /><CopyMan n={3} f={f} a={a} hands={[L, R]} flip /><Tower f={f} />
      <group matrixAutoUpdate={false} matrix={last}><mesh geometry={PLATE} material={plateM()} castShadow receiveShadow layers={NOINK} /><mesh geometry={RIM} material={rimM(1)} layers={NOINK} /></group><Foam f={f} /></>);
  }, { dof: { blur: 5, focus: [0.2, 1.3, -2.3] } });

// ================================================================ the hero in the dark
const heroDim = (f: number, p: V3, yaw: number, pose: Partial<PoseDef> = {}, act: Partial<Act> = {}): Act => ({ pose: liveOn({ ...STAND, shL: [2, 0, 12], shR: [2, 0, -12], ...pose } as Record<string, unknown>, f, 0.7), t: tt(f), position: p, rotationY: yaw, expr: "neutral", ...act });
const DARK: Ex = "asleep";
const darkSit = (n: CopyNo, f: number): Act => sitAct(n, f, [0.2, 1.4, 2.6], { act: { expr: DARK } });
const DarkSix: React.FC<{ f: number; who?: CopyNo[]; gain?: number }> = ({ f, who = ALL, gain = 0.16 }) => <>{who.map((n) => { const a = darkSit(n, f); return <Dim key={n} s={copySpec(n)} a={a} gain={gain} hands={n === 4 ? clasp(a) : undefined} seed={8 + n * 3} />; })}</>;

// k1: the door opens, he stands there against the street; on both sides of the table dark shapes that he does not see
const k1 = sh("k1", CUT.k1, CUT.k2, "night", move(CUT.k1, CUT.k2, [0.27, 1.56, -2.92], [0.2, 1.53, -2.6], [-0.42, 1.22, 3], [-0.46, 1.2, 3], 51, 50),
  ({ f }) => {
    const o = ss(CUT.k1 - 8, W.home2 + 8, f), go = ss(W.home2 + 2, W.dark + 4, f), a = heroDim(f, [-0.84, -0.02 * (1 - go), lerp(3.5, 2.55, go)], 180, { spine: [3, 0, 0], hipL: [-16 * S(go * Math.PI * 2), 0, 3], hipR: [16 * S(go * Math.PI * 2), 0, -3], knL: 14 * Math.abs(S(go * 6.3)), knR: 14 * Math.abs(S(go * 6.3)), shL: [lerp(-46, 4, o), 0, 14], elL: lerp(-30, -16, o) }, { look: [12 * S((f - CUT.k1) / 9), 0], ...exprs(f, [[0, "neutral"], [W.dark, "wary"]]) });
    return (<><Kitchen f={f} mode="dark" door={o} target={[0.6, 1.2, 0.6]} size={3} skip={["fruit", "lamp"]} amb={5} /><Dim s={HERO} a={a} gain={0.5} /><DarkSix f={f} who={[1, 2, 3, 5, 6]} gain={0.13} /></>);
  }, { dof: { blur: 0.6, focus: [-0.8, 1.2, 2.4] }, bloom: 0.6 });

// k2: the strip of moonlight on the fridge: the list, the postcard, the pineapple
const k2 = sh("k2", CUT.k2, CUT.k3, "night", move(CUT.k2, CUT.k3, [-0.1, 1.5, 1.5], [0.4, 1.45, 1.82], [2, 1.36, 1.84], [2, 1.375, 1.895], 38, 36),
  ({ f }) => {
    return (<><Kitchen f={f} mode="dark" target={[1.6, 1.3, 1.7]} size={1.5} seats={[]} skip={["lamp", "fruit"]} /><FridgeDoorArt matrix={KT.fridgeDoor} /></>);
  }, { dof: { blur: 1.2, focus: [1.98, 1.4, 1.9] } });

// k3: he thinks and scratches his left sleeve; behind him pairs of eyes open one after another
const K3C = { a: [0.5, 1.5, 2.88] as V3, b: [0.53, 1.49, 2.74] as V3, l: [0.6, 1.37, 1.2] as V3, fov: 50 }, K3H = scr(K3C.a, K3C.l, K3C.fov, 0.7, 0.4, 1.58), K3P: V3 = [K3H[0], 0, K3H[2]];
/** who, where on the screen his face is (x, y of the frame, metres from the lens), when his eyes open; the camera cheats the seats so that nobody hides behind the hero */
const PEEK: { n: CopyNo; s: V3; at: number; roll: number }[] = [
  { n: 1, s: [0.15, 0.42, 3.1], at: 5, roll: 3 }, { n: 4, s: [0.405, 0.345, 4.3], at: 12, roll: 0 }, { n: 3, s: [0.265, 0.365, 3.7], at: 18, roll: -7 },
  { n: 2, s: [0.36, 0.47, 3.1], at: 23, roll: 5 }, { n: 6, s: [0.3, 0.585, 2.7], at: 28, roll: 0 }, { n: 5, s: [0.145, 0.545, 2.75], at: 33, roll: 8 },
];
const k3 = sh("k3", CUT.k3, CUT.k4, "night", move(CUT.k3, CUT.k4, K3C.a, K3C.b, K3C.l, K3C.l, K3C.fov, K3C.fov - 1),
  ({ f }) => {
    const a = heroDim(f, K3P, -10, { spine: [4, 0, -2], neck: [2, 0, 0] }, { look: [16 + 8 * S(f / 11), 9 + 3 * S(f / 9), 5], ...exprs(f, [[0, "curious"], [W.anybody + 2, "eyebrow"]]) }), q = S(f * 0.95), rub = 0.018 * q;
    const L = hnd(a, 1, [-0.05, 1.17, 0.27], [-0.93, 0.3, 0.1], [0.05, -0.25, -1], HAND.relaxed, { pole: [0.6, 0.5, 0.25], s: 1.16 }), R = hnd(a, -1, [-0.035 + rub, 1.21 + rub * 0.5, 0.35], [0.93, -0.22, -0.18], [0.1, -0.45, -0.9], mixPose(CURL, HAND.relaxed, 0.45 + 0.35 * q), { pole: [-0.75, 0.6, 0.35], s: 1.16 });
    return (<><Kitchen f={f} mode="dark" target={[0.9, 1.3, 1.4]} size={2} seats={[]} empty={false} skip={["table"]} keyDir={[1.0, 0.5, 0.9]} amb={1.4} /><Dim s={HERO} a={a} hands={[L, R]} gain={0.62} tint={0.8} />
      {PEEK.map(({ n, s, at, roll }) => { const h = scr(K3C.a, K3C.l, K3C.fov, s[0], s[1], s[2]), yaw = yawTo(h, [0.8, 0, 2]) - 6, t0 = CUT.k3 + at, b: Act = { pose: liveOn({ ...SEAT, root: [0, h[1] - 1.49, 0], spine: [6, 0, roll] } as Record<string, unknown>, f + n * 20, 0.6), t: tt(f), position: [h[0], 0, h[2]], rotationY: yaw, look: [6, 0, roll * 0.5], expr: DARK }, bl = f > t0 + 8 && ((f - t0 - 8) % (17 + n)) < 2 ? 0.08 : 1; return <React.Fragment key={n}><Dim s={copySpec(n)} a={b} gain={0.13} /><Eyes s={copySpec(n)} a={b} k={ss(t0, t0 + 3, f) * bl} look={n === 6 ? [0.2, -0.8] : [0.25, 0.1]} /></React.Fragment>; })}</>);
  }, { dof: { blur: 1.0, focus: [0.95, 1.4, 1.7] }, bloom: 0.5 });

// k4: his finger on the switch; the click; the light
const ON = W.light + 1, SW = KT.switch;
const k4 = sh("k4", CUT.k4, CUT.k5, "interior", move(CUT.k4, CUT.k5, [-1.36, 1.46, 1.9], [-1.3, 1.45, 1.93], [-0.1, 1.33, 2.7], [-0.1, 1.34, 2.69], 48, 48),
  ({ f }) => {
    const lit = f >= ON, press = ss(W.turn - 2, ON, f) * (1 - 0.1 * ss(ON + 2, ON + 8, f)), p: V3 = [0.12, 0, 2.6], a = heroDim(f, p, -48, { spine: [5, 0, 0], shL: [4, 0, 12] }, { look: lit ? [lerp(-4, -58, ss(ON + 3, ON + 9, f)), 0] : [18, -12], ...exprs(f, [[0, "neutral"], [ON + 1, "braceShut"], [ON + 7, "shock"]]) });
    const tip: V3 = [SW[0], SW[1] + 0.018, SW[2] - 0.022 - 0.05 * (1 - press)], dir = N3([-0.3, 0.06, 0.95]), s = 1.18, h: FH = { side: -1, wrist: [tip[0] - dir.x * 0.158 * s - 0.012, tip[1] - dir.y * 0.158 * s, tip[2] - dir.z * 0.158 * s], dir: v3(dir), palm: [0.1, -1, 0.1], pose: POINT, pole: toW(a, [-0.7, 0.6, 0.1]), s };
    return (<><Kitchen f={f} mode={lit ? "lit" : "dark"} sw={lit} target={[0, 1.2, 2.4]} size={1.6} seats={[]} keyDir={lit ? [-0.5, 0.75, -0.75] : [-0.8, 0.6, -0.8]} amb={lit ? 1 : 6.5} />{lit ? <Man s={HERO} a={a} hands={[h]} /> : <Dim s={HERO} a={a} hands={[h]} gain={0.72} tint={0.7} />}</>);
  }, { dof: { blur: 1.5, focus: [0.1, 1.3, 2.7] } });

// ================================================================ k5: all six are looking at you
const K5: { a: V3; b: V3; la: V3; lb: V3 } = { a: [0.02, 2.5, 3.35], b: [0, 2.42, 3.02], la: [0.02, 1.0, -0.8], lb: [0.02, 1.02, -0.85] };
const YOUEYE: V3 = [0, 1.72, 2.5];
const k5 = sh("k5", CUT.k5, CUT.t1, "interior", move(CUT.k5, CUT.t1, K5.a, K5.b, K5.la, K5.lb, 52, 51.5),
  ({ f }) => {
    const act = (n: CopyNo): Act => { const bl = (at: number) => { const d = Math.abs(f - at); return d < 3 ? (d <= 1 ? 1 : 0.5) : 0; }, hide = n === 6 ? ss(W.copies, W.copies + 9, f) : 0;
      return sitAct(n, f, YOUEYE, { k: 0.35, look: [16 * hide, -13 * hide], act: { blink: n === 1 ? bl(W.six2 + 4) : n === 4 ? bl(W.table - 2) : n === 6 ? bl(W.copies + 3) : 0, expr: n === 5 ? (f < W.sitting ? "smile" : "laugh") : FACE[n] } }); };
    return (<><Kitchen f={f} mode="lit" target={[0, 0.9, -0.7]} size={2.2} swing={0.02 * S(f / 13)} skip={["front"]} /><Six f={f} act={act} /></>);
  }, { dof: { blur: 0.8, focus: [0, 1.2, -0.9] } });

// ================================================================ t1: "We had a meeting"
const t1 = sh("t1", CUT.t1, CUT.t2, "interior", move(CUT.t1, CUT.t2, [0.1, 1.5, 0.42], [0.06, 1.46, 0.16], [0, 1.13, -2.07], [0, 1.14, -2.07], 41, 40),
  ({ f }) => {
    const nod = S(ss(W.meeting, W.meeting + 14, f) * Math.PI), act = (n: CopyNo) => (n === 4 ? sitAct(4, f, [0.05, 1.45, 0.6], { k: 0.8, pose: { spine: [11 + 3 * nod, 3 * S(f / 15), 0] }, act: { ...(f < W.meetingEnd + 1 ? says(f, "smile", beats(W.we1, W.meetingEnd)) : exprs(f, [[0, "smile"], [W.says2 + 8, "smile"]])) }, look: [0, -4 * nod] }) : sitAct(n, f, [0, 1.25, -2.07], { b: { tilt: 0 } }));
    const hands = (n: CopyNo, a: Act): FH[] => { const c = clasp(a, 0.98 + 0.02 * nod, 0.38); if (n !== 4) return armsOf(n, a, f); const op = ss(W.we1 + 4, W.meeting, f) * (1 - ss(W.meetingEnd + 2, W.meetingEnd + 12, f)); return c.map((h) => mixH(h, H(a, h.side, [h.side * 0.22, 0.95, 0.4], [h.side * 0.35, 0.45, 0.8], [-h.side * 0.15, 1, -0.3], HAND.open), op)); };
    return (<><Kitchen f={f} mode="lit" target={[0, 1, -1.8]} size={1.6} skip={["front"]} /><Six f={f} who={[4]} act={act} hands={hands} /></>);
  }, { dof: { blur: 3, focus: [0, 1.2, -1.95] } });

// ================================================================ t2: "Somebody has to go to the dentist": one after another they hold their cheeks
const cheek = (a: Act, side: 1 | -1, f: number): FH => H(a, side, [side * 0.2, 1.075 + 0.004 * S(f / 2), 0.2], [-side * 0.12, 0.98, -0.1], [-side * 0.95, 0.05, -0.35], HAND.open, [side * 0.55, 0.45, 0.35]);
const OUCH: Record<CopyNo, number> = { 2: W.somebody + 1, 5: W.somebody + 12, 6: W.dentist - 12, 4: W.dentist, 3: W.dentist + 3, 1: W.dentist + 3 };
const t2 = sh("t2", CUT.t2, CUT.t3, "interior", move(CUT.t2, CUT.t3, [-1.2, 1.57, 1.85], [-1.2, 1.56, 1.82], [0.478, 1.1, -0.637], [0.291, 1.1, -0.753], 52.5, 52),
  ({ f }) => {
    const act = (n: CopyNo) => { const o = ss(OUCH[n], OUCH[n] + 6, f); return sitAct(n, f, [-1.1, 1.55, 1.75], { b: { tilt: BODY[n].tilt + 9 * o * (n % 2 ? 1 : 1), nod: BODY[n].nod }, act: exprs(f, [[0, n === 5 ? "smile" : FACE[n]], [OUCH[n] + 2, n === 6 ? "strain" : n === 5 ? "ohno" : n === 4 ? "worried" : "ohno"]]) }); };
    const hands = (n: CopyNo, a: Act) => { const c = armsOf(n, a, f), o = ss(OUCH[n], OUCH[n] + 6, f); const side = n === 2 || n === 5 ? -1 : 1; return c.map((h) => (h.side === side ? mixH(h, cheek(a, side, f), o) : h)); };   // two and five use the hand that the camera sees
    return (<><Kitchen f={f} mode="lit" target={[0.3, 1, -0.8]} size={2} skip={["front", "left", "lamp"]} seats={[2, 4, 5, 6]} empty={false} /><Six f={f} who={[2, 5, 6, 4]} act={act} hands={hands} /></>);
  }, { dof: { blur: 1.2, focus: [0.6, 1.2, -0.75] } });

// ================================================================ t3: "We voted": six left arms go up
const upArm = (a: Act, n: CopyNo, f: number): FH => H(a, 1, [n === 6 ? 0.13 : n === 5 ? 0.33 : n === 1 ? 0.35 : n === 2 ? 0.21 : 0.27, (n === 6 ? 1.07 : n === 1 ? 1.12 : n === 2 ? 1.18 : 1.24) + 0.006 * S(f / 5 + n), n === 6 || n === 1 ? 0.22 : 0.14], [0.02, 1, 0], [-0.1, -0.05, 1], n === 1 ? POINT : HAND.open, [0.8, 0.62, 0.42]);
const VOTE: Record<CopyNo, number> = { 1: CUT.t3 - 4, 4: CUT.t3 + 1, 5: CUT.t3 + 3, 2: CUT.t3 + 6, 3: CUT.t3 + 8, 6: W.voted - 2 };
const t3 = sh("t3", CUT.t3, CUT.t4, "interior", move(CUT.t3, CUT.t4, [0.14, 2.36, 3.16], [0.09, 2.3, 2.98], [0.02, 1.12, -0.85], [0.02, 1.13, -0.88], 51, 51),
  ({ f }) => {
    const act = (n: CopyNo) => sitAct(n, f, YOUEYE, { b: { tilt: BODY[n].tilt * 0.4, nod: n === 6 ? 10 : 0 }, act: { expr: n === 5 ? "smile" : n === 2 ? "worried" : n === 6 ? "sad" : n === 3 ? "tired" : n === 4 && f < W.voted ? "neutral" : f >= W.voted && n === 4 ? "smile" : "determined" } });
    const hands = (n: CopyNo, a: Act) => { const c = armsOf(n, a, f), u = ss(VOTE[n], VOTE[n] + 8, f); return c.map((h) => (h.side > 0 ? mixH(h, upArm(a, n, f), u) : h)); };
    return (<><Kitchen f={f} mode="lit" target={[0, 0.9, -0.7]} size={2.2} skip={["front"]} /><Six f={f} act={act} hands={hands} /></>);
  }, { dof: { blur: 0.8, focus: [0, 1.2, -0.9] } });

// ================================================================ t4: "It's you": six fingers at the camera
const AT = handPose({ index: [0, -3, 1], middle: [0, 94, 104], ring: [-3, 96, 104], pinky: [-7, 98, 104], thumb: [0.07, 0.05, -0.005] });
/** a straight arm from the real shoulder to a world point: forearm, wrist and finger on one line */
const pointAt = (n: CopyNo, a: Act, side: 1 | -1, to: V3): FH => { const q = new THREE.Vector3().setFromMatrixPosition(youMats(placed(copySpec(n), a))[side > 0 ? "shL" : "shR"]), d = new THREE.Vector3(...to).sub(q).normalize(), w = q.clone().addScaledVector(d, 0.455); return { side, wrist: v3(w), dir: v3(d), palm: v3(N3([d.x * 0.1, -1, d.z * 0.1])), pose: AT, pole: [side * 0.75, 0.6, 0.15], s: n === 1 || n === 2 || n === 6 ? 1.7 : 1.45 }; };
const t4 = sh("t4", CUT.t4, CUT.t5, "interior", move(CUT.t4, CUT.t5, [-0.1, 2.3, 3.0], [-0.03, 2.16, 2.74], [0.02, 1.02, -0.8], [0.02, 1.03, -0.82], 53, 53),
  ({ f }) => {
    // the fingers meet at the empty chair, under the lens, so that every hand is seen from above and not from its tip; each uses the arm next to the table
    const chair = (n: CopyNo): V3 => (n === 1 ? [0.16, 0.95, 0.4] : n === 2 ? [0, 0.97, 0.36] : n === 6 ? [0, 0.84, 0.2] : [0, 0.86, 0.8]), P = (n: CopyNo) => ss(CUT.t4 + 1 + (n % 3), W.its2 + 2 + (n % 3), f), act = (n: CopyNo) => { const p = P(n); return sitAct(n, f, [-0.04, 1.8, 2.6], { b: { tilt: 0, nod: n === 6 ? 7 : 0, lean: BODY[n].lean + 5 * p }, act: { expr: n === 5 ? "smile" : n === 4 ? "deadpan" : n === 2 ? "worried" : n === 6 ? "sad" : n === 3 ? "deadpan" : "determined" } }); };
    const hands = (n: CopyNo, a: Act) => { const p = P(n), side: 1 | -1 = n === 1 || n === 3 ? 1 : -1; return armsOf(n, a, f).map((h) => { const b = h.side > 0 ? upArm(a, n, f) : h; return h.side === side ? mixH(b, pointAt(n, a, side, chair(n)), p) : mixH(b, flat(a, h.side, 0.1, 0.36, 0.7), p); }); };
    return (<><Kitchen f={f} mode="lit" target={[0, 0.9, -0.7]} size={2.2} skip={["front"]} /><Six f={f} act={act} hands={hands} /></>);
  }, { dof: { blur: 0.8, focus: [0, 1.2, -0.7] } });

// ================================================================ t7: nobody says anything: over his shoulder; they look at each other, then at him
const t7 = sh("t7", CUT.t7, CUT.t8, "interior", move(CUT.t7, CUT.t8, [0.2, 2.46, 3.42], [0.16, 2.42, 3.28], [0.04, 0.98, -0.8], [0.04, 0.99, -0.82], 51, 50),
  ({ f }) => {
    const T0 = W.nobody2, head = (n: CopyNo): V3 => { const q = KT.seat[n].p; return [q[0] * 0.9, 1.2, q[2]]; }, plan: Record<CopyNo, [number, V3][]> = { 1: [[0, YOUEYE], [T0 - 4, head(2)], [T0 + 16, head(4)]], 2: [[0, YOUEYE], [T0, head(1)], [T0 + 13, [0.5, 0.5, 0.2]]], 3: [[0, YOUEYE], [T0 + 2, head(6)], [T0 + 20, [0, 2.4, 1.6]]], 4: [[0, YOUEYE], [T0 + 5, head(3)], [T0 + 15, head(6)], [T0 + 26, YOUEYE]], 5: [[0, YOUEYE], [T0 + 7, head(4)], [T0 + 18, head(3)]], 6: [[0, YOUEYE], [T0 + 3, head(5)], [T0 + 12, [0.3, 0.7, -0.9]]] };
    const act = (n: CopyNo) => { const P = plan[n]; let to = P[0][1]; for (let i = 1; i < P.length; i++) to = lerp3(to, P[i][1] === YOUEYE ? YOUEYE : lerp3(YOUEYE, P[i][1], 0.62), ss(P[i][0], P[i][0] + 6, f)); const b = P.slice(1).some(([t]) => Math.abs(f - t - 2) <= 1) ? 1 : 0; return sitAct(n, f, to, { b: { tilt: 0 }, act: { blink: b, expr: n === 5 ? "forced" : n === 1 ? "worried" : n === 3 ? "deadpan" : FACE[n] } }); };
    const h: Act = { pose: liveOn({ ...STAND, spine: [0, 0, 0], shL: [4, 0, 10], shR: [4, 0, -10], elL: -8, elR: -8 }, f, 1), t: tt(f), position: [0.05, 0, 1.75], rotationY: 180, look: [14 * S((f - CUT.t7) / 12), 0], expr: "worried" };
    return (<><Kitchen f={f} mode="lit" target={[0, 0.9, -0.3]} size={2.6} empty={false} skip={["front"]} /><Six f={f} act={act} hands={(n, a) => (n === 5 ? flats(a) : armsOf(n, a, f))} /><Man s={HERO} a={h} /></>);
  }, { dof: { blur: 0.8, focus: [0, 1.2, -0.7] } });

// ================================================================ t8: number two takes off his glasses and looks at the floor
const NOSPECS: YouSpec = { ...COPY[2], specs: undefined };
/** the same spectacles as on his face (head-centre space), as a thing for the hand */
const Glasses: React.FC<{ matrix: THREE.Matrix4; fold?: number }> = ({ matrix, fold = 0 }) => { const u = 0.165 / 42, on = (p: V3, r: V3 = [0, 0, 0]) => matrix.clone().multiply(mtx(p, r)), c = COPY[2].specs!; return (<>{([-1, 1] as const).map((s) => { const x = (s < 0 ? -15.5 : 16.5) * u, y = (s < 0 ? 1 : 2.2) * u - 0.004; return (<React.Fragment key={s}><Toon geo={ring(0.05, 0.043, 0.01, 0.007, 0, 2, 3.2)} color={c} matrix={on([x, y, 0.19], [Math.PI / 2 - 0.04, s * 0.14, 0])} hull={0.5} seed={2} /><Toon geo={rbox(0.008, 0.01, 0.17, 0.003)} color={c} matrix={on([s * 0.175, y + 0.012, 0.17 - fold * (s > 0 ? 0.006 : 0.017)], [0, s * 0.04 + s * fold * 1.53, 0]).multiply(mtx([0, 0, -0.085]))} hull={0} seed={3} shadows={false} /><Toon geo={rbox(0.076, 0.011, 0.011, 0.004)} color={c} matrix={on([s * 0.143, y + 0.012, 0.18], [0, s * 0.3, 0])} hull={0} seed={5} shadows={false} /></React.Fragment>); })}<Toon geo={rbox(0.03, 0.009, 0.009, 0.003)} color={c} matrix={on([0.003, 0.012, 0.196])} hull={0} seed={4} /></>); };
const EarPencil: React.FC<{ a: Act }> = ({ a }) => { const m = youMats(placed(NOSPECS, a)).head.clone().multiply(mtx([-0.19, 0.245, 0.03], [-0.2, 0.1, 0])); return <><mesh matrixAutoUpdate={false} matrix={m} layers={NOINK} material={memo("t20:pcM", () => std("#e6a92c", 0.6))} geometry={memo("t20:pcG", () => { const g = new THREE.CylinderGeometry(0.0085, 0.0085, 0.15, 6); g.rotateX(Math.PI / 2); return g; })} castShadow /><mesh matrixAutoUpdate={false} matrix={m.clone().multiply(mtx([0, 0, 0.088]))} layers={NOINK} material={memo("t20:pcM2", () => std("#f0d3a4", 0.7))} geometry={memo("t20:pcT", () => { const g = new THREE.ConeGeometry(0.0085, 0.028, 6); g.rotateX(Math.PI / 2); return g; })} /></>; };
const t8 = sh("t8", CUT.t8, CUT.t9, "interior", move(CUT.t8, CUT.t9, [-0.38, 1.4, 1.42], [-0.3, 1.33, 1.28], [0.55, 1.07, 0.02], [0.54, 1.02, 0.03], 48, 47),
  ({ f }) => {
    const grab = ss(CUT.t8 - 6, W.two2 - 7, f), u = clamp01((f - W.two2 + 6) / 19), fwd = ss(0, 0.5, u), off = ss(0.28, 1, u), fold = ss(W.looks, W.looks + 9, f), dn = ss(W.looks, W.floor + 4, f), a = sitAct(2, f, [-0.3, 1.45, 1.3], { b: { tilt: 0, lean: 13, nod: 3 + 11 * dn, turn: -6 }, look: [lerp(0, 16, dn), lerp(0, -30, dn)], act: exprs(f, [[0, "worried"], [W.looks, "sad"]]) });
    const h0 = withHands(NOSPECS, a, []), Hm = youMats(placed(NOSPECS, h0)).head.clone().multiply(mtx([0, 0.18, 0])), hold = new THREE.Matrix4().makeTranslation(...toW(a, [-0.02, 0.93, 0.21])).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.12, (a.rotationY + 16) * D2R, -0.14, "YXZ")));
    const pa = new THREE.Vector3(), pb = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), sc = new THREE.Vector3(); Hm.decompose(pa, qa, sc); hold.decompose(pb, qb, sc); const G = new THREE.Matrix4().compose(pa.lerp(pb, off).add(new THREE.Vector3(...dirW(a, [0, 0, 0.17 * fwd * (1 - off)]))), qa.slerp(qb, off), new THREE.Vector3(1, 1, 1));
    // the right hand pinches the hinge of the right temple
    const g0 = new THREE.Vector3(-0.176, 0.012, 0.172).applyMatrix4(G), dv = N3(dirW(a, [0.42, 0.72, 0.1])), pm = N3(dirW(a, [0.75, -0.3, -0.45])), base: FH = { side: -1, wrist: [0, 0, 0], dir: v3(dv), palm: v3(pm), pose: PINCH, s: 1.18, pole: toW(a, [-0.7, 0.55, 0.3]) }, o = new THREE.Vector3(0.113, 0.055, 0.014).applyMatrix4(handM(base)); base.wrist = v3(g0.sub(o)); base.pole = [-0.7, 0.55, 0.3];
    const R = mixH(armsOf(2, a, f)[1], base, grab), L = mixH(armsOf(2, a, f)[0], flat(a, 1, 0.03, 0.4, 0.75), ss(CUT.t8 + 2, W.two2 + 2, f)), hands = [L, R], b = withHands(NOSPECS, a, hands);
    return (<><Kitchen f={f} mode="lit" target={[0.6, 1, 0]} size={1.5} skip={["front", "left"]} /><Man s={NOSPECS} a={a} hands={hands} seed={14} /><ArmNo s={NOSPECS} a={b} n={2} /><EarPencil a={b} /><Glasses matrix={G} fold={fold} /><Six f={f} who={[5]} act={(n) => sitAct(n, f, [0.74, 1.2, -0.05], { act: { expr: "worried" } })} hands={(_n, a) => flats(a)} /></>);
  }, { dof: { blur: 4, focus: [0.7, 1.2, 0] } });
const PINCH = handPose({ index: [2, 40, 42], middle: [0, 46, 48], ring: [-3, 52, 58], pinky: [-7, 56, 62], thumb: [0.112, 0.062, 0.02] });
void clamp01; void FIST; void u01; void youPoint;
export const shots_table = (): Shot[] => [g3, k1, k2, k3, k4, k5, t1, t2, t3, t4, t7, t8];
