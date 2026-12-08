// Zone roots: one element per colour zone of video 01 (lights + sky + ground + set dressing + clip range + clock).
// Put the hero (cast) and the creatures next to them. All take `frame` from the shot and the hero / shadow `target`.
import React from "react";
import { useStage } from "../engine/context";
import { StreetGiants } from "./giants";
import { Ground } from "./ground";
import { MacroLights, STREET_HDRI_ROT } from "./lights";
import { MoodArg } from "./moods";
import { Grit } from "./rocks";
import { CRATER, YARD, ZONES } from "./scale";
import { SandBurst, SandSlide } from "./crater";
import { DewLeaf, DewDropProps, Lawn, leafPoint } from "./grass";
import { MossCushion } from "./moss";
import { Stone } from "./stone";
import { blendMood, MOODS } from "./moods";
import { setThermal } from "./thermal";
import { setClock, setWet, useCamRange, V3 } from "./util";
import { moodOf } from "./moods";
import { StreetSet } from "./street3d";
import { Litter, litterAround } from "./props";
import { Rain, RainProps } from "./rain";
import { HidePebble } from "./stone";
import { HIDE, SHRINK_SPOT } from "./scale";

export type ZoneProps = {
  target?: V3;          // shadow box centre (the hero); default the zone centre
  mood?: MoodArg;       // default: the zone's own mood
  near?: number;        // camera near plane (default 0.012)
  far?: number;         // default 120000 (v2: the 3D street reaches ~100 m)
  scale?: number;       // hero scale k (street shrink: 350 -> 1)
  wind?: number;
  keyScale?: number;    // multiplies the key light (sun / moon)
};
const useZoneBase = (p: ZoneProps, mood: MoodArg) => {
  const st = useStage();
  useCamRange(p.near ?? 0.012, p.far ?? 120000);
  setClock(st.f, p.wind ?? 0.3);
  const m = moodOf(p.mood ?? mood);
  setThermal(m.thermal);
  // v2: no HDRI ground projection any more (the street around is real 3D; the far ground fades into the haze)
  const sky = undefined as { intensity: number; rot: number } | undefined;
  void STREET_HDRI_ROT;
  return { st, m, sky };
};

/** v2: the litter by the side-on shrink spot (coin, bottle cap, a fallen leaf, seeds, crumbs) */
export const SHRINK_LITTER = litterAround(SHRINK_SPOT, 70, 3, {
  leaves: 3, seeds: 5, crumbs: 40, cap: [SHRINK_SPOT[0] - 22, SHRINK_SPOT[2] - 24], coin: [SHRINK_SPOT[0] + 16, SHRINK_SPOT[2] + 22],
  keep: [[SHRINK_SPOT[0], SHRINK_SPOT[2], 3], [SHRINK_SPOT[0], SHRINK_SPOT[2] - 12, 3], [SHRINK_SPOT[0], SHRINK_SPOT[2] + 60, 6]],
});
/** 1 STREET (grey daylight): sidewalk slabs, joints, cracks, grit, curb + asphalt, dirt strip, the real 3D street
 *  (houses, car, lampposts, trees), passers-by, pure sky. v2: `center` = SHRINK_SPOT for the side-on shrink by the curb. */
export const StreetZone: React.FC<ZoneProps & { center?: V3; litter?: boolean; set?: boolean; giants?: boolean }> = (p) => {
  const { st, m, sky } = useZoneBase(p, "street");
  const c = p.center ?? ZONES.street, v2 = c === SHRINK_SPOT;
  return (
    <>
      <MacroLights mood={m} target={p.target ?? c} scale={p.scale ?? 1} keyScale={p.keyScale} />
      <Ground kind="street" center={c} sky={sky} />
      <Grit center={[c[0], 0, c[2] - 8]} radius={44} count={2600} kind="street" seed={v2 ? 9 : 7} sizes={[0.035, 1.1]} power={3.2} crackBoost={0.5}
        keep={v2 ? [[c[0], c[2] + 2, 2.2], [c[0], c[2] - 6, 2.2], [c[0], c[2] + 30, 2.5]] : [[0, 0.5, 1.6], [0.4, -4, 1.4]]} />
      {p.set ?? true ? <StreetSet /> : null}
      {p.litter ?? true ? <Litter items={SHRINK_LITTER} /> : null}
      {p.giants ?? true ? <StreetGiants frame={st.f} /> : null}
    </>
  );
};

