// What If 18 "Talk to Animals", agent 3: s11-s12 (the mailman at the dentist's) and s17-s24 (the pigeon on the bench takes bread for his testimony).
// The bench scene in metres of world/animals/street.tsx: the hero sits at SEAT, the pigeon stands on the seat at BIRD (sun from the left of the frame, low), the dog on his red leash in the hero's left hand.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { DIM } from "../../cast/rig";
import { sblob } from "../../cast/toon";
import { youMats } from "../../cast/You";
import { placed } from "../../world/death/actB";
import { withHands } from "../../world/vault/extras";
import { DOG_PTS, Scruff } from "../../cast/animals/dog";
import { BreadBag, BreadSlice, CrumbFall, Crumbs, Pigeon } from "../../cast/animals/pigeon";
import { mul, Rx, Ry, Rz, S as Sc, T } from "../../cast/say/cat";
import { rng } from "../../world/util";
import { BENCH, Street18 } from "../../world/animals/street";
import { clockRun, DENT, Dentist18, DentistRoom, Letter, MailBag, MailCap, mailmanAct, MailmanInChair } from "../../world/animals/dentist";
import { Notepad, PAD } from "../../world/unrob/props";
import { Toon } from "../../world/vault/props";
import { holdCard } from "../../world/midnight/kit";
import { Act, clamp01, exprs, faceTo, FH, HAND, handPose, Hero, hnd, lerp, lerp3, liveOn, Man, move, mtx, PoseDef, S, sh, ss, STAND, toW, tt, V3 } from "./act";
import { MAILMAN } from "./cast";
import { CUT, jaw, W } from "./timeline";

/** a pop with a little overshoot: 0 -> 1 between a and b, settles by b + 5 */
const pop = (f: number, a: number, b: number, k = 0.12) => { const t = (f - a) / (b - a); return t <= 0 ? 0 : t < 1 ? t * t * (3 - 2 * t) * (1 + k) : 1 + k * Math.max(0, 1 - (f - b) / 5); };
const bump = (f: number, m: number, w: number) => Math.exp(-(((f - m) / w) ** 2));

// ================================================================ s11: the mailman from behind: the uniform cap on his head, the badge on his sleeve; he takes the cap off to the visitors and lays it on his knees (where s12 finds it)
const MK = MAILMAN.height ?? 1;
const MailBack: React.FC<{ f: number }> = ({ f }) => {
  const a: Act = { ...mailmanAct(f - CUT.s11), expr: "neutral" }, P = (p: V3) => toW(a, p, MK), M0 = youMats(placed(MAILMAN, a)), u = ss(574, 588, f), reach = ss(564, 573, f);
  const on = M0.head.clone().multiply(mtx([0, DIM.headC + 0.088, -0.004], [-0.06, 0, 0], 1.13)), lap = mtx(P([0.0, 0.748, 0.31]), [0.06, (a.rotationY * Math.PI) / 180, 0.05], 0.9);
  const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3(), p1 = p0.clone(), q1 = q0.clone(), s1 = s0.clone(); on.decompose(p0, q0, s0); lap.decompose(p1, q1, s1);
  const up = new THREE.Vector3(...P([-0.02, 1.3, 0.33])), v = 1 - u, p = p0.clone().multiplyScalar(v * v).addScaledVector(up, 2 * u * v).addScaledVector(p1, u * u), cap = new THREE.Matrix4().compose(p, q0.clone().slerp(q1, u), s0.clone().lerp(s1, u));
  // the hand on our side takes it by the brim, so the cap never seems to fly
  const g = new THREE.Vector3(0.235, 0.0, 0.0).applyMatrix4(cap).toArray() as V3, D = (x: V3) => new THREE.Vector3(...x).transformDirection(cap).toArray() as V3, dir = (x: V3): V3 => toW({ position: [0, 0, 0], rotationY: a.rotationY }, x), rest = P([0.32, 0.765, 0.075]), mid = Math.sin(Math.PI * reach) * 0.06;
  const hands: FH[] = [{ side: -1, wrist: P([-0.32, 0.765, 0.075]), dir: dir([0, -0.22, 1]), palm: dir([0, -1, -0.2]), pose: HAND.rest, pole: [-0.9, -0.1, -0.7], s: 1.14 },
    { side: 1, wrist: lerp3(rest, g, reach).map((v, i) => v + [mid, 0, mid][i]) as V3, dir: lerp3(dir([0, -0.22, 1]), D([-0.55, 0.2, 0.8]), reach), palm: lerp3(dir([0, -1, -0.2]), D([-0.8, -0.1, -0.55]), reach), pose: reach > 0.6 ? HOLD : HAND.rest, pole: [0.9, -0.5, -0.4], s: 1.14 }];
  const sl = youMats(placed(MAILMAN, withHands(MAILMAN, a, hands))).shL;
  return (<><Man s={MAILMAN} a={a} hands={hands} seed={18} shadow={false} /><MailCap matrix={cap} /><Letter matrix={sl.clone().multiply(mtx([0.071, -0.075, 0], [0, Math.PI / 2, 0], 0.45))} kind={0} /></>);
};

