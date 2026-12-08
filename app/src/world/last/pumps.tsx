// What If 03 "Last Human" (agent C): the WATER PUMPING STATION of shot 6b, the morning after the blackout. A tall hall
// of painted blockwork with high windows in the far wall: the sun comes in as slanted beams with dust in them (the
// hall lamps are dead). Three big pump sets in a row, each: a grey-green electric motor (cooling fins, a fan cowl with a
// grille: the fan behind it spins and winds down), an open coupling guard, a blue volute pump on a steel base, the
// suction pipe from the floor and the discharge pipe rising to the header along the wall, with a check valve and a red
// gate-valve wheel; a local stop station on a post (green RUN lamp), yellow rails, floor markings. In the foreground a
// pressure gauge on a branch of the first discharge pipe: its needle falls to zero when the pumps stop.
// Real metres; NOINK. Floor y = 0; the pump sets sit along x at z = 0, motors toward +z.
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { useTex } from "../textures";
import { beamTex } from "../inv/area51";
import { SKY_HDRI } from "../lights";
import { Parts, V3, addBox, addCyl, mergeParts, stdMat, glowMat, haloTex, uvScale, worldUV, cvTex, mesh, rng, memo, grimeTex, Dial, SpinDisc } from "./plantKit";

export const PUMPS = {
  xs: [-4.6, 0, 4.6],          // pump set centres along x
  shaftY: 0.95,                // motor / pump shaft height
  fanZ: 2.36,                  // the fan grille face (motor non-drive end), facing +z
  gauge: [-7.3, 1.36, 4.4] as V3,     // the foreground pressure gauge (face centre), on its sensing line from the floor
  gaugeYaw: -0.62,             // turned toward the camera side (-x, +z)
  sunWorld: [0.25, 0.62, -0.75] as V3,
};
const H = { x: 11, z0: -6.5, z1: 7.5, h: 8.5 };

