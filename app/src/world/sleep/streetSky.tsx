// What If 05 "No Sleep" (agent D): the sky, the sun / moon model and the light rig of the night street (street.tsx).
// ONE control drives everything: `sky` 0..1 (0 = deep night with a moon and stars, ~0.53 = sunrise, 1 = bright morning)
// or, for the time-lapse of s14, `clock` in hours (any number, it wraps at 24: 22 = 10 PM, 30 = 6 AM, 46 = 10 PM of the
// next day ...). From it: the sun elevation, the sun / moon direction, the dome colours (last/sky.tsx), the hemisphere
// fill, the key light (moon blue at night, orange at dawn, white at noon), the fog, the lamp switch and the glass tone.
// Everything is a smooth function of the control (no steps), so a slow change of `sky` never flashes.
// The sun rises at the far end of the street (-z), crosses to +x at noon and sets behind the camera (+z).
import React from "react";
import * as THREE from "three";
import { useStage } from "../../engine/context";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { untone } from "../../engine/tone";
import { Sky, SkyState, mixSky, sunAt, SKY } from "../last/sky";
import { SKY_HDRI } from "../lights";
import { memo } from "../util";
import type { GradeArg } from "../../engine/post";

type V3 = [number, number, number];
const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mixC = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

/** hours of the day for a `sky` value: 0 -> 1 AM, 0.526 -> 6 AM (sunrise), 1 -> 10:30 AM */
export const clockOfSky = (sky: number) => 1 + 9.5 * clamp01(sky);

type Row = { el: number; zen: string; hor: string; hemi: string; gnd: string; fill: number; glow: number; twi: number; stars: number; milky: number; air: number; clouds: number; bright: number };
// key colours of the sky by SUN ELEVATION (deg); everything between two rows is blended smoothly
const ROWS: Row[] = [
  { el: -30, zen: "#050a1c", hor: "#1b2a4c", hemi: "#3a4f88", gnd: "#10131d", fill: 0.55, glow: 0, twi: 0, stars: 0.95, milky: 0.7, air: 0.5, clouds: 0, bright: 1 },
  { el: -12, zen: "#0e1a3a", hor: "#34476e", hemi: "#475b90", gnd: "#141824", fill: 0.58, glow: 0.3, twi: 0.35, stars: 0.6, milky: 0.3, air: 0.3, clouds: 0, bright: 1 },
  { el: -5, zen: "#1f3463", hor: "#907a98", hemi: "#7c7ca8", gnd: "#2a2630", fill: 0.7, glow: 0.65, twi: 0.8, stars: 0.18, milky: 0, air: 0.1, clouds: 0.1, bright: 1 },
  { el: 0, zen: "#3a5c98", hor: "#f0a272", hemi: "#c8a8b2", gnd: "#4c403c", fill: 0.85, glow: 1, twi: 1, stars: 0, milky: 0, air: 0, clouds: 0.25, bright: 1 },
  { el: 8, zen: "#4f84c4", hor: "#f3d4ac", hemi: "#bed2ee", gnd: "#7a7466", fill: 1.0, glow: 0.8, twi: 0.35, stars: 0, milky: 0, air: 0, clouds: 0.35, bright: 1 },
  { el: 30, zen: "#4a82d0", hor: "#cfe2f2", hemi: "#c6dcf6", gnd: "#807d6e", fill: 1.1, glow: 0.5, twi: 0, stars: 0, milky: 0, air: 0, clouds: 0.4, bright: 1 },
];
function rowAt(el: number): Row {
  if (el <= ROWS[0].el) return ROWS[0];
  if (el >= ROWS[ROWS.length - 1].el) return ROWS[ROWS.length - 1];
  let i = 0;
  while (el > ROWS[i + 1].el) i++;
  const a = ROWS[i], b = ROWS[i + 1], t = ss(a.el, b.el, el);
  return { el, zen: mixC(a.zen, b.zen, t), hor: mixC(a.hor, b.hor, t), hemi: mixC(a.hemi, b.hemi, t), gnd: mixC(a.gnd, b.gnd, t), fill: lerp(a.fill, b.fill, t), glow: lerp(a.glow, b.glow, t), twi: lerp(a.twi, b.twi, t), stars: lerp(a.stars, b.stars, t), milky: lerp(a.milky, b.milky, t), air: lerp(a.air, b.air, t), clouds: lerp(a.clouds, b.clouds, t), bright: 1 };
}

