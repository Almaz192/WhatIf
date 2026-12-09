// What If 05 "No Sleep", agent B, DRAFT 2 (v2 time, timeline2.ts): the new middle of the montage.
//  B6b [446, 482) "You study all night": his desk in his bedroom at night (the guitar shot's room, seen from the desk side):
//                 the lamp, a tower of textbooks, he writes non-stop, finished homework sheets fly onto a growing pile, the
//                 alarm clock races 11:00 PM -> 6:45 AM ("study" 448 .. "night" 468), the wall clock spins, the window
//                 turns to dawn and he looks up, fresh and bright-eyed (~474).
//  B6c [482, 503) "...and ace every": the exam room on a sunny morning (world/sleep/classroom.tsx, ported from Generations
//                 video 04): EVERYONE is asleep - a drooler with his cheek on the desk, a snorer face-down, a guy slumped back
//                 with his mouth open, a girl nodding off on her hand, a yawner stretching, the teacher at the back nodding
//                 off - except him: upright, bright-eyed, writing fast; he finishes (~496) and drops the pencil, smug.
//  B6d [503, 525) "exam": a two-shot - he holds his paper up, a big red A+ SLAMS onto it (505); next to him the drooler.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { dolly } from "../../engine/camera";
import { You, youMats, youMouth, YouSpec } from "../../cast/You";
import { PEOPLE } from "../../cast/people";
import type { PoseDef, IK, V3 } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { Bedroom, BEDR_INFO } from "../../world/sleep/nights";
import { BookTower, bookTop } from "../../world/sleep/nightsProps";
import { STUDY, StudyDesk, Sheet, SheetPile, AlarmClock, RacingClock, DawnWindow } from "../../world/sleep/study";
import { ClassroomMorning, classSeat, SeatName, CLASSROOM, DESK, ExamPaper, Pencil, Drool, EXAM_SIZE } from "../../world/sleep/classroom";
import { heroAt, HERO_SEED } from "./cast";
import { W2 } from "./timeline2";
import { ss, lerp, toP, fromP, chain } from "./shotsBkit";
import { seated, LIGHT, common } from "./shotsB_nights";

const HERO = heroAt(0);
export const STUDY_A = 446, EXAM_A = 482, APLUS_A = 503, EXAM_END = 525;

// ================================================================ B6b: study all night
const CLOCK = { f0: W2.study + 1, f1: W2.allNight + 17, m0: 23 * 60, m1: 30 * 60 + 45 };   // 11:00 PM -> 6:45 AM
const minutesAt = (f: number) => CLOCK.m0 + (CLOCK.m1 - CLOCK.m0) * ss(CLOCK.f0, CLOCK.f1, f);
const LOOKUP = W2.allNight + 17;        // ~474: dawn, he looks up
const SEAT_STUDY = 0.48;
/** the writing pose at a desk (person space): pencil hand scribbling on the sheet at `paper` (person-space point on the desk top) */
const writing = (f: number, seat: number, paper: V3, up: number, lean = 16) => {
  const sc = Math.sin(f * 1.7) * 0.022, line = ((f * 0.9) % 6) / 6;
  const pose = seated(seat, lean - 10 * up, { neck: [lean * 0.6 - 8 * up, 0, 0] });
  const reachR: IK = { hand: [paper[0] - 0.05 + sc + 0.04 * line, paper[1] + 0.045, paper[2] - 0.02 + 0.01 * Math.cos(f * 2.3)], pole: [-0.6, -0.3, -0.4], rot: [-75, 0, -20] };
  const reachL: IK = { hand: [paper[0] + 0.15, paper[1] + 0.03, paper[2] + 0.02], pole: [0.6, -0.3, -0.4], rot: [-85, 0, 25] };
  return { pose, reachL, reachR };
};
const StudyShot: React.FC<{ f: number }> = ({ f }) => {
  const S = STUDY, min = minutesAt(f), speed = min - minutesAt(f - 1);
  const up = ss(LOOKUP - 4, LOOKUP + 4, f);
  const paper = toP(S.sheet, S.sit, 0);
  const w = writing(f, SEAT_STUDY, paper, up);
  const e = chain(f, [[0, "determined"], [LOOKUP + 2, "smile"]]);
  const look: [number, number, number] = [lerp(-4, 2, up), lerp(-14, 8, up), 0];
  const placed = { pose: w.pose, t: f / 30, reachL: w.reachL, reachR: up > 0.5 ? { ...w.reachR, hand: [w.reachR.hand[0], w.reachR.hand[1] + 0.02, w.reachR.hand[2]] as V3 } : w.reachR, look, position: S.sit, rotationY: 0 };
  const m = youMats(placed);
  // finished sheets fly onto the pile: one every 2 frames from "study" to the look-up
  const n = 2 + 13 * ss(CLOCK.f0, LOOKUP - 2, f) + (f < LOOKUP - 2 && f > CLOCK.f0 ? ((f - CLOCK.f0) % 2) / 2 : 0);
  const dawn = ss(LOOKUP - 8, LOOKUP + 4, f);
  return (
    <>
      <Bedroom clock={false} lamp={0.55 - 0.3 * dawn} />
      <RacingClock p={BEDR_INFO.clock} min={min} speed={speed} r={0.2} />
      <DawnWindow k={dawn} />
      {dawn > 0 ? <pointLight position={[-1.1, 1.7, -2.6]} color="#ffc89a" intensity={3.5 * dawn} distance={5} decay={1.4} /> : null}
      <StudyDesk lamp={1} />
      <You spec={HERO} {...placed} expr={e.expr} blink={e.blink} light={LIGHT} seed={HERO_SEED} />
      <group matrixAutoUpdate={false} matrix={m.haR}><Pencil p={[0.0, -0.075, 0.03]} rot={[0, 0.3, -1.25]} /></group>
      <Sheet p={S.sheet} yaw={0.12} i={1} />
      <SheetPile p={S.done} n={n} from={[S.sheet[0] + 0.05, S.sheet[1] + 0.01, S.sheet[2]]} />
      <BookTower p={S.tower} count={7} />
      <BookTower p={[S.tower[0] + 0.05, S.tower[1], S.tower[2] - 0.2]} count={4} />
      <AlarmClock p={[S.tower[0] + 0.01, S.tower[1] + bookTop(7), S.tower[2] + 0.02]} yaw={0.1} min={min} />
    </>
  );
};

