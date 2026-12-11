// What If 06 "No Spacesuit" (agent D): the 1960s VACUUM TEST CHAMBER of s11 (the real NASA test in Houston, 1966:
// a volunteer's suit lost its air, he passed out in ~14 s and woke up when the chamber was re-pressurised).
//   THE CHAMBER: a tall steel cylinder (R 3 m, 8 m high) standing in a test hall. Painted steel plates with weld seams,
//   stiffener rings, a catwalk ring with a railing at 4.3 m, vacuum pipes up its side, a round hatch door with a hand
//   wheel, and ONE big round viewport (CH.win, facing +z) with a bolted flange on both sides. Inside: pale green-grey
//   plates with ribs, caged warm-white work lamps, a cable tray ring, a CCTV camera on a bracket, a steel bench, and the
//   life-support cart whose hose runs to the volunteer's chest (the hose itself belongs to suit60.tsx).
//   THE HALL: concrete floor, panel walls with racks and gas cylinders, high-bay lamps; the engineers' CONSOLE (60s
//   grey-green: a sloped panel of dials, toggles and lamps, a desk-top chamber-pressure gauge turned toward the right
//   end, and a red repress lever) stands left of the viewport, its operators facing the chamber.
// Coordinates: metres, y up, hall floor y = 0, chamber axis at x = z = 0. Angles round the chamber: th = 0 is +z,
// th > 0 toward +x (point = [R sin th, y, R cos th]). The console has its own frame (CON: local +z = toward the
// operators, who face local -z); conWorld() converts. Everything on NOINK (no world ink).
// Render-safety: geometry + canvas maps once per page (memo); per-frame values (needles, lever, lamps, mist) are applied
// during render; the mist / frost puffs are pure functions of the frame (no randomness per frame).
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { memo, rng } from "../util";
import { useTex } from "../textures";
import { Parts, V3, add, box, rbox, cyl, mergeAll, std, glow, canvasTex } from "../ten/motelKit";
import { Dial, puffTex, cableGeo } from "../last/plantKit";
import { panelTex } from "../inv/area51";

const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ================================================================ layout
const R = 3.0, T = 0.08, HCH = 8.0;
export const CH = {
  R, T, H: HCH, Rin: R - T,
  /** the viewport: angle, centre height, clear radius */
  win: { th: 0, y: 1.42, r: 0.55 },
  /** the round hatch door (closed) */
  door: { th: 54 * D2R, y: 1.35, r: 0.95 },
  /** the volunteer stands here facing the viewport (+z); the bench is behind him, the cart at his left */
  man: [-0.4, 0.02, 1.08] as V3,
  /** where he sits when he slumps (pelvis over the bench) */
  seat: [-0.4, 0.02, 0.5] as V3,
  bench: { x: -0.35, z: 0.44, top: 0.47, w: 1.1, d: 0.42 },
  /** the life-support cart (top front: the hose outlet) */
  cart: [0.5, 0.02, 0.98] as V3,
  hoseOut: [0.37, 0.93, 1.05] as V3,
  floorIn: 0.02,
  hall: { x0: -9, x1: 9, z0: -8, z1: 14, h: 10 },
};
/** a point on the chamber surface at angle th, height y, radial distance r */
export const onWall = (th: number, y: number, r = R): V3 => [r * Math.sin(th), y, r * Math.cos(th)];
/** the viewport centre (outer face) and its outward normal */
export const WIN_OUT = onWall(CH.win.th, CH.win.y, R + 0.02);

// the console: centre on the floor + yaw (local +z -> world (-0.6, 0, 0.8): the operators look at the viewport)
export const CON = { pos: [-1.2, 0, 3.65] as V3, yaw: Math.atan2(-0.6, 0.8), top: 0.8 };
export const conWorld = (p: V3): V3 => {
  const c = Math.cos(CON.yaw), s = Math.sin(CON.yaw);
  return [CON.pos[0] + p[0] * c + p[2] * s, CON.pos[1] + p[1], CON.pos[2] - p[0] * s + p[2] * c];
};
/** console-local spots: the operators' feet (they face local -z), the lever pivot, the desk-top gauge */
export const CON_L = {
  op1: [-0.4, 0, 0.5] as V3, op2: [0.5, 0, 0.47] as V3,
  lever: [0.93, 0.74, 0.12] as V3, leverLen: 0.2,
  gauge: [0.87, 1.0, -0.25] as V3,
};
/** the lever knob (console-local) for a pull 0 (pushed toward the panel) .. 1 (pulled toward the operator) */
export const leverKnob = (pull: number): V3 => {
  const a = (-34 + 58 * pull) * D2R, p = CON_L.lever, L = CON_L.leverLen;
  return [p[0], p[1] + L * Math.cos(a), p[2] + L * Math.sin(a)];
};

