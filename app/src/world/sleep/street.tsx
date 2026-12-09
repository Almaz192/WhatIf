// READY
// What If 05 "No Sleep" (agent D): <NightStreet> - an American suburban street at night (and dawn, and day) that runs to
// the horizon. Metres, y up. The street runs along z (the camera usually looks down it, toward -z; the sun rises at
// that far end, the moon hangs over the right-hand houses). Roadway x in [-4.4, 4.4], curbs, a grass strip with the
// streetlamps, 1.4 m sidewalks, lawns, and two rows of painted wooden houses whose front walls stand at x = +-15
// (right row faces -x, left row faces +x), 22 m lots. Behind them: back yards with trees and three more streets each
// way (80 m apart, fog-hazed), so the town goes on to the horizon. Lamps: a post + arm + head, a steady warm bulb, a
// glow sprite and a warm pool on the ground (real point lights only for `litLamps`). Nothing flickers: every light is
// a smooth function of the props.
//
// API (all optional):
//   <NightStreet sky={0..1} />            0 deep night (moon, stars), ~0.53 sunrise, 1 bright morning; smooth
//   clock={hours}                        a full day cycle instead of `sky` (22 = 10 PM, 30 = 6 AM, 46 = 10 PM next day ...)
//   windows={(h, k) => lit | [lit, "#hex"]}   per-window light: lit 0..1 (warm), optional tint ("#8fb6ff" = TV blue);
//                                        h = { id, alias?, side, x, z, sx, central }, k = window index of the house;
//                                        default 0 = dark. "parents" house: k0 living room (ground, left of the door),
//                                        k1 kitchen, k2 parents' bedroom (upper left), k3 his room (upper middle),
//                                        k4 bathroom, k5 porch light. "old" house: k0 the picture window (a real lit room
//                                        behind it: lit > 0 lights the room), other windows as usual, last k = porch light.
//   litLamps={[n, ...]}                  streetlamp indexes that get a REAL point light: n even = right side (post x = +5.15,
//                                        z = 4 - 18 n: 4, -32, -68 ... and 40, 76), n odd = left side (post x = -5.15, z = -4 - 18 (n-1):
//                                        -4, -40 ... and 32, 68); the bulb hangs at x = +-3.3, y 5.35 (lampHead(n)).
//                                        Keep the list constant inside a shot (lights must not pop).
//   lampsOn={0..1}                       override of the automatic lamp switch (on all night, off after sunrise)
//   at="old" | "parents" | "family"      move the world so THAT house's facade is the plane z = 0 facing +z (ground y = 0,
//                                        x along the facade), the street at z > 0; that house is left out (C / E: put your
//                                        own interior at z < 0 behind the window). Without `at` the world stays put.
//   omit={["R3", ...]}                   leave houses out (ids R<i> / L<i> of the central street, or the aliases)
//   rig={true}                           the dome, moon, key + fill lights, fog (false = your own lighting)
//   moonAt={[az, el]}                    where the (static, night) moon hangs, degrees: az 0 = +x, -90 = -z (down the street), el above the horizon (default [-62, 31])
//   sunAmp={deg}                         with `clock`: the sun's highest elevation (default 62; a smaller value makes dawn and dusk last longer = a gentler time-lapse)
//   shadows={false}                      no shadow map (use it when the sun / moon MOVES fast: a time-lapse; shadow edges would crawl)
//   target / shadow                      the point the key light's shadow box is centred on (default [0,1,0]) and its half-size
//   cars / trees / roomLight             switches (default on)
// Exports: skyModel(sky, clock) / streetGrade(model) (a night -> day colour grade for the Shot), houseById, toWorld(house,
// [lx, ly, lz]) (house-local -> world), OLD_ROOM, LAMPS, lampHead(n).
// WHERE THINGS STAND (world metres, street along z, houses face the road):
//   the hero's PARENTS' house "parents" (R0): front wall x = +15, centred on z = 0, faces -x; two storeys, front gable, red door
//     at z = 0, porch light at z ~ +0.95; living-room window k0 at z = -3.8 (y 1.3 .. 2.85, left of the door seen from the road),
//     kitchen k1 at z = +3.8; upstairs k2 z = -3.8, k3 z = 0, k4 z = +3.8 (y 4.2 .. 5.6). Right-hand lamp n = 0 stands at z = 4.
//   the OLD COUPLE'S house "old" (L0): front wall x = -15, centred on z = -11, faces +x; one storey; the picture window (the room
//     with the armchair, lit when windows(h, 0) > 0) is at z = -7.2 (y 1.3 .. 2.85); door at z = -14.9; the left-hand lamp n = 1
//     stands at x = -5.15, z = -4 (bulb x = -3.3), the nearest streetlight to that window.
//   "family" (L1): front wall x = -15, z = +11, faces +x, garage.
// Good cameras: the right-hand houses from the road: pos [-5.5, 1.8, 36] look [13.5, 4, -6] fov 46 (the s2 shot); down the street:
// pos [0, 2, 25] look [0, 3, -120] fov 40; a bench scene under lamp 0: shotsD (D10).
import React from "react";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../engine/ink";
import { usePBR } from "../../engine/assets";
import { untone } from "../../engine/tone";
import { memo, rng } from "../util";
import { Car, CAR_COLORS, CarKind } from "../last/cars";
import { BackTrees, TreeI } from "../ten/backdropTrees";
import { Hydrant } from "../ten/street";
import { FRONT, House, PaneMeta, OLD_ROOM, houseById, houseGeo, houseMatrix, houses, toWorld, HOUSE_ALIAS } from "./streetHouses";
import { SkyModel, StreetRig, skyModel, streetGrade, ss } from "./streetSky";

