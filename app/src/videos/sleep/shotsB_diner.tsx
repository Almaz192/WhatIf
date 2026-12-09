// What If 05 "No Sleep", agent B: s4 "At four AM, in a diner, you meet a nurse coming off the night shift." [SEG.s4, SEG.s5)
// The 24-hour diner (world/sleep/diner.tsx, a re-dress of video 04's diner), clock 4:00. He sits on stool 5 at the counter
// with a coffee and a slice of pie; the bell over the door rings and a worn-out nurse (teal scrubs) walks in.
//  B4a [598, 650) from the staff side, left of him: he stares at his coffee (hero, big, left), the door and the 4:00 clock
//                 far behind him; the door opens (bell ~611), the nurse walks in toward the counter. "four AM" 606-623
//  B4b [650, 715) two-shot from behind the counter (both face the camera): she walks up behind the stools, climbs onto stool 6
//                 ("nurse" 671), yawns with a big stretch, he slides her his pie, she laughs, they look at each other and
//                 smile. "coming off the night shift" 677-707
import React from "react";
import type { Shot } from "../../engine/Stage";
import { dolly } from "../../engine/camera";
import { You } from "../../cast/You";
import type { PoseDef, PoseInput, IK } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { DinerSet, DinerLights, DINER, PiePlate, Mug, stoolAt } from "../../world/sleep/diner";
import { heroAt, wifeAt, HERO_SEED, WIFE_SEED } from "./cast";
import { SEG } from "./timeline";
import { ss, lerp, lerp3, toP, chain } from "./shotsBkit";

type V3 = [number, number, number];
const T0 = SEG.s4, T1 = 650, T2 = SEG.s5;
const HERO = heroAt(0);
const NURSE = wifeAt(0);
const NURSE_K = NURSE.height ?? 1;
const LIGHT = { gain: 0.95, tint: 0.45 };
const TOP = DINER.counter.top;

// ---------------------------------------------------------------- places
const HS = stoolAt(5), NS = stoolAt(6);                  // his stool (x 1.15) and hers (x 1.9)
const HERO_AT: V3 = [HS[0], 0, HS[2] + 0.04];
const NURSE_AT: V3 = [NS[0], 0.015, NS[2] + 0.04];       // she sits a hair higher (she is 4 % smaller)
const FACE_COUNTER = 180;                                 // faces -z (the counter)
/** on a counter stool: thighs level, feet on the foot ring, leaning toward the counter */
const STOOL: PoseDef = {
  root: [0, 0.035, -0.02], pelvis: [-4, 0, 0], spine: [8, 0, 0], neck: [4, 0, 0], head: [2, 0, 0],
  hipL: [-84, 0, 7], hipR: [-84, 0, -7],
  ikFL: { ankle: [0.13, 0.42, 0.3], pole: [0.2, 1.4, 1.2], yaw: 6 }, ikFR: { ankle: [-0.13, 0.42, 0.28], pole: [-0.2, 1.4, 1.2], yaw: 6 },
};
const SLUMP: PoseDef = { ...STOOL, spine: [20, 0, 0], neck: [10, 0, 0], head: [4, 0, 0] };   // tired: shoulders down, head forward
const PLATE0: V3 = [HS[0] - 0.02, TOP, 0.1];             // his pie, in front of him
const PLATE1: V3 = [NS[0] - 0.02, TOP, 0.1];             // in front of her
const MUG0: V3 = [HS[0] - 0.34, TOP, 0.1];
const REST = (x: number, side: 1 | -1): V3 => [x - side * 0.2, TOP + 0.04, 0.26];   // he faces -z: his left (side +1) is world -x
const arm = (w: V3, at: V3, rotY: number, side: 1 | -1, k = 1, rot: V3 = [-80, 0, side * 10], pole?: V3): IK => ({ hand: toP(w, at, rotY, k), pole: pole ?? [side * 0.9, 0.2, -0.3], rot });

