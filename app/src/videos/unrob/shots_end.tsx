// What If 17: s21 tied up, s22 the police, s23 "You're a hero", s24 Grandma, s25 the pen stops, s26 the look, s27 the question, s28 his face. Hard end.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { Bank, BankLight, BankProps } from "../../world/unrob/bank";
import { Notepad, PAD, Pen, RopeWrap } from "../../world/unrob/props";
import { Street } from "../../world/unrob/street";
import { PoliceCar } from "../../world/ten/street";
import { GranHair, Tears } from "../../world/unrob/homeProps";
import { youMats } from "../../cast/You";
import { placed } from "../../world/death/actB";
import { pinchPose } from "../../world/usb/handC";
import { handM, withHands } from "../../world/vault/extras";
import { Act, clamp01, exprs, FH, HAND, hnd, lerp, lerp3, liveOn, move, mtx, PoseDef, S, says, sh, ss, STAND, toW, tt, u01, V3, yawTo } from "./act";
import { Cop, gripPole, Man, Mop, mopM } from "./bankact";
import { COP, COP2, GRANDMA, HERO_NIGHT, ROBBERS } from "./cast";
import { toDir } from "./shots_fight";
import { beats, CUT, W } from "./timeline";

/** the street with two police cars before the door */
const Police: React.FC<{ f: number }> = ({ f }) => <><Street skip={["side", "front"]} cars={false} sign={false} /><PoliceCar position={[0.9, -0.12, 9.6]} yaw={1.35} f={f} lightI={0} /><PoliceCar position={[-3.6, -0.12, 10.6]} yaw={1.75} f={f + 5} lightI={0} /></>;
/** the hall after the fight: the lamps are on, the red rope is off its posts, the police outside */
const After: React.FC<BankProps & { f: number; target: V3; size?: number; lamps?: number; keyDir?: V3; keyI?: number; police?: number; fillI?: number }> = ({ f, target, size = 3, lamps = 1, keyDir, keyI, fillI, police = 0.5, ...b }) => (<><BankLight f={f} target={target} size={size} lamps={lamps} vault={lamps > 0.5 ? 0.6 : 1} police={police} keyDir={keyDir} keyI={keyI} fillI={fillI} /><Bank open={104} full={1} broken={30} rope={false} lamps={lamps} near={0.05} far={160} clock={3 + 10 / 60} {...b} /><Police f={f} /></>);

// ================================================================ the three robbers, back to back on the floor, tied with the velvet rope of the bank
export const TC: V3 = [-0.62, 0, -1.55];
const YAW = [4, -76, 82], RAD = [0.235, 0.215, 0.225];
const SIT: PoseDef = { root: [0, -0.73, 0], pelvis: [-6, 0, 0], spine: [6, 0, 0], neck: [3, 0, 0], head: [0, 0, 0], hipL: [-88, 0, 9], knL: 22, ftL: -16, hipR: [-88, 0, -9], knR: 26, ftR: -16, shL: [14, 0, 7], elL: -12, shR: [14, 0, -7], elR: -12, ground: true };
export const Tied: React.FC<{ f: number; to?: V3; turn?: number; ex?: [string, string, string] }> = ({ f, to, turn = 0, ex = ["tired", "grim", "deadpan"] }) => (<>
  {[0, 1, 2].map((i) => { const y = YAW[i], r = (y * Math.PI) / 180, p: V3 = [TC[0] + Math.sin(r) * RAD[i], 0, TC[2] + Math.cos(r) * RAD[i]], want = to ? Math.max(-62, Math.min(62, ((yawTo(p, to) - y + 540) % 360) - 180)) : 0, w = 5 * S(f / 5 + i * 2.2) * (1 - turn) * (to ? 0.2 : 1);
    const a: Act = { pose: liveOn({ ...SIT, spine: [6, w * 0.5, w * 0.4], hipL: [-88 + (i === 1 ? 10 : 0), 0, 9], knL: 22 + (i === 1 ? 24 : 0) }, f + 31 * i, 0.7), t: tt(f), position: p, rotationY: y, look: [want * turn + w, 2 * turn], expr: ex[i] as Act["expr"], blink: Math.abs(((f + i * 37) % 97) - 48) < 1.2 ? 1 : undefined };
    return <Man key={i} s={ROBBERS[i]} a={a} seed={11 + i} ground={0} />; })}
  <RopeWrap p={[TC[0], 0, TC[2] + 0.045]} rx={0.485} rz={0.44} y0={0.3} turns={4} gap={0.072} breathe={0.008 * S(f / 6)} /></>);
