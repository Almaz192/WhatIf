// What If 04 "Ten Million", agent D, s4 [599, 741): "Then you get a new passport with a new name and move to a town where
// nobody knows you." (storyboard row 4)
//  D4a [599, 678)  his small bathroom, shot from the mirror: the last razor strokes take the foam off his jaw (focus),
//                  he lifts the new passport beside his face (passport 633) - curious, comparing - and the camera glides
//                  in to the data page: his photo (clean-shaven, the new buzz cut) and the new name (new name 658-672).
//  D4b [678, 712)  the country road at the west edge of the small town (agent C's main street beyond): low on the
//                  verge beside the "WELCOME TO QUIETVILLE" sign, his old car whooshes past the camera and rolls on
//                  toward the sign and the town (water tower, shop fronts in the haze); crane up.        town 698
//  D4c [712, 741)  main street: his old car parked at the kerb in the foreground, he stands on the sidewalk in the cap
//                  (stage 1), looks warily round the quiet street, tugs his cap brim down; two locals walk past without a glance.
//                                                                                     nobody 711, knows 724
// Sound: razor strokes 602-616 and 618-627, passport picked off the counter ~628, a page rustle ~636; the old car
// whoosh past the camera ~682 (engine fades toward the town to 712); D4c a quiet street (birds, a far car), footsteps.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { dolly, glide } from "../../engine/camera";
import { You, youHand, youMats } from "../../cast/You";
import type { PoseDef, PoseInput } from "../../cast/rig";
import { heroAt } from "./hero";
import { SEG, W } from "./timeline";
import { Bathroom, Foam, PASS, Passport, PhotoHead, Razor, WindowLight, headPoint, razorMatrix, usePassportPhoto, BATH } from "../../world/ten/passport";
import { mix, mix3, ss, swapExpr, toP, V3 } from "../../world/ten/passportKit";
import { ArrivalRoad, OLD_CAR, SIGN, WelcomeSign } from "../../world/ten/arrival";
import { OldCar, CAR_R } from "../../world/ten/arrivalCar";
import { MainStreet, TownLight, TOWN } from "../../world/ten/town";
import { Person } from "../../cast/people";
import { WALK } from "../../cast/rig";

export const S4 = { a: SEG.s4, b: 678, c: 712, end: SEG.s5 };
/** easing with a steady middle: smooth ramps over the first and last `r` of the move (peak speed 1/(1-r) x mean) */
const cruise = (r: number) => (u: number) => {
  const x = Math.min(1, Math.max(0, u)), v = 1 / (1 - r);
  return x < r ? 0.5 * v * x * x / r : x > 1 - r ? 1 - 0.5 * v * (1 - x) * (1 - x) / r : v * (x - r / 2);
};

// ---------------------------------------------------------------- the shave
const HP: V3 = [0, 0, 0.88], HROT = 180;                     // he faces the mirror (-z)
// still his stage-0 look (grey jacket over the coral sweatshirt, his own dark hair); the razor takes the stubble off.
// The stage-1 look (cap, work shirt) starts with the next town shot.
const SPEC0 = heroAt(0);
const specAt = (f: number) => ({ ...SPEC0, stubble: (SPEC0.stubble ?? 0.32) * (1 - ss(602, 627, f)) });
const ST = { s0: [602, 616] as [number, number], s1: [618, 627] as [number, number], lift: [626, 644] as [number, number] };   // v5: the passport comes up slower
const LEAN: PoseDef = { pelvis: [3, 0, 0], spine: [7, 0, 0], neck: [2, 0, 0], hipL: [0, 0, 3], hipR: [0, 0, -3], knL: 3, knR: 3 };
/** where the held passport's spine sits (world): beside his face, on his left (screen right) */
const HOLD: V3 = [-0.24, 1.49, 0.63];        // v5: nearer his cheek and toward the mirror, so one short slow push holds both
/** the grip on the passport (passport local): its outer edge, on the data page */
const GRIP: V3 = [PASS.w / 2 + 0.03, -0.075, -0.035];
const ONCOUNTER: V3 = [-0.33, BATH.counterY + 0.004, 0.33];
const shaveState = (f: number) => {
  const p0 = ss(ST.s0[0], ST.s0[1], f), p1 = ss(ST.s1[0], ST.s1[1], f);
  const lift = ss(ST.lift[0], ST.lift[1], f), grab = ss(ST.lift[0] - 2, ST.lift[0] + 5, f);
  const away = ss(ST.lift[0] - 2, ST.lift[0] + 16, f);           // the razor hand drops (v5: slower)
  // head: turned to show the right cheek, chin up for the chin stroke, then level and a little toward the passport
  const yaw = mix(mix(16, 4, ss(613, 618, f)), 8, lift), pitch = mix(mix(8, 16, ss(613, 618, f)), 2, ss(ST.s1[1] - 4, ST.lift[1] + 6, f));
  return { p0, p1, lift, grab, away, look: [yaw, pitch, 0] as [number, number, number] };
};
const shaveHero = (f: number) => {
  const s = shaveState(f), t = f / 30;
  const base = { pose: [{ pose: "stand" }, { pose: LEAN }] as PoseInput, t, look: s.look, position: HP, rotationY: HROT };
  const headM = youMats(base).head;
  // razor head on the skin: stroke 0 down the right cheek, stroke 1 across under the chin
  let az: number, y: number;
  if (f < ST.s0[1] + 1) { az = -0.72; y = mix(-0.04, -0.2, s.p0); }
  else if (f < ST.s1[0]) { const k = ss(ST.s0[1], ST.s1[0], f); az = mix(-0.7, -0.48, k); y = mix(-0.205, -0.16, k); }
  else { az = mix(-0.48, 0.42, s.p1); y = mix(-0.16, -0.2, s.p1); }
  const skin = headPoint(headM, az, y);
  const handDir = skin.n.clone().multiplyScalar(0.6).add(new THREE.Vector3(0.5, -0.6, 0)).normalize();
  const wrist = skin.p.clone().addScaledVector(handDir, 0.13);
  const restR: V3 = [0.22, 0.95, 0.62];                           // the razor hand down at the basin edge
  const wR = mix3([wrist.x, wrist.y, wrist.z], restR, s.away);
  // passport hand: on the counter edge, onto the passport, up beside the face
  const restL: V3 = [-0.24, BATH.counterY + 0.03, 0.5];
  const g = gripWorld(f);
  const wL = mix3(restL, g, s.grab);
  const p = {
    ...base,
    reachR: { hand: toP(wR, HP, HROT), pole: [-0.7, -0.5, 0.2] as V3, rot: [-30, 40, 0] as V3 },
    reachL: { hand: toP(wL, HP, HROT), pole: [0.8, -0.3, 0.2] as V3, rot: [-20 - 50 * s.lift, -10 - 60 * s.lift, 0] as V3 },
  };
  return { s, p, headM, skin, handDir };
};
/** passport matrix: flat on the counter -> upright beside his face, its photo to the mirror */
const Q_FLAT = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)));
const Q_UP = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1)))
  .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0.1, -0.03)));
