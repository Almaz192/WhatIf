// Colour zones of video 01 = lighting + sky + fog + grade + bloom + DOF presets (macro documentary, ink OFF on the
// world). Colours are ON-SCREEN targets (written through engine untone). Directions point FROM the scene TOWARD the
// light; sunAt(az, el): az 0 = -z (down the sidewalk, where the hero walks after the shrink), 90 = +x (toward the lawn),
// 270 = -x (toward the road). Fog distances are in ant units at ant scale (paths.ts scales them with the hero scale).
//   street  - grey overcast daylight on the sidewalk (HDRI street sky)
//   sand    - golden low sun over the dirt strip and the antlion pit
//   green   - soft green under the lawn: dew, moss
//   shadow  - the stone: hard light outside, near-black gap underneath
//   dusk    - the same dirt at sunset: orange sky, long shadows
//   night   - cold blue night
//   thermal - night seen through a thermal camera (cold blue world, the hero glows; thermal.tsx)
import type { GradeParams } from "../engine/grade";
import type { GradeArg } from "../engine/post";
import { clamp, lerp, mixHex, V3 } from "./util";

export type MoodName = "street" | "sand" | "green" | "shadow" | "dusk" | "night" | "thermal" | "rain";
export type Mood = {
  sunDir: V3; sunCol: string; sunI: number;          // key light (sun / moon), casts shadows
  hemiSky: string; hemiGround: string; hemiI: number;
  fog: string; fogNear: number; fogFar: number;       // AU at ant scale
  env: number;                                        // HDRI environment (reflections, dew) intensity; 0 = none
  bg: "hdri" | "sky";                                 // background: the street HDRI, or the procedural dome
  bgI: number; bgBlur: number;                        // HDRI background brightness and blur (0..1)
  zenith: string; horizon: string; haze: string;      // procedural sky (bg "sky")
  glow: string; glowI: number; disc: number;          // glow around the sun / moon, disc brightness (HDR)
  stars: number; thermal: number;
  photo?: number;                                     // v2: 0..1 the photographed sunset sky in the dome (bg "sky")
  photoI?: number;                                    // its brightness
  hdri?: string;                                      // v2: bg "hdri" sky file (default lights.tsx SKY_HDRI, a pure sky)
};

