// Shots 2-3 plan (owner: shots23.tsx + shots23_*.ts(x)): beats anchored to words, the hero's walks and poses, and the
// two continuous cameras. Pure math (no scene access), so stills, QA and the scene all read the same numbers.
//   SHOT 2 THE CRATER [SEG.crater, SEG.dew): rise out of the crack shadow behind the hero on the golden dirt, follow him
//     to the rim of the antlion pit (hero ends on the rim at angle CR.theta), lean over the edge with him, the jaws rise
//     at the bottom, swing round to his face as he steps back (sand slides in), orbit to his right past a weed blade.
//   SHOT 3 THE DEW [SEG.dew, SEG.monster): out of a blade, track alongside him through the grass trees, the dew drop on
//     the leaf, he kneels and drinks, the drop clings to his fringe, he jerks back; round the drop (he is seen through
//     it), then down into the moss (PassMoss fills the frame for the last ~6 frames -> shots45).
import * as THREE from "three";
import { T, SEG } from "./timeline";
import { CRATER } from "../../world/scale";
import { yardHeight } from "../../world/terrain";
import { DEW, leafPoint } from "../../world/grass";
import { WALK } from "../../cast/rig";
import type { PoseDef, PoseInput } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import type { CamKey } from "../../engine/camera";
import { glide } from "../../engine/camera";
import { add3, clamp, lerp, nrm3, smooth, sub3, V3 } from "../../world/util";

const at = T.at;
export const B = {
  s2: SEG.crater, s3: SEG.dew, end: SEG.monster,
  crater: at("crater"), find: at("find"), twenty: at("twenty"), wide: at("wide>"), stay: at("stay"), edge: at("edge"), because: at("because#2"),
  bottom: at("bottom"), antlion: at("antlion"), hides: at("hides"), sand: at("sand"), waiting: at("waiting"), slide: at("slide"),
  thirsty: at("thirsty"), drop: at("drop"), dew: at("dew"), water: at("water"), whole: at("whole"), but: at("but#2"),
  careful: at("careful"), size: at("size#2"), water2: at("water#2"), sticks: at("sticks"), glue: at("glue"), fall: at("fall"),
  get: at("get"),
};

// ================================================================ small math
const tw = (f: number, keys: [number, number][]) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (f < keys[i][0]) {
    const [f0, v0] = keys[i - 1], [f1, v1] = keys[i];
    return v0 + (v1 - v0) * glide((f - f0) / Math.max(1, f1 - f0));
  }
  return keys[keys.length - 1][1];
};
export { tw };
export const ramp = (f: number, f0: number, f1: number) => glide((f - f0) / Math.max(1, f1 - f0));
const up: V3 = [0, 1, 0];
const rotY = (v: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };
const flat = (v: V3): V3 => nrm3([v[0], 0, v[2]]);
/** yaw (deg) for <You rotationY> so the person faces horizontal direction d */
export const youYaw = (d: V3) => (Math.atan2(d[0], d[2]) * 180) / Math.PI;

// ================================================================ hero walks
export type Walk = { pos: (f: number) => V3; dir: (f: number) => V3; s: (f: number) => number; v: (f: number) => number; L: number; f0: number; f1: number };
/** walk through xz points from f0 to f1 (trapezoid speed: eases in over `acc` frames, out over `dec` frames); feet on
 *  the surface `ground(x, z)` */
export function walk(pts: V3[], f0: number, f1: number, ground: (x: number, z: number) => number, acc = 10, dec = 14): Walk {
  const P = [pts[0], ...pts, pts[pts.length - 1]];
  const curve = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(p[0], 0, p[2])), false, "centripetal");
  const L = curve.getLength(), D = f1 - f0;
  const vmax = L / (D - acc / 2 - dec / 2);
  const s = (f: number) => {
    const t = clamp(f - f0, 0, D);
    if (t < acc) return (0.5 * vmax * t * t) / acc;
    const sa = 0.5 * vmax * acc;
    if (t < D - dec) return sa + vmax * (t - acc);
    const td = t - (D - dec), sm = sa + vmax * (D - dec - acc);
    return Math.min(L, sm + vmax * td - (0.5 * vmax * td * td) / dec);
  };
  const v = (f: number) => { const t = f - f0; if (t <= 0 || t >= D) return 0; return t < acc ? vmax * t / acc : t > D - dec ? vmax * (D - t) / dec : vmax; };
  const pt = (u: number): V3 => { const q = curve.getPointAt(clamp(u / L)); return [q.x, ground(q.x, q.z), q.z]; };
  const pos = (f: number) => pt(s(f));
  const dir = (f: number) => { const u = s(f); const a = pt(Math.max(0, u - 0.5)), b = pt(Math.min(L, u + 0.5)); return flat(sub3(b, a)); };
  return { pos, dir, s, v, L, f0, f1 };
}
/** the walk cycle layered on a base pose by speed (feet follow the distance walked: no sliding) */
export const walkLayer = (w: Walk, f: number) => {
  const sp = w.v(f), vmax = w.L / Math.max(1, w.f1 - w.f0 - 12);
  return { pose: "walk" as const, w: clamp(sp / Math.max(1e-3, vmax * 0.85)), t: w.s(f) / WALK.speed };
};