// s11: the two detectives in the doorway, seen over the mailman
const s11 = sh("11-check", CUT.s11, CUT.s12, "bank", move(CUT.s11, CUT.s12, [1.26, 1.56, -1.45], [1.21, 1.54, -1.38], [-0.15, 0.8, 0.165], [-0.15, 0.8, 0.165], 60),
  ({ f }) => {
    const g = f - CUT.s11, up = ss(568, 574, f), a: Act = { pose: liveOn({ ...STAND, hipL: [-9, 0, 3], hipR: [-9, 0, -3], pelvis: [5, 0, 0], spine: [13, 0, 0], neck: [-3, 0, 0], head: [-4 - 5 * up, 0, 5 * up] }, f, 0.5), t: tt(f), position: [-0.15, 0, 0.97], rotationY: 163, look: [-6 * up, -26 + 22 * up, 0], ...exprs(f, [[0, "curious"], [569, "wary"], [581, "determined"]]) };
    const m = faceTo(toW(a, [-0.1, 1.02, 0.31]), toW(a, [0, 1.3, 0.1]), 0.06, 0), grr = 0.5 + 0.5 * S(g * 2.3);
    return (<><DentistRoom f={g} {...clockRun(0, 0, 1)} tray={false} bag={false} size={3} target={[0, 0.9, 0.2]} /><MailBack f={f} />
      <pointLight position={[0.3, 1.8, 0.2]} color="#ffdcae" intensity={11} distance={3.6} decay={1.3} /><pointLight position={[0.1, 2.0, 2.3]} color="#ffc98c" intensity={3.5} distance={4} decay={1.2} />
      <Toon geo={sblob(0.016, 0.016, 0.05, 2.4, 0, 3, 16)} color="#d8a63c" matrix={mul(T(-0.42, 1.915, 0.47), Ry(95))} seed={3} /><MailBag matrix={mul(T(-0.365, 1.9, 0.47), Ry(112))} />
      <Hero a={a} hands={[holdCard(m, { h: PAD.h, along: 0 })]} gain={1.42} /><Notepad matrix={m} w={1} />
      <Scruff t={f / 30} pose="stand" position={[0.18, 0, 0.62]} rotationY={172} look={[0, 12 + 1.5 * grr]} headTilt={-7 + 10 * ss(570, 580, f)} mood="sly" mouth={0.2 + 0.2 * grr} tail={0} blink={0} /></>);
  }, { dof: { blur: 1.5, focus: [0.1, 0.9, 0.9] } });

// ================================================================ s12: the mailman, and the clock runs a whole day
const s12 = sh("12-dentist", CUT.s12, CUT.s13, "bank", move(CUT.s12, CUT.s13, [-0.06, 1.33, 0.9], [-0.05, 1.32, 0.74], [-0.02, 1.26, -0.85], [-0.01, 1.27, -0.85], 52),
  ({ f }) => { const g = f - CUT.s12 + 8; return (<><DentistRoom f={g} {...clockRun(f, W.all, W.dayEnd)} bag={false} /><MailmanInChair f={g} /><Dentist18 f={g} /></>); }, { dof: { blur: 0.6, focus: DENT.FACE } });

