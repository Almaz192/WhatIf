// READY (agent B, 2026-12-04) - the API below is stable: City, CityProps, blackout, HOME_BUILDING, HOME_WINDOW, CITY,
// DOWNTOWN, blockIJ, CROSSROAD, ABANDONED. Visual tuning continues inside without API changes.
// What If 03 "Last Human": the city kit. Real metres, y up, +x east, -z north. Street grid of 80 m (12 m roadways,
// 4 m sidewalks with 0.15 m curbs), the main crossroad at (0, 0, 0). Perimeter blocks of 4-9 storey houses with shops,
// a downtown of towers ~400 m east (DOWNTOWN), a far ring to 1.4 km. Facades are procedural (cityMats.tsx): real recessed
// windows, curtains, shop fronts with plain fascias (no text), parapets and roof clutter; asphalt streets with lane
// markings and zebra crossings; street lamps; traffic signals at the inner intersections (blinking amber).
// Lights: `lights(i, j)` = share of the evening windows lit in block (i, j) 0..1 (blackout() makes the city go dark
// block by block), `lamps(i, j)` = street lamps; `home` = his window alone (the solar lamp).
// His flat: HOME_BUILDING (corner house of block (0, 0), at the crossroad) and HOME_WINDOW (top floor, west front,
// facing -x over the street x = 0). For a view from INSIDE his flat pass `hideHome` (the house is left out; build the
// room around HOME_WINDOW). For a camera OUTSIDE looking in, `homeRoom` cuts his window open (cityFlat.tsx's room).
// Everything is NOINK, written during render (render-safety rule); one block-light texture per <City>.
// The camera far plane is raised to `far` (default 4500 m) during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../engine/context";
import { useTex } from "../textures";
import { instanced, mesh, mat4, useCamRange, V3 } from "../util";
import { CITY, blockIJ } from "./cityLayout";
import { cityChunks, cityHomeGeo, lampGeo, lampSpots, roadGeo, signalGeo, signalSpots, slabGeo } from "./cityGeo";
import { CITY_TEX, facadeMaterial, groundMaterial, groundUniforms, lampMaterial, makeBlockTex, signalMaterial } from "./cityMats";

export { CITY, DOWNTOWN, HOME_BUILDING, HOME_WINDOW, blockIJ, cityPlan, homeBldg } from "./cityLayout";

/** a number for every block, or a function of the block indices (i, j) */
export type BlockFn = number | ((i: number, j: number) => number);
export type CityProps = {
  day?: number;          // 1 = daylight (lit windows nearly invisible), 0 = night. Default 1
  lights?: BlockFn;      // windows lit per block 0..1 (1 = a normal evening). Default 0 (empty city, nobody home)
  lamps?: BlockFn;       // street lamps per block 0..1. Default 0
  occ?: number;          // share of the windows that are lit at lights = 1 (default 0.45)
  home?: number;         // his window's light 0..1 (default 0)
  homeRoom?: boolean;    // cut his window open (the cityFlat room shows through). Default false
  hideHome?: boolean;    // leave his house out (camera inside his flat). Default false
  signals?: number;      // traffic lights: 1 = blinking amber (default), 0 = dark
  pools?: number;        // strength of the lamp light pools on the ground (default 1)
  litK?: number;         // brightness of lit windows (default 3.2)
  dirt?: number;         // facade streaks 0..1 (default 1)
  f?: number;            // frame for the blink (default: the shot frame)
  near?: number; far?: number;   // camera clip range (default 0.1 / 4500)
  ground?: boolean;      // streets and sidewalks (default true)
  furniture?: boolean;   // lamps + traffic signals (default true)
};

const val = (v: BlockFn | undefined, i: number, j: number, d: number) => (v === undefined ? d : typeof v === "number" ? v : v(i, j));

/** the city goes dark block by block: a front moving from `from` (far, goes dark at f0) to `to` (near, goes dark at
 *  f1), each block switching off over ~4 frames with a little jitter. Blocks beyond `from` are dark at f0, those
 *  beyond `to` at f1. Returns lights(i, j) 0..1 for frame f. */
export function blackout(f: number, f0: number, f1: number, from: [number, number], to: [number, number], jitter = 4) {
  const dx = to[0] - from[0], dz = to[1] - from[1], L2 = dx * dx + dz * dz || 1;
  return (i: number, j: number) => {
    const cx = i * CITY.P + 40, cz = j * CITY.P + 40;
    const t = Math.min(1, Math.max(0, ((cx - from[0]) * dx + (cz - from[1]) * dz) / L2));
    const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, r = h - Math.floor(h);
    const off = f0 + t * (f1 - f0) + (r - 0.5) * 2 * jitter;
    return 1 - Math.min(1, Math.max(0, (f - off) / 4));
  };
}

/** the city goes dark in rings closing in on `eye` (x, z): blocks `dFar` m away (and beyond) switch off at f0, blocks
 *  `dNear` m away (and nearer) at f1, in between on a log-distance scale so the front moves at a steady pace on screen.
 *  Each block fades over ~4 frames with +-jitter. Returns lights(i, j) 0..1 for frame f. */
export function blackoutToward(f: number, f0: number, f1: number, eye: [number, number], dFar = 1500, dNear = 60, jitter = 3) {
  const lf = Math.log(dFar / dNear);
  return (i: number, j: number) => {
    const cx = i * CITY.P + 40 - eye[0], cz = j * CITY.P + 40 - eye[1], d = Math.max(dNear, Math.min(dFar, Math.hypot(cx, cz)));
    const t = 1 - Math.log(d / dNear) / lf;
    const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, r = h - Math.floor(h);
    const off = f0 + t * (f1 - f0) + (r - 0.5) * 2 * jitter;
    return 1 - Math.min(1, Math.max(0, (f - off) / 4));
  };
}

