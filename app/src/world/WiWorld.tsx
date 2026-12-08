// WiWorld: test composition for the macro world of video 01 (not part of the video). Capsules stand in for the hero.
//   0-220    1 STREET: behind a normal-size person walking, shrink 350x onto the sidewalk, walk to the crack canyon,
//            camera dives into the crack's shadow (pass-through: shadow)
//   220-340  2 CRATER: out of the dark onto the dirt, to the antlion pit rim; a burst of sand slides in
//   340-490  3 GRASS + DEW: through a blade (pass-through: blade) into the lawn, to the leaf; the drop reaches for him
//   490-620  4 STONE: out of the moss cushion (pass-through: moss), the stone's dark gap; push into the dark (shadow)
//   620-800  5 DUSK + COLD: sunset over the dirt -> cold blue night -> thermal camera (cut at 740)
// Probe stills: inputProps { probe: { zone, pos, look, fov?, blur?, hero?, mood? } } render one view of a zone.
import React from "react";
import { getInputProps } from "remotion";
import { tween } from "../engine/camera";
import type { CamKey } from "../engine/camera";
import { Shots } from "../engine/Stage";
import type { Shot } from "../engine/Stage";
import { craterAngle } from "./crater";
import { dewDropCenter, DEW, leafPoint } from "./grass";
import { HeatGlow } from "./thermal";
import { moodGrade, MOOD_BLOOM, MOOD_DOF, MOOD_GRADES } from "./moods";
import { followCam, heroFocus, shrinkPath, walkPath } from "./paths";
import { yardHeight } from "./terrain";
import { HeroStandIn } from "./standin";
import { PassBlade, PassMoss, PassShadow } from "./wipes";
import { CraterZone, DuskZone, GrassZone, RainZone, StoneZone, StreetZone, SunsetZone } from "./zones";
import { HIDE_POINTS } from "./stone";
import { SHRINK_SPOT, ZONES } from "./scale";
import { add3 } from "./util";
import type { V3 } from "./util";

const g = (x: number, z: number): V3 => [x, yardHeight(x, z), z];

// ---------------------------------------------------------------- 1 street + shrink
const SH = shrinkPath({ f0: 0, fs: 40, f1: 150 });
const S1_END = 220, DIVE: CamKey = { f: 192, dur: 26, pos: [1.6, 1.0, -9.6], look: [3, -6, -14.5], fov: 48 };
const street: Shot = {
  id: "street", from: 0, to: S1_END, look: "day", ink: true, cam: [...SH.cam, DIVE],
  grade: moodGrade("street"), bloom: MOOD_BLOOM.street,
  dof: { blur: (f) => SH.blur(f), focus: (f) => SH.focus(Math.min(f, 186)) },
  scene: ({ f }) => (
    <>
      <StreetZone target={SH.pos(Math.min(f, 186))} scale={SH.k(f)} near={SH.near(f)} far={SH.far} />
      <HeroStandIn at={SH.pos(Math.min(f, 186))} yaw={SH.yaw(f)} scale={SH.k(f)} />
      <PassShadow keys={[DIVE]} at={DIVE.f} ahead={4.4} mood="street" size={1.6} />
    </>
  ),
};

// ---------------------------------------------------------------- 2 crater
const C0 = S1_END, C1 = 340;
const CP = walkPath([g(459, -225.5), g(464, -229.5), g(468.5, -232.6)], { f0: C0 + 6, speed: 0.05 });
const CK = followCam(CP, { back: 4.6, up: 3.4, side: 1.2, ahead: 10, lookH: -3.2, fov: 46 });
const crater: Shot = {
  id: "crater", from: C0, to: C1, look: "golden", ink: true, cam: CK, grade: moodGrade("sand"), bloom: MOOD_BLOOM.sand,
  dof: { blur: MOOD_DOF.sand, focus: heroFocus(CP) },
  scene: ({ f }) => (
    <>
      <CraterZone target={CP.pos(f)} bursts={[{ f: C0 + 70, angle: craterAngle(CP.pos(C1)), n: 140 }]} />
      <HeroStandIn at={CP.pos(f)} yaw={CP.yaw(f)} />
      <PassShadow keys={CK} at={C0 + 2} mood="sand" ahead={0.6} size={1.4} />
    </>
  ),
};

