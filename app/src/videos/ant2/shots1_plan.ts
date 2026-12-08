// Shot 1 v2 plan (pure math, no scene; owned by shots1.tsx). One continuous camera over [0, SEG.rain):
//   0 .. f1     side-on by the curb next to the parked car: he looks at his hands, shrinks 350x, the camera descends
//               with him; the coin standing in the curb joint and the bottle cap stay the same and swell (surprise ->
//               delight)
//   ant         an ant of his size walks up the joint and sniffs his hand with its antennae (gasp -> laugh)
//   front       "five millimeters": front-low, looking up; the coin is a wall behind him, the cap a pool beside it
//   walk        "seven hours": he walks along the joint, an ant column overtakes him, shadows sweep round (time-lapse);
//               he stops and wipes his brow - he has gone half a coin
//   stomp       a dog-walker (x350) comes to the curb to cross: her sneaker slams down beside him; he waves and shouts
//   tilt        up her leg to her face (on her phone, oblivious); back down to the dog standing at her side
//   dog         ears up on "high", head tilt, nose down to him on "dog whistle", he flinches; the leash tugs it away
//   sky         tilt up to the grey sky (hand-off to shots23)
import type { CamState, Kick } from "../../engine/camera";
import { glide } from "../../engine/camera";
import type { PoseDef, PoseLayer } from "../../cast/rig";
import { WALK } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { youHand, youPoint } from "../../cast/You";
import { yardHeight } from "../../world/terrain";
import { MOODS, sunAt } from "../../world/moods";
import type { Mood } from "../../world/moods";
import { add3, clamp, lerp, lerp3, lerpLog, nrm3, sub3, V3 } from "../../world/util";
import { SEG, T } from "./timeline";
import { DogPose, dogHead, dogNose, neckPitchFor } from "./shots1_dog";

const at = T.at;
const D2R = Math.PI / 180;
export const ramp = (f: number, a: number, b: number) => glide((f - a) / Math.max(1, b - a));
const g = (x: number, z: number): V3 => [x, yardHeight(x, z), z];
/** value from keys [frame, glide length, value]: each key glides from the running value */
export function keyed(f: number, keys: [number, number, number][]) {
  let v = keys[0][2];
  for (let i = 1; i < keys.length; i++) { const [kf, d, x] = keys[i]; if (f < kf) break; v = lerp(v, x, glide((f - kf) / d)); }
  return v;
}

// ================================================================ beats (absolute frames, word-anchored)
export const B = {
  fs: at("were") - 3,             // shrink starts (visible on "size")
  f1: at("ant") + 14,             // ant size
  antIn: at("an") - 2,            // the ant comes up the joint
  antStop: at("ant") + 26,        // it stops at his hand
  touch: at("ant") + 30,          // antennae touch the hand: gasp
  laugh: at("at") - 4,            // he laughs
  front: at("at") + 2,            // camera to the front-low view ("five millimeters")
  antGo: at("millimeters") - 2,   // the ant turns away
  tall: at("tall") - 4,           // he looks up at the coin
  walk: at("walking") - 6,        // starts walking
  sweep0: at("hundred") - 4,      // time-lapse: shadows sweep
  sweep1: at("seven") + 6,
  stop: at("hours") - 6,          // stops
  wipe: at("hours"),              // wipes his brow
  stomp: at("hours>") + 4,        // the sneaker slams down beside him
  scream: at("scream") - 4,       // waves + shouts
  tilt: at("nobody") - 4,         // tilt up her leg
  down: at("because") - 4,        // back down: the dog at her side
  ears: at("high") - 4,           // ears prick up
  cock: at("sounds") - 8,         // head tilt
  sniff: at("dog") - 12,          // nose comes down to him
  flinch: at("dog") + 1,
  tug: at("whistle") - 2,         // the leash tugs the dog away
  sky: at("whistle") - 6,         // tilt up to the sky
  end: SEG.rain,
};