export type HeroState = { pos: V3; yaw: number; pose: PoseInput; expr: ExprName | [ExprName, ExprName, number]; look?: [number, number, number?]; t: number };

// ================================================================ SHOT 2: the crater
const CC = CRATER.center;
const CRT = (a: number, r: number): V3 => { const x = CC[0] + Math.cos(a) * r, z = CC[2] + Math.sin(a) * r; return [x, yardHeight(x, z), z]; };
const D2R = Math.PI / 180;
export const CR = {
  theta: 260 * D2R,                       // the hero's rim position (angle from the pit centre, atan2(dz, dx))
  rEnd: 11.25,                            // on the lip of thrown-out sand
};
/** jaws: where the antlion head breaks the sand (the cone tip) */
export const JAW: V3 = [CC[0], yardHeight(CC[0], CC[2]), CC[2]];
const H_END = CRT(CR.theta, CR.rEnd);
const FWD: V3 = flat(sub3(JAW, H_END));                 // the hero faces the pit centre
const RGT: V3 = [-FWD[2], 0, FWD[0]];                   // his right (screen right for a camera behind him)
export const CR_FWD = FWD, CR_RGT = RGT;
const W2 = walk([CRT(CR.theta - 9 * D2R, 16.4), CRT(CR.theta - 4 * D2R, 13.8), H_END], B.s2 - 4, B.stay + 2, yardHeight);
/** step back on "waiting for something to slide in" */
const BACK2 = (f: number) => 0.7 * ramp(f, B.waiting - 2, B.waiting + 20);
export const hero2Pos = (f: number): V3 => { const p = W2.pos(f), b = BACK2(f); const x = p[0] - FWD[0] * b, z = p[2] - FWD[2] * b; return [x, yardHeight(x, z), z]; };
export const hero2Dir = (f: number): V3 => (f < B.stay - 6 ? W2.dir(f) : FWD);
export function hero2(f: number): HeroState {
  const t = f / 30;
  const lean = ramp(f, B.because - 4, B.bottom + 6) * (1 - ramp(f, B.sand - 4, B.waiting + 2));
  const back = ramp(f, B.waiting - 4, B.waiting + 12);
  const pose: PoseInput = ["stand", walkLayer(W2, f), { pose: "leanOver", w: 0.8 * lean }, { pose: "stepBack", w: back }];
  const scared = ramp(f, B.hides + 2, B.sand + 4);
  const expr: HeroState["expr"] = scared > 0 ? ["curious", "scared", scared] : f > B.stay ? "curious" : "neutral";
  // head: looks down into the pit while leaning, a glance at the slide
  const look: [number, number] = [0, -14 * lean - 8 * ramp(f, B.stay - 6, B.because) * (1 - lean) + 10 * back];
  const d = hero2Dir(f);
  return { pos: hero2Pos(f), yaw: youYaw(d), pose, expr, look, t };
}
/** sand bursts: when he arrives on the rim, and when he steps back */
export const burstAngle = Math.atan2(H_END[2] - CC[2], H_END[0] - CC[0]);
export const JAWS = {
  pos: JAW,
  yaw: youYaw(flat(sub3(H_END, JAW))),           // jaws open toward the hero
  rise: (f: number) => tw(f, [[B.antlion - 2, 0], [B.antlion + 16, 0.52], [B.sand + 2, 1]]),
  open: (f: number) => tw(f, [[B.antlion, 0.05], [B.sand, 0.35], [B.waiting + 10, 0.95], [B.slide + 6, 0.75]]),
  scale: 1.8,
  pitch: 70,
  sink: 0.95,                                    // keeps the head buried: only the jaws break the sand
};

