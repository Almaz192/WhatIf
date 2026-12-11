// What If 07 "Black Hole" (agent A): motion with weight for zero-g shots. Pure functions of the frame: every simulation runs
// once per shot from a fixed pre-roll with a fixed step, so any frame can be rendered alone and is always the same.
//   track([[f, V3], ...]) / trackN([[f, n], ...])    C2 natural cubic spline through keys (constant speed outside): no stops at keys
//   spinTrack(anchorFrame, eulerDeg, rates, f0, f1)  attitude = the integral of an angular velocity. rates = deg PER FRAME round the
//                                                    WORLD axes (x: the top comes toward +z, y: turn toward +x, z: roll counter-clockwise)
//   simActor({...})   the body: you give the path, the attitude and a base pose; arms, legs, head and spine lag behind, swing
//                     past and settle (damped springs driven by the body's real angular and linear acceleration). Hands may
//                     chase world points (they arrive late and overshoot). Returns frame(f) = { P, Q, M, suit, bone(), pt() }
//   simRope({...})    a rope as a chain of particles: fixed to a moving point, recoils after the snap, bounces off balls (the body)
import * as THREE from "three";
import { fk, IK, Mats, PoseDef, Bone } from "../../cast/rig";
import { youMats, youRig } from "../../cast/You";
import { HERO07 } from "./suit";

export type V3 = [number, number, number];
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
export const vec = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);
export const arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const quatDeg = (e: V3) => new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0] * D2R, e[1] * D2R, e[2] * D2R, "YXZ"));

// ---------------------------------------------------------------- splines
const natural = (x: number[], y: number[]) => {
  const n = x.length, m = new Array(n).fill(0);
  if (n > 2) {
    const a: number[] = [], b: number[] = [], c: number[] = [], d: number[] = [];
    for (let i = 1; i < n - 1; i++) { const h0 = x[i] - x[i - 1], h1 = x[i + 1] - x[i]; a.push(h0); b.push(2 * (h0 + h1)); c.push(h1); d.push(6 * ((y[i + 1] - y[i]) / h1 - (y[i] - y[i - 1]) / h0)); }
    for (let i = 1; i < b.length; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; }
    for (let i = b.length - 1; i >= 0; i--) m[i + 1] = (d[i] - (i < b.length - 1 ? c[i] * m[i + 2] : 0)) / b[i];
  }
  const slope = (i: number, e: 0 | 1) => { const h = x[i + 1] - x[i]; return (y[i + 1] - y[i]) / h + (e ? h * (m[i] + 2 * m[i + 1]) / 6 : -h * (2 * m[i] + m[i + 1]) / 6); };
  return (t: number) => {
    if (n === 1) return y[0];
    if (t <= x[0]) return y[0] + slope(0, 0) * (t - x[0]);
    if (t >= x[n - 1]) return y[n - 1] + slope(n - 2, 1) * (t - x[n - 1]);
    let i = 0; while (t > x[i + 1]) i++;
    const h = x[i + 1] - x[i], A = (x[i + 1] - t) / h, B = 1 - A;
    return A * y[i] + B * y[i + 1] + ((A * A * A - A) * m[i] + (B * B * B - B) * m[i + 1]) * h * h / 6;
  };
};
export const trackN = (keys: [number, number][]) => natural(keys.map((k) => k[0]), keys.map((k) => k[1]));
export const track = (keys: [number, V3][]) => {
  const x = keys.map((k) => k[0]), s = [0, 1, 2].map((j) => natural(x, keys.map((k) => k[1][j])));
  return (f: number): V3 => [s[0](f), s[1](f), s[2](f)];
};
/** attitude by integrating angular velocity (deg per frame, world axes) away from a known attitude at `at` */
export const spinTrack = (at: number, euler: V3, rates: (f: number) => V3, f0: number, f1: number) => {
  const N = 8, lo = Math.floor(f0) - 4, hi = Math.ceil(f1) + 4, n = (hi - lo) * N + 1, q: THREE.Quaternion[] = new Array(n), i0 = Math.round((at - lo) * N);
  q[i0] = quatDeg(euler);
  const step = (f: number, dt: number) => { const w = vec(rates(f)).multiplyScalar(dt * D2R), a = w.length(); return new THREE.Quaternion().setFromAxisAngle(a > 1e-9 ? w.multiplyScalar(1 / a) : new THREE.Vector3(0, 1, 0), a); };
  for (let i = i0 + 1; i < n; i++) q[i] = step(lo + (i - 0.5) / N, 1 / N).multiply(q[i - 1]).normalize();
  for (let i = i0 - 1; i >= 0; i--) q[i] = step(lo + (i + 0.5) / N, -1 / N).multiply(q[i + 1]).normalize();
  return (f: number) => { const u = clamp((f - lo) * N, 0, n - 1.001), i = Math.floor(u); return q[i].clone().slerp(q[i + 1], u - i); };
};