const s21 = sh("21-tied", CUT.s21, CUT.s22, "night", move(CUT.s21, CUT.s22, [-0.06, 1.2, 2.55], [-0.08, 1.2, 2.25], [-0.15, 1.44, -1.5], [-0.15, 1.47, -1.5], 54, 54),
  ({ f }) => { const b = S(f / 4.6), wipe = ss(CUT.s21 + 34, CUT.s21 + 44, f) * (1 - ss(CUT.s21 + 60, CUT.s21 + 70, f)), a: Act = { pose: { ...STAND, root: [0, -0.02 + 0.006 * b, 0], pelvis: [5, 0, 0], spine: [12 - 3.2 * b, 0, 4], neck: [2, 0, 0], head: [-5 + 1.6 * b, 0, -3], hipL: [-4, 0, 7], knL: 10, hipR: [-8, 0, -7], knR: 14, ground: true, shL: [-20, 0, 12], elL: -50, shR: [-20, 0, -12], elR: -50 }, t: tt(f), position: [0.36, 0, -1.02], rotationY: -8, look: [-10 + 8 * wipe, 0], ...exprs(f, [[0, "tired"], [CUT.s21 + 50, "smirk"]]) };
    const hd: V3 = [0.62, 0.004, -0.66], top = toW(a, [0.27, 1.36, 0.33]), up: V3 = [top[0] - hd[0], top[1] - hd[1], top[2] - hd[2]], d = new THREE.Vector3(...up).normalize(), at = (u: number): V3 => [hd[0] + d.x * u, hd[1] + d.y * u, hd[2] + d.z * u], ax: V3 = [d.x, d.y, d.z];
    const low = gripPole(-1, at(0.98), ax, toDir(a, [0.6, -0.1, -0.9])), brow = hnd(a, -1, [-0.27, 1.55, 0.2], [0.85, 0.35, 0.1], [0.1, 0.1, -1], HAND.relaxed), R: FH = wipe > 0 ? { ...low, wrist: lerp3(low.wrist, brow.wrist, wipe), dir: lerp3(low.dir, brow.dir, wipe), palm: lerp3(low.palm, brow.palm, wipe), pose: wipe > 0.4 ? HAND.relaxed : low.pose } : low;
    return (<><After f={f} target={[0, 0.8, -1.2]} size={2.8} lamps={0} police={0.55 * ss(W.tied, W.up + 6, f)} keyDir={[-0.5, 0.9, 0.85]} keyI={2.2} fillI={1.15} skip={["F"]} /><Tied f={f} /><Man s={HERO_NIGHT} a={a} hands={[gripPole(1, at(1.24), ax, toDir(a, [-0.3, -0.5, -0.9])), R]} /><Mop matrix={mopM(hd, up, [1, 0, 0.25])} tilt={-0.1} /></>); }, { dof: { blur: 0.9, focus: [-0.1, 0.9, -1.2] } });

// ================================================================ s22: the police
const step = (p: number, k = 1): PoseDef => { const s = S(p), c = Math.cos(p), up = (x: number) => Math.max(0, x); return { root: [0, 0, 0], pelvis: [4, 6 * s, 0], spine: [4, -8 * s, 0], neck: [0, 0, 0], head: [-3, 0, 0], hipL: [-10 - 26 * s * k, 0, 4], knL: 12 + 46 * up(c), ftL: 5, hipR: [-10 + 26 * s * k, 0, -4], knR: 12 + 46 * up(-c), ftR: 5, shL: [24 * s, 0, 9], elL: -26, shR: [-24 * s, 0, -9], elR: -26, ground: true }; };
const s22 = sh("22-police", CUT.s22, CUT.s23, "night", move(CUT.s22, CUT.s23, [-0.2, 1.2, -0.75], [-0.15, 1.22, -0.5], [0.0, 1.22, 4], [0.0, 1.22, 4], 50, 50),
  ({ f }) => (<><After f={f} target={[0, 1, 2.6]} size={3.2} police={1.15} keyDir={[0.3, 1, -0.6]} skip={["B", "V"]} />
    {[0, 1].map((i) => { const u = (f - CUT.s22 + 10) / 30, sp = 1.35, a: Act = { pose: step((u * sp) / 0.98 * Math.PI * 2 + i * 2), t: tt(f), position: [[-0.42, 0.44][i], 0, 4.15 - sp * u + i * 0.3], rotationY: 180, look: [[-8, 12][i], 0], ...exprs(f, [[0, "determined"], [CUT.s22 + 16, (["curious", "wonder"] as const)[i]]]) }; return <Cop key={i} s={[COP, COP2][i]} a={a} seed={21 + i} />; })}</>), { dof: { blur: 0.7, focus: [0, 1.3, 2.9] } });