// ================================================================ canvas maps
const steelOutTex = () => canvasTex("chSteelOut", 512, 512, (g) => {
  const r = rng(61);
  g.fillStyle = "#b6b9b3"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) { const v = 150 + r() * 70; g.fillStyle = `rgba(${v},${v + 2},${v - 4},${0.04 + r() * 0.06})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 60, 6 + r() * 34, r() * 3, 0, 7); g.fill(); }
  // two rust / drip streaks, very faint
  for (let i = 0; i < 6; i++) { const x = r() * 512; const gr = g.createLinearGradient(x, 0, x, 512); gr.addColorStop(0, "rgba(120,90,60,0.07)"); gr.addColorStop(1, "rgba(120,90,60,0)"); g.fillStyle = gr; g.fillRect(x, r() * 200, 3 + r() * 5, 300); }
  // plate seams: a darker line with a light weld bead beside it (one plate = the whole tile)
  g.strokeStyle = "rgba(70,72,70,0.55)"; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 509, 509);
  g.strokeStyle = "rgba(225,226,220,0.5)"; g.lineWidth = 2; g.strokeRect(5, 5, 502, 502);
}, [1, 1]);
const steelInTex = () => canvasTex("chSteelIn", 512, 512, (g) => {
  const r = rng(62);
  g.fillStyle = "#a7b3a8"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 140; i++) { const v = 140 + r() * 70; g.fillStyle = `rgba(${v - 6},${v + 4},${v - 4},${0.04 + r() * 0.06})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 50, 6 + r() * 30, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(60,70,62,0.5)"; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 509, 509);
  g.fillStyle = "rgba(70,80,72,0.55)";
  for (let i = 0; i < 8; i++) for (const [x, y] of [[16 + i * 68, 16], [16 + i * 68, 496], [16, 16 + i * 68], [496, 16 + i * 68]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
}, [1, 1]);
const plateFloorTex = () => canvasTex("chFloorIn", 512, 512, (g) => {
  const r = rng(63);
  g.fillStyle = "#6e736f"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { const v = 90 + r() * 60; g.fillStyle = `rgba(${v},${v},${v},${0.05 + r() * 0.08})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3); }
  g.strokeStyle = "rgba(30,32,30,0.55)"; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 509, 509);
}, [1, 1]);
/** the console's printed panel: grey-green paint, engraved boxes round the instrument groups (no letters) */
const panelFaceTex = () => canvasTex("chPanel", 512, 256, (g) => {
  g.fillStyle = "#8a9a8e"; g.fillRect(0, 0, 512, 256);
  const r = rng(64);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.03})`; g.beginPath(); g.ellipse(r() * 512, r() * 256, 20 + r() * 40, 10 + r() * 20, 0, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(240,244,236,0.55)"; g.lineWidth = 2;
  for (const [x, y, w, h] of [[14, 20, 300, 96], [14, 132, 300, 104], [330, 20, 168, 216]]) g.strokeRect(x, y, w, h);
  g.fillStyle = "rgba(240,244,236,0.5)";
  for (let i = 0; i < 6; i++) g.fillRect(30 + i * 48, 120, 26, 3);
}, [1, 1]);
const glassTex = () => canvasTex("chGlass", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.save(); g.translate(128, 128); g.rotate(-0.7);
  for (const [x, w, a] of [[-60, 26, 0.55], [-22, 10, 0.4], [40, 40, 0.25]]) {
    const gr = g.createLinearGradient(x - w, 0, x + w, 0);
    gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(x - w, -180, 2 * w, 360);
  }
  g.restore();
}, [1, 1]);

// ================================================================ geometry helpers
/** bend a flat piece (x = arc length, y = height, z = radial offset) onto the cylinder of radius r round angle th0 */
function wrapCyl<T extends THREE.BufferGeometry>(g: T, r: number, th0: number): T {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const th = th0 + p.getX(i) / r, rr = r + p.getZ(i);
    p.setXYZ(i, rr * Math.sin(th), p.getY(i), rr * Math.cos(th));
  }
  g.computeVertexNormals();
  return g;
}
type Hole = { th: number; y: number; r: number };
/** the cylinder wall as a grid with round holes (cells whose centre is within r + 9 cm are dropped; the flanges cover
 *  the jagged edge). inward: normals point to the axis. uv: 2 m tiles */
function cylWall(r: number, y0: number, y1: number, holes: Hole[], inward: boolean, nu = 160, dv = 0.12) {
  const nv = Math.ceil((y1 - y0) / dv);
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const th = (i / nu) * Math.PI * 2, y = y0 + ((y1 - y0) * j) / nv, s = inward ? -1 : 1;
    pos.push(r * Math.sin(th), y, r * Math.cos(th)); nor.push(s * Math.sin(th), 0, s * Math.cos(th)); uv.push((th * r) / 2, y / 2);
  }
  const angd = (a: number, b: number) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const thc = ((i + 0.5) / nu) * Math.PI * 2, yc = y0 + ((y1 - y0) * (j + 0.5)) / nv;
    if (holes.some((h) => Math.hypot(r * angd(thc, h.th), yc - h.y) < h.r + 0.09)) continue;
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    if (inward) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g.toNonIndexed();
}
/** a lathe ring round the RADIAL axis (profile [radius, radial offset]), laid onto the wall at (th, y) */
function wallRing(profile: [number, number][], r: number, th: number, y: number, segs = 64) {
  const g = new THREE.LatheGeometry(profile.map(([a, h]) => new THREE.Vector2(a, h)), segs);
  g.rotateX(Math.PI / 2);          // lathe axis y -> z (radial offset)
  g.translate(0, y, 0);
  return wrapCyl(g, r, th);
}
/** a lathe round the vertical axis (profile [radius, y]) */
const vLathe = (profile: [number, number][], segs = 160) => new THREE.LatheGeometry(profile.map(([a, h]) => new THREE.Vector2(a, h)), segs);
/** small part placed with a world matrix */
const placed = (g: THREE.BufferGeometry, p: V3, rot: V3 = [0, 0, 0]) => { g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], "YXZ")), new THREE.Vector3(1, 1, 1))); return g; };

