// What If 09 "Bitcoin USB" (agent D), s13 (1653-1798): 2016, the theft. <VaultSceneD f> = the finished vault (a thick round door standing open,
// stepped rims, bolts, a spoked wheel; plated wall, pipes, keypad, a turning red lamp; a warm room of deposit boxes and heaps of "B" coins; the
// coins join into a river that flies at the lens). <HackerSceneD f> = the close-up: a cloth hood built as one shaped mesh, two drawn hands, the
// clean stick, the coin river winding down into the plug; the same vault out of focus behind him.
// Metres, y up. The vault wall is the plane z = WZ, the opening's centre is C. Pure functions of the frame; geometry is built once (memo).
import React, { useContext, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { HDRI } from "../../engine/assets";
import { StageCtx } from "../../engine/context";
import { NOINK } from "../../engine/ink";
import { untone } from "../../engine/tone";
import { printScreen } from "../../cast/You";
import { INK, lumpy, makeHull, makeToon, mixHex, sblob, setHull, setToon, smoothNormals } from "../../cast/toon";
import { HACKER } from "../../videos/usb/cast";
import { W } from "../../videos/usb/timeline";
import { Parts, add, box, canvasTex, cyl, mergeAll, rbox, std } from "../ten/motelKit";
import { memo } from "../util";
import { coinMats } from "./coinB";
import { Backdrop, Inst, V3, clamp01, gl5, lerp, rng, setInst, setInstColor, ss } from "./kitB";
import { USB, UsbStick } from "./usbStick";

export const D13 = { from: 1653, cut: 1718, to: 1798 };
export const WZ = -3.6;                           // the front of the wall
export const C: V3 = [0, 1.55, WZ];               // the centre of the round opening
const R = 1.2;                                    // its inner radius
const IN = { x: 1.55, y0: 0.2, y1: 3.1, z0: WZ - 3.7, z1: WZ - 0.62 };   // the room behind the door
const TAU = Math.PI * 2;

// ================================================================ small geometry helpers
/** a hard-edged turned part: every [radius, z] segment is its own band, so the steps stay crisp (axis = z) */
const turned = (pts: [number, number][], seg = 96) => {
  const gs: THREE.BufferGeometry[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const g = new THREE.LatheGeometry([new THREE.Vector2(Math.max(1e-4, pts[i][0]), pts[i][1]), new THREE.Vector2(Math.max(1e-4, pts[i + 1][0]), pts[i + 1][1])], seg);
    g.rotateX(Math.PI / 2); gs.push(g);
  }
  return gs;
};
/** a lower-poly coin for the heaps and the river (the same three groups as coinGeo: rim, top, bottom) */
const coinLo = () => memo("usbD:coinLo", () => {
  const T = 0.1, r = 0.5;
  const side = new THREE.CylinderGeometry(r, r, T, 24, 1, true);
  const top = new THREE.CircleGeometry(r * 0.985, 24); top.rotateX(-Math.PI / 2); top.translate(0, T / 2 + 0.001, 0);
  const bot = new THREE.CircleGeometry(r * 0.985, 24); bot.rotateX(Math.PI / 2); bot.translate(0, -T / 2 - 0.001, 0);
  return mergeGeometries([side, top, bot], true)!;
});
/** the shared coin face, a little more matte and warmer inside, so the gold stays gold in the shade and never burns to white */
const goldMats = () => memo("usbD:gold", () => {
  const c = coinMats(), own = (m: THREE.MeshStandardMaterial, k: number) => { const q = m.clone(); q.roughness = 0.42; q.metalness = 0.4; q.emissive.set("#9c5c0c"); q.emissiveIntensity = k; return q; };
  const face = own(c.face, 0.55), rim = own(c.rim, 0.42); return [rim, face, face] as THREE.Material[];
});
const CD = 0.13;                                  // coin diameter

// ================================================================ textures + materials
const brushed = () => canvasTex("usbDBrushed", 512, 512, (g) => {
  const r = rng(41); g.fillStyle = "#e6e9ee"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(60,70,90,${0.03 + 0.05 * r()})` : `rgba(255,255,255,${0.04 + 0.08 * r()})`; g.fillRect(r() * 512 - 100, r() * 512, 120 + r() * 300, 1 + r() * 3); }
}, [0.6, 0.6]);
const tiles = () => canvasTex("usbDTiles", 1024, 1024, (g) => {
  const r = rng(9);
  g.fillStyle = "#20263a"; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
    const v = r() * 12, dk = (x + y) % 2 ? 0 : 16;
    g.fillStyle = `rgb(${58 + v - dk},${68 + v - dk},${96 + v - dk})`; g.beginPath(); g.roundRect(x * 512 + 9, y * 512 + 9, 494, 494, 14); g.fill();
    for (let k = 0; k < 24; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "20,26,44" : "150,165,205"},${0.03 + 0.04 * r()})`; g.beginPath(); g.ellipse(x * 512 + 60 + r() * 390, y * 512 + 60 + r() * 390, 20 + r() * 60, 10 + r() * 30, r() * 3, 0, 7); g.fill(); }
  }
}, [1 / 1.6, 1 / 1.6]);
const boxFront = () => canvasTex("usbDBox", 384, 256, (g) => {
  g.fillStyle = "#c9a262"; g.fillRect(0, 0, 384, 256);
  g.strokeStyle = "#7d5a28"; g.lineWidth = 12; g.beginPath(); g.roundRect(20, 20, 344, 216, 16); g.stroke();
  g.strokeStyle = "#f2d596"; g.lineWidth = 5; g.beginPath(); g.roundRect(29, 29, 326, 198, 12); g.stroke();
  g.fillStyle = "#f6e6bd"; g.beginPath(); g.roundRect(122, 48, 140, 56, 8); g.fill(); g.strokeStyle = "#6d4b1e"; g.lineWidth = 5; g.stroke();
  g.fillStyle = "#4b3216"; for (const x of [140, 168, 196, 224]) g.fillRect(x, 62, 20, 28);
  g.fillStyle = "#f6e6bd"; for (const x of [146, 175, 202, 231]) g.fillRect(x, 70, 8, 12);
  for (const x of [112, 272]) { g.fillStyle = "#6d4b1e"; g.beginPath(); g.arc(x, 165, 30, 0, 7); g.fill(); g.fillStyle = "#e8c67e"; g.beginPath(); g.arc(x, 165, 22, 0, 7); g.fill(); g.fillStyle = "#2a1a0a"; g.beginPath(); g.arc(x, 159, 8, 0, 7); g.fill(); g.fillRect(x - 4, 160, 8, 20); }
});
const hazard = () => canvasTex("usbDHazard", 256, 64, (g) => {
  g.fillStyle = "#e8b02c"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#1d2030";
  for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(i * 64, 64); g.lineTo(i * 64 + 32, 64); g.lineTo(i * 64 + 64, 0); g.lineTo(i * 64 + 32, 0); g.closePath(); g.fill(); }
}, [1 / 0.45, 1 / 0.16]);
const glowTex = () => canvasTex("usbDGlow", 256, 256, (g) => {
  const a = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  a.addColorStop(0, "rgba(255,255,255,1)"); a.addColorStop(0.25, "rgba(255,255,255,0.55)"); a.addColorStop(0.6, "rgba(255,255,255,0.12)"); a.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = "#000"; g.fillRect(0, 0, 256, 256); g.fillStyle = a; g.fillRect(0, 0, 256, 256);
});
const addMat = (color: string, k: number) => new THREE.MeshBasicMaterial({ map: glowTex(), color: new THREE.Color(color).multiplyScalar(k), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false });