// ================================================================ the set (by the curb joint, the parked car's wheel behind)
/** the coin standing in the curb/slab joint (x = -198), face toward +x: the wall */
export const COIN = { at: g(-198.1, 60.2), yaw: Math.PI / 2 + 0.12, lean: 0.07, sink: 2.2 };
/** the bottle cap (upside down: a pool) on the curb top, behind the coin */
export const CAP: [number, number] = [-206.5, 52.5];
/** where he shrinks (2.6 AU in front of the coin) and where his walk ends ("half a coin" later) */
export const H0: V3 = g(-195.4, 61.2);
export const H1: V3 = g(-195.4, 57.4);

// ================================================================ the shrink
const K0 = 350, HK = 1.75 / 1.73;
const shrinkU = (f: number) => glide((f - B.fs) / (B.f1 - B.fs));
export const kAt = (f: number) => lerpLog(K0, 1, shrinkU(f));
export const nearAt = (f: number) => clamp(0.012 * kAt(f), 0.008, 6);

// ================================================================ the hero
const WALK_V = 0.05;                                       // AU per frame
const walkS = (() => {
  const n = B.end + 2, s = new Float64Array(n), L = Math.hypot(H1[0] - H0[0], H1[2] - H0[2]);
  for (let i = 1; i < n; i++) {
    const f = i, left = L - s[i - 1];
    const v = WALK_V * ramp(f, B.walk, B.walk + 12);
    s[i] = Math.min(L, s[i - 1] + Math.min(v, Math.sqrt(2 * 0.0011 * Math.max(0, left))));
  }
  return s;
})();
const sAt = (f: number) => { const x = clamp(f, 0, walkS.length - 2), i = Math.floor(x); return lerp(walkS[i], walkS[i + 1], x - i); };
const heroPos = (f: number): V3 => { const L = Math.hypot(H1[0] - H0[0], H1[2] - H0[2]), p = lerp3(H0, H1, sAt(f) / L); return g(p[0], p[2]); };
export const ARRIVE = (() => { for (let f = B.walk; f < B.end; f++) if (sAt(f) >= Math.hypot(H1[0] - H0[0], H1[2] - H0[2]) - 0.003) return f; return B.end; })();

/** "looking at his hands": both palms up in front of the chest, head down */
const HANDS: PoseDef = {
  spine: [4, 0, 0], neck: [12, 0, 0], head: [16, 0, 0],
  ikL: { hand: [0.11, 1.06, 0.3], pole: [0.6, 0.7, -0.3], rot: [-10, 70, 70] },
  ikR: { hand: [-0.11, 1.08, 0.31], pole: [-0.6, 0.7, -0.3], rot: [-10, -70, -70] },
};
/** left hand (the camera side) held out to the ant (palm down, low) */
const OFFER: PoseDef = { spine: [8, 0, 0], neck: [6, 0, 0], head: [10, 0, 0], ikL: { hand: [0.12, 0.8, 0.42], pole: [0.7, 0.4, -0.3], rot: [-70, 0, 0] } };
/** wiping the brow with the right forearm */
const WIPE = (u: number): PoseDef => ({
  spine: [6, 0, 0], neck: [-4, 0, 0], head: [-8, 6, 0], shL: [3, 0, 10], elL: -12,
  ikR: { hand: [0.06 - 0.2 * u, 0.6, 0.2], pole: [-0.6, 0.1, -0.1], space: "chest", rot: [-20, -80, -60] },
});
export type HeroState = { pos: V3; rotY: number; k: number; pose: PoseLayer[]; t: number; expr: ExprName | [ExprName, ExprName, number]; look: [number, number, number?]; reachR?: { hand: V3; pole?: V3 } };
type EK = [number, number, ExprName];
const EXPR: EK[] = [
  [0, 1, "curious"], [B.fs + 6, 5, "gasp"], [B.fs + 24, 10, "wonder"], [B.f1 - 2, 8, "laugh"],
  [B.antStop - 8, 6, "curious"], [B.touch, 3, "gasp"], [B.laugh, 6, "laugh"], [B.tall - 6, 8, "wonder"],
  [B.walk + 4, 10, "determined"], [B.sweep1 - 18, 14, "sad"], [B.wipe + 10, 8, "relieved"],
  [B.stomp + 1, 3, "scared"], [B.scream - 4, 6, "shout"], [B.down - 2, 10, "scared"], [B.ears + 6, 8, "wonder"],
  [B.sniff, 8, "ohno"], [B.flinch, 3, "scared"], [B.tug + 6, 8, "gasp"],
];
const exprAt = (f: number): HeroState["expr"] => {
  let cur = EXPR[0][2];
  for (let i = 1; i < EXPR.length; i++) {
    const [kf, d, e] = EXPR[i];
    if (f < kf) break;
    const u = clamp((f - kf) / d);
    if (u < 1) return [cur, e, glide(u)];
    cur = e;
  }
  return cur;
};
/** body heading keys (deg, You rotationY: 0 = facing +z) */
const YAW: [number, number, number][] = [
  [0, 1, 0], [B.front + 4, 22, 84], [B.walk - 2, 14, 180], [B.scream - 6, 16, 196], [B.down, 20, 168],
];