// ---------------------------------------------------------------- poses
type Num = number | V3;
const JOINTS: Bone[] = ["pelvis", "spine", "neck", "head", "shL", "elL", "haL", "shR", "elR", "haR", "hipL", "knL", "ftL", "hipR", "knR", "ftR"];
const HINGE = new Set<Bone>(["elL", "elR", "knL", "knR", "ftL", "ftR"]);
/** joint angles through keyed poses (smooth, no stop at the keys) */
export const poseTrack = (keys: [number, PoseDef][]) => {
  const x = keys.map((k) => k[0]), s = new Map<Bone, ((t: number) => number)[]>();
  for (const b of JOINTS) {
    const dim = HINGE.has(b) ? 1 : 3;
    s.set(b, Array.from({ length: dim }, (_, j) => natural(x, keys.map((k) => { const v = k[1][b] as Num | undefined; return v === undefined ? 0 : typeof v === "number" ? (j === 0 ? v : 0) : v[j]; }))));
  }
  const lo = x[0], hi = x[x.length - 1];
  return (f: number, b: Bone): V3 => { const t = clamp(f, lo, hi), g = s.get(b)!; return g.length === 1 ? [g[0](t), 0, 0] : [g[0](t), g[1](t), g[2](t)]; };
};
/** how many frames later each joint gets there (the torso leads) */
const DELAY: Partial<Record<Bone, number>> = { spine: 0, neck: 1, head: 2, shL: 1.5, shR: 2, elL: 3, elR: 3.5, haL: 5, haR: 5.5, hipL: 1.5, hipR: 2.5, knL: 3.5, knR: 4.5, ftL: 6, ftR: 7 };

// ---------------------------------------------------------------- the body
export type Hand = {
  /** 0 = the hand swings free, 1 = it chases the target */
  w: (f: number) => number;
  /** the world point the wrist wants (c gives the body of this frame without the hands) */
  to: (f: number, c: BodyFrame) => THREE.Vector3;
  /** 0..1 how firmly it is held exactly there (a contact); default 0 = it follows on a spring */
  grip?: (f: number) => number;
  hz?: number;
  pole?: V3 | ((f: number) => V3);       // elbow direction, person space
  rot?: V3 | ((f: number) => V3);
};
export type ActorDef = {
  f0: number; f1: number;
  P: (f: number) => V3; Q: (f: number) => THREE.Quaternion;
  pose: (f: number, b: Bone) => V3;
  look?: (f: number) => V3;                             // deg: yaw, pitch, roll
  gaze?: (f: number) => { p: V3; w: number };           // the head turns to a world point (late, within its limits)
  /** 0 = limp .. 1 = braced muscles */
  tone?: (f: number) => number;
  /** strength of the inertia swing (default 1) */
  lag?: number;
  L?: Hand; R?: Hand;
  time?: (f: number) => number;
};
export type BodyFrame = { f: number; P: V3; Q: THREE.Quaternion; M: THREE.Matrix4; pose: PoseDef; look: V3; reachL?: IK; reachR?: IK; t: number; mats: Mats; bone: (b: Bone) => THREE.Matrix4; pt: (b: Bone, l: V3) => THREE.Vector3 };
export const SUIT_AT: V3 = [0, -0.86, 0];
const UP = new THREE.Vector3(0, -1, 0);
type Osc = { b: Bone; hz: number; z: number; ga: number; gl: number; max: number; len: number };
const OSC: Osc[] = [
  { b: "spine", hz: 2.5, z: 0.5, ga: 0.3, gl: 0.25, max: 22, len: 0.45 },
  { b: "head", hz: 2.1, z: 0.42, ga: 0.55, gl: 0.3, max: 30, len: 0.4 },
  { b: "shL", hz: 1.5, z: 0.34, ga: 0.95, gl: 0.55, max: 62, len: 0.5 }, { b: "shR", hz: 1.35, z: 0.34, ga: 0.95, gl: 0.55, max: 62, len: 0.5 },
  { b: "hipL", hz: 1.25, z: 0.34, ga: 0.85, gl: 0.5, max: 48, len: 0.7 }, { b: "hipR", hz: 1.4, z: 0.34, ga: 0.85, gl: 0.5, max: 48, len: 0.7 },
];
const soft = (x: number, m: number) => m * Math.tanh(x / m);
const softV = (v: THREE.Vector3, m: number) => { const l = v.length(); return l > 1e-6 ? v.multiplyScalar(soft(l, m) / l) : v; };
const ORD = (b: Bone): THREE.EulerOrder => (b.startsWith("sh") || b.startsWith("hip") ? "XZY" : "YXZ");

