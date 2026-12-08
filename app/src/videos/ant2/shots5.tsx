// What If 01 "Ant" v2, segment 5 [SEG.cold, TOTAL): the sunset, the cold, the thermal view, the crumbs, the night in
// a time-lapse and the short ending at dawn. Owner: the segment-5 builder (this file + shots5_*.ts(x)). Beats are words
// (shots5_plan.ts B5); the location is shots5_zone.tsx; props / effects shots5_fx.tsx. No text, no CTA.
//   s5-sunset   [cold, thermal)  warm glare clears: he crawls out from under the pebble, stands, turns his back to the
//               low sun and stretches (the camera orbits with him, the sun sets behind him between the giant blades,
//               long shadows); "the real danger starts": the light drains to blue, he hugs himself and shivers
//   s5-thermal  [thermal, night) thermal camera (white flash): he glows, heat leaves in wisps, the glow shrinks; the
//               ant beside him stays cold and calm
//   s5-night    [night, dawn)    normal night (flash): he spots a crumb as big as himself, walks over, hugs it, kneels
//               and munches; "every couple of hours": time-lapse - the moon races over, he snatches crumb after crumb,
//               yawns and flops asleep face-down on the crumb
//   s5-dawn     [dawn, TOTAL)    (dissolve) the ants stand still in the frost; the sun comes up and touches them; the
//               camera glides to the sleeper and an ant taps him with an antenna. Cut ~1 s after the last word.
// Test composition: WiAnt2_5 (full TOTAL length, only this segment drawn). Probe stills: inputProps
// { probe5: { pos, look, fov? } } replace the camera of every shot (framing tests without rebundling).
import React from "react";
import { AbsoluteFill, getInputProps } from "remotion";
import { Shots } from "../../engine/Stage";
import type { Shot } from "../../engine/Stage";
import { TOTAL } from "./timeline";
import {
  ANT1_SPOT, B5, CAM_A, CAM_C, CAM_D, CAM_F, CRUMBS, HUG, K5, S5, ant1, bigCrumbSize, bloom5, dawnAnts, frost, grade5, hero5,
  heroHeadAt, heroLight, lerp, lerp3, moonDir, mood5, ramp, bump, up, C1, DAWN_ANTS,
} from "./shots5_plan";
import type { V3 } from "./shots5_plan";
import { Ant5, Crumbs5, GroundFrost, HeatWisps, Hero5, Moon, heldCrumb } from "./shots5_fx";
import { Zone5, ZC } from "./shots5_zone";

const chest = (f: number): V3 => { const h = heroHeadAt(f); return [h[0], h[1] - 0.35, h[2]]; };
const moonAmt = (f: number) => (f < S5.thermal ? ramp(f, B5.starts, B5.because) : 1 - ramp(f, B5.ants, B5.wait));
const heroHeat = (f: number) => lerp(0.96, 0.6, ramp(f, B5.lose - 8, S5.night - 4));
const heroGlow = (f: number) => lerp(1.0, 0.3, ramp(f, B5.lose - 8, S5.night - 4));
const wisps = (f: number) => 0.5 + 0.5 * ramp(f, B5.tiny, B5.lose) - 0.3 * ramp(f, B5.fast, S5.night);
/** a warm self-lift of the bread at night (it stays golden in the moonlight), and the frost glint at sunrise */
const crumbLift = (f: number) => (f < S5.thermal ? 0.04 + 0.12 * ramp(f, B5.real, B5.starts + 10) : f < S5.night ? 0 : lerp(0.16, 0.05, ramp(f, B5.wait - 10, B5.sunW)));
const glint = (f: number) => ramp(f, B5.wait - 6, B5.sunW + 4);
const FROST_KEEP: [number, number, number][] = [[HUG[0], HUG[2], 0.9], [C1[0], C1[2], 0.7]];

