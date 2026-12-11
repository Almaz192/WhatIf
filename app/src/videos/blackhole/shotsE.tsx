// What If 07 "Black Hole": shotsE, the ending (SEG.fall - end). STUB shots: agent E replaces the scenes, keeps the function name.
import React from "react";
import type { Shot } from "../../engine/Stage";
import { HoleLights, HoleSky, HOLE_GRADE } from "../../world/hole/sky";
import { SEG, W, TOTAL } from "./timeline";

const stub = (id: string, from: number, to: number): Shot => ({
  id, from, to, look: "day", grade: HOLE_GRADE, ink: false, cam: [{ f: from, pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }],
  scene: () => <><HoleSky size={10} /><HoleLights /></>,
});
export const shotsE = (): Shot[] => [
  stub("E1-fall", SEG.fall, W.until - 4),
  stub("E2-tenth", W.until - 4, SEG.s9),
  stub("E3-stream", SEG.s9, W.hole4 - 14),
  stub("E4-heavier", W.hole4 - 14, SEG.s10),
  stub("E5-cooper", SEG.s10, W.gentler - 22),
  stub("E6-gentler", W.gentler - 22, W.people - 6),
  stub("E7-catch", W.people - 6, SEG.s11),
  stub("E8-nobody", SEG.s11, TOTAL),
];