const inPit = (x: number, z: number) => Math.hypot(x - CRATER.center[0], z - CRATER.center[2]) / CRATER.R;
const pitSand = (x: number, z: number) => { const t = inPit(x, z); return t < 0.95 ? 0.3 : t < 1.3 ? 1 : Math.max(0.12, 1 - (t - 1.3) * 0.9); };
const pitFree = (x: number, z: number) => (inPit(x, z) < 1.25 ? 0 : 1);

/** 2 CRATER (golden sand): the dirt strip by the sidewalk edge, the antlion pit with sand grains and rolling grains */
export const CraterZone: React.FC<ZoneProps & { bursts?: SandBurst[]; trickle?: number }> = (p) => {
  const { m, sky } = useZoneBase(p, "sand");
  const c = ZONES.crater, cc = CRATER.center;
  return (
    <>
      <MacroLights mood={m} target={p.target ?? c} scale={p.scale ?? 1} keyScale={p.keyScale} shadowSize={30} />
      <Ground kind="dirt" center={c} sky={sky} />
      <Grit center={cc} radius={24} count={14000} kind="sand" seed={17} sizes={[0.02, 0.16]} power={1.6} crackBoost={0} accept={pitSand} sink={0.4} />
      <Grit center={c} radius={70} count={2600} kind="dirt" seed={19} sizes={[0.05, 1.5]} power={2.8} crackBoost={0} accept={pitFree} />
      <SandSlide trickle={p.trickle ?? 160} bursts={p.bursts} />
    </>
  );
};

/** clearings in the lawn: around the dew leaf and along the hero's walk from ZONES.grass to the leaf */
export const GRASS_KEEP = (): [number, number, number][] => {
  const L = leafPoint(0, 8), a = ZONES.grass, out: [number, number, number][] = [[L[0], L[2], 9.0]];
  for (let i = 0; i <= 8; i++) { const t = i / 8; out.push([a[0] + (L[0] - a[0]) * t, a[2] + (L[2] - a[2]) * t, 5.5]); }
  return out;
};
/** 3 GRASS + DEW (soft green): lawn of tall blades with dew beads, the leaf with the big drop */
export const GrassZone: React.FC<ZoneProps & { drop?: Omit<DewDropProps, "mood">; dew?: number }> = (p) => {
  const { m, sky } = useZoneBase(p, "green");
  const c = ZONES.grass, mid: V3 = [(c[0] + ZONES.dew[0]) / 2, c[1], (c[2] + ZONES.dew[2]) / 2];
  return (
    <>
      <MacroLights mood={m} target={p.target ?? c} scale={p.scale ?? 1} keyScale={p.keyScale} shadowSize={34} />
      <Ground kind="lawn" center={mid} sky={sky} />
      <Lawn mood={m} center={mid} radius={115} keep={GRASS_KEEP()} dew={p.dew ?? 0.35} />
      <DewLeaf mood={m} {...p.drop} />
      <Grit center={mid} radius={60} count={1800} kind="soil" seed={29} sizes={[0.05, 0.9]} power={2.6} crackBoost={0} />
    </>
  );
};

/** 4 THE STONE (dark shadows): the flat stone with the dark gap, the moss cushion beside it, the hiding crack */
export const StoneZone: React.FC<ZoneProps & { moss?: boolean }> = (p) => {
  const { m, sky } = useZoneBase(p, "shadow");
  const c = ZONES.stone;
  return (
    <>
      <MacroLights mood={m} target={p.target ?? c} scale={p.scale ?? 1} keyScale={p.keyScale} shadowSize={40} />
      <Ground kind="dirt" center={c} sky={sky} r0={60} h0={0.24} />
      <Stone />
      <HidePebble />
      <Litter items={litterAround(HIDE.center, 40, 7, { leaves: 2, seeds: 2, crumbs: 12, keep: [[HIDE.center[0], HIDE.center[2], 9]] })} />
      {p.moss ?? true ? <MossCushion center={ZONES.moss} mood={m} /> : null}
      <Grit center={c} radius={70} count={3200} kind="dirt" seed={37} sizes={[0.04, 1.3]} power={2.6} crackBoost={0.6} keep={[[HIDE.center[0], HIDE.center[2], 6.5], [HIDE.center[0] + 1.4, HIDE.center[2] - 5.2, 3]]} />
    </>
  );
};

