// Hero paths and the camera that follows him (engine CamKey lists with positions / looks as functions of the frame).
//  walkPath   - the hero walks a smooth curve through xz points at a steady pace (feet on the yard ground), with holds
//  followCam  - third-person game camera: behind and slightly above the hero at ant height, smoothed heading (no
//               jitter), never under the ground; optional side offset and look-ahead
//  shrinkPath - shot 1: behind a normal-size person walking down the sidewalk, then hero and camera shrink 350x
//               (smootherstep in log scale) while he keeps walking; lands on ZONES.street. Gives the hero scale k(f),
//               the clip range, fog scale and DOF for every frame.
//  passFrame  - where / how to place a "pass-through" occluder so the camera flies through it at a given frame
import * as THREE from "three";
import { cameraAt, glide } from "../engine/camera";
import type { CamKey, CamState } from "../engine/camera";
import { ANT, HERO_H, ZONES } from "./scale";
import { yardHeight } from "./terrain";
import { add3, clamp, lerp, lerpLog, nrm3, sub3, V3 } from "./util";

export type HeroPath = {
  pos: (f: number) => V3;       // feet (on the ground)
  dir: (f: number) => V3;       // unit horizontal walking direction
  yaw: (f: number) => number;   // heading for the hero group's rotation.y (0 = facing -z)
  scale?: (f: number) => number;// hero scale k (shrinkPath only)
};
const yawOf = (d: V3) => Math.atan2(-d[0], -d[2]);

// ---------------------------------------------------------------- walk path
export type WalkOpts = {
  f0: number;                    // frame the walk starts
  speed?: number;                // AU per frame (default 0.042 = a calm 1.25 m/s at ant scale)
  holds?: [number, number][];    // [frame, length] pauses (stands still)
  lift?: number;                 // feet above the ground (default 0)
  ground?: boolean;              // snap y to the yard ground (default true); false = use the points' y (on a leaf)
};
/** centripetal Catmull-Rom through points (xz; y used when ground = false), walked at constant speed */
export function walkPath(pts: V3[], o: WalkOpts): HeroPath {
  const P = [pts[0], ...pts, pts[pts.length - 1]];
  const curve = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), false, "centripetal");
  const L = curve.getLength(), sp = o.speed ?? 0.042;
  const walked = (f: number) => {
    let t = f - o.f0;
    for (const [hf, hl] of o.holds ?? []) if (f > hf) t -= Math.min(hl, f - hf);
    return clamp(sp * t, 0, L);
  };
  const at = (s: number): V3 => { const v = curve.getPointAt(clamp(s / L)); return [v.x, v.y, v.z]; };
  const pos = (f: number): V3 => {
    const p = at(walked(f));
    return [p[0], (o.ground ?? true ? yardHeight(p[0], p[2]) : p[1]) + (o.lift ?? 0), p[2]];
  };
  const dir = (f: number): V3 => {
    const s = walked(f), a = at(Math.max(0, s - 0.6)), b = at(Math.min(L, s + 0.6));
    return nrm3([b[0] - a[0], 0, b[2] - a[2]]);
  };
  return { pos, dir, yaw: (f) => yawOf(dir(f)) };
}

// ---------------------------------------------------------------- third-person camera
export type FollowOpts = {
  back?: number;     // distance behind the hero (AU, default 3.6)
  up?: number;       // camera height above his feet (default 2.5: a little above his head)
  side?: number;     // lateral offset, + = to his right (default 0.7, over the shoulder)
  ahead?: number;    // look point ahead of him (default 7)
  lookH?: number;    // look point height above his feet (default 0.75)
  lag?: number;      // frames of heading smoothing (default 14)
  clear?: number;    // min camera height above the ground under it (default 0.45)
  fov?: number;      // default 42
  scale?: boolean;   // multiply offsets by path.scale(f) (shrinkPath)
};
/** state of the follow camera at frame f */
export function followState(path: HeroPath, o: FollowOpts, f: number): CamState {
  const lag = o.lag ?? 14, k = o.scale && path.scale ? path.scale(f) : 1;
  let dx = 0, dz = 0;
  for (let i = 0; i <= lag; i++) { const d = path.dir(f - i), w = 1 - i / (lag + 1); dx += d[0] * w; dz += d[2] * w; }
  const D = nrm3([dx, 0, dz]), right: V3 = [-D[2], 0, D[0]], P = path.pos(f);
  let pos = add3(add3(add3(P, D, -(o.back ?? 3.6) * k), right, (o.side ?? 0.7) * k), [0, 1, 0], (o.up ?? 2.5) * k);
  const g = yardHeight(pos[0], pos[2]) + (o.clear ?? 0.45) * k;
  if (pos[1] < g) pos = [pos[0], g, pos[2]];
  const look = add3(add3(P, D, (o.ahead ?? 7) * k), [0, 1, 0], (o.lookH ?? 0.75) * k);
  return { pos, look, fov: o.fov ?? 42, roll: 0 };
}
/** the follow camera as engine keys (one key, functions of the frame) */
export function followCam(path: HeroPath, o: FollowOpts = {}, f0 = 0): CamKey[] {
  return [{ f: f0, pos: (f) => followState(path, o, f).pos, look: (f) => followState(path, o, f).look, fov: o.fov ?? 42 }];
}
/** DOF focus point on the hero (chest) */
export const heroFocus = (path: HeroPath) => (f: number): V3 => { const p = path.pos(f), k = path.scale ? path.scale(f) : 1; return [p[0], p[1] + 1.15 * k, p[2]]; };

