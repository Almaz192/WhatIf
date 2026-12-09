// What If 05 "No Sleep": agent C, s11 "Sleep wasn't stealing your time. It was giving you tomorrow."
//   C11a-door  [s11, 1325)  the parents' bedroom at night, from the foot of the bed (as C6c): he stands older in the lit
//                           doorway, a hand on the jamb, looking at his wife and their daughter asleep in the big bed
//                           (the kid sneaked in); wistful.
//   C11b-sun   [1325, s12)  the same frame, sunrise: the hall light off, warm low sun from the window; the daughter
//                           sits up first (1327-1340) and smiles at him, his wife sits up and stretches with a yawn
//                           (1328-1356) then smiles ("tomorrow" 1341). He stays in the doorway, unchanged.
// Sound cues: room tone + a far clock 1269-1325, a soft swell / birds at the cut to sunrise 1325, duvet rustle 1328-1340,
// the wife's yawn 1340-1352, the kid's giggle 1344.
import React from "react";
import type { Shot } from "../../engine/Stage";
import { You } from "../../cast/You";
import { Person } from "../../cast/people";
import type { IK } from "../../cast/rig";
import { heroAt, wifeAt, daughterAt, HERO_SEED, WIFE_SEED, DAUGHTER_SEED, castScale } from "./cast";
import { Bedroom, MB } from "../../world/sleep/house";
import { BedDuvet, Placed } from "../../world/sleep/houseDuvet";
import { BED0 } from "../../world/inv/bedroomPoses";
import type { V3 } from "../../world/sleep/houseKit";
import { SEG } from "./timeline";
import { ss, lerp, exprSeq, RoomRig, norm3 } from "./shotsC_kit";
import { BedroomNightLights, wifeAsleep, bedDef } from "./shotsC_baby";

const HERO = heroAt(2);
const WIFE = wifeAt(1);
const KID = daughterAt(1);
const F = { sun: 1325 };

const KS = castScale(KID);
const KID_P: V3 = [-0.63, 0.618 * (1 - KS), MB.pillows[0][1] + 0.75 * KS + 0.02];
const kidState = (f: number, up: number): Placed => ({ pose: [{ pose: bedDef({ ...BED0, up, t: f / 30 + 1.3 }, 1 - ss(0, 0.35, up)) }], t: f / 30 + 1.3, position: KID_P, rotationY: 0, scale: KS, look: [lerp(14, 50, ss(1334, 1344, f)), lerp(0, 6, up)] });
const wifeState = (f: number, up: number, stretch: number): Placed => {
  const w = wifeAsleep(f);
  return { ...w, pose: [{ pose: bedDef({ ...BED0, up, stretch, t: f / 30 }, 1 - ss(0, 0.35, up)) }], look: [lerp(-10, 30, ss(1350, 1358, f)), lerp(0, 6, up)] };
};

/** him in the doorway: standing, the right hand up on the left jamb, the left arm hanging */
const DOOR_P: V3 = [MB.doorSpot[0] - 0.1, 0, MB.doorSpot[2] - 0.02];
const JAMB: IK = { hand: [-0.27, 1.28, 0.02], pole: [-0.9, -0.3, -0.2], rot: [0, 0, -80] };
const himProps = (f: number) => ({ pose: "stand" as const, t: f / 30, position: DOOR_P, rotationY: 0, reachR: JAMB, look: [-22, -8] as [number, number] });

function shotNight(): Shot {
  return {
    id: "C11a-door", from: SEG.s11, to: F.sun, look: "night", ink: false, bloom: 0.6,
    cam: [
      { f: SEG.s11, cut: true, pos: [0.1, 1.86, 2.95], look: [0.06, 0.95, -1.9], fov: 42 },
      { f: SEG.s11, dur: F.sun - SEG.s11, pos: [0.1, 1.84, 2.72], look: [0.06, 0.96, -1.9], fov: 42 },
    ],
    dof: { blur: 5, focus: [0.3, 1.0, -1.8] },
    scene: ({ f }) => {
      const w = wifeAsleep(f), k = kidState(f, 0);
      return (
        <>
          <BedroomNightLights />
          <Bedroom f={f} hall={1} />
          <Person spec={WIFE} seed={WIFE_SEED} {...w} scale={1} expr="asleep" />
          <Person spec={KID} seed={DAUGHTER_SEED} {...k} scale={1} expr="asleep" />
          <BedDuvet bed={MB.bed} bodies={[w, { ...k, spec: KID }]} top={-1.32} />
          <You spec={HERO} seed={HERO_SEED} {...himProps(f)} {...exprSeq(f, [[SEG.s11, "tired"], [1290, "wistful"]])} />
        </>
      );
    },
  };
}

const SUN: V3 = norm3([-1, 0.32, 0.35]);
function shotSun(): Shot {
  return {
    id: "C11b-sun", from: F.sun, to: SEG.s12, look: "golden", ink: false, bloom: 0.55, grade: "golden",
    cam: [
      { f: F.sun, cut: true, pos: [0.1, 1.84, 2.72], look: [0.06, 0.96, -1.9], fov: 42 },
      { f: F.sun, dur: SEG.s12 - F.sun, pos: [0.09, 1.82, 2.55], look: [0.06, 0.97, -1.9], fov: 42 },
    ],
    dof: { blur: 5, focus: [-0.5, 0.95, -1.5] },
    scene: ({ f }) => {
      const wUp = ss(1328, 1344, f) * 0.85, wSt = ss(1338, 1346, f) * (1 - ss(1352, 1358, f));
      const kUp = ss(1327, 1340, f);
      const w = wifeState(f, wUp, wSt), k = kidState(f, kUp);
      return (
        <>
          <RoomRig look="golden" keyDir={SUN} target={[-0.5, 0.8, -1.3]} color="#ffc98e" keyI={2.2} sky="#e8d2bc" ground="#6a5444" fillI={0.75} shadow={5} />
          <pointLight position={[MB.X0 + 0.5, 1.5, (MB.win.a0 + MB.win.a1) / 2]} color="#ffcf98" intensity={2.4} distance={5} decay={1.4} />
          <Bedroom f={f} hall={0} view={1} />
          <Person spec={WIFE} seed={WIFE_SEED} {...w} scale={1} {...exprSeq(f, [[F.sun, "asleep"], [1340, "yawn"], [1354, "smile"]])} />
          <Person spec={KID} seed={DAUGHTER_SEED} {...k} scale={1} {...exprSeq(f, [[F.sun, "asleep"], [1333, "smile"]])} />
          <BedDuvet bed={MB.bed} bodies={[w, { ...k, spec: KID }]} top={lerp(-1.32, -0.85, Math.max(wUp / 0.85, kUp))} />
          <You spec={HERO} seed={HERO_SEED} {...himProps(f)} {...exprSeq(f, [[F.sun, "wistful"], [1346, "tender"]])} />
        </>
      );
    },
  };
}
export const shotsC11 = (): Shot[] => [shotNight(), shotSun()];