// ================================================================ s23: "You're a hero": from below, the mop like a spear
const s23 = sh("23-hero", CUT.s23, CUT.s24, "night", move(CUT.s23, CUT.s24, [0.06, 0.66, 1.6], [0.1, 0.64, 1.4], [0.1, 1.27, -0.6], [0.05, 1.3, -0.6], 57, 56),
  ({ f }) => { const pr = ss(CUT.s23, CUT.s23 + 12, f), pat = ss(CUT.s23 + 6, CUT.s23 + 12, f) * (1 + 0.1 * Math.abs(S((f - CUT.s23) / 3))), a: Act = { pose: liveOn({ ...STAND, pelvis: [-3 * pr, 0, 0], spine: [-7 * pr, 0, 0], neck: [-2, 0, 0], head: [2, 0, 3 * pr], hipL: [0, 0, 9], hipR: [0, 0, -9], shL: [-10, 0, 20], elL: -40, shR: [-10, 0, -20], elR: -40, ground: true }, f, 0.5), t: tt(f), position: [0.12, 0, -0.6], rotationY: 4, look: [-4, 4], ...exprs(f, [[0, "smile"]]) };
    const hd: V3 = [-0.36, 0.004, -0.42], up: V3 = [0.02, 1, -0.03], c: Act = { pose: liveOn({ ...STAND, spine: [4, 0, 0], ground: true }, f, 0.6), t: tt(f), position: [0.72, 0, -0.74], rotationY: -38, look: [-22, 0], ...exprs(f, [[0, "smile"]]) };
    const patH: FH = { side: -1, wrist: lerp3(toW(c, [-0.3, 0.9, 0.2], 1.04), toW(a, [0.3, 1.31, 0.0]), clamp01(pat)), dir: toDir(a, [-0.9, -0.12, 0.25]), palm: [0, -1, 0], pose: HAND.open, pole: [-0.5, -0.8, 0], s: 1.14 };
    return (<><After f={f} target={[0.1, 1, -0.6]} size={2.6} police={0.45} keyDir={[-0.45, 0.8, 0.95]} keyI={2.5} skip={["F"]} /><Man s={HERO_NIGHT} a={a} hands={[gripPole(-1, [hd[0] + 0.022, 1.12, hd[2] - 0.032], [0, 1, 0], toDir(a, [0.55, 0, -0.85]), { pole: [-0.55, -1, -0.2] })]} chest={0.5 * pr} /><Mop matrix={mopM(hd, up, [1, 0, 0.1])} /><Cop s={COP2} a={c} hands={[patH]} seed={22} /></>); }, { dof: { blur: 1.0, focus: [0.12, 1.3, -0.5] } });

