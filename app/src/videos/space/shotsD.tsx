// STUB (coordinator): agent D replaces this file. Agent D's shots must tile [SEG.s11, SEG.end) exactly; hard cuts only.
import type { Shot } from "../../engine/Stage";
import { SEG } from "./timeline";

export const shotsD = (): Shot[] => [
  { id: "D-stub", from: SEG.s11, to: SEG.end, cam: [{ f: SEG.s11, pos: [0, 1.6, 4], look: [0, 1.4, 0] }], look: "day", scene: () => null },
];
