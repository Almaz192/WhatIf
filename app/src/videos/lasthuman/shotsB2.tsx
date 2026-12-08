// What If 03 "Last Human", s2 [103, 198) "No cars. No planes. Just birds." (agent B). Morning of day 1 at the
// crossroad by his house: the sun low in the east, traffic lights blinking amber, the abandoned bus and cars (one door
// open) where their drivers vanished, an old contrail spreading and fading in the empty sky, pigeons on the asphalt.
//   B2a [103, 143)  xfade 12. Medium-wide at eye level: he stands on the zebra crossing among the stopped cars and
//                   slowly turns, uneasy; the camera glides from his left side round to a 3/4 front ("cars" 112).
//   B2b [143, 198)  cut on his look up. Low front angle: he looks up at the empty sky, the contrail fading over the
//                   street ("planes" 143); on "birds" (175) the pigeons at his feet burst up past him into the sky,
//                   he flinches and follows them with his eyes. The camera tilts up after them.
// Sound: amber relay ticks (each blink start, every 30 frames from 103), pigeons' wing claps from 175 to ~186.
import React from "react";
import type { Shot } from "../../engine/Stage";
import { orbit, tween } from "../../engine/camera";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { You } from "../../cast/You";
import type { PoseDef } from "../../cast/rig";
import { City } from "../../world/last/city";
import { AbandonedCars } from "../../world/last/cityCars";
import { Sky, SKY, skyFog, sunAt } from "../../world/last/sky";
import { Flock, flockAround } from "../../world/last/birds";
import { heroAt } from "./hero";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ENV_DAY = "world/hdri/kloofendal_overcast_puresky_2k.hdr";
const B2B = 143;
const H: V3 = [-2.4, 0, 8.6];             // he stands on the south zebra of the crossroad

/** morning light: the low sun down the east-west street, cool sky fill, fog into the horizon haze */
export const MorningRig: React.FC<{ target?: V3; shadow?: number }> = ({ target = [0, 0, 4], shadow = 48 }) => (
  <>
    <LookRig look="golden" background={false} sunWorld={SKY.morning.sunDir} target={target} shadowSize={shadow} keyColor="#ffe3c2" keyI={3.1}
      sky="#b9cfe9" ground="#8d8478" fillI={0.75} fog={[skyFog(SKY.morning), 140, 1700]} envI={0.5} />
    <HDRI path={ENV_DAY} intensity={0.42} rotation={30} />
  </>
);

/** uneasy stand: shoulders a little up, arms close, weight shifting */
const UNEASY: PoseDef = { spine: [3, 0, 0], neck: [2, 0, 0], shL: [4, 0, 5], shR: [4, 0, -5], elL: -22, elR: -18, hipL: [0, 0, 3], hipR: [0, 0, -3] };
const FLOCK = flockAround([H[0] + 0.4, 0, H[2] + 1.6], 13, 2.1, 175, 180).filter((b) => b.p[2] > H[2] - 0.6);
const CONTRAIL = { from: sunAt(66, 21), to: sunAt(122, 47) };

export function shotsB2(): Shot[] {
  const a: Shot = {
    id: "B2a-cross", from: SEG.s2, to: B2B, xfade: 12, look: "golden", ink: false, bloom: 0.45,
    cam: [
      { f: SEG.s2, pos: orbit([H[0], 0, H[2]], 5.6, 1.5, 322, 350, SEG.s2, SEG.s2 + 64, (u) => u * u * (3 - 2 * u)),
        look: (f) => { const k = ss(SEG.s2, SEG.s2 + 64, f); return [0.4 - 0.6 * k, 1.75, 5.0 - 0.6 * k] as V3; }, fov: 44 },
    ],
    dof: { blur: 6, focus: [H[0], 1.5, H[2]] },
    scene: ({ f }) => {
      const turn = ss(SEG.s2 + 2, B2B + 14, f);
      return (
        <>
          <MorningRig target={[0, 0, 4]} />
          <Sky state={SKY.morning} contrail={{ ...CONTRAIL, amount: 0.7, age: 0.45 }} />
          <City day={1} f={f} />
          <AbandonedCars />
          <You spec={heroAt(0)} pose={["stand", { pose: UNEASY, w: 1 }]} t={f / 30} expr={["curious", "scared", 0.3 + 0.15 * turn]}
            position={H} rotationY={262 + 52 * turn} look={[-22 + 46 * turn, 4, 0]} />
          <Flock birds={FLOCK} f={f} />
        </>
      );
    },
  };
  const b: Shot = {
    id: "B2b-sky", from: B2B, to: SEG.s3, look: "golden", ink: false, bloom: 0.45,
    cam: [
      { f: B2B, pos: (f) => [H[0] + 0.35 + 0.1 * ss(B2B, SEG.s3, f), 0.42 + 0.08 * ss(B2B, SEG.s3, f), H[2] - 3.6 + 0.35 * ss(B2B, SEG.s3, f)] as V3,
        look: (f) => [H[0] - 0.15, 2.25 + 1.6 * ss(W.birds - 2, SEG.s3 + 6, f), H[2] + 2.0] as V3, fov: 52 },
    ],
    dof: { blur: 4, focus: [H[0], 1.6, H[2]] },
    scene: ({ f }) => {
      const flinch = ss(W.birds + 1, W.birds + 5, f) * (1 - ss(W.birds + 9, W.birds + 18, f));
      const follow = ss(W.birds + 4, W.birds + 20, f);
      const lookY = tween(f, [[B2B, 6], [W.just, -4], [W.birds + 3, -14], [SEG.s3, 18]]);
      const lookP = tween(f, [[B2B, 26], [W.just, 14], [W.birds + 2, 10], [SEG.s3, 38]]);
      return (
        <>
          <MorningRig target={[0, 0, 8]} shadow={30} />
          <Sky state={SKY.morning} contrail={{ ...CONTRAIL, amount: 0.75 - 0.3 * ss(B2B, SEG.s3, f), age: 0.5 + 0.35 * ss(B2B, SEG.s3, f) }} />
          <City day={1} f={f} />
          <AbandonedCars />
          <You spec={heroAt(0)} pose={["stand", { pose: UNEASY, w: 1 - follow * 0.5 }, { pose: "flinch", w: flinch * 0.4, mask: "trunk" }]} t={f / 30}
            expr={f < W.birds + 1 ? ["curious", "wonder", 0.25] : ["scared", "curious", follow]}
            position={H} rotationY={178} look={[lookY, lookP, 0]} />
          <Flock birds={FLOCK} f={f} takeoff={W.birds} away={[0.15, 0, 1]} climb={58} />
        </>
      );
    },
  };
  return [a, b];
}
