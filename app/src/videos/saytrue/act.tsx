// What If 16: shared acting helpers (re-export of What If 12 / 15). `Man` = any person: free hands with real fingers (`hands`), puffed cheeks (`cheeks` 0..2.3), contact shadows.
import React from "react";
import type { ExprName } from "../../cast/face";
import { Man } from "../stoptime/act";
import type { Act, FH } from "../midnight/act";
import { HERO } from "./cast";
export { sh, D2R, HAND, handPose, mixPose, exprs, liveOn, lerp, lerp3, ss, clamp01, mtx, faceTo, u01, move, yawTo, toW, dirW, tt, scr, cu, hnd, FIST, POINT, SPLAY, STAND, runPose, hop, TAU, S } from "../midnight/act";
export type { Act, FH, V3, PoseDef, Ex } from "../midnight/act";
export { Man };
export const Hero: React.FC<{ a: Act; hands?: FH[]; ground?: number; cheeks?: number; shadow?: boolean; gain?: number }> = (p) => <Man s={HERO} {...p} />;
/** a spoken line: `talk` on each syllable, `rest` between and after. say(f, "smirk", beats(W.okay, W.dollars + 18)) */
export const say = (f: number, rest: ExprName, b: [number, number][], open: ExprName = "talk"): { expr: ExprName } => ({ expr: b.some(([x, y]) => f >= x && f < y) ? open : rest });
/** a soft vanishing (after CLICK): scale 1 -> 0 with a little squash, `at` = its own frame, 14 frames long */
export const vanish = (f: number, at: number): number => { const t = Math.min(1, Math.max(0, (f - at) / 14)); return t <= 0 ? 1 : t >= 1 ? 0 : (1 + 0.12 * Math.sin(Math.PI * Math.min(1, t * 2.2))) * (1 - t * t * (3 - 2 * t)); };
