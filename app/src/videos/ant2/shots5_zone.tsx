// Segment 5 location: the dirt round the hiding pebble at sunset -> night -> dawn, rebuilt from the world primitives
// (MacroLights + Ground + HidePebble + the big Stone + Grit + Litter) with the lawn's giant blades as a FAR backdrop
// (200+ AU toward the sun: outside the key light's shadow box, so they never shade the hero and the ground stays lit,
// long shadows included) and a clear gap in them along the sun line, so the low sun (and the dawn) is visible.
// Render-safe like the world zones (everything written during render).
import React from "react";
import { useStage } from "../../engine/context";
import { Grit, Ground, HidePebble, Lawn, Litter, MacroLights, Stone, YARD, litterAround, setClock, setThermal, useCamRange } from "../../world";
import type { Mood } from "../../world";
import type { V3 } from "./shots5_plan";
import { C1, CRUMBS, DAWN_ANTS, DAWN_AZ, E, H0, HUG, O, SUN_AZ, add3, dirAz } from "./shots5_plan";
import { SkyFill } from "./shots5_fx";

/** ground mesh centre (covers the mouth, the stand spot, the crumbs and every camera) */
export const ZC: V3 = [(H0[0] + C1[0]) / 2, YARD.dirtY, (H0[2] + C1[2]) / 2];
/** the gap in the far grass along the sun line (seen from the action, 200-560 AU out) */
const gap = (az: number, w: number): [number, number, number][] => Array.from({ length: 18 }, (_, i) => {
  const d = 190 + i * 26, p = add3(H0, dirAz(az), d);
  return [p[0], p[2], w * (10 + d * 0.05)] as [number, number, number];
});
const SUN_GAP = [...gap(SUN_AZ, 1), ...gap(DAWN_AZ, 0.8)];
/** grit keep-outs: the crawl line, the stand spot, the crumbs, the ants, the low cameras */
const KEEP: [number, number, number][] = [
  [E[0], E[2], 1.6], [E[0] + O[0] * 1.2, E[2] + O[2] * 1.2, 1.6], [H0[0], H0[2], 1.8], [HUG[0], HUG[2], 1.6],
  ...CRUMBS.map((c) => [c.p[0], c.p[2], 0.6 + c.s] as [number, number, number]),
  ...DAWN_ANTS.map((a) => [a.p[0], a.p[2], 1.6] as [number, number, number]),
];
const LITTER = litterAround(ZC, 34, 23, { leaves: 3, seeds: 3, crumbs: 26, keep: [[ZC[0], ZC[2], 7]] });

export const Zone5: React.FC<{ mood: Mood; target: V3; wind?: number }> = ({ mood, target, wind = 0.16 }) => {
  const st = useStage();
  // far 3000: the sky dome sits at 0.9 x far; a far plane much bigger than that loses dome triangles (v1 note)
  useCamRange(0.012, 3000);
  setClock(st.f, wind);
  setThermal(mood.thermal);
  return (
    <>
      <MacroLights mood={mood} target={target} shadowSize={26} />
      <SkyFill target={target} color={mood.hemiSky} intensity={0.55 * (1 - mood.thermal)} />
      <Ground kind="dirt" center={ZC} r0={44} h0={0.22} />
      <HidePebble />
      <Stone />
      <Lawn mood={mood} center={[960, YARD.soilY, 310]} radius={140} spacing={7} dew={0} litter={0} seed={53} scale={1.4} keep={SUN_GAP} />
      <Grit center={ZC} radius={44} count={3000} kind="dirt" seed={61} sizes={[0.04, 1.1]} power={2.7} crackBoost={0} keep={KEEP} />
      <Litter items={LITTER} />
    </>
  );
};
