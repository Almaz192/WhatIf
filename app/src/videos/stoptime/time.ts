// What If 15: THE CLOCK OF THE WORLD. The hero lives in video frames `f`; everything else lives in world frames `wf(f)`, which stand still while he holds his breath.
//   FREEZE     the spans { a, b } in which time stands, `inh` = the frame he starts to breathe in (undefined: the shot opens already frozen)
//   wf(f)      continuous: the world goes on after a freeze exactly where it stopped
//   fz(f)      0..1 how frozen the picture looks (the grade and the vivid hero follow it: 7 frames in, 4 frames out)
//   breath(f)  { cheeks, chest } of the hero: he fills up before a freeze and empties in 5 frames after it. NORMAL TIME = NORMAL CHEEKS.
import { CUT, W } from "./timeline";
/** cheek size while holding (cast/You.tsx `cheeks`, comic size) */
export const PUFF = 2.3;
export const FREEZE: { a: number; b: number; inh?: number }[] = [
  { a: 0, b: CUT.s2 }, { a: W.freezes - 2, b: W.out1 + 1, inh: W.breathe1 + 2 }, { a: CUT.s4, b: W.rock }, { a: CUT.s8, b: CUT.s9 }, { a: W.in3 + 6, b: W.gasp, inh: W.breathe3 }, { a: W.in4 + 6, b: 9999, inh: W.breathe4 },
];
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const isFrozen = (f: number) => FREEZE.some((z) => f >= z.a && f < z.b);
export const wf = (f: number) => { let w = f; for (const z of FREEZE) if (f > z.a) w -= Math.min(f, z.b) - z.a; return w; };
/** the end of a freeze is a cut (the next shot starts in normal time): no ramp there */
const cutEnd = (b: number) => b === CUT.s2 || b === CUT.s9;
export const fz = (f: number) => Math.max(...FREEZE.map((z) => Math.min(z.inh === undefined ? (f >= z.a ? 1 : 0) : ss(z.a - 3, z.a + 4, f), cutEnd(z.b) ? (f < z.b ? 1 : 0) : 1 - ss(z.b - 1, z.b + 3, f))));
export const breath = (f: number): { cheeks: number; chest: number } => {
  let c = 0, ch = 0;
  for (const z of FREEZE) {
    const off = cutEnd(z.b) ? (f < z.b ? 1 : 0) : 1 - ss(z.b, z.b + 5, f);
    c = Math.max(c, Math.min(z.inh === undefined ? (f >= z.a ? 1 : 0) : ss(Math.max(z.inh, z.a - 14), z.a + 1, f), off));
    ch = Math.max(ch, Math.min(z.inh === undefined ? (f >= z.a ? 1 : 0) : ss(z.inh, z.a - 1, f), off));
  }
  return { cheeks: PUFF * c, chest: 0.8 * ch };
};
