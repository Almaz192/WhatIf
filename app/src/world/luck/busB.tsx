// What If 08 "Infinite Luck" (agent B): our own clean, modern city bus for s11c and its replay. Unlike world/last/cars.tsx (a solid
// shell) this one has a REAL doorway and a real interior, so the hero can step in through the open doors and be seen inside through
// the windows. No brands, no text. World frame of MainStreet (x east, the curb-side wall at z = -5.0, the bus heads WEST):
//   u = metres along the bus from its centre, u = -5.5 is the nose (world x = BUS_X + u); z from -5.0 (curb side) to -2.5 (street side).
//   floor top y 0.30, one step (top y 0.15) in the doorway; the doorway is u -5.05 .. -3.95 (world x ~1.0 .. 2.0) on the curb side.
//   two sliding glass leaves close / open the doorway (`door` 0 = shut, 1 = open: the leaves slide behind the neighbouring wall).
import React from "react";
import * as THREE from "three";
import { Parts, V3, box, rbox, cyl, std, StaticParts } from "../sleep/nightsKit";

export const BUS_X = 6.0, BUS_Z = -3.75;
export const DOOR_U: [number, number] = [-5.05, -3.95];
export const DOOR_X = BUS_X + (DOOR_U[0] + DOOR_U[1]) / 2;        // 1.5: the middle of the doorway (world x)
const Z0 = -5.0, Z1 = -2.5, WALL = 0.06, FLOOR = 0.3;
const bx = (u: number) => BUS_X + u;

const mats = () => ({
  body: std("#eef1f3", 0.5, 0.1), tail: new THREE.MeshStandardMaterial({ color: "#7a1410", emissive: "#ff2a1a", emissiveIntensity: 0.8, roughness: 0.4 }), skirt: std("#2d8fa8", 0.5, 0.1), stripe: std("#14506a", 0.5), dark: std("#1b1e22", 0.7), tyre: std("#17181b", 0.9), hub: std("#aab2ba", 0.35, 0.7),
  frame: std("#2a2e33", 0.5, 0.4), floor: std("#7a8087", 0.8), seat: std("#2f6f9a", 0.85), seat2: std("#254f70", 0.85), pole: std("#e6b422", 0.4, 0.5), ceil: std("#e8ecee", 0.9),
  lamp: new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#fff6e0", emissiveIntensity: 1.6 }), amber: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffb21a", emissiveIntensity: 3 }),
  head: new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#fff2c8", emissiveIntensity: 2.2 }), roof: std("#d7dce0", 0.6, 0.2),
  glass: std("#9ec3d4", 0.08, 0.0, { transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }),
  glassFar: std("#2c4452", 0.1, 0.0, { transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide }),
}) as Record<string, THREE.Material>;

