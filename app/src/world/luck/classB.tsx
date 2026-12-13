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
import { You, youMats, youMouth, YouProps, YouSpec } from "../../cast/You";
import { PEOPLE } from "../../cast/people";
import { POSES } from "../../cast/rig";
import type { IK, PoseDef } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { mixHex } from "../../cast/toon";
import { Kid, kidPlaced, Backpack, BACKPACK, HERO, FRIEND, FRIEND_SEED, HERO_SEED, EXTRAS, mute } from "../../videos/luck/cast";
import { SweatDrop, V3, blinkList, exprs, gl5, ikW, lerp, lerp3, seatedK, ss, toP } from "./kitB";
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
  // s5: staring at the A+ sheet, mouth open
  return {
    pose: seatedK(SEAT, HERO_K, 4, { neck: [6, 0, 0] }),
    reachR: handOn([0.12, DESK.top + 0.045, -0.62], [0.6, 0.6, -0.5], -1, [-85, 0, -10]),
    reachL: handOn([-0.15, DESK.top + 0.045, -0.58], [-0.6, 0.6, -0.5], 1, [-85, 0, 10]),
    look: [-6 * ss(T.slam - 4, T.slam + 10, f), -16 + 6 * ss(T.slam + 10, T.slam + 30, f), 0], pencil: false,
    ...exprs(f, [[T.aplus, "wonder"], [T.slam + 4, "gasp"], [T.slam + 40, "wonder"]], [T.aplus + 24, T.slam + 62]),
  };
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

export const TEACHER_SPEC: YouSpec = { ...EXTRAS.teacher, specsDrop: 0 };
const TEACHER_SLID: YouSpec = { ...EXTRAS.teacher, specsDrop: 0.032 };
const T_DESK: V3 = [-1.15, 0, -3.37];
const T_STOP: V3 = [-0.43, 0, -0.04];        // where she stands to put the sheet down (in front of the gap left of the hero's desk)
/** the teacher: at her desk (s3/s4); in s5 she walks along the aisle with his sheet, stops at his desk and puts it down */
const Teacher: React.FC<{ f: number }> = ({ f }) => {
  const spec = f >= T.aplus + 12 ? TEACHER_SLID : TEACHER_SPEC, k = spec.height ?? 1, tt = f / 30;
  if (f < T.aplus) {
    return (
      <You spec={spec} pose={seatedK(SEAT, k, 8, { neck: [6, 0, 0] })} t={tt} position={T_DESK} rotationY={0} scale={k} seed={63} light={CLS_LIGHT} look={[0, -12, 0]}
        reachR={ikW([-1.28, DESK.top + 0.1, -3.2], [-0.7, 0.6, -0.4], T_DESK, 0, k, [-80, 0, -20])} reachL={ikW([-1.0, DESK.top + 0.05, -3.18], [0.7, 0.6, -0.4], T_DESK, 0, k, [-85, 0, 20])}
        expr="neutral" blink={exprs(f, [[0, "neutral"]], blinkList(250, 600, 90, 5)).blink} />
    );
  }
  const walkEnd = T.slam - 8, walking = f < walkEnd;
  const x0 = -1.5, pos: V3 = [walking ? lerp(x0, T_STOP[0], (f - T.aplus) / (walkEnd - T.aplus)) : T_STOP[0], 0, T_STOP[2]];
  const turn = ss(walkEnd - 3, walkEnd + 5, f), yaw = lerp(90, 148, turn) - 128 * ss(T.slam + 10, T.slam + 26, f);   // 90 faces +x (walking); 148: toward the desk and the hero; then she turns to the lens, stunned
  const reach = ss(T.slam - 14, T.slam, f), back = ss(T.slam + 6, T.slam + 18, f);
  const lean = 4 + 13 * reach * (1 - back);
  const stand: PoseDef = { pelvis: [lean * 0.4, 0, 0], spine: [lean, 0, 0], neck: [lean * 0.2, 0, 0], head: [0, 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5], shL: [0, 0, 6], shR: [0, 0, -6], elL: -14, elR: -14 };
  const pose: PoseDef = walking ? (POSES.walk as (t: number) => PoseDef)(tt - (T.aplus / 30)) : stand;
  const putAt: V3 = [HERO_SHEET[0] - 0.06, DESK.top + 0.02, PAPER_Z + 0.04];
  const hold: V3 = [pos[0] - 0.12, 1.0, pos[2] - 0.18];
  const reachR: IK | undefined = walking ? undefined : ikW(lerp3(hold, putAt, reach), [pos[0] + 0.2, 1.15, pos[2] - 0.1], pos, yaw, k, [-80, 0, 10]);
  const e = exprs(f, [[T.aplus, "shock"]], [T.aplus + 40, T.slam + 40]);
  const place: Omit<YouProps, "seed"> = { spec, pose, t: tt, position: pos, rotationY: yaw, scale: k, light: CLS_LIGHT, reachR, look: [0, lerp(-10, 6, back), 0] };
  const m = youMats(place);
  const held = f < T.slam + 1;
  return (
    <>
      <You {...place} seed={63} expr={e.expr} blink={e.blink} />
      {held ? <group matrixAutoUpdate={false} matrix={m.haR}><group position={[0.0, -0.1, 0.02]} rotation={[-1.2, 0, 0]}><AnswerSheet p={[0, 0, 0]} variant="graded" rot={[0, 0, 0]} scale={0.95} /></group></group> : null}
    </>
  );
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
          {f >= T.slam ? <AnswerSheet p={[HERO_SHEET[0] - 0.06, HERO_SHEET[1] + 0.001, HERO_SHEET[2] + 0.04]} variant="graded" yaw={0.08} scale={1.25} /> : null}
          <AnswerSheet p={FRIEND_SHEET} yaw={0.05} variant="friendF" />
        </>}
      {graded ? null : null}
    </>
  );
};
void FRIEND_SEED; void HERO_SEED; void lerp3;