// ---------------------------------------------------------------- the pie slide (his right arm pushes it from behind)
const SLIDE = { a: 698, b: 710 };
const plateAt = (f: number): V3 => lerp3(PLATE0, PLATE1, ss(SLIDE.a, SLIDE.b, f));

// ---------------------------------------------------------------- the nurse
/** the way from the door to the stool: (x, z) corners; speed in m per frame */
const PATH: [number, number][] = [[3.9, 8.2], [3.15, 5.0], [2.86, 4.0], [2.86, 3.3], [2.5, 2.15], [2.1, 1.45], [NS[0], 1.14]];
const LEN = PATH.slice(1).map((p, i) => Math.hypot(p[0] - PATH[i][0], p[1] - PATH[i][1]));
const TOTAL = LEN.reduce((a, b) => a + b, 0);
const SPEED = 0.056;                                      // 1.7 m/s: she steps in at the door ~618
const WALK0 = 618 - (LEN[0] + LEN[1]) / SPEED;            // she is already crossing the lot when the shot opens
const WALK1 = WALK0 + TOTAL / SPEED;
const SIT = { a: Math.round(WALK1) + 2, b: Math.round(WALK1) + 14 };
const pathAt = (d: number): { p: [number, number]; yaw: number } => {
  d = Math.min(TOTAL, Math.max(0, d));
  let i = 0, rest = d;
  while (i < LEN.length - 1 && rest > LEN[i]) { rest -= LEN[i]; i++; }
  const u = LEN[i] ? rest / LEN[i] : 0, a = PATH[i], b = PATH[i + 1];
  const p: [number, number] = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  // heading: toward a point 0.5 m ahead along the path (smooths the corners)
  const ahead = (dd: number): [number, number] => {
    let j = 0, r = Math.min(TOTAL, dd);
    while (j < LEN.length - 1 && r > LEN[j]) { r -= LEN[j]; j++; }
    const v = LEN[j] ? r / LEN[j] : 0;
    return [lerp(PATH[j][0], PATH[j + 1][0], v), lerp(PATH[j][1], PATH[j + 1][1], v)];
  };
  const q = ahead(d + 0.5);
  let yaw = Math.atan2(q[0] - p[0], q[1] - p[1]) / (Math.PI / 180);
  if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.05) yaw = 180;
  return { p, yaw };
};
type Pers = { pos: V3; rot: number; pose: PoseInput; reachL?: IK; reachR?: IK; expr: ExprName; blink?: number; look: [number, number, number] };
const STRETCH: Record<1 | -1, IK> = {
  1: { hand: [0.22, 0.92, 0.02], pole: [0.7, 0.4, -0.3], rot: [0, 0, -8], space: "chest" },
  [-1]: { hand: [-0.22, 0.92, 0.02], pole: [-0.7, 0.4, -0.3], rot: [0, 0, 8], space: "chest" },
};
const YAWN = { a: 688, b: 700 };
const nurseAt = (f: number): Pers => {
  const walking = f < SIT.a;
  if (walking) {
    const d = (f - WALK0) * SPEED, { p, yaw } = pathAt(d);
    const wk = 1;
    // she shuffles in: a worn walk, the head a little down, one hand rubbing the back of her neck is avoided (keep arms low)
    const tired: PoseDef = { spine: [9, 0, 0], neck: [10, 0, 0], head: [-2, 0, 0] };
    return { pos: [p[0], 0, p[1]], rot: yaw, pose: [{ pose: "walk", t: d / 1.22 }, { pose: tired, w: 1, mask: "trunk" }, { pose: "stand", w: 1 - wk }],
      look: [0, -8, 0], ...chain(f, [[0, "tired"]]) };
  }
  const u = ss(SIT.a, SIT.b, f);
  const pos = lerp3([NS[0], 0, 1.14], NURSE_AT, ss(SIT.a, SIT.a + 8, f)) as V3;
  const sit = [{ pose: "stand" as PoseInput }, { pose: SLUMP, w: u }];
  const base: Pers = { pos: [pos[0], lerp(0, NURSE_AT[1], u), pos[2]], rot: FACE_COUNTER, pose: sit as PoseInput, expr: "tired", look: [0, -4, 0] };
  const seated = f >= SIT.b;
  const stretch = ss(YAWN.a, YAWN.a + 5, f) * (1 - ss(YAWN.b - 3, YAWN.b + 3, f));
  // hands: walking arms hang; once seated they rest on the counter edge; during the yawn both arms go up
  const rl = arm(REST(NS[0], 1), NURSE_AT, FACE_COUNTER, 1, NURSE_K), rr = arm(REST(NS[0], -1), NURSE_AT, FACE_COUNTER, -1, NURSE_K);
  // the chest-space and person-space goals cannot be mixed: the stretch goals are chest-space, the rest goals person-space
  const up = stretch > 0.02;
  let reachL: IK | undefined, reachR: IK | undefined;
  if (seated) {
    if (up) { reachL = { ...STRETCH[1], hand: [0.12 + 0.12 * stretch, 0.2 + 0.72 * stretch, 0.02 + 0.05 * (1 - stretch)] }; reachR = { ...STRETCH[-1], hand: [-0.12 - 0.12 * stretch, 0.2 + 0.72 * stretch, 0.02 + 0.05 * (1 - stretch)] }; }
    else { reachL = rl; reachR = rr; }
  }
  let e: { expr: ExprName; blink?: number };
  if (f < YAWN.a) e = chain(f, [[0, "tired"]]);
  else if (f < YAWN.b + 2) e = chain(f, [[0, "tired"], [YAWN.a + 1, "yawn"]]);
  else if (f < 705) e = chain(f, [[0, "yawn"], [YAWN.b + 2, "tired"]]);
  else if (f < 713) e = chain(f, [[0, "tired"], [705, "laugh"]]);
  else e = chain(f, [[0, "laugh"], [713, "smile"]]);
  const sway = f >= 705 ? Math.sin((f - 705) * 0.9) * 2.5 * (1 - ss(712, 718, f)) : 0;
  // she looks at him once the pie is on the way
  const lk: V3 = [lerp(0, 24, ss(SLIDE.a - 2, SLIDE.a + 8, f)) + sway, lerp(-6, 12, ss(SLIDE.a, SLIDE.b + 8, f)) + (up ? 14 * stretch : 0), 0];
  return { ...base, ...e, reachL, reachR, look: lk, pose: seated ? (up ? [{ pose: SLUMP }, { pose: { spine: [-8 * stretch, 0, 0], neck: [-14 * stretch, 0, 0], head: [-16 * stretch, 0, 0] } as PoseDef, w: 1 }] : [{ pose: SLUMP }, { pose: STOOL, w: ss(704, 718, f) }]) : base.pose };
};