const passMatrix = (f: number) => {
  const k = ss(ST.lift[0] + 3, ST.lift[1], f);
  const q = Q_FLAT.clone().slerp(Q_UP, k);
  const arc = Math.sin(Math.PI * k) * 0.05;
  const p = new THREE.Vector3(...mix3(ONCOUNTER, HOLD, k)).add(new THREE.Vector3(0, 0, -arc));
  // a slight hand sway while he holds it
  p.y += 0.003 * Math.sin(f * 0.21) * k;
  return new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1));
};
const gripWorld = (f: number): V3 => { const v = new THREE.Vector3(...GRIP).applyMatrix4(passMatrix(f)); return [v.x, v.y, v.z]; };

const ShaveScene: React.FC<{ f: number }> = ({ f }) => {
  const photo = usePassportPhoto();
  const { s, p, headM, skin } = shaveHero(f);
  const hR = youHand(p, -1, [0, -0.07, 0.03]);
  const rm = razorMatrix(skin.p, skin.n, hR);
  // after the strokes the razor is just in his hand
  const razor = s.away > 0.02 ? new THREE.Matrix4().compose(hR, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 0, 0.2)), new THREE.Vector3(1, 1, 1)) : rm;
  const { expr, blink } = f < 654 ? swapExpr(f, 634, "tense", "wary") : swapExpr(f, 654, "wary", "grim");
  return (
    <>
      <LookRig look="interior" keyColor="#fff1dc" keyI={2.3} sunWorld={[0.25, 0.9, -1]} target={[0, 1.2, 0.6]} shadowSize={2.5}
        sky="#f4efe6" ground="#9a8f86" fillI={0.9} bg="#e8e4dc" envI={0.45} />
      <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.45} rotation={0} />
      {/* the vanity lamp over the mirror (behind the camera) and the frosted window behind him */}
      <pointLight position={[0, 2.1, 0.12]} color="#ffe6c4" intensity={2.2} distance={3} decay={2} />
      <WindowLight />
      <Bathroom />
      <You spec={specAt(f)} {...p} expr={expr} blink={blink} seed={3} />
      <Foam headM={headM} prog={[s.p0, s.p1]} />
      <Razor m={razor} foam={s.away < 0.5} />
      <Passport matrix={passMatrix(f)} photo={photo} />
      <PhotoHead />
    </>
  );
};


// ---------------------------------------------------------------- D4b: into town
const CAR_Z = 2.4;
/** the old car's x along the eastbound lane (it overtakes the camera at ~13 m/s, easing to ~10 m/s) */
const carX = (f: number) => { const t = (f - 678) / 30; return -113.4 + 13.2 * t - 1.6 * t * t; };
const RoadScene: React.FC<{ f: number }> = ({ f }) => {
  const x = carX(f), spin = (x + 113.4) / CAR_R.sedan;
  return (
    <>
      <TownLight target={[-104, 1, 4]} shadowSize={22} />
      <MainStreet coupe={false} lights={false} />
      <ArrivalRoad />
      <WelcomeSign />
      <OldCar kind={OLD_CAR.kind} color={OLD_CAR.color} dust={OLD_CAR.dust} position={[x, -0.15, CAR_Z]} yaw={Math.PI / 2} spin={spin} seed={7} />
    </>
  );
};

