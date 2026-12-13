// What If 08 "Infinite Luck" (agent B): the test day, frames 250-591 (s3 test, s4 smiley, s5 A+): the classroom of
// world/sleep/classroom.tsx on a sunny morning, re-used as is. One scene function of the frame: the same people and props in
// every shot of the three segments, only the cameras differ (so the replay for the turn is the same scene).
//   hero    (seat "hero", centre desk): worried -> the sly idea -> fills 12 bubbles to a smiley (404-446) -> holds back laughter
//           (hand over mouth) -> the A+ lands in front of him, mouth open.
//   friend  (seat "backR", a row behind on the right, out of focus): writes hard; in s5 his sheet carries a red F and at ~512
//           he drops his head on his arms. Silent, no emphasis. His small orange backpack stands on the floor beside his chair
//           (a backpack on a seated back would sink into the chair).
//   others  muted classmates writing; the teacher at her desk at the back until s5, then she walks to the hero's desk.
import React from "react";
import * as THREE from "three";
import { ClassroomMorning, classSeat, DESK, Pencil, SeatName } from "../sleep/classroom";
import { You, youMats, youMouth, youPoint, YouProps, YouSpec } from "../../cast/You";
import { PEOPLE } from "../../cast/people";
import { POSES } from "../../cast/rig";
import type { IK, PoseDef, PoseInput } from "../../cast/rig";
import { WALK } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { mixHex } from "../../cast/toon";
import { Kid, kidPlaced, Backpack, BACKPACK, HERO, FRIEND, FRIEND_SEED, HERO_SEED, EXTRAS, mute } from "../../videos/luck/cast";
import { SweatDrop, V3, aimMat, blinkList, exprs, fromP, gl5, ikW, key1, lerp, lerp3, mixMat, ptIn, seatedK, ss, toP } from "./kitB";
import { AnswerSheet, bubbleWorld, SMILEY } from "./sheetB";
import { W, SEG } from "../../videos/luck/timeline";

export const CLS_LIGHT = { gain: 1.0, tint: 0.3 };
const SEAT = DESK.seatH;
export const HERO_K = HERO.height ?? 1, FRIEND_K = FRIEND.height ?? 1;
const PAPER_Z = -0.5;                                  // the sheet centre (desk of the hero: z -0.45)
const SHEET_S = 1.3;                                   // the hero's sheet is a little oversized (reads from the top-view camera)
export const HERO_SHEET: V3 = [0.0, DESK.top + 0.003, PAPER_Z];
const FRIEND_DESK = classSeat("backR");
const FPZ = FRIEND_DESK.top[2] - 0.05;                 // the friend's paper z (his desk is a row behind the hero's)
export const FRIEND_SHEET: V3 = [FRIEND_DESK.top[0] + 0.0, DESK.top + 0.003, FPZ];

// beats (absolute frames)
export const T = {
  fillA: W.fill - 2,                    // 404: the first bubble
  fillB: W.fill - 2 + 12 * 3.1,         // ~441: the last bubble is filled (then the hand lifts off and the finished smiley is shown)
  laugh: W.smiley + 2,                  // ~448: holding back the laugh, hand over the mouth
  aplus: SEG.s5,                        // 478: the teacher arrives with the graded sheet
  slam: SEG.s5 + 14,                    // 492: she puts it down
  friendHead: 510,                      // the friend drops his head on the desk (F is already on his sheet)
};

type Act = { pose: PoseDef; reachL?: IK; reachR?: IK; look?: [number, number, number]; expr: ExprName; blink?: number; pencil?: boolean; mouthCover?: number };