// ================================================================ the bench
const SY = BENCH.seat[1], BIRD: V3 = [-7.74, SY, -8.16], SEAT: V3 = [-7.14, 0.007, -8.2], BYAW = 36, BK = 1.2;
const Town: React.FC<{ f: number; size?: number; target?: V3; fillI?: number }> = ({ f, size = 3.2, target = [-7.4, 0.6, -7.8], fillI }) => <Street18 f={f} walkF={f - CUT.s17 + 40} target={target} size={size} fillI={fillI} />;
/** sitting on the bench, feet flat; tw = the chest toward the pigeon (deg), lean = forward, rise 0..1 = still on the way down */
const sit = (tw = 0, lean = 4, rise = 0): PoseDef => ({ root: [0, SY + 0.13 - DIM.pelvisY + 0.24 * rise, 0.16 * rise], pelvis: [-4 + 24 * rise, -0.3 * tw, 0], spine: [lean + 14 * rise, -0.7 * tw, 0], neck: [0, 0, 0], head: [0, 0, 0], ikFL: { ankle: [0.13, 0.092, 0.37], yaw: 10 }, ikFR: { ankle: [-0.13, 0.092, 0.35], yaw: 10 }, shL: [-18, 0, 12], elL: -50, shR: [-18, 0, -12], elR: -50 });
const him = (f: number, p: PoseDef, x: Partial<Act> = {}, k = 0.7): Act => ({ pose: liveOn(p as Record<string, unknown>, f, k), t: tt(f), position: SEAT, rotationY: -8, ...x });
/** the left hand on his thigh with the leash loop in it */
const LEASH: V3 = [-6.93, 0.7, -7.86];
const GRIP = handPose({ index: [4, 62, 70], middle: [1, 64, 72], ring: [-3, 66, 74], pinky: [-8, 68, 76], thumb: [0.075, 0.03, 0.03] });
const leashHand = (a: Act): FH => hnd(a, 1, [0.15, 0.7, 0.2], [0.05, -0.12, 1], [0, -1, -0.1], GRIP, { pole: [0.9, 0.2, -0.5] });
const LAP = (a: Act): FH => hnd(a, -1, [-0.14, 0.69, 0.2], [-0.05, -0.2, 1], [0, -1, -0.2], HAND.rest, { pole: [-0.9, 0.2, -0.5] });
/** the paper bag standing on the bench at his left */
const BAGK = 1.55, BagHere: React.FC = () => <BreadBag matrix={mul(T(-6.84, SY, -8.2), Ry(-14), Sc(BAGK))} />;

// s17: he sits down next to the pigeon; the dog has not a care in the world
const s17 = sh("17-pigeon", CUT.s17, CUT.s18, "golden", move(CUT.s17, CUT.s18, [-7.55, 1.1, -5.05], [-7.52, 1.06, -5.3], [-7.2, 0.78, -8.1], [-7.22, 0.78, -8.1], 48),
  ({ f }) => {
    const r = 1 - ss(864, 880, f), t = ss(876, 883, f), a = him(f, sit(16, 5, r), { look: [lerp(-8, -28, t), lerp(-6, -16, t), 0], ...exprs(f, [[0, "neutral"], [884, "smile"]]) });
    return (<><Town f={f} size={3.6} /><BagHere /><Hero a={a} hands={[leashHand(a), LAP(a)]} />
      <Pigeon t={f / 30} position={BIRD} rotationY={24} scale={BK} mood="demanding" look={[lerp(-10, 34, ss(882, 886, f)), lerp(0, 18, ss(882, 886, f))]} bob={bump(f, 872, 2.5) + bump(f, 893, 2.5)} />
      <Scruff t={f / 30} pose="sit" position={[-6.84, 0, -7.45]} rotationY={-24} look={[-6 + 20 * S(f / 11), 6 + 4 * S(f / 7)]} mood="happy" mouth={0.35 + 0.15 * S(f / 2.2)} tail={1} leash={LEASH} /></>);
  }, { dof: { blur: 1.5, focus: [-7.3, 0.9, -8] } });