/** everything that lives in every shot of the segment (location, hero, crumbs, ants, moon, breath) */
const World5: React.FC<{ f: number; thermal?: boolean; ants?: boolean }> = ({ f, thermal = false, ants = true }) => {
  const h = hero5(f), m = mood5(f);
  const fr = frost(f);
  return (
    <>
      <Zone5 mood={m} target={lerp3(h.pos, C1, f >= S5.night ? 0.4 : 0.15)} />
      <Hero5 s={h} heat={thermal ? heroHeat(f) : null} glow={heroGlow(f)} glowSize={lerp(2.6, 1.3, ramp(f, B5.lose - 8, S5.night - 4))} light={heroLight(f)} />
      {thermal ? <HeatWisps s={h} f={f} amount={wisps(f)} /> : null}
      <Crumbs5 crumbs={CRUMBS} f={f} big={bigCrumbSize(f)} lift={crumbLift(f)} held={(c) => heldCrumb(c, f, h)} />
      {ants ? <Ant5 a={ant1(f)} t={f / 30} thermal={thermal} seed={1} glint={glint(f)} /> : null}
      {ants && f >= S5.night ? dawnAnts(f).map((a, i) => (i !== 1 || f >= S5.dawn - 12 ? <Ant5 key={i} a={a} t={f / 30 + i * 1.7} thermal={false} seed={i + 2} glint={glint(f)} /> : null)) : null}
      {!thermal && moonAmt(f) > 0.01 ? <Moon dir={moonDir(f)} amount={moonAmt(f)} /> : null}
      {f >= S5.night && fr > 0.01 ? <GroundFrost center={ZC} radius={9} amount={fr} glint={glint(f)} keep={FROST_KEEP} /> : null}
    </>
  );
};

/** a full-frame warm glare (the hand-off from shots4) and white flashes (thermal camera on / off) */
const Glare: React.FC<{ f: number }> = ({ f }) => {
  const a = 1 - ramp(f, B5.start + 4, B5.start + 18);
  if (a <= 0.001) return null;
  return (
    <AbsoluteFill style={{ opacity: a, mixBlendMode: f < B5.start + 5 ? "normal" : "screen",
      background: "radial-gradient(ellipse at 50% 58%, #fff6e0 0%, #ffd890 28%, #ff9e48 62%, #e8662a 100%)" }} />
  );
};
const Flash: React.FC<{ f: number; at: number; color: string }> = ({ f, at, color }) => {
  const a = 1 - (f - at) / 6;
  return f >= at && a > 0 ? <AbsoluteFill style={{ background: color, opacity: 0.55 * a }} /> : null;
};

export function shots5(): Shot[] {
  const sunset: Shot = {
    id: "s5-sunset", from: B5.start, to: S5.thermal, look: "sunset", ink: false, cam: CAM_A,
    grade: grade5, bloom: bloom5,
    dof: { blur: (f) => lerp(9, 12, ramp(f, K5.stand, B5.starts)), focus: (f) => (f < K5.rise ? up(hero5(f).pos, 0.45) : chest(f)) },
    scene: ({ f }) => <World5 f={f} />,
    overlay: ({ f }) => <Glare f={f} />,
  };
  const thermal: Shot = {
    id: "s5-thermal", from: S5.thermal, to: S5.night, look: "night", ink: false, cam: CAM_C,
    grade: grade5, bloom: bloom5,
    dof: { blur: 7, focus: (f) => lerp3(chest(f), up(ANT1_SPOT, 0.6), 0.3) },
    scene: ({ f }) => <World5 f={f} thermal />,
    overlay: ({ f }) => <Flash f={f} at={S5.thermal} color="#dfe8ff" />,
  };
  const night: Shot = {
    id: "s5-night", from: S5.night, to: S5.dawn + 10, look: "night", ink: false, cam: CAM_D,
    grade: grade5, bloom: bloom5,
    dof: { blur: (f) => lerp(10, 8, ramp(f, B5.every - 4, B5.every + 30)), focus: (f) => chest(f) },
    scene: ({ f }) => <World5 f={f} />,
    overlay: ({ f }) => <Flash f={f} at={S5.night} color="#ffe2c8" />,
  };
  const dawn: Shot = {
    id: "s5-dawn", from: S5.dawn, to: TOTAL, look: "sunset", ink: false, cam: CAM_F, xfade: 10,
    grade: grade5, bloom: bloom5,
    dof: { blur: 11, focus: (f) => lerp3(up(lerp3(DAWN_ANTS[0].p, DAWN_ANTS[1].p, 0.5), 0.55), chest(f), ramp(f, B5.wait - 10, B5.wait + 24)) },
    scene: ({ f }) => <World5 f={f} />,
  };
  return [sunset, thermal, { ...night, to: S5.dawn }, dawn];
}

// ---------------------------------------------------------------- test composition
type Probe = { pos: V3; look: V3; fov?: number };
export const WI_ANT2_5_FRAMES = TOTAL;
export const WiAnt2_5: React.FC = () => {
  const probe = (getInputProps() as { probe5?: Probe }).probe5;
  const shots = shots5();
  const list = probe ? shots.map((s) => ({ ...s, cam: [{ f: 0, pos: probe.pos, look: probe.look, fov: probe.fov ?? 42 }] })) : shots;
  return <Shots shots={list} />;
};
void bump;