// ---------------------------------------------------------------- D4c: main street, nobody knows him
const HM: V3 = [-37.6, 0, -6.35];
const MAIN_SPEC = heroAt(1);
const PARK: V3 = [-41.4, TOWN.road, -TOWN.park];
const StreetScene: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30, lf = f - S4.c;
  // he looks round the street (to his left, then right), then a tense set face; a tug at the cap brim (hiding)
  const yaw = mix(mix(32, -26, ss(S4.c - 6, 726, f)), -6, ss(726, 740, f));
  const { expr, blink } = swapExpr(f, 723, "wary", "tense");
  const tug = ss(724, 730, f) * (1 - ss(734, 741, f));
  const p = {
    pose: [{ pose: "stand" }, { pose: { spine: [2, 0, 0], hipL: [0, 0, 4], hipR: [0, 0, -4] } as PoseDef }] as PoseInput, t,
    look: [yaw, 4, 0] as [number, number, number], position: HM, rotationY: 8,
    // the tug: the hand on the side of the cap (the wrist beside the head, above the ear), curling over and pulling it down
    reachR: tug > 0.01 ? { hand: mix3([-0.2, 0.95, 0.05], [-0.245, 1.62 - 0.015 * ss(728, 732, f), 0.05], tug), pole: [-0.9, 1.1, 0.3] as V3, rot: [0, 0, -70 * tug] as V3 } : undefined,
  };
  // two locals walk past behind him (west, then east), never looking his way
  const w1x = -35.6 - WALK.speed * lf / 30, w2x = -40.2 + WALK.speed * 0.95 * lf / 30;
  return (
    <>
      <TownLight target={[-37, 1, -5]} shadowSize={14} />
      <MainStreet coupe={false} skipCars={(i) => i === 1} />
      <OldCar kind={OLD_CAR.kind} color={OLD_CAR.color} dust={OLD_CAR.dust} position={PARK} yaw={Math.PI / 2} seed={7} />
      <You spec={MAIN_SPEC} {...p} expr={expr} blink={blink} seed={3} />
      <Person who="mum" pose="walk" t={t + 0.3} position={[w1x, 0, -8.55]} rotationY={-90} look={[0, -4, 0]} />
      <Person who="grandpa" pose="walk" t={t * 0.95} position={[w2x, 0, -7.65]} rotationY={90} look={[-6, 0, 0]} />
    </>
  );
};

export function shotsD4(): Shot[] {
  const { a, b, c, end } = S4;
  // v5 (flicker pass 2026-12-07): no whip from his face to the page; ONE slow push over the whole shot, steady speed,
  // from his face (the shave) to a two-shot of his cheek and the held passport (photo + new name readable)
  const camA0: V3 = [0.03, 1.5, -0.4], lookA0: V3 = [-0.03, 1.4, 0.88];
  const page: V3 = [HOLD[0], HOLD[1] - 0.046, HOLD[2] - 0.006];
  const lookA1: V3 = [-0.16, 1.45, 0.72], camA1: V3 = [-0.13, 1.47, -0.2];
  const focus = (f: number): V3 => mix3([0, 1.5, 0.74], page, ss(628, 648, f));
  return [
    {
      id: "D4a-shave", from: a, to: b, xfade: 12, look: "interior", ink: false, bloom: 0.45, fov: 30,
      cam: [{ f: a, pos: dolly(camA0, camA1, a, b, cruise(0.22)), look: dolly(lookA0, lookA1, a, b, cruise(0.22)), fov: (f) => mix(41, 38, cruise(0.22)((f - a) / (b - a))) }],
      dof: { blur: (f) => mix(7, 9, ss(626, 660, f)), focus },
      scene: ({ f }) => <ShaveScene f={f} />,
    },
    {
      id: "D4b-road", from: b, to: c, look: "day", ink: false, bloom: 0.4, fov: 62,
      cam: [{ f: b, pos: dolly([-114.6, 0.95, 4.15], [-113.6, 1.6, 4.0], b, c + 8), look: dolly([-90, 2.4, 6.6], [-90, 3.1, 6.9], b, c + 8), fov: 62 }],
      dof: { blur: 0 },
      scene: ({ f }) => <RoadScene f={f} />,
    },
    {
      id: "D4c-main", from: c, to: end, look: "day", ink: false, bloom: 0.4, fov: 46,
      cam: [{ f: c, pos: dolly([-35.9, 1.72, -1.0], [-36.5, 1.7, -1.7], c, end + 6), look: dolly([-38.0, 1.2, -6.6], [-38.0, 1.28, -6.6], c, end + 6), fov: 44 }],
      dof: { blur: 6, focus: [HM[0], 1.55, HM[2]] },
      scene: ({ f }) => <StreetScene f={f} />,
    },
  ];
  void glide; void W; void SIGN;
}