// ---------------------------------------------------------------- the hero
const HERO_SIT: V3 = [classSeat("hero").sit[0], 0, classSeat("hero").sit[2] + 0.12];
const handOn = (w: V3, pole: V3, side: 1 | -1, rot: V3 = [-80, 0, 0]): IK => ikW(w, pole, HERO_SIT, 0, HERO_K, rot);
const glance = (f: number): [number, number, number] => {
  // eyes darting over the questions: quick glances (4-frame moves) between holds
  const keys: [number, number, number][] = [[250, 0, -12], [262, 0, -12], [266, -16, -8], [279, -16, -8], [283, 14, -6], [292, 14, -6], [296, -6, -14], [306, -6, -14], [310, 16, -6], [320, 16, -6], [324, 0, 4], [334, 0, 4], [338, -12, -16], [352, -12, -16], [356, 0, -10]];
  let k = keys[0];
  for (let i = 1; i < keys.length; i++) { const a = keys[i - 1], b = keys[i]; if (f >= b[0]) k = b; else if (f >= a[0]) { const u = ss(a[0], b[0], f); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), 0]; } }
  return [k[1], k[2], 0];
};
export const heroAct = (f: number): Act => {
  const afterA = f >= T.aplus;
  const tHands = (w: V3) => w;
  const leanBase = 10;
  if (f < 357) {   // s3: staring at the sheet, pencil hovering, nervous
    const sc = Math.sin(f * 0.9) * 0.004;
    return {
      pose: seatedK(SEAT, HERO_K, leanBase + 2 * ss(300, 350, f), { neck: [8, 0, 0] }),
      reachR: handOn([0.07 + sc, DESK.top + 0.1, PAPER_Z + 0.06], [-0.5, 0.9, -0.2], -1, [-70, 0, -20]),
      reachL: handOn([0.26, DESK.top + 0.045, -0.46], [0.6, 0.6, -0.5], 1, [-85, 0, 20]),
      look: glance(f), pencil: true, ...exprs(f, [[250, "worried"], [326, "scared"]], blinkList(250, 357, 62, 14)),
    };
  }
  if (f < T.fillA) {   // s4 first half: the sly idea
    const e = exprs(f, [[357, "worried"], [372, "smirk"]], [366, 390]);
    return {
      pose: seatedK(SEAT, HERO_K, 12, { neck: [8, 0, 0] }),
      reachR: handOn([0.07, DESK.top + 0.09, PAPER_Z + 0.07], [-0.5, 0.9, -0.2], -1, [-70, 0, -20]),
      reachL: handOn([0.26, DESK.top + 0.045, -0.46], [0.6, 0.6, -0.5], 1, [-85, 0, 20]),
      look: [lerp(0, 8, ss(372, 380, f)), -14, 0], pencil: true, ...e,
    };
  }
  if (f < T.laugh - 4) {   // filling the bubbles: the pencil goes bubble to bubble
    const n = SMILEY.length, per = (T.fillB - T.fillA) / n, i = Math.min(n - 1, Math.max(0, Math.floor((f - T.fillA) / per))), u = (f - T.fillA) / per - i;
    const p0 = i === 0 ? ([0.07, 0, PAPER_Z + 0.07] as V3) : bubbleWorld(HERO_SHEET, i - 1, 0, SHEET_S), p1 = bubbleWorld(HERO_SHEET, i, 0, SHEET_S);
    const k = gl5(0, 0.45, u), scr = 0.004 * Math.sin(f * 2.4);
    const away = ss(T.fillB + 1, T.fillB + 6, f);
    const hx = lerp(lerp(p0[0], p1[0], k) + (u > 0.45 ? scr : 0), 0.2, away), hz = lerp(lerp(p0[2], p1[2], k) + (u > 0.45 ? 0.003 * Math.cos(f * 2.9) : 0), PAPER_Z + 0.2, away);
    const lift = 0.05 * Math.sin(Math.PI * Math.min(1, u / 0.5)) * (u < 0.5 ? 1 : 0) + 0.1 * away;
    return {
      pose: seatedK(SEAT, HERO_K, 9, { neck: [3, 0, 0] }),
      reachR: handOn([hx - 0.015, DESK.top + 0.045 + lift, hz + 0.0], [-0.5, 0.9, -0.2], -1, [-85, 0, -25]),
      reachL: handOn([0.26, DESK.top + 0.045, -0.46], [0.6, 0.6, -0.5], 1, [-85, 0, 20]),
      look: [0, -14, 0], pencil: true, ...exprs(f, [[T.fillA - 8, "smirk"], [T.laugh - 8, "smirk"]], [418, 436]),
    };
  }
  if (!afterA) {   // holding back the laughter: the left hand over the mouth, shoulders shaking
    const sh = Math.sin(f * 1.7) * 0.8 * ss(T.laugh - 4, T.laugh + 6, f);
    const base = { pose: seatedK(SEAT, HERO_K, 6, { neck: [2, 0, 0], spine: [6 + sh, 0, 0] as V3 }), look: [4, 4, 0] as [number, number, number] };
    return { ...base, mouthCover: ss(T.laugh - 4, T.laugh + 4, f), pencil: false, ...exprs(f, [[0, "smirk"], [T.laugh - 2, "smile"]], []) };
  }
  return heroS5(f);
};

