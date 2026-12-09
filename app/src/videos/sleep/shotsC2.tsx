// What If 05 "No Sleep" - draft 2, agent C: "Every goal, checked. You're rich. You're happy." (v2 time, timeline2.ts).
// Bright, warm daylight: the peak before the loneliness of the nights (C7a at SEG2.night).
//   C12a-goals  [rich, 1002)   the kitchen in the morning sun: the hand-written LIFE GOALS list on the mint fridge;
//                              the first three lines are ticked already; he ticks MARRY HER 963-968, HAVE A KID 971-976,
//                              DREAM HOUSE 979-984 and, with a flourish, GET RICH 989-995 ("checked" 993), lifts the
//                              marker and turns to us with a proud smile.
//   C12b-rich   [1002, 1034)   the family's house on the street in full sun, a shiny new coupe in the driveway with a big
//                              red bow; he stands on the drive, one arm presenting it all, the keys spinning on a finger
//                              of the other hand ("rich" 1019).
//   C12c-happy  [1034, night)  the front lawn in warm golden light: the daughter (~6) on his shoulders, arms up, laughing;
//                              his wife beside them laughing ("happy" 1041); held to the cut.
// Sound cues: in EVENTS.md (## Draft 2 - C).
import React from "react";
import type { Shot } from "../../engine/Stage";
import { You, youHand, youPoint } from "../../cast/You";
import { Person } from "../../cast/people";
import type { IK, PoseDef, PoseInput } from "../../cast/rig";
import { heroAt, wifeAt, daughterAt, HERO_SEED, WIFE_SEED, DAUGHTER_SEED, castScale } from "./cast";
import { NightStreet } from "../../world/sleep/street";
import { LookRig } from "../../engine/rig";
import { Supercar } from "../../world/ten/showroom";
import { GoalsKitchen, GoalsList, Marker, GiftBow, KeyRing, GK, tickTip } from "../../world/sleep/houseGoals";
import type { V3 } from "../../world/sleep/houseKit";
import { SEG2, W2 } from "./timeline2";
import { ss, lerp, lerp3, exprSeq, toPerson, RoomRig, norm3, clamp01, D2R } from "./shotsC_kit";

const HERO = heroAt(1);
const WIFE = wifeAt(1, { sweater: true });
const KID = daughterAt(1);
const F = { rich: 1002, happy: 1034 };

/** head look [yaw, pitch] (deg, person space) from a person at P (yaw) with the eyes at height eyeY toward world point w */
const lookTo = (P: V3, yaw: number, eyeY: number, w: V3): [number, number] => {
  const p = toPerson(P, yaw, w);
  const yawL = Math.atan2(p[0], p[2]) / D2R, h = Math.hypot(p[0], p[2]);
  return [yawL, Math.atan2(w[1] - eyeY, h) / D2R];
};