export function heroAt(f: number): HeroState {
  const t = f / 30, k = kAt(f), pos = heroPos(f);
  const rotY = keyed(f, YAW);
  const walking = clamp((sAt(f + 0.5) - sAt(f - 0.5)) / WALK_V);
  const pose: PoseLayer[] = ["stand"];
  let look: [number, number, number?] = [0, 0];
  let reachR: HeroState["reachR"];
  // looking at his hands, then the gasp while the world swells, then amazed looking up/around
  const hands = 1 - ramp(f, B.fs + 4, B.fs + 12);
  if (hands > 0) pose.push({ pose: HANDS, w: hands });
  const gasp = ramp(f, B.fs + 4, B.fs + 10) * (1 - ramp(f, B.fs + 22, B.fs + 32));
  if (gasp > 0) pose.push({ pose: "gasp", w: gasp });
  const amaze = ramp(f, B.fs + 24, B.fs + 34) * (1 - ramp(f, B.antStop - 16, B.antStop - 6));
  if (amaze > 0) { pose.push({ pose: "amazed", w: amaze }); look = [amaze * lerp(-30, 30, ramp(f, B.fs + 26, B.f1 + 4)), amaze * 10]; }
  // the ant: hand out, gasp on the touch, then laugh
  const offer = ramp(f, B.antStop - 14, B.antStop - 2) * (1 - ramp(f, B.touch + 1, B.touch + 6));
  if (offer > 0) { pose.push({ pose: OFFER, w: offer }); look = [lerp(look[0], -14, offer), lerp(look[1], -22, offer)]; }
  const jolt = ramp(f, B.touch, B.touch + 3) * (1 - ramp(f, B.laugh - 2, B.laugh + 4));
  if (jolt > 0) pose.push({ pose: "gasp", w: jolt * 0.8 });
  const lau = ramp(f, B.laugh - 2, B.laugh + 6) * (1 - ramp(f, B.tall - 8, B.tall + 2));
  if (lau > 0) { pose.push({ pose: "laugh", w: lau, t: (f - B.laugh) / 30 }); look = [lerp(look[0], -10, lau), lerp(look[1], 4, lau)]; }
  // "five millimeters tall": looks up at the coin wall beside him
  const up = ramp(f, B.tall - 6, B.tall + 6) * (1 - ramp(f, B.walk - 8, B.walk + 2));
  if (up > 0) { pose.push({ pose: "amazed", w: up * 0.85 }); look = [lerp(look[0], 55, up), lerp(look[1], 18, up)]; }
  // the walk (feet planted: cycle time from the distance)
  if (walking > 0.01 || (f > B.walk && f < ARRIVE + 4)) pose.push({ pose: "walk", w: walking, t: sAt(f) / (WALK.speed * HK) });
  // tired: wipes his brow
  const wp = ramp(f, B.wipe - 2, B.wipe + 6) * (1 - ramp(f, B.stomp - 2, B.stomp + 3));
  if (wp > 0) { pose.push({ pose: WIPE(ramp(f, B.wipe + 2, B.wipe + 14)), w: wp, mask: "upper" }); look = [lerp(look[0], 0, wp), lerp(look[1], -6, wp)]; }
  // the stomp: flinch, then waves and shouts up at the giant, arms stay up until the camera comes down
  const fl = ramp(f, B.stomp, B.stomp + 3) * (1 - ramp(f, B.scream - 6, B.scream + 2));
  if (fl > 0) pose.push({ pose: "flinch", w: fl });
  const wv = ramp(f, B.scream - 4, B.scream + 4) * (1 - ramp(f, B.down - 8, B.down + 6));
  if (wv > 0) { pose.push({ pose: "waveShout", w: wv, t: (f - B.scream) / 30 }); look = [lerp(look[0], 0, wv), lerp(look[1], 22, wv)]; }
  // the dog's head comes: looks up at it, then "oh no" as the nose comes down, flinch back, relief after the tug
  const lu = ramp(f, B.down + 4, B.down + 16) * (1 - ramp(f, B.sniff, B.sniff + 6));
  if (lu > 0) { pose.push({ pose: "lookUp", w: lu * 0.8 }); look = [lerp(look[0], -20, lu), lerp(look[1], 20, lu)]; }
  const oh = ramp(f, B.sniff, B.sniff + 6) * (1 - ramp(f, B.flinch - 1, B.flinch + 3));
  if (oh > 0) { pose.push({ pose: "ohNo", w: oh }); look = [lerp(look[0], -15, oh), lerp(look[1], 12, oh)]; }
  const fb = ramp(f, B.flinch - 1, B.flinch + 3) * (1 - ramp(f, B.tug + 6, B.tug + 16));
  if (fb > 0) { pose.push({ pose: "stepBack", w: fb * 0.9 }); look = [lerp(look[0], 10, fb), lerp(look[1], 14, fb)]; }
  const rel = ramp(f, B.tug + 6, B.tug + 14);
  if (rel > 0) { pose.push({ pose: "lookUp", w: rel * 0.7 }); look = [lerp(look[0], -10, rel), lerp(look[1], 26, rel)]; }
  return { pos, rotY, k, pose, t, expr: exprAt(f), look, reachR };
}
/** the hero's chest / head (world) */
export const heroChest = (f: number): V3 => { const h = heroAt(f); return [h.pos[0], h.pos[1] + 1.05 * h.k * HK, h.pos[2]]; };
export const heroHand = (f: number): V3 => { const h = heroAt(f); return youHand({ pose: h.pose, t: h.t, look: h.look, position: h.pos, rotationY: h.rotY, scale: h.k * HK }, 1).toArray() as V3; };