const Hero: React.FC<{ f: number }> = ({ f }) => {
  const a = heroAct(f);
  let reachL = a.reachL;
  let placed: Omit<YouProps, "seed"> = { pose: a.pose, t: f / 30, reachL, reachR: a.reachR, look: a.look, position: HERO_SIT, rotationY: 0, light: CLS_LIGHT };
  if (a.mouthCover) {   // the left hand in front of the mouth (palm outside the face, 4 cm clear)
    const mo = youMouth(kidPlaced("hero", placed)), pm: V3 = [mo.pos.x - 0.02, mo.pos.y - 0.03, mo.pos.z + 0.055];
    const rest = handOn([-0.24, DESK.top + 0.045, -0.46], [-0.6, 0.6, -0.5], 1, [-85, 0, 20]).hand;
    const tgt = toP(pm, HERO_SIT, 0, HERO_K);
    reachL = { hand: lerp3(rest, tgt, a.mouthCover), pole: [0.9, -0.3, 0.2], rot: [-95, 0, 40 * a.mouthCover] };
    if (!a.reachR) placed.reachR = handOn([0.12, DESK.top + 0.045, -0.5], [0.6, 0.6, -0.5], -1, [-85, 0, -10]);
    placed = { ...placed, reachL };
  }
  if (f >= T.aplus) placed = { ...placed, ...heroHandsS5(f, placed) };
  const m = youMats(kidPlaced("hero", placed));
  const head = new THREE.Vector3(-0.147, 0.12, 0.05).applyMatrix4(m.head);
  const dropU = ss(312, 346, f) * (1 - ss(346, 352, f));
  const sweat = f >= 310 && f < 354;
  return (
    <>
      <Kid who="hero" {...placed} expr={a.expr} blink={a.blink} />
      {a.pencil ? <group matrixAutoUpdate={false} matrix={m.haR}><Pencil p={[0.0, -0.075, 0.03]} rot={[0, 0.3, -1.25]} /></group> : null}
      {sweat ? <SweatDrop at={[head.x, head.y - 0.1 * dropU * HERO_K, head.z]} size={0.017 * HERO_K * (1 - 0.3 * dropU)} alpha={ss(310, 316, f) * (1 - ss(346, 353, f))} /> : null}
    </>
  );
};

// ---------------------------------------------------------------- the friend (grey hoodie, out of focus: muted colours)
export const FRIEND_SIT: V3 = [FRIEND_DESK.sit[0], 0, FRIEND_DESK.sit[2] + 0.06];
const FRIEND_SPEC = mute(FRIEND, 0.3);
export const friendAct = (f: number): Act => {
  const fk = FRIEND_K;
  const hw = (w: V3, pole: V3, rot: V3): IK => ikW(w, pole, FRIEND_SIT, 0, fk, rot);
  if (f < T.aplus) {   // writing hard: small fast scribbles on the sheet
    const sx = Math.sin(f * 1.9) * 0.025, line = ((f * 0.7) % 8) / 8;
    return {
      pose: seatedK(SEAT, fk, 22, { neck: [10, 0, 0] }),
      reachR: hw([FRIEND_SHEET[0] - 0.03 + sx + 0.05 * line, DESK.top + 0.045, FPZ - 0.04 + 0.02 * Math.cos(f * 2.3)], [-0.6, 0.6, -0.4], [-80, 0, -20]),
      reachL: hw([FRIEND_SHEET[0] + 0.12, DESK.top + 0.04, FPZ + 0.0], [0.6, 0.6, -0.4], [-85, 0, 20]),
      look: [0, -22, 0], ...exprs(f, [[250, "determined"]], blinkList(250, T.aplus, 74, 31)), pencil: true,
    };
  }
  // after the grading: he looks at the F ... then lets his head sink onto his arms on the desk
  const down = gl5(T.friendHead, T.friendHead + 20, f), look = ss(T.aplus + 8, T.aplus + 20, f);
  return {
    pose: seatedK(SEAT, fk, lerp(10, 50, down), { neck: [lerp(8, 26, down), 0, 0], head: [lerp(2, 12, down), 0, 0] }),
    reachR: hw([FRIEND_SHEET[0] + 0.1, DESK.top + 0.075, FPZ + 0.06], [-0.7, 0.4, -0.2], [-90, 0, -80]),
    reachL: hw([FRIEND_SHEET[0] - 0.12, DESK.top + 0.075, FPZ + 0.1], [0.7, 0.4, -0.2], [-90, 0, 80]),
    look: [0, lerp(-6, -18, look) - 10 * down, 0], pencil: false,
    ...exprs(f, [[T.aplus, "neutral"], [T.aplus + 16, "sad"]], blinkList(T.aplus, T.friendHead, 60, 17)),
  };
};
const Friend: React.FC<{ f: number; mutedK?: number }> = ({ f }) => {
  const a = friendAct(f);
  const placed: Omit<YouProps, "seed"> = { pose: a.pose, t: f / 30 + 3, reachL: a.reachL, reachR: a.reachR, look: a.look, position: FRIEND_SIT, rotationY: 0, light: CLS_LIGHT, spec: FRIEND_SPEC };
  const m = youMats(kidPlaced("friend", placed));
  // the small orange backpack stands on the right-hand corner of his desk, its pocket toward the lens (visible, not hidden behind the chair)
  const bag = new THREE.Matrix4().compose(new THREE.Vector3(FRIEND_DESK.top[0] + 0.24, DESK.top + 0.0, FRIEND_DESK.top[2] - 0.2), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI + 0.2, 0)), new THREE.Vector3(1, 1, 1));
  return (
    <>
      <Kid who="friend" {...placed} expr={a.expr} blink={a.blink} backpack={false} />
      <Backpack matrix={bag} color={mixHex(BACKPACK.orange, "#7d776f", 0.2)} />
      {a.pencil ? <group matrixAutoUpdate={false} matrix={m.haR}><Pencil p={[0.0, -0.075, 0.03]} rot={[0, 0.3, -1.25]} /></group> : null}
    </>
  );
};