// ================================================================ C12a: LIFE GOALS on the fridge
// the ticks: [line, start, end] (frames); lines 0-2 are ticked already
const TICKS: [number, number, number][] = [[3, 963, 968], [4, 971, 976], [5, 979, 984], [6, 989, 995]];
const PAGE_ROT = 0.012;
/** page-local (x, y) -> world, `lift` m off the paper */
const pageW = (x: number, y: number, lift = 0.012): V3 => {
  const c = Math.cos(PAGE_ROT), s = Math.sin(PAGE_ROT);
  return [GK.page[0] + x * c - y * s, GK.page[1] + x * s + y * c, GK.page[2] + lift];
};
const easeIO = (u: number) => { const t = clamp01(u); return t * t * (3 - 2 * t); };
/** where the marker tip is at frame f (world) */
function tipAt(f: number): V3 {
  // before the first tick: hovering near the first line; between ticks: lifted, gliding to the next stroke start
  const first = TICKS[0];
  if (f < first[1]) { const [x, y] = tickTip(first[0], 0); return pageW(x + 0.01, y + 0.02, 0.03 - 0.018 * ss(959, first[1], f)); }
  for (let k = 0; k < TICKS.length; k++) {
    const [i, a, b] = TICKS[k];
    if (f < a) {
      const [pi, , pb] = TICKS[k - 1];
      const [x0, y0] = tickTip(pi, 1), [x1, y1] = tickTip(i, 0);
      const u = easeIO((f - pb) / (a - pb)), arc = Math.sin(Math.PI * clamp01((f - pb) / (a - pb)));
      return pageW(lerp(x0, x1, u), lerp(y0, y1, u), 0.012 + 0.022 * arc);
    }
    if (f <= b) { const [x, y] = tickTip(i, easeIO((f - a) / (b - a))); return pageW(x, y, 0.012); }
  }
  // after the last tick: the hand comes away from the page, down and toward him
  const [i, , b] = TICKS[TICKS.length - 1];
  const [x, y] = tickTip(i, 1), u = ss(b, b + 9, f);
  return pageW(x + 0.05 * u, y - 0.09 * u, 0.012 + 0.12 * u);
}
const tickProgress = (f: number) => [1, 1, 1, ...TICKS.map(([, a, b]) => easeIO((f - a) / (b - a)))];

const ME_A: V3 = [0.5, 0, 0.42], YAW_A = -50;
const CAM_A0: V3 = [-0.12, 1.42, 1.66], CAM_A1: V3 = [0.22, 1.45, 2.3];
/** the marker points from the tip back toward his hand: out of the page, to the right, a little down */
const PEN_DIR: V3 = norm3([0.55, -0.42, 0.72]);
const goalsHero = (f: number) => {
  const tip = tipAt(f);
  const wristW: V3 = [tip[0] + PEN_DIR[0] * 0.165, tip[1] + PEN_DIR[1] * 0.165, tip[2] + PEN_DIR[2] * 0.165];
  const reachR: IK = { hand: toPerson(ME_A, YAW_A, wristW), pole: [-0.7, 0.6, -0.5], rot: [-20, -30, 60] };
  const eyeY = 1.6;
  const atPage = lookTo(ME_A, YAW_A, eyeY, tip);
  const atCam = lookTo(ME_A, YAW_A, eyeY, CAM_A1);
  const turn = ss(996, 1001, f);
  const look: [number, number] = [lerp(atPage[0] * 0.85, atCam[0], turn), lerp(atPage[1] * 0.8, atCam[1] * 0.6, turn)];
  const pose: PoseInput = ["stand", { pose: { spine: [6, -6, 0], neck: [4, 0, 0] } as PoseDef, w: 1 - 0.6 * turn, mask: "trunk" }];
  return { pose, t: f / 30, position: ME_A, rotationY: YAW_A, reachR, look, tip };
};
function shotGoals(): Shot {
  const from = SEG2.rich, to = F.rich;
  return {
    id: "C12a-goals", from, to, look: "interior", ink: false, bloom: 0.45,
    cam: [
      { f: from, cut: true, pos: CAM_A0, look: [0.0, 1.38, 0], fov: 42 },
      { f: from, dur: to - from, pos: CAM_A1, look: [0.14, 1.39, 0], fov: 42 },
    ],
    dof: { blur: 3, focus: [0.06, 1.38, 0.05] },
    scene: ({ f }) => {
      const { tip, ...h } = goalsHero(f);
      const grip = youHand({ ...h, spec: HERO }, -1);
      return (
        <>
          <RoomRig look="interior" keyDir={norm3([-0.45, 0.55, 0.7])} target={[0.1, 1.3, 0.1]} color="#fff0d8" keyI={2.8} sky="#fff4e4" ground="#b89a78" fillI={1.4} shadow={2.5} />
          <pointLight position={[1.5, 1.7, GK.back + 0.4]} color="#ffe2b0" intensity={2.2} distance={4} decay={1.4} />
          <GoalsKitchen />
          <GoalsList pos={GK.page} ticks={tickProgress(f)} />
          <You spec={HERO} seed={HERO_SEED} {...h} {...exprSeq(f, [[from, "determined"], [W2.checked + 3, "smile"]])} />
          <Marker tip={tip} toward={[grip.x, grip.y, grip.z]} />
        </>
      );
    },
  };
}