// ================================================================ the ant (comes up the joint, sniffs his hand, leaves)
const ANT_PATH: V3[] = [g(-195.5, 74), g(-195.6, 68), g(-195.3, 63.2)];
const ANT_OUT: V3[] = [g(-195.3, 63.2), g(-193.8, 64.6), g(-191.5, 70), g(-190, 80)];
const ANT_V = 3.2 / 30;                       // AU per frame (an ant is quicker than him)
const plen = (P: V3[]) => P.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - P[i][0], p[2] - P[i][2]), 0);
const along = (P: V3[], s: number): { p: V3; yaw: number } => {
  let acc = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (s <= acc + L || i === P.length - 1) {
      const u = clamp((s - acc) / L, 0, 1.5), p = lerp3(a, b, u);
      return { p: g(p[0], p[2]), yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) / D2R };
    }
    acc += L;
  }
  return { p: P[0], yaw: 0 };
};
export type AntState = { pos: V3; rotY: number; t: number; speed: number; sniff?: V3; visible: boolean };
export function antAt(f: number): AntState {
  const L1 = plen(ANT_PATH), t0 = B.antStop - Math.round(L1 / ANT_V);
  if (f < B.antGo) {
    const s = clamp((f - t0) * ANT_V, -40, L1);
    const q = along(ANT_PATH, s);
    const moving = f < B.antStop;
    return { pos: q.p, rotY: q.yaw, t: f / 30, speed: moving ? ANT_V * 30 : 0, sniff: !moving || f > B.antStop - 6 ? heroHand(f) : undefined, visible: f > t0 - 60 };
  }
  // turns and walks off up the joint
  const s = (f - B.antGo) * ANT_V * 0.9;
  const q = along(ANT_OUT, s);
  return { pos: q.p, rotY: q.yaw, t: f / 30, speed: ANT_V * 27, visible: f < B.walk + 30 };
}
/** the ant column that overtakes him during the walk (on the curb top beyond the joint), lead ant arc length */
export const COLUMN: V3[] = [g(-196.7, 80), g(-196.7, 40), g(-196.4, 10), g(-195.6, -20)];
/** column speed (AU/s, quicker than him: time-lapse) and the lead ant's arc-length offset (passes him ~B.sweep0 + 6) */
export const COLUMN_V = 6;
export const COLUMN_S0 = 19 - COLUMN_V * ((B.sweep0 + 6) / 30);
export const columnLead = (f: number) => COLUMN_S0 + COLUMN_V * (f / 30);