/** Grandma exactly as on the phone: the strands of her bun, tears */
const Granny: React.FC<{ a: Act; hands?: FH[]; f: number; tears?: number }> = ({ a, hands, f, tears }) => { const m = youMats(placed(GRANDMA, hands?.length ? withHands(GRANDMA, a, hands) : a)).head; return (<><Man s={GRANDMA} a={a} hands={hands} seed={12} /><GranHair m={m} />{tears ? <Tears m={m} f={f} k={tears} /> : null}</>); };
// ================================================================ s24: Grandma: crying again, but now she is happy
const s24 = sh("24-grandma", CUT.s24, CUT.s25, "night", move(CUT.s24, CUT.s25, [0.04, 1.36, 1.98], [0.02, 1.36, 1.68], [0.02, 1.22, 0], [0.01, 1.23, 0], 45, 44),
  ({ f }) => { const hug = ss(CUT.s24 - 6, CUT.s24 + 16, f), sq = 0.5 + 0.5 * S(f / 7), happy = f >= W.happy - 6, H: Act = { pose: liveOn({ ...STAND, spine: [2, 0, 4 * hug], neck: [2 * hug, 0, 0], head: [5 * hug, 0, 5 * hug], shR: [-6, 0, -12], elR: -24, ground: true }, f, 0.6), t: tt(f), position: [-0.2, 0, -0.02], rotationY: 12, look: [20 * hug, -4 * hug], ...exprs(f, [[0, "wonder"], [CUT.s24 + 18, "tender"], [W.happy, "smile"]]) };
    const G: Act = { pose: { ...STAND, pelvis: [4, 0, 0], spine: [6, 0, 7 * hug], neck: [0, 0, 5 * hug], head: [2 * S(f / 5) * (happy ? 0.4 : 1), 0, 10 * hug], ground: true }, t: tt(f), position: [lerp(0.56, 0.31, hug), 0, 0.1], rotationY: lerp(-60, -38, hug), look: [18 * hug, 4], ...exprs(f, [[0, "cry"], [W.happy - 6, "relieved"]]) };
    const g = GRANDMA.height ?? 1, hG: FH[] = [{ side: -1, wrist: lerp3(toW(G, [-0.28, 0.95, 0.3], g), toW(H, [0.09, 1.02 + 0.01 * sq, 0.2]), hug), dir: toDir(H, [-0.95, 0.12, 0.05]), palm: toDir(H, [0, 0, -1]), pose: HAND.open, pole: [-0.7, -0.5, 0.2], s: 1.0 }];
    const hH: FH[] = [{ side: 1, wrist: lerp3(toW(H, [0.36, 1.0, 0.2]), toW(G, [0.03, 1.2, -0.13], g), hug), dir: toDir(G, [0.15, -0.85, 0.35]), palm: toDir(G, [-1, -0.1, -0.1]), pose: HAND.open, pole: [0.7, 0.4, -0.6], s: 1.12 }];
    return (<><After f={f} target={[0.05, 1.1, 0]} size={2.2} police={0.28} keyDir={[-0.4, 0.75, 0.95]} keyI={2.5} skip={["F"]} /><Man s={HERO_NIGHT} a={H} hands={hH} /><Granny a={G} hands={hG} f={f} tears={1} /></>); }, { dof: { blur: 1.4, focus: [0.05, 1.3, 0.1] } });

// ================================================================ the last talk: the hero at HP looks to the street, the cop before him looks into the hall
const HP: V3 = [0.12, 0, 0.75], CP: V3 = [0.22, 0, 2.05];
const PC: V3 = [0.19, 1.13, 1.63], PN = new THREE.Vector3(0.05, 0.84, 0.54).normalize(), PY = new THREE.Vector3(0, 0.54, -0.84).normalize(), PX = new THREE.Vector3().crossVectors(PY, PN).normalize();
const page = (u: number, v: number, h = 0): V3 => { const p = new THREE.Vector3(...PC).addScaledVector(PX, (u - 0.5) * PAD.w * PK).addScaledVector(PY, (0.5 - v) * PAD.h * PK).addScaledVector(PN, 0.004 + h); return [p.x, p.y, p.z]; };
const PK = 1.25;
const padMat = () => new THREE.Matrix4().makeBasis(PX.clone().multiplyScalar(PK), PY.clone().multiplyScalar(PK), PN.clone().multiplyScalar(PK)).setPosition(...PC);
const PINCH = pinchPose({ thumb: [0.108, 0.05, 0.037], index: [0.121, 0.046, 0.024], middle: [0.116, 0.053, 0.012], ring: [-2, 58, 70], pinky: [-7, 62, 74] });
/** the right hand with the pen: the tip stands at T on the page */
const penHand = (T: V3): { h: FH; m: THREE.Matrix4 } => { const s = 1.1, q = new THREE.Vector3(0.116, 0.051, 0.026), t = new THREE.Vector3(0.45, 0.86, 0.12).normalize(), dir = PY.clone().multiplyScalar(0.62).addScaledVector(PX, -0.72).addScaledVector(PN, -0.12).normalize(), palm = PN.clone().multiplyScalar(-1).addScaledVector(PX, -0.35);
  const h: FH = { side: -1, wrist: T, dir: [dir.x, dir.y, dir.z], palm: [palm.x, palm.y, palm.z], pose: PINCH, pole: [-0.8, -0.5, 0], s }, R = handM(h).setPosition(0, 0, 0), off = q.clone().addScaledVector(t, 0.05).applyMatrix4(R); h.wrist = [T[0] - off.x, T[1] - off.y, T[2] - off.z];
  const ax = t.clone().applyMatrix4(R).normalize().negate(), x = new THREE.Vector3(1, 0, 0).addScaledVector(ax, -ax.x).normalize(), z = x.clone().cross(ax); return { h, m: new THREE.Matrix4().makeBasis(x, ax, z).setPosition(...T) }; };
