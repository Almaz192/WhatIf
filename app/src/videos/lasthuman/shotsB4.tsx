// What If 03 "Last Human", s4b [455, 589) "...and the city goes dark. And for the first time, you see the Milky Way
// over it." (agent B). He stands at the north-west corner of his roof (HOME_BUILDING), the camera in the air off the
// west wall, so the open city beyond the corner fills the background.
//   B4a [455, 506)  xfade 12. Dusk, blue hour. The city still lit (lights left on by nobody), street lamps. On "dark"
//                   (482) the lights go out in rings from the horizon toward the camera, the last blocks round his house
//                   at ~502; as the light pollution drops, more stars come out. He watches, uneasy, then gasps.
//                   Medium 3/4 front at eye level (waist up), one slow dolly-in.
//   B4b [506, 589)  xfade 12 into the night. Close 3/4 front on his awed face (amazed pose) lit by the starlight; from
//                   522 the camera tilts slowly up and a little right to the Milky Way standing upright over the black
//                   skyline (mostly up by "Milky" 556, settled 578), holds to the end.
// Sound: the hum of the city cutting out in waves 481-502 (far rumble first, a last close "clunk" ~500), a gasp ~484.
import React from "react";
import type { Shot } from "../../engine/Stage";
import { glide, tween } from "../../engine/camera";
import { LookRig } from "../../engine/rig";
import { You } from "../../cast/You";
import type { PoseDef } from "../../cast/rig";
import { City, blackoutToward } from "../../world/last/city";
import { HomeRoof, ROOF } from "../../world/last/cityRoof";
import { Sky, SKY, mixSky, skyFog, sunAt } from "../../world/last/sky";
import { heroAt } from "./hero";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const D2R = Math.PI / 180;
const B4B = 506;
const R = ROOF.y;
const HB: V3 = [10.95, R, 11.25];               // he stands by the north-west corner of the roof
/** orbit-style offset around HB: angle a (0 = +z, 90 = +x), distance r, height y above the roof */
const around = (a: number, r: number, y: number): V3 => [HB[0] + r * Math.sin(a * D2R), R + y, HB[2] + r * Math.cos(a * D2R)];
/** the wave: from 1.5 km out at 481 to the blocks round his house at ~502, closing in on the camera side */
const WAVE = { f0: 481, f1: 501, eye: [6, 17] as [number, number] };
const WATCH: PoseDef = { spine: [4, 0, 0], neck: [3, 0, 0], shL: [3, 0, 4], shR: [3, 0, -4], elL: -16, elR: -14 };

const DuskRig: React.FC = () => (
  <LookRig look="sunset" background={false} sunWorld={sunAt(196, 7)} target={[HB[0], R + 1, HB[2]]} shadowSize={10} keyColor="#ffa27a" keyI={1.25}
    sky="#5b6a9c" ground="#2a2630" fillI={0.55} fog={[skyFog(mixSky(SKY.dusk, SKY.blue, 0.45)), 320, 3400]} envI={0.2} />
);
export const NightRig: React.FC<{ target: V3; keyI?: number; shadow?: number }> = ({ target, keyI = 0.55, shadow = 8 }) => (
  <LookRig look="night" background={false} sunWorld={sunAt(160, 48)} target={target} shadowSize={shadow} keyColor="#a9bde8" keyI={keyI}
    sky="#24325a" ground="#07080c" fillI={0.4} fog={[SKY.night.horizon, 700, 4400]} envI={0} />
);

