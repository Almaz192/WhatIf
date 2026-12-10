// STUB (coordinator): agent B replaces this file. Agent B's shots must tile [SEG.s4, SEG.s8) exactly; hard cuts only.
import type { Shot } from "../../engine/Stage";
import { SEG } from "./timeline";

export const shotsB = (): Shot[] => [
  { id: "B-stub", from: SEG.s4, to: SEG.s8, cam: [{ f: SEG.s4, pos: [0, 1.6, 4], look: [0, 1.4, 0] }], look: "day", scene: () => null },
];
