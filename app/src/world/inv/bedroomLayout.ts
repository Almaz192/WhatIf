// What If 02 "Invisible" draft 2 (agent W): the layout of HIS small bedroom (bedroom.tsx), shared by the room, the duvet,
// the hero's bed poses (bedroomPoses.ts) and the wake-up shots (videos/invisible/shotsA_wake.tsx). Pure numbers.
// Metres, y up, floor y = 0. The single bed has its head on the back wall (z = Z0) and its long side on the left wall
// (x = X0), which holds the window: the low morning sun (SUN = direction toward the sun, from the left and a little
// from the front) comes in over the bed and lands on the pillow, his face and the back wall.
export type V3 = [number, number, number];

export const BR = {
  X0: -1.75, X1: 1.85, Z0: -2.35, Z1: 2.4, H: 2.6, WALL: 0.12,
  /** the mattress footprint and its top */
  bed: { x0: -1.71, x1: -0.75, z0: -2.31, z1: -0.31, top: 0.5 },
  /** the window opening in the left wall */
  win: { z0: -1.75, z1: -0.45, y0: 1.0, y1: 2.15 },
  /** the inner window sill (top at win.y0), depth into the room */
  sillD: 0.21,
  /** the alarm clock on the sill: bottom centre, turned to face the room diagonally (deg) */
  clock: { pos: [-1.645, 1.0, -0.95] as V3, rotY: 36, w: 0.2, h: 0.11, d: 0.075 },
  /** nightstand on the room side of the bed head */
  stand: { x0: -0.69, x1: -0.27, z0: -2.33, z1: -1.93, h: 0.55 },
  /** the pillow (centre of its footprint, half sizes) */
  pillow: { x: -1.3, z: -1.97, hw: 0.34, hd: 0.22, hh: 0.088 },
};
/** toward the low morning sun: from the left (window) side, high, from the room's front */
export const SUN: V3 = [-0.6, 0.55, 0.58];
/** where the hero lies / sits (person origin on the floor, under his pelvis) */
export const HERO_BED: V3 = [-1.32, 0, -1.3];