export function shotsB4(): Shot[] {
  const a: Shot = {
    id: "B4a-dark", from: SEG.s4b, to: B4B, xfade: 12, look: "sunset", ink: false,
    bloom: (f) => 0.62 - 0.22 * ss(WAVE.f0, WAVE.f1 + 6, f),
    cam: [
      // medium 3/4 front at eye level (parapet below frame), slow dolly in 3.3 -> 2.6 m
      { f: SEG.s4b, pos: (f) => { const k = glide((f - SEG.s4b) / (B4B + 12 - SEG.s4b)); return around(314 + 4 * k, 3.3 - 0.7 * k, 1.66 - 0.04 * k); },
        look: (f) => { const k = glide((f - SEG.s4b) / (B4B + 12 - SEG.s4b)); return [HB[0] + 0.12 - 0.06 * k, R + 1.5, HB[2] - 0.12 + 0.06 * k] as V3; }, fov: 36 },
    ],
    dof: { blur: 3, focus: [HB[0], R + 1.5, HB[2]] },
    scene: ({ f }) => {
      const bo = blackoutToward(f, WAVE.f0, WAVE.f1, WAVE.eye);
      const dark = ss(WAVE.f0, WAVE.f1 + 4, f);
      const sky = mixSky(SKY.dusk, SKY.blue, 0.3 + 0.25 * ss(SEG.s4b, B4B + 12, f));
      const gasp = ss(W.dark + 1, W.dark + 6, f);
      return (
        <>
          <DuskRig />
          <Sky state={sky} starScale={1 + 1.8 * dark} milkyScale={1 + 1.2 * dark} />
          <City day={0.15} f={f} lights={(i, j) => 0.9 * bo(i, j)} lamps={bo} occ={0.32} litK={2.4} signals={bo(-1, -1)} />
          <HomeRoof />
          <You spec={heroAt(0)} pose={["stand", { pose: WATCH, w: 1 - 0.5 * gasp }, { pose: "gasp", w: 0.55 * gasp }]} t={f / 30}
            expr={f < W.dark + 1 ? ["sad", "curious", 0.45] : f < W.dark + 12 ? ["curious", "gasp", gasp] : ["gasp", "scared", ss(W.dark + 12, B4B, f) * 0.7]}
            position={HB} rotationY={275}
            look={[tween(f, [[SEG.s4b, -4], [W.dark, -6], [W.dark + 10, -14], [WAVE.f1, 8], [B4B + 12, 12]]), tween(f, [[SEG.s4b, -7], [W.dark, -5], [WAVE.f1, -10], [B4B + 12, -8]]), 0]}
            light={{ gain: 0.98 - 0.1 * dark }} />
        </>
      );
    },
  };

  // B4b: close-up, then the tilt up to the Milky Way
  const T0 = 522, T1 = 578;
  const P0 = around(318, 1.4, 1.52), P1 = around(320, 1.75, 1.9);
  const face: V3 = [HB[0], R + 1.6, HB[2]];
  const d0 = (() => { const v = [face[0] - P0[0], face[1] - P0[1], face[2] - P0[2]]; const l = Math.hypot(...v); return v.map((x) => x / l) as V3; })();
  const d1 = sunAt(-18, 37);
  const camPos = (f: number): V3 => { const k = glide((f - T0) / (T1 - T0)); return [P0[0] + (P1[0] - P0[0]) * k, P0[1] + (P1[1] - P0[1]) * k, P0[2] + (P1[2] - P0[2]) * k]; };
  const camLook = (f: number): V3 => {
    const k = glide((f - T0) / (T1 - T0));
    // slerp d0 -> d1
    const dot = d0[0] * d1[0] + d0[1] * d1[1] + d0[2] * d1[2], om = Math.acos(Math.min(1, Math.max(-1, dot)));
    const s0 = Math.sin((1 - k) * om) / Math.sin(om), s1 = Math.sin(k * om) / Math.sin(om);
    const d = [d0[0] * s0 + d1[0] * s1, d0[1] * s0 + d1[1] * s1, d0[2] * s0 + d1[2] * s1], p = camPos(f);
    return [p[0] + d[0] * 12, p[1] + d[1] * 12, p[2] + d[2] * 12];
  };
  const b: Shot = {
    id: "B4b-milkyway", from: B4B, to: SEG.s6, xfade: 12, look: "night", ink: false, bloom: 0.5,
    cam: [{ f: B4B, pos: camPos, look: camLook, fov: 56 }],
    dof: { blur: (f) => 2.2 * (1 - ss(T0 + 6, T0 + 30, f)), focus: face },
    scene: ({ f }) => (
      <>
        <NightRig target={[HB[0], R + 1.2, HB[2]]} />
        <Sky state={SKY.night} milkyScale={1.7} />
        <City day={0} f={f} lights={0} lamps={0} signals={0} />
        <HomeRoof />
        <You spec={heroAt(0)} pose={["stand", { pose: "amazed", w: 0.55 + 0.3 * ss(B4B, W.see, f) }]} t={f / 30}
          expr={["wonder", "relieved", 0.15 * ss(W.see, SEG.s6, f)]}
          position={HB} rotationY={280} look={[8, tween(f, [[B4B, 2], [W.see, 8]]), 0]} />
      </>
    ),
  };
  return [a, b];
}