// ---------------------------------------------------------------- the hero
const heroAtF = (f: number): Pers => {
  const glance = ss(612, 620, f) * (1 - ss(630, 640, f));                 // the bell: a quick look toward the door
  const toHer = ss(SIT.a - 6, SIT.b + 4, f);                              // then he notices her sit down
  const slide = ss(SLIDE.a - 4, SLIDE.a + 2, f) * (1 - ss(SLIDE.b, SLIDE.b + 8, f));
  const p = plateAt(f);
  // right arm (his +x side): rests, then pushes the plate from behind (the hand a little above, behind the plate's far edge)
  const push: V3 = [p[0] - 0.17, TOP + 0.045, p[2] + 0.0];
  const rest = REST(HS[0], -1);
  const handR = lerp3(rest, push, slide);
  const reachR = arm(handR, HERO_AT, FACE_COUNTER, -1, 1, [lerp(-80, -90, slide), 0, -10], [-0.9, 0.3, -0.35]);
  const reachL = arm(REST(HS[0], 1), HERO_AT, FACE_COUNTER, 1);
  const lean = ss(SLIDE.a - 4, SLIDE.a + 6, f) * (1 - ss(SLIDE.b + 4, SLIDE.b + 12, f));
  const pose: PoseDef = { ...STOOL, spine: [8 + 6 * lean, 0, 0], neck: [4 + 2 * lean, 0, 0] };
  let e: { expr: ExprName; blink?: number };
  if (f < 612) e = chain(f, [[0, "deadpan"]]);
  else if (f < 626) e = chain(f, [[0, "deadpan"], [612, "curious"]]);
  else if (f < SIT.b) e = chain(f, [[0, "curious"], [626, "deadpan"], [SIT.a - 4, "curious"]]);
  else if (f < SLIDE.a - 2) e = chain(f, [[0, "curious"], [SIT.b + 8, "smile"]]);
  else if (f < 712) e = chain(f, [[0, "smile"]]);
  else e = chain(f, [[0, "smile"], [712, "tender"]]);
  // look: toward the door (to his right, back), then toward her (right, level) and, during the slide, down at the plate
  const look: V3 = [-(48 * glance) - 20 * toHer * (1 - slide) - 10 * slide - 8 * ss(SLIDE.b, SLIDE.b + 8, f), -4 + 2 * toHer - 6 * slide + 8 * ss(SLIDE.b + 2, SLIDE.b + 10, f), 0];
  return { pos: HERO_AT, rot: FACE_COUNTER, pose, reachL, reachR, look, ...e };
};