// ---------------------------------------------------------------- the shrink
export type ShrinkOpts = {
  f0: number;            // shot start: normal-size walking
  fs: number;            // shrink starts
  f1: number;            // shrink ends (ant size)
  end?: V3;              // where his feet are at f1 (default ZONES.street)
  heading?: number;      // walking direction (rad, 0 = -z)
  speed?: number;        // walking speed in hero metres per second (default 1.35)
  k0?: number;           // start scale (default ANT = 350)
  /** v2: side-on camera instead of behind: +1 = camera on his right, -1 = on his left (dist / eye / lead in hero metres) */
  side?: number; sideDist?: number; sideEye?: number; sideLead?: number;
};
export type Shrink = HeroPath & {
  k: (f: number) => number;          // hero scale: 350 -> 1 (multiply the cast's 1.75 AU hero by it)
  u: (f: number) => number;          // shrink progress 0..1 (eased, log-scale)
  cam: CamKey[];                     // the shot's camera
  near: (f: number) => number; far: number;
  blur: (f: number) => number;       // lens cInf: 2.5 (street at eye height) -> 16 (macro)
  focus: (f: number) => V3;
};
export function shrinkPath(o: ShrinkOpts): Shrink {
  const k0 = o.k0 ?? ANT, end = o.end ?? ZONES.street, h = o.heading ?? 0, v = (o.speed ?? 1.35) / 30;
  const D: V3 = [-Math.sin(h), 0, -Math.cos(h)];
  const u = (f: number) => glide((f - o.fs) / Math.max(1, o.f1 - o.fs));
  const k = (f: number) => lerpLog(k0, 1, u(f));
  // distance walked between frames (AU): v * k per frame; integrate backwards from the landing spot
  const n = o.f1 - o.f0 + 1, cum = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) cum[i] = cum[i - 1] + v * (k(o.f0 + i - 1) + k(o.f0 + i)) * 0.5;
  const total = cum[n - 1];
  const distTo = (f: number) => {               // distance still to walk until f1 (negative after f1)
    if (f >= o.f1) return -(f - o.f1) * v;
    const x = clamp(f - o.f0, 0, n - 1), i = Math.floor(x), t = x - i;
    return total - lerp(cum[i], cum[Math.min(n - 1, i + 1)], t);
  };
  const pos = (f: number): V3 => { const d = distTo(f); const x = end[0] - D[0] * d, z = end[2] - D[2] * d; return [x, yardHeight(x, z), z]; };
  const dir = () => D;
  // camera offsets in hero units: eye-height street view -> third-person ant view (dips toward the ground mid-shrink)
  const sideCam = (f: number): CamState => {
    const e = u(f), kk = k(f), P = pos(f), sgn = o.side! > 0 ? 1 : -1, right: V3 = [-D[2] * sgn, 0, D[0] * sgn];
    const dist = lerp(o.sideDist ?? 3.2, 2.6, e), eye = lerp(o.sideEye ?? 1.35, 0.75, e), lead = o.sideLead ?? 0.5;
    const cp = add3(add3(add3(P, right, dist * kk), [0, 1, 0], eye * kk), D, lead * kk);
    const look = add3(add3(P, [0, 1, 0], lerp(0.95, 0.85, e) * kk), D, lead * 0.6 * kk);
    return { pos: cp, look, fov: lerp(38, 42, e), roll: 0 };
  };
  const cam = (f: number): CamState => {
    if (o.side) return sideCam(f);
    const e = u(f), kk = k(f), P = pos(f), dip = Math.sin(Math.PI * e);
    const back = lerp(3.4, 3.6, e), up = lerp(1.7, 2.5, e) + 0.25 * dip, ahead = lerp(9, 7, e), lookH = lerp(0.95, 0.75, e) - 0.9 * dip;
    const right: V3 = [-D[2], 0, D[0]];
    const cp = add3(add3(add3(P, D, -back * kk), right, lerp(0.62, 0.7, e) * kk), [0, 1, 0], up * kk);
    const look = add3(add3(P, D, ahead * kk), [0, 1, 0], lookH * kk);
    return { pos: cp, look, fov: lerp(40, 44, e), roll: 0 };
  };
  return {
    pos, dir, yaw: () => yawOf(D), scale: k, k, u,
    cam: [{ f: o.f0, pos: (f) => cam(f).pos, look: (f) => cam(f).look, fov: (f) => cam(f).fov }],
    near: (f) => clamp(0.012 * k(f), 0.01, 6), far: 120000,
    blur: (f) => lerp(2.5, 16, u(f) ** 1.5),
    focus: (f) => { const p = pos(f), kk = k(f); return [p[0], p[1] + 1.1 * kk, p[2]]; },
  };
}

// ---------------------------------------------------------------- pass-through placement
/** where the camera is at frame f and the rotation that makes an occluder face it (place it there: the camera
 *  passes through it exactly at f; fills the frame a few frames before) */
export function passFrame(keys: CamKey[], f: number, ahead = 0): { pos: V3; quat: THREE.Quaternion; dir: V3 } {
  const s = cameraAt(keys, f), d = nrm3(sub3(s.look, s.pos));
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), new THREE.Vector3(...d), new THREE.Vector3(0, 1, 0));
  return { pos: add3(s.pos, d, ahead), quat: new THREE.Quaternion().setFromRotationMatrix(m), dir: d };
}
/** the hero's height at scale k (for labels / checks) */
export const heroHeight = (k = 1) => HERO_H * k;