// ================================================================ the exam room: the sleepers
type Act = { pose: PoseDef; reachL?: IK; reachR?: IK; look?: [number, number, number]; expr: ExprName; blink?: number };
const breath = (f: number, k = 1, ph = 0) => Math.sin(f * 0.16 + ph) * 2 * k;
const SEAT_CLS = DESK.seatH;
/** face-down on folded arms (forehead on the forearms), breathing deeply */
const headDown = (f: number, ph: number): Act => ({
  pose: seated(SEAT_CLS, 46 + breath(f, 1, ph), { neck: [22, 0, 0], head: [12, 0, 0] }),
  reachL: { hand: [-0.08, DESK.top + 0.06, 0.38], pole: [0.9, 0.1, 0.2], rot: [-90, 0, 80] },
  reachR: { hand: [0.1, DESK.top + 0.075, 0.34], pole: [-0.9, 0.1, 0.2], rot: [-90, 0, -80] },
  expr: "asleep", blink: 1,
});
/** right cheek on his right forearm, face turned to his left (toward the hero / the lens), mouth open, the left arm flopped forward */
const drooler = (f: number): Act => ({
  pose: seated(SEAT_CLS, 40 + breath(f, 0.6), { neck: [0, 0, 0], head: [0, 0, 0] }),
  reachR: { hand: [0.06, DESK.top + 0.05, 0.36], pole: [-0.9, 0.1, 0.2], rot: [-90, 0, -80] },
  reachL: { hand: [0.26, DESK.top + 0.04, 0.58], pole: [0.7, 0.3, 0.0], rot: [-90, 0, 0] },
  look: [40, 10, 60], expr: "snore",
});
/** slumped back in the chair, head tipped back, mouth wide open, arms hanging */
const slumpBack = (f: number): Act => ({
  pose: { ...seated(SEAT_CLS, -12 + breath(f, 0.8, 1), { pelvis: [-10, 0, 0], neck: [-8, 0, 0], head: [-18, 0, 0] }), root: [0, SEAT_CLS + 0.1 - 0.86, 0.06] },
  reachL: { hand: [0.3, 0.36, 0.02], pole: [0.6, 0, -0.4], rot: [0, 0, 0] },
  reachR: { hand: [-0.3, 0.37, 0.04], pole: [-0.6, 0, -0.4], rot: [0, 0, 0] },
  look: [8, -4, 6], expr: "snore",
});
/** chin on her right hand (elbow on the desk), eyes shut, the head slowly sliding off the hand */
const propped = (f: number, f0: number): Act => {
  const slide = ((f - f0) % 26) / 26, drop = ss(0.55, 0.85, slide) * (1 - ss(0.9, 1, slide));
  return {
    pose: seated(SEAT_CLS, 24, { neck: [4 + 6 * drop, 0, 0] }),
    reachR: { hand: [-0.04, 0.9 - 0.03 * drop, 0.31], pole: [-0.2, -1, 0.3], rot: [-10, 0, -10] },
    reachL: { hand: [0.14, DESK.top + 0.04, 0.4], pole: [0.8, 0, -0.2], rot: [-90, 0, 40] },
    look: [-6, 8 - 16 * drop, 16 + 8 * drop], expr: "asleep",
  };
};
/** a huge yawn with both arms stretched up */
const yawner = (f: number, f0: number): Act => {
  const u = ss(f0, f0 + 8, f);
  return {
    pose: seated(SEAT_CLS, lerp(10, -8, u), { neck: [lerp(4, -6, u), 0, 0] }),
    reachL: { hand: [lerp(0.16, 0.2, u), lerp(0.85, 1.72, u), lerp(0.3, 0.02, u)], pole: [0.8, 0, -0.2], rot: [0, 0, 0] },
    reachR: { hand: [lerp(-0.16, -0.2, u), lerp(0.85, 1.74, u), lerp(0.3, 0.0, u)], pole: [-0.8, 0, -0.2], rot: [0, 0, 0] },
    look: [0, lerp(0, 14, u), 0], ...chain(f, [[0, "tired"], [f0 + 3, "yawn"]]),
  };
};
/** the teacher at her desk: the head sinks ... jerks up (eyes open for a moment) ... sinks again */
const teacherAct = (f: number, jerk: number): Act => {
  const sink = f < jerk ? ss(jerk - 16, jerk - 1, f) : ss(jerk + 4, jerk + 18, f) * 0.9;
  const e: ExprName = f >= jerk && f < jerk + 5 ? "shock" : sink > 0.35 ? "asleep" : "tired";
  return {
    pose: seated(SEAT_CLS, 12 + 8 * sink, { neck: [6 + 26 * sink, 0, 0], head: [2 + 14 * sink, 0, 0] }),
    reachL: { hand: [0.16, DESK.top + 0.08, 0.34], pole: [0.8, 0, -0.2], rot: [-90, 0, 30] },
    reachR: { hand: [-0.16, DESK.top + 0.08, 0.32], pole: [-0.8, 0, -0.2], rot: [-90, 0, -30] },
    look: [0, 0, 6 * sink], expr: e, blink: Math.abs(f - jerk) < 2 ? 0.6 : undefined,
  };
};

