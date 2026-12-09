// What If 05 "No Sleep" (agent C): the young family's small American house - four rooms, each in its own local frame
// (metres, y up, floor y = 0; every room is seen from +z looking toward -z unless noted). The shots in
// videos/sleep/shotsC*.tsx place the people with the layout numbers exported here.
//   <Nursery>     butter-yellow nursery, a painted moon-and-clouds wall, a white crib standing free of the back wall (he
//                 stands behind it), a turning mobile, a moon night light on the dresser, a rocking chair, the window
//                 (left wall) onto the night street, a wall clock (3:00).
//   <Bedroom>     the parents' bedroom: the bed's head on the back wall, the open door to the warm-lit upstairs hall right
//                 of it (the hall and its sconce are built), the window in the left wall, oatmeal walls, a slate-blue
//                 headboard; the duvet is houseDuvet.tsx (drawn by the shots over the sleepers).
//   <Landing>     the wide upstairs landing: the parents' and the daughter's doors side by side in the end wall (opening
//                 out, closing; the rooms behind them lit), the hall clock (11:00) on the near wall, the warm ceiling
//                 light and a sconce, the light spilling under the doors.
//   <LivingRoom>  the dark living room seen from the porch through the front window: a teal wingback facing it, the
//                 back window onto the backyard sky (night -> dawn), the clock, the tear-off calendar, siding outside.
// The view out of every window is the painted street of houseKit.tsx (night <-> dawn).
// Render-safe: geometry built once (memo), materials in useMemo, everything per frame written during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { usePBR } from "../../engine/assets";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { memo } from "../util";
import { Parts, V3, add, box, wbox, rbox, cyl, rod, sph, puff, curtain, panel, std, glow, PartsMesh, canvasTex, grain, rnd, StreetView, WallClock, CLOCKS, TearCalendar } from "./houseKit";

const TEX = "last/home/tex";
const FLOOR = "inv/arena/wood_floor";
/** the plaster wall in a colour (metre UVs: one tile = 2.2 m) */
const useWall = (color: string) => usePBR({ albedo: `${TEX}/painted_plaster_wall/color.jpg`, normal: `${TEX}/painted_plaster_wall/normal_gl.jpg`, repeat: [0.45, 0.45], color, roughnessValue: 0.95, metalness: 0, normalScale: 0.45 });
const useFloor = (color: string) => usePBR({ albedo: `${FLOOR}/color.jpg`, normal: `${FLOOR}/normal_gl.jpg`, arm: `${FLOOR}/arm.jpg`, repeat: [0.7, 0.7], color, metalness: 0, normalScale: 0.5, roughnessValue: 0.85 });

// ---------------------------------------------------------------- walls with holes
type Hole = { a0: number; a1: number; y0: number; y1: number };
/** a wall in the plane x = at (axis "z": spans z) or z = at (axis "x": spans x), thickness t toward `out` (+1 / -1),
 *  from a0 to a1, height H, with rectangular holes (doors, windows). Metre UVs. */
function wall(P: Parts, k: string, axis: "x" | "z", at: number, out: 1 | -1, a0: number, a1: number, H: number, holes: Hole[] = [], t = 0.12) {
  const th: [number, number] = out > 0 ? [at, at + t] : [at - t, at];
  const put = (a: [number, number], y: [number, number]) => {
    if (a[1] - a[0] < 1e-3 || y[1] - y[0] < 1e-3) return;
    if (axis === "z") wbox(P, k, th, y, a); else wbox(P, k, a, y, th);
  };
  const hs = [...holes].sort((p, q) => p.a0 - q.a0);
  let a = a0;
  for (const h of hs) {
    put([a, h.a0], [0, H]);
    put([h.a0, h.a1], [0, h.y0]);
    put([h.a0, h.a1], [h.y1, H]);
    a = h.a1;
  }
  put([a, a1], [0, H]);
}
/** a window: frame in the middle of the wall thickness, a cross of glazing bars, sill and casing (room side at `at`,
 *  the room on the side opposite `out`) */
function windowFrame(P: Parts, k: string, axis: "x" | "z", at: number, out: 1 | -1, h: Hole, t = 0.12, bars: "cross" | "two" | "none" = "cross") {
  const mid = at + out * t * 0.5, fw = 0.05, d = 0.04;
  const W = (a: [number, number], y: [number, number], depth: [number, number]) => (axis === "z" ? box(P, k, depth, y, a) : box(P, k, a, y, depth));
  const fd: [number, number] = [mid - d / 2, mid + d / 2];
  W([h.a0, h.a1], [h.y0, h.y0 + fw], fd); W([h.a0, h.a1], [h.y1 - fw, h.y1], fd);
  W([h.a0, h.a0 + fw], [h.y0, h.y1], fd); W([h.a1 - fw, h.a1], [h.y0, h.y1], fd);
  const am = (h.a0 + h.a1) / 2, ym = h.y0 + (h.y1 - h.y0) * 0.55;
  if (bars !== "none") W([am - 0.02, am + 0.02], [h.y0, h.y1], [mid - 0.015, mid + 0.015]);
  if (bars === "cross") W([h.a0, h.a1], [ym - 0.02, ym + 0.02], [mid - 0.015, mid + 0.015]);
  // sill (room side), casing round the opening (stands 15 mm off the wall)
  const inn = -out;
  const sd: [number, number] = inn > 0 ? [at - 0.01, at + 0.16] : [at - 0.16, at + 0.01];
  W([h.a0 - 0.07, h.a1 + 0.07], [h.y0 - 0.035, h.y0], sd);
  const cd: [number, number] = inn > 0 ? [at, at + 0.017] : [at - 0.017, at];
  W([h.a0 - 0.07, h.a1 + 0.07], [h.y1, h.y1 + 0.07], cd);
  W([h.a0 - 0.07, h.a0], [h.y0 - 0.1, h.y1], cd); W([h.a1, h.a1 + 0.07], [h.y0 - 0.1, h.y1], cd);
}
/** a door casing round an opening (both faces of the wall) */
function doorCasing(P: Parts, k: string, axis: "x" | "z", at: number, out: 1 | -1, a0: number, a1: number, h: number, t = 0.12) {
  for (const face of [at, at + out * t]) {
    const sgn = face === at ? -out : out;
    const cd: [number, number] = sgn > 0 ? [face, face + 0.017] : [face - 0.017, face];
    const W = (a: [number, number], y: [number, number]) => (axis === "z" ? box(P, k, cd, y, a) : box(P, k, a, y, cd));
    W([a0 - 0.075, a0], [0, h + 0.075]); W([a1, a1 + 0.075], [0, h + 0.075]); W([a0 - 0.075, a1 + 0.075], [h, h + 0.075]);
  }
  // the jamb lining inside the opening
  const jd: [number, number] = out > 0 ? [at, at + t] : [at - t, at];
  const J = (a: [number, number], y: [number, number]) => (axis === "z" ? box(P, k, jd, y, a) : box(P, k, a, y, jd));
  J([a0, a0 + 0.012], [0, h]); J([a1 - 0.012, a1], [0, h]); J([a0, a1], [h - 0.012, h]);
}
function baseboard(P: Parts, k: string, axis: "x" | "z", at: number, inn: 1 | -1, a0: number, a1: number, skip: [number, number][] = []) {
  let a = a0;
  const segs: [number, number][] = [];
  for (const s of [...skip].sort((p, q) => p[0] - q[0])) { segs.push([a, s[0]]); a = s[1]; }
  segs.push([a, a1]);
  const d: [number, number] = inn > 0 ? [at, at + 0.018] : [at - 0.018, at];
  for (const s of segs) if (s[1] - s[0] > 0.01) (axis === "z" ? box(P, k, d, [0, 0.1], s) : box(P, k, s, [0, 0.1], d));
}

// ---------------------------------------------------------------- a door leaf (hinge on one side, angle in degrees)
const DoorLeaf: React.FC<{ hinge: V3; w: number; h: number; yaw0: number; open: number; color?: string; knob?: string }> = ({ hinge, w, h, yaw0, open, color = "#f4efe4", knob = "#b89a5a" }) => {
  const mats = useMemo(() => ({ leaf: std(color, 0.55), panel: std(color, 0.6), knob: std(knob, 0.3, 0.8) }), [color, knob]);
  const leafG = memo(`hsLeaf:${w}:${h}`, () => { const g = new THREE.BoxGeometry(w, h, 0.04); g.translate(w / 2, h / 2, 0); return g; });
  const panG = memo(`hsLeafPan:${w}`, () => new THREE.BoxGeometry(w * 0.68, 0.62, 0.012));
  return (
    <group position={hinge} rotation={[0, ((yaw0 + open) * Math.PI) / 180, 0]}>
      <mesh geometry={leafG} material={mats.leaf} castShadow receiveShadow />
      {[0.55, 1.4].map((y) => [-1, 1].map((s) => <mesh key={`${y}${s}`} geometry={panG} material={mats.panel} position={[w / 2, y, s * 0.023]} castShadow receiveShadow />))}
      {[-1, 1].map((s) => <mesh key={s} material={mats.knob} position={[w - 0.07, 0.98, s * 0.045]} castShadow><sphereGeometry args={[0.028, 14, 10]} /></mesh>)}
    </group>
  );
};