const M = () => memo("usbD:mats", () => {
  const ds = { side: THREE.DoubleSide } as const;
  const gl = (c: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
  return {
    panel: std("#4d5f8c", 0.62, 0.25, { map: brushed() }), panel2: std("#41527c", 0.66, 0.25, { map: brushed() }), gap: std("#161c2e", 0.9),
    plate: std("#6a7ba6", 0.5, 0.35, { map: brushed() }),
    steel: std("#b9c4d8", 0.3, 0.75, { map: brushed(), ...ds }), steelD: std("#6d7a96", 0.38, 0.7, { map: brushed(), ...ds }), dark: std("#2b3450", 0.5, 0.5, ds),
    brass: std("#e2a63a", 0.32, 0.75, { emissive: new THREE.Color("#6a3e08"), emissiveIntensity: 0.35, ...ds }),
    rivet: std("#a5b2cc", 0.32, 0.7), tunnel: std("#c79a52", 0.42, 0.6, { map: brushed(), ...ds }),
    pipeA: std("#3f7f94", 0.4, 0.4), pipeB: std("#b3603a", 0.4, 0.5), pipeC: std("#8d9ab8", 0.35, 0.6), cable: std("#1b2136", 0.7), cableR: std("#a83a34", 0.6),
    floor: std("#ffffff", 0.26, 0.15, { map: tiles(), transparent: true, opacity: 0.8 }), step: std("#7686a8", 0.4, 0.6, { map: brushed() }), hazard: std("#ffffff", 0.6, 0.1, { map: hazard() }),
    ceil: std("#27304a", 0.85), beam: std("#3a466a", 0.6, 0.3), tube: gl("#bcd8ff", 2.4),
    inWall: std("#7a5526", 0.8, 0.1), inFloor: std("#8a6430", 0.5, 0.3), inLamp: gl("#ffd890", 2.6), slot: std("#1c1006", 0.95),
    boxF: std("#ffffff", 0.4, 0.4, { map: boxFront() }), tray: std("#b08a4e", 0.45, 0.5), shelf: std("#8f9bb4", 0.35, 0.65), heap: std("#a8701a", 0.7, 0.3, { emissive: new THREE.Color("#5a3406"), emissiveIntensity: 0.6 }),
    key: std("#202842", 0.5, 0.2), keyCap: gl("#9fc6ff", 0.75), ledG: gl("#5dffa0", 2.2), ledR: gl("#ff3a2a", 2.6), ledA: gl("#ffb02e", 2.0), scr: gl("#4ad0ff", 0.9),
    lampR: gl("#ff1208", 1.5), lampBase: std("#9aa6bf", 0.4, 0.6), cage: std("#1d2338", 0.5, 0.4), lampCore: gl("#ffb08a", 4.5),
    rack: std("#27304c", 0.55, 0.3), rackF: std("#3a4669", 0.5, 0.3),
  } as Record<string, THREE.Material>;
});

// ================================================================ the wall, the frame, the fittings (static)
const HX = 1.6;                                   // the hinge's x
const buildWall = (): Parts => {
  const P: Parts = {};
  // a dark slab behind the plates, with the hole
  const hole = (sh: THREE.Shape, r: number, cy: number) => { const h = new THREE.Path(); h.absarc(0, cy, r, 0, TAU, true); sh.holes.push(h); return sh; };
  const rect = (x0: number, x1: number, y0: number, y1: number) => { const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath(); return s; };
  const slab = new THREE.ExtrudeGeometry(hole(rect(-7, 7, 0, 5.6), 1.34, C[1]), { depth: 0.4, bevelEnabled: false, curveSegments: 72 }); slab.translate(0, 0, WZ - 0.46); add(P, "gap", slab);
  const plate = new THREE.ExtrudeGeometry(hole(rect(-1.74, 1.74, 0.03, 3.3), 1.5, C[1]), { depth: 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 72 }); plate.translate(0, 0, WZ - 0.02); add(P, "plate", plate);
  let k = 0;
  const pan = (x0: number, x1: number, y0: number, y1: number) => rbox(P, k++ % 3 === 1 ? "panel2" : "panel", [(x0 + x1) / 2, (y0 + y1) / 2, WZ], [x1 - x0 - 0.045, y1 - y0 - 0.045, 0.13], 0.03);
  for (const s of [-1, 1]) for (let c = 0; c < 4; c++) for (const [y0, y1] of [[0.03, 1.05], [1.05, 2.2], [2.2, 3.34]]) { const a = 1.8 + c * 1.2, b = a + 1.2; pan(s > 0 ? a : -b, s > 0 ? b : -a, y0, y1); }
  for (let c = -5; c < 6; c++) for (const [y0, y1] of [[3.36, 4.4], [4.4, 5.45]]) pan(c * 1.2 - 0.6, c * 1.2 + 0.6, y0, y1);
  // the stepped steel frame ring, the brass ring, the tunnel
  const at = (mk: string, pts: [number, number][]) => { for (const g of turned(pts)) { g.translate(0, C[1], WZ); add(P, mk, g); } };
  at("steel", [[1.66, 0.08], [1.66, 0.2], [1.62, 0.25], [1.46, 0.25], [1.43, 0.21]]);
  at("steelD", [[1.43, 0.21], [1.43, 0.08], [1.36, 0.06], [1.36, -0.08], [1.28, -0.1], [1.28, -0.24]]);
  at("tunnel", [[1.28, -0.24], [R, -0.26], [R, -0.64]]);
  const br = new THREE.TorusGeometry(1.405, 0.022, 10, 96); br.translate(0, C[1], WZ + 0.1); add(P, "brass", br);
  const br2 = new THREE.TorusGeometry(R + 0.012, 0.028, 10, 96); br2.translate(0, C[1], WZ - 0.25); add(P, "brass", br2);
  // the hinge blocks on the wall
  for (const y of [C[1] - 0.66, C[1], C[1] + 0.48]) rbox(P, "steelD", [HX + 0.08, y, WZ + 0.2], [0.3, 0.16, 0.36], 0.03);
  // the step with a striped edge
  box(P, "step", [-1.02, 1.02], [0.02, 0.17], [WZ + 0.1, WZ + 0.8]); box(P, "steelD", [-1.12, 1.12], [0.01, 0.07], [WZ + 0.1, WZ + 1.08]);
  box(P, "hazard", [-1.02, 1.02], [0.05, 0.155], [WZ + 0.8, WZ + 0.815], 1); box(P, "hazard", [-1.02, 1.02], [0.172, 0.18], [WZ + 0.68, WZ + 0.79], 1);
  // the pipes over the door with couplings and brackets
  const pipe = (mk: string, y: number, z: number, r: number, x0 = -7, x1 = 7) => { cyl(P, mk, [x1, y, z], r, r, x1 - x0, 20, [0, 0, Math.PI / 2]); for (let x = Math.ceil(x0 / 1.7) * 1.7 + 0.5; x < x1; x += 1.7) cyl(P, "steelD", [x + 0.07, y, z], r * 1.28, r * 1.28, 0.14, 20, [0, 0, Math.PI / 2]); };
  pipe("pipeA", 4.02, WZ + 0.26, 0.095); pipe("pipeB", 4.27, WZ + 0.22, 0.06); pipe("pipeC", 4.46, WZ + 0.24, 0.075);
  for (let x = -5.8; x < 6; x += 1.55) box(P, "dark", [x - 0.05, x + 0.05], [3.86, 4.6], [WZ + 0.07, WZ + 0.15]);
  for (const [x, mk, r, z] of [[-2.62, "pipeA", 0.085, 0.24], [-2.86, "pipeC", 0.055, 0.2], [3.3, "pipeB", 0.06, 0.2]] as [number, string, number, number][]) { cyl(P, mk, [x, 0, WZ + z], r, r, 3.95, 20); for (const y of [0.5, 1.9, 3.1]) cyl(P, "steelD", [x, y, WZ + z], r * 1.3, r * 1.3, 0.12, 20); }
  // cables: from the pipes down to the keypad, two loops to the lamp
  const tube = (mk: string, pts: V3[], r: number) => add(P, mk, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, r, 8));
  tube("cable", [[-2.05, 3.95, WZ + 0.17], [-2.02, 3.6, WZ + 0.13], [-1.7, 3.36, WZ + 0.16], [-1.52, 3.15, WZ + 0.18]], 0.026);
  tube("cableR", [[-1.9, 3.95, WZ + 0.17], [-1.84, 3.66, WZ + 0.13], [-1.52, 3.42, WZ + 0.16], [-1.42, 3.15, WZ + 0.18]], 0.02);
  tube("cable", [[-0.13, 3.62, WZ + 0.14], [-0.6, 3.52, WZ + 0.15], [-1.2, 3.62, WZ + 0.13], [-1.75, 3.9, WZ + 0.18]], 0.024);
  tube("cable", [[0.13, 3.62, WZ + 0.14], [0.8, 3.5, WZ + 0.15], [1.5, 3.66, WZ + 0.13], [2.0, 3.9, WZ + 0.18]], 0.024);
  // the keypad in the upper left corner of the door plate (always in the frame, clear of the ring): a screen, 12 keys, three lamps
  const kx = -1.47, ky = 2.97, kz = WZ + 0.04;
  rbox(P, "steel", [kx, ky, kz + 0.1], [0.43, 0.47, 0.1], 0.03); rbox(P, "key", [kx, ky, kz + 0.13], [0.37, 0.41, 0.14], 0.03);
  box(P, "scr", [kx - 0.14, kx + 0.05], [ky + 0.09, ky + 0.165], [kz + 0.195, kz + 0.208]);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) rbox(P, "keyCap", [kx - 0.12 + c * 0.08, ky + 0.035 - r * 0.075, kz + 0.205], [0.058, 0.05, 0.02], 0.008);
  for (const [y, mk] of [[0.165, "ledR"], [0.128, "ledA"], [0.09, "ledG"]] as [number, string][]) { const g = new THREE.SphereGeometry(0.017, 12, 8); g.translate(kx + 0.12, ky + y, kz + 0.2); add(P, mk, g); }
  // the red lamp: base + cage (the dome glows on its own)
  cyl(P, "lampBase", [0, 3.6, WZ + 0.08], 0.21, 0.18, 0.09, 28, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 2; i++) { const g = new THREE.TorusGeometry(0.17, 0.012, 8, 24, Math.PI); g.rotateX(Math.PI / 2); g.scale(1, 1, 1.25); g.rotateZ((i / 2) * Math.PI + Math.PI / 4); g.translate(0, 3.6, WZ + 0.16); add(P, "cage", g); }
  { const g = new THREE.TorusGeometry(0.172, 0.014, 8, 32); g.translate(0, 3.6, WZ + 0.2); add(P, "cage", g); }
  // ceiling, beams, cool tubes
  box(P, "ceil", [-7, 7], [5.45, 5.55], [WZ - 0.1, 9]);
  for (let z = WZ + 1.1; z < 8; z += 1.9) box(P, "beam", [-7, 7], [5.2, 5.45], [z, z + 0.22]);
  for (const x of [-1.6, 1.5]) for (let z = WZ + 0.35; z < 7; z += 1.9) { box(P, "steelD", [x - 0.14, x + 0.14], [5.14, 5.19], [z, z + 0.72]); box(P, "tube", [x - 0.09, x + 0.09], [5.11, 5.14], [z + 0.03, z + 0.69]); }
  return P;
};
const rivets = () => memo("usbD:rivets", () => {
  const a: V3[] = [], z = WZ + 0.067, e = 0.085;
  for (const s of [-1, 1]) for (let c = 0; c < 3; c++) for (const [y0, y1] of [[0.03, 1.05], [1.05, 2.2], [2.2, 3.34]]) { const x0 = 1.8 + c * 1.2; for (const x of [x0 + e, x0 + 0.6, x0 + 1.2 - e]) for (const y of [y0 + e, y1 - e]) a.push([s * x, y, z]); }
  for (let c = -3; c < 4; c++) for (const [y0, y1] of [[3.36, 4.4], [4.4, 5.45]]) for (const x of [c * 1.2 - 0.6 + e, c * 1.2, c * 1.2 + 0.6 - e]) for (const y of [y0 + e, y1 - e]) a.push([x, y, z]);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) a.push([s * 1.68, 0.16 + i * 0.375, WZ + 0.108]);
  for (let i = 0; i < 9; i++) a.push([-1.3 + i * 0.325, 3.24, WZ + 0.108]);
  return a;
});
const rivetGeo = () => memo("usbD:rivetGeo", () => { const g = new THREE.SphereGeometry(0.03, 12, 6, 0, TAU, 0, Math.PI / 2); g.rotateX(Math.PI / 2); g.scale(1, 1, 0.7); return g; });
const hexGeo = () => memo("usbD:hexGeo", () => { const g = new THREE.CylinderGeometry(0.036, 0.04, 0.035, 6); g.rotateX(Math.PI / 2); return g; });