// ---------------------------------------------------------------- classmates + the teacher
const base = (o: Partial<YouSpec>): YouSpec => ({ ...PEOPLE.you, whites: true, hairDots: "#140c08", noCowlick: true, ...o });
const MATES: { seat: SeatName; spec: YouSpec; seed: number; ph: number }[] = [
  { seat: "drool", spec: mute(base({ skin: "#f0c6a6", hair: "#b0602e", top: "tee", hoodie: "#4a6fa5", top2: "#fdf7ea", jeans: "#5e5a55", freckles: true, kid: 0.3, height: 0.93 }), 0.25), seed: 55, ph: 3 },
  { seat: "backL", spec: mute(base({ skin: "#e8b088", hair: "#4a2a1c", hairStyle: "bun", lashes: true, top: "sweat", hoodie: "#5e8a5a", jeans: "#2f3442", kid: 0.3, height: 0.9 }), 0.25), seed: 59, ph: 9 },
];
const Mate: React.FC<{ f: number; m: (typeof MATES)[number] }> = ({ f, m }) => {
  const s = classSeat(m.seat), k = m.spec.height ?? 1, sit: V3 = [s.sit[0], 0, s.sit[2] + 0.05];
  const sx = Math.sin(f * 1.6 + m.ph) * 0.02, line = (((f + m.ph * 3) * 0.6) % 8) / 8;
  const hw = (w: V3, pole: V3, rot: V3): IK => ikW(w, pole, sit, 0, k, rot);
  const pose = seatedK(SEAT, k, 20, { neck: [8, 0, 0] });
  return (
    <You spec={m.spec} pose={pose} t={f / 30 + m.ph} position={sit} rotationY={0} scale={k} seed={m.seed} light={CLS_LIGHT} look={[0, -20, 0]}
      reachR={hw([s.top[0] - 0.04 + sx + 0.04 * line, DESK.top + 0.045, s.top[2] - 0.07], [-0.6, 0.6, -0.4], [-80, 0, -20])}
      reachL={hw([s.top[0] + 0.14, DESK.top + 0.04, s.top[2] - 0.04], [0.6, 0.6, -0.4], [-85, 0, 20])}
      expr="neutral" blink={exprs(f, [[0, "neutral"]], blinkList(250, 600, 80, m.ph * 7)).blink} />
  );
};

