// What If 05 "No Sleep": agent C, s7-s9 in the family's house (world/sleep/house.tsx).
//   C7a-hall    [s7, 950)    the upstairs landing at 11:00 (the hall clock behind him): he smiles toward the bedroom
//                            doors, raises a hand to wave back ("they say" 946).
//   C7b-doors   [950, s8)    the two doors side by side: his wife (pyjamas) and their daughter (~6, a bunny) wave and
//                            say "See you tomorrow" (967-984), step back, the doors swing shut (979-988) and the light
//                            under them goes out (987-992).
//   C8-window   [s8, s9)     the living room at night seen from the porch through the front window: he sits in the
//                            wingback, head propped on his fist, waiting; the streetlamp's warm light on him, the clock
//                            ticking on the back wall. A slow push-in.
//   C9a-dawn    [s9, 1130)   the same window, a smooth time-lapse night -> sunrise (1064-1114): the sky in the back
//                            window warms, the streetlamp fades, the low sun lights his face; he squints (1104).
//   C9b-cal     [1130, s10)  inside, morning: the tear-off calendar "MON 14"; he tears the page on "Tuesday" (1169) ->
//                            "TUE 15", the page flutters down; tired deadpan.
// Sound cues: clock tick 905-950 (soft), "goodnight" footsteps 977-985, door closes M 987, door closes G 988, light
// switch clicks 987 / 989, clock tick every second 993-1186 (s8 louder), a car passing far 1020, time-lapse whoosh
// 1064-1114, birds at dawn from 1095, calendar tear 1169, paper flutter 1172-1186.
import React from "react";
import type { Shot } from "../../engine/Stage";
import { You, youHand } from "../../cast/You";
import { Person } from "../../cast/people";
import type { PoseInput, IK } from "../../cast/rig";
import { heroAt, wifeAt, daughterAt, HERO_SEED, WIFE_SEED, DAUGHTER_SEED, castScale } from "./cast";
import { Bunny } from "../../world/sleep/baby";
import { Landing, HL, LivingRoom, LR, CAL_PAGES } from "../../world/sleep/house";
import { CAL, calPageAt, V3 } from "../../world/sleep/houseKit";
import { SEG, W } from "./timeline";
import { ss, lerp, lerp3, exprSeq, talkAt, toWorld, toPerson, waveIK, sitPose, RoomRig, toward, norm3, clamp01 } from "./shotsC_kit";

const HERO = heroAt(1);
const WIFE = wifeAt(1);
const KID = daughterAt(1);
const F = { doors: 950, dawn: 1130 };

// ================================================================ C7a: him on the landing, the hall clock at 11:00
const HIM_P: V3 = [0.02, 0, 0.5];
const HALL_KEY: V3 = toward([0, 1.5, 0.5], [HL.ceilLight[0], HL.ceilLight[1], HL.ceilLight[2]]);
function shotHall(): Shot {
  return {
    id: "C7a-hall", from: SEG.s7, to: F.doors, look: "interior", ink: false, bloom: 0.55, grade: "night",
    cam: [
      { f: SEG.s7, pos: [-0.12, 1.5, -1.7], look: [0.1, 1.52, 0.8], fov: 36 },
      { f: SEG.s7, dur: F.doors - SEG.s7, pos: [-0.08, 1.5, -1.4], look: [0.1, 1.5, 0.8], fov: 36 },
    ],
    dof: { blur: 5, focus: [0.02, 1.5, 0.55] },
    scene: ({ f }) => {
      const wave = ss(936, 946, f);
      const look: [number, number] = [lerp(14, -10, ss(924, 932, f)) * (1 - 0.4 * wave), lerp(-4, -9, ss(924, 932, f))];
      return (
        <>
          <RoomRig look="interior" keyDir={HALL_KEY} target={[0, 1.2, 0]} color="#ffcf9a" keyI={0.7} sky="#e8c8a0" ground="#3a2a20" fillI={0.5} />
          <Landing f={f} />
          <You spec={HERO} seed={HERO_SEED} pose="stand" t={f / 30} position={HIM_P} rotationY={180} reachR={waveIK(-1, wave, f / 30)}
            look={look} {...exprSeq(f, [[SEG.s7, "tender"], [928, "smile"]])} light={{ gain: 0.92, tint: 0.35 }} />
        </>
      );
    },
  };
}