/** painted blockwork (running bond 0.4 x 0.2 m), one repeat = 1.6 x 1.6 m */
const blockTex = () => cvTex("blockwork", 512, 512, (g) => {
  g.fillStyle = "#cfc6b2"; g.fillRect(0, 0, 512, 512);
  const r = rng(21);
  for (let row = 0; row < 8; row++) for (let k = -1; k < 5; k++) {
    const x = k * 128 + (row % 2 ? 64 : 0), y = row * 64, v = 205 + r() * 16;
    g.fillStyle = `rgb(${v},${v - 6},${v - 20})`; g.fillRect(x + 3, y + 3, 122, 58);
    for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(90,80,60,${0.04 + r() * 0.05})`; g.fillRect(x + 3 + r() * 120, y + 3 + r() * 56, 2 + r() * 6, 1 + r() * 4); }
  }
  // a damp stain band at the bottom
  const gr = g.createLinearGradient(0, 400, 0, 512); gr.addColorStop(0, "rgba(90,80,60,0)"); gr.addColorStop(1, "rgba(90,80,60,0.12)");
  g.fillStyle = gr; g.fillRect(0, 400, 512, 112);
}, { wrap: true });
/** the fan grille: an alpha map of concentric rings + spokes (white = metal) */
const grilleTex = () => cvTex("grille", 256, 256, (g) => {
  g.fillStyle = "#000"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#fff"; g.lineWidth = 7;
  for (let r = 22; r < 128; r += 17) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); }
  g.lineWidth = 9; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 128, 128 + Math.sin(a) * 128); g.stroke(); }
  g.fillStyle = "#fff"; g.beginPath(); g.arc(128, 128, 18, 0, 7); g.fill();
}, { srgb: false });
/** the fan behind the grille: dark hub with 8 pale blades (a spinning flange-like disc map) */
const fanTex = () => cvTex("fan", 256, 256, (g) => {
  g.fillStyle = "#1b1d1e"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.fillStyle = i === 0 ? "#e9e4d4" : "#9aa2a0";
    g.beginPath(); g.moveTo(128 + Math.cos(a - 0.08) * 30, 128 + Math.sin(a - 0.08) * 30);
    g.lineTo(128 + Math.cos(a - 0.2) * 122, 128 + Math.sin(a - 0.2) * 122); g.lineTo(128 + Math.cos(a + 0.18) * 122, 128 + Math.sin(a + 0.18) * 122);
    g.lineTo(128 + Math.cos(a + 0.12) * 30, 128 + Math.sin(a + 0.12) * 30); g.closePath(); g.fill();
  }
  g.fillStyle = "#4a4f51"; g.beginPath(); g.arc(128, 128, 32, 0, 7); g.fill();
}, { mip: true });

// ---------------------------------------------------------------- geometry
const hallGeo = () => memo("pumps-hall", () => {
  const P: Parts = {};
  // walls (far wall with 5 high window openings: x centres -8..8, y [4.6, 7.4])
  const wy0 = 4.6, wy1 = 7.4, wins = [-8, -4, 0, 4, 8], ww = 2.4;
  addBox(P, "wall", [0, wy0 / 2, H.z0], [2 * H.x, wy0, 0.3]);
  addBox(P, "wall", [0, (wy1 + H.h) / 2, H.z0], [2 * H.x, H.h - wy1, 0.3]);
  let x = -H.x;
  for (const c of wins) { addBox(P, "wall", [(x + c - ww / 2) / 2, (wy0 + wy1) / 2, H.z0], [c - ww / 2 - x, wy1 - wy0, 0.3]); x = c + ww / 2; }
  addBox(P, "wall", [(x + H.x) / 2, (wy0 + wy1) / 2, H.z0], [H.x - x, wy1 - wy0, 0.3]);
  for (const c of wins) {
    for (const k of [-1, 0, 1]) addBox(P, "frame", [c + k * ww / 2, (wy0 + wy1) / 2, H.z0 + 0.02], [0.08, wy1 - wy0, 0.12]);
    for (const y of [wy0, (wy0 + wy1) / 2, wy1]) addBox(P, "frame", [c, y, H.z0 + 0.02], [ww, 0.08, 0.12]);
    addBox(P, "sill", [c, wy0 - 0.05, H.z0 + 0.2], [ww + 0.2, 0.08, 0.3]);
  }
  for (const s of [-1, 1]) addBox(P, "wall", [s * (H.x + 0.15), H.h / 2, (H.z0 + H.z1) / 2], [0.3, H.h, H.z1 - H.z0]);
  addBox(P, "wall", [0, H.h / 2, H.z1 + 0.15], [2 * H.x, H.h, 0.3]);
  addBox(P, "roof", [0, H.h + 0.15, (H.z0 + H.z1) / 2], [2 * H.x + 0.6, 0.3, H.z1 - H.z0 + 0.6]);
  for (let xx = -9; xx <= 9; xx += 4.5) addBox(P, "beam", [xx, H.h - 0.35, (H.z0 + H.z1) / 2], [0.3, 0.6, H.z1 - H.z0]);
  // crane rail beams along x + dead high-bay lamps
  for (const z of [-4.5, 4.5]) addBox(P, "beam", [0, 6.6, z], [2 * H.x, 0.4, 0.3]);
  for (const xx of [-6.8, -2.3, 2.3, 6.8]) for (const z of [-1.5, 3.5]) { addCyl(P, "dark", [xx, H.h - 0.65, z], [xx, 6.9, z], 0.02, 5); addCyl(P, "lamp", [xx, 6.6, z], [xx, 6.9, z], 0.36, 16, 0.16); }
  // floor markings and rails
  for (const s of [-1, 1]) addBox(P, "paint", [0, 0.004, s * 2.9], [2 * H.x - 1.4, 0.008, 0.1]);
  for (const c of PUMPS.xs) addBox(P, "paint", [c, 0.004, 0.3], [3.0, 0.008, 0.08]);
  return mergeParts(P);
});
/** one pump set, local space: motor along +z, origin at the floor under the pump volute */
const pumpSetGeo = () => memo("pumps-set", () => {
  const P: Parts = {}, A = PUMPS.shaftY;
  const cz = (k: string, z0: number, z1: number, r: number, r2?: number, seg = 32) => addCyl(P, k, [0, A, z0], [0, A, z1], r, seg, r2);
  // base plate + plinth
  addBox(P, "plinth", [0, 0.12, 0.9], [1.5, 0.24, 3.4]);
  addBox(P, "base", [0, 0.29, 0.9], [1.25, 0.1, 3.2]);
  // pump: volute (fat drum, axis z) + feet + suction from -z + discharge nozzle up
  cz("pump", -0.3, 0.22, 0.58, undefined, 40);
  cz("pump", 0.22, 0.42, 0.34, 0.5, 32);
  addBox(P, "pump", [0, 0.48, -0.04], [0.9, 0.3, 0.5]);
  addCyl(P, "pipe", [0, A, -0.3], [0, A, -1.25], 0.27, 28);
  addCyl(P, "flange", [0, A, -0.36], [0, A, -0.44], 0.36, 28);
  addCyl(P, "flange", [0, A, -1.15], [0, A, -1.23], 0.36, 28);
  addCyl(P, "pipe", [0, A, -1.25], [0, -0.2, -1.25], 0.27, 28);
  addCyl(P, "pipe", [0.36, A + 0.3, -0.04], [0.36, A + 1.0, -0.04], 0.2, 24);
  addCyl(P, "flange", [0.36, A + 0.98, -0.04], [0.36, A + 1.06, -0.04], 0.3, 24);
  // check valve body + discharge riser to the header at y = 4.0, gate valve wheel
  addCyl(P, "valve", [0.36, A + 1.06, -0.04], [0.36, A + 1.6, -0.04], 0.27, 24);
  addCyl(P, "flange", [0.36, A + 1.58, -0.04], [0.36, A + 1.66, -0.04], 0.3, 24);
  addCyl(P, "pipe", [0.36, A + 1.66, -0.04], [0.36, 4.0, -0.04], 0.2, 24);
  addCyl(P, "pipe", [0.36, 4.0, -0.04], [0.36, 4.0, -3.4], 0.2, 24);
  addCyl(P, "valve", [0.36, A + 2.1, -0.04], [0.36, A + 2.6, -0.04], 0.26, 24);
  addCyl(P, "valve", [0.36, A + 2.6, -0.04], [0.36, A + 3.0, -0.04], 0.06, 8);
  { const g = new THREE.TorusGeometry(0.32, 0.03, 8, 28); g.rotateX(Math.PI / 2); g.translate(0.36, A + 3.0, -0.04); (P.wheel ??= []).push(g); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; addCyl(P, "wheel", [0.36 - Math.cos(a) * 0.32, A + 3.0, -0.04 - Math.sin(a) * 0.32], [0.36 + Math.cos(a) * 0.32, A + 3.0, -0.04 + Math.sin(a) * 0.32], 0.015, 6); }
  // coupling: hubs + an open guard frame (orange) with a mesh-less top bar
  cz("shaft", 0.42, 0.95, 0.07, undefined, 16);
  cz("hub", 0.58, 0.68, 0.17, undefined, 24);
  cz("hub", 0.71, 0.81, 0.17, undefined, 24);
  for (const s of [-1, 1]) addBox(P, "guard", [s * 0.24, A, 0.69], [0.03, 0.42, 0.5]);
  addBox(P, "guard", [0, A + 0.23, 0.69], [0.51, 0.03, 0.5]);
  addBox(P, "guard", [0, A - 0.23, 0.69], [0.51, 0.03, 0.5]);
  // motor: body with cooling fins, end shields, feet, terminal box, fan cowl
  cz("motor", 0.95, 2.1, 0.48, undefined, 40);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    if (Math.sin(a) < -0.55) continue;
    addBox(P, "motor", [Math.cos(a) * 0.5, A + Math.sin(a) * 0.5, 1.52], [0.04, 0.06, 1.08], [0, 0, a]);
  }
  cz("motor", 0.88, 0.97, 0.44, 0.5, 40);
  cz("motor", 2.08, 2.18, 0.5, 0.44, 40);
  { const g = new THREE.CylinderGeometry(0.47, 0.47, 0.16, 40, 1, true); g.rotateX(Math.PI / 2); g.translate(0, A, 2.26); (P.cowl ??= []).push(g); }
  for (const s of [-1, 1]) addBox(P, "motor", [s * 0.36, 0.5, 1.5], [0.16, 0.36, 0.9]);
  addBox(P, "motor", [0.0, A + 0.58, 1.3], [0.34, 0.22, 0.42]);
  addCyl(P, "conduit", [0.0, A + 0.69, 1.3], [0.0, 3.6, 1.3], 0.045, 8);
  return mergeParts(P);
});
/** the local stop station (post + yellow box + red mushroom) and the foreground gauge branch */
const extrasGeo = () => memo("pumps-extras", () => {
  const P: Parts = {};
  for (const c of PUMPS.xs) {
    const x = c + 1.15, z = 2.0;
    addCyl(P, "post", [x, 0, z], [x, 1.25, z], 0.04, 8);
    addBox(P, "station", [x, 1.38, z + 0.02], [0.24, 0.32, 0.16]);
    addCyl(P, "mushroom", [x, 1.43, z + 0.1], [x, 1.43, z + 0.15], 0.045, 16);
    addCyl(P, "dark", [x - 0.06, 1.3, z + 0.1], [x - 0.06, 1.3, z + 0.12], 0.02, 12);
  }
  // the foreground gauge on its sensing line: up from a floor box, an elbow, a brass gauge cock behind the dial
  const g = PUMPS.gauge, bz = g[2] - 0.11;
  addBox(P, "post", [g[0], 0.04, bz], [0.22, 0.08, 0.22]);
  addCyl(P, "pipe", [g[0], 0.08, bz], [g[0], g[1] - 0.12, bz], 0.022, 10);
  addCyl(P, "pipe", [g[0], g[1] - 0.12, bz], [g[0], g[1] - 0.12, g[2] - 0.05], 0.022, 10);
  addCyl(P, "brass", [g[0], g[1] - 0.12, g[2] - 0.08], [g[0], g[1] - 0.04, g[2] - 0.05], 0.028, 10);
  addBox(P, "brass", [g[0] + 0.05, g[1] - 0.12, g[2] - 0.06], [0.08, 0.018, 0.018]);
  addCyl(P, "post", [g[0] + 0.03, 0, bz - 0.05], [g[0] + 0.03, g[1] - 0.3, bz - 0.05], 0.018, 8);
  // the yellow rail in front of the row
  for (const xx of [-7.4, -2.3, 2.3, 7.4]) addCyl(P, "rail", [xx, 0, 3.1], [xx, 1.05, 3.1], 0.03, 8);
  addCyl(P, "rail", [-7.4, 1.05, 3.1], [7.4, 1.05, 3.1], 0.03, 8);
  addCyl(P, "rail", [-7.4, 0.55, 3.1], [7.4, 0.55, 3.1], 0.025, 8);
  return mergeParts(P);
});

/** dust motes drifting in the sun beams (additive points), moved during render */
const useDust = () => useMemo(() => {
  const g = new THREE.BufferGeometry(), r = rng(9), N = 420, pts = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pts[i * 3] = (r() - 0.5) * 18; pts[i * 3 + 1] = 0.4 + r() * 6; pts[i * 3 + 2] = -5 + r() * 9; }
  g.setAttribute("position", new THREE.BufferAttribute(pts, 3));
  const m = new THREE.PointsMaterial({ color: new THREE.Color("#ffe8c4").multiplyScalar(1.4), size: 0.018, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
  const p = new THREE.Points(g, m); p.layers.set(NOINK); p.frustumCulled = false;
  return p;
}, []);

export type PumpState = { omega: number; angle: number; run: number; gauge: number; jitter: number };

/** the pump hall at frame f */
export const PumpHall: React.FC<{ f: number; s: PumpState; target?: V3 }> = ({ f, s, target = [-1.5, 1, 0.5] }) => {
  const tex = useTex(["concrete.diff", "concrete.nor", "granular.nor"]);
  const statics = useMemo(() => {
    if (!tex) return null;
    const out: THREE.Object3D[] = [];
    const floor = new THREE.PlaneGeometry(2 * H.x, H.z1 - H.z0); floor.rotateX(-Math.PI / 2); floor.translate(0, 0, (H.z0 + H.z1) / 2); uvScale(floor, (2 * H.x) / 3, (H.z1 - H.z0) / 3);
    out.push(mesh(floor, stdMat({ map: tex["concrete.diff"], normalMap: tex["concrete.nor"], color: "#a9b5a6", rough: 0.55, key: "pfloor" }), [false, true]));
    const hg = hallGeo();
    const wall = worldUV(hg.wall, 1.6);
    out.push(mesh(wall, stdMat({ map: blockTex(), normalMap: tex["granular.nor"], normalScale: 0.4, rough: 0.9, key: "pwall" })),
      mesh(hg.frame, stdMat({ color: "#56606a", rough: 0.5, metal: 0.4, key: "pframe" })), mesh(hg.sill, stdMat({ color: "#a39d90", rough: 0.8, key: "psill" })),
      mesh(hg.roof, stdMat({ color: "#6d6a64", rough: 0.9, key: "proof" })), mesh(hg.beam, stdMat({ color: "#5f6a70", rough: 0.6, metal: 0.4, key: "pbeam" })),
      mesh(hg.dark, stdMat({ color: "#2b2d2e", rough: 0.6, key: "pdark" })), mesh(hg.lamp, stdMat({ color: "#7c8185", rough: 0.4, metal: 0.6, key: "plamp" })),
      mesh(hg.paint, stdMat({ color: "#d8b32f", rough: 0.6, key: "ppaint" }), [false, true]));
    const pg = pumpSetGeo();
    const M = {
      plinth: stdMat({ map: grimeTex(), color: "#9a9c99", rough: 0.85, key: "pplinth" }), base: stdMat({ color: "#3d4246", rough: 0.55, metal: 0.5, key: "pbase" }),
      pump: stdMat({ color: "#2f5d8c", rough: 0.5, metal: 0.2, map: grimeTex(), key: "ppump" }), pipe: stdMat({ color: "#3b6f9b", rough: 0.55, metal: 0.15, map: grimeTex(), key: "ppipe" }),
      flange: stdMat({ color: "#2e5679", rough: 0.5, metal: 0.25, key: "pflange" }), valve: stdMat({ color: "#2f3638", rough: 0.55, metal: 0.4, key: "pvalve" }),
      wheel: stdMat({ color: "#a2271d", rough: 0.5, metal: 0.2, key: "pwheel" }), shaft: stdMat({ color: "#a3a9ac", rough: 0.3, metal: 0.85, key: "pshaft" }),
      hub: stdMat({ color: "#6d7579", rough: 0.4, metal: 0.7, key: "phub" }), guard: stdMat({ color: "#e0762a", rough: 0.55, key: "pguard" }),
      motor: stdMat({ color: "#6f8a74", rough: 0.5, metal: 0.25, map: grimeTex(), key: "pmotor" }), cowl: stdMat({ color: "#5f7864", rough: 0.5, metal: 0.25, key: "pcowl" }),
      conduit: stdMat({ color: "#7b7f80", rough: 0.4, metal: 0.6, key: "pconduit" }),
    } as Record<string, THREE.Material>;
    for (const c of PUMPS.xs) {
      const g = new THREE.Group();
      for (const k of Object.keys(pg)) g.add(mesh(pg[k], M[k]));
      g.position.set(c, 0, 0);
      out.push(g);
    }
    // the discharge header along the far wall
    const head = new THREE.CylinderGeometry(0.32, 0.32, 2 * H.x - 0.6, 28); head.rotateZ(Math.PI / 2); head.translate(0, 4.0, -3.55);
    out.push(mesh(head, M.pipe));
    const eg = extrasGeo();
    out.push(mesh(eg.post, stdMat({ color: "#4a4f52", rough: 0.5, metal: 0.5, key: "ppost" })), mesh(eg.station, stdMat({ color: "#e2b51c", rough: 0.5, key: "pstation" })),
      mesh(eg.mushroom, stdMat({ color: "#c2231a", rough: 0.4, key: "pmush" })), mesh(eg.dark, stdMat({ color: "#1d2a20", rough: 0.4, key: "plampoff" })),
      mesh(eg.pipe, M.pipe), mesh(eg.brass, stdMat({ color: "#b08a3e", rough: 0.35, metal: 0.8, key: "pbrass" })), mesh(eg.rail, stdMat({ color: "#e0b528", rough: 0.5, key: "prail" })));
    // window glass (bright sky beyond)
    for (const c of [-8, -4, 0, 4, 8]) {
      const w = new THREE.PlaneGeometry(2.4, 2.8); w.translate(c, 6.0, H.z0 - 0.05);
      out.push(mesh(w, new THREE.MeshBasicMaterial({ color: new THREE.Color("#dfe9f2").multiplyScalar(1.9) }), [false, false]));
    }
    return out;
  }, [tex]);

  // ---------------- live parts: fans, RUN lamps, sun beams, dust
  const live = useMemo(() => {
    const grille = new THREE.MeshStandardMaterial({ color: "#5f7864", roughness: 0.5, metalness: 0.3, alphaMap: grilleTex(), alphaTest: 0.5, side: THREE.DoubleSide });
    const runMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const runHalo = glowMat("#40ff70", 1, haloTex());
    const beamM = glowMat("#fff0d2", 0.34, beamTex(), THREE.DoubleSide);
    const beams: THREE.Mesh[] = [];
    const sd = new THREE.Vector3(...PUMPS.sunWorld).normalize();
    // each window's shaft: two crossed soft sheets (bright at the glass, fading along the light), so it reads from any side
    const L = 9.5, bg = new THREE.PlaneGeometry(2.2, L); bg.translate(0, -L / 2, 0);
    for (const c of [-8, -4, 0, 4, 8]) for (const turn of [0, Math.PI / 2]) {
      const m = new THREE.Mesh(bg, beamM); m.layers.set(NOINK); m.renderOrder = 6;
      m.position.set(c, 6.0, H.z0 + 0.1);
      // -y along the light travel direction (-sun), then turned about that axis
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), sd.clone().negate()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn));
      beams.push(m);
    }
    return { grille, runMat, runHalo, beams };
  }, []);
  live.runMat.color.set("#1d2a20").lerp(new THREE.Color("#40ff70").multiplyScalar(4), s.run);
  live.runHalo.opacity = 0.7 * s.run;
  const dust = useDust();
  dust.position.set(Math.sin(f * 0.012) * 0.3, Math.sin(f * 0.017) * 0.15 + f * 0.0006, (f * 0.002) % 0.5);
  const grilleGeo = memo("pumps-grille", () => new THREE.CircleGeometry(0.46, 40));
  const haloGeo = memo("pumps-runhalo", () => new THREE.PlaneGeometry(0.16, 0.16));
  const runGeo = memo("pumps-run", () => new THREE.CircleGeometry(0.02, 12));
  return (
    <>
      <HDRI path={SKY_HDRI} intensity={0.4} rotation={0} />
      <LookRig look="day" sunWorld={PUMPS.sunWorld} target={target} shadowSize={13} keyI={3.8} keyColor="#fff1dc" fillI={0.32} sky="#cfdcea" ground="#8d8a80" bg="#dfe9f2" envI={0.36} />
      {statics?.map((o, i) => <primitive key={i} object={o} dispose={null} />)}
      {PUMPS.xs.map((c, i) => (
        <group key={`fan${i}`}>
          <SpinDisc pos={[c, PUMPS.shaftY, PUMPS.fanZ - 0.05]} r={0.42} angle={s.angle + i * 1.3} omega={s.omega * (1 - 0.04 * i)} fan />
          <mesh geometry={grilleGeo} material={live.grille} position={[c, PUMPS.shaftY, PUMPS.fanZ]} layers={NOINK} castShadow />
          <mesh geometry={runGeo} material={live.runMat} position={[c + 1.15 + 0.08, 1.5, 2.0 + 0.101]} layers={NOINK} />
          {s.run > 0.02 ? <mesh geometry={haloGeo} material={live.runHalo} position={[c + 1.23, 1.5, 2.11]} layers={NOINK} renderOrder={5} /> : null}
        </group>
      ))}
      <Dial pos={PUMPS.gauge} rot={[0, PUMPS.gaugeYaw, 0]} d={0.2} v={s.gauge + s.jitter} style={0} red />
      {live.beams.map((b, i) => <primitive key={`bm${i}`} object={b} dispose={null} />)}
      <primitive object={dust} dispose={null} />
    </>
  );
};