// ================================================================ s5 (+ ext "aplus", old frames 478-636): the A+ scene
// One graded sheet travels: in the teacher's hand -> on the desk (the slap, 492) -> he can't believe it, picks it up again and
// reads it close (503-540), pushes his slipped glasses up (527-537) -> puts it back (550) -> scratches his head and looks around
// at the class -> the hero grabs it (556-582), looks from the sheet to the teacher and back, laughs, a small fist pump (~624).
// The sheet LEADS (world matrices); every hand that holds it follows its edges. Hands on their own side, elbows out and down.
export const TEACHER_SPEC: YouSpec = { ...EXTRAS.teacher, specsDrop: 0 };
const T_DESK: V3 = [-1.15, 0, -3.37];
const T_STOP: V3 = [-0.36, 0, -0.04];        // where he stands in front of the gap left of the hero's desk
export const GS = 1.25;                      // the graded sheet's scale
export const S5 = { slam: T.slam, pick0: 500, pick1: 507, read: 517, glass0: 525, glassUp: 531, glass1: 541, putBack: 550, grab0: 554, grab1: 566, held: 582, look0: 584, look1: 600, laugh: 605, pump0: 619, pump1: 627 };
const flatM = (p: V3, yaw: number) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, yaw, 0, "YXZ")), new THREE.Vector3(1, 1, 1));
const DESK1 = flatM([HERO_SHEET[0] - 0.06, HERO_SHEET[1] + 0.001, HERO_SHEET[2] + 0.04], 0.08);
const DESK2 = flatM([HERO_SHEET[0] - 0.02, HERO_SHEET[1] + 0.001, HERO_SHEET[2] + 0.03], Math.PI - 0.04);   // put back turned toward him
/** sheet-local edge grips (metres in the sheet's matrix space; the sheet is scaled by GS inside) */
const EDGE = (side: 1 | -1, dy = -0.04): V3 => [side * (0.105 * GS - 0.012), dy, -0.004];

// ---- the teacher's body (no hand goals): walks in, turns, leans, looks
const tKeysYaw: [number, number][] = [[478, 90], [482, 90], [490, 142], [497, 128], [501, 140], [507, 128], [517, 104], [538, 100], [545, 132], [552, 132], [566, 40], [584, 40], [598, 108], [636, 108]];
const tKeysLean: [number, number][] = [[478, 3], [484, 4], [490, 16], [493, 15], [499, 3], [501, 3], [506, 16], [512, 7], [517, 9], [540, 8], [547, 15], [551, 14], [557, 2], [636, 2]];
const tLook = (f: number): [number, number, number] => [
  key1(f, [[478, 0], [486, 0], [516, 0], [520, -4], [530, 4], [538, 0], [556, 0], [566, -30], [576, 32], [586, 30], [598, 30], [606, 36], [636, 36]]) + (f > 610 ? 6 * Math.sin((f - 610) * 0.42) * ss(610, 616, f) : 0),
  key1(f, [[478, -6], [486, -24], [499, -28], [503, -26], [512, -14], [517, -20], [538, -20], [545, -28], [552, -26], [560, 2], [598, 0], [606, -6], [636, -6]]),
  0,
];
const walkX = (f: number) => lerp(-1.5, T_STOP[0], gl5(T.aplus - 4, T.aplus + 10, f));   // decelerating to a stop at 488
const teacherSpec = (f: number): YouSpec => {
  const drop = key1(f, [[478, 0], [492, 0], [496, 0.032], [S5.glassUp - 3, 0.032], [S5.glassUp + 2, 0.004], [598, 0.004], [622, 0.024]]);
  return { ...EXTRAS.teacher, specsDrop: Math.round(drop * 500) / 500 };
};
export const teacherBase = (f: number): Omit<YouProps, "seed"> => {
  const spec = teacherSpec(f), k = spec.height ?? 1, tt = f / 30;
  const x = walkX(f), pos: V3 = [x, 0, T_STOP[2]];
  const walkW = 1 - ss(T.aplus + 2, T.aplus + 9, f);
  const lean = key1(f, tKeysLean), yaw = key1(f, tKeysYaw);
  const stand: PoseDef = { pelvis: [lean * 0.35, 0, 0], spine: [lean, 0, 0], neck: [lean * 0.25, 0, 0], head: [0, 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5], shL: [3, 0, 7], shR: [3, 0, -7], elL: -14, elR: -14 };
  const pose: PoseInput = walkW > 0.01 ? [stand, { pose: POSES.walk as (t: number) => PoseDef, w: walkW, t: (x + 1.5) / WALK.speed }] : stand;
  return { spec, pose, t: tt, position: pos, rotationY: yaw, scale: k, light: CLS_LIGHT, look: tLook(f) };
};