// ================================================================ the static build
function buildChamber(): Parts {
  const P: Parts = {};
  const W = CH.win, Dr = CH.door, Rin = CH.Rin;
  // ---- walls (outer / inner) with the viewport hole; the floor plinth; the lid
  add(P, "steelOut", cylWall(R, 0.0, HCH, [W], false));
  add(P, "steelIn", cylWall(Rin, CH.floorIn, 4.2, [W], true));
  add(P, "ringPaint", vLathe([[R - 0.02, 0], [R + 0.13, 0], [R + 0.13, 0.26], [R + 0.05, 0.3], [R - 0.02, 0.3]]));            // plinth
  for (const y of [2.75, 4.95, 7.05]) add(P, "ringPaint", vLathe([[R - 0.01, y - 0.07], [R + 0.065, y - 0.07], [R + 0.065, y + 0.07], [R - 0.01, y + 0.07]]));
  add(P, "ringPaint", vLathe([[R - 0.01, HCH], [R + 0.09, HCH], [R + 0.09, HCH + 0.12], [0.001, HCH + 0.55]], 160));          // lid (a shallow cone)
  // ---- the viewport: an outer flange, a short tube through the wall, the inner flange, bolts on both
  add(P, "flange", wallRing([[W.r, -0.01], [W.r, 0.07], [W.r + 0.22, 0.07], [W.r + 0.26, 0.03], [W.r + 0.26, -0.03]], R, W.th, W.y));
  add(P, "flange", wallRing([[W.r, 0.01], [W.r, -0.06], [W.r + 0.2, -0.06], [W.r + 0.24, -0.02], [W.r + 0.24, 0.03]], Rin, W.th, W.y));
  { const tube = new THREE.CylinderGeometry(W.r - 0.015, W.r - 0.015, T + 0.2, 64, 1, true); tube.rotateX(Math.PI / 2); tube.scale(-1, 1, 1); add(P, "flangeIn", placed(tube, onWall(W.th, W.y, R - T / 2), [0, W.th, 0])); }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    for (const [rr, z] of [[R, 0.07], [Rin, -0.06]] as [number, number][]) {
      const b = new THREE.CylinderGeometry(0.018, 0.018, 0.035, 8); b.rotateX(Math.PI / 2);
      b.translate(Math.cos(a) * (W.r + 0.13), W.y + Math.sin(a) * (W.r + 0.13), z + (z > 0 ? 0.017 : -0.017));
      add(P, "bolt", wrapCyl(b, rr, W.th));
    }
  }
  // ---- the hatch door: a straight collar through the wall, the thick door disk, hinges, a hand wheel with spokes
  {
    const c = onWall(Dr.th, Dr.y, R);
    const collar = vLathe([[Dr.r + 0.04, -0.3], [Dr.r + 0.12, -0.3], [Dr.r + 0.12, 0.22], [Dr.r + 0.04, 0.22]], 64); collar.rotateX(Math.PI / 2);
    add(P, "ringPaint", placed(collar, c, [0, Dr.th, 0]));
    const disk = vLathe([[0.001, 0.22], [Dr.r, 0.22], [Dr.r + 0.03, 0.26], [Dr.r, 0.31], [0.25, 0.33], [0.001, 0.34]], 64); disk.rotateX(Math.PI / 2);
    add(P, "door", placed(disk, c, [0, Dr.th, 0]));
    for (const dy of [0.55, -0.55]) add(P, "flange", placed(new THREE.BoxGeometry(0.22, 0.16, 0.16), onWall(Dr.th + (Dr.r + 0.12) / R, Dr.y + dy, R + 0.2), [0, Dr.th, 0]));
    const wheel = new THREE.TorusGeometry(0.3, 0.025, 10, 48);
    add(P, "chrome", placed(wheel, onWall(Dr.th, Dr.y, R + 0.46), [0, Dr.th, 0]));
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.CylinderGeometry(0.018, 0.018, 0.6, 8); sp.rotateZ((i / 3) * Math.PI);
      add(P, "chrome", placed(sp, onWall(Dr.th, Dr.y, R + 0.46), [0, Dr.th, 0]));
    }
    const hub = new THREE.CylinderGeometry(0.05, 0.05, 0.14, 16); hub.rotateX(Math.PI / 2);
    add(P, "chrome", placed(hub, onWall(Dr.th, Dr.y, R + 0.4), [0, Dr.th, 0]));
  }
  // ---- outside: the catwalk ring (deck, posts, two rails), vacuum pipes, cable conduits, a small junction box
  add(P, "deck", vLathe([[R + 0.01, 4.27], [R + 1.0, 4.27], [R + 1.0, 4.33], [R + 0.01, 4.33]], 160));
  add(P, "rail", vLathe([[R + 0.96, 5.33], [R + 1.0, 5.33], [R + 1.0, 5.38], [R + 0.96, 5.38]], 160));
  add(P, "rail", vLathe([[R + 0.96, 4.82], [R + 1.0, 4.82], [R + 1.0, 4.86], [R + 0.96, 4.86]], 160));
  for (let i = 0; i < 28; i++) { const th = (i / 28) * Math.PI * 2; cyl(P, "rail", onWall(th, 4.33, R + 0.98), 0.022, 0.022, 1.05, 8); }
  for (let i = 0; i < 6; i++) { const th = ((i + 0.5) / 6) * Math.PI * 2; cyl(P, "rail", onWall(th, 0, R + 0.9), 0.05, 0.05, 4.27, 10); }   // deck columns
  for (const [th, r0] of [[-28 * D2R, 0.11], [-36 * D2R, 0.08], [150 * D2R, 0.14]] as [number, number][]) {
    cyl(P, "pipe", onWall(th, 0, R + 0.25), r0, r0, HCH - 0.4, 16);
    add(P, "pipe", placed(new THREE.TorusGeometry(0.15, r0, 10, 16, Math.PI / 2), onWall(th, HCH - 0.4, R + 0.1), [0, th + Math.PI / 2, 0]));
    for (const y of [0.9, 2.2, 3.6, 5.6, 6.6]) add(P, "flange", placed(new THREE.CylinderGeometry(r0 + 0.03, r0 + 0.03, 0.05, 16), onWall(th, y, R + 0.25)));
    for (const y of [1.4, 3.2, 6.1]) add(P, "rail", placed(new THREE.BoxGeometry(0.06, 0.06, 0.3), onWall(th, y, R + 0.12), [0, th, 0]));
  }
  for (const th of [-62 * D2R, -66 * D2R]) cyl(P, "conduit", onWall(th, 0.3, R + 0.06), 0.025, 0.025, 4.0, 8);
  add(P, "box", placed(new THREE.BoxGeometry(0.4, 0.5, 0.18), onWall(-64 * D2R, 2.0, R + 0.11), [0, -64 * D2R, 0]));
  // ---- inside: the floor, ribs, the lamp brackets, a cable tray ring, the ceiling
  add(P, "floorIn", placed(new THREE.CircleGeometry(Rin, 96), [0, CH.floorIn, 0], [-Math.PI / 2, 0, 0]));
  add(P, "ceilIn", placed(new THREE.CircleGeometry(Rin, 96), [0, 4.2, 0], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 18; i++) {
    const th = (i / 18) * Math.PI * 2 + 10 * D2R;
    if (Math.abs(((th + Math.PI) % (2 * Math.PI)) - Math.PI) < 18 * D2R) continue;   // keep the viewport clear
    add(P, "ribIn", placed(new THREE.BoxGeometry(0.07, 4.18, 0.1), onWall(th, CH.floorIn + 2.09, Rin - 0.05), [0, th, 0]));
  }
  add(P, "ribIn", vLathe([[Rin - 0.25, 2.55], [Rin - 0.005, 2.55], [Rin - 0.005, 2.62], [Rin - 0.25, 2.62]], 160));           // cable tray
  add(P, "cableIn", vLathe([[Rin - 0.22, 2.62], [Rin - 0.03, 2.62], [Rin - 0.04, 2.68], [Rin - 0.2, 2.69]], 160));
  for (const th of LAMPS_IN) add(P, "ribIn", placed(new THREE.BoxGeometry(0.16, 0.24, 0.12), onWall(th, 3.0, Rin - 0.07), [0, th, 0]));
  // the CCTV camera on its bracket (behind-left of the man, looking at him)
  { const th = -150 * D2R, c = onWall(th, 2.9, Rin - 0.3);
    add(P, "box", placed(new THREE.BoxGeometry(0.18, 0.18, 0.42), c, [0.25, th + Math.PI - 0.15, 0]));
    add(P, "ribIn", placed(new THREE.BoxGeometry(0.05, 0.05, 0.3), onWall(th, 2.9, Rin - 0.12), [0, th, 0]));
    add(P, "lensIn", placed(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 16), [c[0] * 0.92, 2.85, c[2] * 0.92], [Math.PI / 2, th + Math.PI - 0.15, 0])); }
  // the bench behind the man (steel slats, frame legs)
  { const b = CH.bench;
    box(P, "benchTop", [b.x - b.w / 2, b.x + b.w / 2], [b.top - 0.045, b.top], [b.z - b.d / 2, b.z + b.d / 2]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(P, "benchLeg", [b.x + sx * (b.w / 2 - 0.06) - 0.025, b.x + sx * (b.w / 2 - 0.06) + 0.025], [CH.floorIn, b.top - 0.045], [b.z + sz * (b.d / 2 - 0.05) - 0.025, b.z + sz * (b.d / 2 - 0.05) + 0.025]);
    box(P, "benchLeg", [b.x - b.w / 2 + 0.06, b.x + b.w / 2 - 0.06], [0.14, 0.17], [b.z - 0.02, b.z + 0.02]); }
  // the life-support cart (a grey-green cabinet on casters, a hose outlet on top)
  { const c = CH.cart;
    rbox(P, "cart", [c[0], c[1] + 0.48, c[2]], [0.42, 0.82, 0.36], 0.02);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(P, "benchLeg", [c[0] + sx * 0.16, c[1], c[2] + sz * 0.13], 0.035, 0.035, 0.07, 10);
    cyl(P, "flange", [c[0] - 0.08, c[1] + 0.89, c[2] + 0.07], 0.045, 0.045, 0.06, 16);
    box(P, "box", [c[0] - 0.19, c[0] + 0.19], [c[1] + 0.6, c[1] + 0.78], [c[2] + 0.18, c[2] + 0.19]); }
  return P;
}
/** inside lamp angles (caged work lamps at 3.0 m) */
const LAMPS_IN = [-120 * D2R, -60 * D2R, 60 * D2R, 120 * D2R, 180 * D2R, 28 * D2R, -28 * D2R];