// ---------------------------------------------------------------- 3 grass + dew
const G0 = C1, G1 = 490;
const drop = dewDropCenter();
const lp = leafPoint(DEW.dropLocal[0] + 2.6, DEW.dropLocal[1] - 0.4);
const GP = walkPath([g(1088, -160), g(1093, -166), g(lp[0] + 0.6, lp[2] - 1.6), g(lp[0], lp[2])], { f0: G0, speed: 0.1 });
const GK = followCam(GP, { back: 3.6, up: 2.4, side: -1.0, ahead: 6, lookH: 0.4 });
const grass: Shot = {
  id: "grass", from: G0, to: G1, look: "day", ink: true, cam: GK, grade: moodGrade("green"), bloom: MOOD_BLOOM.green,
  dof: { blur: MOOD_DOF.green, focus: heroFocus(GP) },
  scene: ({ f }) => {
    const reach = tween(f, [[G1 - 45, 0], [G1 - 10, 1]]);
    const hand: V3 = [lp[0] + (drop[0] - lp[0]) * 0.45, drop[1] + 0.1, lp[2] + (drop[2] - lp[2]) * 0.45];
    return (
      <>
        <GrassZone target={GP.pos(f)} drop={{ pull: { at: hand, amount: reach } }} wind={0.12} />
        <HeroStandIn at={GP.pos(f)} yaw={GP.yaw(f)} />
        <PassBlade keys={GK} at={G0 + 4} mood="green" />
      </>
    );
  },
};

// ---------------------------------------------------------------- 4 stone
const T0 = G1, T1 = 620;
const TP = walkPath([g(607, 227.5), g(614, 229.3), g(621, 230.5), g(626.5, 231.5)], { f0: T0 + 4, speed: 0.1 });
const TK = followCam(TP, { back: 3.8, up: 2.3, side: 0.6, ahead: 9, lookH: 0.2 });
const TKE: CamKey[] = [...TK, { f: T1 - 30, dur: 28, pos: [629.5, -5.6, 235.5], look: [634, -6.4, 248], fov: 46 }];
const stone: Shot = {
  id: "stone", from: T0, to: T1, look: "day", ink: true, cam: TKE, grade: moodGrade("shadow"), bloom: MOOD_BLOOM.shadow,
  dof: { blur: MOOD_DOF.shadow, focus: heroFocus(TP) },
  scene: ({ f }) => (
    <>
      <StoneZone target={TP.pos(f)} />
      <HeroStandIn at={TP.pos(f)} yaw={TP.yaw(f)} />
      <PassMoss keys={TK} at={T0 + 8} mood="shadow" size={0.9} />
      <PassShadow keys={TKE} at={T1 - 2} mood="shadow" ahead={0.5} size={1.2} />
    </>
  ),
};

// ---------------------------------------------------------------- 5 dusk -> night -> thermal
const D0 = T1, D1 = 800, TH = 740;
const DP = walkPath([g(588, 193), g(596, 195.5), g(603, 197.5)], { f0: D0 + 10, speed: 0.04 });
const DK = followCam(DP, { back: 4.2, up: 2.2, side: 0.8, ahead: 12, lookH: 1.6, fov: 44 });
const night = (f: number) => tween(f, [[D0 + 30, 0], [TH - 10, 1]]);
const dusk: Shot = {
  id: "dusk", from: D0, to: D1, look: "night", ink: true, cam: DK, bloom: (f) => (f >= TH ? MOOD_BLOOM.thermal : MOOD_BLOOM.dusk),
  grade: (f) => (f >= TH ? MOOD_GRADES.thermal : { from: MOOD_GRADES.dusk, to: MOOD_GRADES.night, t: night(f) }),
  dof: { blur: (f) => (f >= TH ? MOOD_DOF.thermal : MOOD_DOF.dusk), focus: heroFocus(DP) },
  scene: ({ f }) => {
    const p = DP.pos(f);
    return (
      <>
        <DuskZone target={p} night={night(f)} thermal={f >= TH ? 1 : 0} />
        <HeroStandIn at={p} yaw={DP.yaw(f)} heat={f >= TH} />
        {f >= TH ? <HeatGlow at={[p[0], p[1] + 0.95, p[2]]} size={2.2} amount={0.8} /> : null}
      </>
    );
  },
};