// s18 / s20: the same picture twice: the open palm. The second time he is fatter and closer
const palmCam = (from: number, to: number) => { const c: V3 = [BIRD[0] + 0.075, SY + 0.17, BIRD[2] - 0.02], w = (BYAW - 9) * Math.PI / 180, at = (r: number): V3 => [c[0] + Math.sin(w) * r, SY + 0.33, c[2] + Math.cos(w) * r]; return move(from, to, at(1.16), at(1.1), c, c, 39); };
const Palm: React.FC<{ f: number; at: number; full: number; near: number }> = ({ f, at, full, near }) => {
  const o = pop(f, at, at + 6), beat = bump(f, at + 11, 2.2) + bump(f, at + 18, 2.2) + bump(f, at + 25, 2.2), r = (BYAW - 9) * Math.PI / 180;
  return <Pigeon t={f / 30} position={[BIRD[0] + Math.sin(r) * near, SY, BIRD[2] + Math.cos(r) * near]} rotationY={BYAW} scale={BK} mood="demanding" full={full} wing={Math.min(1, o) - 0.16 * beat} bob={beat} look={[-8, 2 + 4 * o]} blink={bump(f, at + 4, 1.3)} />;
};
const s18 = sh("18-bread", CUT.s18, CUT.s19, "golden", palmCam(CUT.s18, CUT.s19), ({ f }) => (<><Town f={f} size={1.6} target={[-7.6, 0.6, -8]} /><Palm f={f} at={905} full={0} near={0} /></>), { dof: { blur: 5, focus: [BIRD[0], 0.75, BIRD[2]] } });
const s20 = sh("20-more", CUT.s20, CUT.s21, "golden", palmCam(CUT.s20, CUT.s21), ({ f }) => (<><Town f={f} size={1.6} target={[-7.6, 0.6, -8]} /><Crumbs position={[BIRD[0] + 0.02, SY, BIRD[2] + 0.06]} n={12} r={0.16} seed={4} /><Palm f={f} at={968} full={0.6} near={0.13} /></>), { dof: { blur: 5, focus: [BIRD[0], 0.75, BIRD[2]] } });

// s19: one slice, two blows
const PECK: [number, number] = [947, 956];
const s19 = sh("19-give", CUT.s19, CUT.s20, "golden", move(CUT.s19, CUT.s20, [-7.72, 1.04, -6.02], [-7.7, 1.02, -6.16], [-7.49, 0.87, -8.1], [-7.49, 0.87, -8.1], 42),
  ({ f }) => {
    const give = ss(930, 943, f), hit = bump(f, PECK[0], 1.8) + bump(f, PECK[1], 1.8), n = f < PECK[0] ? 0 : 2, k = bump(f, PECK[0] + 1, 2) + bump(f, PECK[1] + 1, 2);
    const a = him(f, sit(24, 12), { look: [-18, -22, 0], ...exprs(f, [[0, "smile"], [PECK[0] + 1, "shock"], [PECK[1] + 4, "worried"]]) });
    const b: V3 = [lerp(-7.36, -7.53, give) + 0.012 * k, lerp(0.72, 0.745, give) - 0.012 * k, lerp(-7.9, -7.98, give)], m = mul(T(...b), Ry(20), Rz(8 + 6 * k), Sc(BK));
    const h: FH = { side: -1, wrist: [b[0] + 0.15, b[1] - 0.035, b[2] + 0.015], dir: [-1, 0.2, 0.05], palm: [0.05, 0.15, -1], pose: handPose({ index: [6, 26, 30], middle: [1, 30, 36], ring: [-4, 44, 50], pinky: [-9, 50, 56], thumb: [0.1, 0.03, 0.045] }), pole: [-0.5, -0.8, 0.2], s: 1.15 };
    return (<><Town f={f} size={2} /><BagHere /><Hero a={a} hands={[leashHand(a), h]} />{f < PECK[1] ? <BreadSlice matrix={m} bite={n} /> : null}
      {PECK.map((p, i) => <CrumbFall key={i} from={[b[0] - 0.05, b[1] + 0.03, b[2]]} floor={SY} t={(f - p) / 30} n={7 + 6 * i} seed={3 + i} spread={0.14 + 0.05 * i} every={0.012} />)}
      <Pigeon t={f / 30} position={BIRD} rotationY={48} scale={BK} mood="demanding" full={0.25 * ss(948, 962, f)} peck={0.42 * Math.min(1, hit)} bob={bump(f, 962, 1.8)} mouth={Math.min(1, 0.9 * (bump(f, PECK[0] - 2, 1.6) + bump(f, PECK[1] - 2, 1.6)))} look={[0, 6]} /></>);
  }, { dof: { blur: 2, focus: [-7.5, 0.9, -8.05] } });