const padHand = (): FH => { const w = new THREE.Vector3(...PC).addScaledVector(PX, -0.085).addScaledVector(PY, -0.13).addScaledVector(PN, -0.078), d = PY.clone().multiplyScalar(0.8).addScaledVector(PX, 0.6), n = PN; return { side: 1, wrist: [w.x, w.y, w.z], dir: [d.x, d.y, d.z], palm: [n.x, n.y, n.z], pose: HAND.open, pole: [0.8, -0.6, 0], s: 1.12 }; };
const STOP = W.writing - 8;                                             // the pen stands still
const wr = (f: number) => clamp01((Math.min(f, STOP) - CUT.s25 + 14) / (STOP - CUT.s25 + 14));
const penTip = (f: number): V3 => { const w = wr(f), go = f < STOP; return page(0.2 + 0.5 * w, 0.735 + (go ? 0.018 * S(f * 1.9) : 0), go ? 0.0015 * Math.max(0, S(f * 0.9)) : 0); };
const copA = (f: number, x: Partial<Act> = {}, pose: PoseDef = {}): Act => ({ pose: liveOn({ ...STAND, spine: [4, 0, 0], neck: [4, 0, 0], ground: true, ...pose }, f, 0.5), t: tt(f), position: CP, rotationY: 182, ...x });
const heroA = (f: number, x: Partial<Act> = {}): Act => ({ pose: liveOn({ ...STAND, spine: [1, 0, 0], ground: true }, f, 0.4), t: tt(f), position: HP, rotationY: 4, ...x });
const s25 = sh("25-pen", CUT.s25, CUT.s26, "night", move(CUT.s25, CUT.s26, [0.15, 1.55, 1.735], [0.17, 1.53, 1.73], [0.185, 1.12, 1.605], [0.19, 1.12, 1.61], 50, 46),
  ({ f }) => { const T = penTip(f), pen = penHand(T), a = copA(f, { look: [0, 0], expr: "neutral" }, { neck: [-14, 0, 0], head: [-14, 0, 0] }); return (<><After f={f} target={[0.2, 1.1, 1.5]} size={2.2} police={0.35} keyDir={[-0.75, 0.8, -0.45]} keyI={2.4} skip={["F"]} /><Cop s={COP} a={a} hands={[padHand(), pen.h]} seed={21} /><Notepad matrix={padMat()} w={wr(f)} /><Pen matrix={pen.m} /><Man s={HERO_NIGHT} a={heroA(f, { expr: "smile" })} /></>); }, { dof: { blur: 1.4, focus: PC } });
const s26 = sh("26-look", CUT.s26, CUT.s27, "night", move(CUT.s26, CUT.s27, [0.13, 1.3, 0.72], [0.15, 1.33, 0.86], [0.22, 1.43, 2.05], [0.22, 1.45, 2.05], 44, 42),
  ({ f }) => { const up = ss(W.looks - 2, W.looks + 24, f), a = copA(f, { look: [0, -15 * (1 - up)], ...exprs(f, [[0, "neutral"], [W.looks + 12, "eyebrow"]]) }, { neck: [5 * (1 - up), 0, 0], head: [3 * (1 - up), 0, 4 * up] }), T = penTip(CUT.s26), pen = penHand(T);
    return (<><After f={f} target={[0.2, 1.3, 2]} size={2.2} police={0.75} keyDir={[-0.55, 0.7, -0.9]} keyI={2.4} skip={["B", "V"]} /><Cop s={COP} a={a} hands={[padHand(), pen.h]} seed={21} /><Notepad matrix={padMat()} w={1} /><Pen matrix={pen.m} /></>); }, { dof: { blur: 1.3, focus: [0.22, 1.5, 1.95] } });