// ================================================================ C7b: wife and daughter at their doors: "See you tomorrow"
const WIFE_DOOR: V3 = [-0.6, 0, -2.74], KID_DOOR: V3 = [0.6, 0, -2.7];
const STEP_BACK = 0.68;
const doorsState = (f: number) => ({
  openM: 1 - ss(982, 990, f), openG: 1 - ss(983, 991, f),
  roomM: 1 - ss(989, 991, f), roomG: 1 - ss(990, 992, f),
});
function shotDoors(): Shot {
  const camPos: V3 = [0.0, 1.36, 1.05];
  return {
    id: "C7b-doors", from: F.doors, to: SEG.s8, look: "interior", ink: false, bloom: 0.55, grade: "night",
    cam: [
      { f: F.doors, cut: true, pos: camPos, look: [0.0, 1.02, -3.0], fov: 44 },
      { f: F.doors, dur: SEG.s8 - F.doors, pos: [0.0, 1.34, 0.72], look: [0.0, 1.0, -3.0], fov: 44 },
    ],
    dof: { blur: 4, focus: [0, 1.2, -2.8] },
    scene: ({ f }) => {
      const d = doorsState(f), t = f / 30;
      // wife: waving with her right hand, talking, then a step back into her room (975-985)
      const backW = ss(969, 983, f), backK = ss(970, 984, f);
      const wP: V3 = [WIFE_DOOR[0], 0, WIFE_DOOR[2] - STEP_BACK * backW];
      const kP: V3 = [KID_DOOR[0], 0, KID_DOOR[2] - STEP_BACK * backK];
      const wYaw = Math.atan2(camPos[0] - wP[0], camPos[2] - wP[2]) * 57.3 * (1 - 0.3 * backW);
      const kYaw = Math.atan2(camPos[0] - kP[0], camPos[2] - kP[2]) * 57.3;
      const waveW = 1 - ss(974, 981, f), waveK = 1 - ss(976, 983, f);
      const wPose: PoseInput = ["stand", { pose: "walk", w: 0.6 * Math.sin(Math.PI * backW), mask: "legs", t: -(f - 969) / 30 }];
      const kPose: PoseInput = ["stand", { pose: "walk", w: 0.6 * Math.sin(Math.PI * backK), mask: "legs", t: -(f - 970) / 30 }];
      const wExpr = talkAt(f, W.see, 984, "smile") ?? "smile";
      const kExpr = talkAt(f, W.see + 1, 984, "smile") ?? "smile";
      const kScale = castScale(KID);
      const hug: IK = { hand: [0.1, 0.98, 0.2], pole: [0.8, 0.2, -0.3], rot: [-60, 0, 40] };
      const kProps = { pose: kPose, t, position: kP, rotationY: kYaw, reachR: waveIK(-1, waveK, t + 0.3), reachL: hug };
      const bunny = youHand({ ...kProps, scale: kScale, spec: KID } as Parameters<typeof youHand>[0], 1, [0, -0.04, 0.06]);
      return (
        <>
          <RoomRig look="interior" keyDir={toward([0, 1.3, -2.8], [0, 2.2, 0.5])} target={[0, 1.0, -2.8]} color="#ffd2a0" keyI={0.6} sky="#e8c8a0" ground="#3a2a20" fillI={0.45} />
          <Landing f={f} openM={d.openM} openG={d.openG} roomM={d.roomM} roomG={d.roomG} />
          <Person spec={WIFE} seed={WIFE_SEED} pose={wPose} t={t} position={wP} rotationY={wYaw} reachR={waveIK(-1, waveW, t)}
            look={[0, -6]} expr={wExpr} light={{ gain: 0.92, tint: 0.35 }} />
          <Person spec={KID} seed={DAUGHTER_SEED} {...kProps} look={[4, 8]} expr={kExpr} light={{ gain: 0.95, tint: 0.35 }} />
          <Bunny position={[bunny.x, bunny.y, bunny.z]} rotation={[0, (kYaw * Math.PI) / 180, 0]} scale={0.9} />
        </>
      );
    },
  };
}
export const shotsC7 = (): Shot[] => [shotHall(), shotDoors()];

