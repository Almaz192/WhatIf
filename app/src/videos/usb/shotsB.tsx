// What If 09 "Bitcoin USB": agent B's shots. Hard cuts, tile exactly 583-956, 1196-1371, 1406-1653, 1653-1911 (the brief's cut frames).
//   s6   583-691   the gold B coin rolls to the cashier window, the grate drops, ID? lights up (world/usb/cashierB)
//   s7a  691-757   the coin on a dark glossy plane bursts into hundreds of small coins (world/usb/moneyB)
//   s7b  757-850   the coins drop into a grid of glowing boxes, the colours flip at "swap" (moneyB)
//   s7c  850-956   coins of light race through the huge maze, the trails fade (mazeB)
//   s10b 1196-1371 the phone close-up: the post, the date, `6 months ago` (phoneB)
//   s11b 1406-1442 flashback to the first burst, desaturated (moneyB)
//   s12a 1442-1541 the maze again: the eyes wake and look at the old box (mazeB)
//   s12b 1541-1653 every trail lights up again, all lines lead to him; he turns round in panic (mazeB)
//   s13  1653-1798 2016: the vault, the river of coins, the hooded figure with the new stick (vaultB)
//   s14  1798-1911 the dark office: the agents, the dot turns orange (officeB)
import React from "react";
import type { Shot } from "../../engine/Stage";
import { dolly } from "../../engine/camera";
import { GRADES } from "../../engine/looks";
import { CashierScene } from "../../world/usb/cashierB";
import { BurstScene, BoxScene } from "../../world/usb/moneyB";
import { MazeScene } from "../../world/usb/mazeB";
import { PhoneScene } from "../../world/usb/phoneB";
import { VaultScene } from "../../world/usb/vaultB";
import { OfficeScene } from "../../world/usb/officeB";
import { blinkAt, even01, gl5, key1, lerp } from "../../world/usb/kitB";

const ez = even01;
const NIGHT = { look: "night" as const, ink: false };
/** the flashback grade: the day curve with the colour drained and a heavier vignette */
const FLASH = { ...GRADES.day, sat: [0.18, 0.2, 0.22] as [number, number, number], tintS: [0.01, 0.0] as [number, number], vig: [0.5, 0.22] as [number, number] };
const FB_OFF = 685;     // flashback scene clock: scene frame = shot frame - 685 (the burst lands on "move", 1423)