// ---------------------------------------------------------------- the classmates (What If cast, re-dressed presets)
const base = (o: Partial<YouSpec>): YouSpec => ({ ...PEOPLE.you, hairDots: "#140c08", noCowlick: true, ...o });
const CLASS: Record<string, { spec: YouSpec; seed: number }> = {
  drool: { spec: { ...PEOPLE.curly, hoodie: "#d8a03a", jeans: "#3a4a68", accent: "#2f6f73" }, seed: 51 },
  snore: { spec: base({ skin: "#b47a52", hair: "#1d1512", hairStyle: "buzz", top: "sweat", hoodie: "#6d8273", jeans: "#4b4757" }), seed: 53 },
  frontL: { spec: base({ skin: "#f0c6a6", hair: "#b0602e", top: "tee", hoodie: "#4a6fa5", top2: "#fdf7ea", jeans: "#5e5a55", freckles: true }), seed: 55 },
  frontR: { spec: { ...PEOPLE.teen, hairStyle: "long", hair: "#2a1a14", hairDots: "#120a06", glasses: "#2b1e18", hoodie: "#c7a1b4", top2: "#c7a1b4", bottom: "jeans", jeans: "#41557a", freckles: false }, seed: 57 },
  backL: { spec: base({ skin: "#e8b088", hair: "#4a2a1c", hairStyle: "bun", lashes: true, top: "sweat", hoodie: "#5e8a5a", jeans: "#2f3442", build: 0.94, height: 0.96 }), seed: 59 },
  backR: { spec: base({ skin: "#c98c5d", hair: "#2e2420", top: "sweat", hoodie: "#9aa7cf", jeans: "#4f6a8c", build: 1.04 }), seed: 61 },
};
const TEACHER: YouSpec = {
  ...PEOPLE.mum, skin: "#f0c8a8", hair: "#c8c2b8", hairDots: "#8f897f", hairStyle: "bun", specs: "#5a4a3e", age: 0.55,
  top: "jacket", hoodie: "#8a6a8a", top2: "#f3ece0", bottom: "skirt", jeans: "#5a5560", legs: "#c8a890",
};