// ================================================================ cameras (one continuous key per shot)
export type CamS = { pos: V3; dir: V3; fov: number };
const lookTo = (pos: V3, look: V3, fov: number): CamS => ({ pos, dir: nrm3(sub3(look, pos)), fov });
const slerpDir = (a: V3, b: V3, w: number): V3 => {
  const qa = new THREE.Vector3(...a), qb = new THREE.Vector3(...b);
  const d = clamp(qa.dot(qb), -1, 1), th = Math.acos(d);
  if (th < 1e-4) return a;
  const s = Math.sin(th), k0 = Math.sin((1 - w) * th) / s, k1 = Math.sin(w * th) / s;
  return nrm3([a[0] * k0 + b[0] * k1, a[1] * k0 + b[1] * k1, a[2] * k0 + b[2] * k1]);
};
export const mixCam = (a: CamS, b: CamS, w: number): CamS => w <= 0 ? a : w >= 1 ? b : ({
  pos: [lerp(a.pos[0], b.pos[0], w), lerp(a.pos[1], b.pos[1], w), lerp(a.pos[2], b.pos[2], w)], dir: slerpDir(a.dir, b.dir, w), fov: lerp(a.fov, b.fov, w),
});
const keep = (c: CamS, clear = 0.3): CamS => { const g = yardHeight(c.pos[0], c.pos[2]) + clear; return c.pos[1] < g ? { ...c, pos: [c.pos[0], g, c.pos[2]] } : c; };
/** cache a camera function per frame and wrap it as one engine key */
function asKeys(from: number, fn: (f: number) => CamS): { keys: CamKey[]; at: (f: number) => CamS } {
  const m = new Map<number, CamS>();
  const get = (f: number) => { let c = m.get(f); if (!c) { c = fn(f); m.set(f, c); } return c; };
  return { at: get, keys: [{ f: from, pos: (f) => get(f).pos, look: (f) => add3(get(f).pos, get(f).dir, 10), fov: (f) => get(f).fov }] };
}

const headOf = (p: V3, h = 1.35): V3 => [p[0], p[1] + h, p[2]];
// ---- shot 2
const cam2fn = (f: number): CamS => {
  const H = hero2Pos(f), D = W2.dir(Math.min(f, B.stay - 8));
  const R: V3 = [-D[2], 0, D[0]];
  // a) rising out of the crack shadow: low behind him, looking up at his back
  const rise = lookTo(add3(add3(add3(H, D, -2.9), R, 0.45), up, 0.32), add3(add3(H, D, 2.5), up, 1.5), 44);
  // b) third person, cranes up on "crater twenty meters wide": the hero low in the frame, the cone below / ahead,
  //    the top third (the tag) over the far wall
  const cu = ramp(f, B.find - 6, B.wide + 6);
  const fol = lookTo(add3(add3(add3(H, D, -lerp(3.6, 5.6, cu)), R, lerp(0.85, 1.4, cu)), up, lerp(2.4, 5.4, cu)), add3(add3(H, D, lerp(6.5, 9.5, cu)), up, lerp(-1.4, -5.2, cu)), lerp(44, 46, cu));
  // c) leaning over the edge beside him: over the wall, looking down at the bottom; a slow push while the jaws rise
  const push = ramp(f, B.antlion - 8, B.sand + 4);
  const lp0 = add3(add3(add3(H_END, FWD, 2.0), RGT, 1.3), up, 3.0);
  const lean = lookTo(add3(lp0, nrm3(sub3(JAW, lp0)), 5.0 * push), add3(JAW, up, 0.5 + 0.45 * JAWS.rise(f)), lerp(40, 30, push));
  // d) swung round in front of him, low over the pit wall: his face as he steps back, sand sliding past below
  const rx = add3(add3(add3(H_END, FWD, 3.2), RGT, 0.9), up, 0.5);
  const react = lookTo(rx, add3(add3(H, up, 0.85), FWD, 0.5), 40);
  // e) orbit to his right (camera moves to screen-left) past a weed blade -> shot 3
  const oa = -ramp(f, B.slide - 12, B.s3 + 4) * 1.15;          // rad around the hero (from the front toward his right)
  const off = rotY(sub3(rx, H_END), oa);
  const exit = lookTo(add3(add3(H_END, off), up, 0.25 * ramp(f, B.slide - 12, B.s3)), add3(H, up, 1.15), 38);
  let c = mixCam(rise, fol, ramp(f, B.s2 + 2, B.s2 + 34));
  c = mixCam(c, lean, ramp(f, B.edge - 2, B.bottom + 10));
  const sw = ramp(f, B.sand - 4, B.waiting + 12);
  if (sw > 0) {
    // swing round through a sideways look across the pit (the round rim sweeps by), never straight down at the sand
    const mid = nrm3(add3([-RGT[0], 0, -RGT[2]], up, -0.5));
    const dir = sw < 0.5 ? slerpDir(c.dir, mid, sw * 2) : slerpDir(mid, react.dir, (sw - 0.5) * 2);
    const pos = add3([lerp(c.pos[0], react.pos[0], sw), lerp(c.pos[1], react.pos[1], sw), lerp(c.pos[2], react.pos[2], sw)], up, 1.8 * Math.sin(Math.PI * sw));
    c = { pos, dir, fov: lerp(c.fov, react.fov, sw) };
  }
  c = mixCam(c, exit, ramp(f, B.slide - 14, B.slide - 13));
  return keep(c, 0.28);
};
export const CAM2 = asKeys(B.s2, cam2fn);
/** DOF focus: the hero, then the jaws, then the hero again */
export const focus2 = (f: number): V3 => {
  const h = add3(hero2Pos(f), up, 1.1), j = add3(JAW, up, 0.6);
  const w = ramp(f, B.because, B.bottom + 8) * (1 - ramp(f, B.sand - 2, B.waiting + 6));
  return [lerp(h[0], j[0], w), lerp(h[1], j[1], w), lerp(h[2], j[2], w)];
};
/** where the weed blade must stand so the orbit sweeps it across the lens (fills the frame ~B.s3 - 5 .. B.s3) */
export const blade2At = (): { pos: V3; face: V3 } => {
  const f = B.s3 - 2, c = CAM2.at(f), p = add3(c.pos, flat(c.dir), 0.55);
  return { pos: [p[0], yardHeight(p[0], p[2]), p[2]], face: flat(c.dir) };
};

