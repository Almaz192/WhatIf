// What If 18 "Talk to Animals", agent 1: the street in front of the jewelry store. s1 (0-72, THE HOOK: the dog talks into his face), s5-s10 (257-554, the interrogation of the dog and the new partner).
// <Psst/> = the small speech bubble at the dog's mouth in s1 (DOM, absolute frames 0-34): mount it in the titles layer.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { Shot } from "../../engine/Stage";
import { useTitleFont } from "../tenmil/titles";
import { Scruff } from "../../cast/animals/dog";
import { Street18 } from "../../world/animals/street";
import { taper } from "../../cast/toon";
import { Toon } from "../../world/vault/props";
import { Notepad, PAD } from "../../world/unrob/props";
import { pinchPose } from "../../world/usb/handC";
import { handM } from "../../world/vault/extras";
import { Cop, Man } from "../unrob/bankact";
import { Act, clamp01, dirW, exprs, FH, FIST, HAND, hnd, lerp, lerp3, liveOn, move, PoseDef, S, say, sh, SPLAY, ss, STAND, TAU, toW, tt, V3 } from "./act";
import { COP, HERO } from "./cast";
import { beats, CUT, jaw, W } from "./timeline";

const D2R = Math.PI / 180;
const fwd = (yaw: number): V3 => [S(yaw * D2R), 0, Math.cos(yaw * D2R)];
const from = (p: V3, yaw: number, d: number, y: number): V3 => { const v = fwd(yaw); return [p[0] + v[0] * d, y, p[2] + v[2] * d]; };
/** 0 -> 1 -> 0 with flat top: up around a, down around b */
const pulse = (f: number, a: number, b: number, k = 4) => ss(a - k, a + k, f) * (1 - ss(b - k, b + k, f));

/** down on one knee in front of the dog: u 0 standing .. 1 down; the `front` leg keeps its sole on the floor, the other knee goes to the ground */
const kneel = (u: number, front: 1 | -1, lean: number, x: PoseDef = {}, out = 0.4): PoseDef => {
  const F = { ankle: [front * 0.13, 0.085, lerp(0.05, out, u)] as V3, pole: [front * 0.3, 0.7, 1.3] as V3, yaw: 6 }, B = { ankle: [-front * 0.1, lerp(0.08, 0.185, u), lerp(-0.02, -0.16, u)] as V3, pole: [-front * 0.2, 0, 1.2] as V3, toe: 58 * u };
  return { root: [0, -0.02 - 0.5 * u, -0.1 * u], pelvis: [8 * u, 0, 0], spine: [lean, 0, 0], neck: [-lean * 0.25, 0, 0], head: [-lean * 0.35, 0, 0], shL: [-8, 0, 10], elL: -40, shR: [-8, 0, -10], elR: -40, ...(front > 0 ? { ikFL: F, ikFR: B } : { ikFR: F, ikFL: B }), ...x };
};

