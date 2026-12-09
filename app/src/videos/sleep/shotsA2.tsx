// What If 05 "No Sleep" - draft 2 (agent A, v2 time base: timeline2.ts): the new sad final shot, replacing draft 1's
// A15 (young him raising an eyebrow - the owner: "in the end the body language of a character should show that he
// suffers or is sad").
//   A16-sad [SEG2.question, TOTAL)  "Would you give up sleep? ... Follow for more.": the loop - the same couch at 3 AM as
//     the hook, TV glow, the clock at 3:00, but it is him at seventy, alone. He sits on the window end of the couch, the
//     other half (where the hook's hero sat with the pillow) empty; slumped forward, shoulders down, head low, a full
//     bowl of cereal untouched in his lap, staring at nothing. After "sleep?" a slow tired sigh: the chest lifts, then
//     sinks lower than before and the head drops (inhale ~sleep>+1..+12, exhale ..+36); his sad eyes stay on nothing.
//     Slow push in from the TV end. Composed in the band y ~850-1420 (the question titles sit above, the
//     Follow sign below, no captions); the picture fades to black at the end (coordinator).
import React from "react";
import type { Shot } from "../../engine/Stage";
import { You } from "../../cast/You";
import type { PoseDef } from "../../cast/rig";
import { LR, LivingRoom, LivingLight, CerealBowl, Spoon } from "../../world/sleep/parents";
import { heroAt, HERO_SEED } from "./cast";
import { SEG2, TOTAL } from "./timeline2";
import { exprSeq, ss, lerp, toWorld, V3, D2R } from "./shotsA_kit";

const OLD = heroAt(3);
const S0 = SEG2.question;
/** his seat: the cushion at the window end of the couch (world -x); he faces the TV (-z) */
const OP: V3 = [-0.52, 0, 1.36];
const OYAW = 180;
/** the sigh after "sleep?" */
// draft 4: the question is cut, the shot is a silent tail - the sigh comes right after the cut (S0 = 1900)
const INH: [number, number] = [S0 + 8, S0 + 19];
const EXH: [number, number] = [S0 + 19, S0 + 43];
/** person space: the bowl rests on his lap, both hands loosely round it */
const BOWL: V3 = [0.0, 0.6, 0.36];
const HAND_L: V3 = [0.12, 0.63, 0.34];
const HAND_R: V3 = [-0.12, 0.63, 0.35];

/** slumped forward on the couch: elbows near the knees, shoulders rounded, head low (the spec's stoop adds more) */
function sadPose(inh: number, drop: number): PoseDef {
  return {
    root: [0, LR.couch.seatTop - 0.73, 0.05], pelvis: [2, 0, 0],
    spine: [16 - 5 * inh + 3 * drop, 0, 1.5], neck: [5 - 3 * inh + 1 * drop, 0, 0], head: [0 - 4 * inh + 1 * drop, -3, 2],
    hipL: [-80, 0, 9], hipR: [-80, 0, -9],
    ikFL: { ankle: [0.16, 0.08, 0.5], pole: [0.3, 1.0, 1.2], yaw: 10 }, ikFR: { ankle: [-0.15, 0.08, 0.47], pole: [-0.3, 1.0, 1.2], yaw: 8 },
    ikL: { hand: HAND_L, pole: [0.9, -0.3, -0.3], rot: [0, 0, 70] },
    ikR: { hand: HAND_R, pole: [-0.9, -0.3, -0.3], rot: [0, 0, -70] },
  };
}

const OldAlone: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const inh = ss(INH[0], INH[1], f) * (1 - ss(EXH[0], EXH[1], f));
  const drop = ss(EXH[0], EXH[1] + 6, f);
  // a slow sinking of the gaze over the whole shot, a little more after the sigh
  const look: [number, number, number] = [lerp(-4, -7, ss(S0, TOTAL, f)), lerp(-2, -5, ss(S0, INH[0], f)) - 1 * drop + 3 * inh, 0];
  const e = exprSeq(f, [[0, "sad"]]);   // ("tired" read as a smirk on the old face: sad throughout, the body does the rest)
  const bowlW = toWorld(OP, OYAW, BOWL);
  // the spoon rests in the bowl, handle over the rim toward his right hand
  const spoonPos = toWorld(OP, OYAW, [BOWL[0] - 0.02, BOWL[1] + 0.05, BOWL[2] + 0.01]);
  return (
    <>
      <LivingRoom f={f} win={0} />
      <LivingLight f={f} target={[OP[0], 0.9, OP[2]]} tv={0.9} />
      <You spec={OLD} seed={HERO_SEED} pose={sadPose(inh, drop)} t={t} position={OP} rotationY={OYAW} look={look} expr={e.expr} blink={e.blink}
        light={{ tint: 0.85, gain: 0.85 }} />
      <CerealBowl position={bowlW} full={0.85} />
      <Spoon position={spoonPos} rotation={[-70 * D2R, (OYAW - 60) * D2R, 0]} />
    </>
  );
};

export const shotsA2 = (): Shot[] => [
  {
    id: "A16-sad", from: S0, to: TOTAL, look: "night", bloom: 0.5,
    cam: [
      { f: S0, cut: true, pos: [-0.72, 0.82, -1.75], look: [-0.6, 1.3, 1.3], fov: 50 },
      { f: S0, dur: TOTAL - S0, pos: [-0.71, 0.82, -1.52], look: [-0.6, 1.29, 1.3], fov: 50 },
    ],
    scene: ({ f }) => <OldAlone f={f} />,
  },
];