// ================================================================ the giant dog-walker (x350): comes along the sidewalk
export const GK = 350 * 0.98;                   // walker preset height 0.98
const GRATE = 0.24;                             // slow motion (ant time)
/** she walks toward -z (toward him and the camera) and stops ~0.8 m behind him (the dog has run ahead); reads her
 *  phone. Her left sneaker slams down at B.stomp. */
const GYAW = 180;                               // rotationY (deg): facing -z
const LEFT_FOOT: V3 = g(-92, 330);             // left sole point (under the ankle) where the sneaker lands
const GT_STOMP = 0.25;                          // walk-cycle time at the stomp (left heel strike)
const FOOT_LOCAL: V3 = [0, -0.08, 0.04];
const gPose = (tc: number, walk: number): PoseLayer[] => ["stand", { pose: "walk", w: walk, t: tc }];
const G_HANDS = {
  reachL: { hand: [0.3, 0.84, 0.16] as V3, pole: [0.9, 0.6, -0.3] as V3 },                       // the leash (dog on her left)
  reachR: { hand: [-0.05, 1.12, 0.3] as V3, pole: [-0.8, 0.6, -0.4] as V3, rot: [-60, 0, 0] as V3 },   // the phone
  look: [-4, -24, 0] as [number, number, number],
};
const G_REF = youPoint({ pose: gPose(GT_STOMP, 1), t: GT_STOMP, rotationY: GYAW, scale: GK, ...G_HANDS, position: [0, 0, 0] }, "ftL", FOOT_LOCAL);
/** her placement (cast Placed) at frame f: walking until the stomp, then settling to stand with the left foot kept
 *  planted; left hand on the leash, right hand holds the phone, head down to it */
export function walkerPlaced(f: number) {
  const pre = (Math.min(0, f - B.stomp) / 30) * GRATE;
  const tc = GT_STOMP + pre, walk = 1 - ramp(f, B.stomp + 4, B.stomp + 44);
  const base = { pose: gPose(tc, walk), t: tc, rotationY: GYAW, scale: GK, ...G_HANDS };
  if (f <= B.stomp) {
    const D = WALK.speed * GK * pre;            // <= 0: still coming (from +z)
    return { ...base, position: [LEFT_FOOT[0] - G_REF.x, LEFT_FOOT[1], LEFT_FOOT[2] - G_REF.z - D] as V3 };
  }
  const p = youPoint({ ...base, position: [0, 0, 0] }, "ftL", FOOT_LOCAL);
  return { ...base, position: [LEFT_FOOT[0] - p.x, LEFT_FOOT[1], LEFT_FOOT[2] - p.z] as V3 };
}
export const GIANT_ON = B.walk + 10;
export const KICKS: Kick[] = [[B.stomp, 3.6], [B.stomp + 2, 1.0]];