// ================================================================ the notepad: the left hand under it, the pen in the right one. C = the middle of the page in person space
const PINCH = pinchPose({ thumb: [0.108, 0.05, 0.037], index: [0.121, 0.046, 0.024], middle: [0.116, 0.053, 0.012], ring: [-2, 58, 70], pinky: [-7, 62, 74] }), PK = 1.2;
const notes = (a: Act, C: V3, tip: [number, number, number], tilt = 0.84): { hands: FH[]; pad: THREE.Matrix4; pen: THREE.Matrix4 } => {
  const v = (p: V3) => new THREE.Vector3(...dirW(a, p)), q = Math.sqrt(1 - tilt * tilt), N = v([0, tilt, -q]), Y = v([0, q, tilt]), X = new THREE.Vector3().crossVectors(Y, N), P = new THREE.Vector3(...toW(a, C));
  const at = (x: number, y: number, n: number) => P.clone().addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(N, n), arr = (o: THREE.Vector3) => o.toArray() as V3;
  const left: FH = { side: 1, wrist: arr(at(-0.085, -0.13, -0.078)), dir: arr(Y.clone().multiplyScalar(0.8).addScaledVector(X, 0.6)), palm: arr(N), pose: HAND.open, pole: dirW(a, [0.8, -0.6, 0]), s: 1.12 };
  const T = at((tip[0] - 0.5) * PAD.w * PK, (0.5 - tip[1]) * PAD.h * PK, 0.006 + tip[2]), s = 1.1, t = new THREE.Vector3(0.45, 0.86, 0.12).normalize();
  const h: FH = { side: -1, wrist: [0, 0, 0], dir: arr(Y.clone().multiplyScalar(0.62).addScaledVector(X, -0.72).addScaledVector(N, -0.12).normalize()), palm: arr(N.clone().multiplyScalar(-1).addScaledVector(X, -0.35)), pose: PINCH, pole: dirW(a, [-0.8, -0.5, 0]), s }, R = handM(h).setPosition(0, 0, 0);
  h.wrist = arr(T.clone().sub(new THREE.Vector3(0.116, 0.051, 0.026).addScaledVector(t, 0.05).applyMatrix4(R)));
  const ax = t.clone().applyMatrix4(R).normalize().negate(), x = new THREE.Vector3(1, 0, 0).addScaledVector(ax, -ax.x).normalize(), z = x.clone().cross(ax);
  return { hands: [left, h], pad: new THREE.Matrix4().makeBasis(X.clone().multiplyScalar(PK), Y.clone().multiplyScalar(PK), N.clone().multiplyScalar(PK)).setPosition(P), pen: new THREE.Matrix4().makeBasis(x, ax, z).setPosition(T) };
};

/** a fat yellow pencil: the point at the origin, the body along +y, a pink eraser on top */
const up1 = (m: THREE.Matrix4, y: number) => m.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, 0));
const Pencil: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => (<>
  <Toon geo={taper(0.0078, 0.0078, 0.115, 0, 3)} color="#ffc91c" matrix={up1(matrix, 0.142)} hull={0.45} seed={81} />
  <Toon geo={taper(0.0074, 0.0018, 0.024, 0, 4)} color="#f0cf9c" matrix={up1(matrix, 0.028)} hull={0.35} seed={82} />
  <Toon geo={taper(0.0034, 0.0014, 0.006, 0, 5)} color="#2a211e" matrix={up1(matrix, 0.0075)} hull={0} seed={83} shadows={false} />
  <Toon geo={taper(0.0082, 0.0082, 0.014, 0, 6)} color="#e8788a" matrix={up1(matrix, 0.16)} hull={0.45} seed={84} /></>);