export type SkyModel = {
  hour: number;
  sunEl: number; sunDir: V3; moonDir: V3;
  moonA: number;            // moon visibility 0..1
  day: number;              // 0 night .. 1 full day (sun well up)
  lampOn: number;           // streetlamps 0..1 (on all night, off after sunrise)
  state: SkyState;          // the dome
  fog: string;              // = the dome horizon colour
  key: { dir: V3; color: string; I: number };
  hemi: { sky: string; ground: string; I: number };
  glass: string;            // what dark window glass reflects (on-screen colour)
  grade: number;            // 0 night .. 1 day (for the colour grade blend)
};
const MOON_STATIC = sunAt(-62, 31);

/** the whole sky for `sky` (0..1) or `clock` (hours) */
export function skyModel(sky: number, clock?: number, moonAt?: [number, number], amp = 62): SkyModel {
  const hour = clock ?? clockOfSky(sky);
  const d = ((hour - 6) % 24 + 24) % 24;                         // hours since sunrise
  // a time-lapse (clock given): a rounded triangle wave instead of a sine, so dawn and dusk last longer (no flash)
  const sunEl = clock === undefined ? amp * Math.sin((Math.PI * d) / 12) : amp * (Math.asin(0.92 * Math.sin((Math.PI * d) / 12)) / Math.asin(0.92));
  const sunAz = -100 + 15 * d;
  const sunDir = sunAt(sunAz, sunEl);
  const moonDir = clock === undefined ? (moonAt ? sunAt(moonAt[0], moonAt[1]) : MOON_STATIC) : sunAt(sunAz + 180, Math.max(6, -0.55 * sunEl * (62 / amp)));
  const R = rowAt(sunEl);
  const moonA = 1 - ss(-9, 2, sunEl);
  const day = ss(-2, 30, sunEl);
  const lampOn = 1 - ss(0, 9, sunEl);
  const dome: SkyState = {
    zenith: R.zen, horizon: R.hor, ground: mixC(R.hor, "#070a10", 0.8),
    sunDir, sunCol: mixC("#ff8a4a", "#fff6e6", ss(0, 25, sunEl)), sunGlow: R.glow, disc: ss(-1.5, 1.5, sunEl),
    twilight: R.twi, clouds: R.clouds, stars: R.stars * (1 - 0.15 * moonA), milky: R.milky * (1 - 0.5 * moonA), airglow: R.air, bright: R.bright,
  };
  // key: the moon below the horizon line of the sun, the sun above it; both are 0 at sunEl = -3 so the switch of
  // direction is invisible
  const moonI = 1.0 * (1 - ss(-12, -3, sunEl));
  const sunI = lerp(1.7, 3.0, ss(2, 28, sunEl)) * ss(-3, 5, sunEl);
  const useSun = sunEl > -3;
  const keyCol = useSun ? mixC("#ff9a58", "#fff3e0", ss(0, 24, sunEl)) : "#92b0f4";
  const hemi = { sky: R.hemi, ground: R.gnd, I: R.fill };
  const glass = mixC(mixC(R.hor, "#0a0e18", 0.6), "#7f98b0", day * 0.7);
  return {
    hour, sunEl, sunDir, moonDir, moonA, day, lampOn, state: dome, fog: R.hor,
    key: { dir: useSun ? sunDir : moonDir, color: keyCol, I: useSun ? sunI : moonI },
    hemi, glass, grade: ss(-4, 14, sunEl),
  };
}