// ================================================================ the dog (trots in on her left, faces him, sniffs)
const DK = 350 * 0.95;
const DOG_ROT = 180;                                  // facing -z: toward him and the camera
const DOG_NECK = 58;                                  // neck pitch of the sniff (nose down-forward)
/** the sniff point: the nose comes down just above and behind him (the face looms over him, never touching) */
const SNIFF_AT: V3 = add3(H1, [-0.6, 16, 13]);
const DOG_BASE = (pos: V3): DogPose => ({ pos, rotY: DOG_ROT, K: DK, t: 0, speed: 0, neckPitch: DOG_NECK });
/** front lowered (deg) so the nose comes down to height y with the sniff neck */
const bodyPitchFor = (p: DogPose, y: number) => { let lo = 0, hi = 40; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (dogNose({ ...p, bodyPitch: m })[1] > y) lo = m; else hi = m; } return (lo + hi) / 2; };
const DOG_BODY = bodyPitchFor(DOG_BASE([0, H1[1], 0]), SNIFF_AT[1]);
/** where it stands to sniff (solved), and where it waits (further back) */
const DOG_POS: V3 = (() => { const n = dogNose({ ...DOG_BASE([0, H1[1], 0]), bodyPitch: DOG_BODY }); return [SNIFF_AT[0] - n[0], H1[1], SNIFF_AT[2] - n[2]]; })();
const DOG_DIR: V3 = [0, 0, -1];
const STEP = 170, DOG_ARRIVE = B.down + 24, DOG_TROT = 330;
export function dogAt(f: number): DogPose & { taut: number } {
  // trots in from behind her (slow motion), waits a step back, steps in for the sniff
  const arr = ramp(f, DOG_ARRIVE - 80, DOG_ARRIVE);
  const inn = ramp(f, B.sniff - 18, B.flinch - 1);
  let pos = add3(DOG_POS, DOG_DIR, -STEP * (1 - inn) - DOG_TROT * (1 - arr));
  const sn = ramp(f, B.sniff - 12, B.flinch - 1) * (1 - ramp(f, B.tug, B.tug + 7));
  const cock = ramp(f, B.cock, B.cock + 8) * (1 - ramp(f, B.sniff, B.sniff + 8));
  const ears = ramp(f, B.ears, B.ears + 5) * (1 - 0.5 * ramp(f, B.tug, B.tug + 10));
  const look = ramp(f, DOG_ARRIVE - 10, DOG_ARRIVE + 14);  // looks down at him
  const tug = ramp(f, B.tug, B.tug + 6);
  const neckYaw = lerp(-6 * Math.sin(f / 9), 0, look) * (1 - tug) + tug * 20;
  const neckPitch = lerp(lerp(-4, 52, look), DOG_NECK, sn) * (1 - tug) + tug * -18;
  const headRoll = 22 * cock - 6 * ramp(f, B.cock + 12, B.cock + 20) * (1 - ramp(f, B.sniff, B.sniff + 6));
  // the tug: pulled back toward her, turning
  const turn = ramp(f, B.tug + 1, B.tug + 30);
  pos = add3(pos, [12 * turn, 0, 150 * turn]);
  const moving = (arr > 0.01 && arr < 0.99) || (inn > 0.02 && inn < 0.98) || (turn > 0.02 && turn < 0.98);
  return { ...DOG_BASE(pos), t: f / 30, rotY: DOG_ROT + 35 * turn, bodyPitch: lerp(7 * look, DOG_BODY, sn) * (1 - tug), neckYaw, neckPitch, headRoll, ears, speed: moving ? 0.4 : 0, wag: 0.6, idle: 1 - sn, taut: tug };
}
export const dogNoseAt = (f: number) => dogNose(dogAt(f));
export const dogHeadAt = (f: number) => dogHead(dogAt(f));

// ================================================================ light: the time-lapse sweeps the sun round
export function moodAt(f: number): Mood {
  const u = ramp(f, B.sweep0, B.sweep1);
  const w = Math.sin(Math.PI * u);
  const az = lerp(60, 300, u), el = 24 - 8 * w;                   // low sun: long shadows swinging round
  return { ...MOODS.street, sunDir: sunAt(az, el), sunI: MOODS.street.sunI * (1 + 0.9 * w), hemiI: MOODS.street.hemiI * (1 - 0.35 * w) };
}

// ================================================================ camera: an orbit rig around a moving target
/** az: where the camera sits around the target (deg, 0 = +z, 90 = +x); el: elevation (deg); d: distance; h: target
 *  height above his feet; d and h in hero metres (x the shrink scale k); fov deg; px/pz: target shift (AU, world) */