// ================================================================ SHOT 3: the dew
/** leaf surface under (x, z), else the yard ground (the hero walks onto the leaf) */
export function surfY(x: number, z: number) {
  const b = leafPoint(0, 0), c = Math.cos(DEW.yaw), s = Math.sin(DEW.yaw);
  const dx = x - b[0], dz = z - b[2], lx = dx * c - dz * s, lz = dx * s + dz * c;
  const t = lz / DEW.L, hw = DEW.W * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t), 0.8)), 0.75);
  if (t > 0.01 && t < 0.99 && Math.abs(lx) < hw - 0.05) return leafPoint(lx, lz)[1];
  return yardHeight(x, z);
}
export const DROP = {
  local: DEW.dropLocal,
  R: DEW.R,
  center: ((): V3 => { const p = leafPoint(DEW.dropLocal[0], DEW.dropLocal[1]); return [p[0], p[1] + DEW.R * 0.62, p[2]]; })(),
};
const SUN3: V3 = [0.57, 0, 0.4];                                  // green mood sun, horizontal (for planning)
const KANG = Math.atan2(SUN3[2], SUN3[0]) + Math.PI / 2;          // kneel side: the sun on his right
const KD: V3 = [Math.cos(KANG), 0, Math.sin(KANG)];
export const KNEEL: V3 = (() => { const x = DROP.center[0] + KD[0] * 1.6, z = DROP.center[2] + KD[2] * 1.6; return [x, surfY(x, z), z]; })();
export const K_FWD: V3 = [-KD[0], 0, -KD[2]];
export const K_RGT: V3 = [-K_FWD[2], 0, K_FWD[0]];
const W3start = add3(KNEEL, K_FWD, -6.4);
const W3 = walk([W3start, add3(add3(KNEEL, K_FWD, -3.2), K_RGT, -0.5), add3(KNEEL, K_FWD, -0.05)], B.s3 - 26, B.dew + 4, surfY, 8, 16);
export const hero3Pos = (f: number): V3 => {
  const p = W3.pos(f), b = 0.32 * ramp(f, B.glue - 6, B.glue + 6);    // jerks back on his knees
  const x = p[0] - K_FWD[0] * b, z = p[2] - K_FWD[2] * b;
  return [x, surfY(x, z), z];
};
export const BEAT3 = {
  kneel0: B.dew - 2, kneel1: B.dew + 20,
  sip0: B.water - 4, sip1: B.careful + 8,
  lift0: B.water2 - 2,                                   // starts lifting his head: the drop clings to his fringe
  jerk: B.glue - 4,                                      // pulls back hard: the bridge snaps
};
/** kneeling upright, leaning back, hands up (kneelDrink's legs) */
const KNEEL_BACK: PoseDef = {
  ground: true, pelvis: [-4, 0, 0], spine: [-10, 0, 0], neck: [-6, 0, 0], head: [8, 0, 0],
  hipL: [-34, 0, 8], knL: 112, ftL: 42, hipR: [-34, 0, -8], knR: 112, ftR: 42,
  shL: [-30, 0, 18], elL: -70, haL: [0, 0, 0], shR: [-30, 0, -18], elR: -70, haR: [0, 0, 0],
};
export function hero3(f: number): HeroState {
  const t = f / 30;
  const kneel = ramp(f, BEAT3.kneel0, BEAT3.kneel1);
  const lift = ramp(f, BEAT3.lift0, BEAT3.jerk) * 0.3;
  const jerk = ramp(f, BEAT3.jerk, BEAT3.jerk + 7);
  const upright = clamp(lift + jerk);
  const pose: PoseInput = ["stand", walkLayer(W3, f), { pose: "kneelDrink", w: kneel }, { pose: KNEEL_BACK, w: upright * kneel }];
  const scared = ramp(f, BEAT3.jerk, BEAT3.jerk + 6);
  const expr: HeroState["expr"] = scared > 0 ? ["relieved", "scared", scared] : f > BEAT3.sip0 ? "relieved" : f > B.thirsty ? "curious" : "neutral";
  const d = f < BEAT3.kneel0 - 4 ? W3.dir(f) : K_FWD;
  const look: [number, number] = [0, f < BEAT3.kneel0 ? -6 : 0];
  return { pos: hero3Pos(f), yaw: youYaw(d), pose, expr, look, t };
}
/** the drop: sip dent while drinking, and the "glue" bridge to his fringe */
export function drop3(f: number, hair: V3, mouth: V3) {
  const sip = ramp(f, BEAT3.sip0, BEAT3.sip0 + 10) * (1 - ramp(f, BEAT3.lift0, BEAT3.lift0 + 8));
  const pull = ramp(f, BEAT3.lift0 - 2, BEAT3.lift0 + 6) * (1 - smooth(BEAT3.jerk + 3, BEAT3.jerk + 5, f));
  const wob = f > BEAT3.jerk + 5 ? Math.exp(-(f - BEAT3.jerk - 5) / 12) * Math.sin((f - BEAT3.jerk - 5) * 0.85) : 0;
  return { sip, sipAt: mouth, pull, pullAt: hair, wobble: 0.07 * wob };
}
/** a moss cushion past the drop (front-left of the hero): the camera turns and dives into it at the end */
export const MOSS3 = { center: ((): V3 => { const p = add3(add3(DROP.center, K_FWD, 3.6), K_RGT, -4.6); return [p[0], yardHeight(p[0], p[2]), p[2]]; })(), radius: 3.2 };
const MID3: V3 = (() => { const fc = add3(KNEEL, up, 0.72), d = DROP.center; return [lerp(fc[0], d[0], 0.42), lerp(fc[1], d[1], 0.5) + 0.05, lerp(fc[2], d[2], 0.42)]; })();
const cam3fn = (f: number): CamS => {
  const H = hero3Pos(f), Dw = W3.dir(Math.min(f, BEAT3.kneel0 - 8)), Lw: V3 = [Dw[2], 0, -Dw[0]];
  // a-c) one orbit round him: tracking on his left (backlit blades, enters fast from screen-right past the blade),
  //      over his shoulder as the drop comes into view, round to his right for the drinking profile (sun behind us)
  const sw = ramp(f, B.thirsty + 8, BEAT3.kneel1 + 4);
  const kick = 1.9 * Math.pow(1 - clamp((f - B.s3) / 15), 3);
  const phi = lerp(0, Math.PI - 0.3, sw);
  const offDir = nrm3(add3([Lw[0] * Math.cos(phi), 0, Lw[2] * Math.cos(phi)], Dw, -Math.sin(phi)));
  const rad = sw < 0.5 ? lerp(4.0, 3.3, sw * 2) : lerp(3.3, 5.8, (sw - 0.5) * 2);
  const hgt = sw < 0.5 ? lerp(1.2, 2.1, sw * 2) : lerp(2.1, 1.55, (sw - 0.5) * 2);
  const piv = [H[0], H[1] + 0.9, H[2]] as V3;
  const pivot: V3 = mixV(piv, MID3, ramp(f, BEAT3.kneel0 - 10, BEAT3.kneel1));
  const look0: V3 = sw < 0.5 ? mixV(add3(add3(H, Dw, 0.7), up, 0.95), add3(DROP.center, up, 0.15), smooth(0.25, 0.5, sw)) : mixV(add3(DROP.center, up, 0.15), MID3, (sw - 0.5) * 2);
  let pos = add3(add3(add3(pivot, offDir, rad), up, hgt - 0.9), Dw, -kick);
  const orbit = lookTo(pos, add3(look0, Dw, -kick * 0.6), lerp(40, 36, sw));
  // d) "but be careful ... this size": push in on his head at the water (the glue bridge)
  const push = ramp(f, B.but - 8, B.sticks + 2);
  const bridge: V3 = add3(MID3, up, 0.12);
  const Dk = W3.dir(BEAT3.kneel0 - 8), Lk: V3 = [Dk[2], 0, -Dk[0]], ph1 = Math.PI - 0.3;
  const endDir = nrm3(add3([Lk[0] * Math.cos(ph1), 0, Lk[2] * Math.cos(ph1)], Dk, -Math.sin(ph1)));
  const cp = add3(add3(MID3, endDir, lerp(5.8, 3.3, push)), up, lerp(0.65, 0.35, push));
  const close = lookTo(cp, mixV(MID3, bridge, push), lerp(36, 33, push));
  // e) round the drop to its far side: he is seen through it ("if you fall in, you can't get out")
  const oa = ramp(f, B.glue + 6, B.get - 4);
  const psi = lerp(0.35, 1.38, oa), ro = lerp(3.2, 4.9, oa);
  const op = add3(add3(add3(DROP.center, K_RGT, Math.cos(psi) * ro), K_FWD, Math.sin(psi) * ro), up, lerp(0.45, 0.5, oa));
  const thru = lookTo(op, add3(add3(DROP.center, up, 0.1), K_FWD, -0.7 * oa), lerp(34, 33, oa));
  // f) turn to the moss on the right and dive in -> shots45
  const dv = ramp(f, B.get - 6, B.end + 1);
  const fromOp = CAM3_OP_END();
  const hz = flat(sub3(MOSS3.center, fromOp));
  const endPos = add3(add3(MOSS3.center, hz, -1.0), up, 3.3);
  const dpos = mixV(fromOp, endPos, Math.pow(ramp(f, B.get - 4, B.end + 1), 1.15));
  const lookM = add3(add3(MOSS3.center, hz, 2.5), up, 2.5);
  const dive = lookTo(dpos, mixV(add3(add3(DROP.center, up, 0.1), K_FWD, -0.7), lookM, ramp(dv, 0, 0.5)), lerp(33, 42, dv));
  let c = orbit;
  c = mixCam(c, close, ramp(f, B.whole, B.whole + 1));
  c = mixCam(c, thru, ramp(f, B.glue + 2, B.glue + 14));
  c = mixCam(c, dive, ramp(f, B.get - 8, B.get - 7));
  return keep(c, 0.3);
};
const mixV = (a: V3, b: V3, w: number): V3 => [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)];
const CAM3_OP_END = (): V3 => {
  const psi = 1.38, ro = 4.9;
  return add3(add3(add3(DROP.center, K_RGT, Math.cos(psi) * ro), K_FWD, Math.sin(psi) * ro), up, 0.5);
};
export const CAM3 = asKeys(B.s3, cam3fn);
export const focus3 = (f: number): V3 => {
  const h = add3(hero3Pos(f), up, f < BEAT3.kneel0 ? 1.2 : 0.75);
  const toDrop = ramp(f, B.thirsty + 20, B.dew) * (1 - ramp(f, B.dew, BEAT3.kneel1));
  let p = mixV(h, DROP.center, toDrop * 0.7);
  p = mixV(p, MID3, ramp(f, B.dew, BEAT3.kneel1));
  p = mixV(p, DROP.center, ramp(f, B.glue + 4, B.fall));
  return mixV(p, add3(MOSS3.center, up, 2.8), ramp(f, B.get - 4, B.end - 4));
};
/** where the blade that opens shot 3 stands (the camera tracks past it: fills the frame on the first frames) */
export const blade3At = (): { pos: V3; face: V3 } => {
  const f = B.s3, c = CAM3.at(f), p = add3(c.pos, flat(c.dir), 0.55);
  return { pos: [p[0], yardHeight(p[0], p[2]), p[2]], face: flat(c.dir) };
};
export { headOf };