// ================================================================ the door (its own space: the axis = z, +z = the OUTER face, the hinge at x = +HX)
const buildDoor = (): { body: Parts; wheel: Parts } => {
  const P: Parts = {}, Q: Parts = {};
  const at = (mk: string, pts: [number, number][]) => { for (const g of turned(pts)) add(P, mk, g); };
  // the outer flange, then three steps down to the inner face (z = -0.44)
  at("steel", [[0, 0.16], [1.3, 0.16], [1.38, 0.1], [1.38, -0.04], [1.34, -0.07]]);
  at("steelD", [[1.34, -0.07], [1.27, -0.07], [1.27, -0.2]]);
  at("steel", [[1.27, -0.2], [1.18, -0.22], [1.18, -0.4], [1.14, -0.44]]);
  at("steelD", [[1.14, -0.44], [1.0, -0.44], [0.97, -0.41]]);
  at("dark", [[0.97, -0.41], [0.94, -0.38], [0.5, -0.38]]);
  at("steel", [[0.52, -0.37], [0.52, -0.45], [0.48, -0.48], [0.34, -0.48], [0.32, -0.46], [0, -0.46]]);
  for (const [r, z, t] of [[1.225, -0.215, 0.018], [1.06, -0.445, 0.02], [0.43, -0.485, 0.016]]) { const g = new THREE.TorusGeometry(r, t, 10, 96); g.translate(0, 0, z); add(P, "brass", g); }
  // 12 locking bolts: thick pins out of the rim, their rods across the dark well, guide blocks, nuts between
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.13, put = (mk: string, g: THREE.BufferGeometry) => { g.rotateZ(a); add(P, mk, g); };
    const pin = new THREE.CylinderGeometry(0.066, 0.07, 0.26, 20); pin.rotateZ(-Math.PI / 2); pin.translate(1.29, 0, -0.315); put("steel", pin);
    const cap = new THREE.CylinderGeometry(0.052, 0.066, 0.03, 20); cap.rotateZ(-Math.PI / 2); cap.translate(1.435, 0, -0.315); put("brass", cap);
    const rod = new THREE.CylinderGeometry(0.034, 0.034, 0.5, 14); rod.rotateZ(Math.PI / 2); rod.translate(0.74, 0, -0.425); put("steel", rod);
    const blk = new RoundedBoxGeometry(0.11, 0.17, 0.1, 2, 0.018); blk.translate(0.86, 0, -0.42); put("brass", blk);
    const nut = new THREE.CylinderGeometry(0.03, 0.034, 0.03, 6); nut.rotateX(Math.PI / 2); nut.translate(1.07 * Math.cos(Math.PI / 12), 1.07 * Math.sin(Math.PI / 12), -0.45); put("brass", nut);
  }
  // the hinge: a tall pin with knuckles and two arms over the outer face
  cyl(P, "steelD", [HX, -0.95, 0.1], 0.085, 0.085, 1.9, 24);
  for (const y of [-0.92, -0.42, 0.22, 0.72]) cyl(P, "steel", [HX, y, 0.1], 0.125, 0.125, 0.2, 24);
  for (const y of [-0.5, 0.5]) { rbox(P, "steel", [HX - 0.42, y, 0.2], [0.86, 0.2, 0.1], 0.03); rbox(P, "steelD", [HX - 0.2, y, 0.05], [0.4, 0.15, 0.16], 0.03); }
  // the wheel on the inner face (turns): rim, hub, 5 spokes with grips
  const rim = new THREE.TorusGeometry(0.36, 0.034, 12, 56); rim.translate(0, 0, -0.64); add(Q, "brass", rim);
  const hub = new THREE.CylinderGeometry(0.1, 0.12, 0.2, 28); hub.rotateX(Math.PI / 2); hub.translate(0, 0, -0.56); add(Q, "steel", hub);
  const cap = new THREE.SphereGeometry(0.075, 20, 12); cap.scale(1, 1, 0.5); cap.translate(0, 0, -0.665); add(Q, "brass", cap);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU, sp = new THREE.CylinderGeometry(0.026, 0.03, 0.46, 14); sp.rotateZ(Math.PI / 2); sp.translate(0.27, 0, -0.64); sp.rotateZ(a); add(Q, "steel", sp);
    const kn = new THREE.SphereGeometry(0.052, 18, 12); kn.translate(0.52, 0, -0.64); kn.rotateZ(a); add(Q, "steel", kn);
  }
  return { body: P, wheel: Q };
};

// ================================================================ the warm room behind the door
const BW = 0.31, BH = 0.207;
type Drawer = { p: V3; n: V3; yaw: number; out: number; t0: number };   // p = the middle of its front when shut, n = the way it slides
const drawers = () => memo("usbD:drawers", () => {
  const a: Drawer[] = [], r = rng(33);
  const put = (p: V3, n: V3, yaw: number, pOpen: number) => {
    const q = r(), o = r(), t = r();
    a.push({ p, n, yaw, out: q < pOpen ? 0.14 + 0.2 * o : 0, t0: q < pOpen && t < 0.45 ? D13.from + 2 + t * 95 : -1 });
  };
  for (let y = 0; y < 13; y++) for (let x = 0; x < 10; x++) put([-IN.x + BW * (x + 0.5), IN.y0 + 0.08 + BH * (y + 0.5), IN.z0 + 0.1], [0, 0, 1], 0, 0.3);
  for (const s of [-1, 1]) for (let y = 4; y < 13; y++) for (let z = 0; z < 9; z++) put([s * (IN.x - 0.1), IN.y0 + 0.08 + BH * (y + 0.5), IN.z0 + 0.28 + BW * (z + 0.5)], [-s, 0, 0], (-s * Math.PI) / 2, 0.26);
  return a;
});
const drawerOut = (d: Drawer, f: number) => d.out * (d.t0 < 0 ? 1 : gl5(d.t0, d.t0 + 16, f));
const HEAP = { c: [0.05, IN.y0, WZ - 2.05] as V3, rx: 1.3, rz: 1.15, h: 0.95 };
const heapH = (a: number, b: number) => { const q = Math.min(1, Math.hypot(a, b)); return HEAP.h * (1 - q) ** 0.85 * (1 + 0.1 * Math.sin(a * 7 + 1) * Math.cos(b * 6)); };
/** every resting coin: the heap, the stacks on the side shelves, the spill over the step and the floor, small heaps outside */
const restCoins = () => memo("usbD:rest", () => {
  const a: { p: V3; r: V3; s: number }[] = [], r = rng(71);
  const lump = (c: V3, rx: number, rz: number, h: (a: number, b: number) => number, n: number) => {
    for (let i = 0; i < n; i++) {
      const q = Math.sqrt((i + 0.5) / n), t = i * 2.39996 + r() * 0.5, u = q * Math.cos(t), v = q * Math.sin(t), y = h(u, v), e = 0.03;
      const gx = (h(u + e, v) - y) / (e * rx), gz = (h(u, v + e) - y) / (e * rz);
      a.push({ p: [c[0] + u * rx, c[1] + y + 0.012 + r() * 0.022, c[2] + v * rz], r: [Math.atan(gz) * -0.9 + (r() - 0.5) * 0.7, r() * TAU, Math.atan(gx) * 0.9 + (r() - 0.5) * 0.7], s: CD * (0.92 + 0.16 * r()) });
    }
  };
  lump(HEAP.c, HEAP.rx, HEAP.rz, heapH, 900);
  const small = (h0: number) => (x: number, y: number) => h0 * (1 - Math.min(1, Math.hypot(x, y))) ** 0.8;
  lump([-0.98, 0.02, WZ + 1.15], 0.55, 0.36, small(0.3), 150); lump([0.5, 0.17, WZ + 0.42], 0.5, 0.24, small(0.2), 100); lump([0.35, 0.02, WZ + 1.75], 0.4, 0.3, small(0.14), 70);
  for (let i = 0; i < 70; i++) { const t = r() * TAU, q = 0.5 + 1.5 * Math.sqrt(r()), z = WZ + 1.45 + Math.sin(t) * q * 0.8; if (z < WZ + 1.15) continue; a.push({ p: [-0.35 + Math.cos(t) * q * 0.9, 0.012, z], r: [0, r() * TAU, 0], s: CD }); }
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) for (const row of [0, 1]) { const n = 4 + Math.floor(r() * 11), x = s * (IN.x - 0.27 - row * 0.16), z = IN.z0 + 0.45 + i * 0.19; for (let k = 0; k < n; k++) a.push({ p: [x + (r() - 0.5) * 0.012, 0.93 + 0.0065 + k * 0.0134, z + (r() - 0.5) * 0.012], r: [0, r() * TAU, 0], s: CD }); }
  return a;
});
const buildRoom = (): Parts => {
  const P: Parts = {}, x = IN.x;
  box(P, "inWall", [-x, x], [IN.y0, IN.y1], [IN.z0 - 0.05, IN.z0]); box(P, "inWall", [-x - 0.05, -x], [IN.y0, IN.y1], [IN.z0, IN.z1]); box(P, "inWall", [x, x + 0.05], [IN.y0, IN.y1], [IN.z0, IN.z1]);
  box(P, "inFloor", [-x, x], [IN.y0 - 0.05, IN.y0], [IN.z0, IN.z1]); box(P, "inWall", [-x, x], [IN.y1, IN.y1 + 0.05], [IN.z0, IN.z1]);
  for (const cx of [-0.7, 0.7]) box(P, "inLamp", [cx - 0.16, cx + 0.16], [IN.y1 - 0.04, IN.y1 - 0.02], [IN.z0 + 0.5, IN.z1 - 0.4]);
  // the dark space behind the fronts (a pulled box shows it)
  box(P, "slot", [-x + 0.005, x - 0.005], [IN.y0 + 0.06, IN.y1 - 0.06], [IN.z0 + 0.01, IN.z0 + 0.07]);
  for (const s of [-1, 1]) {
    box(P, "slot", s < 0 ? [-x + 0.01, -x + 0.07] : [x - 0.07, x - 0.01], [IN.y0 + 0.9, IN.y1 - 0.06], [IN.z0 + 0.1, IN.z1 - 0.04]);
    const a = s < 0 ? -x : x - 0.48; box(P, "shelf", [a, a + 0.48], [0.89, 0.93], [IN.z0 + 0.3, IN.z1 - 0.1]); box(P, "shelf", [a, a + 0.48], [0.5, 0.53], [IN.z0 + 0.3, IN.z1 - 0.1]);
    for (const z of [IN.z0 + 0.32, (IN.z0 + IN.z1) / 2, IN.z1 - 0.15]) box(P, "steelD", s < 0 ? [a + 0.44, a + 0.48] : [a, a + 0.04], [IN.y0, 0.92], [z, z + 0.05]);
  }
  const g = new THREE.PlaneGeometry(2, 2, 40, 40); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getZ(i); p.setXYZ(i, HEAP.c[0] + u * HEAP.rx, HEAP.c[1] + heapH(u, v) - 0.012, HEAP.c[2] + v * HEAP.rz); }
  g.computeVertexNormals(); add(P, "heap", g);
  return P;
};

const Merged: React.FC<{ id: string; make: () => Parts; cast?: boolean }> = ({ id, make, cast = true }) => {
  const list = memo(`usbD:merged:${id}`, () => Object.entries(make()).map(([k, gs]) => [k, mergeAll(gs)] as [string, THREE.BufferGeometry])), m = M();
  return <>{list.map(([k, g]) => <mesh key={k} geometry={g} material={m[k]} layers={NOINK} castShadow={cast && !["ceil", "beam", "gap", "tube"].includes(k)} receiveShadow frustumCulled={false} />)}</>;
};