export type Rig = { az: number; el: number; d: number; h: number; fov: number; px: number; pz: number };
const R0: Rig = { az: 90, el: 6, d: 3.5, h: 0.92, fov: 38, px: 0, pz: 0 };
const RIG_KEYS: [number, number, Partial<Rig>][] = [
  [0, 1, R0],
  [2, B.fs + 4, { az: 84, d: 3.0, el: 4 }],                                   // slow push from frame 0
  [B.fs + 8, 40, { az: 72, el: 2, d: 2.7, h: 0.88, fov: 42 }],                // descends with him (k scales d / h)
  [B.f1 - 4, 30, { az: 90, el: 4, d: 6.4, h: 0.8, fov: 48, pz: 1.25 }],      // side two-shot: the ant comes up the joint
  [B.front, 30, { az: 98, el: -15, d: 3.1, h: 1.15, fov: 50, pz: 0 }],       // front-low: the coin wall behind him
  [B.tall - 4, 28, { az: 106, el: -19, d: 3.0, h: 1.3, fov: 52 }],
  [B.walk - 4, 34, { az: 150, el: 4, d: 3.6, h: 0.85, fov: 44, pz: 0 }],     // side-front of the walk
  [B.sweep0 + 10, 50, { az: 120, el: 6, d: 4.4, h: 0.9, fov: 44 }],
  [B.stop - 8, 22, { az: 160, el: 6, d: 3.0, h: 0.95, fov: 42 }],            // front: he wipes his brow
];
const RIG_FULL = (() => { let cur = R0; return RIG_KEYS.map(([f, d, r]) => { cur = { ...cur, ...r }; return [f, d, cur] as [number, number, Rig]; }); })();
const mixRig = (a: Rig, b: Rig, t: number): Rig => ({ az: lerp(a.az, b.az, t), el: lerp(a.el, b.el, t), d: lerp(a.d, b.d, t), h: lerp(a.h, b.h, t), fov: lerp(a.fov, b.fov, t), px: lerp(a.px, b.px, t), pz: lerp(a.pz, b.pz, t) });
function rigAt(f: number): Rig {
  let cur = RIG_FULL[0][2];
  for (let i = 1; i < RIG_FULL.length; i++) { const [kf, d, r] = RIG_FULL[i]; if (f < kf) break; cur = mixRig(cur, r, glide((f - kf) / d)); }
  return cur;
}
const aimAt = (s: CamState, target: V3, w: number): CamState => {
  if (w <= 0) return s;
  const d0 = nrm3(sub3(s.look, s.pos)), d1 = nrm3(sub3(target, s.pos)), d = nrm3(lerp3(d0, d1, w));
  const dist = lerp(Math.hypot(...sub3(s.look, s.pos)), Math.hypot(...sub3(target, s.pos)), w);
  return { ...s, look: add3(s.pos, d, dist) };
};
/** the leg the camera tilts up: her right leg (planted) at height h (AU) */
const legPoint = (h: number): V3 => {
  const w = walkerPlaced(B.tilt + 10);
  const pts = (["ftL", "knL", "hipL"] as const).map((bn) => youPoint(w, bn, [0, 0, 0]).toArray() as V3);
  pts.push(youPoint(w, "head", [0, 0.16, 0.12]).toArray() as V3);
  const ys = pts.map((p) => p[1]);
  if (h <= ys[0]) return pts[0];
  for (let i = 1; i < pts.length; i++) if (h <= ys[i]) return lerp3(pts[i - 1], pts[i], (h - ys[i - 1]) / (ys[i] - ys[i - 1]));
  return pts[pts.length - 1];
};
export const GIANT_FACE = (): V3 => legPoint(1e9);
export const TILT = {
  w: (f: number) => ramp(f, B.tilt, B.tilt + 14) * (1 - ramp(f, B.down, B.down + 22)),
  h: (f: number) => lerp(30, 640, ramp(f, B.tilt + 2, B.down - 4) ** 1.15),
};
/** world-space camera keys after the walk (each glides from the running state): [frame, glide, pos, look, fov] */
const rel = (d: V3) => add3(H1, d);
type WKey = [number, number, (f: number) => V3, (f: number) => V3, number];
/** a look point from `pos` along the horizontal bearing of `target`, pitched up by `el` degrees */
const aimEl = (pos: V3, target: V3, el: number): V3 => {
  const az = Math.atan2(target[0] - pos[0], target[2] - pos[2]), e = el * D2R;
  return add3(pos, [Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)], 12);
};
const WKEYS: WKey[] = [
  [B.stop - 10, 24, () => rel([0.9, 0.75, -3.3]), () => rel([0, 1.0, 0]), 44],                    // front: wipes his brow
  [B.stomp - 30, 34, () => rel([0.7, 0.4, -5.4]), () => rel([1.5, 3.2, 12]), 54],                 // low: her sneaker comes down behind him
  [B.scream - 2, 28, () => rel([-0.4, 0.3, -4.6]), () => rel([2.5, 4.8, 14]), 58],                // he shouts up at her
  [B.tilt, 30, () => rel([-0.9, 0.6, -7.0]), (f) => legPoint(TILT.h(f)), 60],                     // up her leg to her face
  [B.down, 36, () => rel([1.0, 1.0, -22]), (f) => aimEl(rel([1.0, 1.0, -22]), dogHeadAt(f), 24), 62],   // down + back: the dog comes, looks down at him
  [B.sniff - 10, 26, () => rel([0.6, 0.8, -14]), (f) => aimEl(rel([0.6, 0.8, -14]), dogHeadAt(f), 27), 64], // its face comes down over him; he cringes
];
const SKYW = (f: number) => ramp(f, B.sky, B.end - 6);