export { skyModel, streetGrade, houseById, toWorld, OLD_ROOM, houses, houseMatrix };
export type { SkyModel };
type V3 = [number, number, number];
export type HouseRef = { id: string; alias?: string; side: 1 | -1; x: number; z: number; sx: number; central: boolean; porchK: number };
export type WinCtl = (h: HouseRef, k: number) => number | [number, string];

// ---------------------------------------------------------------- lamps
export type Lamp = { n: number; side: 1 | -1; x: number; z: number; central: boolean };
export const LAMPS: Lamp[] = memo("sleep:street:lamps", () => {
  const out: Lamp[] = [];
  for (let n = -4; n <= 40; n++) { const right = n % 2 === 0; out.push({ n, side: right ? 1 : -1, x: (right ? 1 : -1) * 5.15, z: right ? 4 - 18 * n : -4 - 18 * (n - 1), central: true }); }
  return out;
});
/** world position of a lamp's glowing head */
export const lampHead = (n: number): V3 => { const l = LAMPS.find((q) => q.n === n)!; return [l.side * 3.3, 5.35, l.z]; };
const OUTER_X = [-240, -160, -80, 80, 160, 240];

// ---------------------------------------------------------------- materials / textures
const cvTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = true) => memo(`sleep:street:${key}`, () => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
});
/** lap siding: 7 boards per 1.2 m tile, a thin shadow under every board (soft: it averages out with distance) */
const sidingTex = () => cvTex("siding", 256, 256, (g) => {
  const r = rng(5);
  g.fillStyle = "#f4f4f4"; g.fillRect(0, 0, 256, 256);
  const bh = 256 / 7;
  for (let i = 0; i < 7; i++) {
    const y = i * bh;
    const gr = g.createLinearGradient(0, y, 0, y + bh);
    gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.78, "#f0f0f0"); gr.addColorStop(0.9, "#d4d4d4"); gr.addColorStop(1, "#bcbcbc");
    g.fillStyle = gr; g.fillRect(0, y, 256, bh);
  }
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.03})`; g.fillRect(r() * 256, r() * 256, 18 + r() * 40, 1); }
});
const shingleTex = () => cvTex("shingle", 256, 256, (g) => {
  const r = rng(9);
  g.fillStyle = "#f0f0f0"; g.fillRect(0, 0, 256, 256);
  const rows = 6, rh = 256 / rows;
  for (let i = 0; i < rows; i++) {
    const y = i * rh, off = (i % 2) * 22;
    for (let x = -off; x < 256; x += 44) {
      const v = 226 + Math.floor(r() * 22);
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 1, y + 1, 42, rh - 2);
    }
    g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(0, y + rh - 3, 256, 3);
  }
});
const slabTex = () => cvTex("slab", 256, 256, (g) => {
  const r = rng(3);
  g.fillStyle = "#cfcdc6"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) { const v = 190 + Math.floor(r() * 40); g.fillStyle = `rgba(${v},${v},${v - 4},0.35)`; g.fillRect(r() * 256, r() * 256, 2 + r() * 6, 2 + r() * 6); }
  g.fillStyle = "rgba(70,68,62,0.55)"; g.fillRect(0, 0, 256, 3); g.fillRect(0, 0, 3, 256);
});
const radialTex = (key: string, stops: [number, string][]) => cvTex(key, 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [p, c] of stops) gr.addColorStop(p, c);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
}, false);
const poolTex = () => radialTex("pool", [[0, "rgba(255,255,255,1)"], [0.35, "rgba(255,255,255,0.55)"], [0.7, "rgba(255,255,255,0.16)"], [1, "rgba(255,255,255,0)"]]);
const haloTex = () => radialTex("lamphalo", [[0, "rgba(255,255,255,1)"], [0.12, "rgba(255,255,255,0.7)"], [0.3, "rgba(255,255,255,0.22)"], [0.6, "rgba(255,255,255,0.06)"], [1, "rgba(255,255,255,0)"]]);

const mats = () => memo("sleep:street:mats", () => ({
  wall: new THREE.MeshStandardMaterial({ map: sidingTex(), vertexColors: true, roughness: 0.9 }),
  roof: new THREE.MeshStandardMaterial({ map: shingleTex(), vertexColors: true, roughness: 0.95 }),
  paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.05 }),
  pane: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  concrete: new THREE.MeshStandardMaterial({ map: slabTex(), roughness: 0.95, color: "#d8d6d0" }),
  bush: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1 }),
  bulb: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
  pool: new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  halo: new THREE.SpriteMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
}));

// ---------------------------------------------------------------- merged street geometry (built once per page)
const planeXZ = (x0: number, x1: number, z0: number, z1: number, y: number, tile: number) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2);
  g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const p = g.attributes.position as THREE.BufferAttribute, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / tile; uv[i * 2 + 1] = p.getZ(i) / tile; }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
};
const flatBox = (x: [number, number], y: [number, number], z: [number, number], tile: number) => {
  const g = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]);
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ay = Math.abs(n.getY(i)), ax = Math.abs(n.getX(i));
    uv[i * 2] = (ay > 0.5 ? p.getX(i) : ax > 0.5 ? p.getZ(i) : p.getX(i)) / tile;
    uv[i * 2 + 1] = (ay > 0.5 ? p.getZ(i) : p.getY(i)) / tile;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g.toNonIndexed();
};
const Z0 = 130, Z1 = -980;
const groundGeo = () => memo("sleep:street:ground", () => planeXZ(-1300, 1300, -1300, 700, 0, 3));
const roadGeo = () => memo("sleep:street:road", () => {
  const gs = [planeXZ(-4.4, 4.4, Z1, Z0, 0.02, 4)];
  for (const sx of OUTER_X) gs.push(planeXZ(sx - 4.4, sx + 4.4, -560, 120, 0.02, 4));
  return mergeGeometries(gs.map((g) => g.toNonIndexed()), false)!;
});
const concreteGeo = () => memo("sleep:street:concrete", () => {
  const gs: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const a = s > 0 ? [5.7, 7.1] : [-7.1, -5.7], c = s > 0 ? [4.4, 4.58] : [-4.58, -4.4];
    gs.push(flatBox(a as [number, number], [-0.05, 0.05], [Z1, Z0], 1.5));                    // sidewalk
    gs.push(flatBox(c as [number, number], [-0.05, 0.12], [Z1, Z0], 1.5));                     // curb
  }
  // driveways from the curb to the garage doors
  for (const h of houses()) {
    if (!h.central || !h.garage || Math.abs(h.z) > 140) continue;
    const gx = h.garage === -1 ? -h.w / 2 + 1.7 : h.w / 2 - 1.7, zc = h.z + (h.side > 0 ? gx : -gx);
    const a = h.side > 0 ? [4.58, FRONT - 0.06] : [-(FRONT - 0.06), -4.58];
    gs.push(flatBox(a as [number, number], [-0.05, 0.06], [zc - 1.5, zc + 1.5], 1.5));
  }
  return mergeGeometries(gs, false)!;
});
/** lamp posts, arms and heads (vertex coloured), the bulb glass, the pool quads and the head positions */
const lampGeo = () => memo("sleep:street:lamps:geo", () => {
  const post: THREE.BufferGeometry[] = [], bulb: THREE.BufferGeometry[] = [], pool: THREE.BufferGeometry[] = [];
  const col = (g: THREE.BufferGeometry, hex: string) => {
    const gg = g.index ? g.toNonIndexed() : g;
    for (const a of Object.keys(gg.attributes)) if (!["position", "normal"].includes(a)) gg.deleteAttribute(a);
    const c = new THREE.Color(hex), n = gg.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    gg.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    return gg;
  };
  const lamps = [...LAMPS.map((l) => ({ ...l })), ...OUTER_X.flatMap((sx) => Array.from({ length: 9 }, (_, j) => ({ n: 100 + j, side: (j % 2 ? -1 : 1) as 1 | -1, x: sx + (j % 2 ? -1 : 1) * 5.15, z: 4 - 70 * j, central: false })))];
  for (const l of lamps) {
    const hx = l.x + (l.side > 0 ? -1 : 1) * 1.85, H = 5.6;
    post.push(col(new THREE.CylinderGeometry(0.09, 0.13, H, 10).translate(l.x, H / 2, l.z), "#262b2a"));
    post.push(col(new THREE.CylinderGeometry(0.2, 0.22, 0.4, 10).translate(l.x, 0.2, l.z), "#262b2a"));
    post.push(col(new THREE.BoxGeometry(1.95, 0.12, 0.12).translate((l.x + hx) / 2, H - 0.05, l.z), "#262b2a"));
    post.push(col(new THREE.BoxGeometry(1.1, 0.18, 0.46).translate(hx, H - 0.14, l.z), "#3a403f"));
    bulb.push(col(new THREE.PlaneGeometry(0.8, 0.34).rotateX(Math.PI / 2).translate(hx, H - 0.245, l.z), "#ffffff"));
    if (l.central) pool.push(planeXZ(hx - 8, hx + 8, l.z - 8, l.z + 8, 0.16, 16).toNonIndexed());
  }
  const poolG = mergeGeometries(pool, false)!;
  return { post: mergeGeometries(post, false)!, bulb: mergeGeometries(bulb, false)!, pool: poolG, lamps: lamps.map((l) => ({ ...l, head: [l.x + (l.side > 0 ? -1 : 1) * 1.85, 5.35, l.z] as V3 })) };
});
const bushGeo = () => memo("sleep:street:bushgeo", () => {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 2);
  g.deleteAttribute("normal"); g.deleteAttribute("uv");
  g = mergeVertices(g);
  const r = rng(12), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const k = 0.84 + r() * 0.3; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  g.computeVertexNormals();
  return g;
});
const bushMesh = (hidden: string[]) => memo(`sleep:street:bushes:${hidden.join(",")}`, () => {
  const bushes = houseGeo().bushes.filter((b) => !inHidden(hidden, b.p[0], b.p[2])), m = mats();
  const im = new THREE.InstancedMesh(bushGeo(), m.bush, Math.max(1, bushes.length));
  const mt = new THREE.Matrix4();
  bushes.forEach((b, i) => { mt.compose(new THREE.Vector3(...b.p), new THREE.Quaternion(), new THREE.Vector3(...b.s)); im.setMatrixAt(i, mt); im.setColorAt(i, new THREE.Color(b.c)); });
  im.count = bushes.length; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.layers.set(NOINK);
  return im;
});

/** is a world point inside the footprint (plus the yard in front) of one of the hidden houses? */
const inHidden = (hidden: string[], x: number, z: number) => hidden.some((id) => {
  const h = houseById(id)!, v = new THREE.Vector3(x, 0, z).applyMatrix4(houseMatrix(h).invert());
  return Math.abs(v.x) < h.w / 2 + 3.2 && v.z < 3.2 && v.z > -h.d - 3.5;
});

// ---------------------------------------------------------------- trees and cars
const treeList = () => memo("sleep:street:trees", () => {
  const out: TreeI[] = [], r = rng(31);
  const add = (x: number, z: number, sp: 0 | 1 | 2 | 3, s: number, far: boolean) => out.push({ x, y: 0, z, s, sy: 0.9 + r() * 0.25, yaw: r() * 6.28, sp, far, tint: r(), seed: Math.floor(r() * 1e9) });
  const kind = () => { const q = r(); return q < 0.5 ? 0 : q < 0.72 ? 3 : q < 0.88 ? 1 : 2; };
  for (const sx of [0, ...OUTER_X]) {
    const nearX = sx === 0;
    for (let i = -34; i <= 5; i++) {
      for (const side of [1, -1]) {
        const zc = 22 * i - (side > 0 ? 0 : 11);
        if (!nearX && (i < -26 || i > 3)) continue;
        const far = !nearX || Math.abs(zc) > 100;
        // front yard (between two houses), back yard (behind the house), a deeper row
        if (nearX && r() < 0.8) add(sx + side * (9.6 + r() * 2.2), zc + 11 + (r() - 0.5) * 3, r() < 0.7 ? 0 : 3, 0.72 + r() * 0.28, far);
        add(sx + side * (27 + r() * 8), zc + (r() - 0.5) * 16, kind() as 0 | 1 | 2 | 3, 0.8 + r() * 0.5, far || Math.abs(sx) > 100);
        if (r() < 0.8) add(sx + side * (36 + r() * 16), zc + (r() - 0.5) * 18, kind() as 0 | 1 | 2 | 3, 0.9 + r() * 0.5, true);
      }
    }
  }
  // far woods at the end of the street and behind the last houses (far LOD, they melt into the haze)
  for (let i = 0; i < 260; i++) add((r() - 0.5) * 900, -700 - r() * 260, kind() as 0 | 1 | 2 | 3, 1 + r() * 0.7, true);
  for (let i = 0; i < 160; i++) add((r() < 0.5 ? -1 : 1) * (320 + r() * 300), 100 - r() * 800, kind() as 0 | 1 | 2 | 3, 1 + r() * 0.7, true);
  return out;
});
type CarSpec = { kind: CarKind; color: string; pos: V3; yaw: number; seed: number };
const carList = () => memo("sleep:street:cars", () => {
  const out: CarSpec[] = [];
  const C = (i: number) => CAR_COLORS[i % CAR_COLORS.length];
  // along the curbs (right side travels toward -z: parked with the nose to -z; left side nose to +z)
  const R: [number, CarKind][] = [[-21, "hatch"], [-47, "sedan"], [-71, "van"], [-96, "sedan"]];
  const L: [number, CarKind][] = [[-12, "sedan"], [-34, "hatch"], [-58, "sedan"], [-83, "van"]];
  R.forEach(([z, k], i) => out.push({ kind: k, color: C(i * 3 + 1), pos: [3.3, 0, z], yaw: Math.PI, seed: 10 + i }));
  L.forEach(([z, k], i) => out.push({ kind: k, color: C(i * 5 + 2), pos: [-3.3, 0, z], yaw: 0, seed: 20 + i }));
  // driveways
  const r = rng(8);
  for (const h of houses()) {
    if (!h.central || !h.garage || Math.abs(h.z) > 90 || r() < 0.4) continue;
    const gx = h.garage === -1 ? -h.w / 2 + 1.7 : h.w / 2 - 1.7, zc = h.z + (h.side > 0 ? gx : -gx);
    out.push({ kind: r() < 0.5 ? "sedan" : "hatch", color: C(Math.floor(r() * 12)), pos: [h.side * 10.4, 0, zc], yaw: h.side > 0 ? Math.PI / 2 : -Math.PI / 2, seed: Math.floor(r() * 99) });
  }
  return out;
});

// ---------------------------------------------------------------- window colours (pure function of the props)
const _c = new THREE.Color(), _g = new THREE.Color(), _w = new THREE.Color();
const WARM = ["#ffd79a", "#ffcf86", "#ffe2b0", "#ffc47a"];
const paneBase = () => memo("sleep:street:panebase", () => new Float32Array((houseGeo().panes.attributes.position as THREE.BufferAttribute).array));
function paintPanes(m: SkyModel, ctl: WinCtl, skip: Set<string>) {
  const { panes, meta } = houseGeo();
  const col = panes.attributes.color as THREE.BufferAttribute, a = col.array as Float32Array;
  const pos = panes.attributes.position as THREE.BufferAttribute, base = paneBase();
  untone(m.glass, _g);
  for (const mt of meta as PaneMeta[]) {
    const h = mt.h, v0 = mt.quad * 6;
    let lit = 0, tint: string | undefined;
    if (!skip.has(h.id)) {
      const r = ctl(h, mt.k);
      if (Array.isArray(r)) { lit = r[0]; tint = r[1]; } else lit = r;
    }
    lit = Math.min(1, Math.max(0, lit));
    // the panes of a left-out house collapse to a point (they are not drawn)
    const gone = skip.has(h.id);
    for (let j = 0; j < 18; j++) (pos.array as Float32Array)[v0 * 3 + j] = gone ? base[v0 * 3 + (j % 3)] : base[v0 * 3 + j];
    // warm light: gain 2.2 (a soft bloom at night), dimmer in daylight; the porch light is brighter
    const gain = (mt.porch ? 3.0 : 2.3) * (1 - 0.7 * m.day);
    untone(tint ?? WARM[Math.floor(mt.tone * WARM.length) % WARM.length], _w).multiplyScalar(gain);
    for (let j = 0; j < 6; j++) {
      const top = j === 2 || j === 4 || j === 5, f = top ? 0.78 : 1;
      _c.copy(_g).lerp(_w, lit).multiplyScalar(lit > 0 ? 1 + (f - 1) * lit : 1);
      const o = (v0 + j) * 3;
      a[o] = _c.r; a[o + 1] = _c.g; a[o + 2] = _c.b;
    }
  }
  col.needsUpdate = true; pos.needsUpdate = true;
}

// ---------------------------------------------------------------- the street
export type StreetProps = {
  sky?: number; clock?: number; windows?: WinCtl; litLamps?: number[]; lampsOn?: number;
  at?: string; omit?: string[]; rig?: boolean; target?: V3; shadow?: number; cars?: boolean; trees?: boolean; roomLight?: boolean;
  moon?: boolean; stars?: number; moonAt?: [number, number]; sunAmp?: number; shadows?: boolean;
};
const NoWin: WinCtl = () => 0;

export const NightStreet: React.FC<StreetProps> = ({ sky = 0, clock, windows = NoWin, litLamps = [], lampsOn, at, omit = [], rig = true, target = [0, 1, 0], shadow = 18, cars = true, trees = true, roomLight = true, moon = true, stars = 1, moonAt, sunAmp, shadows = true }) => {
  const lawn = usePBR({ albedo: "ten/grass004/color.jpg", normal: "ten/grass004/normal_gl.jpg", repeat: [1, 1], color: "#7d9a58", normalScale: 0.3, roughnessValue: 1 });
  const asphalt = usePBR({ albedo: "ten/asphalt_04/color.jpg", normal: "ten/asphalt_04/normal_gl.jpg", arm: "ten/asphalt_04/arm.jpg", repeat: [1, 1], color: "#9a9894", metalness: 0 });
  if (!lawn || !asphalt) return null;
  const m = skyModel(sky, clock, moonAt, sunAmp), M = mats(), G = houseGeo(), LG = lampGeo();
  const lampOn = lampsOn ?? m.lampOn;
  const alias = (id: string) => HOUSE_ALIAS[id] ?? id;
  const skip = new Set<string>([...omit, ...(at ? [at] : [])].map(alias));
  // window light colours for this frame
  paintPanes(m, windows, skip);
  // streetlamps: a steady warm bulb, off in daylight
  M.bulb.color.copy(untone("#ffe6b4").multiplyScalar(3.6)).lerp(_c.set("#9a9a98"), 1 - lampOn);
  M.pool.color.copy(untone("#ffb868").multiplyScalar(0.5 * lampOn)); M.pool.opacity = 1;
  M.halo.color.copy(untone("#ffc878").multiplyScalar(1.0)); M.halo.opacity = 0.75 * lampOn;
  // the world, optionally moved so one house's facade is the plane z = 0
  const home = at ? houseById(at) : undefined;
  const oldH = houseById("old")!;
  const roomOn = roomLight && !skip.has(oldH.id) ? (() => { const r = windows(oldH, 0); return Math.min(1, Math.max(0, Array.isArray(r) ? r[0] : r)); })() : 0;
  const hideH = (h: House) => skip.has(h.id);
  const parts = G.parts, hidden = [...skip].filter((id) => houses().some((h) => h.id === id));
  return (
    <group rotation={[0, home ? -home.yaw : 0, 0]}>
    <group position={home ? [-home.x, 0, -home.z] : [0, 0, 0]}>
      {rig ? <StreetRig m={m} target={target} shadow={shadow} shadows={shadows} moon={moon} stars={stars} /> : null}
      <mesh geometry={groundGeo()} material={lawn} receiveShadow layers={NOINK} frustumCulled={false} />
      <mesh geometry={roadGeo()} material={asphalt} receiveShadow layers={NOINK} frustumCulled={false} />
      <mesh geometry={concreteGeo()} material={M.concrete} receiveShadow castShadow layers={NOINK} frustumCulled={false} />
      {(["wall", "roof", "paint"] as const).map((k) => (parts[k] ? <HousePart key={k} geo={parts[k]} mat={M[k]} hidden={hidden} /> : null))}
      <mesh geometry={G.panes} material={M.pane} layers={NOINK} frustumCulled={false} />
      <primitive object={bushMesh(hidden)} dispose={null} />
      <mesh geometry={LG.post} material={M.paint} castShadow receiveShadow layers={NOINK} frustumCulled={false} />
      <mesh geometry={LG.bulb} material={M.bulb} layers={NOINK} frustumCulled={false} />
      {lampOn > 0.01 ? <mesh geometry={LG.pool} material={M.pool} layers={NOINK} frustumCulled={false} renderOrder={3} /> : null}
      {lampOn > 0.01 ? LG.lamps.map((l, i) => <sprite key={i} position={l.head} scale={[l.central ? 3.2 : 4.5, l.central ? 3.2 : 4.5, 1]} material={M.halo} layers={NOINK} renderOrder={4} />) : null}
      {litLamps.map((n) => { const hd = lampHead(n); return <pointLight key={n} position={[hd[0], hd[1] - 0.25, hd[2]]} color="#ffc27a" intensity={70 * lampOn} distance={26} decay={1.5} />; })}
      {roomOn > 0.001 && !hideH(oldH) ? <pointLight position={G.lights[0].p} color={G.lights[0].c} intensity={G.lights[0].I * roomOn} distance={G.lights[0].d} decay={1.4} /> : null}
      {trees ? <BackTrees trees={treeList()} id="sleepstreet" /> : null}
      {cars ? carList().filter((c) => !inHidden(hidden, c.pos[0], c.pos[2])).map((c, i) => <Car key={i} kind={c.kind} color={c.color} position={c.pos} yaw={c.yaw} seed={c.seed} lod={Math.abs(c.pos[2]) < 40 ? 1 : 0} />) : null}
      <Hydrant position={[5.2, 0, -15]} rotY={0.4} />
    </group>
    </group>
  );
};

/** merged house parts; houses that are `hidden` are cut out by a clipping of their triangles (cheap: rebuilt once per set) */
const HousePart: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; hidden: string[] }> = ({ geo, mat, hidden }) => {
  const g = hidden.length ? cutHouses(geo, hidden) : geo;
  return <mesh geometry={g} material={mat} castShadow receiveShadow layers={NOINK} frustumCulled={false} />;
};
/** the same geometry without the triangles that lie inside the footprints of the hidden houses */
const cutHouses = (geo: THREE.BufferGeometry, hidden: string[]) => memo(`sleep:street:cut:${geo.uuid}:${hidden.join(",")}`, () => {
  const rects = hidden.map((id) => houseById(id)!).map((h) => {
    const mt = houseMatrix(h).invert();
    return { mt, w: h.w / 2 + 3.2, d: h.d + 3.5 };
  });
  const p = geo.attributes.position as THREE.BufferAttribute, n = geo.attributes.normal as THREE.BufferAttribute, uv = geo.attributes.uv as THREE.BufferAttribute, c = geo.attributes.color as THREE.BufferAttribute;
  const keep: number[] = [], v = new THREE.Vector3();
  for (let t = 0; t < p.count; t += 3) {
    // the triangle's centroid in each hidden house's local frame
    let inside = false;
    const cx = (p.getX(t) + p.getX(t + 1) + p.getX(t + 2)) / 3, cy = (p.getY(t) + p.getY(t + 1) + p.getY(t + 2)) / 3, cz = (p.getZ(t) + p.getZ(t + 1) + p.getZ(t + 2)) / 3;
    for (const r of rects) { v.set(cx, cy, cz).applyMatrix4(r.mt); if (Math.abs(v.x) < r.w && v.z < 3.2 && v.z > -r.d) { inside = true; break; } }
    if (!inside) keep.push(t, t + 1, t + 2);
  }
  const out = new THREE.BufferGeometry();
  const take = (a: THREE.BufferAttribute, k: number) => { const arr = new Float32Array(keep.length * k); keep.forEach((s, i) => { for (let q = 0; q < k; q++) arr[i * k + q] = (a as THREE.BufferAttribute).array[s * k + q]; }); return new THREE.BufferAttribute(arr, k); };
  out.setAttribute("position", take(p, 3)); out.setAttribute("normal", take(n, 3)); out.setAttribute("uv", take(uv, 2)); out.setAttribute("color", take(c, 3));
  return out;
});

export { ss };