export const simActor = (d: ActorDef) => {
  let cache: BodyFrame[] | null = null;
  const pre = 24, lo = d.f0 - pre, SUB = 8, lagK = d.lag ?? 1;
  const run = () => {
    const out: BodyFrame[] = [], o = OSC.map(() => ({ x: new THREE.Vector3(), v: new THREE.Vector3(), a: new THREE.Vector3() }));
    const hinge = { elL: [0, 0], elR: [0, 0], knL: [0, 0], knR: [0, 0] } as Record<string, number[]>;
    const gz = [0, 0, 0, 0]; let gzOn = false;
    const hands = { L: null as null | { p: THREE.Vector3; v: THREE.Vector3 }, R: null as null | { p: THREE.Vector3; v: THREE.Vector3 } };
    const FPS = 30, e = 0.75;
    const om = (f: number) => {                         // angular velocity, rad / s, world
      const q = d.Q(f + e).clone().multiply(d.Q(f - e).clone().invert()); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      const s = Math.hypot(q.x, q.y, q.z), a = 2 * Math.atan2(s, q.w);
      return new THREE.Vector3(q.x, q.y, q.z).multiplyScalar((s > 1e-9 ? a / s : 2) * FPS / (2 * e));
    };
    for (let f = lo; f <= d.f1 + 1; f++) {
      for (let k = 0; k < SUB; k++) {
        const g = f - 1 + (k + 1) / SUB, h = 1 / FPS / SUB, qi = d.Q(g).clone().invert();
        const al = om(g + 0.5).sub(om(g - 0.5)).multiplyScalar(FPS).applyQuaternion(qi); softV(al, 70);
        const p0 = vec(d.P(g - 1)), p1 = vec(d.P(g)), p2 = vec(d.P(g + 1)), ac = p0.add(p2).addScaledVector(p1, -2).multiplyScalar(FPS * FPS).applyQuaternion(qi); softV(ac, 30);
        const tone = clamp(d.tone?.(g) ?? 0);
        OSC.forEach((c, i) => {
          const s = o[i], w = 2 * Math.PI * c.hz * (1 + 1.1 * tone), eu = d.pose(g, c.b);
          const dir = c.b === "spine" || c.b === "head" ? new THREE.Vector3(0, 1, 0) : UP.clone().applyEuler(new THREE.Euler(eu[0] * D2R, eu[1] * D2R, eu[2] * D2R, ORD(c.b)));
          const a = al.clone().multiplyScalar(-c.ga).addScaledVector(dir.cross(ac), -c.gl / c.len).multiplyScalar(lagK);
          a.addScaledVector(s.x, -w * w).addScaledVector(s.v, -2 * (c.z + 0.35 * tone) * w);
          s.a.copy(a); s.v.addScaledVector(a, h); s.x.addScaledVector(s.v, h);
        });
        for (const [b, i] of [["elL", 2], ["elR", 3], ["knL", 4], ["knR", 5]] as [string, number][]) {   // the lower half follows the upper half, later still
          const s = hinge[b], w = 2 * Math.PI * (b[0] === "e" ? 2.1 : 1.7) * (1 + 0.9 * tone), a = -0.75 * clamp(o[i].a.x, -60, 60) - 0.35 * al.x * lagK - w * w * s[0] - 2 * 0.36 * w * s[1];
          s[1] += a * h; s[0] += s[1] * h;
        }
      }
      // assemble the pose of this frame
      const P = d.P(f), Q = d.Q(f), M = new THREE.Matrix4().compose(vec(P), Q, new THREE.Vector3(1, 1, 1)), t = d.time ? d.time(f) : f / 30, pose: PoseDef = {};
      for (const b of JOINTS) {
        const v = d.pose(f - (DELAY[b] ?? 0), b), i = OSC.findIndex((c) => c.b === b);
        if (HINGE.has(b)) {
          const dx = hinge[b] ? soft(hinge[b][0] * R2D, 45) : 0;
          pose[b] = b[0] === "e" ? clamp(v[0] + dx, -138, -4) : b[0] === "k" ? clamp(v[0] + dx, 3, 132) : v[0];
        } else if (i >= 0) {
          const x = softV(o[i].x.clone(), OSC[i].max * D2R), a = x.length(), q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(v[0] * D2R, v[1] * D2R, v[2] * D2R, ORD(b)));
          if (a > 1e-6) q0.premultiply(new THREE.Quaternion().setFromAxisAngle(x.multiplyScalar(1 / a), a));
          const u = new THREE.Euler().setFromQuaternion(q0, ORD(b)); pose[b] = [u.x * R2D, u.y * R2D, u.z * R2D];
        } else pose[b] = v;
      }
      const look: V3 = d.look ? [...d.look(f - 1.5)] as V3 : [0, 0, 0];
      const mk = (reachL?: IK, reachR?: IK): BodyFrame => {
        const args = { spec: HERO07, pose, t, look, reachL, reachR, position: SUIT_AT }, m = youMats(args);
        return { f, P, Q, M, pose, look, reachL, reachR, t, mats: m, bone: (b) => M.clone().multiply(m[b]), pt: (b, l) => vec(l).applyMatrix4(m[b]).applyMatrix4(M) };
      };
      if (d.gaze) {                                     // the head turns to the point: late, at most 62 / 34 degrees
        const g = d.gaze(f), b = mk(), S = b.bone("spine"), p = vec(g.p).applyMatrix4(S.invert()).sub(new THREE.Vector3(0, 0.55, 0)).normalize();
        const yaw = soft(Math.atan2(p.x, p.z) * R2D, 62), pit = soft(Math.asin(clamp(p.y, -1, 1)) * R2D, 34);
        const ty = lerp(look[0], yaw, g.w), tp = lerp(look[1], pit, g.w);
        if (!gzOn) { gz[0] = ty; gz[2] = tp; gzOn = true; }
        for (let k = 0; k < SUB; k++) for (const [i, T] of [[0, ty], [2, tp]]) { const w = 2 * Math.PI * 2.4, h = 1 / 30 / SUB; gz[i + 1] += (w * w * (T - gz[i]) - 2 * 0.8 * w * gz[i + 1]) * h; gz[i] += gz[i + 1] * h; }
        look[0] = gz[0]; look[1] = gz[2];
      }
      const free = mk(), reach: { L?: IK; R?: IK } = {};
      for (const s of ["L", "R"] as const) {
        const H = d[s]; if (!H) continue;
        const w = clamp(H.w(f)), wrist = free.pt(s === "L" ? "haL" : "haR", [0, 0, 0]), T = w > 0 ? H.to(f, free) : wrist.clone();
        let st = hands[s]; if (!st) st = hands[s] = { p: w > 0.5 ? T.clone() : wrist.clone(), v: new THREE.Vector3() };
        const goal = wrist.clone().lerp(T, w), W = 2 * Math.PI * (H.hz ?? 3.4);
        for (let k = 0; k < SUB; k++) { const h = 1 / 30 / SUB; st.v.addScaledVector(goal.clone().sub(st.p), W * W * h).multiplyScalar(Math.exp(-2 * 0.62 * W * h)); st.p.addScaledVector(st.v, h); }
        if (w <= 0) { st.p.copy(wrist); st.v.multiplyScalar(0); continue; }
        const k = H.grip ? clamp(H.grip(f)) : 0, at = st.p.clone().lerp(T, k).applyMatrix4(M.clone().invert());
        const pole = typeof H.pole === "function" ? H.pole(f) : H.pole ?? [s === "L" ? 0.9 : -0.9, 0.9, -0.2], rot = typeof H.rot === "function" ? H.rot(f) : H.rot ?? [-10, 0, 0];
        // fade in from the free arm: the wrist itself already starts there
        reach[s] = { hand: [at.x, at.y + 0.86, at.z], pole, rot: [rot[0] * w, rot[1] * w, rot[2] * w] };
      }
      out.push(mk(reach.L, reach.R));
    }
    return out;
  };
  return (f: number): BodyFrame => { cache ??= run(); return cache[clamp(Math.round(f) - lo, 0, cache.length - 1)]; };
};
void fk; void youRig;

