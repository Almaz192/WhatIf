// What If 02 "Invisible", hook location (agent A): the main gate of a big arena at dusk. Metres, y up, the plaza at
// y = 0, the facade's front face on z = GATE.fz (the plaza is +z of it, the camera side). A concrete facade with
// ribbed pillars and made-up team banners (two teams: teal / mustard vs coral / navy, stripes and chevrons, no text,
// no logos), a lit concourse behind the open gate, a row of tripod turnstiles in the opening, a STAFF ONLY service
// door (the only text, painted on the door) that swings in to a lit service corridor, a canopy with an LED ribbon
// that chases (alive), floodlight masts above, lampposts on the plaza. Every light has a lamp: the low sun in the
// sky HDRI, the concourse ceiling panels, the corridor tubes, the lamppost heads, the floodlight banks.
// Static geometry is built once (memo), merged per material; the door angle, the turnstile rotors and the LED chase
// are props (render-safe: set during render).
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { HDRI } from "../../engine/assets";
import { useTex } from "../textures";
import { triMaterial } from "../macro";
import { memo } from "../util";

type V3 = [number, number, number];
export const GATE = {
  fz: -12,                                   // facade front face
  open: { x0: -4.6, x1: 4.6, h: 5.2 },       // the main gate opening
  conc: { x0: -10, x1: 6.6, z0: -26 },       // concourse behind the gate (the service corridor runs to its right)
  turn: [-3.45, -1.15, 1.15, 3.45],          // turnstile cabinet x (cabinets run along z, arms to +x)
  turnZ: -11.0,                              // turnstile centre z (just outside the opening)
  door: { x: 9.2, w: 1.05, h: 2.15 },        // STAFF ONLY door: hinge on its LEFT edge (x - w/2), opens inward (-z)
  corr: { x0: 7.3, x1: 11.1, z0: -40, h: 2.8 }, // service corridor behind the door, running along -z
  sun: [-0.72, 0.26, 0.62] as V3,            // toward the low sun (in front of the facade, to the left)
};
export const DOOR_HINGE: V3 = [GATE.door.x - GATE.door.w / 2, 0, GATE.fz - 0.06];

type Parts = Record<string, THREE.BufferGeometry[]>;
const addG = (P: Parts, k: string, g: THREE.BufferGeometry) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(n.attributes)) if (a !== "position" && a !== "normal" && a !== "uv") n.deleteAttribute(a);
  if (!n.attributes.uv) n.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((n.attributes.position.count) * 2), 2));
  (P[k] ??= []).push(n);
};
const box = (P: Parts, k: string, x: [number, number], y: [number, number], z: [number, number], rotY = 0) => {
  const g = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]);
  if (rotY) g.rotateY(rotY);
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  addG(P, k, g);
};
const cyl = (P: Parts, k: string, p: V3, r0: number, r1: number, h: number, rot: V3 = [0, 0, 0], seg = 12) => {
  const g = new THREE.CylinderGeometry(r1, r0, h, seg);
  g.translate(0, h / 2, 0);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], "YXZ")));
  g.translate(...p);
  addG(P, k, g);
};
const mergeAll = (P: Parts) => Object.fromEntries(Object.entries(P).map(([k, gs]) => [k, mergeGeometries(gs, false)!])) as Record<string, THREE.BufferGeometry>;

const flat = (c: string, rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
const glow = (c: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: true });