// ================================================================ the nursery
export const NUR = {
  X0: -1.7, X1: 1.7, Z0: -1.75, Z1: 2.4, H: 2.5,
  crib: { x0: -0.68, x1: 0.68, z0: -1.0, z1: -0.29, mat: 0.58, railF: 0.9, railB: 0.96 },
  win: { a0: -1.45, a1: -0.35, y0: 0.92, y1: 2.05 },
  dresser: { x0: 0.95, x1: 1.62, z0: -1.72, z1: -1.24, h: 0.84 },
  light: [-0.42, 1.5, -1.75] as V3,          // the moon night light on the wall over the crib (its back plate)
  clock: [0.36, 1.9, -1.75] as V3,
  mobile: [-0.36, 1.54, -0.645] as V3,       // the hub the mobile hangs from (over the foot end, clear of his face in C6b)
  /** where the baby lies (bundle centre, on the mattress), head toward -x */
  baby: [-0.04, 0.6, -0.64] as V3,
};
const muralTex = () => canvasTex("nurMural", 2048, 1536, (g) => {
  const W = 2048, H = 1536;
  g.fillStyle = "#f2dfa6"; g.fillRect(0, 0, W, H);
  // soft painted wash
  for (let i = 0; i < 40; i++) { const r = g.createRadialGradient(rnd(i) * W, rnd(i + 1) * H, 0, rnd(i) * W, rnd(i + 1) * H, 300); r.addColorStop(0, "rgba(255,240,200,0.25)"); r.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = r; g.fillRect(0, 0, W, H); }
  // clouds (white, soft-edged) and a big crescent moon, small stars: high on the wall
  const cloud = (x: number, y: number, s: number) => { g.fillStyle = "rgba(255,252,244,0.92)"; for (const [dx, dy, r] of [[0, 0, 60], [55, -22, 70], [120, 0, 58], [60, 18, 62]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); g.fill(); } };
  cloud(300, 330, 1.2); cloud(1450, 260, 1.0); cloud(1700, 520, 0.8); cloud(160, 650, 0.7);
  g.fillStyle = "#f7f0d8"; g.beginPath(); g.arc(1080, 300, 150, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#f2dfa6"; g.beginPath(); g.arc(1150, 250, 135, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#e8c470";
  for (let i = 0; i < 26; i++) { const x = rnd(i + 50) * W, y = 80 + rnd(i + 51) * 700, r = 10 + rnd(i + 52) * 14; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.sin(a) * rr, y - Math.cos(a) * rr); } g.fill(); }
  // a painted hill line with tiny houses low on the wall (behind the crib)
  g.fillStyle = "#cfd9b0"; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 32) g.lineTo(x, 1150 - 70 * Math.sin(x / 300) - 40 * Math.sin(x / 130)); g.lineTo(W, H); g.fill();
  g.fillStyle = "#b9c99a"; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 32) g.lineTo(x, 1260 - 50 * Math.sin(x / 210 + 1)); g.lineTo(W, H); g.fill();
  grain(g, W, H, 30000, 0.04);
});
const sheetTex = () => canvasTex("nurSheet", 512, 512, (g) => {
  g.fillStyle = "#d8ebe2"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#f7f3e8"; for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < 512; x += 64) { g.beginPath(); g.arc(x + 16, y + 16, 7, 0, Math.PI * 2); g.fill(); }
}, [3, 2]);
const rugTex = (key: string, a: string, b: string, c: string) => canvasTex(key, 512, 512, (g) => {
  g.fillStyle = a; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = b; g.lineWidth = 22; g.beginPath(); g.arc(256, 256, 200, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = c; g.lineWidth = 10; g.beginPath(); g.arc(256, 256, 160, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.05 * rnd(i)})`; g.fillRect(rnd(i * 3) * 512, rnd(i * 7) * 512, 2, 2); }
});
function buildNursery(): Parts {
  const P: Parts = {};
  const { X0, X1, Z0, Z1, H, win, crib: c, dresser: d } = NUR;
  wall(P, "wallSide", "z", X0, -1, Z0 - 0.12, Z1, H, [win]);
  wall(P, "wallSide", "z", X1, 1, Z0 - 0.12, Z1, H);
  box(P, "ceil", [X0 - 0.12, X1 + 0.12], [H, H + 0.1], [Z0 - 0.12, Z1]);
  windowFrame(P, "trim", "z", X0, -1, win);
  baseboard(P, "trim", "x", Z0, 1, X0, X1);
  baseboard(P, "trim", "z", X0, 1, Z0, Z1);
  baseboard(P, "trim", "z", X1, -1, Z0, Z1);
  // curtain rod + two pale curtains, open
  rod(P, "metal", [X0 + 0.1, 2.24, win.a0 - 0.45], [X0 + 0.1, 2.24, win.a1 + 0.45], 0.011);
  curtain(P, "curtain", "z", X0 + 0.1, win.a0 - 0.42, win.a0 + 0.02, 0.7, 2.22);
  curtain(P, "curtain", "z", X0 + 0.1, win.a1 - 0.02, win.a1 + 0.42, 0.7, 2.22);
  // ---- the crib (white painted wood): posts, rails, slats, solid ends, base, mattress
  const P0 = 0.05;
  for (const [x, z, h] of [[c.x0, c.z0, c.railB + 0.04], [c.x1, c.z0, c.railB + 0.04], [c.x0, c.z1, c.railB + 0.04], [c.x1, c.z1, c.railB + 0.04]] as [number, number, number][])
    rbox(P, "crib", [x - P0 / 2, x + P0 / 2], [0, h], [z - P0 / 2, z + P0 / 2], 0.012);
  for (const [z, top] of [[c.z1, c.railF], [c.z0, c.railB]] as [number, number][]) {
    rbox(P, "crib", [c.x0, c.x1], [top - 0.045, top], [z - 0.022, z + 0.022], 0.01);
    box(P, "crib", [c.x0, c.x1], [0.3, 0.35], [z - 0.02, z + 0.02]);
    for (let x = c.x0 + 0.075; x < c.x1 - 0.04; x += 0.075) rbox(P, "crib", [x - 0.012, x + 0.012], [0.35, top - 0.045], [z - 0.012, z + 0.012], 0.006);
  }
  for (const x of [c.x0, c.x1]) {
    rbox(P, "crib", [x - 0.018, x + 0.018], [0.3, c.railF + 0.02], [c.z0 + 0.02, c.z1 - 0.02], 0.01);
    rbox(P, "crib", [x - 0.022, x + 0.022], [c.railF - 0.01, c.railF + 0.05], [c.z0 + 0.02, c.z1 - 0.02], 0.02);
  }
  box(P, "cribBase", [c.x0 + 0.03, c.x1 - 0.03], [0.4, 0.44], [c.z0 + 0.03, c.z1 - 0.03]);
  rbox(P, "sheet", [c.x0 + 0.035, c.x1 - 0.035], [0.44, c.mat], [c.z0 + 0.035, c.z1 - 0.035], 0.03);
  // a folded little blanket at the foot end
  rbox(P, "blanket", [c.x1 - 0.28, c.x1 - 0.06], [c.mat, c.mat + 0.04], [c.z0 + 0.12, c.z1 - 0.12], 0.015);
  // ---- the mobile's stand (clamped to the back-left post), its arm over the middle
  rod(P, "crib", [c.x0, c.railB + 0.04, c.z0], [c.x0, 1.6, c.z0], 0.012);
  rod(P, "crib", [c.x0, 1.6, c.z0], [NUR.mobile[0], 1.6, NUR.mobile[2]], 0.01);
  rod(P, "crib", [NUR.mobile[0], 1.6, NUR.mobile[2]], [NUR.mobile[0], NUR.mobile[1] + 0.01, NUR.mobile[2]], 0.007);
  // ---- the dresser with three drawers, knobs, a basket; the night light stands on it (separate mesh)
  rbox(P, "dresser", [d.x0, d.x1], [0.08, d.h], [d.z0, d.z1], 0.015);
  for (const x of [d.x0 + 0.03, d.x1 - 0.03]) for (const z of [d.z0 + 0.03, d.z1 - 0.03]) cyl(P, "woodD", [x, 0, z], 0.02, 0.016, 0.09, 8);
  for (let i = 0; i < 3; i++) {
    const y0 = 0.13 + i * 0.235;
    box(P, "drawer", [d.x0 + 0.03, d.x1 - 0.03], [y0, y0 + 0.21], [d.z1, d.z1 + 0.012]);
    for (const x of [d.x0 + 0.16, d.x1 - 0.16]) sph(P, "knob", [x, y0 + 0.105, d.z1 + 0.026], 0.019);
  }
  puff(P, "basket", [d.x0 + 0.17, d.h + 0.07, d.z0 + 0.22], [0.12, 0.07, 0.1], 4, 0.02, 3);
  // ---- a rocking chair by the window
  {
    const rx = -1.05, rz = -0.15, s = (x: number, z: number): [number, number] => [x, z];
    void s;
    rbox(P, "rock", [rx - 0.24, rx + 0.24], [0.4, 0.45], [rz - 0.22, rz + 0.22], 0.02);
    rbox(P, "cushion", [rx - 0.22, rx + 0.22], [0.45, 0.5], [rz - 0.2, rz + 0.2], 0.03);
    for (const x of [rx - 0.21, rx + 0.21]) { rbox(P, "rock", [x - 0.02, x + 0.02], [0.05, 1.05], [rz - 0.24, rz - 0.2], 0.008); rbox(P, "rock", [x - 0.02, x + 0.02], [0.05, 0.62], [rz + 0.18, rz + 0.22], 0.008); rbox(P, "rock", [x - 0.025, x + 0.025], [0.6, 0.64], [rz - 0.24, rz + 0.24], 0.01); }
    for (let i = 0; i < 5; i++) { const x = rx - 0.16 + i * 0.08; rbox(P, "rock", [x - 0.014, x + 0.014], [0.5, 1.0], [rz - 0.23, rz - 0.21], 0.005); }
    rbox(P, "rock", [rx - 0.23, rx + 0.23], [1.0, 1.06], [rz - 0.245, rz - 0.195], 0.012);
    for (const x of [rx - 0.21, rx + 0.21]) {
      const g = new THREE.TorusGeometry(1.1, 0.018, 8, 40, 0.62); g.rotateY(Math.PI / 2); g.rotateX(Math.PI); g.translate(x, 1.12, rz - 0.0); add(P, "rock", g);
    }
    puff(P, "throw", [rx + 0.05, 0.62, rz - 0.12], [0.2, 0.12, 0.08], 2.4, 0.08, 5);
  }
  // ---- a wall shelf (right wall) with a teddy and stacking rings
  box(P, "shelf", [X1 - 0.24, X1], [1.42, 1.45], [-0.6, 0.3]);
  puff(P, "teddy", [X1 - 0.12, 1.57, -0.3], [0.08, 0.1, 0.07], 2.4, 0.03, 2);
  sph(P, "teddy", [X1 - 0.12, 1.72, -0.3], 0.065);
  sph(P, "teddy", [X1 - 0.12, 1.775, -0.35], 0.024); sph(P, "teddy", [X1 - 0.12, 1.775, -0.25], 0.024);
  for (let i = 0; i < 4; i++) { const g = new THREE.TorusGeometry(0.06 - i * 0.01, 0.018, 10, 24); g.rotateX(Math.PI / 2); g.translate(X1 - 0.12, 1.47 + i * 0.034, 0.08); add(P, `ring${i}`, g); }
  cyl(P, "woodL", [X1 - 0.12, 1.45, 0.08], 0.012, 0.012, 0.16, 8);
  // ---- floor, rug
  { const g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0 + 0.12); g.rotateX(-Math.PI / 2); g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (X1 - X0), uv.getY(i) * (Z1 - Z0)); add(P, "floor", g); }
  { const g = new THREE.CircleGeometry(1, 48); g.rotateX(-Math.PI / 2); g.scale(0.95, 1, 0.75); g.translate(0.0, 0.005, -0.1); add(P, "rug", g); }
  // the back wall (painted mural) as its own box so the mural map spans it once
  return P;
}
/** a plane wall with a once-spanning map (the nursery mural), in front of a plain box (12 mm gap) */
const MuralWall: React.FC<{ x0: number; x1: number; z: number; H: number; map: THREE.Texture }> = ({ x0, x1, z, H, map }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map, roughness: 0.95 }), [map]);
  const back = useMemo(() => std("#e8d49a", 0.95), []);
  return (
    <>
      <mesh material={m} position={[(x0 + x1) / 2, H / 2, z]} receiveShadow><planeGeometry args={[x1 - x0, H]} /></mesh>
      <mesh material={back} position={[(x0 + x1) / 2, H / 2, z - 0.072]} castShadow><boxGeometry args={[x1 - x0 + 0.24, H, 0.12]} /></mesh>
    </>
  );
};
/** the turning mobile: five little shapes on strings round a hub (angle from f) */
const Mobile: React.FC<{ f: number }> = ({ f }) => {
  const mats = useMemo(() => [std("#f2c94c", 0.6), std("#9cc7d8", 0.7), std("#f4f0e6", 0.8), std("#e6a0a8", 0.7), std("#a8c49a", 0.7)], []);
  const str = useMemo(() => std("#d8d0c0", 0.8), []);
  const star = memo("hsMobStar", () => { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = k % 2 ? 0.022 : 0.05; (k ? s.lineTo.bind(s) : s.moveTo.bind(s))(Math.sin(a) * r, Math.cos(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }); g.center(); return g; });
  const moon = memo("hsMobMoon", () => { const s = new THREE.Shape(); s.absarc(0, 0, 0.05, 0.4, Math.PI * 2 - 0.4, false); s.absarc(0.025, 0, 0.04, Math.PI * 2 - 0.8, 0.8, true); const g = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }); g.center(); return g; });
  const cloud = memo("hsMobCloud", () => { const g = new THREE.SphereGeometry(0.04, 16, 10); g.scale(1.5, 0.8, 0.6); return g; });
  const ball = memo("hsMobBall", () => new THREE.SphereGeometry(0.032, 16, 12));
  const strG = memo("hsMobStr", () => { const g = new THREE.CylinderGeometry(0.0028, 0.0028, 1, 6); g.translate(0, -0.5, 0); return g; });
  const ringG = memo("hsMobRing", () => { const g = new THREE.TorusGeometry(0.15, 0.006, 8, 40); g.rotateX(Math.PI / 2); return g; });
  const t = f / 30, a = t * 0.45;
  const items: [THREE.BufferGeometry, number, number][] = [[star, 0.2, 0], [moon, 0.26, 1], [cloud, 0.17, 2], [ball, 0.23, 3], [star, 0.3, 4]];
  return (
    <group position={NUR.mobile} rotation={[0, a, 0]}>
      <mesh geometry={ringG} material={str} position={[0, -0.04, 0]} />
      {[0, 1, 2, 3].map((i) => <mesh key={`s${i}`} geometry={strG} material={str} position={[0, 0, 0]} rotation={[0, (i * Math.PI) / 2, 0.84]} scale={[1, 0.2, 1]} />)}
      {items.map(([g, L, k], i) => {
        const ang = (i / items.length) * Math.PI * 2, x = Math.sin(ang) * 0.15, z = Math.cos(ang) * 0.15;
        const sw = 0.12 * Math.sin(t * 1.3 + i * 1.7);
        return (
          <group key={i} position={[x, -0.04, z]}>
            <mesh geometry={strG} material={str} scale={[1, L, 1]} />
            <mesh geometry={g} material={mats[k]} position={[0, -L - 0.03, 0]} rotation={[0, ang + sw, 0]} castShadow />
          </group>
        );
      })}
    </group>
  );
};
/** the moon night light on the wall: a glowing crescent on a little wooden plate, 3 cm off the wall (warm) */
export const MoonLamp: React.FC<{ position: V3; on?: number }> = ({ position, on = 1 }) => {
  const mats = useMemo(() => ({ plate: std("#d8b080", 0.6), lit: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd8a0").multiplyScalar(1.5), toneMapped: true }), off: std("#efe4cf", 0.5) }), []);
  const moon = memo("hsMoonLamp", () => {
    const sh = new THREE.Shape();
    sh.absarc(0, 0, 0.13, -Math.PI * 0.62, Math.PI * 0.62, false);
    sh.absarc(0.07, 0.0, 0.105, Math.PI * 0.55, -Math.PI * 0.55, true);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 32 });
    g.rotateZ(Math.PI); g.center(); return g;
  });
  return (
    <group position={position}>
      <mesh material={mats.plate} position={[0, 0, 0.008]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow><cylinderGeometry args={[0.17, 0.17, 0.016, 40]} /></mesh>
      <mesh geometry={moon} material={on > 0 ? mats.lit : mats.off} position={[0, 0, 0.042]} rotation={[0, 0, 0]} />
    </group>
  );
};
export const Nursery: React.FC<{ f: number; clock?: number; view?: number }> = ({ f, clock = 3.0, view = 0 }) => {
  const wallM = useWall("#efd9a0"), floorM = useFloor("#e8c9a0");
  const M = useMemo<Record<string, THREE.Material>>(() => ({
    ceil: std("#f6f0e2", 0.95), trim: std("#fbf7ee", 0.5), metal: std("#b89a5a", 0.35, 0.7),
    curtain: new THREE.MeshStandardMaterial({ color: "#c9dccf", roughness: 0.95, side: THREE.DoubleSide }),
    crib: std("#f7f3ea", 0.5), cribBase: std("#d8d0c0", 0.8), sheet: new THREE.MeshStandardMaterial({ map: sheetTex(), roughness: 0.95 }), blanket: std("#f2b8a8", 0.95),
    dresser: std("#f1ece0", 0.55), drawer: std("#e9e2d2", 0.55), knob: std("#c79a6a", 0.5), woodD: std("#a07850", 0.6), basket: std("#c9a878", 0.9),
    rock: std("#c08a5a", 0.6), cushion: std("#e6a0a8", 0.9), throw: std("#a8c4c0", 0.95),
    shelf: std("#f1ece0", 0.6), teddy: std("#b07a50", 0.95), woodL: std("#d8b080", 0.6),
    ring0: std("#e2704f", 0.6), ring1: std("#f2c94c", 0.6), ring2: std("#7fb3a8", 0.6), ring3: std("#5e80a6", 0.6),
    rug: new THREE.MeshStandardMaterial({ map: rugTex("nurRug", "#f4efe4", "#a8c49a", "#e6a0a8"), roughness: 1 }),
  }), []);
  const mat = (k: string) => (k === "wallSide" ? wallM : k === "floor" ? floorM : M[k] ?? null);
  return (
    <>
      <PartsMesh id="nursery" build={buildNursery} mat={mat} noCast={["floor", "rug", "ceil", "trim"]} />
      <MuralWall x0={NUR.X0} x1={NUR.X1} z={NUR.Z0} H={NUR.H} map={muralTex()} />
      <Mobile f={f} />
      <MoonLamp position={[NUR.light[0], NUR.light[1], NUR.Z0 + 0.004]} />
      <WallClock id="nursery" pos={[NUR.clock[0], NUR.clock[1], NUR.Z0 + 0.004]} r={0.15} hours={clock} f={f} style={CLOCKS.nursery} />
      <StreetView center={[NUR.X0, -3.0, (NUR.win.a0 + NUR.win.a1) / 2]} yaw={90} k={view} horizonY={-1.0} />
      <Lawn y={-3.05} center={[NUR.X0 - 6, 0, -0.9]} />
    </>
  );
};

/** dark lawn / yard plane outside (so the ground under the windows is not the painting) */
const Lawn: React.FC<{ y: number; center: V3; size?: number }> = ({ y, center, size = 22 }) => {
  const m = useMemo(() => std("#1d2a22", 1), []);
  return <mesh material={m} position={[center[0], y, center[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[size, size]} /></mesh>;
};

// ================================================================ the parents' bedroom
export const MB = {
  X0: -1.95, X1: 1.9, Z0: -2.1, Z1: 3.2, H: 2.5,
  bed: { x0: -1.25, x1: 0.15, z0: -2.0, z1: 0.0, top: 0.5 },
  door: { a0: 0.4, a1: 1.2, y0: 0, y1: 2.05 },
  win: { a0: -1.55, a1: -0.45, y0: 0.9, y1: 2.05 },
  stand: { x0: -1.85, x1: -1.37, z0: -2.08, z1: -1.66, h: 0.58 },
  hallZ: -3.35,
  /** pillow centres (left = her side, right = his / the daughter's) */
  pillows: [[-0.9, -1.75], [-0.27, -1.75]] as [number, number][],
  /** the doorway floor point where he stands (facing +z into the room) */
  doorSpot: [0.8, 0, -2.16] as V3,
  hallLight: [0.8, 2.36, -2.8] as V3,
};
const artTex = () => canvasTex("mbArt", 640, 420, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 420); sky.addColorStop(0, "#e9c9a6"); sky.addColorStop(1, "#f4e2c8"); g.fillStyle = sky; g.fillRect(0, 0, 640, 420);
  g.fillStyle = "#f6efe0"; g.beginPath(); g.arc(420, 170, 56, 0, Math.PI * 2); g.fill();
  const hill = (c: string, y: number, k: number) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 420); for (let x = 0; x <= 640; x += 20) g.lineTo(x, y - 40 * Math.sin(x / 90 + k) - 20 * Math.sin(x / 37 + k * 2)); g.lineTo(640, 420); g.fill(); };
  hill("#b8664a", 290, 1); hill("#8ea08a", 330, 2.2); hill("#3f5a6a", 380, 3.1);
  grain(g, 640, 420, 4000, 0.06);
});
function buildBedroom(): Parts {
  const P: Parts = {};
  const { X0, X1, Z0, Z1, H, bed, door, win, stand: s, hallZ } = MB;
  wall(P, "wall", "x", Z0, -1, X0 - 0.12, X1 + 0.12, H, [door]);
  wall(P, "wall", "z", X0, -1, Z0, Z1, H, [win]);
  wall(P, "wall", "z", X1, 1, Z0, Z1, H);
  box(P, "ceil", [X0 - 0.12, X1 + 0.12], [H, H + 0.1], [Z0 - 0.12, Z1]);
  windowFrame(P, "trim", "z", X0, -1, win);
  doorCasing(P, "trim", "x", Z0, -1, door.a0, door.a1, door.y1);
  baseboard(P, "trim", "x", Z0, 1, X0, X1, [[door.a0 - 0.075, door.a1 + 0.075]]);
  baseboard(P, "trim", "z", X0, 1, Z0, Z1);
  baseboard(P, "trim", "z", X1, -1, Z0, Z1);
  rod(P, "metal", [X0 + 0.1, 2.25, win.a0 - 0.45], [X0 + 0.1, 2.25, win.a1 + 0.45], 0.011);
  curtain(P, "curtain", "z", X0 + 0.1, win.a0 - 0.42, win.a0 + 0.04, 0.25, 2.23);
  curtain(P, "curtain", "z", X0 + 0.1, win.a1 - 0.04, win.a1 + 0.42, 0.25, 2.23);
  // ---- the bed: an upholstered slate-blue headboard, a wooden base, the mattress with a fitted sheet, two pillows each
  rbox(P, "headboard", [bed.x0 - 0.06, bed.x1 + 0.06], [0.2, 1.22], [Z0 + 0.005, Z0 + 0.09], 0.04);
  for (let i = 0; i < 5; i++) { const x = bed.x0 + 0.06 + i * ((bed.x1 - bed.x0 - 0.12) / 4); box(P, "headSeam", [x - 0.006, x + 0.006], [0.32, 1.12], [Z0 + 0.09, Z0 + 0.097]); }
  rbox(P, "bedWood", [bed.x0 - 0.03, bed.x1 + 0.03], [0.12, 0.3], [bed.z0 - 0.02, bed.z1 + 0.03], 0.02);
  for (const x of [bed.x0 + 0.04, bed.x1 - 0.04]) cyl(P, "woodD", [x, 0, bed.z1 - 0.02], 0.028, 0.024, 0.13, 10);
  rbox(P, "sheet", [bed.x0 + 0.005, bed.x1 - 0.005], [0.3, bed.top], [bed.z0 + 0.02, bed.z1 - 0.005], 0.045);
  for (const [px] of MB.pillows) {
    puff(P, "pillowB", [px, bed.top + 0.12, bed.z0 + 0.14], [0.3, 0.12, 0.09], 3.2, 0.02, px * 7, 0);
    puff(P, "pillow", [px, bed.top + 0.085, MB.pillows[0][1]], [0.31, 0.085, 0.2], 3.4, 0.015, px * 3);
  }
  // ---- nightstand (her side) with a lamp (off), a book, a glass of water
  rbox(P, "stand", [s.x0, s.x1], [0.06, s.h], [s.z0, s.z1], 0.012);
  box(P, "woodD", [s.x0 + 0.03, s.x1 - 0.03], [0.36, 0.365], [s.z1, s.z1 + 0.004]);
  sph(P, "metal", [(s.x0 + s.x1) / 2, 0.46, s.z1 + 0.012], 0.016);
  const lx = s.x0 + 0.14, lz = s.z0 + 0.15;
  cyl(P, "lampBase", [lx, s.h, lz], 0.06, 0.04, 0.24, 18);
  cyl(P, "shade", [lx, s.h + 0.23, lz], 0.13, 0.09, 0.17, 22);
  rbox(P, "book", [s.x1 - 0.2, s.x1 - 0.05], [s.h, s.h + 0.03], [s.z1 - 0.2, s.z1 - 0.06], 0.004);
  cyl(P, "glass", [s.x1 - 0.1, s.h, s.z0 + 0.1], 0.03, 0.033, 0.1, 14);
  // ---- a dresser on the right wall with a mirror frame, a plant pot
  rbox(P, "stand", [X1 - 0.5, X1 - 0.02], [0.06, 0.82], [-0.6, 0.6], 0.012);
  for (let i = 0; i < 3; i++) box(P, "woodD", [X1 - 0.505, X1 - 0.5], [0.12 + i * 0.23, 0.31 + i * 0.23], [-0.55, 0.55]);
  rbox(P, "mirror", [X1 - 0.06, X1 - 0.02], [1.05, 1.85], [-0.4, 0.4], 0.02);
  cyl(P, "pot", [X1 - 0.25, 0.82, 0.35], 0.07, 0.09, 0.16, 16);
  puff(P, "leaf", [X1 - 0.25, 1.08, 0.35], [0.16, 0.14, 0.16], 2.2, 0.12, 9);
  // ---- the hall behind the door: floor, walls, a runner rug, a picture and the warm sconce (lamp mesh separate)
  const hx0 = door.a0 - 1.2, hx1 = door.a1 + 1.4, hz1 = Z0 - 0.12;
  wall(P, "hallWall", "x", hallZ, -1, hx0, hx1, H);
  wall(P, "hallWall", "z", hx0, -1, hallZ, hz1, H);
  wall(P, "hallWall", "z", hx1, 1, hallZ, hz1, H);
  box(P, "ceil", [hx0, hx1], [H, H + 0.1], [hallZ, hz1]);
  { const g = new THREE.PlaneGeometry(hx1 - hx0, hz1 - hallZ); g.rotateX(-Math.PI / 2); g.translate((hx0 + hx1) / 2, 0, (hallZ + hz1) / 2); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (hx1 - hx0), uv.getY(i) * (hz1 - hallZ)); add(P, "floor", g); }
  box(P, "runner", [hx0 + 0.2, hx1 - 0.2], [0, 0.006], [hallZ + 0.3, hallZ + 0.95]);
  baseboard(P, "trim", "x", hallZ, 1, hx0, hx1);
  box(P, "frame", [door.a0 - 0.15, door.a0 + 0.35], [1.25, 1.75], [hallZ, hallZ + 0.025]);
  // ---- floor, rug
  { const g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0); g.rotateX(-Math.PI / 2); g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (X1 - X0), uv.getY(i) * (Z1 - Z0)); add(P, "floor", g); }
  box(P, "rugMB", [-1.6, 0.5], [0, 0.008], [-0.6, 1.3]);
  return P;
}
export const Bedroom: React.FC<{ f: number; hall?: number; view?: number; lamp?: number }> = ({ f, hall = 1, view = 0, lamp = 0 }) => {
  void f;
  const wallM = useWall("#dcc8ae"), hallM = useWall("#e6d9c4"), floorM = useFloor("#d6b48c");
  const M = useMemo<Record<string, THREE.Material>>(() => ({
    ceil: std("#f4efe6", 0.95), trim: std("#f8f4ea", 0.5), metal: std("#8a7a5a", 0.4, 0.6),
    curtain: new THREE.MeshStandardMaterial({ color: "#8ea08a", roughness: 0.95, side: THREE.DoubleSide }),
    headboard: std("#46606e", 0.95), headSeam: std("#334854", 0.95), bedWood: std("#6e4a32", 0.6), woodD: std("#5a3c28", 0.6),
    sheet: std("#f1ebdd", 0.95), pillow: std("#f6f1e6", 0.95), pillowB: std("#d9c2a0", 0.95),
    stand: std("#8a5e3e", 0.6), lampBase: std("#c9a46a", 0.4), shade: std("#f0e6d2", 0.9), book: std("#3f5a6a", 0.8), glass: std("#cfe0e8", 0.1, 0, { transparent: true, opacity: 0.55 }),
    mirror: std("#a8b8c0", 0.15, 0.6), pot: std("#b8664a", 0.7), leaf: std("#4e6e44", 0.85),
    runner: std("#8c4a3a", 1), frame: new THREE.MeshStandardMaterial({ color: "#d9c7a8", roughness: 0.8 }),
    rugMB: std("#b89a7a", 1),
  }), []);
  const mat = (k: string) => (k === "wall" ? wallM : k === "hallWall" ? hallM : k === "floor" ? floorM : M[k] ?? null);
  const art = useMemo(() => new THREE.MeshStandardMaterial({ map: artTex(), roughness: 0.85 }), []);
  const frame = useMemo(() => std("#3a2a22", 0.6), []);
  const hallOn = Math.max(0, Math.min(1, hall));
  return (
    <>
      <PartsMesh id="bedroom" build={buildBedroom} mat={mat} noCast={["floor", "ceil", "trim", "rugMB", "runner"]} />
      {/* the picture over the bed (frame 25 mm off the wall, the canvas 6 mm in front of the frame) */}
      <mesh material={frame} position={[-0.55, 1.68, MB.Z0 + 0.0125]} castShadow><boxGeometry args={[0.78, 0.54, 0.025]} /></mesh>
      <mesh material={art} position={[-0.55, 1.68, MB.Z0 + 0.031]}><planeGeometry args={[0.7, 0.46]} /></mesh>
      <DoorLeaf hinge={[MB.door.a1 - 0.02, 0, MB.Z0 + 0.025]} w={MB.door.a1 - MB.door.a0 - 0.02} h={MB.door.y1 - 0.01} yaw0={180} open={88} />
      <HallSconce position={[MB.door.a0 + 0.95, 1.8, MB.hallZ + 0.02]} on={hallOn} />
      {hallOn > 0 ? <>
        <pointLight position={MB.hallLight} color="#ffc98a" intensity={5.5 * hallOn} distance={6} decay={1.7} />
        <pointLight position={[MB.door.a0 + 0.95, 1.75, MB.hallZ + 0.25]} color="#ffbe7a" intensity={2.2 * hallOn} distance={3} decay={2} />
      </> : null}
      <BedLamp position={[MB.stand.x0 + 0.14, MB.stand.h + 0.23, MB.stand.z0 + 0.15]} on={lamp} />
      <StreetView center={[MB.X0, -3.0, (MB.win.a0 + MB.win.a1) / 2]} yaw={90} k={view} horizonY={-1.0} />
      <Lawn y={-3.05} center={[MB.X0 - 6, 0, -0.9]} />
    </>
  );
};
/** the hall's wall sconce: a frosted half-cylinder shade glowing warm */
export const HallSconce: React.FC<{ position: V3; on?: number; rotY?: number }> = ({ position, on = 1, rotY = 0 }) => {
  const mats = useMemo(() => ({ plate: std("#b89a5a", 0.35, 0.7), lit: glow("#ffe2b0", 1.5), off: std("#efe8da", 0.4) }), []);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh material={mats.plate} position={[0, 0, 0.008]}><boxGeometry args={[0.1, 0.18, 0.016]} /></mesh>
      <mesh material={on > 0.5 ? mats.lit : mats.off} position={[0, 0, 0.06]}><cylinderGeometry args={[0.075, 0.075, 0.2, 24, 1, false, -Math.PI / 2, Math.PI]} /></mesh>
    </group>
  );
};
/** her bedside lamp's shade glowing when on (the lamp body is in the parts) */
const BedLamp: React.FC<{ position: V3; on: number }> = ({ position, on }) => {
  const m = useMemo(() => glow("#ffe0b0", 1.4), []);
  if (on <= 0) return null;
  return (
    <>
      <mesh material={m} position={[position[0], position[1] + 0.085, position[2]]}><cylinderGeometry args={[0.088, 0.128, 0.168, 22, 1, true]} /></mesh>
      <pointLight position={[position[0], position[1] + 0.06, position[2] + 0.05]} color="#ffcf96" intensity={3 * on} distance={4} decay={2} />
    </>
  );
};

// ================================================================ the upstairs landing (s7)
// A wide landing seen from the stairs end (+z) toward the two bedroom doors side by side in the end wall (z = zFar):
// the parents' door on the left, the daughter's on the right. The doors open OUTWARD into the landing (hinged on the
// outer jambs), so they close from inside without ever sweeping through anyone; the rooms behind are lit boxes.
export const HL = {
  x0: -1.3, x1: 1.3, zNear: 1.3, zFar: -3.0, H: 2.45,
  doorM: { a0: -0.97, a1: -0.24, y0: 0, y1: 2.05 },
  doorG: { a0: 0.24, a1: 0.97, y0: 0, y1: 2.05 },
  clock: [0.36, 1.86, 1.3] as V3,                         // on the near wall (behind him), facing -z
  ceilLight: [0.0, 2.43, -1.2] as V3,
  sconce: [0.0, 1.72, -3.0] as V3,                        // between the doors
  console: { x0: -0.75, x1: -0.05, z0: 1.02, z1: 1.28, h: 0.78 },
};
const kidTex = () => canvasTex("hlKidWall", 512, 512, (g) => {
  g.fillStyle = "#f2c6cc"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(255,255,255,0.55)";
  for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < 512; x += 64) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = k % 2 ? 5 : 11; g.lineTo(x + 16 + Math.sin(a) * r, y + 16 - Math.cos(a) * r); } g.fill(); }
}, [2, 2]);
const photoTex = () => canvasTex("hlPhoto", 400, 300, (g) => {
  g.fillStyle = "#e9dcc4"; g.fillRect(0, 0, 400, 300);
  g.fillStyle = "#9cc7d8"; g.fillRect(20, 20, 360, 180);
  g.fillStyle = "#8ea08a"; g.fillRect(20, 170, 360, 110);
  for (const [x, h, c] of [[140, 150, "#9c4a3a"], [220, 140, "#9aa7cf"], [180, 95, "#f2b0bf"]] as [number, number, string][]) { g.fillStyle = c; g.fillRect(x - 16, 250 - h, 32, h - 40); g.fillStyle = "#eab58f"; g.beginPath(); g.arc(x, 250 - h - 12, 16, 0, Math.PI * 2); g.fill(); }
  grain(g, 400, 300, 3000, 0.07);
});
const floorPlane = (P: Parts, k: string, x0: number, x1: number, z0: number, z1: number, y = 0) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0), uv.getY(i) * (z1 - z0));
  add(P, k, g);
};
function buildLanding(): Parts {
  const P: Parts = {};
  const { x0, x1, zNear, zFar, H, doorM, doorG, console: c } = HL;
  wall(P, "wall", "x", zFar, -1, x0 - 0.12, x1 + 0.12, H, [doorM, doorG]);
  wall(P, "wall", "z", x0, -1, zFar, zNear, H);
  wall(P, "wall", "z", x1, 1, zFar, zNear, H);
  wall(P, "wall", "x", zNear, 1, x0 - 0.12, x1 + 0.12, H);
  box(P, "ceil", [x0 - 0.12, x1 + 0.12], [H, H + 0.1], [zFar - 0.12, zNear + 0.12]);
  doorCasing(P, "trim", "x", zFar, -1, doorM.a0, doorM.a1, doorM.y1);
  doorCasing(P, "trim", "x", zFar, -1, doorG.a0, doorG.a1, doorG.y1);
  baseboard(P, "trim", "x", zFar, 1, x0, x1, [[doorM.a0 - 0.075, doorM.a1 + 0.075], [doorG.a0 - 0.075, doorG.a1 + 0.075]]);
  baseboard(P, "trim", "z", x0, 1, zFar, zNear);
  baseboard(P, "trim", "z", x1, -1, zFar, zNear);
  baseboard(P, "trim", "x", zNear, -1, x0, x1, [[c.x0 - 0.02, c.x1 + 0.02]]);
  floorPlane(P, "floor", x0, x1, zFar, zNear);
  box(P, "runner", [-0.45, 0.45], [0, 0.006], [zFar + 0.5, zNear - 0.4]);
  // the console on the near wall with a lamp (shade lit, separate) and a bowl; the family photo over it
  rbox(P, "console", [c.x0, c.x1], [c.h - 0.03, c.h], [c.z0, c.z1], 0.01);
  for (const x of [c.x0 + 0.03, c.x1 - 0.03]) for (const z of [c.z0 + 0.03, c.z1 - 0.03]) box(P, "console", [x - 0.015, x + 0.015], [0, c.h - 0.03], [z - 0.015, z + 0.015]);
  cyl(P, "bowl", [c.x1 - 0.14, c.h, (c.z0 + c.z1) / 2], 0.05, 0.08, 0.05, 18);
  cyl(P, "lampBase", [c.x0 + 0.15, c.h, (c.z0 + c.z1) / 2], 0.05, 0.035, 0.26, 16);
  box(P, "frameD", [-0.62, -0.18], [1.42, 1.76], [zNear - 0.025, zNear]);
  // a framed picture on each side wall, a plant in the corner
  box(P, "frameD", [x0, x0 + 0.025], [1.35, 1.85], [-1.6, -0.9]);
  box(P, "frameD", [x1 - 0.025, x1], [1.35, 1.85], [-1.6, -0.9]);
  cyl(P, "pot", [x1 - 0.28, 0, -2.6], 0.12, 0.15, 0.32, 18);
  for (let i = 0; i < 5; i++) puff(P, "leaf", [x1 - 0.28 + (rnd(i) - 0.5) * 0.3, 0.55 + i * 0.12, -2.6 + (rnd(i + 3) - 0.5) * 0.3], [0.16, 0.12, 0.16], 2.2, 0.15, i);
  // the rooms behind the doors (boxes lit from inside): the parents' (oatmeal) and the girl's (pink)
  const rz = zFar - 0.12;
  wall(P, "roomM", "x", rz - 2.4, -1, -2.8, -0.05, H);
  wall(P, "roomM", "z", -2.8, -1, rz - 2.4, rz, H);
  wall(P, "roomM", "z", -0.05, 1, rz - 2.4, rz, H);
  box(P, "ceil", [-2.8, -0.05], [H, H + 0.1], [rz - 2.4, rz]);
  floorPlane(P, "floor", -2.8, -0.05, rz - 2.4, rz);
  rbox(P, "bedM", [-2.2, -0.8], [0.1, 0.52], [rz - 2.4, rz - 0.4], 0.04);
  rbox(P, "standM", [-0.65, -0.25], [0, 0.55], [rz - 2.35, rz - 1.95], 0.01);
  wall(P, "roomG", "x", rz - 2.4, -1, 0.05, 2.8, H);
  wall(P, "roomG", "z", 0.05, -1, rz - 2.4, rz, H);
  wall(P, "roomG", "z", 2.8, 1, rz - 2.4, rz, H);
  box(P, "ceil", [0.05, 2.8], [H, H + 0.1], [rz - 2.4, rz]);
  floorPlane(P, "floor", 0.05, 2.8, rz - 2.4, rz);
  rbox(P, "bedG", [1.2, 2.1], [0.1, 0.45], [rz - 2.35, rz - 0.8], 0.04);
  puff(P, "pillowG", [1.65, 0.52, rz - 2.15], [0.28, 0.07, 0.14], 3.2, 0.02, 4);
  return P;
}
/** light from a room onto the landing floor in front of its door: a wide warm wedge while the door is open, a thin
 *  glow under the closed door; fades with the room light. The quad lies on the floor, its u running into the landing. */
const DoorGlow: React.FC<{ x0: number; x1: number; z: number; on: number; open: number }> = ({ x0, x1, z, on, open }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uK: { value: 0 }, uO: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uK; uniform float uO; varying vec2 vUv;
      void main(){ float d = vUv.y; float reach = mix(0.05, 0.6, uO);
        float side = smoothstep(0.0, 0.12 + 0.3 * d * uO, vUv.x) * smoothstep(1.0, 0.88 - 0.3 * d * uO, vUv.x);
        float a = exp(-d * 1.6 / reach) * side * mix(0.9, 0.38, uO);
        gl_FragColor = vec4(vec3(1.0, 0.7, 0.4) * a * uK, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }), []);
  m.uniforms.uK.value = Math.max(0, Math.min(1, on));
  m.uniforms.uO.value = Math.max(0, Math.min(1, open));
  const L = 1.6;
  // PlaneGeometry rotated flat: uv.y = 1 at its -z edge; flip so v = 0 at the door (z) and grows toward +z
  return (
    <mesh material={m} position={[(x0 + x1) / 2, 0.009, z + L / 2]} rotation={[Math.PI / 2, 0, 0]} renderOrder={4}>
      <planeGeometry args={[x1 - x0 + 0.1, L]} />
    </mesh>
  );
};
/** the landing. open* = door 0 (closed) .. 1 (open, swung out against the side); room* = the rooms' lights 0..1 */
export const Landing: React.FC<{ f: number; openM?: number; openG?: number; roomM?: number; roomG?: number; hall?: number }> = ({ f, openM = 1, openG = 1, roomM = 1, roomG = 1, hall = 1 }) => {
  const wallM = useWall("#e3d4bd"), floorM = useFloor("#d6b48c"), roomMW = useWall("#d6c2a8");
  const M = useMemo<Record<string, THREE.Material>>(() => ({
    ceil: std("#f4efe6", 0.95), trim: std("#f8f4ea", 0.5), runner: std("#3f5a6a", 1), console: std("#7a5236", 0.6), bowl: std("#2f8a83", 0.5),
    lampBase: std("#e2b443", 0.45), frameD: std("#3a2a22", 0.6), pot: std("#b8664a", 0.7), leaf: std("#4e6e44", 0.85),
    roomG: new THREE.MeshStandardMaterial({ map: kidTex(), roughness: 0.95 }), bedM: std("#ece4d3", 0.95), standM: std("#8a5e3e", 0.6), bedG: std("#f6d7de", 0.95), pillowG: std("#fbf6ec", 0.95),
  }), []);
  const mat = (k: string) => (k === "wall" ? wallM : k === "floor" ? floorM : k === "roomM" ? roomMW : M[k] ?? null);
  const photo = useMemo(() => new THREE.MeshStandardMaterial({ map: photoTex(), roughness: 0.6 }), []);
  const art = useMemo(() => new THREE.MeshStandardMaterial({ map: artTex(), roughness: 0.85 }), []);
  const lit = useMemo(() => ({ dome: glow("#fff0d0", 1.5), shade: glow("#ffe3b8", 1.3), off: std("#efe8da", 0.5) }), []);
  const { doorM, doorG, zFar } = HL;
  return (
    <>
      <PartsMesh id="landing2" build={buildLanding} mat={mat} noCast={["floor", "ceil", "trim", "runner"]} />
      <mesh material={photo} position={[-0.4, 1.59, HL.zNear - 0.031]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.36, 0.26]} /></mesh>
      <mesh material={art} position={[HL.x0 + 0.031, 1.6, -1.25]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.62, 0.42]} /></mesh>
      <mesh material={art} position={[HL.x1 - 0.031, 1.6, -1.25]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.62, 0.42]} /></mesh>
      <WallClock id="hall" pos={[HL.clock[0], HL.clock[1], HL.zNear - 0.004]} rotY={Math.PI} r={0.16} hours={23.0 + (f - 900) / 30 / 3600} f={f} style={CLOCKS.hall} />
      <mesh material={hall > 0.5 ? lit.dome : lit.off} position={[HL.ceilLight[0], HL.ceilLight[1] - 0.02, HL.ceilLight[2]]} scale={[1, 0.4, 1]}><sphereGeometry args={[0.17, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh>
      <mesh material={lit.shade} position={[HL.console.x0 + 0.15, HL.console.h + 0.33, (HL.console.z0 + HL.console.z1) / 2]}><cylinderGeometry args={[0.09, 0.12, 0.16, 20, 1, true]} /></mesh>
      <HallSconce position={[HL.sconce[0], HL.sconce[1], zFar + 0.004]} on={hall} />
      <pointLight position={[HL.ceilLight[0], HL.ceilLight[1] - 0.25, HL.ceilLight[2]]} color="#ffd9a6" intensity={3.6 * hall} distance={6} decay={1.6} />
      <pointLight position={[HL.sconce[0], HL.sconce[1], zFar + 0.3]} color="#ffc88a" intensity={1.4 * hall} distance={3} decay={2} />
      <pointLight position={[HL.console.x0 + 0.15, HL.console.h + 0.4, HL.console.z0 - 0.15]} color="#ffc88a" intensity={1.4} distance={3} decay={2} />
      {/* the doors: hinged on the outer jambs (hall face), swinging out into the landing */}
      <DoorLeaf hinge={[doorM.a0 + 0.01, 0, zFar + 0.025]} w={doorM.a1 - doorM.a0 - 0.02} h={doorM.y1 - 0.01} yaw0={0} open={-86 * openM} />
      <DoorLeaf hinge={[doorG.a1 - 0.01, 0, zFar + 0.025]} w={doorG.a1 - doorG.a0 - 0.02} h={doorG.y1 - 0.01} yaw0={180} open={86 * openG} color="#fbf3f0" />
      {roomM > 0 ? <pointLight position={[-0.65, 1.4, zFar - 1.3]} color="#ffc68a" intensity={4 * roomM} distance={4.5} decay={1.8} /> : null}
      {roomG > 0 ? <pointLight position={[0.65, 1.3, zFar - 1.3]} color="#ffbfa0" intensity={4 * roomG} distance={4.5} decay={1.8} /> : null}
      <DoorGlow x0={doorM.a0} x1={doorM.a1} z={zFar} on={roomM} open={openM} />
      <DoorGlow x0={doorG.a0} x1={doorG.a1} z={zFar} on={roomG} open={openG} />
    </>
  );
};

// ================================================================ the living room (s8, s9)
// Front wall (the street side, the facade) at z = 0, the room at z < 0. He sits in the teal wingback facing the front
// window (+z); the camera of s8 / s9a stands OUTSIDE on the porch looking in (front-on to his face, the warm
// streetlamp behind the camera lights him), the back window behind him shows the sky over the backyard (night ->
// dawn). The tear-off calendar hangs on the back wall left of the back window, the clock on its right.
export const LR = {
  X0: -2.0, X1: 2.0, Z0: -4.0, H: 2.5, T: 0.16,
  win: { a0: -0.72, a1: 0.72, y0: 0.82, y1: 2.0 },        // front window (facade)
  back: { a0: -0.55, a1: 0.65, y0: 0.95, y1: 2.0 },       // back window (backyard)
  chair: { p: [0.02, 0, -0.95] as V3, yaw: 6, seat: 0.46, arm: 0.64 },
  clock: [1.05, 1.72, -4.0] as V3,
  cal: [-1.05, 1.52, -4.0] as V3,
  street: [1.6, 4.1, 8.5] as V3,                          // the streetlamp head (out in the street, behind the camera)
};
const sidingSet = { albedo: "ten/woodsiding008/color.jpg", normal: "ten/woodsiding008/normal_gl.jpg", roughness: "ten/woodsiding008/roughness.jpg", ao: "ten/woodsiding008/ao.jpg", metalness: 0, normalScale: 0.8 };
function buildLiving(): Parts {
  const P: Parts = {};
  const { X0, X1, Z0, H, T, win, back } = LR;
  wall(P, "wall", "x", 0, 1, X0 - 0.12, X1 + 0.12, H, [win], T);
  wall(P, "wall", "x", Z0, -1, X0 - 0.12, X1 + 0.12, H, [back, { a0: 1.45, a1: 1.95, y0: 0, y1: 2.1 }]);
  wall(P, "wall", "z", X0, -1, Z0, 0, H);
  wall(P, "wall", "z", X1, 1, Z0, 0, H);
  box(P, "ceil", [X0 - 0.12, X1 + 0.12], [H, H + 0.1], [Z0 - 0.12, T]);
  windowFrame(P, "trim", "x", 0, 1, win, T, "none");
  windowFrame(P, "trim", "x", Z0, -1, back, 0.12, "cross");
  baseboard(P, "trim", "x", Z0, 1, X0, X1, [[1.38, 2.02]]);
  baseboard(P, "trim", "x", 0, -1, X0, X1);
  baseboard(P, "trim", "z", X0, 1, Z0, 0);
  baseboard(P, "trim", "z", X1, -1, Z0, 0);
  // curtains at the front window (open, tied back), on a rod
  rod(P, "metal", [win.a0 - 0.5, 2.2, -0.11], [win.a1 + 0.5, 2.2, -0.11], 0.012);
  curtain(P, "curtain", "x", -0.11, win.a0 - 0.46, win.a0 + 0.04, 0.2, 2.18, 0.034);
  curtain(P, "curtain", "x", -0.11, win.a1 - 0.04, win.a1 + 0.46, 0.2, 2.18, 0.034);
  // ---- the wingback armchair (teal) facing the front window
  {
    const g: Parts = {};
    const S = LR.chair.seat;
    rbox(g, "chair", [-0.38, 0.38], [0.1, S - 0.06], [-0.36, 0.34], 0.05);
    rbox(g, "cushion", [-0.27, 0.27], [S - 0.08, S], [-0.26, 0.36], 0.05);
    rbox(g, "chair", [-0.38, 0.38], [0.1, 1.14], [-0.44, -0.25], 0.06);
    rbox(g, "chair", [-0.41, -0.27], [0.1, LR.chair.arm], [-0.36, 0.36], 0.05);
    rbox(g, "chair", [0.27, 0.41], [0.1, LR.chair.arm], [-0.36, 0.36], 0.05);
    rbox(g, "chair", [-0.43, -0.31], [0.55, 1.06], [-0.44, -0.02], 0.05);
    rbox(g, "chair", [0.31, 0.43], [0.55, 1.06], [-0.44, -0.02], 0.05);
    for (const x of [-0.33, 0.33]) for (const z of [-0.33, 0.3]) cyl(g, "woodD", [x, 0, z], 0.022, 0.018, 0.1, 8);
    const m = new THREE.Matrix4().makeRotationY((LR.chair.yaw * Math.PI) / 180).setPosition(LR.chair.p[0], 0, LR.chair.p[2]);
    for (const [k, gs] of Object.entries(g)) for (const geo of gs) { geo.applyMatrix4(m); add(P, k, geo); }
  }
  // a side table with a mug and a book by the chair, a floor lamp (off) on the other side
  cyl(P, "woodD", [-0.72, 0, -1.05], 0.03, 0.03, 0.55, 10);
  cyl(P, "tableTop", [-0.72, 0.55, -1.05], 0.2, 0.2, 0.03, 26);
  cyl(P, "mug", [-0.68, 0.58, -1.0], 0.038, 0.042, 0.095, 16);
  rbox(P, "book2", [-0.84, -0.62], [0.58, 0.61], [-1.18, -1.02], 0.004);
  cyl(P, "metal", [0.75, 0, -1.3], 0.13, 0.13, 0.025, 20);
  cyl(P, "metal", [0.75, 0, -1.3], 0.012, 0.012, 1.45, 8);
  cyl(P, "shade", [0.75, 1.42, -1.3], 0.19, 0.14, 0.24, 22);
  // ---- the back wall: a low bookcase under the back window, a sofa on the left wall, rug
  rbox(P, "case", [-0.7, 0.8], [0, 0.8], [Z0, Z0 + 0.32], 0.01);
  for (let i = 0; i < 2; i++) {
    let x = -0.65;
    const y = 0.05 + i * 0.37;
    for (let j = 0; x < 0.73; j++) { const w = 0.025 + rnd(j + i * 40) * 0.035, h = 0.22 + rnd(j + 3 + i * 40) * 0.08; box(P, `book${(j + i) % 4}`, [x, x + w], [y, y + h], [Z0 + 0.04, Z0 + 0.27]); x += w + 0.003; }
  }
  puff(P, "leaf", [0.55, 0.95, Z0 + 0.16], [0.14, 0.12, 0.12], 2.2, 0.15, 3);
  cyl(P, "pot", [0.55, 0.8, Z0 + 0.16], 0.07, 0.08, 0.12, 14);
  rbox(P, "sofa", [X0, X0 + 0.9], [0.1, 0.45], [-3.2, -1.2], 0.06);
  rbox(P, "sofa", [X0, X0 + 0.25], [0.1, 0.92], [-3.2, -1.2], 0.06);
  rbox(P, "sofaC", [X0 + 0.25, X0 + 0.85], [0.45, 0.56], [-3.15, -1.25], 0.05);
  floorPlane(P, "floor", X0, X1, Z0, 0);
  { const g = new THREE.PlaneGeometry(2.6, 2.0); g.rotateX(-Math.PI / 2); g.translate(0.0, 0.006, -2.0); add(P, "rugL", g); }
  // ---- the kitchen doorway (back wall right) with a dim box behind
  wall(P, "wallK", "x", Z0 - 1.5, -1, 1.2, 2.6, H);
  wall(P, "wallK", "z", 1.2, -1, Z0 - 1.5, Z0 - 0.12, H);
  wall(P, "wallK", "z", 2.6, 1, Z0 - 1.5, Z0 - 0.12, H);
  box(P, "ceil", [1.2, 2.6], [H, H + 0.1], [Z0 - 1.5, Z0 - 0.12]);
  floorPlane(P, "tiles", 1.2, 2.6, Z0 - 1.5, Z0 - 0.12);
  rbox(P, "kitchen", [1.25, 2.55], [0, 0.9], [Z0 - 1.48, Z0 - 0.9], 0.01);
  rbox(P, "counter", [1.23, 2.57], [0.9, 0.94], [Z0 - 1.5, Z0 - 0.88], 0.01);
  doorCasing(P, "trim", "x", Z0, -1, 1.45, 1.95, 2.1);
  // ---- outside the facade: the porch floor, its posts and roof edge, a flower box under the window, the yard
  floorPlane(P, "porch", X0 - 0.5, X1 + 0.5, T, 2.6, -0.02);
  for (const x of [X0 - 0.3, X1 + 0.3]) box(P, "post", [x - 0.06, x + 0.06], [-0.02, 2.7], [2.3, 2.42]);
  box(P, "eave", [X0 - 0.6, X1 + 0.6], [2.7, 2.86], [T, 2.6]);
  rbox(P, "flowerBox", [win.a0 - 0.02, win.a1 + 0.02], [0.52, 0.72], [T + 0.01, T + 0.2], 0.01);
  for (let i = 0; i < 9; i++) puff(P, i % 3 ? "leaf" : "bloom", [win.a0 + 0.08 + i * 0.165, 0.76 + rnd(i) * 0.04, T + 0.1], [0.09, 0.07, 0.07], 2.2, 0.15, i);
  // shutters beside the front window
  for (const x of [win.a0 - 0.42, win.a1 + 0.07]) { rbox(P, "shutter", [x, x + 0.35], [win.y0 - 0.02, win.y1 + 0.02], [T + 0.045, T + 0.075], 0.008); for (let k = 0; k < 9; k++) box(P, "shutterL", [x + 0.04, x + 0.31], [win.y0 + 0.06 + k * 0.125, win.y0 + 0.08 + k * 0.125], [T + 0.075, T + 0.085]); }
  { const g = new THREE.PlaneGeometry(30, 30); g.rotateX(-Math.PI / 2); g.translate(0, -0.45, 14.0); add(P, "lawn", g); }
  { const g = new THREE.PlaneGeometry(30, 18); g.rotateX(-Math.PI / 2); g.translate(0, -0.45, -12.0); add(P, "lawn", g); }
  // the backyard: a fence and a tree seen through the back window
  for (let i = 0; i < 26; i++) box(P, "fence", [-5 + i * 0.4, -4.82 + i * 0.4], [-0.45, 1.3], [-9.5, -9.45]);
  box(P, "fence", [-5, 5.4], [0.9, 1.0], [-9.45, -9.4]);
  cyl(P, "bark", [-1.6, -0.45, -7.2], 0.16, 0.11, 3.0, 10);
  for (let i = 0; i < 6; i++) puff(P, "crown", [-1.6 + (rnd(i) - 0.5) * 1.6, 3.2 + rnd(i + 1) * 0.9, -7.2 + (rnd(i + 2) - 0.5) * 1.2], [0.9, 0.7, 0.9], 2.0, 0.12, i);
  return P;
}
/** dawn: 0 night .. 1 sunrise (the back-window sky, the yard colours, the streetlamp fading out from 0.4..0.75) */
export const LivingRoom: React.FC<{ f: number; dawn?: number; clock?: number; calTop?: number; torn?: { i: number; p: V3; r: V3 } | null; outside?: boolean }> = ({ f, dawn = 0, clock = 3.2, calTop = 0, torn = null, outside = true }) => {
  const wallM = useWall("#cfd2c4"), floorM = useFloor("#c9a27a"), kitM = useWall("#e8dcc4");
  const siding = usePBR({ ...sidingSet, repeat: [0.55, 0.55], color: "#9fb6c2" });
  const M = useMemo<Record<string, THREE.Material>>(() => ({
    ceil: std("#f2eee6", 0.95), trim: std("#f6f2e8", 0.5), metal: std("#4a4642", 0.4, 0.6),
    curtain: new THREE.MeshStandardMaterial({ color: "#b8664a", roughness: 0.95, side: THREE.DoubleSide }),
    chair: std("#2f5f63", 0.92), cushion: std("#36696d", 0.92), woodD: std("#5a3c28", 0.6),
    tableTop: std("#8a5e3e", 0.55), mug: std("#e2b443", 0.4), shade: std("#efe4cf", 0.9),
    case: std("#6e4a32", 0.6), book0: std("#a6503a", 0.8), book1: std("#e2b443", 0.8), book2: std("#5e80a6", 0.8), book3: std("#8e8a3c", 0.8),
    sofa: std("#8a7f72", 0.95), sofaC: std("#978b7e", 0.95), pot: std("#b8664a", 0.7), leaf: std("#4e6e44", 0.85), bloom: std("#e6a0a8", 0.8),
    rugL: new THREE.MeshStandardMaterial({ map: rugTex("lrRug", "#b98a5a", "#3f5a6a", "#efe4cf"), roughness: 1 }),
    tiles: std("#d9d4c8", 0.6), kitchen: std("#9fb4a8", 0.6), counter: std("#e9e4da", 0.4),
    porch: std("#8a7a6a", 0.85), post: std("#f4f0e6", 0.6), eave: std("#f0ece2", 0.7), flowerBox: std("#f4f0e6", 0.6),
    shutter: std("#2f4a5a", 0.7), shutterL: std("#2a4352", 0.7),
    lawn: std("#22322a", 1), fence: std("#5a4a3e", 0.9), bark: std("#2a2420", 0.95), crown: std("#1a2a20", 0.95),
  }), []);
  // the facade's outer skin (siding) is a separate box 8 mm proud of the wall, with the window hole
  const sideGeo = useMemo(() => memo("hsLrSiding", () => {
    const P: Parts = {};
    wall(P, "s", "x", LR.T + 0.008, 1, LR.X0 - 0.6, LR.X1 + 0.6, 2.7, [LR.win], 0.03);
    return mergeParts(P.s);
  }), []);
  const mat = (k: string) => (k === "wall" ? wallM : k === "wallK" ? kitM : k === "floor" ? floorM : M[k] ?? null);
  const d = Math.max(0, Math.min(1, dawn));
  (M.lawn as THREE.MeshStandardMaterial).color.set("#22322a").lerp(new THREE.Color("#5e7a4c"), d);
  (M.crown as THREE.MeshStandardMaterial).color.set("#1a2a20").lerp(new THREE.Color("#4f7040"), d);
  (M.fence as THREE.MeshStandardMaterial).color.set("#3a3028").lerp(new THREE.Color("#8a7260"), d);
  const lampOn = 1 - Math.min(1, Math.max(0, (d - 0.4) / 0.35));
  return (
    <>
      <PartsMesh id="living2" build={buildLiving} mat={mat} noCast={["floor", "ceil", "trim", "rugL", "lawn", "tiles", "porch"]} />
      {outside && siding ? <mesh geometry={sideGeo} material={siding} castShadow receiveShadow /> : null}
      <WallClock id="living" pos={[LR.clock[0], LR.clock[1], LR.Z0 + 0.004]} r={0.18} hours={clock} f={f} style={CLOCKS.living} />
      <TearCalendar pos={[LR.cal[0], LR.cal[1], LR.Z0 + 0.003]} pages={CAL_PAGES} top={calTop} torn={torn} />
      {/* the streetlamp out in the street (behind the s8 camera): its light on the facade and through the window */}
      {lampOn > 0.001 ? <pointLight position={LR.street} color="#ffbf7a" intensity={60 * lampOn} distance={26} decay={1.7} /> : null}
      <StreetView center={[(LR.back.a0 + LR.back.a1) / 2, -0.45, LR.Z0]} yaw={0} k={d} horizonY={1.2} />
    </>
  );
};
export const CAL_PAGES: [string, number][] = [["MON", 14], ["TUE", 15], ["WED", 16]];
const mergeParts = (gs: THREE.BufferGeometry[]) => (gs.length === 1 ? gs[0] : mergeGeometries(gs, false)!);