/** balls that stand for the body (for ropes and rocks) */
const BALLS: [Bone, V3, number][] = [
  ["pelvis", [0, -0.02, 0], 0.17], ["spine", [0, 0.12, 0.02], 0.2], ["spine", [0, 0.14, -0.2], 0.2], ["head", [0, 0.185, 0], 0.285], ["shL", [0, -0.12, 0], 0.1], ["shR", [0, -0.12, 0], 0.1], ["elL", [0, -0.1, 0], 0.09], ["elR", [0, -0.1, 0], 0.09],
  ["haL", [0, -0.07, 0.01], 0.1], ["haR", [0, -0.07, 0.01], 0.1], ["hipL", [0, -0.14, 0], 0.11], ["hipR", [0, -0.14, 0], 0.11], ["hipL", [0, -0.28, 0], 0.1], ["hipR", [0, -0.28, 0], 0.1], ["knL", [0, -0.02, 0], 0.1], ["knR", [0, -0.02, 0], 0.1], ["knL", [0, -0.2, 0], 0.1], ["knR", [0, -0.2, 0], 0.1], ["ftL", [0, -0.03, 0.06], 0.12], ["ftR", [0, -0.03, 0.06], 0.12],
];
export const bodyBalls = (b: BodyFrame) => BALLS.map(([k, l, r]) => ({ c: b.pt(k, l), r }));

