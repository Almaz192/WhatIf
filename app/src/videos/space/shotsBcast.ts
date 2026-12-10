// What If 06: agent B's view of the cast: ONE place that maps what B needs onto agent A's pieces (videos/space/cast.ts READY,
// the new You props / expressions / poses in cast/*).
import type { ExprName } from "../../cast/face";
export { HERO, HERO_SEED, FRIEND, FRIEND_SEED, FRIEND_NO_HP } from "./cast";

/** expressions B uses (A's new ones from cast/face.ts) */
export const X: Record<"braceShut" | "peek" | "check" | "tongue" | "scream" | "puzzled" | "alarm" | "panic" | "pound" | "calm", ExprName> = {
  braceShut: "braceShut", peek: "peek", check: "worried", tongue: "tongue", scream: "scream", puzzled: "curious", alarm: "alarm", panic: "panic", pound: "scream", calm: "deadpan",
};
