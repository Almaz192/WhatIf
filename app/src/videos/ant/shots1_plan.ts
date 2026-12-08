// Shot 1 plan (pure math, no scene): beats, the hero's path / pose / face per frame, the camera rig and the giant's
// footsteps. Owned by shots1.tsx. Every beat is anchored to a word (timeline.ts T.at), never to raw seconds.
//   0 .. fs      normal-size person walking down the sidewalk, camera behind at head height (motion from frame 0)
//   fs .. f1     "the size of an… ant?": hero + camera shrink 350x (world/paths shrinkPath), he keeps walking
//   f1 ..        ant size: third-person follow; stops on "ant?" and looks around; front-3/4 on "five millimeters", side on
//                his stride ("one step"), crane up wide on "five hundred steps", down behind him on "crossing the street";
//                he reaches the rim of the crack canyon
//   stomp        a passer-by's sneakers slam down across the canyon (shake), he flinches; "You scream for help": waves
//                and shouts (tiny); "nobody hears you": tilt up the giant leg into the sky; tilt back down; the giant
//                walks on; he gives up, turns, lowers himself over the rim and the camera dips into the dark crack.
import * as THREE from "three";
import type { CamKey, CamState } from "../../engine/camera";
import { glide } from "../../engine/camera";
import type { PoseLayer } from "../../cast/rig";
import { CLIMB } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { shrinkPath } from "../../world/paths";
import { yardHeight } from "../../world/terrain";
import { add3, clamp, lerp, lerp3, nrm3, sub3, V3 } from "../../world/util";
import { SEG, T } from "./timeline";

const at = T.at;
const D2R = Math.PI / 180;
export const ramp = (f: number, a: number, b: number) => glide((f - a) / Math.max(1, b - a));

// ================================================================ beats (absolute frames)
export const B = {
  fs: at("you") - 3,              // shrink starts (visible on "size")
  f1: at("ant") + 20,             // ant size (by "ant?" the cracks are canyons)
  look: at("ant>") - 4,           // stops, looks around
  go: at("five") + 4,             // walks on
  front: at("at"),                // camera swings to his front-3/4 ("five millimeters tall")
  side: at("one") - 4,            // side view on his stride ("one step covers two millimeters")
  wide: at("so") - 6,             // crane up wide ("a single meter takes five hundred steps")
  street: at("about"),            // down behind him, looking ahead-left ("crossing the street")
  stomp: at("minutes#2") + 3,     // far sneaker slams down
  stomp2: at("minutes#2") + 15,   // near sneaker slams down beside it
  scream: at("scream") - 3,       // waves + shouts
  tilt: at("but") - 2,            // tilt up the giant leg ("nobody hears you")
  down: at("because") + 2,        // tilt back down to him
  leave: at("voice") + 2,         // the giant walks on
  giveUp: at("high") + 2,         // arms drop
  turn: at("that") - 2,           // turns around to the rim
  crouch: at("sounds") + 1,
  climb: at("like") + 2,          // lowers himself over the edge
  plunge: SEG.crater - 21,       // he hangs below the rim: the camera plunges into the crack beside him
  end: SEG.crater,
};