/** colour grade for a shot: night -> day blend (use as `grade` of the Shot) */
export const streetGrade = (m: SkyModel): GradeArg => ({ from: "night", to: "day", t: m.grade });

// ---------------------------------------------------------------- the moon
const moonTex = () => memo("sleep:moon:tex", () => {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f2eee0"; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
  // a few soft maria and a gentle limb darkening
  const blob = (x: number, y: number, r: number, a: number) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(150,148,140,${a})`); gr.addColorStop(1, "rgba(150,148,140,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  };
  blob(92, 96, 38, 0.5); blob(150, 78, 30, 0.4); blob(160, 150, 34, 0.38); blob(100, 170, 26, 0.3); blob(60, 140, 18, 0.3);
  const lim = g.createRadialGradient(128, 128, 90, 128, 128, 128);
  lim.addColorStop(0, "rgba(0,0,0,0)"); lim.addColorStop(1, "rgba(120,120,130,0.4)");
  g.fillStyle = lim; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
});
const haloTex = () => memo("sleep:moon:halo", () => {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(0.25, "rgba(255,255,255,0.2)"); gr.addColorStop(0.6, "rgba(255,255,255,0.05)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
});
const moonMats = () => memo("sleep:moon:mats", () => ({
  disc: new THREE.MeshBasicMaterial({ map: moonTex(), transparent: true, depthWrite: false, fog: false, color: untone("#fff8ea").multiplyScalar(1.5) }),
  halo: new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, color: untone("#8fa8e0").multiplyScalar(0.6) }),
}));
const moonGeo = () => memo("sleep:moon:geo", () => new THREE.PlaneGeometry(1, 1));
const _q = new THREE.Quaternion();
/** the moon: a flat disc + a soft halo at 860 m in direction m.moonDir, turned to the camera */
export const Moon: React.FC<{ m: SkyModel; size?: number }> = ({ m, size = 3.4 }) => {
  const st = useStage();
  const { disc, halo } = moonMats();
  disc.opacity = m.moonA; halo.opacity = m.moonA;
  if (m.moonA < 0.01) return null;
  const R = 860, S = 2 * R * Math.tan((size * D2R) / 2);
  const P = st.cam.pos, pos: V3 = [P[0] + m.moonDir[0] * R, P[1] + m.moonDir[1] * R, P[2] + m.moonDir[2] * R];
  const look = new THREE.Matrix4().lookAt(new THREE.Vector3(...P), new THREE.Vector3(...pos), new THREE.Vector3(0, 1, 0));
  _q.setFromRotationMatrix(look);
  return (
    <group position={pos} quaternion={_q.clone()}>
      <mesh geometry={moonGeo()} material={halo} scale={[S * 5, S * 5, 1]} renderOrder={-8} layers={NOINK} frustumCulled={false} />
      <mesh geometry={moonGeo()} material={disc} scale={[S, S, 1]} renderOrder={-7} layers={NOINK} frustumCulled={false} position={[0, 0, 0.5]} />
    </group>
  );
};

// ---------------------------------------------------------------- the rig
/** the dome, the moon, the key + fill lights, the fog and a little sky reflection; one per shot */
export const StreetRig: React.FC<{ m: SkyModel; target?: V3; shadow?: number; shadows?: boolean; moon?: boolean; stars?: number }> = ({ m, target = [0, 1, 0], shadow = 18, shadows = true, moon = true, stars = 1 }) => (
  <>
    <LookRig look="night" background={false} sunWorld={m.key.dir} target={target} shadowSize={shadow} shadows={shadows} keyColor={m.key.color} keyI={m.key.I}
      sky={m.hemi.sky} ground={m.hemi.ground} fillI={m.hemi.I} fog={[m.fog, 70, 900]} envI={0.03 + 0.4 * m.day} />
    <HDRI path={SKY_HDRI} intensity={0.03 + 0.4 * m.day} rotation={30} />
    <Sky state={m.state} starScale={stars} />
    {moon ? <Moon m={m} /> : null}
  </>
);

export { SKY };