// ---------------------------------------------------------------- scene
const DoorTimes = { open0: 611, open1: 625 };
const Scene: React.FC<{ f: number; lights?: V3; pendants?: boolean; children?: React.ReactNode }> = ({ f, lights, pendants = true, children }) => {
  const door = ss(DoorTimes.open0, DoorTimes.open1, f) * (1 - ss(SIT.a - 6, SIT.a + 6, f));
  const ring = f >= DoorTimes.open0 ? Math.min(1, (f - DoorTimes.open0) / 40) : 0;
  const h = heroAtF(f), n = nurseAt(f);
  const pl = plateAt(f);
  return (
    <>
      <DinerLights hero={lights ?? [HS[0], 1.3, HS[2]]} />
      <DinerSet door={door} ring={ring} pendants={pendants} />
      <You spec={HERO} pose={h.pose} reachL={h.reachL} reachR={h.reachR} expr={h.expr} blink={h.blink} look={h.look} t={f / 30} position={h.pos} rotationY={h.rot} light={LIGHT} seed={HERO_SEED} />
      <You spec={NURSE} pose={n.pose} reachL={n.reachL} reachR={n.reachR} expr={n.expr} blink={n.blink} look={n.look} t={f / 30} position={n.pos} rotationY={n.rot} scale={NURSE_K} light={LIGHT} seed={WIFE_SEED} />
      <PiePlate p={pl} yaw={0.15} gone={f < SLIDE.a ? 0.15 : 0.35} />
      <Mug p={MUG0} />
      {children}
    </>
  );
};

export const shotsB4 = (): Shot[] => {
  const common = { look: "night" as const, ink: false, bloom: 0.7, grade: { from: "night" as const, to: "interior" as const, t: 0.6 } };
  return [
    {
      id: "B4a-diner", from: T0, to: T1, ...common, fov: 42,
      cam: [{ f: T0, pos: dolly([0.85, 1.5, -2.05], [1.0, 1.5, -2.0], T0 - 10, T1 + 20), look: dolly([1.75, 1.25, 1.95], [1.85, 1.25, 1.95], T0 - 10, T1 + 20), fov: 42 }],
      dof: { blur: 5, focus: [HS[0], 1.3, HS[2]] },
      scene: ({ f }) => <Scene f={f} />,
    },
    {
      id: "B4b-pair", from: T1, to: T2, ...common, fov: 50,
      cam: [{ f: T1, pos: dolly([1.5, 1.52, -2.15], [1.52, 1.5, -1.95], T1 - 10, T2 + 20), look: dolly([1.52, 1.4, 0.72], [1.52, 1.42, 0.72], T1 - 10, T2 + 20), fov: 50 }],
      dof: { blur: 5, focus: [1.52, 1.3, 0.78] },
      scene: ({ f }) => <Scene f={f} lights={[1.52, 1.3, 0.78]} pendants={false} />,
    },
  ];
};