// ================================================================ s1: THE HOOK. Nose to nose: the dog whispers, the man's eyes grow
const VY1 = 100, C1: V3 = [-3.0, 0, -6.85], JOLT = 48;                                 // the camera looks along VY1: he on the left, the dog on the right, tape and police car between them
/** a point of the shot: r = metres to the right of the pair's middle, b = metres back toward the lens */
const at1 = (r: number, y: number, b = 0): V3 => { const v = fwd(VY1), q = fwd(VY1 - 90); return [C1[0] + q[0] * r - v[0] * b, y, C1[2] + q[2] * r - v[2] * b]; };
const H1 = at1(-0.36, 0), HY1 = VY1 - 90 - 12, D1 = at1(0.23, 0, 0.03), DY1 = VY1 + 90 + 14;
/** an excited whisper: fast syllables from frame 0, tiny gaps */
const whisper = (f: number) => (0.3 + 0.7 * Math.abs(S(f * 0.62 + 1.1))) * (0.72 + 0.28 * S(f * 0.23)) * (1 - pulse(f, 25, 28, 1.5)) * (1 - ss(60, 64, f));
const s1 = sh("01-hook", CUT.s1, CUT.s2, "golden", move(CUT.s1, CUT.s2, at1(0.02, 0.58, 2.2), at1(-0.02, 0.6, 2.05), at1(0.02, 0.78), at1(-0.02, 0.86), 40, 40),
  ({ f }) => {
    const j = ss(JOLT - 1, JOLT + 6, f), back = j - 0.12 * pulse(f, JOLT + 8, JOLT + 14, 3), lean = lerp(25 + 3 * ss(0, 30, f), 0, back);
    const a: Act = { pose: liveOn(kneel(1, -1, lean, { head: [lerp(-3, -4, back), 0, 3 - 5 * back] }, 0.5), f, 0.4), t: tt(f), position: H1, rotationY: HY1, look: [6, lerp(-4, -12, back), 0], ...exprs(f, [[0, "curious"], [14, "wonder"], [30, "gasp"], [JOLT, "shock"]]), ...(f > 20 ? { blink: 0 } : {}) };
    const R = hnd(a, -1, lerp3([-0.19, 0.44, 0.02], [-0.36, 0.5, 0.3], back), lerp3([0.25, -0.1, 1], [-0.25, 1, 0.15], back), lerp3([0, -1, -0.1], [0.1, -0.1, 1], back), back > 0.4 ? SPLAY : HAND.rest, { pole: [-0.9, 0.2, -0.3] });
    const L = hnd(a, 1, lerp3([0.2, 0.36, 0.16], [0.36, 0.76, 0.27], back), lerp3([-0.2, -0.1, 1], [0.25, 1, 0.15], back), lerp3([0, -1, -0.1], [-0.1, -0.1, 1], back), back > 0.4 ? SPLAY : HAND.rest, { pole: [0.9, 0.2, -0.3] });
    return (<><Street18 f={f} target={C1} size={5} skip={["south"]} />
      <Man s={HERO} a={a} hands={[R, L]} />
      <Scruff t={tt(f)} position={D1} rotationY={DY1} pose="sit" paw="L" raise={1} aim={[0, 9]} look={[-6 + 2 * S(f / 7), 19 + 2.5 * S(f / 2.6)]} headTilt={3 * S(f / 9)} mood={["worried", "honest", ss(52, 60, f)]} brows={{ l: { up: 0.8 + 0.25 * S(f / 3), tilt: 14 }, r: { up: 0.8 + 0.25 * S(f / 3 + 0.6), tilt: 14 } }} mouth={whisper(f)} tail={1.2} blink={pulse(f, 38, 40, 1.5)} /></>);
  }, { dof: { blur: 1.6, focus: at1(0, 0.75, 0.05) } });

/** "PSST!" at the dog's mouth: a white hand-cut bubble with a dark outline, a short pop. DOM, absolute frames */
export const Psst: React.FC = () => {
  const f = useCurrentFrame(), ready = useTitleFont();
  if (!ready || f >= 35) return null;
  const k = f >= 31 ? [0.92, 0.7, 0.4, 0.15][f - 31] ?? 0 : [0.8, 1.12, 1.05, 0.98][f] ?? 1 + 0.02 * S(f * 0.8), r = -6 + 1.5 * S(Math.floor(f / 3) * 2.1);
  return (<AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: PS.x, top: PS.y, width: 330, height: 210, transform: `rotate(${r}deg) scale(${k * 1.12})`, transformOrigin: "30% 100%" }}>
      <svg width={330} height={210} viewBox="0 0 330 210" style={{ position: "absolute", overflow: "visible", filter: "drop-shadow(5px 8px 6px rgba(0,0,0,0.45))" }}>
        <path d="M26 74 C30 26 92 10 166 12 C246 12 306 34 308 84 C310 132 254 154 178 154 C160 154 146 153 132 151 C116 172 94 188 62 200 C78 180 84 162 82 142 C44 130 22 108 26 74 Z" fill="#ffffff" stroke="#17110f" strokeWidth={11} strokeLinejoin="round" />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 44, textAlign: "center", fontFamily: "WiTitle", fontSize: 88, lineHeight: 1, letterSpacing: 2, color: "#17110f" }}>PSST!</div>
    </div>
  </AbsoluteFill>);
};
const PS = { x: 665, y: 715 };