// ================================================================ the hero's walk
const SPEED = 0.045;                               // AU per frame at ant scale (1.35 m/s, as the shrink)
export const SH = shrinkPath({ f0: 0, fs: B.fs, f1: B.f1, speed: SPEED * 30 });
const g = (x: number, z: number): V3 => [x, yardHeight(x, z), z];
/** the rim of the crack canyon ahead (crack 0 at x = -1.5: the drop starts at z = -12.6) */
export const RIM: V3 = g(-1.5, -12.55);
/** where he stops, looking into the canyon */
export const STOP: V3 = g(-1.5, -11.95);
const L0 = SH.pos(B.f1);
const curve = new THREE.CatmullRomCurve3([L0, L0, g(0, -4), g(-0.9, -8.5), STOP, STOP].map((p) => new THREE.Vector3(...p)), false, "centripetal");
const LEN = curve.getLength();
const speedMul = (f: number) => {
  if (f < B.look) return 1;
  if (f < B.go) return 1 - ramp(f, B.look, B.look + 14);
  return ramp(f, B.go, B.go + 14);
};
/** arc length walked along the ant path (AU), integrated per frame, braking smoothly into STOP */
const S_TAB = (() => {
  const n = B.end - B.f1 + 2, s = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    const f = B.f1 + i, left = LEN - s[i - 1];
    const v = Math.min(SPEED * speedMul(f), Math.sqrt(2 * 0.0026 * Math.max(0, left)));
    s[i] = Math.min(LEN, s[i - 1] + v);
  }
  return s;
})();
const sAt = (f: number) => {
  const x = clamp(f - B.f1, 0, S_TAB.length - 1), i = Math.floor(x), t = x - i;
  return lerp(S_TAB[i], S_TAB[Math.min(S_TAB.length - 1, i + 1)], t);
};
/** frame he arrives at the rim */
export const ARRIVE = (() => { for (let i = 0; i < S_TAB.length; i++) if (S_TAB[i] >= LEN - 0.002) return B.f1 + i; return B.end; })();
const ptAt = (s: number): V3 => { const v = curve.getPointAt(clamp(s / LEN)); return [v.x, yardHeight(v.x, v.z), v.z]; };
/** feet on the path (shrink, then the ant walk) */
export const walkPos = (f: number): V3 => (f <= B.f1 ? SH.pos(f) : ptAt(sAt(f)));
/** path heading (paths.ts convention: 0 = facing -z, + turns toward -x) */
export const walkYaw = (f: number) => {
  if (f <= B.f1) return 0;
  const s = Math.min(sAt(f), LEN - 0.65), a = ptAt(Math.max(0, s - 0.6)), b = ptAt(s + 0.6);   // (the end tangent of the curve is unreliable)
  return Math.atan2(-(b[0] - a[0]), -(b[2] - a[2]));
};
/** speed in hero metres per frame (for the walk-cycle weight) */
const walkSpeed = (f: number) => (f <= B.f1 ? SPEED : sAt(f + 0.5) - sAt(f - 0.5));
/** walk-cycle time (s): hero metres walked / WALK.speed (feet stay planted) */
const walkT = (f: number) => (Math.min(f, B.f1) * SPEED + (f > B.f1 ? sAt(f) : 0)) / 1.22;