const Sitter: React.FC<{ seat: SeatName; who: keyof typeof CLASS; act: Act; f: number; drool?: number }> = ({ seat, who, act, f, drool = 0 }) => {
  const s = classSeat(seat), c = CLASS[who];
  const placed = { pose: act.pose, t: f / 30 + c.seed, reachL: act.reachL, reachR: act.reachR, look: act.look, position: s.sit, rotationY: 0, scale: c.spec.height ?? 1, spec: c.spec };
  let dr: React.ReactNode = null;
  if (drool > 0) {
    const mo = youMouth(placed), a: V3 = [mo.pos.x + 0.03, mo.pos.y - 0.025, mo.pos.z + 0.01];
    dr = <Drool a={a} b={[a[0] + 0.02, DESK.top + 0.004, a[2] + 0.02]} f={f} k={drool} />;
  }
  return (
    <>
      <You {...placed} expr={act.expr} blink={act.blink} light={LIGHT_DAY} seed={c.seed} />
      {dr}
    </>
  );
};
const LIGHT_DAY = { gain: 1.0, tint: 0.3 };
/** an exam paper flat on a desk (near edge, a little askew) */
const deskPaper = (seat: SeatName, fill: number, yaw = 0, key?: string) => {
  const s = classSeat(seat);
  return <ExamPaper key={key ?? seat} p={[s.top[0] + 0.04, DESK.top + 0.002, s.top[2] - 0.06]} rot={[-Math.PI / 2, 0, yaw]} fill={fill} />;
};

const Classmates: React.FC<{ f: number; wide: boolean }> = ({ f, wide }) => (
  <>
    <Sitter seat="drool" who="drool" act={drooler(f)} f={f} drool={1} />
    <Sitter seat="backL" who="backL" act={headDown(f, 2)} f={f} />
    <Sitter seat="backR" who="backR" act={yawner(f, EXAM_A - 10)} f={f} />
    {wide ? <>
      <Sitter seat="snore" who="snore" act={headDown(f, 0)} f={f} />
      <Sitter seat="frontL" who="frontL" act={slumpBack(f)} f={f} />
      <Sitter seat="frontR" who="frontR" act={propped(f, EXAM_A - 8)} f={f} />
    </> : null}
    <You spec={TEACHER} {...{ t: f / 30, position: CLASSROOM.teacher.sit, rotationY: 0, scale: TEACHER.height ?? 1 }} {...(() => { const a = teacherAct(f, EXAM_A + 13); return { pose: a.pose, reachL: a.reachL, reachR: a.reachR, look: a.look, expr: a.expr, blink: a.blink }; })()} light={LIGHT_DAY} seed={63} />
    {deskPaper("drool", 0.1, 0.2)}{deskPaper("backL", 0.2, -0.15)}{deskPaper("backR", 0, 0.1)}
    {wide ? <>{deskPaper("snore", 0.1, -0.1)}{deskPaper("frontL", 0, 0.25)}{deskPaper("frontR", 0.3, -0.2)}</> : null}
  </>
);

// ================================================================ B6c: the wide - everyone asleep but him
const FINISH = EXAM_A + 14;   // ~496: he finishes and drops the pencil
const ExamWideShot: React.FC<{ f: number }> = ({ f }) => {
  const s = classSeat("hero"), done = ss(FINISH, FINISH + 4, f);
  const paperW: V3 = [s.top[0] + 0.02, DESK.top + 0.003, s.top[2] - 0.08];
  const w = writing(f, SEAT_CLS, toP(paperW, s.sit, 0), done, 8);
  const reachR: IK = done > 0.5 ? { hand: [-0.2, DESK.top + 0.05, 0.36], pole: [-0.6, -0.3, -0.4], rot: [-85, 0, -10] } : w.reachR;
  const e = chain(f, [[0, "determined"], [FINISH + 2, "smirk"]]);
  const placed = { pose: w.pose, t: f / 30, reachL: w.reachL, reachR, look: [lerp(0, 10, done), lerp(-12, 6, done), 0] as [number, number, number], position: s.sit, rotationY: 0 };
  const m = youMats(placed);
  return (
    <>
      <ClassroomMorning clockH={8} clockM={10} />
      <Classmates f={f} wide />
      <You spec={HERO} {...placed} expr={e.expr} blink={e.blink} light={LIGHT_DAY} seed={HERO_SEED} />
      <ExamPaper p={paperW} rot={[-Math.PI / 2, 0, 0.06]} fill={lerp(0.55, 1, ss(EXAM_A, FINISH, f))} />
      {done < 0.5
        ? <group matrixAutoUpdate={false} matrix={m.haR}><Pencil p={[0.0, -0.075, 0.03]} rot={[0, 0.3, -1.25]} /></group>
        : <Pencil p={[paperW[0] - 0.16, DESK.top + 0.006, paperW[2] + 0.05]} rot={[0, 0.5, 0]} />}
    </>
  );
};