// ================================================================ the interrogation: the same two places in s5-s8
const HQ: V3 = [-2.55, 0, -7.0], HQY = 66, DQ: V3 = [-1.62, 0, -6.72], DQY = -58;
const PADC: V3 = [0.02, 0.6, 0.38];
/** the hero on one knee with the notepad; tip = where the pen stands on the page (u, v, height) */
const Asker: React.FC<{ f: number; u?: number; lean?: number; look: [number, number]; e: Pick<Act, "expr" | "blink">; tip: V3; roll?: number }> = ({ f, u = 1, lean = 12, look, e, tip, roll = 0 }) => {
  const a: Act = { pose: liveOn(kneel(u, 1, lean, { head: [-lean * 0.35, 0, roll] }), f, 0.6), t: tt(f), position: HQ, rotationY: HQY, look, ...e };
  const n = notes(a, [PADC[0], PADC[1] + 0.47 * (1 - u), PADC[2]], tip);
  return (<><Man s={HERO} a={a} hands={n.hands} /><Notepad matrix={n.pad} w={f < 330 ? 0.05 : 0.35} /><Pencil matrix={n.pen} /></>);
};
const s5 = sh("05-start", CUT.s5, CUT.s6, "golden", move(CUT.s5, CUT.s6, [-2.5, 0.8, -3.3], [-2.42, 0.78, -3.5], [-2.08, 0.88, -7], [-2.08, 0.86, -7], 40, 39),
  ({ f }) => {
    const u = lerp(0.35, 1, ss(CUT.s5 - 6, CUT.s5 + 15, f)), c: Act = { pose: liveOn({ ...STAND, spine: [0, 0, 0], head: [8, 0, 5] }, f, 0.7), t: tt(f), position: [-1.86, 0, -8.0], rotationY: 4, look: [12, -14], ...exprs(f, [[0, "deadpan"], [W.dog1, "eyebrow"]]) };
    const hip = ([1, -1] as const).map((q) => hnd(c, q, [q * 0.235, 0.95, 0.03], [-q * 0.75, -0.25, 0.6], [-q * 0.6, 0, -0.8], FIST, { pole: [q * 1.2, 0.1, -0.5], k: 1.02, s: 1.12 }));
    return (<><Street18 f={f} target={[-2, 0.5, -7]} size={5} skip={["south"]} />
      <Asker f={f} u={u} look={[-4, lerp(-14, -3, u)]} e={exprs(f, [[0, "neutral"], [W.dog1 - 2, "determined"]])} tip={[0.42, 0.2, 0.03 * (1 - ss(274, 281, f))]} />
      <Scruff t={tt(f)} position={DQ} rotationY={DQY} pose="sit" look={[-6, lerp(26, 13, u)]} mood="honest" mouth={0} tail={0} blink={pulse(f, 280, 283, 1.5)} />
      <Cop s={COP} a={c} hands={hip} seed={21} /></>);
  }, { dof: { blur: 1.2, focus: [-2, 0.7, -6.8] } });

// ================================================================ s6: "It was the mailman", he says
const L6: V3 = [DQ[0] + 0.075 * fwd(DQY - 90)[0], 0.5, DQ[2] + 0.075 * fwd(DQY - 90)[2]];
const s6 = sh("06-mailman", CUT.s6, CUT.s7, "golden", move(CUT.s6, CUT.s7, from(DQ, DQY - 6, 1.62, 1.0), from(DQ, DQY - 4, 1.5, 0.97), L6, L6, 40, 40),
  ({ f }) => {
    const m = jaw(f, W.it1, W.mailman1End), up = ss(W.mailman1 - 7, W.mailman1 + 3, f), there = pulse(f, W.mailman1 - 2, 326, 4), nod = pulse(f, 334, 340, 3) + pulse(f, 346, 351, 3);
    return (<><Street18 f={f} target={[-1.6, 0.4, -6.8]} size={5} skip={["south"]} />
      <Scruff t={tt(f)} position={DQ} rotationY={DQY} pose="sit" raise={up} paw="R" aim={[-62, 22 + 3 * S(f / 3) * there]} look={[-3 - 34 * there, 13 - 2 * there - 9 * nod + 3 * m]} headTilt={4 * there} mood="honest" mouth={m} tail={0.25} blink={pulse(f, 330, 332, 1.5)} /></>);
  }, { dof: { blur: 1.8, focus: [DQ[0], 0.6, DQ[2]] } });

