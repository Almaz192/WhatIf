// STUB (coordinator): agent A replaces this file. Agent A's shots must tile [SEG.s1, SEG.s4) exactly; hard cuts only.
import type { Shot } from "../../engine/Stage";
import { SEG } from "./timeline";

export const shotsA = (): Shot[] => [
  { id: "A-stub", from: SEG.s1, to: SEG.s4, cam: [{ f: SEG.s1, pos: [0, 1.6, 4], look: [0, 1.4, 0] }], look: "day", scene: () => null },
];