// ================================================================ C8 / C9a: through the front window, night -> dawn
const CHAIR_P: V3 = toWorld(LR.chair.p, LR.chair.yaw, [0, 0, -0.03]);
/** sitting in the wingback, the head propped on the right fist (elbow on the armrest), the left hand on the armrest */
const sitProps = (f: number) => {
  const breathe = Math.sin((f / 30) * Math.PI * 2 / 4.2);
  const pose: PoseInput = [{ pose: sitPose(9, 0.6) }];
  const reachR: IK = { hand: [-0.11, 1.1 + 0.004 * breathe, 0.12], pole: [-0.5, -1.0, 0.3], rot: [-60, 0, -40] };
  const reachL: IK = { hand: [0.33, 0.67, 0.2], pole: [0.8, 0.3, -0.4], rot: [-80, 0, 0] };
  return { pose, t: f / 30, position: CHAIR_P, rotationY: LR.chair.yaw, reachR, reachL, look: [3, 4, -12] as [number, number, number] };
};
const HEAD: V3 = [CHAIR_P[0], 1.15, CHAIR_P[2]];
const LAMP_DIR: V3 = toward(HEAD, LR.street);
const SUN_DIR: V3 = norm3([-0.35, 0.28, 1]);
const NightPorch: React.FC<{ dawn: number }> = ({ dawn }) => {
  const k = clamp01(dawn);
  const dir = norm3(lerp3(LAMP_DIR, SUN_DIR, ss(0.3, 0.9, k)));
  const key = "#" + new THREEColor("#ffae6a").lerp("#ffd9a6", k);
  return (
    <>
      <RoomRig look="night" keyDir={dir} target={[0, 1.0, -0.6]} color={key} keyI={lerp(0.55, 2.3, ss(0.25, 1, k))} sky={"#" + new THREEColor("#2a3a66").lerp("#dcc8b4", k)} ground={"#" + new THREEColor("#141822").lerp("#6a5a48", k)} fillI={lerp(0.32, 0.9, k)} shadow={6} />
      {/* moonlight through the back window (cool) -> the morning sky light */}
      <pointLight position={[0.0, 1.6, LR.Z0 + 0.5]} color={"#" + new THREEColor("#7f98d0").lerp("#ffe2c0", k)} intensity={lerp(0.9, 1.6, k)} distance={4.5} decay={1.6} />
    </>
  );
};
/** tiny colour helper (hex lerp without three in the props) */
class THREEColor {
  r: number; g: number; b: number;
  constructor(hex: string) { const n = parseInt(hex.slice(1), 16); this.r = (n >> 16) & 255; this.g = (n >> 8) & 255; this.b = n & 255; }
  lerp(hex: string, t: number) { const o = new THREEColor(hex); this.r += (o.r - this.r) * t; this.g += (o.g - this.g) * t; this.b += (o.b - this.b) * t; return this; }
  toString() { return [this.r, this.g, this.b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join(""); }
}
function shotWindow(): Shot {
  return {
    id: "C8-window", from: SEG.s8, to: SEG.s9, look: "night", ink: false, bloom: 0.6,
    cam: [
      { f: SEG.s8, cut: true, pos: [0.06, 1.22, 2.95], look: [0.03, 1.12, -0.95], fov: 40 },
      { f: SEG.s8, dur: SEG.s9 - SEG.s8, pos: [0.05, 1.2, 2.3], look: [0.03, 1.13, -0.95], fov: 40 },
    ],
    dof: { blur: 5, focus: [CHAIR_P[0], 1.15, CHAIR_P[2] + 0.1] },
    scene: ({ f }) => (
      <>
        <NightPorch dawn={0} />
        <LivingRoom f={f} dawn={0} clock={3.25 + (f - SEG.s8) / 30 / 3600} />
        <You spec={HERO} seed={HERO_SEED} {...sitProps(f)} {...exprSeq(f, [[SEG.s8, "tired"], [W.waiting - 2, "wistful"]])} light={{ gain: 0.85, tint: 0.5 }} />
      </>
    ),
  };
}
const dawnAt = (f: number) => ss(1064, 1114, f);
function shotDawn(): Shot {
  return {
    id: "C9a-dawn", from: SEG.s9, to: F.dawn, look: "night", ink: false, bloom: 0.6,
    grade: (f) => ({ from: "night", to: "golden", t: dawnAt(f) }),
    cam: [
      { f: SEG.s9, cut: true, pos: [0.2, 1.16, 2.05], look: [0.02, 1.14, -0.95], fov: 38 },
      { f: SEG.s9, dur: F.dawn - SEG.s9, pos: [0.17, 1.16, 1.75], look: [0.02, 1.15, -0.95], fov: 38 },
    ],
    dof: { blur: 6, focus: [CHAIR_P[0], 1.15, CHAIR_P[2] + 0.1] },
    scene: ({ f }) => {
      const k = dawnAt(f);
      return (
        <>
          <NightPorch dawn={k} />
          <LivingRoom f={f} dawn={k} clock={lerp(3.35, 6.25, k)} />
          <You spec={HERO} seed={HERO_SEED} {...sitProps(f)} {...exprSeq(f, [[SEG.s9, "tired"], [1104, "sad"]])}
            light={{ gain: lerp(0.85, 1.0, k), tint: lerp(0.5, 0.4, k) }} />
        </>
      );
    },
  };
}
export const shotsC8 = (): Shot[] => [shotWindow()];

// ================================================================ C9b: the tear-off calendar, Monday -> Tuesday
const CAL_P: V3 = [-0.66, 0, -3.6];
const CAL_YAW = -22;
const CAL_W: V3 = LR.cal;
/** the page's bottom-middle in world space (where he grips it) */
const PAGE_GRIP: V3 = (() => { const p = calPageAt(CAL_PAGES.length, 0); return [CAL_W[0] + p[0], CAL_W[1] + p[1] - CAL.h * 0.36, CAL_W[2] + p[2] + 0.01]; })();
function calState(f: number) {
  const reach = ss(1148, 1161, f), pull = ss(1165, 1171, f), back = ss(1175, 1186, f);
  const rest: V3 = [-0.22, 0.86, 0.05];
  const grip = toPerson(CAL_P, CAL_YAW, PAGE_GRIP);
  const pulled: V3 = [grip[0] + 0.03, grip[1] - 0.13, grip[2] + 0.22];
  let hand = lerp3(rest, grip, reach);
  hand = lerp3(hand, pulled, pull);
  hand = lerp3(hand, rest, back);
  const reachR: IK = { hand, pole: [-0.9, -0.2, -0.3], rot: [lerp(0, -20, reach), 0, lerp(0, -70, reach)] };
  const props = { pose: "stand" as PoseInput, t: f / 30, position: CAL_P, rotationY: CAL_YAW, reachR };
  return { props, pull, released: f >= 1172 };
}
/** the torn page in calendar-local space: held by the hand while pulled, then dropped (flutter) */
function tornPage(f: number, props: ReturnType<typeof calState>["props"]) {
  if (f < 1165) return null;
  const local = (w: V3): V3 => [w[0] - CAL_W[0], w[1] - CAL_W[1], w[2] - CAL_W[2]];
  const hw = youHand(props, -1, [0, -0.07, 0.03]);
  const held: V3 = local([hw.x, hw.y + CAL.h * 0.36, hw.z]);
  if (f < 1172) return { i: 0, p: held, r: [0.25 * ss(1165, 1171, f), 0, -0.12 * ss(1165, 1171, f)] as V3 };
  // free fall with air drag and a side-to-side flutter, from where the hand let go
  const s1 = calState(1171).props, h1 = youHand(s1, -1, [0, -0.07, 0.03]);
  const p0 = local([h1.x, h1.y + CAL.h * 0.36, h1.z]);
  const t = (f - 1171) / 30;
  const fall = 1.6 * t * t + 0.2 * t;
  return { i: 0, p: [p0[0] + 0.12 * Math.sin(t * 7) + 0.18 * t, p0[1] - fall, p0[2] + 0.25 * t] as V3, r: [0.25 + 0.6 * Math.sin(t * 6), 0.3 * t, -0.12 + 0.5 * Math.sin(t * 7 + 1)] as V3 };
}
function shotCalendar(): Shot {
  return {
    id: "C9b-cal", from: F.dawn, to: SEG.s10, look: "golden", ink: false, bloom: 0.5,
    cam: [
      { f: F.dawn, cut: true, pos: [-0.74, 1.6, -1.3], look: [-0.86, 1.7, -4.0], fov: 38 },
      { f: F.dawn, dur: SEG.s10 - F.dawn, pos: [-0.76, 1.58, -1.55], look: [-0.86, 1.71, -4.0], fov: 38 },
    ],
    dof: { blur: 6, focus: [-0.85, 1.45, -3.8] },
    scene: ({ f }) => {
      const s = calState(f);
      const torn = tornPage(f, s.props);
      const lookC = ss(1146, 1156, f) * (1 - ss(1172, 1180, f));
      return (
        <>
          <RoomRig look="golden" keyDir={norm3([0.15, 0.32, 1])} target={[-0.8, 1.2, -3.6]} color="#ffd7a4" keyI={2.2} sky="#e6d6c4" ground="#7a6450" fillI={0.85} shadow={5} />
          <pointLight position={[0, 1.6, -1.0]} color="#ffe2b8" intensity={2.2} distance={6} decay={1.4} />
          <LivingRoom f={f} dawn={1} clock={6.6 + (f - F.dawn) / 30 / 3600} calTop={f >= 1165 ? 1 : 0} torn={torn} outside={false} />
          <You spec={HERO} seed={HERO_SEED} {...s.props} look={[lerp(4, -38, lookC), lerp(2, 8, lookC)]}
            {...exprSeq(f, [[F.dawn, "tired"], [1176, "deadpan"]])} />
        </>
      );
    },
  };
}
export const shotsC9 = (): Shot[] => [shotDawn(), shotCalendar()];