const N = (x: number, y: number, z: number): V3 => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
export const sunAt = (az: number, el: number): V3 => {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  return N(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
};

const SKY0 = { zenith: "#8fa8c8", horizon: "#d8dde2", haze: "#c9cfd4", glow: "#fff2d8", glowI: 0.3, disc: 0, stars: 0 };
export const MOODS: Record<MoodName, Mood> = {
  street: { sunDir: sunAt(150, 40), sunCol: "#fff1e2", sunI: 1.7, hemiSky: "#c6ccd4", hemiGround: "#8c877c", hemiI: 0.8,
    fog: "#c2c9d0", fogNear: 700, fogFar: 14000, env: 0.6, bg: "hdri", bgI: 1.0, bgBlur: 0.0, ...SKY0, thermal: 0 },
  sand: { sunDir: sunAt(215, 24), sunCol: "#ffcf92", sunI: 3.1, hemiSky: "#cfc2ae", hemiGround: "#9a7650", hemiI: 0.75,
    fog: "#e6cfae", fogNear: 260, fogFar: 9000, env: 0.55, bg: "hdri", bgI: 0.95, bgBlur: 0.0, ...SKY0, thermal: 0 },
  green: { sunDir: sunAt(125, 46), sunCol: "#fff4d6", sunI: 2.3, hemiSky: "#c2d8b2", hemiGround: "#4e5c32", hemiI: 0.95,
    fog: "#b4c8a8", fogNear: 90, fogFar: 2600, env: 0.75, bg: "hdri", bgI: 0.85, bgBlur: 0.0, ...SKY0, thermal: 0 },
  shadow: { sunDir: sunAt(165, 34), sunCol: "#ffe6c8", sunI: 2.7, hemiSky: "#a09c94", hemiGround: "#3e372e", hemiI: 0.5,
    fog: "#8c9094", fogNear: 220, fogFar: 7000, env: 0.35, bg: "hdri", bgI: 0.7, bgBlur: 0.0, ...SKY0, thermal: 0 },
  rain: { sunDir: sunAt(150, 50), sunCol: "#dfe6ee", sunI: 0.55, hemiSky: "#a8b4c0", hemiGround: "#4a4640", hemiI: 1.05,
    fog: "#9aa4ac", fogNear: 70, fogFar: 2600, env: 0.75, bg: "hdri", bgI: 0.75, bgBlur: 0.0, ...SKY0, thermal: 0 },
  dusk: { photo: 1, photoI: 0.9, sunDir: sunAt(92, 2.1), sunCol: "#ff8a4c", sunI: 2.5, hemiSky: "#8c76a4", hemiGround: "#3c2a2c", hemiI: 0.55,
    fog: "#d8946e", fogNear: 220, fogFar: 6000, env: 0, bg: "sky", bgI: 1, bgBlur: 0,
    zenith: "#3a4688", horizon: "#ff9a58", haze: "#d8946e", glow: "#ff8444", glowI: 1.5, disc: 7, stars: 0.0, thermal: 0 },
  night: { sunDir: sunAt(-70, 38), sunCol: "#9cb4ff", sunI: 0.7, hemiSky: "#2a3a64", hemiGround: "#0b0e16", hemiI: 0.4,
    fog: "#141e3a", fogNear: 140, fogFar: 4200, env: 0, bg: "sky", bgI: 1, bgBlur: 0,
    zenith: "#050a1e", horizon: "#1c2a54", haze: "#16224a", glow: "#7f98d8", glowI: 0.35, disc: 4, stars: 1, thermal: 0 },
  thermal: { sunDir: sunAt(-70, 38), sunCol: "#9cb4ff", sunI: 1.2, hemiSky: "#4a5a84", hemiGround: "#1a1e2c", hemiI: 1.0,
    fog: "#0a0c2a", fogNear: 120, fogFar: 3000, env: 0, bg: "sky", bgI: 1, bgBlur: 0,
    zenith: "#03041a", horizon: "#0c0a3a", haze: "#0a0a30", glow: "#3a2a80", glowI: 0.2, disc: 0, stars: 0, thermal: 1 },
};

/** a preset, or a blend of two (t 0..1) */
export type MoodArg = MoodName | Mood | { from: MoodName | Mood; to: MoodName | Mood; t: number };
const res = (m: MoodName | Mood): Mood => (typeof m === "string" ? MOODS[m] : m);
const lerpDir = (a: V3, b: V3, t: number): V3 => N(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
export function blendMood(a: Mood, b: Mood, t: number): Mood {
  const k = clamp(t);
  if (k <= 0) return a;
  if (k >= 1) return b;
  const H = (x: string, y: string) => mixHex(x, y, k), L = (x: number, y: number) => lerp(x, y, k);
  const LL = (x: number, y: number) => Math.exp(lerp(Math.log(x), Math.log(y), k));
  return {
    sunDir: lerpDir(a.sunDir, b.sunDir, k), sunCol: H(a.sunCol, b.sunCol), sunI: L(a.sunI, b.sunI),
    hemiSky: H(a.hemiSky, b.hemiSky), hemiGround: H(a.hemiGround, b.hemiGround), hemiI: L(a.hemiI, b.hemiI),
    fog: H(a.fog, b.fog), fogNear: LL(a.fogNear, b.fogNear), fogFar: LL(a.fogFar, b.fogFar),
    env: L(a.env, b.env), bg: k < 0.5 ? a.bg : b.bg, bgI: L(a.bgI, b.bgI), bgBlur: L(a.bgBlur, b.bgBlur),
    zenith: H(a.zenith, b.zenith), horizon: H(a.horizon, b.horizon), haze: H(a.haze, b.haze), glow: H(a.glow, b.glow),
    glowI: L(a.glowI, b.glowI), disc: L(a.disc, b.disc), stars: L(a.stars, b.stars), thermal: L(a.thermal, b.thermal),
    photo: L(a.photo ?? 0, b.photo ?? 0), photoI: L(a.photoI ?? 1, b.photoI ?? 1), hdri: k < 0.5 ? a.hdri : b.hdri,
  };
}
export const moodOf = (m: MoodArg): Mood =>
  typeof m === "object" && "t" in m ? blendMood(res(m.from), res(m.to), m.t) : res(m as MoodName | Mood);

// ---------------------------------------------------------------- grades (display-referred, engine/grade.ts)
const ID = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];
const curve = (d: number[]) => ID.map((v, i) => +(v + (d[i] ?? 0)).toFixed(4));
/** documentary macro: gentle S, soft toe, slightly lifted blacks; each zone owns one colour cast */
export const MOOD_GRADES: Record<MoodName, GradeParams> = {
  street:  { ky: curve([0.012, 0.0, -0.012, 0.0, 0.012, 0.006, -0.006]), sat: [0.88, 0.92, 0.9], tintS: [0.006, 0.0], tintM: [0.004, -0.002], tintH: [-0.004, 0.0], vig: [0.24, 0.4] },
  sand:    { ky: curve([0.012, 0.0, -0.01, 0.012, 0.024, 0.01, -0.006]), sat: [0.98, 1.1, 1.04], tintS: [0.006, 0.006], tintM: [-0.024, 0.012], tintH: [-0.026, 0.01], vig: [0.26, 0.38] },
  green:   { ky: curve([0.022, 0.016, 0.004, 0.01, 0.02, 0.008, -0.008]), sat: [0.96, 1.08, 1.0], tintS: [0.004, -0.016], tintM: [-0.012, -0.01], tintH: [-0.012, 0.0], vig: [0.28, 0.36] },
  shadow:  { ky: curve([0.004, -0.012, -0.03, -0.02, 0.006, 0.004, -0.006]), sat: [0.86, 0.98, 1.0], tintS: [0.01, 0.0], tintM: [0.0, 0.0], tintH: [-0.012, 0.006], vig: [0.46, 0.3] },
  dusk:    { ky: curve([0.016, 0.004, -0.01, 0.004, 0.02, 0.01, -0.01]), sat: [0.96, 1.12, 1.08], tintS: [0.034, 0.012], tintM: [-0.016, 0.016], tintH: [-0.026, 0.018], vig: [0.3, 0.36] },
  night:   { ky: curve([0.016, 0.002, -0.016, -0.024, -0.006, 0.0, -0.01]), sat: [0.8, 0.86, 0.94], tintS: [0.042, -0.01], tintM: [0.024, -0.008], tintH: [0.004, 0.0], vig: [0.38, 0.3] },
  rain:    { ky: curve([0.02, 0.008, -0.004, -0.006, 0.0, -0.004, -0.02]), sat: [0.78, 0.84, 0.86], tintS: [0.02, -0.008], tintM: [0.008, -0.006], tintH: [0.002, 0.0], vig: [0.3, 0.36] },
  thermal: { ky: curve([0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]), sat: [1.0, 1.05, 1.0], tintS: [0, 0], tintM: [0, 0], tintH: [0, 0], vig: [0.42, 0.28] },
};
/** the shot grade for a mood or a blend of two presets: use as `grade:` of a Shot */
export const moodGrade = (m: MoodArg): GradeArg => {
  if (typeof m === "string") return MOOD_GRADES[m];
  if (typeof m === "object" && "t" in m && typeof m.from === "string" && typeof m.to === "string") return { from: MOOD_GRADES[m.from], to: MOOD_GRADES[m.to], t: clamp(m.t) };
  return MOOD_GRADES.street;
};
/** suggested bloom (engine threshold 2.0 HDR: sun glints on dew, the sun disc, the hot hero) */
export const MOOD_BLOOM: Record<MoodName, number> = { rain: 0.45, street: 0.35, sand: 0.5, green: 0.6, shadow: 0.4, dusk: 0.65, night: 0.7, thermal: 0.9 };
/** suggested lens blur cInf (px at 1080x1920) at ant scale: macro lens, very shallow focus */
export const MOOD_DOF: Record<MoodName, number> = { rain: 16, street: 16, sand: 15, green: 18, shadow: 15, dusk: 14, night: 12, thermal: 8 };