const _cache = new Map<number, CamState>();
export function camAt(f: number): CamState {
  const hit = _cache.get(f);
  if (hit) return hit;
  const r = rigAt(f), k = Math.max(1, kAt(f) * HK);
  const P = heroPos(f), T0 = add3(P, [r.px, r.h * k, r.pz]);
  const a = r.az * D2R, e = r.el * D2R;
  const dir: V3 = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  let pos = add3(T0, dir, r.d * k);
  const gy = yardHeight(pos[0], pos[2]) + 0.22 * Math.min(k, 40);
  if (pos[1] < gy) pos = [pos[0], gy, pos[2]];
  let s: CamState = { pos, look: T0, fov: r.fov, roll: 0 };
  for (const [kf, d, kp, kl, fov] of WKEYS) {
    if (f < kf) break;
    const u = glide((f - kf) / d);
    s = { pos: lerp3(s.pos, kp(f), u), look: lerp3(s.look, kl(f), u), fov: lerp(s.fov, fov, u), roll: 0 };
  }
  // the end: tilt up into the grey sky (over the road, away from her)
  const sw = SKYW(f);
  // (nearly straight up, a little toward +z/+x: clear of the parked car (-x, up to ~73 deg) and of her head (~65 deg))
  if (sw > 0) s = aimAt({ ...s, pos: add3(s.pos, [0, 0.8 * sw, 0]), fov: lerp(s.fov, 36, sw) }, add3(s.pos, [9, 500, 15]), sw);
  if (_cache.size > 3000) _cache.clear();
  _cache.set(f, s);
  return s;
}

// ================================================================ focus, blur, shadows
export function focusAt(f: number): V3 {
  let p = heroChest(f);
  const tw = TILT.w(f);
  if (tw > 0) p = lerp3(p, legPoint(TILT.h(f)), tw);
  const sw = SKYW(f);
  if (sw > 0) p = lerp3(p, add3(camAt(f).pos, [10, 200, 20]), sw);
  return p;
}
/** lens blur cInf: moderate during the shrink (the car / curb must read), macro at ant size, softer on the giant */
export const blurAt = (f: number) => {
  const u = shrinkU(f);
  let b = lerp(3, 7, u) + 5 * ramp(f, B.f1, B.f1 + 20);
  b = lerp(b, 7, TILT.w(f));
  b = lerp(b, 9, ramp(f, B.stomp, B.stomp + 20) * (1 - TILT.w(f)));
  b = lerp(b, 3, SKYW(f));
  return b;
};
export const shadowAt = (f: number): { target: V3; size: number } => {
  const w = ramp(f, B.stomp - 30, B.stomp - 6);
  const h = heroPos(f);
  if (w <= 0) return { target: h, size: 22 };
  return { target: lerp3(h, add3(h, [60, 0, 40]), w), size: lerp(22, 170, w) };
};
export { GRATE };