// ================================================================ s21: the whole bag
type Fly = { t0: number; from: V3; hit: V3; rest: V3; T1: number; T2: number; h: number; q0: THREE.Quaternion; q1: THREE.Quaternion; ax: THREE.Vector3; turns: number };
const HB: V3 = [-7.72, SY, -8.19];      // the pigeon in his bread (grown a little)
const POUR = 1011, G = 7.5, BC = (f: number): V3 => [-7.6 - 0.05 * ss(1014, 1036, f) + 0.012 * S(f * 2.1) * ss(1046, 1049, f), 1.2 + 0.02 * S(f * 1.7) * ss(1016, 1020, f), -8.04];
const bagE = (f: number) => 0.18 + 0.44 * ss(1006.5, 1015.5, f) + 0.38 * ss(1016, 1040, f);
const bagTurn = (f: number) => { const e = bagE(f); return Math.PI * e * e * (3 - 2 * e); };
const mouthAt = (f: number): V3 => { const c = BC(f), q = bagTurn(f), r = 0.1 * BAGK; return [c[0] - Math.sin(q) * r, c[1] + Math.cos(q) * r, c[2]]; };
/** every slice: out of the bag in an arc, one hop where it lands, then it lies in the heap (built from below, so nothing floats) */
let FLY: Fly[] | null = null;
const flies = (): Fly[] => FLY ??= (() => {
  const q = rng(77), L: { rest: V3; kind: "heap" | "head" | "edge" | "lens" }[] = [], N = [13, 12, 10, 9, 8, 6, 4], quat = (m: THREE.Matrix4) => new THREE.Quaternion().setFromRotationMatrix(m);
  N.forEach((n, l) => {
    // from the third layer up they lie round his belly, not in it
    for (let i = 0; i < n; i++) { const a = i * 2.39996 + l * 1.1, k = Math.sqrt((i + 0.6) / n), R = l < 2 ? 0.09 + 0.2 * k : 0.19 + (0.11 - 0.012 * l) * k; L.push({ rest: [HB[0] + Math.cos(a) * R * 1.08, SY + 0.014 + l * 0.039 + 0.008 * q(), Math.min(-7.945, Math.max(-8.37, HB[2] + 0.02 + Math.sin(a) * R))], kind: (l === 0 && i === 6) || (l === 3 && i === 4) ? "head" : "heap" }); }
    if (l > 0) { L.push({ rest: [HB[0] - 0.3 + 0.6 * q(), 0.014 + 0.004 * l, -7.7 + 0.2 * q()], kind: "edge" }); if (l < 6) L.push({ rest: [HB[0] - 0.42 + 0.09 * l + 0.05 * q(), 0.014, -7.35 + 0.25 * q()], kind: "lens" }); }
  });
  return L.map(({ rest, kind }, i): Fly => {
    // side by side out of the bag: four lanes in depth, two in width, so no slice leaves inside another
    const t0 = POUR + (i * 33) / L.length, m = mouthAt(t0), wide = Math.floor(i / 4) % 2 ? 0.05 : -0.05, turn = bagTurn(t0), from: V3 = [m[0] - Math.cos(turn) * wide, m[1] - Math.sin(turn) * wide, m[2] + ((i * 3) % 4 - 1.5) * 0.036], a = q() * 6.28, d = 0.04 + 0.05 * q();
    const hit: V3 = kind === "head" ? [HB[0], SY + 0.44, HB[2] + 0.05] : kind === "edge" ? [rest[0], SY + 0.05, -7.97] : kind === "lens" ? [rest[0] - 0.02, 0.03, rest[2] - 0.12] : [rest[0] + Math.cos(a) * d, rest[1] + 0.012, rest[2] + Math.sin(a) * d * 0.6];
    const flat = kind === "edge" || kind === "lens";
    return { t0, from, hit, rest, T1: kind === "lens" ? 0.4 + 0.06 * q() : 0.2 + 0.07 * q(), T2: kind === "edge" ? 0.32 : kind === "head" ? 0.3 : 0.14 + 0.06 * q(), h: kind === "edge" ? 0.09 : kind === "head" ? 0.12 : 0.03 + 0.04 * q(), q0: quat(Rz((turn * 180) / Math.PI)), q1: quat(mul(Ry(q() * 360), Rx(-90 + (flat ? 4 : 50) * (q() - 0.5)), Rz((q() - 0.5) * 60))), ax: new THREE.Vector3(q() - 0.5, q() - 0.5, (q() - 0.5) * 0.4).normalize(), turns: q() < 0.5 ? -1 : 1 };
  });
})();
const Slices: React.FC<{ f: number }> = ({ f }) => (<>{flies().map((s, i) => {
  const t = (f - s.t0) / 30; if (t < 0) return null;
  const u = Math.min(1, t / s.T1), w = clamp01((t - s.T1) / s.T2), x = (k: 0 | 2) => t < s.T1 ? lerp(s.from[k], s.hit[k], u) : lerp(s.hit[k], s.rest[k], w);
  const y = t < s.T1 ? s.from[1] + ((s.hit[1] - s.from[1]) / s.T1 + (G * s.T1) / 2) * t - (G * t * t) / 2 : lerp(s.hit[1], s.rest[1], w * w * 0.6 + w * 0.4) + 4 * s.h * w * (1 - w);
  const k = clamp01(t / (s.T1 + s.T2)), e = k * k * (3 - 2 * k), o = new THREE.Quaternion().setFromAxisAngle(s.ax, s.turns * 2 * Math.PI * e).multiply(s.q0.clone().slerp(s.q1, e));
  return <BreadSlice key={i} matrix={new THREE.Matrix4().compose(new THREE.Vector3(x(0), y, x(2)), o, new THREE.Vector3(BK, BK, BK))} />;
})}</>);
const s21 = sh("21-bag", CUT.s21, CUT.s22, "golden", move(CUT.s21, CUT.s22, [-8.17, 0.56, -6.8], [-8.15, 0.53, -6.88], [-7.63, 0.79, -8.1], [-7.63, 0.79, -8.1], 62),
  ({ f }) => {
    const c = BC(f), q = bagTurn(f), a = him(f, sit(20, 7 + 3 * ss(1012, 1030, f)), { look: [-10, -17, 0], ...exprs(f, [[0, "worried"], [1012, "determined"], [1036, "tense"]]) });
    const bag = mul(T(c[0], c[1], c[2]), Sc(BAGK), T(0, -0.1025, 0)), tl = lerp(1.1, -0.15, ss(0.3, Math.PI, q)), dir: V3 = [-Math.cos(tl), Math.sin(tl), 0];
    const foot: V3 = [c[0] + Math.sin(q) * 0.09, c[1] - Math.cos(q) * 0.09, c[2]];
    /** his right hand round the lower end of the bag, in front of it */
    const grip: FH = { side: -1, wrist: [foot[0] - dir[0] * 0.115, foot[1] - dir[1] * 0.115, foot[2] + 0.1], dir: [dir[0], dir[1], -0.1], palm: [0, 0, -1], pose: handPose({ index: [8, 12, 18], middle: [2, 12, 20], ring: [-4, 14, 22], pinky: [-11, 16, 24], thumb: [0.075, 0.03, 0.075] }), pole: [-0.2, -0.9, 0.4], s: 1.15 };
    const bonk = bump(f, 1021, 2) + bump(f, 1036, 2), gulp = Math.max(0, S((f - 1018) * 0.9)) * ss(1016, 1019, f) * (1 - ss(1050, 1054, f));
    return (<><Town f={f} size={2.2} target={[-7.5, 0.6, -7.9]} /><Hero a={a} hands={[leashHand(a), grip]} /><BreadBag matrix={bag} empty={bagE(f)} slices={4} /><Slices f={f} />
      {[0, 1, 2, 3, 4].map((i) => <CrumbFall key={i} from={mouthAt(1012 + i * 8)} floor={i % 2 ? 0 : SY + 0.03 * i} t={(f - 1011 - i * 8) / 30} n={12} seed={5 + i} spread={0.5} every={0.02} />)}
      <Pigeon t={f / 30} position={HB} rotationY={20} scale={1.3} mood={f < 1014 ? "demanding" : "blank"} full={0.6 + 0.2 * ss(1020, 1050, f)} mouth={0.75 * gulp} bob={0.6 * bonk} look={[8, 26 - 34 * bonk - 14 * ss(1046, 1052, f)]} blink={bonk > 0.35 ? 1 : 0} />
      <Scruff t={f / 30} pose="sit" position={[-6.78, 0, -7.45]} rotationY={-34} look={[-20, 14]} mood="happy" mouth={0.3 + 0.12 * S(f / 2.2)} tail={1} leash={LEASH} /></>);
  }, { dof: { blur: 1.5, focus: [-7.6, 0.8, -8.05] } });