// ---- the hero's body (no hand goals)
export const heroS5 = (f: number): Act => {
  const lean = key1(f, [[478, 4], [492, 4], [495, -2], [501, 4], [550, 5], [558, 14], [566, 12], [580, 3], [636, 3]]);
  const bounce = f >= S5.laugh && f < S5.pump0 + 2 ? 2.2 * Math.sin((f - S5.laugh) * 1.25) * ss(S5.laugh, S5.laugh + 3, f) : 0;
  const pump = ss(S5.pump0 + 2, S5.pump1, f) * (1 - ss(S5.pump1 + 4, S5.pump1 + 16, f));
  const look: [number, number, number] = [
    key1(f, [[478, -26], [486, -26], [492, -10], [496, 0], [503, 0], [512, -30], [540, -28], [550, -4], [566, 0], [580, 0], [S5.look0, 0], [S5.look0 + 6, -32], [596, -32], [602, 0], [S5.laugh, 2], [636, 6]]),
    key1(f, [[478, 10], [486, 6], [492, -12], [496, -18], [503, -18], [512, 18], [540, 16], [550, -20], [566, -22], [580, -9], [S5.look0, -9], [S5.look0 + 6, 16], [596, 16], [602, -7], [S5.laugh, 0], [S5.pump0, 2], [S5.pump1, 8], [636, 6]]) + bounce * 0.8,
    0,
  ];
  const e = exprs(f, [[T.aplus, "worried"], [S5.slam + 1, "gasp"], [512, "wonder"], [568, "curious"], [S5.look0 + 2, "wonder"], [602, "smirk"], [S5.laugh + 2, "laugh"]], [530, 576, 596]);
  return { pose: seatedK(SEAT, HERO_K, lean, { neck: [5, 0, 0], spine: [lean + bounce + 3 * pump, -4 * pump, 0] as V3 }), look, pencil: false, ...e };
};
/** spine-local spots (person units) for the sheet held up: in front of the chest, aimed at the face */
const H_HOLD: V3 = [0.0, 0.33, 0.38], H_HOLD1: V3 = [0.06, 0.3, 0.36], H_FACE: V3 = [0, 0.62, 0.1];
const T_READ: V3 = [0.0, 0.36, 0.34], T_FACE: V3 = [0, 0.64, 0.08];
const heldIn = (spine: THREE.Matrix4, spot: V3, face: V3, roll = 0) => {
  const up = new THREE.Vector3(Math.sin(roll), Math.cos(roll), 0).transformDirection(spine);
  return aimMat(ptIn(spine, spot), ptIn(spine, face), [up.x, up.y, up.z]);
};
const heroSpine = (f: number) => youMats(kidPlaced("hero", { pose: heroS5(f).pose, t: f / 30, look: heroS5(f).look, position: HERO_SIT, rotationY: 0, light: CLS_LIGHT })).spine;
/** the teacher's right hand while he carries the sheet in: the sheet hangs from it */
const teacherHandHold = (f: number) => {
  const base = teacherBase(f);
  const m = youMats({ ...base, reachR: teacherReachR(f) }).haR;
  return m.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.1, 0.02)).multiply(new THREE.Matrix4().makeRotationX(-1.2 - Math.PI / 2));
};
type SheetState = "hand" | "desk1" | "read" | "desk2" | "hold" | "hold1";
const SHEET_KEYS: [number, SheetState][] = [[478, "hand"], [485, "hand"], [492, "desk1"], [S5.pick1, "desk1"], [S5.read, "read"], [S5.glass1, "read"], [S5.putBack, "desk2"], [S5.grab1, "desk2"], [S5.held, "hold"], [S5.pump0, "hold"], [S5.pump1 + 2, "hold1"]];
const stateM = (s: SheetState, f: number): THREE.Matrix4 => {
  switch (s) {
    case "hand": return teacherHandHold(f);
    case "desk1": return DESK1;
    case "desk2": return DESK2;
    case "read": { const b = teacherBase(f); return heldIn(youMats(b).spine, T_READ, T_FACE); }
    case "hold": return heldIn(heroSpine(f), H_HOLD, H_FACE);
    case "hold1": return heldIn(heroSpine(f), H_HOLD1, H_FACE, -0.12);
  }
};
/** the graded sheet's world matrix (s5 + ext): held states blend with gl5, the desk lifts with a little arc */
export const sheetAt = (f: number): THREE.Matrix4 => {
  const K = SHEET_KEYS;
  if (f <= K[0][0]) return stateM(K[0][1], f);
  for (let i = 1; i < K.length; i++) {
    const [b, sb] = K[i], [a, sa] = K[i - 1];
    if (f < b) return sa === sb ? stateM(sa, f) : mixMat(stateM(sa, f), stateM(sb, f), gl5(a, b, f));
  }
  return stateM(K[K.length - 1][1], f);
};
const edgeW = (f: number, side: 1 | -1, dy?: number) => ptIn(sheetAt(f), EDGE(side, dy));

