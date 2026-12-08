// What If 01 "Ant" v2 - segment 2-3 [SEG.rain, SEG.monster): RAIN + DEW (owner of this file + shots23_*.ts(x)).
// Plan, beats, the hero and the cameras: shots23_plan.ts. Sets: shots23_rain.tsx, shots23_dew.tsx; the ray-traced
// water drop shared by both: shots23_drop.tsx.
//   RAIN [SEG.rain, SEG.dew): out of the grey sky (hand-off from shots1) tilting down with the first giant drop, which
//     splashes into the puddle behind him (he flinches); the camera backs under a curled dry leaf: a glass-ball drop
//     bigger than him falls slowly beside him (side-on), an ant runs in under the leaf; drops come faster, a splash
//     beside him knocks him onto his seat, he scrambles up, runs at the lens and dives under the leaf; drops drum on it
//     (fear -> relief), the puddle fills behind him; the camera rises into a drip under the leaf (frame = water).
//   DEW [SEG.dew, SEG.monster): out of the big dew drop (frame = water) in the morning lawn as he walks up ("Thirsty?"
//     licks his lips), kneels, touches it - a ball of water sticks to his hand - sips (happy); "be careful": he reaches
//     again and the water stretches after his hand like gum; "like glue": it snaps, he shakes the hand, the blob won't
//     come off, an ant pulls its antenna out of a little drop; "fall in": he stands, his foot slides into the drop, he
//     windmills and grabs a blade - his face seen through the drop (oh no -> relief); push into the drop (-> shots4).
// Exports: shots23() -> Shot[] tiling [SEG.rain, SEG.monster) exactly; WiAnt2_23 (test composition, full TOTAL).
import React, { useRef } from "react";
import * as THREE from "three";
import { Shots } from "../../engine/Stage";
import type { Shot } from "../../engine/Stage";
import { You, youPoint, BLOB_LOCAL } from "../../cast";
import { MOOD_BLOOM, MOOD_DOF, moodGrade } from "../../world/moods";
import type { V3 } from "../../world/util";
import { B, CAM_D, CAM_R, DC, DR, R, R_BEATS, bridgeAmt, dropState, focusDew, focusRain, heroDew, heroRain, HeroState, tw } from "./shots23_plan";
import { RainSet } from "./shots23_rain";
import { DewSet } from "./shots23_dew";

const Hero: React.FC<{ h: HeroState; gref?: React.Ref<THREE.Group> }> = ({ h, gref }) => (
  <group ref={gref}>
    <You position={h.pos} rotationY={h.yaw} pose={h.pose} expr={h.expr} look={h.look} t={h.t} water={h.water} reachL={h.reachL} reachR={h.reachR} />
  </group>
);

// ================================================================ RAIN
const RainScene: React.FC<{ f: number }> = ({ f }) => {
  const g = useRef<THREE.Group>(null);
  const h = heroRain(f);
  return (
    <>
      <RainSet target={h.pos} hide={[]} />
      <Hero h={h} gref={g} />
    </>
  );
};
const shotRain: Shot = {
  id: "s23-rain", from: B.s2, to: B.s3, look: "day", ink: false, cam: CAM_R.keys,
  kicks: [[R.D1.n + 1, 0.35], [R_BEATS.K0, 0.9], [R.D2.n + 1, 0.25]],
  grade: moodGrade("rain"), bloom: MOOD_BLOOM.rain,
  dof: { blur: (f) => tw(f, [[B.s2, 4], [B.rain, 8], [B.rain + 20, 11], [B.s3 - 16, 11], [B.s3 - 2, 6]]), focus: focusRain },
  scene: ({ f }) => <RainScene f={f} />,
};

// ================================================================ DEW
const DewScene: React.FC<{ f: number }> = ({ f }) => {
  const g = useRef<THREE.Group>(null);
  const h = heroDew(f);
  const placed = { pose: h.pose, t: h.t, look: h.look, reachL: h.reachL, reachR: h.reachR, position: h.pos, rotationY: h.yaw };
  const ws = typeof h.water === "object" ? h.water.size : 0.6;
  const br = 0.068 * Math.cbrt(Math.max(0.05, ws));
  const hand = youPoint(placed, "haR", [BLOB_LOCAL[0], BLOB_LOCAL[1] - br * 0.3, BLOB_LOCAL[2]]).toArray() as V3;
  const foot = youPoint(placed, "ftR", [0, -0.04, 0.2]).toArray() as V3;
  const ds = dropState(f, hand, foot);
  // the hero is left out of the drops' background capture while he is in front of the big drop
  const cp = CAM_D.at(f).pos, hd = [h.pos[0], h.pos[1] + 0.8, h.pos[2]];
  const inFront = Math.hypot(cp[0] - hd[0], cp[1] - hd[1], cp[2] - hd[2]) < Math.hypot(cp[0] - DC[0], cp[1] - DC[1], cp[2] - DC[2]) + 0.3 - DR * 0;
  return (
    <>
      <DewSet target={h.pos} hide={inFront ? [g as React.RefObject<THREE.Object3D | null>] : []} s={{ hand, blob: br, foot, drop: ds, bridge: bridgeAmt(f) }} />
      <Hero h={h} gref={g} />
    </>
  );
};
const shotDew: Shot = {
  id: "s23-dew", from: B.s3, to: B.end, look: "day", ink: false, cam: CAM_D.keys, xfade: 6,
  grade: moodGrade({ from: "green", to: "sand", t: 0.22 }), bloom: MOOD_BLOOM.green,
  dof: { blur: (f) => tw(f, [[B.s3, 10], [B.s3 + 20, 14], [B.end - 10, 14], [B.end, 8]]), focus: focusDew },
  scene: ({ f }) => <DewScene f={f} />,
};

/** segment 2-3: tiles [SEG.rain, SEG.monster) exactly */
export function shots23(): Shot[] { return [shotRain, shotDew]; }
void MOOD_DOF;

// ================================================================ test composition (full TOTAL length)
export const WiAnt2_23: React.FC = () => <Shots shots={shots23()} />;
export { TOTAL as WI_ANT2_23_FRAMES } from "./timeline";
