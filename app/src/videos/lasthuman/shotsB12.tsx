// What If 03 "Last Human", s12 [1462, 1636) "So every night, you leave your light on... just in case someone out there
// sees it." (agent B). Months later (heroAt(2): long hair, beard). One shot, xfade 12:
//   1462-1524  Night, the camera outside his bedroom window (agent A's flat behind the cut-out window of the city
//              facade). The dark room; he stands at the window, looking out, lonely. He bends to the solar lantern on
//              the sill and presses its button: CLICK on "light" (1510), warm light fills the room and his face. He
//              straightens and looks out into the night, hopeful.
//   1524-1592  The camera pulls back and up (log-distance glide, 68 frames) until his window is one small warm light
//              in the black city under the Milky Way (turned to stand over his house), then holds to 1636 (the
//              coordinator fades to black from 1610).
// Sound: lantern button click 1510 (+ a faint LED hum), then only the night.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { glide, tween } from "../../engine/camera";
import { LookRig } from "../../engine/rig";
import { You } from "../../cast/You";
import type { IK, PoseDef } from "../../cast/rig";
import { City, HOME_WINDOW } from "../../world/last/city";
import { HomeRoof } from "../../world/last/cityRoof";
import { Lantern } from "../../world/last/cityLamp";
import { Sky, SKY, sunAt } from "../../world/last/sky";
import { HomeFlat, HOME_POS, HOME_ROT, homeToWorld } from "../../world/last/home";
import { heroAt } from "./hero";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const D2R = Math.PI / 180;
const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const slerp = (a: V3, b: V3, k: number): V3 => {
  const d = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), om = Math.acos(d);
  if (om < 1e-4) return a;
  const s0 = Math.sin((1 - k) * om) / Math.sin(om), s1 = Math.sin(k * om) / Math.sin(om);
  return norm([a[0] * s0 + b[0] * s1, a[1] * s0 + b[1] * s1, a[2] * s0 + b[2] * s1]);
};

// --- his flat (agent A's local frame: facade z = 0, interior z < 0, +x along the facade = world +z)
const ME: V3 = [2.1, 0, -0.42];                            // he stands at the bedroom window (right pane, clear of the
                                                           // centre mullion at x 1.70), facing out (+z local)
const LAMP_L: V3 = [1.86, 0.85, -0.1];                     // the lantern on the inner sill, at his right
const FACE = homeToWorld([ME[0], 1.6, ME[2]]);
const LAMP_W = homeToWorld(LAMP_L);
const CLICK = W.light;                                     // 1510
/** right hand: rest -> lantern button (press on CLICK) -> back */
const reach = (f: number) => ss(CLICK - 12, CLICK - 2, f) * (1 - ss(CLICK + 4, CLICK + 14, f));
const press = (f: number) => ss(CLICK - 2, CLICK, f) * (1 - ss(CLICK + 2, CLICK + 5, f));
const lampOn = (f: number) => (f < CLICK ? 0 : f < CLICK + 1 ? 0.6 : 1);
const LEAN: PoseDef = { spine: [16, 0, 0], neck: [8, 0, 0], pelvis: [4, 0, 0] };

/** the toon key: cool starlight from the west before the click, the warm lantern (low, front-right) after */
const STAR_DIR = sunAt(160, 48);
const LAMP_DIR = norm([LAMP_W[0] - FACE[0], 0.12, LAMP_W[2] - FACE[2]]);

// --- the pull back: from just outside the window to ~62 m out and ~11 m up over the next block west (log distance)
const Wc = HOME_WINDOW.center;
const AIM: V3 = [Wc[0] + 0.35, FACE[1] - 0.3, Wc[2] + 0.2];            // between his face and the lantern
const D0 = 3.3, D1 = 62;
const DIR0: V3 = [-1, 0.01, 0];                                          // straight out of the window (west)
const DIR1: V3 = norm([-Math.cos(16.6 * D2R), Math.tan(10.5 * D2R), -Math.sin(16.6 * D2R)]);
const P0 = 1524, P1 = 1592;
const camAt = (f: number) => {
  const k = glide((f - P0) / (P1 - P0));
  const d = D0 * Math.pow(D1 / D0, k), dir = slerp(DIR0, DIR1, k);
  const pos: V3 = [AIM[0] + dir[0] * d, AIM[1] + dir[1] * d, AIM[2] + dir[2] * d];
  // look at the window, tipped up so the sky opens over the city (0 -> 8 deg)
  const v = norm([AIM[0] - pos[0], AIM[1] - pos[1], AIM[2] - pos[2]]);
  const yaw = Math.atan2(v[2], v[0]), pitch = Math.asin(v[1]) + 8 * D2R * k;
  const look: V3 = [pos[0] + Math.cos(pitch) * Math.cos(yaw) * 10, pos[1] + Math.sin(pitch) * 10, pos[2] + Math.cos(pitch) * Math.sin(yaw) * 10];
  return { pos, look, fov: 44 + 10 * k };
};
/** the Milky Way of the finale: centre low over the city beyond his house, the band standing upright */
const GAL12: [V3, V3] = [sunAt(27, 11), sunAt(200, 72)];

