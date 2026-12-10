// READY (agent A, 2026-12-10): stable API below; colours / details may still be tuned (never the signatures).
// What If 06 "No Spacesuit": the cast. Owner: agent A. Everyone imports from here and never builds a copy.
//   HERO            YouSpec: the channel hero re-dressed - coral T-shirt, jeans, white sneakers with teal, a dark grey
//                   safety-harness belt with a steel D-ring on the left hip. Render <You spec={HERO} seed={HERO_SEED}>.
//   FRIEND          YouSpec: the same model re-coloured - darker skin, black curly hair, a navy crew polo, olive cargo
//                   trousers, grey sneakers, over-ear headphones ON. FRIEND_NO_HP = the same without headphones (after he
//                   takes them off; hold <Headphones> from world/space/module.tsx at youHand(...)).
//                   friendSpec(headphones) picks one. Render <You spec={...} seed={FRIEND_SEED}>.
//   <SafetyCord from to slack? bend? t? />  the bright orange cord (world/space/cord.tsx): from the harness D-ring
//                   (youHarness(props) from cast/You) to the winch / hatch anchors (station.tsx WINCH_OUT, airlock.tsx
//                   WINCH). cordPath(...) gives the same points (check clearance against bodies / the hatch frame).
// New optional <You> props (cast/You.tsx, defaults = unchanged model):
//   swell 0..1 (hands + fingers ~15 % bigger, cheeks a little), cheeks 0..1 (3D puffed cheeks, use with "holdBreath"),
//   chest 0..1 (torso swells, "expand"); spec.harness (belt colour), spec.headphones (colour).
//   youTongue(props) -> { pos, dir } the painted tongue tip (expr "tongue"), youHarness(props) -> the D-ring (world).
// New expressions (cast/face.ts): panic, holdBreath, blowOut, scream, tongue (eyes crossed down), limp (unconscious calm),
//   braceShut, peek (one eye squeezed, one open), alarm, groggy (waking). Switch expressions only on a blink (swap).
// New zero-g poses (cast/rig.ts POSES; t in seconds): float(t), tumble(t), grabRail(t) (+ reachL / reachR on the rail),
//   waveBoth(t), pound(t) (glass at person z = POUND.glassZ, POUND.hit(t) = palm lands), limpFloat(t), pushOff, brace,
//   hugFloat, floatType(t) (the friend at the laptop, nodding to music). Existing: hugSelf, gasp, flinch, ohNo...
//   Zero-g: never use `ground` poses; hair is short (nothing hangs).
import { YOU, YouSpec } from "../../cast/You";
import { SUN_DIR } from "../../world/space/layout";
export { SafetyCord, cordPath } from "../../world/space/cord";
export type { CordProps } from "../../world/space/cord";

export const HERO_SEED = 7, FRIEND_SEED = 19;

/** the hero: coral tee (collar band a shade darker), jeans, white/teal sneakers, harness belt */
export const HERO: YouSpec = { ...YOU, top: "tee", hoodie: "#e2704f", top2: "#c95a3c", harness: "#3b4048" };

/** the friend (crew member inside): navy polo, olive cargo trousers, headphones on */
export const FRIEND: YouSpec = {
  ...YOU, skin: "#a8724e", hair: "#1b1411", hairDots: "#0c0807", hairStyle: "curly", stubble: 0.35,
  top: "tee", hoodie: "#2c3a5a", top2: "#e9e3d4", jeans: "#6f6b4c", shoe: "#5a5e66", sole: "#2e3034", accent: "#dda13a",
  headphones: "#2a2d33", build: 1.05,
};
export const FRIEND_NO_HP: YouSpec = { ...FRIEND, headphones: undefined };
export const friendSpec = (headphones = true): YouSpec => (headphones ? FRIEND : FRIEND_NO_HP);

// ---------------------------------------------------------------- the key light on faces (toon cards read ONE light)
type V3 = [number, number, number];
/** a cheated sun direction for one shot: the real sun bent toward the camera side of the subject (k = 0 real sun,
 *  1 = from the camera side, a little above), so a face turned away from the real sun is not in flat shade.
 *  Use: <SpaceBackdrop shadowTarget={at} lights={{ sunDir: keyToward(camPos, at, 0.6) }} /> */
export function keyToward(cam: V3, subject: V3, k = 0.6): V3 {
  const c = [cam[0] - subject[0], cam[1] - subject[1], cam[2] - subject[2]];
  const n = Math.hypot(c[0], c[1], c[2]) || 1;
  const v = [c[0] / n, c[1] / n + 0.6, c[2] / n];
  const m = Math.hypot(v[0], v[1], v[2]) || 1;
  const o = [SUN_DIR[0] * (1 - k) + (v[0] / m) * k, SUN_DIR[1] * (1 - k) + (v[1] / m) * k, SUN_DIR[2] * (1 - k) + (v[2] / m) * k];
  const l = Math.hypot(o[0], o[1], o[2]) || 1;
  return [o[0] / l, o[1] / l, o[2] / l];
}
