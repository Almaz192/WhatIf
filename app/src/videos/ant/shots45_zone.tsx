// The location of shots 4-5 (one zone for both, so the time-lapse dissolve between them shows the same ground): the
// world's StoneZone / DuskZone recipe (MacroLights + Ground + Stone + MossCushion + Grit, + the lawn silhouettes at dusk)
// rebuilt from the exported world primitives with ONE ground centre and grit KEEP-OUTS around the action (the hero's
// marks, his run, the hiding spot in the slot, the centipede's path, the low camera spots), so no boulder ever sits in
// front of the lens or inside a body. Render-safe like the world zones (everything written during render).
import React from "react";
import { useStage } from "../../engine/context";
import {
  Grit, Ground, Lawn, MacroLights, MossCushion, Stone, STREET_HDRI_ROT, YARD, ZONES,
  moodOf, setClock, setThermal, useCamRange,
} from "../../world";
import type { MoodArg } from "../../world";
import type { V3 } from "./shots45_beats";
import { CENTI_PATH, GRIT_KEEP } from "./shots45_plan";

/** ground mesh centre shared by both shots (covers the gap, the moss, the pause, the slot and the sitting spot) */
export const ZONE45_C: V3 = [621, YARD.dirtY, 214];
/** keep-out circles: the plan's marks + the centipede's path (every ~3 AU) */
const KEEP: [number, number, number][] = [
  ...GRIT_KEEP,
  ...CENTI_PATH.filter((_, i) => i % 4 === 0).map((p) => [p[0], p[2], 2.2] as [number, number, number]),
];

export const Zone45: React.FC<{ mood: MoodArg; target: V3; keyScale?: number; lawn?: boolean; wind?: number }> = ({ mood, target, keyScale, lawn, wind = 0.3 }) => {
  const st = useStage();
  const m = moodOf(mood);
  // the procedural sky dome sits at 0.9 x far: with near 0.012 and far 60000 it is within float rounding of the far
  // plane and loses random triangles (holes showing the haze colour, e.g. frame 1600); far 3000 keeps a safe margin
  useCamRange(0.012, m.bg === "sky" ? 3000 : 60000);
  setClock(st.f, wind);
  setThermal(m.thermal);
  const sky = m.bg === "hdri" ? { intensity: m.bgI, rot: STREET_HDRI_ROT } : undefined;
  return (
    <>
      <MacroLights mood={m} target={target} keyScale={keyScale} shadowSize={44} />
      <Ground kind="dirt" center={ZONE45_C} sky={sky} r0={62} h0={0.24} />
      <Stone />
      <MossCushion center={ZONES.moss} mood={m} capsules={36} />
      {lawn ? <Lawn mood={m} center={[905, YARD.soilY, 210]} radius={70} spacing={5} dew={0} litter={0} seed={21} /> : null}
      <Grit center={ZONE45_C} radius={74} count={3600} kind="dirt" seed={45} sizes={[0.04, 1.25]} power={2.7} crackBoost={0.3} keep={KEEP} />
    </>
  );
};