const SHOTS_V1: Shot[] = [street, crater, grass, stone, dusk];
void SHOTS_V1;

// ================================================================ v2 (2026-11-30): 3D street, side-on shrink, rain, pebble, sunset
//   0-200    1 side-on shrink by the curb (parked car, houses, lamppost behind; coin, bottle cap, leaf, crack swell)
//   200-340  2 rain: drops like glass blobs, crown splashes, puddles filling
//   340-470  3 grass + dew (as v1)
//   470-600  4 stone: crawl to the hiding pebble (gap at crawl height)
//   600-800  5 sunset behind giant blades (low side view, long shadows) -> quick night -> thermal (cut at 760)
const V_SH = shrinkPath({ f0: 0, fs: 36, f1: 150, end: [SHRINK_SPOT[0], 0, SHRINK_SPOT[2]], side: 1, sideDist: 3.4, sideEye: 1.3, sideLead: 0.6 });
const v2street: Shot = {
  id: "v2street", from: 0, to: 200, look: "day", ink: true, cam: V_SH.cam, grade: moodGrade("street"), bloom: MOOD_BLOOM.street,
  dof: { blur: (f) => Math.min(7, V_SH.blur(f)), focus: (f) => V_SH.focus(Math.min(f, 170)) },   // moderate: the car / curb / houses must read
  scene: ({ f }) => (
    <>
      <StreetZone center={SHRINK_SPOT} target={V_SH.pos(Math.min(f, 170))} scale={V_SH.k(f)} near={V_SH.near(f)} far={120000} giants={false} />
      <HeroStandIn at={V_SH.pos(Math.min(f, 170))} yaw={V_SH.yaw(f)} scale={V_SH.k(f)} />
    </>
  ),
};
const R0 = 200, R1 = 340, RC = ZONES.rain;
const RP = walkPath([g(RC[0] - 6, RC[2] + 10), g(RC[0] - 3, RC[2] + 6), g(RC[0] - 1, RC[2] + 3)], { f0: R0 + 10, speed: 0.03 });
const v2rain: Shot = {
  id: "v2rain", from: R0, to: R1, look: "day", ink: true, grade: moodGrade("rain"), bloom: MOOD_BLOOM.rain,
  cam: [{ f: R0, pos: (f) => add3(RP.pos(f), [-4.2, 1.3, 2.6]), look: (f) => add3(RP.pos(f), [4, 1.6, -6]), fov: 44 }],
  dof: { blur: MOOD_DOF.rain, focus: heroFocus(RP) },
  scene: ({ f }) => (
    <>
      <RainZone target={RP.pos(f)} rain={{ f0: R0 - 60, intensity: 0.75 }} />
      <HeroStandIn at={RP.pos(f)} yaw={RP.yaw(f)} />
    </>
  ),
};
const v2grass: Shot = { ...grass, id: "v2grass", from: 340, to: 470 };
const K0 = 470, K1 = 600, HE = HIDE_POINTS.entrance, HD = HIDE_POINTS.dir;
const KP = walkPath([add3(HE, HD, -9), add3(HE, HD, -4), HE, add3(HE, HD, 1.2)], { f0: K0 + 6, speed: 0.07 });
const v2stone: Shot = {
  id: "v2stone", from: K0, to: K1, look: "day", ink: true, grade: moodGrade("shadow"), bloom: MOOD_BLOOM.shadow,
  cam: [{ f: K0, pos: (f) => add3(add3(KP.pos(f), HD, -3.2), [HD[2] * 2.2, 0.9, -HD[0] * 2.2]), look: (f) => add3(KP.pos(f), HD, 3), fov: 44 }],
  dof: { blur: MOOD_DOF.shadow, focus: heroFocus(KP) },
  scene: ({ f }) => (
    <>
      <StoneZone target={KP.pos(f)} moss={false} />
      <HeroStandIn at={KP.pos(f)} yaw={KP.yaw(f)} />
    </>
  ),
};
const U0 = 600, U1 = 800, UTH = 760, UC = ZONES.sunset;
const UP = walkPath([g(UC[0] - 2, UC[2] + 14), g(UC[0], UC[2] + 4), g(UC[0] + 1, UC[2] - 4)], { f0: U0, speed: 0.06 });
const unight = (f: number) => tween(f, [[690, 0], [725, 1]]);
const v2sunset: Shot = {
  id: "v2sunset", from: U0, to: U1, look: "night", ink: true,
  cam: [{ f: U0, pos: (f) => add3(UP.pos(f), [-5.0, 0.5, 1.6]), look: (f) => add3(UP.pos(f), [10, 3.6, -1.4]), fov: 46 }],
  grade: (f) => (f >= UTH ? MOOD_GRADES.thermal : { from: MOOD_GRADES.dusk, to: MOOD_GRADES.night, t: unight(f) }),
  bloom: (f) => (f >= UTH ? MOOD_BLOOM.thermal : MOOD_BLOOM.dusk),
  dof: { blur: (f) => (f >= UTH ? MOOD_DOF.thermal : 18), focus: heroFocus(UP) },
  scene: ({ f }) => {
    const p = UP.pos(f);
    return (
      <>
        <SunsetZone target={p} night={unight(f)} thermal={f >= UTH ? 1 : 0} />
        <HeroStandIn at={p} yaw={UP.yaw(f)} heat={f >= UTH} />
        {f >= UTH ? <HeatGlow at={[p[0], p[1] + 0.95, p[2]]} size={2.2} amount={0.8} /> : null}
      </>
    );
  },
};
const SHOTS: Shot[] = [v2street, v2rain, v2grass, v2stone, v2sunset];
export const WI_WORLD_FRAMES = 800;