// ---------------------------------------------------------------- the door angle + the whole set
/** degrees open: it swings the last few degrees during shot 1 */
export const doorDeg = (f: number) => lerp(77, 86, gl5(D13.from - 6, D13.cut + 6, f));
const doorParts = () => memo("usbD:doorParts", buildDoor);
const Door: React.FC<{ f: number }> = ({ f }) => (
  <group position={[HX, C[1], WZ + 0.36]} rotation={[0, (doorDeg(f) * Math.PI) / 180, 0]}>
    <group position={[-HX, 0, -0.1]}>
      <Merged id="door" make={() => doorParts().body} />
      <group rotation={[0, 0, (f - D13.from) * 0.018]}><Merged id="wheel" make={() => doorParts().wheel} /></group>
    </group>
  </group>
);
const Drawers: React.FC<{ f: number }> = ({ f }) => {
  const D = drawers(), m = M(), open = D.filter((d) => d.out > 0);
  const front = memo("usbD:boxGeo", () => new RoundedBoxGeometry(BW - 0.018, BH - 0.018, 0.045, 2, 0.01));
  const tray = memo("usbD:trayGeo", () => { const g = new THREE.BoxGeometry(BW - 0.05, BH - 0.07, 1); g.translate(0, -0.012, -0.5); return g; });
  const tint = ["#ffffff", "#f4e2c0", "#e4cda0", "#fff2d8"];
  return (
    <>
      <Inst geo={front} mat={m.boxF} count={D.length} receive fill={(im) => { const r = rng(5); D.forEach((d, i) => { const o = drawerOut(d, f); setInst(im, i, [d.p[0] + d.n[0] * o, d.p[1], d.p[2] + d.n[2] * o], [0, d.yaw, 0], 1); setInstColor(im, i, tint[Math.floor(r() * 4)]); }); }} />
      <Inst geo={tray} mat={m.tray} count={open.length} receive fill={(im) => open.forEach((d, i) => { const o = drawerOut(d, f); setInst(im, i, [d.p[0] + d.n[0] * (o - 0.02), d.p[1], d.p[2] + d.n[2] * (o - 0.02)], [0, d.yaw, 0], [1, 1, o + 0.01]); })} />
      {/* a few coins lying in every pulled box */}
      <Inst geo={coinLo()} mat={goldMats()} count={open.length * 4} fill={(im) => {
        const q = rng(8);
        open.forEach((d, i) => { for (let k = 0; k < 4; k++) {
          const o = drawerOut(d, f), a = (q() - 0.5) * 0.16, b = 0.04 + q() * 0.1, e: V3 = [(q() - 0.5) * 1.1, q() * TAU, (q() - 0.5) * 1.1], sc = CD * 0.85 * ss(0.08, 0.14, o);
          setInst(im, i * 4 + k, [d.p[0] + d.n[0] * (o - b) + (d.n[2] ? a : 0), d.p[1] + 0.07, d.p[2] + d.n[2] * (o - b) + (d.n[0] ? a : 0)], e, sc);
        } });
      }} />
    </>
  );
};
const RestCoins: React.FC = () => { const a = restCoins(); return <Inst geo={coinLo()} mat={goldMats()} count={a.length} receive fill={(im) => a.forEach((c, i) => setInst(im, i, c.p, c.r, c.s))} />; };