export function shotsB12(): Shot[] {
  const s: Shot = {
    id: "B12-window", from: SEG.s12, to: SEG.end, xfade: 12, look: "night", ink: false,
    bloom: (f) => 0.55 + 0.25 * ss(P0, P1, f),
    cam: [{ f: SEG.s12, pos: (f) => camAt(f).pos, look: (f) => camAt(f).look, fov: (f) => camAt(f).fov }],
    dof: { blur: (f) => 2.2 * (1 - ss(P0, P0 + 30, f)), focus: FACE },
    scene: ({ f }) => {
      const on = lampOn(f), r = reach(f);
      const warm = ss(CLICK, CLICK + 3, f) * (1 - 0.85 * ss(P0 + 20, P0 + 60, f));   // the lantern key fades as he gets tiny
      const keyDir = norm([STAR_DIR[0] * (1 - warm) + LAMP_DIR[0] * warm, STAR_DIR[1] * (1 - warm) + LAMP_DIR[1] * warm, STAR_DIR[2] * (1 - warm) + LAMP_DIR[2] * warm]);
      const keyCol = "#" + new THREE.Color("#a9bde8").lerp(new THREE.Color("#ffc27e"), warm).getHexString();
      // right hand in his person space (left = +x local, forward = +z local)
      const btn: V3 = [LAMP_L[0] - ME[0] + 0.005, LAMP_L[1] + 0.245 - 0.004 * press(f), LAMP_L[2] - ME[2] + 0.02];
      const rest: V3 = [-0.21, 0.86, 0.08];
      const hand: V3 = [rest[0] + (btn[0] - rest[0]) * r, rest[1] + (btn[1] + 0.03 - rest[1]) * r, rest[2] + (btn[2] - rest[2]) * r];
      const reachR: IK = { hand, pole: [-0.7, 0.2, -0.3], rot: [-60 * r, 20 * r, 0] };
      const lookY = tween(f, [[SEG.s12, 6], [CLICK - 14, 6], [CLICK - 4, -16], [CLICK + 8, -12], [CLICK + 20, 4], [SEG.end, 4]]);
      const lookP = tween(f, [[SEG.s12, 2], [CLICK - 14, 2], [CLICK - 4, -34], [CLICK + 8, -28], [CLICK + 20, 3], [SEG.end, 5]]);
      const expr: ["sad" | "curious" | "relieved", "sad" | "curious" | "relieved" | "wonder", number] =
        f < CLICK - 14 ? ["sad", "curious", 0.15] : f < CLICK + 12 ? ["sad", "curious", ss(CLICK - 14, CLICK - 4, f) * 0.7] : ["curious", "relieved", ss(CLICK + 12, CLICK + 30, f) * 0.8];
      return (
        <>
          <LookRig look="night" background={false} shadows={false} sunWorld={keyDir} target={FACE} keyColor={keyCol} keyI={0.35 + 0.4 * ss(P0 + 20, P0 + 60, f)}
            sky="#24325a" ground="#07080c" fillI={0.4} fog={[SKY.night.horizon, 700, 4400]} envI={0.04} />
          <Sky state={SKY.night} milkyScale={2.1} galaxy={GAL12} />
          <City day={0} f={f} lights={0} lamps={0} signals={0} homeRoom near={0.03} />
          <HomeRoof solar />
          <group position={HOME_POS} rotation={[0, HOME_ROT, 0]}>
            <HomeFlat mode="night" months view="none" lamp={0} hdri={0.04} />
            <Lantern position={LAMP_L} rotationY={-20} on={on} press={press(f)} />
          </group>
          <You spec={heroAt(2)} pose={["stand", { pose: LEAN, w: r * 0.9 }]} t={f / 30} expr={expr}
            reachR={reachR} position={homeToWorld(ME)} rotationY={(HOME_ROT * 180) / Math.PI}
            look={[lookY, lookP, 0]} light={{ gain: 0.55 + 0.45 * ss(CLICK, CLICK + 3, f), tint: 0.55 }} />
        </>
      );
    },
  };
  return [s];
}