export const shotsB = (): Shot[] => [
  // ---- s6: the coin and the window
  { id: "B6-cashier", from: 583, to: 691, ...NIGHT, bloom: 0.45, fov: 40,
    cam: [{ f: 583, pos: dolly([0.32, 1.38, 3.5], [0.85, 1.34, 3.4], 579, 660, ez), look: dolly([0.32, 1.5, 0.1], [0.85, 1.52, -0.1], 579, 660, ez), fov: 38 }],
    dof: { blur: 9, focus: (f) => [lerp(-0.1, 0.6, gl5(583, 655, f)), 1.2, 0.0] }, scene: ({ f }) => <CashierScene f={f} /> },
  // ---- s7a: the burst
  { id: "B7a-burst", from: 691, to: 757, ...NIGHT, bloom: 0.55, fov: 40,
    cam: [{ f: 691, pos: dolly([0.7, 0.95, 3.6], [0.2, 0.85, 3.1], 691, 757, ez), look: dolly([0, 0.45, 0], [0, 0.55, 0.2], 691, 757, ez), fov: 40 }],
    dof: { blur: 5, focus: [0, 0.5, 0.2] }, scene: ({ f }) => <BurstScene f={f} /> },
  // ---- s7b: the boxes
  { id: "B7b-boxes", from: 757, to: 850, look: "neon", ink: false, bloom: 0.7, fov: 40,
    cam: [{ f: 757, pos: dolly([0.0, 9.6, 5.6], [0.25, 8.5, 4.5], 757, 850, ez), look: [0, 0, 0.1], fov: 40 }],
    scene: ({ f }) => <BoxScene f={f} /> },
  // ---- s7c: the maze
  { id: "B7c-maze", from: 850, to: 956, look: "neon", ink: false, bloom: 0.85, fov: 42,
    cam: [{ f: 850, pos: dolly([-10, 11, 14], [-6.5, 9, 10.5], 850, 956, ez), look: dolly([0.5, 0, -1], [0.2, 0, -1.5], 850, 956, ez), fov: 42 }],
    scene: ({ f }) => <MazeScene f={f} mode="race" /> },
  // ---- s10b: the post
  { id: "B10b-phone", from: 1196, to: 1371, look: "interior", ink: false, bloom: 0.3, fov: 30,
    cam: [{ f: 1196, pos: dolly([0, 1.402, 0.375], [0, 1.4, 0.345], 1196, 1371, ez), look: [0, 1.4, 0], fov: 30 }],
    dof: { blur: 30, focus: [0, 1.4, 0.0] }, scene: ({ f }) => <PhoneScene f={f} /> },
  // ---- s11b: the flashback
  { id: "B11b-flash", from: 1406, to: 1442, ...NIGHT, grade: FLASH, bloom: 0.5, fov: 36,
    cam: [{ f: 1406, pos: dolly([-1.7, 0.7, 2.9], [-1.2, 0.75, 2.5], 1406, 1442, ez), look: [0, 0.5, 0.1], fov: 36 }],
    dof: { blur: 8, focus: [0, 0.3, 0] }, scene: ({ f }) => <BurstScene f={f - FB_OFF} /> },
  // ---- s12a: the eyes
  { id: "B12a-eyes", from: 1442, to: 1541, look: "neon", ink: false, bloom: 0.8, fov: 40,
    cam: [{ f: 1442, pos: dolly([0.0, 42, 24], [0.0, 27, 15], 1442, 1541, ez), look: [0, 0, 0], fov: 40 }],
    scene: ({ f }) => <MazeScene f={f} mode="eyes" /> },
  // ---- s12b: all lines lead to him
  { id: "B12b-lit", from: 1541, to: 1653, look: "neon", ink: false, bloom: 0.9, fov: 40,
    cam: [{ f: 1541, pos: dolly([2.4, 1.6, 5.4], [3.0, 4.6, 9.6], 1541, 1653, (u) => gl5(0, 1, Math.pow(u, 1.3))), look: dolly([0, 1.0, 0], [0, 0.9, 0], 1541, 1653, ez), fov: 40 }],
    dof: { blur: 0 },
    scene: ({ f }) => (
      <MazeScene f={f} mode="lit" hero={{
        yaw: lerp(180, 0, gl5(1566, 1596, f)), blink: blinkAt(f, [1560, 1594, 1630]),
        expr: f < 1594 ? "wonder" : "panic", look: [lerp(0, 0, 0), key1(f, [[1541, 4], [1566, 0]]), 0],
      }} />
    ) },
  // ---- s13: 2016
  { id: "B13a-vault", from: 1653, to: 1718, ...NIGHT, bloom: 0.7, fov: 42,
    cam: [{ f: 1653, pos: dolly([-1.0, 1.25, 3.4], [0.2, 1.5, 2.6], 1653, 1718, ez), look: dolly([0.3, 1.2, -1.8], [1.0, 1.5, -0.4], 1653, 1718, ez), fov: 42 }],
    scene: ({ f }) => <VaultScene f={f} /> },
  { id: "B13b-stick", from: 1718, to: 1798, ...NIGHT, bloom: 0.7, fov: 28,
    cam: [{ f: 1718, pos: dolly([1.96, 1.33, 2.2], [1.96, 1.3, 2.06], 1718, 1798, ez), look: [1.96, 1.29, 0.9], fov: 31 }],
    dof: { blur: 10, focus: [1.96, 1.25, 0.87] }, scene: ({ f }) => <VaultScene f={f} stick /> },
  // ---- s14: the office
  { id: "B14a-office", from: 1798, to: 1862, ...NIGHT, bloom: 0.5, fov: 42,
    cam: [{ f: 1798, pos: dolly([4.5, 1.55, 0.1], [4.2, 1.52, 0.05], 1798, 1862, ez), look: [1.0, 1.32, 0.0], fov: 36 }],
    scene: ({ f }) => <OfficeScene f={f} front /> },
  { id: "B14b-dot", from: 1862, to: 1911, ...NIGHT, bloom: 0.65, fov: 36,
    cam: [{ f: 1862, pos: dolly([-1.6, 1.65, 4.9], [-1.0, 1.6, 4.4], 1862, 1911, ez), look: [1.8, 1.5, -0.9], fov: 44 }],
    dof: { blur: 0 }, scene: ({ f }) => <OfficeScene f={f} /> },
];
