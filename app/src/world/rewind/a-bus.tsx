// What If 14 (agent A): the yellow school bus: a bonnet in front, black rub rails, a real doorway with two folding leaves, steps, seats, a driver, a rear window.
// LOCAL FRAME (metres): origin on the road under the middle, the NOSE looks along +z, the curb (door) side is -x, the street side +x.
//   doorway z DOOR_Z on the curb side; floor y FLOOR; the rear window is in the plane z = REAR. Place it with `p`; `roll` = metres travelled (wheels turn).
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { Parts, PartsB, add, box, cyl, rbox } from "../death/kitB";
import { std } from "../ten/motelKit";
import { memo } from "../util";
import { Sign } from "../midnight/kit";
import type { V3 } from "../usb/kitB";

export const HW = 1.16, FLOOR = 0.72, REAR = -4.6, FRONT = 2.1, NOSE = 3.95;
export const DOOR_Z: [number, number] = [0.92, 1.92];
export const DRIVER_AT: V3 = [0.56, FLOOR, 0.98];
/** the middle of seat row i (0 = the last row), side -1 curb / 1 street: the point on the floor under the sitter; the cushion top is SEAT_Y above the floor */
export const SEAT_Y = 0.4;
export const seatAt = (i: number, side: 1 | -1): V3 => [side * 0.66, FLOOR, REAR + 0.62 + i * 0.8];
const Y0 = 0.36, SILL = 1.42, BELT = 2.2, EAVE = 2.5, RISE = 0.36, T = 0.06;
const YEL = "#ffbe0a", BLK = "#1b1c20";
const mats = () => memo("rew:bus:mats", () => ({
  yellow: std(YEL, 0.38, 0.05), black: std(BLK, 0.55), roof: std("#fff3d6", 0.6), dark: std("#23252b", 0.8), floor: std("#5d6068", 0.9), step: std("#9aa0a8", 0.6, 0.3), inner: std("#e9dfc4", 0.85),
  seat: std("#9a5a34", 0.7), seat2: std("#7c4526", 0.75), steel: std("#c9ced6", 0.3, 0.7), pole: std("#f4f1e6", 0.35, 0.4), mud: std("#2a2b2f", 0.9),
  red: std("#c8221a", 0.4, 0, { emissive: new THREE.Color("#ff2a1a"), emissiveIntensity: 0.35 }), amber: std("#ff9a1a", 0.4, 0, { emissive: new THREE.Color("#ff8a00"), emissiveIntensity: 0.4 }),
  lamp: std("#fffbe8", 0.3, 0, { emissive: new THREE.Color("#fff2c8"), emissiveIntensity: 0.7 }), strip: std("#ffffff", 0.5, 0, { emissive: new THREE.Color("#fff0cc"), emissiveIntensity: 1.1 }),
  tyre: std("#1d1e22", 0.92), rim: std(YEL, 0.45), hub: std("#e4e7ec", 0.3, 0.6),
  glass: std("#cfe6ee", 0.06, 0, { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
}) as Record<string, THREE.Material>);

const roofPts = (dx: number, n = 20): THREE.Vector2[] => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n), c = Math.cos(a), s = Math.sin(a); return new THREE.Vector2((HW - dx) * Math.sign(c) * Math.abs(c) ** 0.62, EAVE - (dx > 0 ? 0.002 : 0) + (RISE - dx) * Math.abs(s) ** 0.8); });
/** an extruded shape; three r175 leaves the end caps out when there is no bevel, so they are added here */
const extr = (P: Parts, k: string, shape: THREE.Shape, z0: number, z1: number) => { const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, z0); add(P, k, g); const a = new THREE.ShapeGeometry(shape, 8).toNonIndexed(); a.translate(0, 0, z1); add(P, k, a); const b = new THREE.ShapeGeometry(shape, 8).toNonIndexed(), q = b.attributes.position as THREE.BufferAttribute; for (let i = 0; i < q.count; i += 3) { const x = q.getX(i), y = q.getY(i); q.setXY(i, q.getX(i + 1), q.getY(i + 1)); q.setXY(i + 1, x, y); } b.computeVertexNormals(); b.translate(0, 0, z0); add(P, k, b); };
/** the cross-section of the body (front and rear walls) with rounded window holes */
const wall = (holes: [number, number, number, number][], y0: number) => {
  const s = new THREE.Shape(), r = roofPts(0.004); s.moveTo(-HW + 0.004, y0); r.forEach((p) => s.lineTo(p.x, p.y)); s.lineTo(HW - 0.004, y0); s.closePath();
  for (const [x0, x1, a, b] of holes) { const h = new THREE.Path(), q = 0.07; h.moveTo(x0 + q, a); h.lineTo(x1 - q, a); h.quadraticCurveTo(x1, a, x1, a + q); h.lineTo(x1, b - q); h.quadraticCurveTo(x1, b, x1 - q, b); h.lineTo(x0 + q, b); h.quadraticCurveTo(x0, b, x0, b - q); h.lineTo(x0, a + q); h.quadraticCurveTo(x0, a, x0 + q, a); s.holes.push(h); }
  return s;
};
const ARCH: [number, number] = [-3.02, -1.78], WZ = [-2.4, 2.98], WR = 0.47;
const REARW: [number, number, number, number] = [-0.86, 0.86, 1.36, 2.3];
/** open = the shot from the aisle: the three seats in front of the last row are left out */
const build = (open: boolean): Parts => {
  const P: Parts = {};
  for (const s of [-1, 1]) {
    const x: [number, number] = s < 0 ? [-HW, -HW + T] : [HW - T, HW], out = (d: number): [number, number] => (s < 0 ? [-HW - d, -HW + 0.01] : [HW - 0.01, HW + d]);
    const cuts: [number, number, number][] = [[ARCH[0], ARCH[1], 1.02], ...(s < 0 ? [[DOOR_Z[0], DOOR_Z[1], 9] as [number, number, number]] : [])];
    let z = REAR + T; for (const [a, b, top] of cuts) { box(P, "yellow", x, [Y0, SILL], [z, a]); if (top < SILL) box(P, "yellow", x, [top, SILL], [a, b]); z = b; } box(P, "yellow", x, [Y0, SILL], [z, FRONT - T]);
    const rails = (a: number, b: number) => { for (const y of [0.42, 0.78, 1.12, 1.36]) if (!(y < 1.02 && a < ARCH[1] && b > ARCH[0])) box(P, "black", out(0.018), [y, y + 0.055], [a, b]); };
    rails(REAR + 0.002, ARCH[0]); rails(ARCH[0] + 0.0, ARCH[1]); rails(ARCH[1], s < 0 ? DOOR_Z[0] - 0.05 : FRONT - 0.002);
    box(P, "black", out(0.018), [BELT + 0.0, BELT + 0.055], [REAR + 0.002, FRONT - 0.002]);
    // window pillars, the band above the windows
    const n = 7, a0 = REAR + T, a1 = 0.86, w = (a1 - a0) / n;
    for (let i = 0; i <= n; i++) { const c = a0 + w * i; box(P, "yellow", x, [SILL, BELT], [Math.max(REAR + T, c - 0.05), c + 0.05]); }
    if (s > 0) { box(P, "yellow", x, [SILL, BELT], [1.96, FRONT - T]); } else box(P, "yellow", x, [SILL, BELT], [DOOR_Z[1], FRONT - T]);
    box(P, "yellow", x, [BELT, EAVE + 0.02], [REAR + T, FRONT - T]);
    box(P, "black", [x[0] + 0.012, x[1] - 0.012], [1.84, 1.87], [REAR + T, DOOR_Z[0] - 0.06]);
    box(P, "glass", s < 0 ? [-HW + 0.025, -HW + 0.03] : [HW - 0.03, HW - 0.025], [SILL, BELT], [REAR + T, s < 0 ? DOOR_Z[0] - 0.05 : FRONT - T]);
    box(P, "inner", s < 0 ? [-HW + T, -HW + T + 0.01] : [HW - T - 0.01, HW - T], [FLOOR, SILL - 0.01], [REAR + T, s < 0 ? DOOR_Z[0] : FRONT - T]);
    // rear wheel box and arch lip
    box(P, "dark", s < 0 ? [-HW + 0.42, -HW + 0.44] : [HW - 0.44, HW - 0.42], [Y0 - 0.02, 1.02], ARCH);
    box(P, "black", out(0.03), [1.0, 1.06], [ARCH[0] - 0.04, ARCH[1] + 0.04]);
    // bonnet side: fender over the front wheel, a mirror on an arm
    rbox(P, "yellow", [s * 0.93, 1.04, WZ[1] - 0.03], [0.42, 0.24, 1.42], 0.11); rbox(P, "black", [s * 0.93, 0.915, WZ[1] - 0.03], [0.38, 0.03, 1.3], 0.012);
    rbox(P, "dark", [s * 0.62, 0.72, WZ[1]], [0.12, 0.5, 1.1], 0.03);
    cyl(P, "black", [s * 1.0, 1.15, 3.35], 0.018, 0.018, 0.66, 8, [0.12, 0, -s * 0.28]); rbox(P, "black", [s * 1.2, 1.86, 3.42], [0.22, 0.32, 0.07], 0.035); rbox(P, "steel", [s * 1.2, 1.86, 3.379], [0.17, 0.26, 0.012], 0.005);
    // lamps
    cyl(P, "steel", [s * 0.66, 1.16, 3.78], 0.155, 0.155, 0.06, 22, [Math.PI / 2, 0, 0]); cyl(P, "lamp", [s * 0.66, 1.16, 3.81], 0.125, 0.125, 0.05, 22, [Math.PI / 2, 0, 0]);
    for (const [zz, dz] of [[FRONT, 1], [REAR, -1]] as [number, number][]) { cyl(P, "black", [s * 0.86, 2.5, dz > 0 ? zz - 0.01 : zz - 0.03], 0.125, 0.125, 0.04, 20, [Math.PI / 2, 0, 0]); cyl(P, "red", [s * 0.86, 2.5, dz > 0 ? zz + 0.01 : zz - 0.055], 0.095, 0.095, 0.05, 20, [Math.PI / 2, 0, 0]); cyl(P, "amber", [s * 0.62, 2.53, dz > 0 ? zz + 0.0 : zz - 0.045], 0.07, 0.07, 0.05, 18, [Math.PI / 2, 0, 0]); }
    cyl(P, "red", [s * 0.92, 1.1, REAR - 0.045], 0.11, 0.11, 0.05, 20, [Math.PI / 2, 0, 0]); cyl(P, "amber", [s * 0.92, 0.86, REAR - 0.04], 0.07, 0.07, 0.045, 18, [Math.PI / 2, 0, 0]);
  }
  // roof: a rounded shell; front and rear walls
  const ro = new THREE.Shape(), o = roofPts(0), i2 = roofPts(T); ro.moveTo(o[0].x, o[0].y); o.forEach((p) => ro.lineTo(p.x, p.y)); [...i2].reverse().forEach((p) => ro.lineTo(p.x, p.y)); ro.closePath(); extr(P, "yellow", ro, REAR + T, FRONT - T);
  extr(P, "yellow", wall([REARW], Y0), REAR, REAR + T); extr(P, "yellow", wall([[-1.0, -0.03, 1.56, 2.28], [0.03, 1.0, 1.56, 2.28]], Y0), FRONT - T, FRONT);
  box(P, "glass", [-0.9, 0.9], [1.3, 2.34], [REAR + 0.028, REAR + 0.032]); box(P, "glass", [-1.04, 1.04], [1.5, 2.32], [FRONT - 0.032, FRONT - 0.028]);
  for (const y of [0.78, 1.12]) box(P, "black", [-HW + 0.01, HW - 0.01], [y, y + 0.055], [REAR - 0.02, REAR + 0.01]);
  // bonnet, grille, bumpers
  rbox(P, "yellow", [0, 1.17, 2.93], [1.44, 0.78, 1.8], 0.16); rbox(P, "yellow", [0, 1.53, 2.7], [1.1, 0.1, 1.3], 0.045);
  rbox(P, "black", [0, 1.13, 3.81], [0.84, 0.5, 0.06], 0.025); for (let k = 0; k < 5; k++) rbox(P, "steel", [0, 0.95 + k * 0.09, 3.843], [0.76, 0.03, 0.02], 0.008);
  rbox(P, "black", [0, 0.62, 3.88], [2.2, 0.24, 0.14], 0.05); rbox(P, "black", [0, 0.6, REAR - 0.09], [2.26, 0.24, 0.16], 0.05);
  box(P, "mud", [-0.8, 0.8], [0.26, Y0 + 0.02], [REAR + 0.3, 3.5]);
  // floor (the step well is left open), ceiling lamps
  const well = -0.5; box(P, "floor", [-HW + T, HW - T], [FLOOR - 0.05, FLOOR], [REAR + T, DOOR_Z[0]]); box(P, "floor", [well, HW - T], [FLOOR - 0.05, FLOOR], [DOOR_Z[0], FRONT - T]); box(P, "floor", [-HW + T, well], [FLOOR - 0.05, FLOOR], [DOOR_Z[1], FRONT - T]);
  box(P, "step", [-HW + 0.02, -0.82], [0.24, 0.3], [DOOR_Z[0] + 0.02, DOOR_Z[1] - 0.02]); box(P, "step", [-0.84, well], [0.45, 0.51], [DOOR_Z[0] + 0.02, DOOR_Z[1] - 0.02]);
  box(P, "dark", [-0.845, -0.835], [0.3, 0.45], [DOOR_Z[0], DOOR_Z[1]]); box(P, "dark", [well - 0.01, well], [0.51, FLOOR - 0.05], [DOOR_Z[0], DOOR_Z[1]]);
  for (const z of DOOR_Z) box(P, "inner", [-HW + T, well], [0.24, FLOOR - 0.05], z === DOOR_Z[0] ? [z - 0.012, z] : [z, z + 0.012]);
  box(P, "yellow", [well - 0.02, well + 0.03], [FLOOR - 0.02, FLOOR + 0.012], [DOOR_Z[0], DOOR_Z[1]]);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) rbox(P, "strip", [s * 0.42, EAVE + 0.2, REAR + 0.9 + k * 1.55], [0.16, 0.04, 0.8], 0.015);
  // seats
  for (let i = 0; i < 6; i++) if (!(open && i > 0 && i < 4)) for (const s of [-1, 1] as const) { const [x, y, z] = seatAt(i, s), hi = i === 0 ? 0.62 : 0.86; rbox(P, "seat", [x, y + 0.33, z], [0.84, 0.14, 0.44], 0.05); rbox(P, "seat2", [x, y + (0.3 + hi) / 2 + 0.05, z - 0.27], [0.84, hi - 0.2, 0.11], 0.05); box(P, "steel", [x - 0.02, x + 0.02], [y, y + 0.27], [z - 0.12, z + 0.12]); }
  // the driver's place
  const [dx, dy, dz] = DRIVER_AT; rbox(P, "seat2", [dx, dy + 0.4, dz], [0.54, 0.14, 0.5], 0.05); rbox(P, "seat2", [dx, dy + 0.82, dz - 0.3], [0.5, 0.8, 0.12], 0.05); cyl(P, "dark", [dx, dy, dz], 0.09, 0.06, 0.34, 12);
  rbox(P, "dark", [0.32, 1.15, FRONT - 0.23], [1.5, 0.34, 0.34], 0.06); cyl(P, "dark", [dx, 1.18, FRONT - 0.42], 0.03, 0.03, 0.34, 10, [-0.6, 0, 0]);
  for (const [x, z, h] of [[-0.44, 0.9, 1.7], [0.2, 0.55, 1.7]]) cyl(P, "pole", [x, FLOOR, z], 0.02, 0.02, h, 10); cyl(P, "pole", [-0.98, 0.62, DOOR_Z[1] - 0.05], 0.02, 0.02, 0.9, 10, [0, 0, -0.55]);
  return P;
};
const wheelParts = (): Parts => { const P: Parts = {}, R = Math.PI / 2; cyl(P, "tyre", [-0.15, 0, 0], WR, WR, 0.3, 32, [0, 0, -R]); cyl(P, "rim", [-0.156, 0, 0], 0.29, 0.29, 0.312, 26, [0, 0, -R]); cyl(P, "hub", [-0.175, 0, 0], 0.1, 0.1, 0.35, 18, [0, 0, -R]); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * R * 2; cyl(P, "dark", [-0.16, Math.cos(a) * 0.19, Math.sin(a) * 0.19], 0.035, 0.035, 0.32, 10, [0, 0, -R]); } return P; };
const leafParts = (): Parts => { const P: Parts = {}, w = (DOOR_Z[1] - DOOR_Z[0]) / 2 - 0.01; for (const [a, b] of [[0, 0.055], [w - 0.055, w]] as [number, number][]) box(P, "black", [-0.018, 0.018], [0.3, BELT - 0.02], [a, b]); for (const [a, b] of [[0.3, 0.44], [1.2, 1.28], [BELT - 0.1, BELT - 0.02]] as [number, number][]) box(P, "black", [-0.016, 0.016], [a, b], [0.05, w - 0.05]); box(P, "glass", [-0.003, 0.003], [0.44, BELT - 0.1], [0.05, w - 0.05]); return P; };