const busParts = (): Parts => {
  const P: Parts = {};
  const Y0 = 0.0, Y1 = 1.0, Y2 = 2.4, Y3 = 2.9, U0 = -5.5, U1 = 5.5;
  const arches: [number, number][] = [[-3.6, -2.4], [2.6, 3.8]];
  // ---- both side walls (z = Z0 curb side, z = Z1 street side)
  for (const [za, zb, side] of [[Z0, Z0 + WALL, 0], [Z1 - WALL, Z1, 1]] as [number, number, number][]) {
    const gaps: [number, number][] = side === 0 ? [DOOR_U] : [];
    // skirt: solid, with the wheel arches (and the doorway on the curb side) cut out
    const cuts = [...arches, ...gaps].sort((a, b) => a[0] - b[0]);
    let u = U0;
    for (const [a, b] of cuts) { if (a > u) box(P, "skirt", [bx(u), bx(a)], [Y0, Y1], [za, zb]); u = Math.max(u, b); }
    box(P, "skirt", [bx(u), bx(U1)], [Y0, Y1], [za, zb]);
    for (const [a, b] of arches) box(P, "skirt", [bx(a), bx(b)], [Y1 - 0.12, Y1], [za, zb]);         // above each arch
    box(P, "stripe", [bx(U0), bx(U1)], [Y1 - 0.06, Y1], [za - 0.004, zb + 0.004]);
    // window band: pillars every 1.3 m (glass planes below), the doorway region on the curb side is open
    for (let i = 0; i < 8; i++) {
      const a = -3.95 + i * 1.28, b = a + 0.1;
      if (b < U1 && !(side === 0 && a < DOOR_U[1] + 0.01 && a > DOOR_U[0] - 0.2)) box(P, "frame", [bx(a), bx(b)], [Y1, Y2], [za, zb]);
    }
    if (side === 0) { box(P, "frame", [bx(DOOR_U[0] - 0.1), bx(DOOR_U[0])], [Y1, Y2], [za, zb]); box(P, "frame", [bx(DOOR_U[1]), bx(DOOR_U[1] + 0.1)], [FLOOR, Y2], [za, zb]); }
    box(P, "frame", [bx(U0), bx(U1)], [Y1, Y1 + 0.05], [za, zb]); box(P, "frame", [bx(U0), bx(U1)], [Y2 - 0.05, Y2], [za, zb]);
    box(P, "body", [bx(U0), bx(U1)], [Y2, Y3], [za, zb]);                                                // the upper band (above the doorway too)
  }
  // glass: window planes in the band (curb side open at the doorway)
  box(P, "glass", [bx(-3.85), bx(U1 - 0.1)], [Y1 + 0.05, Y2 - 0.05], [Z0 + 0.01, Z0 + 0.012]);
  box(P, "glassFar", [bx(U0 + 0.1), bx(U1 - 0.1)], [Y1 + 0.05, Y2 - 0.05], [Z1 - 0.012, Z1 - 0.01]);
  // ---- wheel arches (dark), wheels recessed 7 cm behind the skirt face
  for (const [a, b] of arches) {
    const c = (a + b) / 2;
    for (const [z, zi] of [[Z0, 1], [Z1, -1]] as [number, number][]) {
      box(P, "dark", [bx(a), bx(b)], [Y0, Y1 - 0.12], [z + zi * 0.06, z + zi * 0.18]);                       // the arch's inner back
      cyl(P, "tyre", [bx(c), 0.35, z + zi * 0.3], 0.5, 0.5, 0.3, 28, [Math.PI / 2, 0, 0]);
      cyl(P, "hub", [bx(c), 0.35, z + zi * 0.3 - zi * 0.16], 0.27, 0.27, 0.02, 20, [Math.PI / 2, 0, 0]);
    }
  }
  // ---- nose and tail
  box(P, "body", [bx(U0), bx(U0 + WALL)], [Y1 - 0.05, Y3], [Z0, Z1]); box(P, "dark", [bx(U0 - 0.05), bx(U0)], [0.25, 0.55], [Z0 + 0.1, Z1 - 0.1]);   // front panel + bumper
  box(P, "body", [bx(U1 - WALL), bx(U1)], [Y0, Y3], [Z0, Z1]);
  // the tail (draft 3, seen as it pulls away): the teal skirt + stripe wrap round, a dark rear window, red lamps, a bumper
  box(P, "skirt", [bx(U1), bx(U1 + 0.012)], [Y0 + 0.2, Y1], [Z0, Z1]); box(P, "stripe", [bx(U1), bx(U1 + 0.016)], [Y1 - 0.06, Y1], [Z0, Z1]);
  box(P, "dark", [bx(U1), bx(U1 + 0.014)], [1.55, Y2 + 0.2], [Z0 + 0.25, Z1 - 0.25]);
  box(P, "dark", [bx(U1), bx(U1 + 0.06)], [0.2, 0.45], [Z0 + 0.05, Z1 - 0.05]);
  for (const z of [Z0 + 0.22, Z1 - 0.22]) rbox(P, "tail", [bx(U1 + 0.015), 1.25, z], [0.03, 0.34, 0.16], 0.02);
  rbox(P, "head", [bx(U0 - 0.02), 0.78, Z0 + 0.3], [0.06, 0.18, 0.4], 0.02); rbox(P, "head", [bx(U0 - 0.02), 0.78, Z1 - 0.3], [0.06, 0.18, 0.4], 0.02);
  box(P, "amber", [bx(U0 - 0.012), bx(U0)], [2.62, 2.78], [Z0 + 0.5, Z1 - 0.5]);                          // the destination strip (lit, no text)
  // the windscreen: a big glass pane in the nose above the bumper
  box(P, "glass", [bx(U0 + WALL), bx(U0 + WALL + 0.01)], [Y1 + 0.05, Y2 - 0.05], [Z0 + 0.1, Z1 - 0.1]);
  // ---- roof + air-conditioning unit
  box(P, "roof", [bx(U0), bx(U1)], [Y3, Y3 + 0.08], [Z0, Z1]); rbox(P, "roof", [bx(1.0), Y3 + 0.22, -3.75], [2.6, 0.26, 1.5], 0.06);
  // ---- interior: floor, ceiling, the doorway step, seats, poles, the driver's cab
  box(P, "floor", [bx(U0 + WALL), bx(U1 - WALL)], [FLOOR - 0.04, FLOOR], [Z0 + WALL, Z1 - WALL]);
  box(P, "ceil", [bx(U0 + WALL), bx(U1 - WALL)], [Y3 - 0.06, Y3], [Z0 + WALL, Z1 - WALL]);
  box(P, "floor", [bx(DOOR_U[0] + 0.02), bx(DOOR_U[1] - 0.02)], [0.0, 0.15], [Z0 - 0.04, Z0 + 0.34]);             // the step (top y 0.15)
  box(P, "skirt", [bx(DOOR_U[0] + 0.02), bx(DOOR_U[1] - 0.02)], [0.0, FLOOR - 0.04], [Z0 + 0.34, Z0 + 0.4]);
  for (let i = 0; i < 6; i++) for (const [z, k] of [[-4.55, "seat"], [-4.15, "seat2"], [-3.35, "seat"], [-2.95, "seat2"]] as [number, string][]) {
    const u = -2.0 + i * 1.15 + (k === "seat2" ? 0.0 : 0.0);
    rbox(P, k, [bx(u), FLOOR + 0.25, z], [0.44, 0.1, 0.4], 0.03); rbox(P, k, [bx(u + 0.18), FLOOR + 0.58, z], [0.08, 0.52, 0.4], 0.03);
    box(P, "dark", [bx(u) - 0.2, bx(u) + 0.2], [FLOOR, FLOOR + 0.2], [z - 0.03, z + 0.03]);
  }
  for (const [u, z] of [[-3.7, -4.0], [-4.5, -3.55], [0.5, -3.75], [3.0, -3.75]] as [number, number][]) cyl(P, "pole", [bx(u), FLOOR, z], 0.022, 0.022, 2.5, 10);
  rbox(P, "seat2", [bx(-4.85), FLOOR + 0.3, -2.95], [0.5, 0.12, 0.5], 0.03); rbox(P, "seat2", [bx(-4.62), FLOOR + 0.65, -2.95], [0.1, 0.65, 0.45], 0.03);   // the driver's seat
  cyl(P, "dark", [bx(-5.15), 0.8, -2.95], 0.2, 0.2, 0.03, 16, [0, 0, 1.2]);
  for (let i = 0; i < 5; i++) box(P, "lamp", [bx(-4 + i * 2.2) - 0.35, bx(-4 + i * 2.2) + 0.35], [Y3 - 0.075, Y3 - 0.06], [-3.95, -3.55]);
  return P;
};