// ---------------------------------------------------------------- probe (stills only)
type Probe = { zone: string; pos: V3; look: V3; fov?: number; blur?: number; hero?: V3; mood?: string; key?: number; k?: number; night?: number; near?: number };
const probeShot = (p: Probe): Shot => ({
  id: "probe", from: 0, to: 100000, look: "day", ink: true, cam: [{ f: 0, pos: p.pos, look: p.look, fov: p.fov ?? 42 }],
  grade: moodGrade((p.mood ?? "street") as never), bloom: 0.5, fov: p.fov,
  dof: { blur: p.blur ?? 0, focus: p.hero ? [p.hero[0], p.hero[1] + 1.1, p.hero[2]] : undefined },
  scene: () => (
    <>
      {p.zone === "street" ? <StreetZone target={p.hero ?? p.look} keyScale={p.key} /> : null}
      {p.zone === "crater" ? <CraterZone target={p.hero ?? p.look} /> : null}
      {p.zone === "grass" ? <GrassZone target={p.hero ?? p.look} /> : null}
      {p.zone === "stone" ? <StoneZone target={p.hero ?? p.look} /> : null}
      {p.zone === "dusk" ? <DuskZone target={p.hero ?? p.look} /> : null}
      {p.zone === "night" ? <DuskZone target={p.hero ?? p.look} night={1} /> : null}
      {p.zone === "thermal" ? <DuskZone target={p.hero ?? p.look} night={1} thermal={1} /> : null}
      {p.zone === "shrink" ? <StreetZone center={SHRINK_SPOT} target={p.hero ?? p.look} scale={p.k} near={p.near} far={120000} giants={false} /> : null}
      {p.zone === "rain" ? <RainZone target={p.hero ?? p.look} rain={{ intensity: 0.8 }} /> : null}
      {p.zone === "sunset" ? <SunsetZone target={p.hero ?? p.look} night={p.night} /> : null}
      {p.zone === "sunthermal" ? <SunsetZone target={p.hero ?? p.look} night={1} thermal={1} /> : null}
      {p.hero ? <HeroStandIn at={p.hero} /> : null}
    </>
  ),
});
export const WiWorld: React.FC = () => {
  const probe = (getInputProps() as { probe?: Probe }).probe;
  return <Shots shots={probe ? [probeShot(probe)] : SHOTS} />;
};
