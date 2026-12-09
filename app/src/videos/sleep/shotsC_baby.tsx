// What If 05 "No Sleep": agent C, s6 "You have a daughter. She cries at three AM, and you're already there. Your wife
// doesn't wake up once." In the young family's house (world/sleep/house.tsx).
//   C6a-crib  [s6, 805)    the nursery at 3:00, front-on to the crib, a slow push: the baby asleep under the turning
//                          mobile, the moon night light glowing on the wall; she starts to cry on "cries" (774).
//   C6b-lift  [805, 850)   cut in closer: he is ALREADY there behind the crib (he never sleeps), bent over the rail; he
//                          lifts her to his chest (805-821) and rocks her; she calms (by ~832); a tender smile on
//                          "already" (823).
//   C6c-door  [850, s7)    the parents' bedroom from the foot of the bed: his wife fast asleep ("wife" 853), his side
//                          of the bed neat and empty; he walks into the lit doorway rocking the baby (852-876), stops,
//                          finger to his lips ("once" 885).
// Sound cues: mobile music box (soft) 750-805, baby fusses 772, cry 774-830 (fading 815-832), floorboard creak 806,
// lift rustle 808, shushing hum 822-845, footsteps in the hall 852-874, a soft "shh" 880-890.
import React from "react";
import type { Shot } from "../../engine/Stage";
import { You } from "../../cast/You";
import { Person } from "../../cast/people";
import type { PoseInput, IK, PoseDef } from "../../cast/rig";
import { heroAt, wifeAt, HERO_SEED, WIFE_SEED, castScale } from "./cast";
import { Baby } from "../../world/sleep/baby";
import { Nursery, NUR, Bedroom, MB } from "../../world/sleep/house";
import { BedDuvet, Placed } from "../../world/sleep/houseDuvet";
import { bedPose, BED0, BedState } from "../../world/inv/bedroomPoses";
import type { V3 } from "../../world/sleep/houseKit";
import { SEG, W } from "./timeline";
import { ss, lerp, lerp3, exprSeq, toWorld, bendPose, RoomRig, toward, clamp01 } from "./shotsC_kit";

const F = { lift: 805, door: 850 };
const HERO = heroAt(1);
const WIFE = wifeAt(1);

// ---------------------------------------------------------------- the baby in his arms (person space)
/** the bundle's rotation in person space: head toward his left (+x), rolled `roll` rad so the face tips outward */
const babyRot = (yaw: number, roll: number): V3 => [0, ((yaw + 90) * Math.PI) / 180, roll];
/** bundle-local point -> person space for a bundle at B (person space) with roll */
const bLocal = (B: V3, roll: number, l: V3): V3 => {
  const c = Math.cos(roll), s = Math.sin(roll);
  const x = l[0] * c - l[1] * s, y = l[0] * s + l[1] * c, z = l[2];
  return [B[0] + z, B[1] + y, B[2] - x];
};
/** in the crib (person space of him standing behind it) and in the cradle at his chest */
const CRIB_B = (P: V3): V3 => [NUR.baby[0] - P[0], NUR.baby[1] + 0.07, NUR.baby[2] - P[2]];
const CHEST_B: V3 = [0.02, 1.07, 0.3];
/** the hands under the bundle: left under the head end, right under the bottom (or the left only, in the middle) */
const cradleHands = (B: V3, roll: number, oneArm: number): { L: IK; R: IK } => ({
  L: { hand: lerp3(bLocal(B, roll, [0, -0.09, 0.09]), bLocal(B, roll, [0, -0.09, -0.06]), oneArm), pole: [0.9, 0.1, -0.2], rot: [-80, 0, 30] },
  R: { hand: bLocal(B, roll, [0, -0.09, -0.19]), pole: [-0.9, 0.1, -0.2], rot: [-80, 0, -30] },
});