// ---- the teacher's hands
const tRest = (b: Omit<YouProps, "seed">, side: 1 | -1): V3 => fromP([side * 0.2, 0.82, 0.08], b.position as V3, b.rotationY ?? 0, b.scale ?? 1);
/** his right hand (person's right = his -x): carries the sheet in, lays it down, picks it up, reads, puts it back, scratches his head */
function teacherReachR(f: number): IK | undefined {
  if (f < T.aplus + 4) return undefined;
  const b = teacherBase(f), k = b.scale ?? 1, pos = b.position as V3, yaw = b.rotationY ?? 0;
  const free = youPoint(b, "haR"), freeV: V3 = [free.x, free.y, free.z];
  const rest = tRest(b, -1);
  // which edge of the sheet is on his right: the one farther along his right-hand direction
  const rightDir: V3 = [-Math.cos((yaw * Math.PI) / 180), 0, Math.sin((yaw * Math.PI) / 180)];
  const edgeR = (ff: number) => { const e1 = edgeW(ff, 1), e2 = edgeW(ff, -1); const d = (e: V3) => (e[0] - pos[0]) * rightDir[0] + (e[2] - pos[2]) * rightDir[2]; return d(e1) > d(e2) ? e1 : e2; };
  let w: V3;
  if (f < 492) w = lerp3(freeV, ptIn(DESK1, EDGE(1, -0.02)), ss(T.aplus + 4, 491, f));                 // lays it down (the sheet leads only after 485)
  else if (f < S5.pick0) w = lerp3(ptIn(DESK1, EDGE(1, -0.02)), rest, ss(492, 498, f));
  else if (f < S5.putBack + 2) w = lerp3(rest, edgeR(f), ss(S5.pick0, S5.pick1, f));
  else if (f < 556) w = lerp3(edgeR(S5.putBack), rest, ss(S5.putBack + 1, S5.putBack + 6, f));
  else {
    // scratching the back of his head (right side), then down again
    const hp = youPoint(b, "head", [-0.12, 0.1, -0.1]), scr = 0.014 * Math.sin((f - 556) * 1.1);
    const at: V3 = [hp.x, hp.y - 0.05 + scr, hp.z];
    w = lerp3(rest, at, ss(556, 563, f) * (1 - ss(578, 586, f)));
  }
  const pole = fromP([-0.7, 0.5, -0.35], pos, yaw, k);
  const scratching = ss(556, 563, f) * (1 - ss(578, 586, f));
  return ikW(w, pole, pos, yaw, k, [lerp(-75, -160, scratching), 0, lerp(10, -30, scratching)]);
}
/** his left hand: joins on the sheet while he reads, pushes the glasses up, then hangs */
function teacherReachL(f: number): IK | undefined {
  if (f < 508) return undefined;
  const b = teacherBase(f), k = b.scale ?? 1, pos = b.position as V3, yaw = b.rotationY ?? 0;
  const rest = tRest(b, 1);
  const leftDir: V3 = [Math.cos((yaw * Math.PI) / 180), 0, -Math.sin((yaw * Math.PI) / 180)];
  const edgeL = () => { const e1 = edgeW(f, 1), e2 = edgeW(f, -1); const d = (e: V3) => (e[0] - pos[0]) * leftDir[0] + (e[2] - pos[2]) * leftDir[2]; return d(e1) > d(e2) ? e1 : e2; };
  const free = youPoint(b, "haL"), freeV: V3 = [free.x, free.y, free.z];
  const nose = youPoint(b, "head", [0.0, 0.08, 0.3]), noseV: V3 = [nose.x, nose.y, nose.z];   // the wrist just below / in front of the nose bridge
  const onSheet = ss(508, 514, f), toNose = ss(S5.glass0, S5.glassUp - 1, f) * (1 - ss(S5.glassUp + 2, S5.glass1, f)), away = ss(S5.glassUp + 2, S5.glass1, f);
  let w = lerp3(freeV, edgeL(), onSheet);
  w = lerp3(w, noseV, toNose);
  if (f >= S5.glassUp + 2) w = lerp3(noseV, rest, away);
  const pole = fromP([0.7, 0.3, -0.3], pos, yaw, k);
  return ikW(w, pole, pos, yaw, k, [lerp(-70, -20, toNose), 0, lerp(-10, 0, toNose)]);
}
const Teacher: React.FC<{ f: number }> = ({ f }) => {
  if (f < T.aplus) {
    const spec = TEACHER_SPEC, k = spec.height ?? 1;
    return (
      <You spec={spec} pose={seatedK(SEAT, k, 8, { neck: [6, 0, 0] })} t={f / 30} position={T_DESK} rotationY={0} scale={k} seed={63} light={CLS_LIGHT} look={[0, -12, 0]}
        reachR={ikW([-1.28, DESK.top + 0.1, -3.2], [-0.7, 0.6, -0.4], T_DESK, 0, k, [-80, 0, -20])} reachL={ikW([-1.0, DESK.top + 0.05, -3.18], [0.7, 0.6, -0.4], T_DESK, 0, k, [-85, 0, 20])}
        expr="neutral" blink={exprs(f, [[0, "neutral"]], blinkList(250, 600, 90, 5)).blink} />
    );
  }
  const b = teacherBase(f);
  const e = exprs(f, [[T.aplus, "neutral"], [S5.slam + 3, "shock"], [S5.read - 4, "eyebrow"], [S5.glass1, "shock"], [562, "wary"], [598, "eyebrow"]], [580, 622]);
  return <You {...b} reachR={teacherReachR(f)} reachL={teacherReachL(f)} seed={63} expr={e.expr} blink={e.blink} />;
};