/** the main crossroad (street x = 0 crossing street z = 0) and the abandoned vehicles standing in it (shared by the
 *  view from his window, s1, and the crossroad shot, s2). Right-hand traffic: northbound (-z) lanes at x = +1.5..+4.5,
 *  southbound at x = -4.5..-1.5, eastbound (+x) at z = +1.5..+4.5, westbound at z = -4.5..-1.5. heading = yaw in degrees
 *  of the vehicle's forward axis (0 = +z, 90 = +x). */
export const CROSSROAD: V3 = [0, 0, 0];
export type Abandoned = { kind: "sedan" | "hatch" | "van" | "bus"; pos: V3; heading: number; color: string; door?: number };
export const ABANDONED: Abandoned[] = [
  { kind: "bus", pos: [-3.1, 0, -26], heading: 180, color: "#d9d4c8" },                      // southbound, stopped before the crossing
  { kind: "sedan", pos: [3.0, 0, 16.5], heading: 181, color: "#4a6a82" },                     // northbound (heading -z) at the stop line
  { kind: "hatch", pos: [3.15, 0, 23.6], heading: 177, color: "#6e2a26", door: 1 },          // behind it, the driver's door open
  { kind: "sedan", pos: [-17.5, 0, 3.0], heading: 91, color: "#1f2124" },                     // eastbound at the stop line
  { kind: "van", pos: [-25.8, 0, 3.15], heading: 88, color: "#d9d7cf" },
  { kind: "sedan", pos: [1.9, 0, 1.2], heading: 150, color: "#a8a39a", door: 0.8 },          // stopped in the middle of the crossing
  { kind: "hatch", pos: [19.5, 0, -3.0], heading: 270, color: "#3c4a3a" },                    // westbound
];

/** the city. Put it inside a shot; lights / lamps are re-evaluated every frame */
export const City: React.FC<CityProps> = (p) => {
  const st = useStage();
  const f = p.f ?? st.f;
  useCamRange(p.near ?? 0.1, p.far ?? 4500);
  const tex = useTex(CITY_TEX);
  const blk = useMemo(makeBlockTex, []);
  const mats = useMemo(() => {
    if (!tex) return null;
    const gU = groundUniforms(tex, blk);
    return { facade: facadeMaterial(tex, blk), ground: groundMaterial(gU, true), slab: groundMaterial(gU), lamp: lampMaterial(blk), signal: signalMaterial() };
  }, [tex, blk]);
  const objs = useMemo(() => {
    if (!mats) return null;
    const g = new THREE.Group();
    for (const c of cityChunks()) { const m = mesh(c, mats.facade); m.frustumCulled = true; g.add(m); }
    const home = mesh(cityHomeGeo(), mats.facade);
    g.add(home);
    const ground = new THREE.Group();
    const road = mesh(roadGeo(), mats.ground, [false, true]);
    road.renderOrder = -1;
    const slabs = mesh(slabGeo(), mats.slab, [true, true]);
    ground.add(road, slabs);
    g.add(ground);
    const furn = new THREE.Group();
    const L = lampSpots(12), S = signalSpots(4);
    furn.add(instanced(lampGeo(), mats.lamp, L.map((s) => mat4(s.p, [0, s.ry, 0]))));
    furn.add(instanced(signalGeo(), mats.signal, S.map((s) => mat4(s.p, [0, s.ry, 0]))));
    g.add(furn);
    return { g, home, ground, furn };
  }, [mats]);

  // ---- block lights (written during render)
  const d = blk.image.data as Uint8Array, N = CITY.TEX, H = N / 2;
  let changed = false;
  for (let j = -CITY.FAR; j < CITY.FAR; j++) for (let i = -CITY.FAR; i < CITY.FAR; i++) {
    const k = ((j + H) * N + (i + H)) * 4;
    const r = Math.round(255 * Math.min(1, Math.max(0, val(p.lights, i, j, 0))));
    const g = Math.round(255 * Math.min(1, Math.max(0, val(p.lamps, i, j, 0))));
    if (d[k] !== r || d[k + 1] !== g) { d[k] = r; d[k + 1] = g; changed = true; }
  }
  if (changed) blk.needsUpdate = true;

  if (!mats || !objs) return null;
  const day = p.day ?? 1;
  const fu = mats.facade.userData.u, gu = mats.ground.userData.u, lu = mats.lamp.userData.u, su = mats.signal.userData.u;
  fu.uDay.value = day; fu.uOcc.value = p.occ ?? 0.45; fu.uLitK.value = p.litK ?? 3.2; fu.uHome.value = p.home ?? 0;
  fu.uHomeCut.value = p.homeRoom ? 1 : 0; fu.uDirt.value = p.dirt ?? 1;
  gu.uDay.value = day; gu.uPool.value = (p.pools ?? 1) * (1 - 0.9 * day) * 0.55;
  lu.uLampLv.value = 1;
  // amber blink: ~1 Hz, LED (on 14 frames, off 16), soft 1-frame edges
  const ph = ((f % 30) + 30) % 30;
  const blink = ph < 14 ? (ph < 1 ? 0.5 : 1) : ph < 15 ? 0.35 : 0;
  su.uAmber.value = (p.signals ?? 1) * blink;
  objs.home.visible = !p.hideHome;
  objs.ground.visible = p.ground ?? true;
  objs.furn.visible = p.furniture ?? true;
  return <primitive object={objs.g} dispose={null} />;
};

/** world centre of block (i, j) */
export const blockCenter = (i: number, j: number): V3 => [i * CITY.P + 40, 0, j * CITY.P + 40];
/** block of a world point */
export const blockOf = (p: V3) => blockIJ(p[0], p[2]);
