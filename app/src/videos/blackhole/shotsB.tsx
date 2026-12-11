// What If 07 "Black Hole": agent B's shots (s7, s8, s9). STUB by the coordinator: replace it; tile [SEG.s7, SEG.s10) exactly.
import React from "react";
import type { Shot } from "../../engine/Stage";
import { HoleSky, HoleLights, HOLE_GRADE } from "../../world/hole/sky";
import { HeroSuit } from "../../world/hole/suit";
import { SEG } from "./timeline";

export const shotsB = (): Shot[] => [{
  id: "B0-stub", from: SEG.s7, to: SEG.s10, grade: HOLE_GRADE, ink: false,
  cam: [{ f: SEG.s7, pos: [0.4, 1.15, 3.4], look: [0, 1.05, 0], fov: 40, push: 0.1 }],
  scene: ({ f }) => <><HoleSky dir={[0.25, 0.12, -1]} size={11} /><HoleLights target={[0, 1, 0]} /><HeroSuit pose="float" t={f / 30} expr="scared" position={[0, 0, 0]} rotationY={8} jet={0.8} /></>,
}];