// ================================================================ C12b: the dream house, the new car
// the coupe stands in the driveway three-quarter on to us (nose toward the street), the bow on its roof; he stands on
// the drive in front of it, arms opening wide ("ta-da"), the keys spinning on his right hand.
const CAR_P: V3 = [-10.7, 0, 7.0], CAR_YAW = 1.12;
const ME_B: V3 = [-7.5, 0, 9.35];
const CAM_B0: V3 = [-3.3, 1.0, 10.65], CAM_B1: V3 = [-3.5, 1.02, 10.6];
const YAW_B = Math.atan2(CAM_B1[0] - ME_B[0], CAM_B1[2] - ME_B[2]) / D2R - 8;
const carLocal = (x: number, y: number, z: number): V3 => [CAR_P[0] + x * Math.cos(CAR_YAW) + z * Math.sin(CAR_YAW), y, CAR_P[2] - x * Math.sin(CAR_YAW) + z * Math.cos(CAR_YAW)];
const richHero = (f: number) => {
  const t = f / 30;
  const open = ss(F.rich + 1, F.rich + 11, f), bob = 0.012 * Math.sin(t * 7);
  const reachL: IK = { hand: lerp3([0.22, 0.88, 0.1], [0.55, 1.22 + bob, 0.26], open), pole: [1, 0.3, -0.5], rot: [0, 0, -50 * open] };
  const reachR: IK = { hand: lerp3([-0.24, 1.0, 0.16], [-0.53, 1.28 - bob, 0.28], open), pole: [-1, 0.3, -0.5], rot: [0, 0, 50 * open] };
  return { pose: "stand" as const, t, position: ME_B, rotationY: YAW_B, reachL, reachR, look: [4, 3] as [number, number] };
};
function shotRich(): Shot {
  const from = F.rich, to = F.happy;
  return {
    id: "C12b-rich", from, to, look: "day", ink: false, bloom: 0.4,
    cam: [
      { f: from, cut: true, pos: CAM_B0, look: [-10.0, 2.05, 7.95], fov: 52 },
      { f: from, dur: to - from, pos: CAM_B1, look: [-10.0, 2.1, 7.95], fov: 52 },
    ],
    dof: { blur: 1.5, focus: [ME_B[0], 1.4, ME_B[2]] },
    scene: ({ f }) => {
      const h = richHero(f);
      const hand = youHand({ ...h, spec: HERO }, -1, [0, -0.11, 0.02]);
      return (
        <>
          <NightStreet sky={1} target={[-9, 1, 8.5]} shadow={9} cars={false} />
          <Supercar position={CAR_P} yaw={CAR_YAW} color="#f3f0e8" />
          <GiftBow pos={carLocal(0, 1.155, -0.35)} yaw={CAR_YAW} roofL={0.9} roofW={0.9} s={1.5} />
          <You spec={HERO} seed={HERO_SEED} {...h} {...exprSeq(f, [[from, "smile"], [W2.rich - 1, "laugh"]])} />
          <KeyRing pos={[hand.x, hand.y - 0.01, hand.z]} spin={(f / 30) * Math.PI * 2 * 2.4} yaw={YAW_B * D2R} s={1.7} />
        </>
      );
    },
  };
}