// ---- the hero's hands in s5 (world goals -> person space)
export const heroHandsS5 = (f: number, placed: Omit<YouProps, "seed">): { reachL: IK; reachR: IK } => {
  const hw = (w: V3, pole: V3, rot: V3): IK => ikW(w, pole, HERO_SIT, 0, HERO_K, rot);
  const restL: V3 = [0.2, DESK.top + 0.045, -0.53], restR: V3 = [-0.2, DESK.top + 0.045, -0.53];
  const eL = (ff: number) => { const a = edgeW(ff, 1), b = edgeW(ff, -1); return a[0] > b[0] ? a : b; };   // his left = world +x
  const eR = (ff: number) => { const a = edgeW(ff, 1), b = edgeW(ff, -1); return a[0] > b[0] ? b : a; };
  const on = ss(S5.grab0, S5.grab0 + 9, f);
  const wL = lerp3(restL, eL(f), on);
  let wR = lerp3(restR, eR(f), on);
  // the fist pump: the right hand lets go, rises in front of his shoulder, pumps down and back
  const up = ss(S5.pump0 - 2, S5.pump0 + 4, f), dn = ss(S5.pump0 + 4, S5.pump1, f);
  if (up > 0) {
    const hi = fromP([-0.24, 1.3, 0.2], HERO_SIT, 0, HERO_K), lo = fromP([-0.25, 1.04, 0.08], HERO_SIT, 0, HERO_K);
    const shake = f > S5.pump1 ? 0.008 * Math.sin((f - S5.pump1) * 1.6) * (1 - ss(S5.pump1, S5.pump1 + 10, f)) : 0;
    const pumpAt = lerp3(hi, lo, dn);
    wR = lerp3(wR, [pumpAt[0], pumpAt[1] + shake, pumpAt[2]], up);
  }
  const holding = on;
  void placed;
  return {
    reachL: hw(wL, [0.75, 0.55, -0.7], [lerp(-85, -40, holding), lerp(0, 40, holding), lerp(20, 30, holding)]),
    reachR: hw(wR, [-0.75, lerp(0.55, 0.35, up), lerp(-0.7, -0.9, up)], [lerp(-85, -40, holding) - 30 * up, lerp(0, -40, holding) * (1 - up), lerp(-20, -30, holding)]),
  };
};

// ---------------------------------------------------------------- the scene
export const ClassScene: React.FC<{ f: number; clock?: [number, number] }> = ({ f, clock = [8, 10] }) => {
  const graded = f >= SEG.s5;
  const fill = (i: number) => ss(T.fillA + i * 3.1 + 0.5, T.fillA + i * 3.1 + 3.2, f);
  return (
    <>
      <ClassroomMorning clockH={clock[0]} clockM={clock[1]} />
      {MATES.map((m) => <Mate key={m.seat} f={f} m={m} />)}
      <Teacher f={f} />
      <Friend f={f} />
      <Hero f={f} />
      {/* sheets on the desks */}
      {f < SEG.s5
        ? <>
          <AnswerSheet p={HERO_SHEET} variant="blank" discs fill={fill} scale={SHEET_S} />
          <AnswerSheet p={FRIEND_SHEET} yaw={0.05} variant="friendWork" />
        </>
        : <>
          <group matrixAutoUpdate={false} matrix={sheetAt(f)}><AnswerSheet p={[0, 0, 0]} rot={[0, 0, 0]} variant="graded" scale={GS} back /></group>
          <AnswerSheet p={FRIEND_SHEET} yaw={0.05} variant="friendF" />
        </>}
      {graded ? null : null}
    </>
  );
};
void FRIEND_SEED; void HERO_SEED; void lerp3;