function buildHall(): Parts {
  const P: Parts = {};
  const H = CH.hall;
  box(P, "wall", [H.x0 - 0.2, H.x0], [0, H.h], [H.z0, H.z1], 2.4);
  box(P, "wall", [H.x1, H.x1 + 0.2], [0, H.h], [H.z0, H.z1], 2.4);
  box(P, "wall", [H.x0, H.x1], [0, H.h], [H.z0 - 0.2, H.z0], 2.4);
  box(P, "wall", [H.x0, H.x1], [0, H.h], [H.z1, H.z1 + 0.2], 2.4);
  box(P, "ceil", [H.x0, H.x1], [H.h, H.h + 0.1], [H.z0, H.z1], 4);
  box(P, "skirt", [H.x0, H.x1], [0, 1.1], [H.z0, H.z0 + 0.02], 2); box(P, "skirt", [H.x0, H.x0 + 0.02], [0, 1.1], [H.z0, H.z1], 2); box(P, "skirt", [H.x1 - 0.02, H.x1], [0, 1.1], [H.z0, H.z1], 2);
  // roof trusses + lamp housings
  for (let z = H.z0 + 2; z < H.z1; z += 4) {
    box(P, "truss", [H.x0, H.x1], [H.h - 0.5, H.h - 0.35], [z - 0.08, z + 0.08]);
    for (const x of [-5, 0, 5]) box(P, "lampBox", [x - 0.35, x + 0.35], [H.h - 0.75, H.h - 0.5], [z - 0.35, z + 0.35]);
  }
  // equipment along the walls: instrument racks (left), gas cylinder racks (right), a vacuum pump skid (back left)
  for (let i = 0; i < 5; i++) {
    const z = -3.2 + i * 1.0;
    rbox(P, "rack", [H.x0 + 0.45, 1.05, z], [0.7, 2.1, 0.9], 0.02);
    box(P, "rackFace", [H.x0 + 0.8, H.x0 + 0.81], [0.3, 1.9], [z - 0.4, z + 0.4], 1);
  }
  for (let i = 0; i < 9; i++) {
    const z = -2 + i * 0.34;
    cyl(P, i % 3 ? "gasG" : "gasW", [H.x1 - 0.35, 0, z], 0.12, 0.12, 1.35, 16);
    cyl(P, "flange", [H.x1 - 0.35, 1.35, z], 0.05, 0.03, 0.14, 10);
  }
  box(P, "rail", [H.x1 - 0.6, H.x1 - 0.55], [1.0, 1.04], [-2.2, 1.0]);
  rbox(P, "rack", [-4.6, 0.6, -4.3], [2.2, 1.2, 1.3], 0.04);
  for (const x of [-5.2, -4.0]) cyl(P, "pipe", [x, 1.2, -4.3], 0.32, 0.32, 0.9, 20);
  for (const x of [-5.2, -4.0]) cyl(P, "flange", [x, 2.1, -4.3], 0.12, 0.12, 0.3, 16);
  // a door + a window strip on the front wall (seen in wide shots), a stair to the catwalk
  box(P, "door", [H.x0 + 0.01, H.x0 + 0.04], [0, 2.4], [6, 7.6], 1);
  for (let i = 0; i < 16; i++) box(P, "stair", [3.3, 4.2], [i * 0.27, i * 0.27 + 0.05], [-1.6 - (15 - i) * 0.24, -1.3 - (15 - i) * 0.24], 1);
  for (const x of [3.28, 4.22]) add(P, "stair", placed(new THREE.BoxGeometry(0.04, 0.3, 4.9), [x, 2.15, -3.25], [Math.atan2(4.3, 3.7), 0, 0]));
  return P;
}