// ================================================================ s7: "Did you see him?" you ask
const s7 = sh("07-see-him", CUT.s7, CUT.s8, "golden", move(CUT.s7, CUT.s8, from(HQ, HQY + 14, 1.75, 0.76), from(HQ, HQY + 11, 1.62, 0.77), from(HQ, HQY, 0.2, 0.86), from(HQ, HQY, 0.2, 0.87), 42, 42),
  ({ f }) => {
    const tap = f >= 377 ? 0.028 * Math.abs(S((Math.PI * (f - 382)) / 10)) : 0.028, q = ss(CUT.s7, CUT.s7 + 10, f), L = from(HQ, HQY + 25, 1.5, 1.1);
    return (<><Street18 f={f} target={[-2.5, 0.5, -7]} size={5} skip={["south"]} /><pointLight position={L} color="#ffd9b0" intensity={2.2} distance={4} decay={1.5} />
      <Asker f={f} lean={12 + 4 * q} roll={5 * q} look={[2, -3 + 1.5 * S(f / 5)]} e={{ ...say(f, "eyebrow", beats(W.did1, W.him1End)), blink: pulse(f, 386, 388, 1.5) }} tip={[0.55, 0.2, tap]} /></>);
  }, { dof: { blur: 1.6, focus: from(HQ, HQY, 0.3, 0.9) } });

// ================================================================ s8: he looks round, comes closer, lowers his voice: "It's always the mailman"
const CY8 = DQY + 30;
const s8 = sh("08-always", CUT.s8, CUT.s9, "golden", move(CUT.s8, CUT.s9, from(DQ, CY8, 1.24, 0.8), from(DQ, CY8, 1.12, 0.8), [DQ[0], 0.59, DQ[2]], [DQ[0], 0.585, DQ[2]], 36, 36),
  ({ f }) => {
    const l = 1 - ss(414, 419, f), r = ss(414, 419, f) * (1 - ss(426, 431, f)), near = ss(424, 440, f), m = 0.62 * jaw(f, W.its, W.mailman2End), nod = pulse(f, 455, 460, 3), v = fwd(CY8);
    return (<><Street18 f={f} target={[-1.6, 0.4, -6.8]} size={5} skip={["south"]} />
      <Scruff t={tt(f)} position={[DQ[0] + v[0] * 0.13 * near, -0.03 * near, DQ[2] + v[2] * 0.13 * near]} rotationY={DQY + 14} pose="sit" look={[14 - 46 * l + 40 * r, 3 - 7 * nod - 2 * near]} headTilt={-6 * near} mood={["worried", "sure", ss(422, 430, f)]} mouth={m} tail={0} blink={pulse(f, 452, 455, 2)} /></>);
  }, { dof: { blur: 2, focus: [DQ[0], 0.62, DQ[2]] } });

// ================================================================ s9: he brings his own leash; the shake lets something show for a moment
const D9: V3 = [-2.0, 0, -6.75], DY9 = -52, C9: V3 = [-2.11, 0, -6.79];
const s9 = sh("09-leash", CUT.s9, CUT.s10, "golden", move(CUT.s9, CUT.s10, from(C9, DY9 + 33, 1.7, 0.8), from(C9, DY9 + 30, 1.6, 0.78), [-2.13, 0.44, -6.74], [-2.13, 0.45, -6.74], 40, 40),
  ({ f }) => {
    const go = ss(CUT.s9 - 14, CUT.s9 + 11, f), d = 0.55 * (1 - go), walking = f < CUT.s9 + 11, p = from(D9, DY9 + 180, d, 0), k = pulse(f, 484, 503, 2), away = ss(482, 487, f) * (1 - ss(501, 507, f)), w = S((f - 484) * 1.15);
    return (<><Street18 f={f} target={[-2, 0.4, -6.8]} size={5} skip={["south"]} />
      <Scruff t={tt(f)} position={p} rotationY={DY9 + 9 * k * w} pose={walking ? "walk" : "stand"} phase={-d / 0.5} look={[24 - 48 * away - 10 * k * w, 15 - 7 * k]} headTilt={17 * k * S((f - 484) * 1.15 + 0.7)} mood={["happy", "honest", 0.35]} inMouth tail={2} glint={ss(485, 489, f) * (1 - ss(499, 503, f))} blink={k > 0.5 ? 1 : 0} /></>);
  }, { dof: { blur: 1.4, focus: [-2, 0.5, -6.75] } });