// ---------------------------------------------------------------- light effects (additive, no depth write)
const SWEEP_T = 72;                                // frames per turn of the red lamp
const sweepA = (f: number) => ((f - D13.from) / SWEEP_T) * TAU + 2.4;
const sweepMat = () => memo("usbD:sweep", () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uA: { value: 0 }, uL: { value: new THREE.Vector2(0, 3.6) }, uC: { value: new THREE.Vector2(0, C[1]) }, uK: { value: 1 } },
  vertexShader: "varying vec2 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform float uA; uniform float uK; uniform vec2 uL; uniform vec2 uC; varying vec2 vP;
    void main() { vec2 d = vP - uL; float r = length(d) + 1e-4; float c = dot(d / r, vec2(cos(uA), sin(uA)));
      float lobe = pow(max(c, 0.0), 5.0) + 0.45 * pow(max(-c, 0.0), 5.0);
      float fall = 1.0 / (1.0 + 0.5 * r * r), core = 0.3 * exp(-r * r * 4.5);
      float m = smoothstep(1.64, 1.7, length(vP - uC));
      gl_FragColor = vec4(vec3(1.0, 0.09, 0.05) * (lobe * fall * 0.6 * smoothstep(0.1, 0.4, r) + core * 0.6) * m * uK, 1.0); }`,
}));
const beamMat = () => memo("usbD:beam", () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0.16 } },
  vertexShader: "varying vec2 vU; varying vec3 vN; varying vec3 vV; void main() { vU = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
  fragmentShader: "uniform float uK; varying vec2 vU; varying vec3 vN; varying vec3 vV; void main() { float e = pow(clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 1.6); float l = vU.y * vU.y; gl_FragColor = vec4(vec3(1.0, 0.68, 0.26) * e * l * uK, 1.0); }",
}));
// uv.y = 1 at the door, 0 at the far (wide) end
const beamGeo = () => memo("usbD:beamGeo", () => { const g = new THREE.CylinderGeometry(R * 0.98, 1.75, 3.6, 72, 1, true); g.rotateX(-Math.PI / 2); g.translate(0, 0, 1.8); return g; });
const unitPlane = () => memo("usbD:unitPlane", () => new THREE.PlaneGeometry(1, 1));
const Effects: React.FC<{ f: number; floor: boolean }> = ({ f, floor }) => {
  const sw = sweepMat(); sw.uniforms.uA.value = sweepA(f);
  const dust = memo("usbD:dust", () => { const r = rng(404); return Array.from({ length: 90 }, () => ({ p: [(r() - 0.5) * 2.6, 0.5 + r() * 2.2, WZ + 0.2 + r() * 3.6] as V3, a: r() * TAU, w: 0.3 + r() * 0.5, s: 0.018 + 0.02 * r(), k: 0.25 + 0.5 * r() })); });
  const dm = memo("usbD:dustMat", () => addMat("#ffcf80", 0.8)), pool = memo("usbD:pool", () => addMat("#ffb04a", 0.75)), lampG = memo("usbD:lampGlow", () => addMat("#ff1a0c", 0.5));
  const pl = unitPlane(), cam = useThree((s) => s.camera), e = new THREE.Euler().setFromQuaternion(cam.quaternion), t = (f - D13.from) / 30;
  return (
    <>
      <mesh position={[0, 2.75, WZ + 0.16]} material={sw} layers={NOINK} renderOrder={3} geometry={memo("usbD:sweepGeo", () => new THREE.PlaneGeometry(12, 5.4))} />
      <mesh position={C} geometry={beamGeo()} material={beamMat()} layers={NOINK} renderOrder={4} />
      <mesh position={[0, 3.6, WZ + 0.36]} scale={1.1} geometry={pl} material={lampG} layers={NOINK} renderOrder={5} />
      <mesh position={[0, 3.6, WZ + 0.15]} material={M().lampR} layers={NOINK} geometry={memo("usbD:dome", () => new THREE.SphereGeometry(0.125, 24, 16))} />
      <mesh position={[0.07 * Math.cos(sweepA(f)), 3.6 + 0.07 * Math.sin(sweepA(f)), WZ + 0.245]} material={M().lampCore} layers={NOINK} geometry={memo("usbD:core", () => new THREE.SphereGeometry(0.042, 18, 12))} />
      {floor ? <mesh position={[-0.2, 0.012, WZ + 2.0]} rotation={[-Math.PI / 2, 0, 0]} scale={[3.8, 4.6, 1]} geometry={pl} material={pool} layers={NOINK} renderOrder={2} /> : null}
      <Inst geo={pl} mat={dm} count={dust.length} fill={(im) => dust.forEach((d, i) => { setInst(im, i, [d.p[0] + 0.12 * Math.sin(t * d.w + d.a), d.p[1] + 0.1 * Math.sin(t * d.w * 0.8 + d.a * 2), d.p[2] + 0.1 * t * d.w], [e.x, e.y, e.z], d.s); setInstColor(im, i, "#ffffff", d.k); })} />
    </>
  );
};
const Lights: React.FC<{ f: number; close?: boolean }> = ({ f, close = false }) => {
  const a = sweepA(f), s = close ? 2.4 : 6;
  return (
    <>
      <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={0.34} rotation={40} />
      <hemisphereLight args={["#8fa6e0", "#2a2c48", 0.75]} />
      <directionalLight position={close ? [-1.2, 6.5, 6.5] : [-4.5, 6.5, 4]} intensity={close ? 0.9 : 1.25} color="#b9ccff" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.02}
        shadow-camera-left={-s} shadow-camera-right={s} shadow-camera-top={s} shadow-camera-bottom={-s} shadow-camera-near={0.5} shadow-camera-far={18} />
      <pointLight position={[0, 2.5, WZ - 1.7]} color="#ffae3c" intensity={21} distance={7} decay={1.5} />
      <pointLight position={[0, 1.5, WZ - 0.75]} color="#ffac3a" intensity={5} distance={5} decay={1.5} />
      <pointLight position={[0.1, 1.35, WZ + 1.15]} color="#ffab3a" intensity={7} distance={5} decay={1.4} />
      <pointLight position={[-2.4, 3.6, WZ + 3.2]} color="#a9c4ff" intensity={18} distance={9} decay={1.4} />
      {close ? null : <pointLight position={[-1.4, 2.9, WZ + 7]} color="#ffe0a8" intensity={11} distance={6.5} decay={1.3} />}
      <pointLight position={[Math.cos(a) * 0.7, 3.6 + Math.sin(a) * 0.7, WZ + 0.9]} color="#ff2a1c" intensity={5} distance={3.2} decay={1.4} />
    </>
  );
};
const SetStatic: React.FC<{ f: number }> = ({ f }) => {
  const rv = rivets(), m = M();
  return (
    <>
      <Merged id="wall" make={buildWall} />
      <Merged id="room" make={buildRoom} cast={false} />
      <Inst geo={rivetGeo()} mat={m.rivet} count={rv.length} fill={(im) => rv.forEach((p, i) => setInst(im, i, p))} />
      <Inst geo={hexGeo()} mat={m.brass} count={24} fill={(im) => { for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * TAU; setInst(im, i, [Math.cos(a) * 1.54, C[1] + Math.sin(a) * 1.54, WZ + 0.262], [0, 0, a]); } }} />
      <Drawers f={f} />
      <RestCoins />
      <Door f={f} />
    </>
  );
};

// ================================================================ shot 1: the river
const N1 = 430, LIFE1 = 150;
const curve1 = () => memo("usbD:curve1", () => new THREE.CatmullRomCurve3(([[0.05, 1.45, WZ - 2.0], [0.02, 1.62, WZ - 0.9], [-0.05, 1.62, WZ + 0.2], [-0.3, 1.5, WZ + 1.8], [-0.85, 1.42, WZ + 3.6], [-1.5, 1.36, WZ + 5.4], [-2.05, 1.2, WZ + 7.2], [-2.45, 1.0, WZ + 9.2], [-2.6, 0.8, WZ + 11.2]] as V3[]).map((p) => new THREE.Vector3(...p)), false, "centripetal"));
const flock1 = () => memo("usbD:flock1", () => {
  const r = rng(2016), open = drawers().filter((d) => d.out > 0.12);
  return Array.from({ length: N1 }, (_, i) => {
    const d = open[Math.floor(r() * open.length)], a = r() * TAU, q = 0.15 + 0.75 * r(), heap = r() < 0.5;
    const src: V3 = heap ? [HEAP.c[0] + Math.cos(a) * q * HEAP.rx, HEAP.c[1] + heapH(Math.cos(a) * q, Math.sin(a) * q) + 0.02, HEAP.c[2] + Math.sin(a) * q * HEAP.rz] : [d.p[0] + d.n[0] * d.out * 0.6, d.p[1] + 0.08, d.p[2] + d.n[2] * d.out * 0.6];
    return { ph: (i + r() * 0.7) / N1, src, a: r() * TAU, rho: Math.sqrt(r()), rot: [r() * TAU, r() * TAU, r() * TAU] as V3, w: [(r() - 0.5) * 6, (r() - 0.5) * 5, (r() - 0.5) * 6] as V3, k: 0.9 + 0.25 * r(), up: 0.2 + 0.35 * r() };
  });
});
const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _n = new THREE.Vector3(), _b = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const River1: React.FC<{ f: number }> = ({ f }) => {
  const K = curve1(), S = flock1(), tt = (f - D13.from) / 30;
  return (
    <Inst geo={coinLo()} mat={goldMats()} count={N1} fill={(im) => S.forEach((q, i) => {
      const u = (q.ph + (f - D13.from) / LIFE1) % 1, s = clamp01(0.02 + 0.98 * u ** 1.2);
      K.getPointAt(s, _p); K.getTangentAt(s, _t); _n.crossVectors(_t, UP).normalize(); _b.crossVectors(_n, _t);
      const a = q.a + s * 3.2, rho = lerp(0.6, 0.23, ss(0, 0.45, s)) * q.rho, c = Math.cos(a) * rho, d = Math.sin(a) * rho * 0.8, j = ss(0, 0.26, u), lift = q.up * Math.sin(Math.PI * clamp01(u / 0.26));
      const at: V3 = [lerp(q.src[0], _p.x + _n.x * c + _b.x * d, j), lerp(q.src[1], _p.y + _n.y * c + _b.y * d, j) + lift, lerp(q.src[2], _p.z + _n.z * c + _b.z * d, j)];
      setInst(im, i, at, [q.rot[0] + q.w[0] * tt, q.rot[1] + q.w[1] * tt, q.rot[2] + q.w[2] * tt], CD * 1.02 * q.k * ss(0, 0.04, u));
    })} />
  );
};

export const VaultSceneD: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Backdrop color="#141a2e" fog={["#141a2e", 12, 34]} />
    <Lights f={f} />
    <SetStatic f={f} />
    {/* the soft reflection: the same set mirrored under a slightly see-through polished floor */}
    <group scale={[1, -1, 1]}><SetStatic f={f} /><River1 f={f} /></group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 3]} layers={NOINK} receiveShadow material={M().floor} renderOrder={1}
      geometry={memo("usbD:floorGeo", () => { const g = new THREE.PlaneGeometry(16, 14), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 16, uv.getY(i) * 14); return g; })} />
    <River1 f={f} />
    <Effects f={f} floor />
  </>
);

// ================================================================ shot 2: the hacker. FIGURE space: y = 0 at the shoulders, +z = toward the lens
export const FIG_D: V3 = [0.12, 1.5, 1.8];
const KS = 2.9;                                    // the stick's scale
const KH = 1.55;                                    // the hands' scale
/** wrists (figure space): [0] = screen left, the open hand; [1] = screen right, the hand with the stick */
const WRIST: [V3, V3] = [[-0.262, -0.355, 0.5], [0.135, -0.352, 0.545]];
const HAND1: V3 = [WRIST[1][0] - 0.005, WRIST[1][1] + 0.045, WRIST[1][2] + 0.004];
const STICK_IN_HAND: V3 = [-0.035, 0.1, 0.03];      // the bottom middle of the stick, in hand units
/** the open end of the plug (figure space) */
export const PLUG: V3 = [HAND1[0] + KH * STICK_IN_HAND[0], HAND1[1] + KH * STICK_IN_HAND[1] + (USB.x1 - USB.x0) * KS, HAND1[2] + KH * STICK_IN_HAND[2]];

type Grid = (u: number, v: number) => V3;
/** a surface from a point function: u along (0..1), v round (0..1, closed); its faces look away from `axis(u)` (or toward it) */
const gridGeo = (nu: number, nv: number, P: Grid, axis: (u: number) => V3, inward = false) => {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) pos.push(...P(i / nu, (j % nv) / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  let s = 0; const n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i <= nu; i++) { const c = axis(i / nu); for (let j = 0; j <= nv; j++) { const k = i * (nv + 1) + j; s += n.getX(k) * (pos[k * 3] - c[0]) + n.getY(k) * (pos[k * 3 + 1] - c[1]) + n.getZ(k) * (pos[k * 3 + 2] - c[2]); } }
  if ((s < 0) !== inward) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  return smoothNormals(g);
};
/** round the corners of a joint path but keep the bends readable */
const soften = (p: V3[], k = 0.3): THREE.Vector3[] => {
  let a = p.map((q) => new THREE.Vector3(...q));
  for (let it = 0; it < 2; it++) { const o = [a[0]], e = it ? 0.25 : k; for (let i = 1; i < a.length - 1; i++) o.push(a[i].clone().lerp(a[i - 1], e), a[i].clone().lerp(a[i + 1], e)); o.push(a[a.length - 1]); a = o; }
  return a;
};
/** a tube along a path: r(u) = radius, flat = the second radius / the first, wide = the direction of the first radius, bump(u, angle), n > 2 = squarish */
const loft = (pts: THREE.Vector3[], r: (u: number) => number, o: { nu?: number; nv?: number; flat?: (u: number) => number; wide?: V3; bump?: (u: number, a: number) => number; n?: number } = {}) => {
  const { nu = 30, nv = 18, flat = () => 1, wide = [1, 0, 0], bump = () => 0, n = 2 } = o;
  const path = new THREE.CurvePath<THREE.Vector3>(); for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  const cs: THREE.Vector3[] = [], xs: THREE.Vector3[] = [], ys: THREE.Vector3[] = []; let x = new THREE.Vector3(...wide);
  for (let i = 0; i <= nu; i++) cs.push(path.getPointAt(Math.min(1, i / nu)));
  for (let i = 0; i <= nu; i++) { const t = cs[Math.min(nu, i + 1)].clone().sub(cs[Math.max(0, i - 1)]).normalize(); x = x.clone().addScaledVector(t, -x.dot(t)).normalize(); xs.push(x); ys.push(new THREE.Vector3().crossVectors(t, x).normalize()); }
  return gridGeo(nu, nv, (u, v) => {
    const i = Math.round(u * nu), a = v * TAU, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.pow(Math.abs(c) ** n + Math.abs(s) ** n, 1 / n), R0 = Math.max(1e-4, r(u)) * q, b = bump(u, a) * Math.min(1, r(u) * 40), e = cs[i];
    const A = R0 * c + b * c, B = R0 * flat(u) * s + b * s;
    return [e.x + xs[i].x * A + ys[i].x * B, e.y + xs[i].y * A + ys[i].y * B, e.z + xs[i].z * A + ys[i].z * B];
  }, (u) => { const e = cs[Math.round(u * nu)]; return [e.x, e.y, e.z]; });
};
const keys = (k: [number, number][]) => (u: number) => { let i = 1; while (i < k.length - 1 && u > k[i][0]) i++; const [a, va] = k[i - 1], [b, vb] = k[i]; return lerp(va, vb, ss(a, b, u)); };
const merge = (gs: THREE.BufferGeometry[]) => { const g = mergeGeometries(gs.map((x) => { const q = x.index ? x.toNonIndexed() : x.clone(); for (const a of Object.keys(q.attributes)) if (!["position", "normal", "hullN"].includes(a)) q.deleteAttribute(a); return q; }), false)!; g.computeBoundingSphere(); return g; };
const vs = (p: V3[]) => p.map((q) => new THREE.Vector3(...q));
/** a tapered pen stroke laid on a surface */
const pen = (pts: V3[], w: number) => loft(new THREE.CatmullRomCurve3(vs(pts)).getPoints(24), (u) => w * (0.25 + 0.75 * Math.sin(Math.PI * clamp01(u)) ** 0.7) * (u < 0.001 || u > 0.999 ? 0.05 : 1), { nu: 24, nv: 6 });

// ---------------------------------------------------------------- the hood: loops round the face opening, from the rolled hem back over the head
// [z, half width, top y, bottom y, how far the top leans forward]
const HOOD: number[][] = [
  [0.205, 0.134, 0.478, 0.092, 0.05], [0.236, 0.140, 0.492, 0.080, 0.05], [0.244, 0.156, 0.510, 0.066, 0.05], [0.228, 0.174, 0.530, 0.052, 0.048], [0.206, 0.180, 0.534, 0.048, 0.046],
  [0.188, 0.190, 0.546, 0.040, 0.044], [0.140, 0.220, 0.582, 0.022, 0.036], [0.070, 0.246, 0.612, 0.006, 0.024], [-0.020, 0.258, 0.618, -0.004, 0.01], [-0.110, 0.244, 0.592, 0.004, 0],
  [-0.190, 0.196, 0.530, 0.050, 0], [-0.240, 0.110, 0.430, 0.150, 0], [-0.256, 0.004, 0.300, 0.290, 0],
];
const CY = 0.285;
const hoodK = (s: number, c: number) => {
  const x = clamp01(s) * (HOOD.length - 1), i = Math.min(HOOD.length - 2, Math.floor(x)), t = x - i, g = (k: number) => HOOD[Math.min(HOOD.length - 1, Math.max(0, k))][c], p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
};
/** cloth folds: ridges [where at the hem (turns, 0 = top, 0.25 = screen right), drift toward the back, half width, height, from s, to s] */
const FOLDS: number[][] = [[0.16, -0.05, 0.022, 0.015, 0.36, 0.74], [0.25, -0.05, 0.026, 0.019, 0.34, 0.8], [0.335, -0.07, 0.024, 0.018, 0.34, 0.78], [0.42, -0.08, 0.022, 0.014, 0.36, 0.7], [0.075, -0.02, 0.02, 0.009, 0.4, 0.7],
  [0.86, 0.04, 0.024, 0.016, 0.36, 0.76], [0.765, 0.05, 0.026, 0.02, 0.34, 0.8], [0.68, 0.07, 0.022, 0.017, 0.34, 0.76], [0.6, 0.08, 0.024, 0.015, 0.36, 0.7]];
const foldA = (k: number[], s: number) => k[0] + (k[1] * (s - 0.34)) / 0.4;
/** v = turns round the opening from the top, toward screen right (+x) */
const hoodP = (s: number, v: number, out = 0): V3 => {
  const a = v * TAU, c = Math.cos(a), sn = Math.sin(a), w = hoodK(s, 1), yT = hoodK(s, 2), yB = hoodK(s, 3);
  const x0 = w * sn * (1 - 0.2 * Math.max(0, c) ** 1.6), y0 = c > 0 ? CY + (yT - CY) * c ** 0.94 : CY + (CY - yB) * c;
  let d = out;
  for (const k of FOLDS) { let e = v - foldA(k, s); e -= Math.round(e); d += k[3] * Math.exp(-((e / k[2]) ** 2)) * ss(k[4], k[4] + 0.12, s) * (1 - ss(k[5] - 0.2, k[5], s)); }
  const l = Math.hypot(x0, y0 - CY) || 1, zf = s < 0.25 ? 1 : 0;
  return [x0 + (x0 / l) * d, y0 + ((y0 - CY) / l) * d, hoodK(s, 0) + hoodK(s, 4) * c - 0.03 * Math.abs(sn) * (1 - ss(0, 0.5, s)) + zf * d];
};
const TY = 1.35;   // how far the torso goes down
const TORSO = keys([[0, 0.38], [0.5, 0.4], [0.82, 0.45], [0.905, 0.435], [0.958, 0.33], [1, 0.16]]);
const torsoZ = (x: number, y: number) => { const hw = TORSO(clamp01((y + TY) / (TY + 0.07))), q = Math.min(0.98, Math.abs(x) / hw); return hw * 0.52 * (1 - q ** 2.5) ** 0.4 - 0.02; };
type Solid = Record<"cloth" | "lining" | "face" | "ribs" | "cords" | "tips" | "ink" | "stitch", THREE.BufferGeometry>;
const figure = () => memo("usbD:figure", (): Solid => {
  const ink: THREE.BufferGeometry[] = [], st: THREE.BufferGeometry[] = [];
  const hood = gridGeo(84, 132, (u, v) => hoodP(u, v), (u) => [0, CY, hoodK(u, 0)]);
  const lining = gridGeo(26, 72, (u, v) => { const p = hoodP(0, v), k = 1 - 0.1 * u - 0.9 * ss(0.86, 1, u); return [p[0] * k, CY + (p[1] - CY) * k, p[2] - 0.3 * u + 0.004]; }, (u) => [0, CY, 0.2 - 0.3 * u], true);
  // the face: a plain head form deep inside; only the jaw takes the gold (the shader fades it out upward)
  const head = (() => {
    const g = new THREE.SphereGeometry(1, 48, 36), p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), x = p.getX(i) * (y < 0 ? 1 - 0.34 * (-y) ** 1.5 : 1); p.setXYZ(i, x * 0.112, 0.262 + y * 0.152, 0.085 + z * 0.115 + (y < -0.3 ? 0.028 * ss(0.3, 0.8, -y) * Math.max(0, z) : 0)); }
    g.computeVertexNormals(); return lumpy(g, 0, 1, 1);
  })();
  // pen lines: the groove behind the hem, the middle seam over the crown, the valleys between the folds; stitches along the hem
  ink.push(pen(Array.from({ length: 33 }, (_, i) => hoodP(0.345, 0.53 + (i / 32) * 0.94, 0.0015)), 0.0032));
  ink.push(pen([0.36, 0.42, 0.5, 0.58].map((s) => hoodP(s, 0.004, 0.002)), 0.003));
  for (const k of FOLDS) ink.push(pen([0.02, 0.2, 0.4, 0.6, 0.8].map((q) => { const s = lerp(k[4] + 0.05, k[5] - 0.12, q); return hoodP(s, foldA(k, s) + k[2] * 1.25, 0.0015); }), 0.0032));
  for (let i = 0; i < 76; i++) { const v = (i + 0.25) / 76; if (v > 0.455 && v < 0.545) continue; st.push(loft(vs([hoodP(0.235, v, 0.0012), hoodP(0.235, v + 0.0062, 0.0012)]), () => 0.0021, { nu: 2, nv: 6 })); }
  // the torso, the neck cowl, the sleeves
  const torso = loft(vs([[0, -TY, -0.02], [0, 0.07, -0.02]]), TORSO, { nu: 56, nv: 48, n: 2.5, flat: () => 0.52, bump: (u, a) => 0.01 * Math.sin(a * 5 + u * 9) * ss(0.2, 0.5, u) * (1 - ss(0.85, 0.94, u)) });
  const cy = (a: number) => 0.028 - 0.052 * Math.max(0, Math.cos(a)) ** 2 + 0.03 * Math.max(0, -Math.cos(a));
  const cowl = loft(Array.from({ length: 65 }, (_, i) => { const a = (i / 64) * TAU; return new THREE.Vector3(0.232 * Math.sin(a), cy(a), 0.005 + 0.205 * Math.cos(a)); }), (u) => 0.062 + 0.008 * Math.sin(u * TAU * 5 + 0.6), { nu: 96, nv: 20, wide: [0, 1, 0], flat: () => 0.92, bump: (u, a) => 0.009 * Math.sin(a * 3 + u * TAU * 3) });
  for (const [a0, a1, b] of [[-1.15, -0.2, 0.5], [0.15, 1.2, 0.35], [-0.75, 0.35, -0.25], [0.6, 1.6, -0.2], [-1.9, -1.0, -0.1]]) ink.push(pen(Array.from({ length: 9 }, (_, i) => { const a = lerp(a0, a1, i / 8), e = b + 0.35 * Math.sin((i / 8) * Math.PI), rr = 0.071; return [(0.232 + rr * Math.cos(e)) * Math.sin(a), cy(a) + rr * Math.sin(e), 0.005 + (0.205 + rr * Math.cos(e)) * Math.cos(a)] as V3; }), 0.003));
  const gs = [hood, torso, cowl], ribs: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const wr = WRIST[s > 0 ? 1 : 0], el: V3 = [s * 0.53, -0.5, 0.24];
    const path = new THREE.CatmullRomCurve3(vs([[s * 0.2, -0.02, -0.03], [s * 0.37, -0.12, -0.02], [s * 0.5, -0.32, 0.08], el, [(el[0] + wr[0]) * 0.5 + s * 0.02, -0.46, 0.43], wr]), false, "centripetal").getPoints(60);
    gs.push(loft(path, keys([[0, 0.1], [0.2, 0.145], [0.5, 0.125], [0.8, 0.098], [0.94, 0.084], [0.975, 0.074], [1, 0.012]]), { nu: 70, nv: 30, bump: (u, a) => 0.011 * Math.sin(u * 46 + 1.3 * Math.sin(a + s)) * ss(0.4, 0.6, u) + 0.006 * Math.sin(u * 22 + a * 2) }));
    // the ribbed cuff over the wrist
    const d = new THREE.Vector3(...wr).sub(path[path.length - 8]).normalize().lerp(new THREE.Vector3(s * 0.12, 1, 0.05), 0.62).normalize(), w0 = new THREE.Vector3(...wr).addScaledVector(d, -0.016);
    ribs.push(loft([w0, w0.clone().addScaledVector(d, 0.07)], keys([[0, 0.052], [0.12, 0.062], [0.85, 0.059], [1, 0.043]]), { nu: 14, nv: 72, bump: (_u, a) => 0.0012 * Math.sin(a * 18) }));
    const cx = new THREE.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(), cz = new THREE.Vector3().crossVectors(d, cx);
    for (let i = 0; i < 18; i++) { const a = ((i + 0.5) / 18) * TAU; ink.push(pen([0.012, 0.028, 0.044, 0.058].map((q) => { const e = w0.clone().addScaledVector(d, q).addScaledVector(cx, Math.cos(a) * 0.0622).addScaledVector(cz, Math.sin(a) * 0.0622); return [e.x, e.y, e.z] as V3; }), 0.0016)); }
    // the raglan seam from the neck to the armpit
    ink.push(pen([0, 0.25, 0.5, 0.75, 1].map((q) => { const x = lerp(0.26, 0.33, q), y = lerp(-0.06, -0.32, q); return [s * x, y, torsoZ(x, y) + 0.01] as V3; }), 0.003));
  }
  // the front pocket
  const pk = (a: [number, number][]) => ink.push(pen(a.map(([x, y]) => [x, y, torsoZ(x, y) + 0.012] as V3), 0.0034));
  pk([[-0.17, -0.52], [0, -0.525], [0.17, -0.52]]); for (const s of [-1, 1]) pk([[s * 0.17, -0.52], [s * 0.23, -0.6], [s * 0.27, -0.7], [s * 0.285, -0.8]]);
  // the drawstrings: out of two eyelets in the hem, over the cowl, down the chest; knots and metal ends
  const cords: THREE.BufferGeometry[] = [], tips: THREE.BufferGeometry[] = [];
  for (const [v, x, y1] of [[0.43, 0.185, -0.12], [0.57, -0.098, -0.25]] as [number, number, number][]) {
    const a = hoodP(0.2, v, 0.004), path = new THREE.CatmullRomCurve3(vs([a, [a[0] * 1.02, a[1] - 0.03, a[2] + 0.03], [x, -0.03, 0.294], [x * 1.04, -0.1, 0.268], [x * 0.98, y1, 0.236]])).getPoints(40);
    cords.push(loft(path, () => 0.0082, { nu: 40, nv: 10, bump: (u, b) => 0.0012 * Math.sin(u * 150 + b) }));
    const e = path[path.length - 1], kn = sblob(0.0145, 0.013, 0.0145, 2.3, 0.1, 3, 18).clone(); kn.translate(e.x, e.y + 0.004, e.z); cords.push(kn);
    tips.push(loft([e.clone(), new THREE.Vector3(e.x, e.y - 0.042, e.z + 0.001)], keys([[0, 0.0078], [0.9, 0.0078], [1, 0.004]]), { nu: 8, nv: 12 }));
    const ey = new THREE.TorusGeometry(0.0115, 0.0038, 8, 20); ey.translate(...hoodP(0.17, v, 0.003)); tips.push(smoothNormals(ey));
  }
  return { cloth: merge(gs), lining, face: head, ribs: merge(ribs), cords: merge(cords), tips: merge(tips), ink: merge(ink), stitch: merge(st) };
});

// ---------------------------------------------------------------- the hands: real joints, one smooth skin per finger
type Hand = Record<"skin" | "nails" | "ink", THREE.BufferGeometry>;
const finger = (j: V3[], r: number) => {
  const L = j.slice(1).map((p, i) => Math.hypot(p[0] - j[i][0], p[1] - j[i][1], p[2] - j[i][2])), sum = L.reduce((a, b) => a + b, 0), marks: number[] = []; let acc = 0; for (const l of L.slice(0, -1)) { acc += l / sum; marks.push(acc); }
  const e = r / sum;
  return loft(soften(j, 0.2), (u) => r * (1.06 - 0.2 * u + marks.reduce((a, m) => a + 0.07 * Math.exp(-(((u - m) / 0.05) ** 2)), 0)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 1 + e) / e) ** 2)), { nu: 44, nv: 18, wide: [0.3, 0.1, 1] });
};
/** a nail on the back of a fingertip: back = the way the nail faces */
const nail = (j: V3[], r: number, back: V3) => {
  const t = new THREE.Vector3(...j[j.length - 1]), q = new THREE.Vector3(...j[j.length - 2]), d = t.clone().sub(q).normalize(), b = new THREE.Vector3(...back); b.addScaledVector(d, -b.dot(d)).normalize();
  const k = r / 0.0105, g = sblob(0.0062 * k, 0.0082 * k, 0.0026, 2.8, 0, 2, 18).clone();
  g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(d, b), d, b).setPosition(t.clone().addScaledVector(d, -0.0105).addScaledVector(b, r * 0.8)));
  return smoothNormals(g);
};
/** a crease across one side of a joint */
const crease = (j: V3[], i: number, r: number, side: V3, w = 0.0007) => {
  const p = new THREE.Vector3(...j[i]), d = new THREE.Vector3(...j[i + 1]).sub(new THREE.Vector3(...j[i - 1])).normalize(), s = new THREE.Vector3(...side); s.addScaledVector(d, -s.dot(d)).normalize(); const x = new THREE.Vector3().crossVectors(d, s);
  return pen([-0.75, -0.4, 0, 0.4, 0.75].map((a) => { const q = p.clone().addScaledVector(s, Math.cos(a) * r * 1.07).addScaledVector(x, Math.sin(a) * r * 1.07); return [q.x, q.y, q.z] as V3; }), w);
};
const blobAt = (rx: number, ry: number, rz: number, seed: number, turn: number, p: V3) => { const g = sblob(rx, ry, rz, 2.2, 0.02, seed, 26).clone(); g.rotateZ(turn); g.translate(...p); return smoothNormals(g); };
/** the hand with the stick (hand units, the origin = the wrist, x right, y up, z = the lens): the thumb on the left edge, index and middle on the right edge, two curled under */
const gripHand = () => memo("usbD:grip", (): Hand => {
  const I: V3[] = [[0.002, 0.094, -0.016], [0.021, 0.136, -0.008], [0.017, 0.162, 0.01], [-0.008, 0.168, 0.026]];
  const Mi: V3[] = [[0.02, 0.096, -0.004], [0.039, 0.135, 0.014], [0.026, 0.145, 0.037], [-0.007, 0.137, 0.037]];
  const Ri: V3[] = [[0.036, 0.088, 0.01], [0.053, 0.112, 0.04], [0.032, 0.107, 0.06], [0.009, 0.097, 0.053]];
  const Pi: V3[] = [[0.047, 0.074, 0.022], [0.06, 0.083, 0.052], [0.04, 0.077, 0.068], [0.019, 0.067, 0.061]];
  const T: V3[] = [[0.0, 0.018, 0.006], [-0.044, 0.053, 0.018], [-0.079, 0.089, 0.028], [-0.0668, 0.128, 0.036]];
  const palm = loft(vs([[0.011, -0.016, -0.005], [0.014, 0.004, -0.002], [0.022, 0.05, 0.002], [0.026, 0.098, 0.004]]), keys([[0, 0.02], [0.2, 0.026], [0.6, 0.037], [0.9, 0.036], [1, 0.022]]), { nu: 26, nv: 28, wide: [0.78, -0.12, 0.5], flat: keys([[0, 0.8], [0.4, 0.68], [1, 0.5]]), n: 2.4 });
  return {
    skin: merge([palm, blobAt(0.024, 0.032, 0.02, 33, 0.75, [-0.014, 0.034, 0.016]), finger(I, 0.0102), finger(Mi, 0.0106), finger(Ri, 0.0101), finger(Pi, 0.009), finger(T, 0.0122)]),
    nails: merge([nail(T, 0.0122, [-0.75, 0.1, 0.6]), nail(I, 0.0102, [0.2, 1, 0.4]), nail(Mi, 0.0106, [0, 0.9, 0.6])]),
    ink: merge([crease(Mi, 1, 0.0115, [1, 0.2, 0.9]), crease(Ri, 1, 0.011, [0.6, 0.3, 1]), crease(Pi, 1, 0.0098, [0.5, 0.2, 1]), crease(T, 2, 0.0125, [-0.5, -0.2, 1]), crease(Ri, 2, 0.0104, [0.2, 0.6, 1]), pen([[-0.028, 0.06, 0.036], [-0.012, 0.052, 0.04], [0.002, 0.036, 0.036], [0.006, 0.018, 0.03]], 0.0009)]),
  };
});
/** the open hand: the palm to the lens and the stick, the fingers spread and a little curled, the thumb on the right */
const openHand = () => memo("usbD:open", (): Hand => {
  const fin = (b: V3, L: number, sp: number, c: V3): V3[] => {
    const o: V3[] = [b]; let a = 0; [0.46, 0.3, 0.24].forEach((q, i) => { a += c[i]; const p = o[i], l = L * q; o.push([p[0] + Math.sin(sp) * Math.cos(a) * l + 0.25 * Math.sin(a) * l, p[1] + Math.cos(sp) * Math.cos(a) * l, p[2] + Math.sin(a) * l * 0.97]); }); return o;
  };
  const I = fin([0.03, 0.09, 0.001], 0.081, 0.16, [0.12, 0.42, 0.36]), Mi = fin([0.01, 0.097, 0], 0.09, -0.03, [0.2, 0.38, 0.34]), Ri = fin([-0.0105, 0.093, 0], 0.084, -0.2, [0.3, 0.46, 0.38]), Pi = fin([-0.0295, 0.082, 0.002], 0.067, -0.42, [0.34, 0.5, 0.4]);
  const T: V3[] = [[0.016, 0.016, 0.006], [0.047, 0.042, 0.018], [0.074, 0.07, 0.032], [0.079, 0.102, 0.044]];
  const palm = loft(vs([[0.001, -0.016, -0.002], [0, 0.004, 0], [0, 0.05, 0], [0, 0.101, 0]]), keys([[0, 0.02], [0.2, 0.027], [0.6, 0.041], [0.88, 0.043], [1, 0.028]]), { nu: 26, nv: 28, flat: keys([[0, 0.78], [0.4, 0.58], [1, 0.36]]), n: 2.5 });
  const pad: V3 = [0.15, -0.3, 1];
  return {
    skin: merge([palm, blobAt(0.02, 0.033, 0.015, 33, -0.7, [0.021, 0.033, 0.01]), blobAt(0.016, 0.032, 0.012, 12, 0, [-0.021, 0.036, 0.0075]), finger(I, 0.0102), finger(Mi, 0.0106), finger(Ri, 0.0101), finger(Pi, 0.0088), finger(T, 0.012)]),
    nails: merge([nail(T, 0.012, [0.95, 0.1, 0.15])]),
    ink: merge([...[I, Mi, Ri, Pi].flatMap((j, i) => [crease(j, 1, [0.0108, 0.0112, 0.0107, 0.0093][i], pad), crease(j, 2, [0.0101, 0.0105, 0.01, 0.0087][i], pad)]), crease(T, 2, 0.0122, [-0.4, 0.2, 1]),
      pen([[0.034, 0.07, 0.0195], [0.016, 0.066, 0.0225], [0.002, 0.048, 0.024], [0.002, 0.02, 0.0215]], 0.0009), pen([[0.03, 0.08, 0.0175], [0.008, 0.074, 0.0185], [-0.014, 0.062, 0.0195], [-0.033, 0.06, 0.016]], 0.0008)]),
  };
});

// ---------------------------------------------------------------- the print material + a drawn gold light (from the plug) and two rim lights
const goldify = (m: THREE.ShaderMaterial) => {
  Object.assign(m.uniforms, { uGP: { value: new THREE.Vector3() }, uGC: { value: new THREE.Color() }, uGI: { value: 1 }, uFade: { value: new THREE.Vector2(9, 10) }, uRA: { value: new THREE.Color() }, uRB: { value: new THREE.Color() }, uRK: { value: new THREE.Vector2() } });
  m.vertexShader = m.vertexShader.replace("varying vec3 vObjN;", "varying vec3 vObjN;\nvarying vec3 vVP;").replace("vObjN = normal;", "vObjN = normal;\n  vVP = mvPosition.xyz;");
  m.fragmentShader = m.fragmentShader.replace("varying vec3 vObjN;", "varying vec3 vObjN;\nvarying vec3 vVP;\nuniform vec3 uGP; uniform vec3 uGC; uniform float uGI; uniform vec2 uFade; uniform vec3 uRA; uniform vec3 uRB; uniform vec2 uRK;")
    .replace("gl_FragColor = vec4(untoneNeutral(col), 1.0);", `
  vec3 gv = uGP - vVP; float gd = length(gv);
  float gx = (dot(n, gv / max(gd, 1e-4)) * 0.85 + 0.15 + 0.5 * uWob * (wiNoise(vObjP * uWobF + uSeed + 3.0) - 0.5)) * uGI / (1.0 + 11.0 * gd * gd);
  gx *= 1.0 - smoothstep(uFade.x, uFade.y, vObjP.y - 7.0 * vObjP.x * vObjP.x);
  float gs = smoothstep(0.12, 0.5, gx), gr = 0.74 * uPitch * gs;
  float gm = max((1.0 - smoothstep(gr - 0.45, gr + 0.45, dd)) * step(0.02, gs), smoothstep(0.75, 1.0, gs));
  col = mix(col, uGC, gm * 0.88);
  float fr = 1.0 - max(dot(n, normalize(-vVP)), 0.0);
  col = mix(col, uRA, uRK.x * smoothstep(0.6, 0.72, fr) * smoothstep(0.1, 0.45, dot(n, normalize(vec3(-0.85, 0.45, 0.0)))));
  col = mix(col, uRB, uRK.y * smoothstep(0.6, 0.72, fr) * smoothstep(0.1, 0.45, dot(n, normalize(vec3(0.9, 0.4, 0.0)))));
  gl_FragColor = vec4(untoneNeutral(col), 1.0);`);
  return m;
};
type Role = { color: string; gold: string; gi?: number; fade?: [number, number]; rim?: [number, number] };
const CLOTH = mixHex(HACKER.hoodie, "#5f78c0", 0.5), SKIN = HACKER.skin;
const ROLES: Record<string, Role> = {
  cloth: { color: CLOTH, gold: mixHex(CLOTH, "#ff9f4a", 0.5), rim: [0.85, 0.75] },
  ribs: { color: mixHex(CLOTH, "#141828", 0.3), gold: mixHex(CLOTH, "#ff9f4a", 0.45), rim: [0.6, 0.6] },
  lining: { color: "#0d1020", gold: "#4a3420", gi: 0.75 },
  face: { color: "#12131f", gold: "#8f5c34", gi: 3.0, fade: [0.118, 0.175] },
  cords: { color: "#cfd6ea", gold: "#ffe0a0" },
  tips: { color: "#9aa4ba", gold: "#ffdf90" },
  skin: { color: SKIN, gold: mixHex(SKIN, "#ffc765", 0.62), gi: 0.95, rim: [0.5, 0.4] },
  nails: { color: mixHex(SKIN, "#ffe9dc", 0.5), gold: "#ffe2ac" },
};
/** a slow swell on every wave of coins (period 22 frames) */
export const wave = (f: number) => 0.5 - 0.5 * Math.cos(((f - D13.cut - 4) / 22) * TAU);
/** how strong the plug glows: the swell, a little more on "biggest" */
const glowK = (f: number) => (0.78 + 0.22 * wave(f)) * (1 + 0.14 * ss(W.biggest - 6, W.biggest + 10, f));

const Figure: React.FC<{ f: number }> = ({ f }) => {
  const stage = useContext(StageCtx), { gl, camera } = useThree();
  const mats = useMemo(() => ({
    bank: Object.fromEntries(Object.keys(ROLES).map((k) => [k, { fill: goldify(makeToon()), plate: goldify(makeToon({ plate: true })) }])), hull: makeHull(), thin: makeHull(),
    ink: new THREE.MeshBasicMaterial({ color: untone(INK) }), stitch: new THREE.MeshBasicMaterial({ color: untone("#93a5d8") }),
  }), []);
  const size = gl.getDrawingBufferSize(new THREE.Vector2()), Wp = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const root: V3 = [FIG_D[0], FIG_D[1] + Math.sin(((f - D13.cut) / 84) * TAU) * 0.004, FIG_D[2]];   // he breathes
  const screen = printScreen(stage, Wp, H, new THREE.Vector3(...root), 4.2);
  const plugV = new THREE.Vector3(root[0] + PLUG[0], root[1] + PLUG[1] + 0.02, root[2] + PLUG[2]).applyMatrix4(camera.matrixWorldInverse), gk = glowK(f);
  Object.entries(ROLES).forEach(([k, r], i) => {
    for (const m of [mats.bank[k].fill, mats.bank[k].plate]) {
      setToon(m, { color: r.color, tint: 0.22, screen, off: { w: 0.005, min: 2, max: 8, push: 0.012 }, seed: 1 + i * 1.7, t0: -0.02, t1: 0.5, shade: k === "skin" ? undefined : mixHex(r.color, "#0a0c1c", 0.55) });
      const u = m.uniforms; u.uGP.value.copy(plugV); u.uGC.value.set(r.gold); u.uGI.value = 1.5 * gk * (r.gi ?? 1); u.uFade.value.set(...(r.fade ?? [9, 10])); u.uRA.value.set("#ffc46a"); u.uRB.value.set("#86a8ff"); u.uRK.value.set(...(r.rim ?? [0, 0]));
    }
  });
  const inkC = untone(INK);
  setHull(mats.hull, { res: [Wp, H], width: 0.0065, pxMin: 3, pxMax: 10, pxScale, seed: 1.3, ink: inkC });
  setHull(mats.thin, { res: [Wp, H], width: 0.0034, pxMin: 2, pxMax: 5, pxScale, seed: 2.3, ink: inkC });
  const part = (k: string, g: THREE.BufferGeometry, hull: "hull" | "thin" | null = "hull", plate = true) => (
    <React.Fragment key={k}>
      <mesh geometry={g} material={mats.bank[k].fill} layers={NOINK} castShadow={k !== "lining"} receiveShadow={k !== "lining" && k !== "face"} frustumCulled={false} />
      {plate ? <mesh geometry={g} material={mats.bank[k].plate} layers={NOINK} renderOrder={1} frustumCulled={false} /> : null}
      {hull ? <mesh geometry={g} material={mats[hull]} layers={NOINK} renderOrder={2} frustumCulled={false} /> : null}
    </React.Fragment>
  );
  const G = figure(), A = openHand(), B = gripHand(), tt = (f - D13.cut) / 30;
  const hand = (h: Hand) => <>{part("skin", h.skin)}{part("nails", h.nails, "thin", false)}<mesh geometry={h.ink} material={mats.ink} layers={NOINK} renderOrder={3} /></>;
  return (
    <group position={root}>
      {part("cloth", G.cloth)}{part("ribs", G.ribs)}{part("lining", G.lining, null, false)}{part("face", G.face, null, false)}{part("cords", G.cords, "thin", false)}{part("tips", G.tips, "thin", false)}
      <mesh geometry={G.ink} material={mats.ink} layers={NOINK} renderOrder={3} /><mesh geometry={G.stitch} material={mats.stitch} layers={NOINK} renderOrder={3} />
      <group position={[WRIST[0][0] + 0.012, WRIST[0][1] + 0.05, WRIST[0][2] + 0.03]} rotation={[-0.12 + 0.03 * Math.sin(tt * 2.1), 0.28 + 0.05 * Math.sin(tt * 1.7), 0.1 + 0.03 * Math.sin(tt * 1.5 + 1)]} scale={KH}>{hand(A)}</group>
      <group position={HAND1} scale={KH}>
        {hand(B)}
        {/* the clean stick, plug up, its blue front to the lens; it swells a little on every wave */}
        <group position={[STICK_IN_HAND[0], STICK_IN_HAND[1] - (USB.x0 * KS) / KH, STICK_IN_HAND[2]]} rotation={[0, 0, Math.PI / 2]}>
          <group rotation={[Math.PI, 0, 0]} scale={(KS * (1 + 0.022 * wave(f))) / KH}><UsbStick clean={1} /></group>
        </group>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- shot 2: the river winds down into the plug
const N2 = 520, LIFE2 = 170;
const curve2 = () => memo("usbD:curve2", () => {
  const x = PLUG[0], y = PLUG[1], z = PLUG[2];
  const pts: V3[] = [[-0.2, 0.15, -5.6], [-0.35, 0.22, -3.4], [-0.62, 0.22, -1.7], [-0.66, 0.3, -0.75], [-0.42, 0.46, -0.48], [0, 0.52, -0.44], [0.42, 0.48, -0.22], [0.6, 0.4, 0.16], [0.53, 0.29, 0.56], [0.31, 0.178, 0.82], [x, 0.116, 0.9], [-0.19, 0.1, 0.82], [-0.305, 0.088, 0.72], [-0.265, 0.045, 0.665], [-0.15, 0.012, 0.675], [-0.05, 0.004, 0.69],
    [x - 0.05, y - 0.012, z + 0.05], [x + 0.005, y + 0.03, z + 0.05], [x + 0.034, y + 0.042, z + 0.004], [x + 0.006, y + 0.04, z - 0.022], [x - 0.008, y + 0.026, z], [x, y + 0.01, z], [x, y - 0.012, z]];
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0] + FIG_D[0], p[1] + FIG_D[1], p[2] + FIG_D[2])), false, "centripetal"); c.arcLengthDivisions = 800; return c;
});
const River2: React.FC<{ f: number }> = ({ f }) => {
  const K = curve2(), tt = (f - D13.cut) / 30;
  const S = memo("usbD:flock2", () => { const r = rng(77); return Array.from({ length: N2 }, (_, i) => ({ ph: (i + r() * 0.8) / N2, a: r() * TAU, rho: Math.sqrt(r()), rot: [r() * TAU, r() * TAU, r() * TAU] as V3, w: [(r() - 0.5) * 5, (r() - 0.5) * 5, (r() - 0.5) * 5] as V3, k: 0.85 + 0.3 * r() })); });
  return (
    <Inst geo={coinLo()} mat={goldMats()} count={N2} fill={(im) => S.forEach((q, i) => {
      const u = (q.ph + (f - D13.cut) / LIFE2) % 1, s = clamp01(u * (1.6 - 0.6 * u));
      K.getPointAt(s, _p); K.getTangentAt(s, _t); _n.crossVectors(_t, UP).normalize(); _b.crossVectors(_n, _t);
      const rd = Math.hypot(_p.x - FIG_D[0] - PLUG[0], _p.y - FIG_D[1] - PLUG[1], _p.z - FIG_D[2] - PLUG[2]);       // how far from the plug
      const rho = Math.min(0.28, 0.078 * rd ** 1.05) * q.rho, c = Math.cos(q.a) * rho, d = Math.sin(q.a) * rho;
      const sc = CD * q.k * (0.2 + 0.8 * ss(0.04, 0.95, rd)) * ss(0, 0.04, s) * (1 - ss(0.994, 1, s));
      setInst(im, i, [_p.x + _n.x * c + _b.x * d, _p.y + _n.y * c + _b.y * d, _p.z + _n.z * c + _b.z * d], [q.rot[0] + q.w[0] * tt, q.rot[1] + q.w[1] * tt, q.rot[2] + q.w[2] * tt], sc);
    })} />
  );
};
/** dark cabinets with rows of small lamps, out of focus: [x, z, turn] */
const RACKS: V3[] = [[1.24, -1.0, -0.3], [-1.28, -2.3, 0.3]];
const Racks: React.FC<{ f: number }> = ({ f }) => {
  const lamps = memo("usbD:rackLamps", () => { const r = rng(15); return RACKS.flatMap((_, k) => Array.from({ length: 44 }, (_x, i) => ({ k, x: -0.24 + (i % 4) * 0.16, y: 0.5 + Math.floor(i / 4) * 0.2, c: ["#5dffb0", "#58b8ff", "#ffb84a", "#58b8ff"][Math.floor(r() * 4)], a: r() * TAU, on: r() > 0.25 }))); });
  const m = M(), at = (k: number, x: number, y: number, z: number): V3 => { const [X, Z, a] = RACKS[k]; return [X + x * Math.cos(a) + z * Math.sin(a), y, Z - x * Math.sin(a) + z * Math.cos(a)]; };
  return (
    <>
      {RACKS.map(([x, z, a], k) => <group key={k} position={[x, 1.4, z]} rotation={[0, a, 0]}><mesh material={m.rack} layers={NOINK}><boxGeometry args={[0.78, 2.8, 0.6]} /></mesh>{Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[0, -0.9 + i * 0.2, 0.31]} material={m.rackF} layers={NOINK}><boxGeometry args={[0.68, 0.15, 0.04]} /></mesh>)}</group>)}
      <Inst geo={memo("usbD:rackLamp", () => new THREE.SphereGeometry(0.024, 10, 8))} mat={memo("usbD:rackLampMat", () => new THREE.MeshBasicMaterial({ color: "#ffffff" }))} count={lamps.length} fill={(im) => lamps.forEach((l, i) => { setInst(im, i, at(l.k, l.x, l.y, 0.345)); setInstColor(im, i, l.c, l.on ? 1.7 + 0.5 * Math.sin(((f - D13.cut) / 30) * 2.2 + l.a) : 0.2); })} />
    </>
  );
};

export const HackerSceneD: React.FC<{ f: number }> = ({ f }) => {
  const k = glowK(f), g = memo("usbD:plugGlow", () => addMat("#ffb84a", 1)), cam = useThree((s) => s.camera);
  g.color.set("#ffb84a").multiplyScalar(0.85 * k);
  const p: V3 = [FIG_D[0] + PLUG[0], FIG_D[1] + PLUG[1], FIG_D[2] + PLUG[2]];
  return (
    <>
      <Backdrop color="#1a2240" fog={["#1a2240", 12, 34]} />
      <Lights f={f} close />
      <SetStatic f={f} />
      <Racks f={f} />
      <Effects f={f} floor={false} />
      <pointLight position={[p[0], p[1] + 0.1, p[2] + 0.12]} color="#ffa62e" intensity={0.95 * k} distance={1.6} decay={1.6} />
      <pointLight position={[p[0] - 0.25, p[1] + 0.05, p[2] + 0.8]} color="#dfe8ff" intensity={1.5} distance={1.5} decay={1.2} />
      <Figure f={f} />
      <River2 f={f} />
      <mesh position={[p[0], p[1] - 0.005, p[2] + 0.02]} quaternion={cam.quaternion} scale={0.36 + 0.05 * wave(f)} geometry={unitPlane()} material={g} layers={NOINK} renderOrder={6} />
    </>
  );
};
