// What If 06 "No Spacesuit": agent C's grades (blackout, heartbeat) - pure functions of the frame returning GradeParams
// for Shot.grade. Everything is smooth (smoothstep ramps, one soft pulse envelope), never a flash.
//   blackoutGrade(f)   C8: colour drains to grey (+ a slight dim), a dark vignette closes in on the middle, then the
//                      picture fades to full black; black stays until the next shot (C9a) starts.
//   wakeGrade(f)       C9a: from black, the face is brought up by the heartbeat: every beat a soft swell of light, between
//                      beats it settles a little lower than the beat before's peak, colour creeps back from grey.
//   heartbeat(f, f0, period)   0..1 envelope of a lub-dub (two soft humps), starting at frame f0.
import { GRADES, LookName } from "../../engine/looks";
import type { GradeParams } from "../../engine/grade";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hump = (x: number, a: number, peak: number, b: number) => ss(a, peak, x) * (1 - ss(peak, b, x));

/** lub-dub envelope: beat n starts at f0 + n * period; first hump (lub) at +4, second (dub, 60 %) at +10 */
export function heartbeat(f: number, f0: number, period = 19): number {
  if (f < f0 - 1) return 0;
  const ph = (f - f0) % period;
  return Math.min(1, hump(ph, 0, 4, 9) + 0.6 * hump(ph, 6, 10, 15));
}

type Mix = { grey: number; close: number; black: number; expo?: number; vigBase?: number };
/** grade = `base` look with: grey 0..1 (desaturate + dim), close 0..1 (vignette closing on the centre), black 0..1 (curve to 0), expo (x brightness) */
export function mixGrade(base: LookName | GradeParams, m: Mix): GradeParams {
  const b = typeof base === "string" ? GRADES[base] : base;
  const dim = 1 - 0.14 * m.grey;
  const level = (1 - m.black) * dim * (m.expo ?? 1);
  const L = (a: number, c: number, t: number) => a + (c - a) * t;
  return {
    ky: b.ky.map((v, i) => (v - (i >= 2 && i <= 5 ? 0.02 * m.grey : 0)) * level),
    sat: [L(b.sat[0], 0.04, m.grey), L(b.sat[1], 0.03, m.grey), L(b.sat[2], 0.04, m.grey)],
    tintS: [b.tintS[0] * (1 - m.black), b.tintS[1] * (1 - m.black)],
    tintM: [b.tintM[0] * (1 - m.black), b.tintM[1] * (1 - m.black)],
    tintH: [b.tintH[0] * (1 - m.black), b.tintH[1] * (1 - m.black)],
    // vignette: strength -> 1 and the start radius shrinks from the base value to ~0.04 (a circle of light closing on the face)
    vig: [L(b.vig[0], 1.0, m.close), L(b.vig[1], 0.04, m.close)],
  };
}

/** C8 (frames absolute): 1107.. normal, grey from `g0`, the vignette closes `c0`..`c1`, black by `b1` (kept until the shot ends) */
export const BLACKOUT = { g0: 1206, g1: 1244, c0: 1236, c1: 1262, b0: 1256, b1: 1268 };
export type BlackoutKeys = typeof BLACKOUT;
/** keys for a voice where "dark" starts at frame `dark` and the shot C8b starts at `b8` (v1: dark 1264, b8 1210) */
export const blackoutAt = (dark: number, b8: number): BlackoutKeys => ({ g0: b8 - 4, g1: dark - 20, c0: dark - 28, c1: dark - 2, b0: dark - 8, b1: dark + 4 });
export function blackoutGrade(f: number, base: LookName | GradeParams = "day", B: BlackoutKeys = BLACKOUT): GradeParams {
  return mixGrade(base, { grey: ss(B.g0, B.g1, f), close: ss(B.c0, B.c1, f), black: ss(B.b0, B.b1, f) });
}

/** C9a: black -> face brought up by the heart (beats at b0, b0 + period, ...), colour still washed out, then recovering */
export const WAKE = { f0: 1293, beat0: 1301, period: 19, f1: 1345 };
export type WakeKeys = typeof WAKE;
export function wakeGrade(f: number, base: LookName | GradeParams = "day", W: WakeKeys = WAKE): GradeParams {
  const beat = heartbeat(f, W.beat0, W.period);
  // the light floor rises with every beat (0 -> ~0.55 over the shot), each beat swells it a little further
  const floor = 0.9 * ss(W.beat0 - 2, W.f1 - 6, f);
  const lit = clamp01(floor + 0.3 * beat * ss(W.beat0 - 2, W.beat0 + 6, f));
  const black = f < W.f0 ? 1 : 1 - clamp01(lit);
  return mixGrade(base, {
    grey: 0.78 * (1 - ss(W.beat0 + 10, W.f1 - 4, f)), close: 0.45 * (1 - ss(W.beat0 + 8, W.f1 + 10, f)), black, expo: 1 + 0.06 * beat,
  });
}