// ================================================================ B6d: the A+ two-shot
const STAMP = APLUS_A + 2;    // 505: the A+ slams onto the paper
const ExamCloseShot: React.FC<{ f: number }> = ({ f }) => {
  const s = classSeat("hero");
  const raise = ss(APLUS_A - 4, APLUS_A + 3, f);
  // the paper in his right hand, held up beside his head, turned to the lens
  const handP: V3 = [lerp(-0.12, -0.3, raise), lerp(0.8, 1.16, raise), lerp(0.36, 0.24, raise)];
  const reachR: IK = { hand: handP, pole: [-0.7, -0.6, -0.3], rot: [-10, 0, 10] };
  const pump = Math.sin(Math.PI * ss(STAMP + 2, STAMP + 12, f));
  const reachL: IK = { hand: [0.2, lerp(0.95, 1.1, pump), 0.3], pole: [0.7, -0.6, -0.3], rot: [-30, 0, 20] };
  const e = chain(f, [[0, "smirk"], [STAMP + 1, "laugh"]]);
  const placed = { pose: seated(SEAT_CLS, 2, { neck: [0, 0, 0] }), t: f / 30, reachL, reachR, look: [12, 6, 0] as [number, number, number], position: s.sit, rotationY: 0 };
  const hw = fromP(handP, s.sit, 0);
  const paperC: V3 = [hw[0] - 0.01, hw[1] + EXAM_SIZE[1] * 0.62, hw[2] + 0.03];
  const stamp = f < STAMP ? 0 : ss(STAMP, STAMP + 3, f);
  return (
    <>
      <ClassroomMorning clockH={8} clockM={11} />
      <Classmates f={f} wide={false} />
      <You spec={HERO} {...placed} expr={e.expr} blink={e.blink} light={LIGHT_DAY} seed={HERO_SEED} />
      <ExamPaper p={paperC} rot={[0, 0.3, 0.06]} fill={1} stamp={stamp > 0 ? Math.max(0.01, stamp) : 0} scale={1.25} />
    </>
  );
};

// ================================================================ the shots
const DAY = { look: "interior" as const, ink: false, bloom: 0.5 };
export const shotsB6exam = (): Shot[] => [
  {
    id: "B6b-study", from: STUDY_A, to: EXAM_A, ...common, fov: 46,
    cam: [{ f: STUDY_A, pos: dolly([0.32, 1.28, 1.75], [0.32, 1.28, 1.55], STUDY_A - 4, EXAM_A + 10), look: dolly([0.15, 1.34, -1.6], [0.15, 1.34, -1.6], STUDY_A - 4, EXAM_A + 10), fov: 50 }],
    dof: { blur: 3, focus: [STUDY.sit[0], 1.15, STUDY.sit[2] + 0.1] },
    scene: ({ f }) => <StudyShot f={f} />,
  },
  {
    id: "B6c-exam", from: EXAM_A, to: APLUS_A, ...DAY, fov: 54,
    cam: [{ f: EXAM_A, pos: dolly([0.2, 2.4, 2.4], [0.18, 2.36, 2.2], EXAM_A - 4, APLUS_A + 6), look: dolly([-0.25, 0.75, -1.3], [-0.25, 0.76, -1.3], EXAM_A - 4, APLUS_A + 6), fov: 54 }],
    dof: { blur: 2, focus: [0, 1.0, -0.8] },
    scene: ({ f }) => <ExamWideShot f={f} />,
  },
  {
    id: "B6d-aplus", from: APLUS_A, to: EXAM_END, ...DAY, fov: 50,
    cam: [{ f: APLUS_A, pos: dolly([0.4, 1.55, 1.5], [0.38, 1.54, 1.38], APLUS_A - 2, EXAM_END + 8), look: dolly([-0.32, 0.98, -0.6], [-0.32, 0.98, -0.6], APLUS_A - 2, EXAM_END + 8), fov: 50 }],
    kicks: [[STAMP, 2.2]],
    dof: { blur: 3, focus: [-0.15, 1.15, -0.75] },
    scene: ({ f }) => <ExamCloseShot f={f} />,
  },
];
void THREE;