// ================================================================ the giant (a passer-by crossing toward the road)
/** walking direction (toward -x and +z: right to left across the picture while he faces the giant) */
const GYAW = -35 * D2R;                                       // GiantShoe rotationY (rad): toe +z rotated
export const GDIR: V3 = [Math.sin(GYAW), 0, Math.cos(GYAW)];
const GSIDE: V3 = [Math.cos(GYAW), 0, -Math.sin(GYAW)];        // the giant's left (toward the camera side)
/** bearing (paths yaw) from the hero to the giant: he turns to it, the camera looks along it */
export const FACE_YAW = 55 * D2R;
const toward: V3 = [-Math.sin(FACE_YAW), 0, -Math.cos(FACE_YAW)];
const NEAR0 = add3(STOP, toward, 185), FAR0 = add3(add3(NEAR0, GSIDE, -88), GDIR, 30);
const STRIDE = 1.4 * 350, SWING = 13;
export type Step = { from: V3; to: V3; f0: number; f1: number };
/** one foot: planted positions over time (swings between them) */
const foot = (steps: Step[]) => steps;
const onG = (p: V3): V3 => g(p[0], p[2]);
export const FEET: { near: Step[]; far: Step[] } = {
  far: foot([
    { from: onG(add3(FAR0, GDIR, -STRIDE)), to: onG(FAR0), f0: B.stomp - SWING, f1: B.stomp },
    { from: onG(FAR0), to: onG(add3(FAR0, GDIR, STRIDE * 0.9)), f0: B.leave, f1: B.leave + SWING + 2 },
    { from: onG(add3(FAR0, GDIR, STRIDE * 0.9)), to: onG(add3(FAR0, GDIR, STRIDE * 1.9)), f0: B.leave + 30, f1: B.leave + 30 + SWING },
  ]),
  near: foot([
    { from: onG(add3(NEAR0, GDIR, -STRIDE)), to: onG(NEAR0), f0: B.stomp2 - SWING, f1: B.stomp2 },
    { from: onG(NEAR0), to: onG(add3(NEAR0, GDIR, STRIDE * 1.4)), f0: B.leave + 15, f1: B.leave + 15 + SWING + 2 },
  ]),
};
export const GIANT_ROT = GYAW;
export type FootState = { pos: V3; lift: number; pitch: number; visible: boolean };
/** foot position / lift (0..1 of 0.3 m) / pitch (deg) at frame f */
export function footAt(steps: Step[], f: number): FootState {
  if (f < steps[0].f0) return { pos: steps[0].from, lift: 1, pitch: 0, visible: false };
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i], next = steps[i + 1];
    if (f < s.f0) return { pos: s.from, lift: 0, pitch: 0, visible: true };
    if (f <= s.f1) {
      const u = (f - s.f0) / (s.f1 - s.f0), e = u * u * (3 - 2 * u);
      const lift = Math.sin(Math.PI * Math.min(1, u * 1.08)) * 0.75 * (1 - u * 0.4) + (i === 0 ? (1 - u) ** 3 * 0.6 : 0);
      const pitch = u < 0.25 ? -18 * (u / 0.25) : u < 0.85 ? lerp(-18, 16, (u - 0.25) / 0.6) : 16 * (1 - (u - 0.85) / 0.15);   // toe-off, then heel strike
      return { pos: lerp3(s.from, s.to, e), lift: Math.max(0, lift), pitch, visible: true };
    }
    if (!next || f < next.f0) return { pos: s.to, lift: 0, pitch: 0, visible: true };
  }
  const l = steps[steps.length - 1];
  return { pos: l.to, lift: 0, pitch: 0, visible: true };
}
/** the leg the camera tilts up (near foot, planted): the point of the shin at height h (AU) */
export const legPoint = (h: number): V3 => {
  const heel = add3(NEAR0, GDIR, -0.085 * 350 - 0.06 * Math.max(0, h - 25));   // the trouser leg leans back 0.06
  return [heel[0], yardHeight(NEAR0[0], NEAR0[2]) + h, heel[2]];
};
/** where the near foot is planted (the giant's body stands between the feet) */
export const GIANT_AT = { near: NEAR0, far: FAR0 };
export const STOMPS: [number, number][] = [[B.stomp, 3.2], [B.stomp2, 4.5], [FEET.far[1].f1, 1.4], [FEET.near[1].f1, 1.2], [FEET.far[2].f1, 0.8]];