// ================================================================ C6a: the nursery, the baby wakes and cries
const NURSERY_KEY: V3 = toward([0, 1.1, -0.7], [NUR.light[0], NUR.light[1], NUR.light[2] + 0.6]);
const NurseryLights: React.FC = () => (
  <>
    <RoomRig keyDir={NURSERY_KEY} target={[0, 0.8, -0.8]} color="#ffc98e" keyI={0.55} sky="#4a5a8a" ground="#2a2420" fillI={0.32} />
    {/* the moon night light (warm) and the moonlight from the window (cool) */}
    <pointLight position={[NUR.light[0], NUR.light[1], NUR.light[2] + 0.12]} color="#ffbf80" intensity={2.6} distance={4.2} decay={1.8} />
    <pointLight position={[NUR.X0 + 0.35, 1.6, (NUR.win.a0 + NUR.win.a1) / 2]} color="#8aa6e0" intensity={1.6} distance={4.5} decay={1.6} />
  </>
);
const babyCry = (f: number) => ss(W.cries - 3, W.cries + 2, f) * (1 - ss(815, 832, f));
function shotCrib(): Shot {
  return {
    id: "C6a-crib", from: SEG.s6, to: F.lift, look: "night", ink: false, bloom: 0.6,
    cam: [
      { f: SEG.s6, pos: [0.06, 1.98, 0.42], look: [-0.06, 0.72, -0.64], fov: 40 },
      { f: SEG.s6, dur: F.lift - SEG.s6, pos: [0.04, 1.88, 0.16], look: [-0.05, 0.7, -0.64], fov: 40 },
    ],
    dof: { blur: 6, focus: [0.05, 0.68, -0.64] },
    scene: ({ f }) => {
      const cry = babyCry(f);
      return (
        <>
          <NurseryLights />
          <Nursery f={f} clock={3.0 + (f - SEG.s6) / 30 / 3600} />
          <Baby position={[NUR.baby[0], NUR.baby[1] + 0.07, NUR.baby[2]]} rotation={[0, Math.PI / 2, 0.42]} t={f / 30} cry={cry} />
        </>
      );
    },
  };
}

// ================================================================ C6b: already there - he lifts her and rocks her
const LIFT_P: V3 = [0.05, 0, -1.3];
function liftState(f: number) {
  const u = ss(F.lift + 1, F.lift + 17, f);
  const rock = ss(F.lift + 14, F.lift + 22, f), ph = ((f - (F.lift + 16)) / 30) * Math.PI * 2 * 0.62;
  const sway = rock * Math.sin(ph);
  const yaw = 5 * sway;
  const B0 = CRIB_B(LIFT_P), arc = 0.12 * Math.sin(Math.PI * u);
  const B: V3 = lerp3(B0, CHEST_B, ss(0.15, 1, u));
  B[1] += arc;
  B[0] += 0.03 * sway;
  const roll = lerp(0.42, 0.5, u) + 0.07 * sway;
  const hands = cradleHands(B, roll, 0);
  const pose: PoseInput = [{ pose: bendPose(0.72 * (1 - ss(0.05, 0.85, u))) }];
  const props = { pose, t: f / 30, position: [LIFT_P[0] + 0.01 * sway, 0, LIFT_P[2]] as V3, rotationY: yaw, reachL: hands.L, reachR: hands.R };
  return { props, B, roll, yaw, u };
}
function shotLift(): Shot {
  return {
    id: "C6b-lift", from: F.lift, to: F.door, look: "night", ink: false, bloom: 0.6,
    cam: [
      { f: F.lift, cut: true, pos: [0.18, 1.52, 1.15], look: [0.04, 1.18, -1.0], fov: 38 },
      { f: F.lift, dur: F.door - F.lift, pos: [0.14, 1.48, 0.88], look: [0.04, 1.2, -1.0], fov: 38 },
    ],
    dof: { blur: 7, focus: [0.05, 1.25, -1.05] },
    scene: ({ f }) => {
      const s = liftState(f);
      const Bw = toWorld(s.props.position, s.yaw, s.B);
      const cry = babyCry(f);
      const look: [number, number] = [-4 + 3 * Math.sin(f / 13), lerp(-12, -20, s.u)];
      return (
        <>
          <NurseryLights />
          <Nursery f={f} clock={3.0 + (f - SEG.s6) / 30 / 3600} />
          <You spec={HERO} seed={HERO_SEED} {...s.props} look={look} {...exprSeq(f, [[F.lift, "tender"], [W.already - 2, "smile"]])} />
          <Baby position={Bw} rotation={babyRot(s.yaw, s.roll)} t={f / 30} cry={cry} />
        </>
      );
    },
  };
}