// ================================================================ materials
const mats = () => memo("ch:mats", () => ({
  steelOut: new THREE.MeshStandardMaterial({ map: steelOutTex(), roughness: 0.55, metalness: 0.35 }),
  steelIn: new THREE.MeshStandardMaterial({ map: steelInTex(), roughness: 0.65, metalness: 0.15 }),
  floorIn: new THREE.MeshStandardMaterial({ map: plateFloorTex(), roughness: 0.6, metalness: 0.4 }),
  ceilIn: std("#8c968e", 0.8),
  ringPaint: std("#9fa39d", 0.5, 0.35, { side: THREE.DoubleSide }),
  flange: std("#a4a9ac", 0.42, 0.3, { side: THREE.DoubleSide }), flangeIn: std("#8d9296", 0.45, 0.3, { side: THREE.DoubleSide }), bolt: std("#55595d", 0.4, 0.5),
  door: std("#a7aba5", 0.45, 0.5), chrome: std("#d7dadc", 0.2, 1),
  deck: std("#5e6266", 0.6, 0.5, { side: THREE.DoubleSide }), rail: std("#c9a13a", 0.5, 0.2, { side: THREE.DoubleSide }), pipe: std("#9aa0a4", 0.38, 0.4), conduit: std("#6a6e70", 0.5, 0.6),
  box: std("#5f6d64", 0.6, 0.2), ribIn: std("#8f9b91", 0.6, 0.3), cableIn: std("#2a2a2a", 0.7), lensIn: std("#111418", 0.2, 0.6),
  benchTop: std("#8e9397", 0.35, 0.8), benchLeg: std("#3b3f42", 0.5, 0.6), cart: std("#7f8f83", 0.55, 0.15),
  wall: new THREE.MeshStandardMaterial({ map: panelTex(), color: "#c8ccc6", roughness: 0.8 }),
  ceil: std("#34383a", 0.9), skirt: std("#4a524c", 0.6), truss: std("#3f4448", 0.6, 0.5), lampBox: std("#d9d9d2", 0.6),
  rack: std("#6f7d74", 0.55, 0.2), rackFace: std("#2c3230", 0.5, 0.3), gasG: std("#3d6b4a", 0.45, 0.2), gasW: std("#c9c6bd", 0.45, 0.2),
  stair: std("#c9a13a", 0.55, 0.2),
} as Record<string, THREE.Material>));

const Merged: React.FC<{ build: () => Parts; k: string; cast?: string[] }> = ({ build, k, cast = [] }) => {
  const parts = memo(`ch:parts:${k}`, () => Object.entries(build()).map(([n, gs]) => [n, mergeAll(gs)] as [string, THREE.BufferGeometry]));
  const M = mats();
  return <>{parts.map(([n, g]) => <mesh key={n} geometry={g} material={M[n] ?? M.ringPaint} castShadow={cast.includes(n)} receiveShadow frustumCulled={false} layers={NOINK} />)}</>;
};

/** the hall floor: concrete PBR (world tex), 3 m repeats */
const HallFloor: React.FC = () => {
  const t = useTex(["concrete.diff", "concrete.nor", "concrete.arm"]);
  const m = useMemo(() => {
    if (!t) return null;
    return new THREE.MeshStandardMaterial({ map: t["concrete.diff"], normalMap: t["concrete.nor"], roughnessMap: t["concrete.arm"], aoMap: t["concrete.arm"], color: "#b4bcc4", roughness: 1, metalness: 0 });
  }, [t]);
  const g = memo("ch:hallFloor", () => {
    const H = CH.hall, p = new THREE.PlaneGeometry(H.x1 - H.x0, H.z1 - H.z0); p.rotateX(-Math.PI / 2); p.translate((H.x0 + H.x1) / 2, 0, (H.z0 + H.z1) / 2);
    const uv = p.attributes.uv as THREE.BufferAttribute, q = p.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, q.getX(i) / 3, q.getZ(i) / 3);
    return p;
  });
  return m ? <mesh geometry={g} material={m} receiveShadow layers={NOINK} /> : null;
};

