// What If 09 "Bitcoin USB" (agent D): s13, 1653-1798, the theft of 2016. Two shots, one eased move each (world/usb/vaultD.tsx):
//   D13a 1653-1718 the open vault: the coins fly out of the boxes and heaps and stream through the round door at the lens
//   D13b 1718-1798 the hooded hacker: the river winds down into the plug of the clean stick between his fingers
import React from "react";
import type { Shot } from "../../engine/Stage";
import { dolly } from "../../engine/camera";
import { GRADES } from "../../engine/looks";
import { D13, FIG_D, HackerSceneD, VaultSceneD, WZ } from "../../world/usb/vaultD";
import { even01 } from "../../world/usb/kitB";

/** the night grade with the middle tones and the colours kept (both shots must read on a phone) */
const RICH = { ...GRADES.night, ky: GRADES.interior.ky, sat: [1.0, 1.08, 1.06] as [number, number, number], tintS: [0.024, 0.0] as [number, number], tintM: [0.004, 0.002] as [number, number], vig: [0.2, 0.36] as [number, number] };

export const vaultShotsD = (): Shot[] => [
  { id: "D13a-vault", from: D13.from, to: D13.cut, look: "night", grade: RICH, ink: false, bloom: 0.5, fov: 44,
    cam: [{ f: D13.from, pos: dolly([-2.75, 1.95, 6.9], [-2.5, 1.88, 6.35], D13.from, D13.cut, even01), look: dolly([0.52, 1.42, WZ], [0.7, 1.48, WZ], D13.from, D13.cut, even01), fov: 44 }],
    dof: { blur: 3, focus: [0.4, 1.5, WZ + 0.8] }, scene: ({ f }) => <VaultSceneD f={f} /> },
  { id: "D13b-hacker", from: D13.cut, to: D13.to, look: "night", grade: RICH, ink: false, bloom: 0.4, fov: 30,
    cam: [{ f: D13.cut, pos: dolly([FIG_D[0] - 0.06, FIG_D[1] + 0.24, FIG_D[2] + 3.3], [FIG_D[0] + 0.05, FIG_D[1] + 0.2, FIG_D[2] + 3.08], D13.cut, D13.to, even01), look: dolly([FIG_D[0], FIG_D[1] - 0.07, FIG_D[2]], [FIG_D[0] + 0.01, FIG_D[1] - 0.06, FIG_D[2]], D13.cut, D13.to, even01), fov: 30 }],
    dof: { blur: 14, focus: [FIG_D[0], FIG_D[1], FIG_D[2] + 0.42] }, scene: ({ f }) => <HackerSceneD f={f} /> },
];