// ================================================================ C6c: the wife asleep; he walks into the doorway, "shh"
const WIFE_P: V3 = [MB.pillows[1][0], 0.618 * (1 - castScale(WIFE)), MB.bed.z0 + 1.0];
/** the bed pose with the right hand resting on her belly (on the duvet) instead of up by the face (`belly` 0..1) */
const BELLY = { hand: [-0.06, -0.14, 0.2] as V3, pole: [-0.6, -0.1, 0.25] as V3 };
export const bedDef = (s: BedState, belly = 1): PoseDef => {
  const d = bedPose(s);
  if (d.ikR && belly > 0) d.ikR = { ...d.ikR, hand: lerp3(d.ikR.hand, BELLY.hand, belly), pole: lerp3(d.ikR.pole ?? BELLY.pole, BELLY.pole, belly) };
  return d;
};
export const wifeAsleep = (f: number): Placed => ({ pose: [{ pose: bedDef({ ...BED0, t: f / 30 }) }], t: f / 30, position: WIFE_P, rotationY: 0, scale: castScale(WIFE), look: [-10, 0] });
/** his walk through the hall into the doorway: x along the hall, then a quarter turn into the room */
const DOOR_SPOT: V3 = [MB.doorSpot[0], 0, MB.doorSpot[2] - 0.02];
const HALL_START: V3 = [1.62, 0, -2.72];
function doorState(f: number) {
  const k = ss(F.door, F.door + 24, f);                       // along the hall
  const turn = ss(F.door + 16, F.door + 28, f);               // the turn into the room + a half step forward
  const P: V3 = [lerp(HALL_START[0], DOOR_SPOT[0], k), 0, lerp(HALL_START[2], DOOR_SPOT[2], turn)];
  const moving = clamp01((1 - ss(F.door + 20, F.door + 28, f)));
  const yaw = lerp(-90, 0, turn);
  const rock = ss(F.door + 24, F.door + 32, f), sway = rock * Math.sin(((f - F.door - 28) / 30) * Math.PI * 2 * 0.62);
  const shh = ss(878, 885, f);
  const B: V3 = [CHEST_B[0] + 0.03 * sway, CHEST_B[1], CHEST_B[2]];
  const roll = 0.5 + 0.06 * sway;
  const hands = cradleHands(B, roll, shh);
  const lips: IK = { hand: [-0.02, 1.27, 0.24], pole: [-0.9, -0.2, -0.3], rot: [-10, 0, -80] };
  const R: IK = { hand: lerp3(hands.R.hand, lips.hand, shh), pole: lerp3(hands.R.pole!, lips.pole!, shh), rot: lerp3(hands.R.rot!, lips.rot!, shh) };
  const pose: PoseInput = ["stand", { pose: "walk", w: 0.85 * moving, mask: "legs", t: (f - F.door) / 30 }];
  const props = { pose, t: f / 30, position: P, rotationY: yaw + 4 * sway, reachL: hands.L, reachR: R };
  return { props, B, roll, yaw: yaw + 4 * sway, shh };
}
const BED_KEY: V3 = toward([0.3, 1.2, -1.5], MB.hallLight);
export const BedroomNightLights: React.FC<{ hall?: number }> = ({ hall = 1 }) => (
  <>
    <RoomRig keyDir={BED_KEY} target={[0, 0.8, -1.5]} color="#ffc48a" keyI={0.45 * hall + 0.1} sky="#3a4a7a" ground="#241e1c" fillI={0.3} />
    <pointLight position={[MB.X0 + 0.4, 1.7, (MB.win.a0 + MB.win.a1) / 2]} color="#8aa6e0" intensity={1.8} distance={5} decay={1.5} />
  </>
);
export const BED_CAM = { pos: [0.3, 1.8, 2.4] as V3, look: [0.22, 0.95, -1.9] as V3, fov: 42 };
function shotDoor(): Shot {
  return {
    id: "C6c-door", from: F.door, to: SEG.s7, look: "night", ink: false, bloom: 0.6,
    cam: [
      { f: F.door, cut: true, pos: BED_CAM.pos, look: BED_CAM.look, fov: BED_CAM.fov },
      { f: F.door, dur: SEG.s7 - F.door, pos: [0.28, 1.76, 2.05], look: [0.23, 0.97, -1.9], fov: 42 },
    ],
    dof: { blur: 6, focus: (f) => lerp3([-0.25, 0.75, -1.6], [0.8, 1.35, -2.2], ss(862, 878, f)) },
    scene: ({ f }) => {
      const s = doorState(f);
      const Bw = toWorld(s.props.position, s.yaw, s.B);
      const w = wifeAsleep(f);
      const lookH: [number, number] = f < 876 ? [0, -30] : [lerp(-35, -6, ss(880, 888, f)), lerp(-22, -8, ss(880, 888, f))];
      return (
        <>
          <BedroomNightLights />
          <Bedroom f={f} hall={1} />
          <Person spec={WIFE} seed={WIFE_SEED} {...w} scale={1} expr="asleep" />
          <BedDuvet bed={MB.bed} bodies={[w]} top={-1.32} />
          <You spec={HERO} seed={HERO_SEED} {...s.props} look={lookH} {...exprSeq(f, [[F.door, "tender"], [884, "smile"]])} />
          <Baby position={Bw} rotation={babyRot(s.yaw, s.roll)} t={f / 30} cry={0} />
        </>
      );
    },
  };
}

export const shotsC6 = (): Shot[] => [shotCrib(), shotLift(), shotDoor()];