/** the bus; door 0..1 (1 = open) */
export const Bus: React.FC<{ door: number }> = ({ door }) => {
  const M = React.useMemo(mats, []);
  const k = Math.min(1, Math.max(0, door));
  // two sliding leaves behind the wall face: they slide apart (each by its own width) into the wall pockets when open
  const w = (DOOR_U[1] - DOOR_U[0]) / 2, zc = Z0 + WALL + 0.025;
  return (
    <>
      <StaticParts id="luckBusB" build={busParts} mats={M} noCast={["glass", "glassFar", "lamp", "amber", "head"]} />
      {[0, 1].map((i) => {
        const u0 = DOOR_U[0] + i * w, slide = (i === 0 ? -1 : 1) * (w + 0.06) * k;
        return (
          <group key={i} position={[bx(u0 + w / 2 + slide), 0, zc]}>
            <mesh material={M.glass} position={[0, 1.4, 0]}><boxGeometry args={[w - 0.02, 2.05, 0.02]} /></mesh>
            <mesh material={M.frame} position={[0, 0.4, 0]}><boxGeometry args={[w - 0.02, 0.12, 0.03]} /></mesh>
            <mesh material={M.frame} position={[0, 2.43, 0]}><boxGeometry args={[w - 0.02, 0.08, 0.03]} /></mesh>
            <mesh material={M.frame} position={[(i === 0 ? 1 : -1) * (w / 2 - 0.03), 1.4, 0]}><boxGeometry args={[0.05, 2.05, 0.03]} /></mesh>
          </group>
        );
      })}
      <pointLight position={[bx(-3.5), 2.5, -3.75]} color="#fff3dc" intensity={9} distance={6} decay={1.5} />
      <pointLight position={[bx(1.0), 2.5, -3.75]} color="#fff3dc" intensity={6} distance={6} decay={1.5} />
    </>
  );
};
void (null as unknown as V3);