/** p = where the bus stands; door 0 shut .. 1 open; roll = metres travelled; steer = angle of the steering wheel (rad); lit = brightness inside; sway = body roll (rad) */
export const SchoolBus: React.FC<{ p?: V3; door?: number; roll?: number; steer?: number; lit?: number; sway?: number; aisle?: boolean; children?: React.ReactNode }> = ({ p = [0, 0, 0], door = 0, roll = 0, steer = 0, lit = 1, sway = 0, aisle = false, children }) => {
  const M = mats(), k = Math.min(1, Math.max(0, door)), so = { bg: YEL, fg: "#16171a", size: 0.72 };
  return (
    <group position={p}>
      <group rotation={[0, 0, sway]}>
        <PartsB id={aisle ? "rew:busAisle" : "rew:bus"} build={() => build(aisle)} mats={M} noCast={["glass", "strip", "lamp"]} />
        {[0, 1].map((i) => (<group key={i} position={[-HW + 0.03, 0, i ? DOOR_Z[1] - 0.005 : DOOR_Z[0] + 0.005]} rotation={[0, (i ? Math.PI : 0) + (i ? 3.0 : -1.42) * k, 0]}><PartsB id="rew:busLeaf" build={leafParts} mats={M} noCast={["glass"]} /></group>))}
        <Sign p={[0, 2.62, FRONT + 0.004]} w={1.0} h={0.24} d={0.02} text="SCHOOL BUS" o={so} /><Sign p={[0, 2.62, REAR - 0.004]} r={[0, Math.PI, 0]} w={1.0} h={0.24} d={0.02} text="SCHOOL BUS" o={so} />
        <Sign p={[-HW - 0.004, 2.385, -1.7]} r={[0, -Math.PI / 2, 0]} w={2.5} h={0.24} d={0.016} text="SCHOOL BUS" o={so} /><Sign p={[HW + 0.004, 2.385, -1.7]} r={[0, Math.PI / 2, 0]} w={2.5} h={0.24} d={0.016} text="SCHOOL BUS" o={so} />
        <group position={[DRIVER_AT[0], 1.48, FRONT - 0.6]} rotation={[-0.6 + Math.PI / 2, 0, 0]}><mesh rotation={[0, 0, steer]} geometry={memo("rew:bus:sw", () => new THREE.TorusGeometry(0.21, 0.018, 10, 32))} material={M.black} layers={NOINK} castShadow /><mesh rotation={[0, 0, steer]} geometry={memo("rew:bus:swb", () => new THREE.BoxGeometry(0.4, 0.035, 0.02))} material={M.black} layers={NOINK} /></group>
        {lit > 0 ? <><pointLight position={[0, 2.3, 1.2]} color="#ffe9bd" intensity={5 * lit} distance={5} decay={1.5} /><pointLight position={[0, 2.35, -2.6]} color="#ffe9bd" intensity={5 * lit} distance={6} decay={1.5} /></> : null}
        {children}
      </group>
      {[[-1, WZ[0]], [1, WZ[0]], [-1, WZ[1]], [1, WZ[1]]].map(([s, z], i) => <group key={i} position={[s * 0.96, WR, z]} rotation={[roll / WR, 0, 0]}><PartsB id="rew:busWheel" build={wheelParts} mats={M} /></group>)}
    </group>
  );
};