// ---------------------------------------------------------------- canvas art (banners, the door sign)
function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  return memo(`gateTex:${key}`, () => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d")!;
    draw(g);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  });
}
const TEAM = { a: ["#1f8a86", "#f2b33d", "#f7efdc"], b: ["#e0603e", "#22305a", "#f7efdc"] };
/** a vertical team banner: bold stripes, a chevron and a ring (abstract ball), no text */
const bannerTex = (team: "a" | "b", v: number) => canvasTex(`banner${team}${v}`, 256, 1024, (g) => {
  const [c0, c1, c2] = TEAM[team];
  g.fillStyle = c0; g.fillRect(0, 0, 256, 1024);
  g.fillStyle = c1;
  if (v === 0) { g.fillRect(0, 120, 256, 56); g.fillRect(0, 860, 256, 56); }
  else { g.fillRect(36, 0, 40, 1024); g.fillRect(180, 0, 40, 1024); }
  g.beginPath(); g.moveTo(0, 520); g.lineTo(128, 640); g.lineTo(256, 520); g.lineTo(256, 600); g.lineTo(128, 720); g.lineTo(0, 600); g.closePath(); g.fill();
  g.strokeStyle = c2; g.lineWidth = 22;
  g.beginPath(); g.arc(128, 360, 72, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(56, 360); g.lineTo(200, 360); g.moveTo(128, 288); g.lineTo(128, 432); g.stroke();
  g.fillStyle = "rgba(0,0,0,0.12)"; for (let y = 0; y < 1024; y += 8) g.fillRect(0, y, 256, 2);   // fabric weave
});
/** the lit window band of the upper concourse: mullions, warm panes, a few people silhouettes, no text */
const windowTex = () => canvasTex("gateWindows", 1024, 256, (g) => {
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, "#f7d9a4"); grd.addColorStop(1, "#ffefcf");
  g.fillStyle = grd; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = "rgba(90,60,40,0.55)";
  for (let i = 0; i < 26; i++) { const x = (i * 211) % 1000, h = 70 + (i * 37) % 30; g.beginPath(); g.ellipse(x + 10, 256 - h, 9, 11, 0, 0, Math.PI * 2); g.fill(); g.fillRect(x, 256 - h + 8, 20, h); }
  g.fillStyle = "#2a2f33";
  for (let x = 0; x <= 1024; x += 64) g.fillRect(x - 3, 0, 6, 256);
  g.fillRect(0, 0, 1024, 8); g.fillRect(0, 122, 1024, 6); g.fillRect(0, 248, 1024, 8);
});
/** concourse back wall: a two-team mural (diagonal split, a big abstract ball), no text */
const muralTex = () => canvasTex("gateMural", 1024, 512, (g) => {
  g.fillStyle = TEAM.a[0]; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = TEAM.b[0]; g.beginPath(); g.moveTo(560, 0); g.lineTo(1024, 0); g.lineTo(1024, 512); g.lineTo(380, 512); g.closePath(); g.fill();
  g.fillStyle = TEAM.a[1]; g.beginPath(); g.moveTo(500, 0); g.lineTo(540, 0); g.lineTo(360, 512); g.lineTo(320, 512); g.closePath(); g.fill();
  g.fillStyle = TEAM.b[1]; g.beginPath(); g.moveTo(580, 0); g.lineTo(620, 0); g.lineTo(440, 512); g.lineTo(400, 512); g.closePath(); g.fill();
  g.strokeStyle = "#f7efdc"; g.lineWidth = 26;
  g.beginPath(); g.arc(470, 256, 150, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(320, 256); g.lineTo(620, 256); g.moveTo(470, 106); g.lineTo(470, 406); g.stroke();
  g.beginPath(); g.arc(300, 256, 130, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(640, 256, 130, Math.PI - 0.9, Math.PI + 0.9); g.stroke();
});
/** far city facades: rows of windows, some lit warm */
const cityTex = () => canvasTex("gateCity", 256, 256, (g) => {
  g.fillStyle = "#3a3c42"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
    const lit = ((x * 7 + y * 13) % 5) < 2;
    g.fillStyle = lit ? "#ffd99a" : "#5b6270"; g.fillRect(x * 32 + 6, y * 16 + 4, 20, 9);
  }
});
const doorTex = () => canvasTex("staffDoor", 512, 1024, (g) => {
  g.fillStyle = "#5d6f74"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},0.035)`; g.fillRect((i * 97) % 512, (i * 173) % 1024, 3 + (i % 5), 2); }
  g.fillStyle = "#f2c230"; g.fillRect(56, 300, 400, 150);
  g.fillStyle = "#1b1b1b"; g.font = "900 70px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("STAFF", 256, 345); g.fillText("ONLY", 256, 412);
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 1000, 512, 24);
});

// ---------------------------------------------------------------- the static set
function buildStatic(tex: Record<string, THREE.Texture>) {
  const P: Parts = {};
  const { fz, open, conc, corr, door } = GATE;
  // facade wall with the gate opening and the door opening
  const W0 = -60, W1 = 60, H = 13, WT = 0.4;
  box(P, "wall", [W0, open.x0], [0, H], [fz - WT, fz]);
  box(P, "wall", [open.x1, door.x - door.w / 2 - 0.08], [0, H], [fz - WT, fz]);
  box(P, "wall", [door.x + door.w / 2 + 0.08, W1], [0, H], [fz - WT, fz]);
  box(P, "wall", [door.x - door.w / 2 - 0.08, door.x + door.w / 2 + 0.08], [door.h + 0.06, H], [fz - WT, fz]);
  box(P, "wall", [open.x0, open.x1], [open.h, H], [fz - WT, fz]);
  // ribbed pillars (skip the gate and the door), a plinth, a cornice
  for (let x = W0 + 3; x <= W1; x += 6.2) {
    if (x > open.x0 - 0.8 && x < open.x1 + 0.8) continue;
    if (Math.abs(x - door.x) < 1.4) continue;
    box(P, "pillar", [x - 0.55, x + 0.55], [0, H + 1.2], [fz, fz + 0.75]);
  }
  box(P, "pillar", [open.x0 - 0.9, open.x0], [0, H + 1.2], [fz, fz + 0.9]);
  box(P, "pillar", [open.x1, open.x1 + 0.9], [0, H + 1.2], [fz, fz + 0.9]);
  box(P, "plinth", [W0, open.x0 - 0.9], [0, 0.45], [fz, fz + 0.12]);
  box(P, "plinth", [open.x1 + 0.9, door.x - door.w / 2 - 0.08], [0, 0.45], [fz, fz + 0.12]);
  box(P, "plinth", [door.x + door.w / 2 + 0.08, W1], [0, 0.45], [fz, fz + 0.12]);
  box(P, "canopy", [W0, W1], [H + 1.2, H + 2.4], [fz - 2, fz + 2.6]);
  box(P, "dark", [W0, W1], [H + 0.9, H + 1.2], [fz + 2.3, fz + 2.6]);         // LED ribbon housing
  box(P, "upper", [W0, W1], [H + 2.4, H + 9], [fz - 8, fz - 4], 0);            // upper tier wall, set back
  box(P, "canopy", [W0, W1], [H + 9, H + 9.8], [fz - 12, fz - 2.5]);           // roof lip
  // gate: steel frame and a lintel band (team stripes go on it as a banner)
  box(P, "steel", [open.x0 - 0.1, open.x1 + 0.1], [open.h - 0.35, open.h], [fz + 0.05, fz + 0.25]);
  // window band of the upper concourse (between the pillars, over the gate)
  box(P, "sill", [-32, 32], [6.2, 6.45], [fz, fz + 0.35]);
  box(P, "sill", [-32, 32], [11.55, 11.8], [fz, fz + 0.35]);
  // concourse: floor, back wall, side walls, ceiling, columns, a food kiosk counter, far stairs
  box(P, "floorIn", [conc.x0, conc.x1], [-0.05, 0], [conc.z0, fz]);
  box(P, "backWall", [conc.x0, conc.x1], [0, open.h + 0.6], [conc.z0 - 0.3, conc.z0]);
  box(P, "wallIn", [conc.x0 - 0.3, conc.x0], [0, open.h + 0.6], [conc.z0, fz - WT]);
  box(P, "wallIn", [conc.x1, conc.x1 + 0.3], [0, open.h + 0.6], [conc.z0, fz - WT]);
  box(P, "ceilIn", [conc.x0, conc.x1], [open.h + 0.6, open.h + 0.9], [conc.z0, fz - WT]);
  for (const x of [-6, 4.2]) for (const z of [-17, -22]) box(P, "pillar", [x - 0.35, x + 0.35], [0, open.h + 0.6], [z - 0.35, z + 0.35]);
  box(P, "kiosk", [-8.5, -3.5], [0, 1.1], [conc.z0 + 0.2, conc.z0 + 1.2]);
  box(P, "kioskTop", [-8.6, -3.4], [1.1, 1.16], [conc.z0 + 0.1, conc.z0 + 1.3]);
  for (let i = 0; i < 8; i++) box(P, "stairs", [0.8, 5.6], [i * 0.18, (i + 1) * 0.18], [conc.z0 + 0.1 + (7 - i) * 0.3, conc.z0 + 0.4 + (7 - i) * 0.3]);
  // ceiling light panels (lamps of the concourse)
  for (const x of [-6.5, -1.5, 3.3]) for (const z of [-14.5, -19, -23.5]) box(P, "panel", [x - 1.1, x + 1.1], [open.h + 0.56, open.h + 0.6], [z - 0.35, z + 0.35]);
  // service corridor behind the door: floor, walls, ceiling, light tubes, a far door
  box(P, "floorSvc", [corr.x0, corr.x1], [-0.05, 0], [corr.z0, fz - 0.06]);
  box(P, "wallSvc", [corr.x0 - 0.2, corr.x0], [0, corr.h], [corr.z0, fz - WT]);
  box(P, "wallSvc", [corr.x1, corr.x1 + 0.2], [0, corr.h], [corr.z0, fz - WT]);
  box(P, "wallSvc", [corr.x0, corr.x1], [0, corr.h], [corr.z0 - 0.2, corr.z0]);
  box(P, "ceilSvc", [corr.x0 - 0.2, corr.x1 + 0.2], [corr.h, corr.h + 0.2], [corr.z0 - 0.2, fz - WT]);
  // the corridor's end wall around the door (painted, inside)
  box(P, "wallSvc", [corr.x0, door.x - door.w / 2 - 0.08], [0, corr.h], [fz - WT - 0.03, fz - WT]);
  box(P, "wallSvc", [door.x + door.w / 2 + 0.08, corr.x1], [0, corr.h], [fz - WT - 0.03, fz - WT]);
  box(P, "wallSvc", [door.x - door.w / 2 - 0.08, door.x + door.w / 2 + 0.08], [door.h + 0.06, corr.h], [fz - WT - 0.03, fz - WT]);
  box(P, "steel", [door.x - door.w / 2 - 0.1, door.x + door.w / 2 + 0.1], [door.h + 0.06, door.h + 0.12], [fz - WT - 0.06, fz - WT]);
  box(P, "stripe", [corr.x0, corr.x0 + 0.02], [1.0, 1.12], [corr.z0, fz - WT]);
  box(P, "stripe", [corr.x1 - 0.02, corr.x1], [1.0, 1.12], [corr.z0, fz - WT]);
  for (let z = fz - 2.5; z > corr.z0 + 1; z -= 4.2) box(P, "tube", [(corr.x0 + corr.x1) / 2 - 0.08, (corr.x0 + corr.x1) / 2 + 0.08], [corr.h - 0.06, corr.h - 0.01], [z - 0.7, z + 0.7]);
  box(P, "farDoor", [corr.x0 + 0.6, corr.x1 - 0.6], [0, 2.2], [corr.z0, corr.z0 + 0.03]);
  box(P, "arenaGlow", [corr.x0 + 0.68, corr.x1 - 0.68], [0.04, 2.1], [corr.z0 + 0.03, corr.z0 + 0.04]);
  // door frame
  box(P, "steel", [door.x - door.w / 2 - 0.08, door.x - door.w / 2], [0, door.h + 0.06], [fz - 0.1, fz + 0.06]);
  box(P, "steel", [door.x + door.w / 2, door.x + door.w / 2 + 0.08], [0, door.h + 0.06], [fz - 0.1, fz + 0.06]);
  box(P, "steel", [door.x - door.w / 2 - 0.08, door.x + door.w / 2 + 0.08], [door.h, door.h + 0.06], [fz - 0.1, fz + 0.06]);
  box(P, "lampSvc", [door.x - 0.15, door.x + 0.15], [door.h + 0.25, door.h + 0.37], [fz, fz + 0.14]);   // little lamp over the door
  // turnstile cabinets (steel), lane dividers
  for (const x of GATE.turn) {
    box(P, "cab", [x - 0.15, x + 0.15], [0, 1.0], [GATE.turnZ - 0.6, GATE.turnZ + 0.6]);
    box(P, "dark", [x - 0.16, x + 0.16], [0.98, 1.04], [GATE.turnZ - 0.62, GATE.turnZ + 0.62]);
    box(P, "reader", [x - 0.11, x + 0.11], [1.04, 1.1], [GATE.turnZ + 0.28, GATE.turnZ + 0.52]);
  }
  // floodlight masts behind the stadium
  for (const x of [-34, 30]) {
    cyl(P, "mast", [x, 0, -48], 0.9, 0.45, 46);
    box(P, "mast", [x - 4.2, x + 4.2], [44, 49.6], [-48.6, -47.9]);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) box(P, "flood", [x - 3.7 + i * 1.95, x - 2.3 + i * 1.95], [44.5 + j * 1.75, 45.9 + j * 1.75], [-47.9, -47.7]);
  }
  // lampposts on the plaza
  for (const [x, z] of [[-9.5, -3.5], [6.5, -2.5], [-20, 2]] as [number, number][]) {
    cyl(P, "pole", [x, 0, z], 0.11, 0.07, 6.2, [0, 0, 0], 10);
    box(P, "pole", [x - 0.06, x + 0.06], [6.05, 6.15], [z - 0.05, z + 0.9]);
    box(P, "lampHead", [x - 0.22, x + 0.22], [5.86, 6.06], [z + 0.6, z + 1.2]);
  }
  // bollards and a barrier rail in front of the turnstiles (the queue lanes)
  for (let x = -14; x <= 15; x += 2.4) if (x < open.x0 - 1 || x > open.x1 + 1) cyl(P, "steel", [x, 0, fz + 3.2], 0.1, 0.1, 0.9, [0, 0, 0], 10);
  box(P, "steel", [-5.5, -4.9], [0, 1.05], [fz + 0.2, fz + 0.3]);
  // the city across the plaza (seen through the door, behind the hero): blocks, a parking deck, trees
  for (let i = 0; i < 16; i++) {
    const x = -70 + i * 9.5 + ((i * 37) % 5), h = 8 + ((i * 53) % 17), d = 8 + ((i * 29) % 6), z = 46 + ((i * 41) % 14);
    box(P, i % 3 === 0 ? "cityB" : "cityA", [x - 4, x + 4], [0, h], [z, z + d]);
    box(P, "cityWin", [x - 3.6, x + 3.6], [1.5, h - 1], [z - 0.02, z]);
  }
  box(P, "deck", [-14, 22], [0, 7], [30, 36]);
  for (let y = 1.2; y < 7; y += 2.2) box(P, "dark", [-13.6, 21.6], [y, y + 1.2], [29.97, 30]);
  for (let i = 0; i < 12; i++) { const x = -28 + i * 5.3, z = 24 + (i % 3); cyl(P, "trunk", [x, 0, z], 0.16, 0.12, 2.2); addG(P, "crown", new THREE.IcosahedronGeometry(1.6 + (i % 3) * 0.3, 1).translate(x, 3.4, z)); }
  // plaza ground (big)
  const gnd = new THREE.PlaneGeometry(260, 200, 1, 1);
  gnd.rotateX(-Math.PI / 2); gnd.translate(0, 0, 80 + fz);
  addG(P, "ground", gnd);

  const G = mergeAll(P);
  const tri = (diff: string, nor: string, tile: number, tint: string, rough: number, key: string) => triMaterial({ diff: tex[diff], nor: tex[nor], tile, normalScale: 0.8, rough, tint, key });
  const M: Record<string, THREE.Material> = {
    wall: tri("granular.diff", "granular.nor", 2.4, "#b9b2a6", 0.95, "gateWall"),
    pillar: tri("granular.diff", "granular.nor", 2.4, "#d2cbbf", 0.95, "gatePillar"),
    upper: tri("granular.diff", "granular.nor", 3.0, "#8d8a86", 0.95, "gateUpper"),
    canopy: flat("#e7e2d8", 0.7),
    plinth: flat("#6b655c", 0.9),
    ground: tri("concrete.diff", "concrete.nor", 4.5, "#a39d95", 0.9, "gatePlaza"),
    steel: flat("#8d9599", 0.4, 0.75), cab: flat("#b8c0c4", 0.35, 0.8), reader: flat("#1d2326", 0.3, 0.2), dark: flat("#1a1c1e", 0.6),
    floorIn: tri("concrete.diff", "concrete.nor", 3.0, "#9a8f80", 0.5, "gateFloorIn"),
    backWall: flat("#c9b79a", 0.85), wallIn: flat("#d8cdbb", 0.85), ceilIn: flat("#3b3836", 0.9), kiosk: flat("#1f8a86", 0.6), kioskTop: flat("#f2b33d", 0.5),
    stairs: flat("#8f8a82", 0.9),
    panel: glow("#fff1d6", 3.2), tube: glow("#f4fbff", 3.4), lampHead: glow("#ffd9a0", 4.5), lampSvc: glow("#fff3dc", 3.5), flood: glow("#fffaf0", 6.5),
    floorSvc: flat("#6d7173", 0.55), wallSvc: flat("#d9dcd6", 0.85), ceilSvc: flat("#c9ccc8", 0.9), stripe: flat("#f2c230", 0.6),
    farDoor: flat("#4a5458", 0.5, 0.4), arenaGlow: glow("#ffe7b8", 2.2), sill: flat("#e7e2d8", 0.7),
    mast: flat("#7c8286", 0.6, 0.5), pole: flat("#2e3338", 0.5, 0.6),
    cityA: flat("#8b8276", 0.9), cityB: flat("#6f7883", 0.9), deck: flat("#a49d92", 0.9), trunk: flat("#4a3a2e", 0.9), crown: flat("#3e5a2c", 0.95),
    cityWin: new THREE.MeshBasicMaterial({ map: cityTex(), color: new THREE.Color(1.3, 1.2, 1.05) }),
  };
  const objs: THREE.Object3D[] = [];
  for (const [k, g] of Object.entries(G)) {
    const m = new THREE.Mesh(g, M[k] ?? flat("#ff00ff"));
    const lamp = M[k] instanceof THREE.MeshBasicMaterial;
    m.castShadow = !lamp && !["ground", "floorIn", "floorSvc", "ceilSvc", "ceilIn"].includes(k); m.receiveShadow = !lamp;
    m.frustumCulled = false;
    objs.push(m);
  }
  // team banners on the pillars (two teams alternate), and one wide band over the gate
  let bi = 0;
  for (let x = -60 + 3; x <= 60; x += 6.2) {
    if (x > GATE.open.x0 - 0.8 && x < GATE.open.x1 + 0.8) continue;
    if (Math.abs(x - GATE.door.x) < 1.4) continue;
    const team = bi % 2 ? "b" : "a";
    const mat = new THREE.MeshStandardMaterial({ map: bannerTex(team, Math.floor(bi / 2) % 2), roughness: 0.9 });
    const g = new THREE.PlaneGeometry(1.5, 5.6, 1, 8);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.04 * Math.sin(pos.getY(i) * 1.7 + bi));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, 8.6, GATE.fz + 0.8);
    m.castShadow = true; m.receiveShadow = true;
    objs.push(m);
    bi++;
  }
  // the window band (lit panes) and the concourse mural
  const win = new THREE.Mesh(new THREE.PlaneGeometry(64, 5.1), new THREE.MeshBasicMaterial({ map: windowTex(), color: new THREE.Color(1.5, 1.4, 1.25) }));
  win.position.set(0, 8.9, GATE.fz + 0.02);
  (win.material as THREE.MeshBasicMaterial).map!.wrapS = THREE.RepeatWrapping; (win.material as THREE.MeshBasicMaterial).map!.repeat.set(4, 1);
  objs.push(win);
  const mural = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 4.6), new THREE.MeshStandardMaterial({ map: muralTex(), roughness: 0.8 }));
  mural.position.set(-1.7, 2.9, GATE.conc.z0 + 0.02); mural.receiveShadow = true;
  objs.push(mural);
  return objs;
}

/** turnstile rotor: a hub and three arms (one horizontal across the lane), spun by `a` (radians) */
const Rotor: React.FC<{ x: number; a: number; mat: THREE.Material }> = ({ x, a, mat }) => {
  const arm = memo("gateArm", () => new THREE.CylinderGeometry(0.022, 0.022, 0.5, 8).translate(0, 0.25, 0));
  const hub = memo("gateHub", () => new THREE.CylinderGeometry(0.07, 0.07, 0.08, 14));
  return (
    <group position={[x + 0.16, 0.92, GATE.turnZ + 0.2]} rotation={[0, 0, 0]}>
      <group rotation={[0, 0, -Math.PI / 2]}>
        <group rotation={[0, a, 0]}>
          {/* tripod: the axis leans 45 deg, so one arm is level across the lane at a time */}
          <group rotation={[0, 0, Math.PI / 4]}>
            <mesh geometry={hub} material={mat} castShadow />
            {[0, 1, 2].map((i) => (
              <group key={i} rotation={[0, (i * 2 * Math.PI) / 3, 0]}><mesh geometry={arm} material={mat} rotation={[Math.PI / 2 - Math.PI / 4, 0, 0]} castShadow /></group>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
};

/** the STAFF ONLY door leaf, hinged on its left edge, `open` 0..1 (swings inward, away from the plaza) */
const DoorLeaf: React.FC<{ open: number }> = ({ open }) => {
  const mats = useMemo(() => ({
    leaf: new THREE.MeshStandardMaterial({ map: doorTex(), roughness: 0.55, metalness: 0.35 }),
    edge: new THREE.MeshStandardMaterial({ color: "#4f5f63", roughness: 0.55, metalness: 0.35 }),
    bar: new THREE.MeshStandardMaterial({ color: "#c9cfd2", roughness: 0.3, metalness: 0.85 }),
  }), []);
  const { w, h } = GATE.door;
  const geo = memo("gateDoorLeaf", () => new THREE.BoxGeometry(w - 0.02, h - 0.02, 0.05));
  const plate = memo("gateDoorPlate", () => new THREE.BoxGeometry(0.1, 0.3, 0.012));
  return (
    <group position={DOOR_HINGE} rotation={[0, -open * 1.75, 0]}>
      <mesh geometry={geo} material={[mats.edge, mats.edge, mats.edge, mats.edge, mats.leaf, mats.leaf]} position={[w / 2, h / 2, 0]} castShadow receiveShadow />
      <mesh geometry={plate} material={mats.bar} position={[w - 0.16, 1.12, 0.031]} castShadow />
      <mesh geometry={plate} material={mats.bar} position={[w - 0.16, 1.12, -0.031]} castShadow />
    </group>
  );
};

export type StadiumGateProps = {
  f: number;                 // frame (LED chase, flags)
  door?: number;             // STAFF ONLY door 0 shut .. 1 wide open
  rotors?: number[];         // turnstile rotor angles (radians), one per cabinet
  sky?: boolean;             // the sunset sky HDRI (default true)
};
/** the whole gate set (world layer: shots use ink: false) */
export const StadiumGate: React.FC<StadiumGateProps> = ({ f, door = 0, rotors = [0, 0, 0, 0], sky = true }) => {
  const tex = useTex(["granular.diff", "granular.nor", "concrete.diff", "concrete.nor"]);
  const objs = useMemo(() => (tex ? buildStatic(tex) : []), [tex]);
  const ledMat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 } },
    vertexShader: "varying vec3 vP; void main(){ vP = (modelMatrix*vec4(position,1.0)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.0); }",
    fragmentShader: `uniform float uT; varying vec3 vP;
      void main(){ float u = vP.x * 0.35 - uT * 2.2; float band = step(0.5, fract(u / 6.0));
        vec3 a = vec3(0.12, 1.6, 1.5), b = vec3(2.2, 1.2, 0.18);
        float dots = smoothstep(0.35, 0.15, length(fract(vec2(vP.x * 6.0, (vP.y - 14.05) * 6.0)) - 0.5));
        gl_FragColor = vec4(mix(a, b, band) * (0.25 + 0.75 * dots), 1.0); }`,
  }), []);
  ledMat.uniforms.uT.value = f / 30;
  const ledGeo = memo("gateLed", () => new THREE.PlaneGeometry(120, 0.26).translate(0, GATE.fz < 0 ? 14.05 : 14.05, 0));
  const rotorMat = memo("gateRotorMat", () => new THREE.MeshStandardMaterial({ color: "#d9dfe2", roughness: 0.25, metalness: 0.9 }));
  return (
    <>
      {sky ? <HDRI path="world/hdri/belfast_sunset_puresky_2k.hdr" background intensity={0.55} rotation={200} /> : null}
      {objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}
      <mesh geometry={ledGeo} material={ledMat} position={[0, 0, GATE.fz + 2.62]} />
      {GATE.turn.map((x, i) => <Rotor key={i} x={x} a={rotors[i] ?? 0} mat={rotorMat} />)}
      <DoorLeaf open={door} />
      {/* lamps that light the world: concourse glow through the gate, the service corridor, the plaza lamps */}
      <pointLight position={[0, 4.6, -16]} color="#ffd9a8" intensity={120} distance={30} decay={2} />
      <pointLight position={[0, 3.2, -11.5]} color="#ffe2b8" intensity={30} distance={14} decay={2} />
      <pointLight position={[9.25, 2.4, -16]} color="#eef6ff" intensity={18} distance={12} decay={2} />
      <pointLight position={[GATE.door.x, GATE.door.h + 0.2, GATE.fz + 0.4]} color="#fff0d8" intensity={6} distance={6} decay={2} />
      <pointLight position={[-9.5, 5.7, -2.6]} color="#ffcf8a" intensity={40} distance={18} decay={2} />
      <pointLight position={[6.5, 5.7, -1.6]} color="#ffcf8a" intensity={40} distance={18} decay={2} />
    </>
  );
};