// ================================================================ hero state per frame
export type HeroState = { pos: V3; yaw: number; k: number; pose: PoseLayer[]; t: number; expr: ExprName | [ExprName, ExprName, number]; look: [number, number] };
/** body heading: the walk, then turned to the giant (stomp .. scream), then around (back to the canyon) to climb */
const bodyYaw = (f: number) => {
  const a = lerp(walkYaw(f), FACE_YAW, ramp(f, B.stomp2 - 4, B.scream + 2));
  return lerp(a, Math.PI, ramp(f, B.turn, B.crouch + 4));
};
/** the spot he crouches on (back to the canyon, heels 0.12 AU from the edge) and the climb origin under it */
const CROUCH_AT: V3 = g(RIM[0], RIM[2] + 0.12);
const CLIMB_AT: V3 = [CROUCH_AT[0], CROUCH_AT[1] - CLIMB.ledgeY, CROUCH_AT[2] - CLIMB.ledgeZ - 0.12];
export function heroAt(f: number): HeroState {
  const t = f / 30, k = SH.k(f);
  let pos = walkPos(f);
  const yaw = bodyYaw(f);
  if (f >= B.turn) pos = lerp3(STOP, CROUCH_AT, ramp(f, B.turn + 4, B.crouch + 6));
  const wW = clamp(walkSpeed(f) / SPEED);
  const pose: PoseLayer[] = ["stand", { pose: "walk", w: wW, t: walkT(f) }];
  // "ant?": looks up and around
  const lk = ramp(f, B.look - 2, B.look + 10) * (1 - ramp(f, B.go - 6, B.go + 8));
  if (lk > 0) pose.push({ pose: "lookUp", w: lk * 0.55, mask: "upper" });
  let look: [number, number] = [lk * lerp(-28, 26, ramp(f, B.look + 2, B.go - 4)), lk * 8];
  // the stomp: flinch back
  const fl = ramp(f, B.stomp + 1, B.stomp + 6) * (1 - ramp(f, B.scream - 4, B.scream + 6));
  if (fl > 0) pose.push({ pose: "stepBack", w: fl * 0.85 });
  // scream + wave (tiny voice): both arms up, stays up until he gives up
  const wv = ramp(f, B.scream - 2, B.scream + 8) * (1 - ramp(f, B.giveUp, B.giveUp + 12));
  if (wv > 0) pose.push({ pose: "waveShout", w: wv, t: Math.max(0, f - B.scream) / 30 });
  if (wv > 0) look = [look[0], lerp(look[1], 14, wv)];
  // gives up (head down a little), turns around, crouches at the edge
  const sad = ramp(f, B.giveUp + 4, B.giveUp + 14) * (1 - ramp(f, B.turn + 6, B.crouch));
  if (sad > 0) look = [look[0], look[1] - 16 * sad];
  const cr = ramp(f, B.crouch - 2, B.climb);
  if (cr > 0) pose.push({ pose: "crouch", w: cr });
  if (f >= B.climb) {
    // lower himself over the edge: climb(u) run backwards (u 1 = crouching on the ledge .. 0 = hanging from it)
    const u = 1 - 0.97 * ramp(f, B.climb, B.plunge + 2);
    return { pos: CLIMB_AT, yaw: Math.PI, k: 1, pose: [{ pose: "climb", t: u }], t, expr: "scared", look: [0, -6] };
  }
  // face
  let expr: HeroState["expr"] = "neutral";
  if (f > B.fs + 10) expr = ["neutral", "wonder", ramp(f, B.fs + 10, B.f1)];
  if (f > B.go) expr = ["wonder", "curious", ramp(f, B.go, B.go + 12)];
  if (f > B.stomp) expr = ["curious", "scared", ramp(f, B.stomp, B.stomp + 4)];
  if (f > B.scream - 4) expr = ["scared", "shout", ramp(f, B.scream - 4, B.scream + 3)];
  if (f > B.giveUp) expr = ["shout", "sad", ramp(f, B.giveUp, B.giveUp + 8)];
  if (f > B.crouch) expr = ["sad", "scared", ramp(f, B.crouch, B.climb)];
  return { pos, yaw, k, pose, t, expr, look };
}
/** You's rotationY (deg) from a paths.ts yaw */
export const youRot = (yaw: number) => (yaw + Math.PI) / D2R;

// ================================================================ camera
/** a third-person rig around the hero: orbit (deg, 0 = behind, + swings to his right looking left), distances in hero
 *  metres (x the hero scale k) */