// ================================================================ s22: a ball. He was not even there
const BALL: V3 = [-7.76, SY, -8.1], BB = 1.42, SIDE: V3 = [-7.62, SY, -8.06];
const After: React.FC = () => (<><Crumbs position={[BALL[0] + 0.05, SY, -8.17]} n={46} r={0.25} seed={9} /><Crumbs position={[-7.7, 0, -7.55]} n={40} r={0.42} seed={12} />
  {([[-7.5, SY + 0.012, -8.05, 40], [-8.12, SY + 0.012, -8.1, 160], [-7.62, 0.012, -7.5, 250]] as number[][]).map(([x, y, z, r], i) => <BreadSlice key={i} bite={3} matrix={mul(T(x, y, z), Ry(r), Rx(-88), Sc(BK))} />)}</>);
/** the empty crumpled bag on his knees, his right hand on it */
const bagLap = mul(T(-7.2, 0.665, -7.86), Ry(12), Rx(-14), Sc(1.25));
const bagHand = (a: Act): FH => hnd(a, -1, [-0.17, 0.8, 0.24], [0.45, -0.25, 0.75], [0.7, -0.5, -0.4], HOLD, { pole: [-0.9, 0.1, -0.4] });
const HOLD = handPose({ index: [4, 34, 44], middle: [1, 36, 46], ring: [-3, 38, 48], pinky: [-8, 40, 50], thumb: [0.082, 0.05, 0.05] });
const stone = (f: number, look: [number, number, number], e: Partial<Act>) => him(f, sit(12, 1), { look, ...e }, 0.35);
const s22 = sh("22-there", CUT.s22, CUT.s23, "golden", move(CUT.s22, CUT.s23, [-7.46, 1.0, -6.12], [-7.46, 0.99, -6.3], [-7.46, 0.93, -8.1], [-7.46, 0.93, -8.1], 50),
  ({ f }) => {
    const sh0 = pop(f, 1062, 1068) * (1 - ss(1091, 1098, f)), to = ss(1096, 1104, f), a = stone(f, [lerp(-26, 14 - 22, to), lerp(-15, 0, to), 0], exprs(f, [[0, "tense"], [1101, "tense"]]));
    return (<><Town f={f} size={2} target={[-7.5, 0.6, -7.9]} /><After /><Hero a={a} hands={[leashHand(a), bagHand(a)]} /><BreadBag matrix={bagLap} empty={1} />
      <Pigeon t={f / 30} position={SIDE} rotationY={8} scale={BB} mood={f < 1098 ? "blank" : "smug"} full={1} shrug={Math.min(1, sh0)} mouth={jaw(f, W.i2, W.thereEnd)} blink={bump(f, 1097, 1.4) + bump(f, 1118, 1.4)} look={[lerp(22, -8, ss(1099, 1106, f)), 6]} bob={0.35 * bump(f, 1112, 2.5)} /></>);
  }, { dof: { blur: 1.5, focus: [-7.6, 0.9, -8.05] } });