// ---------------------------------------------------------------- lamps (inside: caged bulbs; hall: high-bay tubes)
const lampMats = () => memo("ch:lampMats", () => ({
  bulb: glow("#ffe2b0", 3.2), cage: std("#2e3134", 0.5, 0.6), halo: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd9a0").multiplyScalar(0.55), map: puffHalo(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: true }),
  tube: glow("#f4f1e6", 2.4),
}));
const puffHalo = () => canvasTex("chHalo", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.25, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const InLamps: React.FC = () => {
  const L = lampMats();
  return (
    <>{LAMPS_IN.map((th, i) => {
      const p = onWall(th, 2.86, CH.Rin - 0.2);
      return (
        <group key={i} position={p}>
          <mesh material={L.bulb} layers={NOINK}><sphereGeometry args={[0.07, 16, 12]} /></mesh>
          <mesh material={L.cage} layers={NOINK} rotation={[Math.PI, 0, 0]}><torusGeometry args={[0.1, 0.008, 6, 20]} /></mesh>
          {[0, Math.PI / 2].map((a) => <mesh key={a} material={L.cage} layers={NOINK} rotation={[0, a, 0]}><torusGeometry args={[0.1, 0.006, 6, 24, Math.PI]} /></mesh>)}
          <sprite material={memo("ch:haloSprite", () => new THREE.SpriteMaterial({ map: puffHalo(), color: new THREE.Color("#ffd9a0").multiplyScalar(0.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))} scale={[0.7, 0.7, 1]} layers={NOINK} />
        </group>
      );
    })}</>
  );
};

// ================================================================ the console
const conParts = () => memo("ch:conParts", () => {
  const P: Parts = {};
  const top = CON.top;
  box(P, "conBody", [-0.82, 0.82], [0, top - 0.04], [-0.42, 0.22], 1);
  box(P, "conTop", [-0.86, 0.86], [top - 0.04, top], [-0.12, 0.32], 1);
  box(P, "conKick", [-0.8, 0.8], [0, 0.09], [0.2, 0.225], 1);
  // the sloped panel's back box and side cheeks
  { const g = new THREE.BoxGeometry(1.66, 0.56, 0.06); add(P, "conBody", placed(g, [0, 1.02, -0.27], [-41 * D2R, 0, 0])); }
  box(P, "conBody", [-0.83, 0.83], [top - 0.04, 1.24], [-0.47, -0.42], 1);
  for (const sx of [-1, 1]) add(P, "conBody", placed(new THREE.BoxGeometry(0.04, 0.46, 0.44), [sx * 0.85, 1.0, -0.25]));
  // a phone, a clipboard, a mug on the desk top
  rbox(P, "black", [-0.6, top + 0.045, 0.14], [0.2, 0.09, 0.22], 0.03);
  box(P, "clip", [-0.18, 0.06], [top, top + 0.012], [0.05, 0.3], 1);
  cyl(P, "mug", [0.15, top, 0.18], 0.04, 0.04, 0.1, 16);
  // the lever's base and the desk-top gauge housing (turned toward the console's right end)
  rbox(P, "black", [CON_L.lever[0] - 0.035, CON_L.lever[1] + 0.03, CON_L.lever[2]], [0.07, 0.12, 0.12], 0.015);
  return Object.entries(P).map(([n, gs]) => [n, mergeAll(gs)] as [string, THREE.BufferGeometry]);
});
const conMats = () => memo("ch:conMats", () => ({
  conBody: std("#7f9184", 0.55, 0.15), conTop: std("#5c645f", 0.4, 0.2), conKick: std("#2c302e", 0.6),
  black: std("#1d1f20", 0.45, 0.2), clip: std("#b89a6a", 0.8), mug: std("#efe9dc", 0.5),
  panel: new THREE.MeshStandardMaterial({ map: panelFaceTex(), roughness: 0.55, metalness: 0.15 }),
  toggle: std("#d5d8da", 0.25, 1), toggleBase: std("#2a2c2e", 0.5, 0.4), knob: std("#c22a20", 0.4, 0.1), arm: std("#c9ccce", 0.25, 1),
  lampR: glow("#ff4a32", 2.4), lampG: glow("#55ff7a", 2.2), lampOff: std("#3a2c28", 0.5), lampOffG: std("#25382a", 0.5), lampW: glow("#fff2c8", 1.8),
} as Record<string, THREE.Material>));
/** panel instruments in panel space (u along x, v up the slope) */
const SMALL_DIALS: [number, number, number][] = [[-0.68, 0.13, 0.11], [-0.54, 0.13, 0.11], [-0.4, 0.13, 0.11], [-0.26, 0.13, 0.11], [-0.12, 0.13, 0.11], [0.02, 0.13, 0.11], [0.2, 0.1, 0.15], [0.42, 0.1, 0.15], [0.62, 0.1, 0.15]];
export type ConsoleState = { gauge: number; lever: number; alarm: number; f: number };
/** the engineers' console. gauge 0..1 (the big chamber-pressure dial), lever 0..1 (pulled), alarm 0..1 (red lamps) */
export const Console: React.FC<ConsoleState> = ({ gauge, lever, alarm, f }) => {
  const parts = conParts(), M = conMats();
  const k = leverKnob(lever), pv = CON_L.lever;
  const armA = (-34 + 58 * lever) * D2R;
  // the red alarm lamps pulse smoothly (a 24-frame cosine, fading in over 8 frames): never a hard on/off flip
  const pulse = alarm * (0.5 - 0.5 * Math.cos((2 * Math.PI * f) / 24));
  const pm = memo("ch:lampPulse", () => new THREE.MeshBasicMaterial({ color: "#ff4a32", toneMapped: false }));
  pm.color.set("#3a2c28").lerp(new THREE.Color("#ff4a32").multiplyScalar(2.4), pulse);
  const gm = memo("ch:lampGreen", () => new THREE.MeshBasicMaterial({ color: "#55ff7a", toneMapped: false }));
  gm.color.set("#25382a").lerp(new THREE.Color("#55ff7a").multiplyScalar(2.2), 1 - alarm);
  return (
    <group position={CON.pos} rotation={[0, CON.yaw, 0]}>
      {parts.map(([n, g]) => <mesh key={n} geometry={g} material={M[n] ?? M.conBody} castShadow receiveShadow layers={NOINK} />)}
      {/* the sloped panel face and its instruments */}
      <group position={[0, 1.02, -0.225]} rotation={[-41 * D2R, 0, 0]}>
        <mesh material={M.panel} position={[0, 0, 0.006]} receiveShadow layers={NOINK}><planeGeometry args={[1.62, 0.52]} /></mesh>
        {SMALL_DIALS.map(([u, v, d], i) => <Dial key={i} pos={[u, v, 0.012]} d={d} v={0.45 + 0.18 * Math.sin(i * 1.7) + (i === 6 ? -0.35 * alarm : 0)} style={i % 2} glow={0.04} />)}
        {Array.from({ length: 12 }, (_, i) => (
          <group key={`t${i}`} position={[-0.7 + i * 0.075, -0.08, 0.012]}>
            <mesh material={M.toggleBase} layers={NOINK}><cylinderGeometry args={[0.014, 0.014, 0.014, 10]} /></mesh>
            <mesh material={M.toggle} layers={NOINK} position={[0, 0.018, 0.022]} rotation={[(i % 3 === 0 ? 0.55 : -0.55) + Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.005, 0.006, 0.05, 6]} /></mesh>
          </group>
        ))}
        {Array.from({ length: 8 }, (_, i) => {
          const red = i < 3, mat = red ? pm : i < 6 ? gm : M.lampW;
          return <mesh key={`l${i}`} material={mat} position={[-0.7 + i * 0.09, -0.2, 0.014]} layers={NOINK}><circleGeometry args={[0.018, 16]} /></mesh>;
        })}
      </group>
      {/* the desk-top chamber-pressure gauge: turned 50 deg toward the console's right end, red needle */}
      <group position={CON_L.gauge} rotation={[0, 90 * D2R, 0]}>
        <mesh material={M.conBody} layers={NOINK} position={[0, -0.01, -0.01]} castShadow receiveShadow><boxGeometry args={[0.3, 0.3, 0.12]} /></mesh>
        <Dial pos={[0, 0, 0.06]} rot={[0, 0, 0]} d={0.24} v={gauge} red glow={0.06} />
      </group>
      {/* the repress lever: an arm from the base pivot to a red knob */}
      <group position={[pv[0], pv[1] + 0.05, pv[2]]} rotation={[armA, 0, 0]}>
        <mesh material={M.arm} layers={NOINK} position={[0, CON_L.leverLen / 2, 0]} castShadow><cylinderGeometry args={[0.012, 0.014, CON_L.leverLen, 10]} /></mesh>
      </group>
      <mesh material={M.knob} layers={NOINK} position={[k[0], k[1] + 0.05, k[2]]} castShadow><sphereGeometry args={[0.035, 16, 12]} /></mesh>
    </group>
  );
};

// ================================================================ air / frost puffs (smooth, deterministic)
const puffMat = (key: string, color: string) => memo(`ch:puff:${key}`, () => new THREE.SpriteMaterial({ map: puffTex(), color, transparent: true, depthWrite: false, opacity: 0 }));
/** one sprite per puff: every puff owns a material (its opacity is written during render) */
const usePuffMats = (n: number, color: string, tag: string) => useMemo(() => Array.from({ length: n }, (_, i) => puffMat(`${tag}${i}`, color).clone()), [n, color, tag]);
/** the air coming back: white vapour pours from two floor vents and fills the chamber. amount 0..1, f = frame */
export const ChamberMist: React.FC<{ f: number; f0: number }> = ({ f, f0 }) => {
  const N = 34;
  const M = usePuffMats(N, "#f2f6fa", "mist");
  const t = f - f0;
  if (t < 0) return null;
  return (
    <>{Array.from({ length: N }, (_, i) => {
      const r = rng(i * 13 + 5), vent = [125, -125, 48, -48][i % 4] * D2R, born = (i / N) * 22 + r() * 4;
      const u = t - born; if (u <= 0) return null;
      const life = clamp01(u / 34), out = 1 - Math.exp(-u / 22);
      const dir = vent + Math.PI + (r() - 0.5) * 1.4;
      const base = onWall(vent, 0.35, CH.Rin - 0.15);
      const p: V3 = [base[0] + Math.sin(dir) * 2.0 * out, 0.35 + (0.2 + r() * 1.5) * out + 0.004 * u, base[2] + Math.cos(dir) * 2.0 * out];
      const s = 0.4 + 1.5 * out + r() * 0.4;
      M[i].opacity = 0.42 * ss(0, 6, u) * (1 - 0.3 * life) * (1 - 0.88 * ss(14, 42, t));   // thins out so his wave stays clear
      M[i].rotation = r() * 6 + u * 0.006 * (r() - 0.5);
      return <sprite key={i} material={M[i]} position={p} scale={[s, s, 1]} layers={NOINK} renderOrder={5} />;
    })}</>
  );
};
/** the frost puff where the hose pops off: a burst of white that expands and fades over ~24 frames */
export const FrostPuff: React.FC<{ at: V3; dir: V3; f: number; f0: number }> = ({ at, dir, f, f0 }) => {
  const N = 10;
  const M = usePuffMats(N, "#eef6ff", "frost");
  const t = f - f0;
  if (t < 0 || t > 48) return null;
  return (
    <>{Array.from({ length: N }, (_, i) => {
      const r = rng(i * 7 + 3), d0 = i * 1.3, u = t - d0; if (u <= 0) return null;
      const out = 1 - Math.exp(-u / 12);
      const sp = 0.18 + 0.2 * r();
      const p: V3 = [at[0] + (dir[0] + (r() - 0.5) * 0.9) * sp * out, at[1] + (dir[1] + (r() - 0.5) * 0.6) * sp * out, at[2] + (dir[2] + (r() - 0.5) * 0.9) * sp * out];
      const s = 0.08 + 0.38 * out;
      M[i].opacity = 0.5 * ss(0, 7, u) * (1 - ss(14, 34, u));       // fades in over 7 frames (no pop-in flicker)
      M[i].rotation = r() * 6;
      return <sprite key={i} material={M[i]} position={p} scale={[s, s, 1]} layers={NOINK} renderOrder={6} />;
    })}</>
  );
};

// ================================================================ the viewport glass
const Glass: React.FC = () => {
  const W = CH.win;
  const m = memo("ch:glass", () => new THREE.MeshStandardMaterial({ color: "#d8ecff", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false }));
  const s = memo("ch:glassStreak", () => new THREE.MeshBasicMaterial({ map: glassTex(), color: new THREE.Color(0.16, 0.17, 0.18), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const p = onWall(W.th, W.y, R - T / 2);
  return (
    <group position={p} rotation={[0, W.th, 0]}>
      <mesh material={m} layers={NOINK} renderOrder={3}><circleGeometry args={[W.r - 0.015, 48]} /></mesh>
      <mesh material={s} layers={NOINK} renderOrder={4} position={[0, 0, 0.004]}><circleGeometry args={[W.r - 0.015, 48]} /></mesh>
    </group>
  );
};

// ================================================================ the whole set + lights
export type ChamberProps = { hall?: boolean; inside?: boolean };
/** the chamber (outside + inside) and, unless hall=false, the test hall around it */
export const ChamberSet: React.FC<ChamberProps> = ({ hall = true }) => (
  <group>
    <Merged build={buildChamber} k="chamber" cast={["bench", "benchTop", "benchLeg", "cart", "rail", "pipe", "deck"]} />
    <InLamps />
    <Glass />
    {hall ? <><Merged build={buildHall} k="hall" cast={["rack", "gasG", "gasW"]} /><HallFloor /></> : null}
  </group>
);
/** a short sagging cable between two points (props) */
export const Cable: React.FC<{ a: V3; b: V3; sag?: number; r?: number; color?: string }> = ({ a, b, sag = 0.2, r = 0.012, color = "#2a2a2a" }) => {
  const g = useMemo(() => cableGeo(a, b, sag, r), [a, b, sag, r]);
  return <mesh geometry={g} material={memo(`ch:cable:${color}`, () => std(color, 0.7))} layers={NOINK} castShadow />;
};

/** lights for shots inside the chamber: warm work lamps (point lights at the cages), a soft key from above-front */
export const ChamberInLights: React.FC<{ target?: V3; keyI?: number }> = ({ target = [CH.man[0], 1.1, CH.man[2]], keyI = 1.5 }) => (
  <>
    <LookRig look="interior" sunWorld={[0.35, 1, 0.6]} target={target} shadowSize={3} keyColor="#ffe8c8" keyI={keyI} sky="#efe4d2" ground="#5a5e58" fillI={0.55} bg="#101214" />
    <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.22} />
    {LAMPS_IN.map((th, i) => <pointLight key={i} position={onWall(th, 2.8, CH.Rin - 0.35)} color="#ffdcae" intensity={3.2} distance={5.5} decay={1.4} />)}
  </>
);
/** lights for the hall shots: high-bay lamps (cool white), the chamber's inside glows through the viewport */
export const HallLights: React.FC<{ target?: V3; keyI?: number }> = ({ target = [-0.6, 1.2, 3.8], keyI = 1.3 }) => (
  <>
    <LookRig look="interior" sunWorld={[0.45, 1, 0.75]} target={target} shadowSize={6} keyColor="#f3f1ea" keyI={keyI} sky="#dfe3e2" ground="#5d5a54" fillI={0.6} bg="#15181a" />
    <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.25} />
    {[[-5, 6], [0, 6], [5, 6], [-5, 10], [5, 10], [0, 10], [-5, -2], [5, -2]].map(([x, z], i) => <pointLight key={i} position={[x, CH.hall.h - 1.0, z]} color="#f0eee6" intensity={10} distance={14} decay={1.3} />)}
    {LAMPS_IN.map((th, i) => <pointLight key={`in${i}`} position={onWall(th, 2.8, CH.Rin - 0.35)} color="#ffdcae" intensity={3.2} distance={5.0} decay={1.4} />)}
  </>
);
export const HallLampTubes: React.FC = () => {
  const L = lampMats(), H = CH.hall;
  const list: V3[] = [];
  for (let z = H.z0 + 2; z < H.z1; z += 4) for (const x of [-5, 0, 5]) list.push([x, H.h - 0.76, z]);
  return <>{list.map((p, i) => <mesh key={i} material={L.tube} position={p} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK}><planeGeometry args={[0.6, 0.6]} /></mesh>)}</>;
};
