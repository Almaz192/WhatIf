// What If 02 "Invisible", segment 3 (agent C): the night convenience store floor plan, in metres.
// +y up, the street side is +z (front glass + sliding doors at z = 5), the till counter is at the back (z ~ -3.8) at
// the end of the main aisle (x = -1.0), the cashier zone behind it (z < -4.1) with the gum wall, a small night window
// and the security monitor on the back wall (z = -6). Fridges on the right wall (+x), snack shelves on the left wall.
export type V3 = [number, number, number];

export const STORE = {
  x0: -4.4, x1: 4.6, z0: -6.0, z1: 5.0, h: 3.0,
  aisleX: -1.0,
  /** gondolas (double-sided shelf runs): centre x, half width, z range */
  gondolas: [{ x: -2.6, w: 0.4 }, { x: 0.6, w: 0.4 }, { x: 2.6, w: 0.4 }],
  gz: [-2.2, 2.8] as [number, number],
  gh: 1.58,
  wallShelf: { x: -4.4, depth: 0.42, z: [-3.4, 4.3] as [number, number] },
  fridge: { x: 4.6, depth: 0.62, z: [-2.6, 3.4] as [number, number], doors: 8 },
  counter: { x: [-1.8, 2.6] as [number, number], z: [-4.1, -3.5] as [number, number], h: 0.95 },
  sideCounter: { x: [2.6, 3.05] as [number, number], z: [-6.0, -3.5] as [number, number] },
  /** the till on the counter: base centre on the counter top; the drawer slides toward -z (to the operator) */
  register: [-0.8, 0.95, -3.82] as V3,
  heroAtTill: [-0.8, 0, -4.66] as V3,
  /** the cashier stocks the gum wall with his back to the counter */
  cashier: [0.35, 0, -5.42] as V3,
  backShelf: { x: [-1.8, 1.4] as [number, number], z: -6.0, depth: 0.32, y: [0.9, 2.02] as [number, number] },
  backWindow: { x: [1.6, 2.5] as [number, number], y: [1.0, 2.35] as [number, number] },
  monitor: { pos: [0.35, 2.36, -5.9] as V3, w: 0.62, h: 0.4, tilt: 14 },
  clock: [-1.05, 2.5, -5.97] as V3,
  doors: { x: -1.0, z: 5.0, w: 1.8, h: 2.2 },
  glass: { y: [0.42, 2.62] as [number, number] },
  /** security cameras (ceiling mounts) and where each looks by default; sc2 turns to follow the money in shot C5; sc1, sc3 + the dome sc4 auto-track it from C4 */
  secCams: {
    sc1: { pos: [-0.25, 2.84, -3.25] as V3, look: [-1.02, 1.03, -1.3] as V3, fov: 26 },
    sc2: { pos: [-0.5, 2.5, 2.05] as V3, look: [-1.03, 1.03, -1.8] as V3, fov: 24 },
    sc3: { pos: [-4.12, 2.74, -3.15] as V3, look: [-1.03, 1.03, -1.8] as V3, fov: 22 },
    sc4: { pos: [-1.0, 2.84, -0.4] as V3, look: [-1.03, 1.03, -1.8] as V3, fov: 34 },
  },
} as const;