const s27 = sh("27-question", CUT.s27, CUT.s28, "night", move(CUT.s27, CUT.s28, [-0.5, 1.56, 0.06], [-0.47, 1.56, 0.2], [0.24, 1.4, 2.05], [0.24, 1.41, 2.05], 42, 41),
  ({ f }) => { const pt = ss(W.what2 - 6, W.what2 + 6, f), a = copA(f, { look: [-3, 0], ...says(f, "eyebrow", beats(CUT.s27, CUT.s28)) }, { spine: [4 + 4 * pt, 0, 0], head: [-2 + 1.6 * S(f / 5) * pt, 0, 4] }), k = 1.04;
    const pr = gripPole(-1, lerp3(toW(a, [-0.16, 1.0, 0.34], k), toW(a, [-0.17, 1.17 + 0.012 * S(f / 3), 0.42], k), pt), toDir(a, [0.12, lerp(0.7, 0.25, pt), lerp(0.4, 0.95, pt)]), toDir(a, [0.7, -0.5, 0.1])), w = new THREE.Vector3(...pr.palm).multiplyScalar(0.034 * 1.12).add(new THREE.Vector3(...pr.dir).multiplyScalar(0.082 * 1.12)).add(new THREE.Vector3(...pr.wrist)), ax = new THREE.Vector3(...toDir(a, [0.12, lerp(0.7, 0.25, pt), lerp(0.4, 0.95, pt)])).normalize(), tip = w.clone().addScaledVector(ax, 0.105), y = ax.clone().negate(), x = new THREE.Vector3(1, 0, 0).addScaledVector(y, -y.x).normalize(), z = x.clone().cross(y);
    return (<><After f={f} target={[0.2, 1.2, 1.6]} size={2.4} police={0.75} keyDir={[-0.6, 0.75, -0.75]} keyI={2.4} skip={["B", "V"]} /><Cop s={COP} a={a} hands={[padHand(), pr]} seed={21} /><Notepad matrix={padMat()} w={1} /><Pen matrix={new THREE.Matrix4().makeBasis(x, y, z).setPosition(tip)} />
      <Cop s={COP2} a={{ pose: liveOn({ ...STAND, ground: true }, f + 40, 0.6), t: tt(f), position: [0.98, 0, 2.9], rotationY: 200, look: [12, 0], ...exprs(f, [[0, "neutral"], [W.what2 + 8, "curious"]]) }} seed={22} /><Man s={HERO_NIGHT} a={heroA(f, { expr: "smile" })} /></>); }, { dof: { blur: 1.1, focus: [0.22, 1.5, 1.95] } });
// ================================================================ s28: his smile stays where it was. Grandma and the three robbers slowly turn their heads to him. End
const s28 = sh("28-end", CUT.s28, CUT.end, "night", move(CUT.s28, CUT.end, [0.1, 1.6, 3.3], [0.1, 1.6, 2.9], [0.1, 1.4, 0.7], [0.1, 1.42, 0.7], 37, 36),
  ({ f }) => { const t = ss(W.end - 12, W.end + 12, f), sweat = ss(W.end, W.end + 8, f), a = heroA(f, { look: [0, 0], ...exprs(f, [[0, "forced"]]) }), g = GRANDMA.height ?? 1; void sweat; void g;
    const G: Act = { pose: liveOn({ ...STAND, ground: true }, f, 0.6), t: tt(f), position: [0.66, 0, -0.95], rotationY: 0, look: [lerp(26, -20, t), 4 * t], ...exprs(f, [[0, "smile"], [W.end - 2, "deadpan"]]) };
    return (<><After f={f} target={[0, 1.1, 0]} size={2.8} police={0.5} keyDir={[-0.4, 0.7, 0.95]} keyI={2.45} skip={["F"]} /><Tied f={f} to={HP} turn={t} ex={["eyebrow", "eyebrow", "eyebrow"]} /><Granny a={G} f={f} /><Man s={HERO_NIGHT} a={a} /></>); }, { dof: { blur: 0.7, focus: [0.12, 1.5, 0.9] } });
void mtx; void u01;
export const shots_end = (): Shot[] => [s21, s22, s23, s24, s25, s26, s27, s28];
