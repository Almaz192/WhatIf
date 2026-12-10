// STUB (coordinator): agent C replaces this file. Agent C's shots must tile [SEG.s8, SEG.s11) exactly; hard cuts only.
import type { Shot } from "../../engine/Stage";
import { SEG } from "./timeline";

export const shotsC = (): Shot[] => [
  { id: "C-stub", from: SEG.s8, to: SEG.s11, cam: [{ f: SEG.s8, pos: [0, 1.6, 4], look: [0, 1.4, 0] }], look: "day", scene: () => null },
];