// ================================================================ s10: partners. Toward the camera, the sun behind them, step in step
const V10 = 1.02 / 30, X10 = -4.4, HZ = -7.06, DZ = -6.56;                             // metres a frame; his cycle 1.02 m, the dog's 0.5 m
/** a walk with planted feet: ph in cycles, L = metres a cycle; the body moves L per cycle */
const stride = (ph: number, L: number): PoseDef => {
  const duty = 0.6, foot = (s: 1 | -1) => { let p = ph + (s > 0 ? 0 : 0.5); p -= Math.floor(p); const st = p < duty, e = st ? p / duty : (p - duty) / (1 - duty), z0 = L * duty * (0.5 - (st ? e : 1 - e * e * (3 - 2 * e))), th = (st ? 38 * Math.max(0, (e - 0.62) / 0.38) ** 1.5 : lerp(38, -14, ss(0, 0.75, e))) * D2R, q = Math.max(0, th);
    return { ankle: [s * 0.085, 0.08 * Math.cos(q) + 0.13 * S(q) + (st ? 0 : 0.05 * S(Math.PI * e)), z0 + 0.13 - 0.13 * Math.cos(q) + 0.08 * S(q)] as V3, pole: [s * 0.15, 0.5, 2] as V3, toe: th / D2R, yaw: 4 }; };
  const s = S(TAU * ph), c = Math.cos(TAU * ph);
  return { root: [0.012 * s, -0.045 + 0.014 * Math.cos(2 * TAU * ph + 0.6), 0], pelvis: [2, -5 * c, 0], spine: [3, 9 * c, 0], neck: [0, -2 * c, 0], head: [-2, -2 * c, 0], ikFL: foot(1), ikFR: foot(-1), shL: [24 * c, 0, 9], elL: -24, shR: [-8, 0, -9], elR: -30 };
};
const s10 = sh("10-partners", CUT.s10, CUT.s11, "golden", [{ f: CUT.s10, cut: true, pos: (f) => [X10 + 2.7 + (f - CUT.s10) * V10 * 1.06, 0.46, -6.72], look: (f) => [X10 + 2.7 + (f - CUT.s10) * V10 * 1.06 - 2, 0.86, -6.84], fov: 50 }],
  ({ f }) => {
    const n = f - CUT.s10, x = X10 + n * V10, ph = (n * V10) / 1.02 + 0.1, g = pulse(f, 535, 546, 3), b = S(2 * TAU * ph);
    const a: Act = { pose: stride(ph, 1.02), t: tt(f), position: [x, 0, HZ], rotationY: 90, look: [-30 * g, -13 * g], ...exprs(f, [[0, "determined"]]) };
    const h = hnd(a, -1, [-0.27, 0.86 + 0.008 * b, 0.2], [0.05, -0.35, 1], [1, 0, 0], FIST, { pole: [-0.8, 0.2, -0.7] }), D: V3 = [x + 0.5, 0, DZ], L = from([x, 0, HZ], 90, 2.2, 1.5);
    const grip = new THREE.Vector3(0.082, 0.034, 0).applyMatrix4(handM(h)).toArray() as V3;
    return (<><Street18 f={f} target={[-3.4, 0.7, -6.9]} size={6} skip={["south"]} /><pointLight position={L} color="#ffd2a4" intensity={20} distance={6} decay={1.4} />
      <Man s={HERO} a={a} hands={[h]} />
      <Scruff t={tt(f)} position={D} rotationY={90} pose="walk" phase={(n * V10) / 0.5 + 0.2} look={[26 * g, -16 + 14 * g]} mood="sure" brows={{ l: { up: 0.8, tilt: -8 }, r: { up: 0.8, tilt: -8 } }} mouth={0} tail={0.6} leash={grip} blink={pulse(f, 524, 526, 1.5)} /></>);
  }, { dof: { blur: 1.2, focus: [-3.6, 0.9, -6.9] } });

export const shots_street = (): Shot[] => [s1, s5, s6, s7, s8, s9, s10];