// ================================================================ s23, s24: told you
const DOGAT: V3 = [-7.49, 0.23, -7.56];
/** the leash of the dog who stands on tiptoe (his own one would lie on his raised floor): from the ring under his chin round to the hero's left hand */
const Strap: React.FC<{ dy: number }> = ({ dy }) => { const q = DOG_PTS.sit.ring, x = DOGAT[0] + q[0], y = DOGAT[1] + q[1] + dy, z = DOGAT[2] + q[2]; const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x, y, z + 0.005], [x + 0.02, y - 0.12, z + 0.06], [x + 0.2, y - 0.22, z + 0.03], [-7.03, 0.55, -7.62], LEASH].map((p) => new THREE.Vector3(...(p as V3)))), 40, 0.009, 8); return <Toon geo={g} color="#d8332b" matrix={new THREE.Matrix4()} hull={0.6} seed={4} />; };
const s23 = sh("23-told", CUT.s23, CUT.s24, "golden", move(CUT.s23, CUT.s24, [-7.46, 1.02, -6.02], [-7.46, 1.02, -6.1], [-7.42, 0.95, -8.1], [-7.42, 0.95, -8.1], 47),
  ({ f }) => {
    const up = pop(f, 1123, 1131, 0.1), nod = bump(f, W.told1 + 2, 2.4), t = ss(1144, 1149, f), a = stone(f, [0, -2, 0], exprs(f, [[0, "tense"], [1143, "tense"]]));
    return (<><Town f={f} size={2} target={[-7.5, 0.6, -7.9]} /><After /><Hero a={a} hands={[leashHand(a), bagHand(a)]} /><BreadBag matrix={bagLap} empty={1} />
      <Pigeon t={f / 30} position={BALL} rotationY={12} scale={BB} mood="smug" full={1} look={[lerp(0, 24, ss(1131, 1135, f)), lerp(4, -6, ss(1131, 1135, f))]} />
      <Scruff t={f / 30} pose="sit" position={[DOGAT[0], DOGAT[1] - 0.6 * (1 - up), DOGAT[2]]} rotationY={4} look={[lerp(0, 26, t), 4 - 9 * nod + 8 * t]} headTilt={-6 * t} mood={["sure", "happy", t]} mouth={jaw(f, W.told1, W.told1End)} tail={1} /><Strap dy={-0.6 * (1 - up)} /></>);
  }, { dof: { blur: 1.5, focus: [-7.5, 0.9, -7.7] } });