// ---------------------------------------------------------------- the rope after the snap
export type RopeDef = {
  f0: number; f1: number;                              // f0 = the moment of the snap
  start: THREE.Vector3[];                              // the particles at f0, the anchored end first
  anchor: (f: number) => THREE.Vector3;                // where the first particle is held
  len?: number;                                        // rest length (default 0.96 of the start: it was stretched)
  kick?: (u: number) => THREE.Vector3;                 // extra start velocity in m / s along the rope (u 0 = anchor .. 1 = free end)
  balls?: (f: number) => { c: THREE.Vector3; r: number }[];
  wind?: V3;                                           // a constant pull, m / s2
  drag?: number; bend?: number;
};
export const simRope = (d: RopeDef) => {
  let cache: THREE.Vector3[][] | null = null;
  const run = () => {
    const n = d.start.length, p = d.start.map((v) => v.clone()), L0 = p.slice(1).reduce((s, v, i) => s + v.distanceTo(p[i]), 0), seg = ((d.len ?? 0.96 * L0)) / (n - 1), SUB = 10, h = 1 / 30 / SUB;
    const dir = d.start[0].clone().sub(d.start[n - 1]).normalize(), recoil = 7;
    const v = p.map((_, i) => { const u = i / (n - 1); return dir.clone().multiplyScalar(recoil * u * u).add(d.kick ? d.kick(u) : new THREE.Vector3()); });
    const q = p.map((x, i) => x.clone().addScaledVector(v[i], -h)), out = [p.map((x) => x.clone())], wind = vec(d.wind ?? [0, 0, 0]);
    for (let f = d.f0 + 1; f <= d.f1 + 1; f++) {
      for (let k = 0; k < SUB; k++) {
        const g = f - 1 + (k + 1) / SUB, keep = Math.exp(-(d.drag ?? 1.1) * h), B = d.balls ? d.balls(Math.round(g)) : [];
        for (let i = 1; i < n; i++) { const x = p[i].clone(), vel = p[i].clone().sub(q[i]).multiplyScalar(keep); vel.addScaledVector(wind, h * h); const m = vel.length(); if (m > 0.05) vel.multiplyScalar(0.05 / m); p[i].add(vel); q[i].copy(x); }
        const a = d.anchor(g);
        for (let it = 0; it < 14; it++) {
          p[0].copy(a);
          for (let i = 1; i < n; i++) { const c = p[i].clone().sub(p[i - 1]), l = c.length() || 1e-6, e = (l - seg) / l; if (i === 1) p[1].addScaledVector(c, -e); else { p[i].addScaledVector(c, -0.5 * e); p[i - 1].addScaledVector(c, 0.5 * e); } }
          for (let i = 2; i < n; i++) { const c = p[i].clone().sub(p[i - 2]), l = c.length() || 1e-6, min = seg * 2 * (d.bend ?? 0.86); if (l < min) { const e = (l - min) / l * 0.5; p[i].addScaledVector(c, -e * 0.6); if (i > 2) p[i - 2].addScaledVector(c, e * 0.6); } }
          for (const b of B) for (let i = 3; i < n; i++) { const c = p[i].clone().sub(b.c), l = c.length() || 1e-6, r = b.r + 0.04; if (l < r) p[i].addScaledVector(c, (r - l) / l); }
        }
      }
      out.push(p.map((x) => x.clone()));
    }
    return out;
  };
  return (f: number) => { cache ??= run(); return cache[clamp(Math.round(f) - d.f0, 0, cache.length - 1)]; };
};
/** an inertial tumble for a hand-placed rock: position track + constant spin */
export const lazy = <T,>(make: () => T) => { let v: T | undefined; return () => (v ??= make()); };
