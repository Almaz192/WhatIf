// What If 05 "No Sleep", agent B: s5 "You marry her." [SEG.s5, SEG.s6): ONE composition - a small backyard wedding at golden
// hour. He (navy suit) and she (white dress, flowers in her hair, a little bouquet) stand under a flower arch holding hands,
// turned toward each other, both beaming; the officiant (grandpa) behind them and two guests at the edges clap; petals fall,
// string lights glow. Slow push-in. "marry" 721.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { dolly } from "../../engine/camera";
import { You, youMats, youPoint } from "../../cast/You";
import { PEOPLE } from "../../cast/people";
import type { IK, PoseInput } from "../../cast/rig";
import { WeddingYard, Petals, Bouquet } from "../../world/sleep/wedding";
import { heroAt, wifeAt, HERO_SEED, WIFE_SEED, castScale } from "./cast";
import { SEG } from "./timeline";
import { ss, lerp, toP, chain } from "./shotsBkit";

type V3 = [number, number, number];
const F0 = SEG.s5, F1 = SEG.s6;
const HERO = heroAt(1, { wedding: true });
const WIFE = wifeAt(0, { wedding: true });
const WK = castScale(WIFE);
const LIGHT = { gain: 1.0, tint: 0.5 };
const HERO_AT: V3 = [-0.37, 0, 0], HERO_ROT = 24;
const WIFE_AT: V3 = [0.37, 0, 0.02], WIFE_ROT = -24;
const HOLD: V3 = [0.0, 1.02, 0.14];             // where the joined hands meet (world)
const OFFICIANT_AT: V3 = [0.0, 0, -1.7];
const clapAt = (f: number) => 0.5 + 0.5 * Math.sin(f * 0.7);

const Wedding: React.FC<{ f: number }> = ({ f }) => {
  const lf = f - F0;
  const sway = Math.sin(lf * 0.09) * 1.5;
  // the joined hands: his left (+x of him) and her right (-x of her), a hair apart so the mittens touch without crossing
  const hl: IK = { hand: toP([HOLD[0] - 0.04, HOLD[1], HOLD[2]], HERO_AT, HERO_ROT), pole: [0.6, -0.3, -0.4], rot: [-70, 0, 0] };
  const wr: IK = { hand: toP([HOLD[0] + 0.045, HOLD[1] - 0.01, HOLD[2] + 0.02], WIFE_AT, WIFE_ROT, WK), pole: [-0.6, -0.3, -0.4], rot: [-70, 0, 0] };
  const wl: IK = { hand: toP([WIFE_AT[0] + 0.28, 0.98, WIFE_AT[2] + 0.2], WIFE_AT, WIFE_ROT, WK), pole: [0.6, -0.2, -0.4], rot: [-60, 0, 0] };
  const eh = chain(f, [[0, "smile"], [F0 + 14, "laugh"], [F0 + 27, "smile"]]);
  const ew = chain(f, [[0, "smile"], [F0 + 10, "laugh"], [F0 + 24, "tender"]]);
  const hp = { pose: "stand" as PoseInput, t: f / 30, reachL: hl, look: [-12 + sway, 6, 0] as [number, number, number], position: HERO_AT, rotationY: HERO_ROT };
  const wp = { pose: "stand" as PoseInput, t: f / 30, reachR: wr, reachL: wl, look: [12 - sway, 6, 0] as [number, number, number], position: WIFE_AT, rotationY: WIFE_ROT, scale: WK };
  const wm = youMats(wp);
  const bp = new THREE.Vector3(0, -0.07, 0.02).applyMatrix4(wm.haL);
  const clap = clapAt(f);
  const gHands = (s: 1 | -1): IK => ({ hand: [s * lerp(0.2, 0.03, clap), 1.14, 0.3], pole: [s * 0.6, -0.1, -0.4], rot: [-60, s * -30, 0] });
  const guest = (spec: typeof PEOPLE.mum, at: V3, rot: number, seed: number, e: ReturnType<typeof chain>, k = 1) => (
    <You spec={spec} pose="stand" t={f / 30 + seed} reachL={gHands(1)} reachR={gHands(-1)} expr={e.expr} blink={e.blink} look={[rot > 0 ? -8 : 8, 4, 0]} position={at} rotationY={rot} scale={(spec.height ?? 1) * k} light={LIGHT} seed={seed} />
  );
  return (
    <>
      <WeddingYard />
      <You spec={HERO} {...hp} expr={eh.expr} blink={eh.blink} light={LIGHT} seed={HERO_SEED} />
      <You spec={WIFE} {...wp} expr={ew.expr} blink={ew.blink} light={LIGHT} seed={WIFE_SEED} />
      <Bouquet p={[bp.x, bp.y - 0.02, bp.z]} s={1.1} />
      <You spec={PEOPLE.grandpa} pose="stand" t={f / 30 + 3} reachL={{ hand: [0.1, 1.1, 0.26], pole: [0.5, -0.1, -0.4], rot: [-60, -20, 0] }} reachR={{ hand: [-0.12, 1.12, 0.22], pole: [-0.5, -0.1, -0.4], rot: [-60, 20, 0] }} expr="smile" look={[0, 2, 0]} position={OFFICIANT_AT} rotationY={0} scale={PEOPLE.grandpa.height ?? 1} light={LIGHT} seed={19} />
      {guest(PEOPLE.mum, [-1.12, 0, -1.2], 14, 5, chain(f, [[0, "smile"], [F0 + 12, "laugh"]]))}
      {guest(PEOPLE.dad, [1.15, 0, -1.2], -14, 13, chain(f, [[0, "laugh"]]))}
      <Petals f={f} f0={F0} />
    </>
  );
};
void youPoint;

export const shotsB5 = (): Shot[] => [
  {
    id: "B5-wedding", from: F0, to: F1, look: "golden", ink: false, bloom: 0.85, fov: 40,
    grade: { from: "golden" as const, to: "interior" as const, t: 0.25 },
    cam: [{ f: F0, pos: dolly([0.0, 1.42, 3.75], [0.0, 1.45, 3.4], F0 - 6, F1 + 14), look: dolly([0.0, 1.42, 0.0], [0.0, 1.45, 0.0], F0 - 6, F1 + 14), fov: 40 }],
    dof: { blur: 5, focus: [0, 1.4, 0.05] },
    scene: ({ f }) => <Wedding f={f} />,
  },
];