/** 5 DUSK + COLD: the same dirt by the stone and the hiding crack at sunset -> night (-> thermal view), grass
 *  silhouettes against the sky toward +x. night 0..1 blends dusk -> night, thermal 0..1 blends -> thermal. */
export const DuskZone: React.FC<ZoneProps & { night?: number; thermal?: number }> = (p) => {
  const mood = blendMood(blendMood(MOODS.dusk, MOODS.night, p.night ?? 0), MOODS.thermal, p.thermal ?? 0);
  const { m } = useZoneBase({ ...p, mood: p.mood ?? mood }, "dusk");
  const c = ZONES.dusk;
  return (
    <>
      <MacroLights mood={m} target={p.target ?? c} scale={p.scale ?? 1} keyScale={p.keyScale} shadowSize={44} />
      <Ground kind="dirt" center={c} r0={70} h0={0.26} />
      <Stone />
      <MossCushion center={ZONES.moss} mood={m} capsules={30} />
      <Lawn mood={m} center={[905, YARD.soilY, 210]} radius={70} spacing={5} dew={0} litter={0} seed={21} />
      <Grit center={c} radius={70} count={3200} kind="dirt" seed={43} sizes={[0.04, 1.3]} power={2.6} crackBoost={0.6} />
    </>
  );
};

/** v2 RAIN (grey, wet): drops falling like heavy glass blobs, crown splashes, puddles filling up, the ground darkens.
 *  `wet` 0..1 (default: follows the rain from f0), `rain` = Rain props (intensity, f0, fall, fill...). */
export const RainZone: React.FC<ZoneProps & { rain?: Partial<RainProps>; wet?: number; set?: boolean }> = (p) => {
  const { st, m } = useZoneBase(p, "rain");
  const c = ZONES.rain, f0 = p.rain?.f0 ?? -10000;
  setWet(p.wet ?? Math.min(1, Math.max(0, (st.f - Math.max(0, f0)) / 120 + (f0 < 0 ? 1 : 0))));
  return (
    <>
      <MacroLights mood={m} target={p.target ?? c} scale={p.scale ?? 1} keyScale={p.keyScale} shadowSize={34} />
      <Ground kind="dirt" center={c} />
      <Grit center={c} radius={60} count={3000} kind="dirt" seed={51} sizes={[0.04, 1.2]} power={2.7} crackBoost={0} />
      <Litter items={litterAround(c, 45, 13, { leaves: 3, seeds: 2, crumbs: 10, keep: [[c[0], c[2], 8]] })} />
      <Rain center={p.target ?? c} {...p.rain} />
      {p.set ?? true ? <StreetSet /> : null}
    </>
  );
};

/** v2 SUNSET -> NIGHT (-> thermal): a low side view on the dirt with the sun setting behind the lawn's giant blades
 *  (+x), long shadows toward the camera, photographed sunset sky; then a quick night. night / thermal 0..1. */
export const SunsetZone: React.FC<ZoneProps & { night?: number; thermal?: number; set?: boolean }> = (p) => {
  const mood = blendMood(blendMood(MOODS.dusk, MOODS.night, p.night ?? 0), MOODS.thermal, p.thermal ?? 0);
  const { m } = useZoneBase({ ...p, mood: p.mood ?? mood, wind: p.wind ?? 0.18 }, "dusk");
  const c = ZONES.sunset;
  return (
    <>
      <MacroLights mood={m} target={p.target ?? c} scale={p.scale ?? 1} keyScale={p.keyScale} shadowSize={48} />
      <Ground kind="dirt" center={c} r0={60} h0={0.25} />
      <Lawn mood={m} center={[c[0] + 72, YARD.soilY, c[2]]} radius={26} spacing={11} dew={0} litter={0} seed={33} scale={1.35} />
      <Lawn mood={m} center={[c[0] + 190, YARD.soilY, c[2]]} radius={110} spacing={6.5} dew={0} litter={40} seed={35} scale={1.45} />
      <Grit center={c} radius={60} count={3400} kind="dirt" seed={57} sizes={[0.04, 1.4]} power={2.5} crackBoost={0} keep={[[c[0] - 4, c[2] + 6, 9], [c[0] - 4, c[2] - 6, 7]]} />
      <Litter items={litterAround([c[0] + 20, c[1], c[2] - 10], 40, 17, { leaves: 2, seeds: 3, crumbs: 14, keep: [[c[0], c[2], 16]] })} />
      {p.set ?? true ? <StreetSet /> : null}
    </>
  );
};
