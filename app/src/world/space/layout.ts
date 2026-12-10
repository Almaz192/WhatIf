// READY (agent A, 2026-12-10): What If 06 - ONE world frame for the station outside AND inside (metres, +y = away from
// the Earth). Every set (station.tsx outside, airlock.tsx, module.tsx) is built in these coordinates, so a camera inside
// the airlock sees the real module through the inner-hatch window and the real Earth / station through the porthole.
//   LAB      the friend's module: a cylinder along x (outer radius 2.1), square interior +-1.0 (y, z), x LAB.x0..LAB.x1
//   AIR      the airlock: a cylinder along z at x = AIR.x, y = 0; interior radius 1.05 from the inner hatch (z AIR.zIn)
//            to the outer hatch (z AIR.zOut, facing +z, toward the usual camera side); outer radius 1.25
//   HATCH    outer hatch (exterior): centre, normal (+z), opening radius, hinge (left edge, x - r); open 0..1 -> 105 deg out
//   RAIL     the yellow handrail along the airlock's +x side next to the hatch (a -> b), railAt(u)
//   WINDOW   the lab window (exterior centre, normal +z, radius); the friend's laptop sits inside next to it
//   WINCH    the cord winch drum inside the airlock (wall, -x side near the inner hatch); WINCH_OUT = where the cord
//            leaves the hatch rim (route a cord from outside: from -> via [HATCH.cordExit] -> WINCH)
//   PORTHOLE the airlock porthole (+x wall, tilted down toward the Earth); LAMP (red / green), VENTS, THERMOS_CLIP
//   LAPTOP, FRIEND_SPOT (the friend floating at the laptop, facing -z = back to the airlock / window)
type V3 = [number, number, number];
const nrm = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
/** toward the sun (world): from the right (+x), above, a little in front (+z, the usual camera side) */
export const SUN_DIR: V3 = nrm([0.72, 0.5, 0.48]);
export const LAB = { x0: -2.0, x1: 10.0, r: 2.1, half: 1.0 } as const;
export const NODE = { x0: -7.5, x1: -2.0, r: 2.25 } as const;
export const AFT = { x0: -18.0, x1: -7.5, r: 2.0 } as const;
export const TRUSS = { y: 4.6, z: 0, x0: -46, x1: 46, size: 2.2 } as const;
export const WINGS_X = [-36, -22, 22, 36] as const;          // solar wing masts on the truss
export const WING = { w: 11.5, len: 31, gap: 2.6 } as const;  // each wing: width (x), length (y), gap from the truss

export const AIR = { x: 4.0, zIn: 2.1, zOut: 5.45, rIn: 1.05, rOut: 1.25, zEnd: 5.6 } as const;
export const HATCH = {
  center: [AIR.x, 0, AIR.zEnd] as V3, normal: [0, 0, 1] as V3, r: 0.56,
  hinge: [AIR.x - 0.56, 0, AIR.zEnd + 0.04] as V3,
  /** where a cord coming out of the airlock crosses the hatch opening (low on the +x side of the rim) */
  cordExit: [AIR.x + 0.3, -0.38, AIR.zEnd + 0.02] as V3,
  number: "2",
};
export const RAIL = { a: [AIR.x + 1.36, 0.32, 2.75] as V3, b: [AIR.x + 1.36, 0.32, 5.25] as V3, r: 0.022 };
export const railAt = (u: number): V3 => [RAIL.a[0], RAIL.a[1], RAIL.a[2] + (RAIL.b[2] - RAIL.a[2]) * u];
/** a second short rail on the end cap, above the hatch (hold while looking out) */
export const RAIL_TOP = { a: [AIR.x - 0.45, 0.82, AIR.zEnd + 0.12] as V3, b: [AIR.x + 0.45, 0.82, AIR.zEnd + 0.12] as V3, r: 0.022 };
export const WINDOW = { center: [5.95, 0.2, LAB.r] as V3, normal: [0, 0, 1] as V3, r: 0.3, inner: [5.95, 0.2, LAB.half] as V3 };

// inside the airlock
export const WINCH: V3 = [AIR.x - 0.82, -0.5, 2.65];          // drum centre (axis along z), on the -x / lower wall
export const WINCH_OUT: V3 = HATCH.cordExit;
export const PORTHOLE = { center: [AIR.x + 0.93, -0.42, 3.95] as V3, normal: [0.9, -0.42, 0] as V3, r: 0.2 };
export const LAMP: V3 = [AIR.x - 0.55, 0.86, 2.32];             // red / green hatch lamp, above the inner hatch, left
export const VENTS: V3[] = [[AIR.x - 0.98, 0.25, 4.7], [AIR.x + 0.98, 0.3, 3.0]];
export const THERMOS_CLIP: V3 = [AIR.x - 0.97, 0.05, 4.3];       // the thermos sits in a clip on the -x wall
export const INNER_WINDOW = { center: [AIR.x, 0.18, AIR.zIn] as V3, r: 0.15 };
export const WINCH_BUTTON: V3 = [AIR.x - 0.9, 0.15, 2.45];

// inside the lab
export const LAPTOP: V3 = [4.55, 0.05, -0.62];                  // screen centre, on a bracket off the -z rack wall
export const FRIEND_SPOT: V3 = [4.45, -0.75, -0.05];            // <You position> (pelvis-origin feet point) for floatType, rotationY 180