// ================================================================ C12c: the happy family on the lawn
const ME_C: V3 = [-10.2, 0, 13.0], YAW_C = 70;
const WIFE_C: V3 = [-9.8, 0, 13.78], WIFE_YAW = 88;
const KS = castScale(KID);
const RIDE: PoseDef = {
  pelvis: [-4, 0, 0], spine: [4, 0, 0], neck: [-4, 0, 0], head: [-10, 0, 0],
  hipL: [-74, 0, 46], hipR: [-74, 0, -46], knL: 92, knR: 92, ftL: -8, ftR: -8,
};
const familyAt = (f: number) => {
  const t = f / 30;
  const heroBase = { pose: "stand" as PoseInput, t, position: ME_C, rotationY: YAW_C, look: [8, 6] as [number, number], spec: HERO };
  const seat = youPoint(heroBase, "neck", [0, 0.1, -0.11]);
  const wv = Math.sin(t * Math.PI * 2 * 1.4);
  const kidBase = {
    pose: [{ pose: RIDE }] as PoseInput, t: t + 0.4, rotationY: YAW_C, scale: KS, spec: KID,
    reachL: { hand: [0.42 + 0.05 * wv, 1.7, 0.12], pole: [0.9, 1.0, -0.3], rot: [0, 0, -10 + 20 * wv] } as IK,
    reachR: { hand: [-0.42 + 0.05 * wv, 1.72, 0.1], pole: [-0.9, 1.0, -0.3], rot: [0, 0, 10 + 20 * wv] } as IK,
    look: [-6, 10] as [number, number],
  };
  const pel = youPoint({ ...kidBase, position: [0, 0, 0] }, "pelvis");
  const kid = { ...kidBase, position: [seat.x - pel.x, seat.y - pel.y, seat.z - pel.z] as V3 };
  const shin = (b: "knL" | "knR") => { const p = youPoint(kid, b, [0, -0.2, 0.05]); return toPerson(ME_C, YAW_C, [p.x, p.y, p.z]); };
  const sL = shin("knL"), sR = shin("knR");
  const hero = {
    ...heroBase,
    reachL: { hand: [sL[0] + 0.02, sL[1] - 0.04, sL[2] + 0.04], pole: [0.9, 0.2, -0.4], rot: [-40, 0, -60] } as IK,
    reachR: { hand: [sR[0] - 0.02, sR[1] - 0.04, sR[2] + 0.04], pole: [-0.9, 0.2, -0.4], rot: [-40, 0, 60] } as IK,
  };
  const wife = { pose: [{ pose: "laugh" as const }] as PoseInput, t: t + 0.7, position: WIFE_C, rotationY: WIFE_YAW, look: [-22, 4] as [number, number] };
  return { hero, kid, wife };
};
const CAM_C0: V3 = [-5.75, 1.25, 13.3], CAM_C1: V3 = [-6.1, 1.27, 13.3];
function shotHappy(): Shot {
  const from = F.happy, to = SEG2.night;
  return {
    id: "C12c-happy", from, to, look: "golden", ink: false, bloom: 0.55,
    cam: [
      { f: from, cut: true, pos: CAM_C0, look: [-10.2, 1.55, 13.3], fov: 40 },
      { f: from, dur: to - from, pos: CAM_C1, look: [-10.2, 1.57, 13.3], fov: 40 },
    ],
    dof: { blur: 3, focus: [ME_C[0], 1.6, ME_C[2] + 0.3] },
    scene: ({ f }) => {
      const { hero, kid, wife } = familyAt(f);
      return (
        <>
          <NightStreet sky={0.8} rig={false} cars={false} />
          <LookRig look="golden" sunWorld={norm3([0.55, 0.42, 0.72])} target={[-10, 1.2, 13.3]} shadowSize={5} keyColor="#ffdcb0" keyI={3.0} sky="#f8ead6" ground="#8a7e60" fillI={1.35} />
          <You seed={HERO_SEED} {...hero} {...exprSeq(f, [[from, "laugh"]])} />
          <Person seed={DAUGHTER_SEED} {...kid} scale={1} {...exprSeq(f, [[from, "laugh"]])} />
          <Person spec={WIFE} seed={WIFE_SEED} {...wife} scale={1} {...exprSeq(f, [[from, "laugh"]])} />
        </>
      );
    },
  };
}

export const shotsC2 = (): Shot[] => [shotGoals(), shotRich(), shotHappy()];