const s24 = sh("24-mailman", CUT.s24, CUT.s25, "golden", move(CUT.s24, CUT.s25, [-7.52, 1.04, -6.32], [-7.52, 1.03, -6.4], [-7.34, 0.88, -7.9], [-7.34, 0.88, -7.9], 45),
  ({ f }) => {
    const nod = bump(f, 1181, 2.6) + 0.75 * bump(f, 1190, 2.6), t = ss(1188, 1201, f), a = stone(f, [lerp(4, -26, t), lerp(0, -24, t), 0], exprs(f, [[0, "tense"], [1187, "tense"]]));
    return (<><Town f={f} size={2} target={[-7.5, 0.6, -7.9]} /><After /><Hero a={a} hands={[leashHand(a), bagHand(a)]} /><BreadBag matrix={bagLap} empty={1} />
      <Scruff t={f / 30} pose="sit" position={DOGAT} rotationY={-10} look={[2, 6 - 20 * nod]} mood="sure" mouth={jaw(f, W.mailman4, W.mailman4End)} tail={1} /><Strap dy={0} /></>);
  }, { dof: { blur: 1.5, focus: [-7.45, 0.95, -7.6] } });

export const shots_park = (): Shot[] => [s11, s12, s17, s18, s19, s20, s21, s22, s23, s24];