export type Rig = { orbit: number; back: number; up: number; side: number; ahead: number; lookH: number; fov: number };
const RIG_LAND: Rig = { orbit: 0, back: 3.6, up: 2.5, side: 0.7, ahead: 7, lookH: 0.75, fov: 44 };
/** rig keys after the landing: [frame, glide length, rig] (each key glides from the previous state) */
const RIG_KEYS: [number, number, Partial<Rig>][] = [
  [B.f1, 1, RIG_LAND],
  [B.look + 2, 22, { back: 3.4, up: 1.45, side: 0.3, ahead: 5, lookH: 1.25 }],
  [B.front, 34, { orbit: 148, back: 3.3, up: 1.05, side: -0.35, ahead: 0, lookH: 1.12, fov: 40 }],
  [B.side, 30, { orbit: 92, back: 3.6, up: 0.42, side: 0.0, ahead: 0, lookH: 0.78, fov: 38 }],
  [B.wide, 46, { orbit: 18, back: 11, up: 8.5, side: 2.2, ahead: 9, lookH: -1.6, fov: 46 }],
  [B.wide + 46, 52, { orbit: 30, back: 9.5, up: 7.2, side: 1.8 }],                        // keeps drifting (no dead hold)
  [B.street, 44, { orbit: 40, back: 4.6, up: 1.5, side: 0.42, ahead: 40, lookH: 5, fov: 54 }],
  [B.scream - 8, 22, { orbit: 50, back: 3.6, up: 0.9, side: 0.4, ahead: 40, lookH: 8, fov: 54 }],
  [B.down, 30, { orbit: 48, back: 6.5, up: 3.0, side: 1.5, ahead: 12, lookH: 0.8, fov: 46 }],
  [B.giveUp + 6, 30, { orbit: 30, back: 4.2, up: 2.0, side: 1.4, ahead: 4, lookH: 0.9, fov: 44 }],
];
const RIG_FULL: [number, number, Rig][] = (() => {
  let cur = RIG_LAND;
  return RIG_KEYS.map(([f, d, r]) => { cur = { ...cur, ...r }; return [f, d, cur] as [number, number, Rig]; });
})();
const mixRig = (a: Rig, b: Rig, t: number): Rig => ({
  orbit: lerp(a.orbit, b.orbit, t), back: lerp(a.back, b.back, t), up: lerp(a.up, b.up, t), side: lerp(a.side, b.side, t),
  ahead: lerp(a.ahead, b.ahead, t), lookH: lerp(a.lookH, b.lookH, t), fov: lerp(a.fov, b.fov, t),
});
function rigAt(f: number): Rig {
  if (f <= B.f1) {
    // shrinkPath's camera (eye-height street view -> third-person ant view, dipping toward the ground mid-shrink),
    // pushing in and down behind him from frame 0 (the picture moves from the first frame)
    const e = SH.u(f), dip = Math.sin(Math.PI * e);
    const sw = 1 - ramp(f, -8, 46);
    return { orbit: 5 * sw, back: lerp(4.7, 3.6, e) + 1.3 * sw, up: lerp(1.62, 2.5, e) + 0.25 * dip + 0.45 * sw, side: lerp(0.28, 0.7, e), ahead: lerp(10, 7, e), lookH: lerp(1.0, 0.75, e) - 0.9 * dip, fov: lerp(40, 44, e) };
  }
  let cur = RIG_FULL[0][2];
  for (let i = 1; i < RIG_FULL.length; i++) {
    const [kf, d, r] = RIG_FULL[i];
    if (f < kf) break;
    cur = mixRig(cur, r, glide((f - kf) / d));
  }
  return cur;
}
/** camera base heading: the walk heading, smoothed (no jitter), then held at the rim */
const camYaw = (f: number) => {
  let s = 0, w = 0;
  for (let i = 0; i <= 16; i++) { const k = 1 - i / 17; s += walkYaw(Math.min(f - i, ARRIVE)) * k; w += k; }
  return s / w;
};
const _st = new Map<number, CamState>();
function rigCam(f: number): CamState {
  const r = rigAt(f), k = SH.k(f), P = walkPos(Math.min(f, B.turn)), H = camYaw(f) + r.orbit * D2R;
  const D: V3 = [-Math.sin(H), 0, -Math.cos(H)], R: V3 = [-D[2], 0, D[0]];
  let pos = add3(add3(add3(P, D, -r.back * k), R, r.side * k), [0, 1, 0], r.up * k);
  const gy = yardHeight(pos[0], pos[2]) + 0.4 * k;
  if (pos[1] < gy) pos = [pos[0], gy, pos[2]];
  const look = add3(add3(P, D, r.ahead * k), [0, 1, 0], r.lookH * k);
  return { pos, look, fov: r.fov, roll: 0 };
}
/** rotate the look direction toward a target (unit-vector blend), keeping the distance */
const aimAt = (s: CamState, target: V3, w: number): CamState => {
  if (w <= 0) return s;
  const d0 = nrm3(sub3(s.look, s.pos)), d1 = nrm3(sub3(target, s.pos)), d = nrm3(lerp3(d0, d1, w));
  const dist = lerp(Math.hypot(...sub3(s.look, s.pos)), Math.hypot(...sub3(target, s.pos)), w);
  return { ...s, look: add3(s.pos, d, dist) };
};
/** the tilt up the giant's leg: 0..1 weight and the height on the leg the camera looks at */
export const TILT = {
  w: (f: number) => ramp(f, B.tilt, B.tilt + 16) * (1 - ramp(f, B.down, B.down + 26)),
  h: (f: number) => lerp(20, 340, ramp(f, B.tilt + 2, B.down - 2) ** 1.2),
};
/** the end: high in front of him on the slab (he faces us, crouches, lowers himself over the edge), then forward over
 *  the slit beside his hands and straight down into the dark crack next to him (world path through 3 points) */
const DIVE_P: V3[] = [[0.9, 1.85, 3.4], [0.9, 1.55, -1.0], [0.85, -2.9, -1.0]].map((d) => add3(RIM, d as V3));
const DIVE_L: V3[] = [[0, 0.12, -0.3], [0.6, -3.2, -1.0], [0.55, -7.5, -1.15]].map((d) => add3(RIM, d as V3));
const crv = (p: V3[]) => new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...v)), false, "centripetal");
const DIVE_PC = crv(DIVE_P), DIVE_LC = crv(DIVE_L);
const onCrv = (c: THREE.CatmullRomCurve3, u: number): V3 => { const v = c.getPoint(clamp(u)); return [v.x, v.y, v.z]; };
export const DIVE_W = (f: number) => ramp(f, B.turn + 2, B.crouch + 4);
/** the plunge starts once he hangs below the rim */
const PLUNGE = B.plunge;
const diveU = (f: number) => clamp((f - PLUNGE) / (B.end - PLUNGE)) ** 1.35;
/** slow creep toward him while he lowers himself (before the plunge) */
const diveCreep = (f: number) => 0.16 * ramp(f, B.crouch, PLUNGE + 4);
export function camAt(f: number): CamState {
  const hit = _st.get(f);
  if (hit) return hit;
  let s = rigCam(f);
  const tw = TILT.w(f);
  if (tw > 0) {
    const up = ramp(f, B.tilt, B.tilt + 30) * (1 - ramp(f, B.down, B.down + 26));
    s = { ...s, pos: add3(s.pos, [0, 1, 0], 0.9 * up), fov: lerp(s.fov, 54, up) };
    s = aimAt(s, legPoint(TILT.h(f)), tw);
  }
  const dw = DIVE_W(f);
  if (dw > 0) {
    const u = diveU(f);
    // before the plunge the look follows him down (standing -> hanging from the edge)
    const dl = add3(onCrv(DIVE_LC, u), [0, 0.65 * (1 - ramp(f, B.climb, B.plunge)) * (1 - u), 0]);
    const dp = lerp3(onCrv(DIVE_PC, u), dl, diveCreep(f) * (1 - u));
    s = { pos: lerp3(s.pos, dp, dw), look: lerp3(s.look, dl, dw), fov: lerp(s.fov, 48, dw), roll: 0 };
  }
  if (_st.size > 4000) _st.clear();
  _st.set(f, s);
  return s;
}
export const CAM: CamKey[] = [{ f: 0, pos: (f) => camAt(f).pos, look: (f) => camAt(f).look, fov: (f) => camAt(f).fov }];

// ================================================================ focus, clip range, DOF
const heroChest = (f: number): V3 => { const h = heroAt(f); return [h.pos[0], h.pos[1] + 1.1 * h.k, h.pos[2]]; };
/** focus: the hero; the leg during the tilt; the rim / crack wall during the dive */
export function focusAt(f: number): V3 {
  let p = heroChest(f);
  const tw = TILT.w(f);
  if (tw > 0) p = lerp3(p, legPoint(Math.min(TILT.h(f), 380)), tw);
  const dw = DIVE_W(f);
  if (dw > 0) p = lerp3(p, add3(RIM, [0.3 * diveU(f), 0.1 - 3.0 * diveU(f), -0.3 - 0.6 * diveU(f)]), dw);
  return p;
}
/** lens blur cInf (px): street at eye height 2.5 -> macro 16; softer on the wide crane and the far leg */
export const blurAt = (f: number) => {
  let b = lerp(4.5, 16, SH.u(f) ** 1.5);
  if (f > B.f1) b = 16 - 6 * ramp(f, B.wide, B.wide + 30) * (1 - ramp(f, B.street, B.street + 30)) - 4 * TILT.w(f);
  return b;
};
export const nearAt = (f: number) => SH.near(f);
/** shadow box: around the hero; widened to take in the giant's sneakers once they are in */
export const shadowAt = (f: number): { target: V3; size: number } => {
  const w = ramp(f, B.stomp - 14, B.stomp - 2);
  const h = walkPos(Math.min(f, B.turn));
  if (w <= 0) return { target: h, size: 26 };
  const mid = lerp3(h, legPoint(0), 0.55 * w);
  return { target: mid, size: lerp(26, 150, w) };
};
