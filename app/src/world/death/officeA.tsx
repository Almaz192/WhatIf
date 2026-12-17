// READY
// What If 10 "Faked Death" (agent A): THE OFFICE of the security-camera company, on a high floor. One set for s2b, s3, s13, s14, s15.
// Metres, y up. Windows with the skyline at z = -3.4, the glass partition with the door (x -0.55..0.55) at z = +3.4 and a lit corridor behind it,
// the monitor wall on the -x wall, shelves with the products on the +x wall. Desk in the middle (top DK.top), YOUR cognac chair at CHAIR (behind it).
//   <Office night door chair={yaw deg} lamp sun coat mug laptop windows partition light />; the lights are part of it, the toon key is a prop.
// Render-safe: geometry, textures and materials once per page (memo), everything else during render; nothing random per frame.
import React from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { memo, rng } from "../util";
import { Parts, V3, box, rbox, cyl, plane, std, glow, canvasTex, StaticParts, ShadowPoint} from "../sleep/nightsKit";

export const OF = { x: 3.6, z0: -3.4, z1: 3.4, H: 2.9, door: 0.55, doorH: 2.25, cor: 5.7 };
export const DK = { x: 1.15, z0: -0.45, z1: 0.45, top: 0.76 };
export const CHAIR: V3 = [0, 0, -1.05];
export const SEATY = 0.5;
const D2R = Math.PI / 180;
const add = (P: Parts, k: string, g0: THREE.BufferGeometry, m?: THREE.Matrix4) => {
  const g = g0.index ? g0.toNonIndexed() : g0.clone();
  for (const a of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(a)) g.deleteAttribute(a);
  if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  if (m) g.applyMatrix4(m);
  (P[k] ??= []).push(g);
};
const at = (p: V3, ry = 0, s = 1, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, "YXZ")), new THREE.Vector3(s, s, s));
const T = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));

// ---------------------------------------------------------------- the products: small security cameras (own design, no logos); they face +z
export const camProduct = (P: Parts, kind: number, m: THREE.Matrix4) => {
  const G = (k: string, g: THREE.BufferGeometry, l: THREE.Matrix4) => add(P, k, g, m.clone().multiply(l));
  const lens = (r: number, l: THREE.Matrix4) => {
    G("camK", new THREE.CylinderGeometry(r, r * 1.04, 0.012, 28), l.clone().multiply(T(0, 0, 0, Math.PI / 2)));
    G("camL", new THREE.TorusGeometry(r * 0.62, r * 0.07, 8, 28), l.clone().multiply(T(0, 0, 0.0065)));
    G("camG", new THREE.SphereGeometry(r * 0.46, 18, 10, 0, 7, 0, Math.PI / 2), l.clone().multiply(T(0, 0, 0.004, Math.PI / 2)));
    G("camR", new THREE.SphereGeometry(r * 0.1, 8, 6), l.clone().multiply(T(0, -r * 0.8, 0.006)));
  };
  if (kind === 0) {        // bullet camera on a foot
    G("camW", new THREE.CylinderGeometry(0.05, 0.055, 0.018, 24), T(0, 0.009, -0.03));
    G("camW", new THREE.CylinderGeometry(0.012, 0.014, 0.09, 12), T(0, 0.06, -0.03));
    G("camW", new THREE.CylinderGeometry(0.042, 0.04, 0.19, 28), T(0, 0.13, 0.02, Math.PI / 2 + 0.1));
    G("camW", new THREE.BoxGeometry(0.094, 0.008, 0.2), T(0, 0.178, 0.04, 0.1));
    lens(0.036, T(0, 0.12, 0.116, 0.1));
  } else if (kind === 1) { // dome
    G("camW", new THREE.CylinderGeometry(0.07, 0.076, 0.035, 32), T(0, 0.0175, 0));
    G("camG", new THREE.SphereGeometry(0.058, 28, 14, 0, 7, 0, Math.PI / 2), T(0, 0.034, 0));
    G("camR", new THREE.SphereGeometry(0.005, 8, 6), T(0, 0.02, 0.074));
    G("camL", new THREE.TorusGeometry(0.02, 0.003, 8, 24), T(0, 0.06, 0.053, -0.5));
  } else if (kind === 2) { // indoor capsule on a foot
    G("camK", new THREE.CylinderGeometry(0.04, 0.044, 0.01, 24), T(0, 0.005, 0)); G("camK", new THREE.CylinderGeometry(0.007, 0.007, 0.05, 10), T(0, 0.035, 0));
    G("camW", new THREE.CapsuleGeometry(0.045, 0.05, 6, 24), T(0, 0.12, 0));
    lens(0.034, T(0, 0.135, 0.044));
  } else {                 // a pan-tilt ball
    G("camW", new THREE.CylinderGeometry(0.052, 0.06, 0.04, 28), T(0, 0.02, 0));
    G("camW", new THREE.SphereGeometry(0.062, 28, 20), T(0, 0.095, 0));
    lens(0.04, T(0, 0.105, 0.055, -0.14));
  }
};

// ---------------------------------------------------------------- the skyline (painted once by day, once by night)
const CW = 3072, CH = 1536, HOR = 820;
const skyline = (night: boolean) => canvasTex(`deathA:sky:${night ? 1 : 0}`, CW, CH, (g) => {
  const r = rng(night ? 12 : 11), s = g.createLinearGradient(0, 0, 0, HOR + 140);
  if (night) { s.addColorStop(0, "#070b1c"); s.addColorStop(0.6, "#141c3e"); s.addColorStop(1, "#4a3a5c"); }
  else { s.addColorStop(0, "#5fa4e0"); s.addColorStop(0.55, "#a9d2f0"); s.addColorStop(1, "#f6e6cc"); }
  g.fillStyle = s; g.fillRect(0, 0, CW, CH);
  if (night) for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(220,230,255,${0.25 + 0.5 * r()})`; g.beginPath(); g.arc(r() * CW, r() * 560, 1.2 + 1.4 * r(), 0, 7); g.fill(); }
  else for (let i = 0; i < 15; i++) {
    const x = r() * CW, y = 110 + r() * 470, w = 130 + r() * 210;
    for (let k = 0; k < 8; k++) {
      const R = w * (0.2 + 0.16 * r()), q = g.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0, "rgba(255,255,255,0.5)"); q.addColorStop(1, "rgba(255,255,255,0)");
      g.save(); g.translate(x + (k - 4) * w * 0.17, y + (r() - 0.5) * 24); g.scale(1, 0.45); g.fillStyle = q; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.restore();
    }
  }
  const L: [number, number, number, number, string[], string][] = night
    ? [[46, 50, 300, 70, ["#232b4e", "#2a3056", "#1f2848"], "#ffcf8a"], [30, 90, 520, 120, ["#171d38", "#1b2240", "#141a32"], "#ffd79a"], [15, 170, 760, 200, ["#0d1226", "#10162c", "#0b0f20"], "#ffc878"]]
    : [[46, 50, 290, 70, ["#a9bfd3", "#b6c6d4", "#9fb6cc"], "#d5e2ec"], [30, 90, 500, 120, ["#8aa0b4", "#c2b29a", "#7f97ae", "#b08f78"], "#dfeaf2"], [15, 170, 720, 200, ["#5f7890", "#a67c62", "#54687e", "#8e8a84"], "#cfe0ec"]];
  for (const [n, wMin, hMax, hMin, cols, win] of L) for (let i = 0; i < n; i++) {
    const w = wMin * (0.8 + 0.9 * r()), x = ((i + r() * 0.8) / n) * (CW + 200) - 100, h = hMin + (hMax - hMin) * Math.pow(r(), 1.5), y0 = HOR + 40 - h;
    g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, y0, w, CH - y0);
    if (r() < 0.35) g.fillRect(x + w * 0.2, y0 - h * 0.09, w * 0.6, h * 0.1);
    if (r() < 0.25) { g.fillRect(x + w * 0.47, y0 - h * 0.28, 5, h * 0.3); if (night) { g.fillStyle = "#ff4a3a"; g.beginPath(); g.arc(x + w * 0.47 + 2, y0 - h * 0.28, 6, 0, 7); g.fill(); } }
    g.fillStyle = "rgba(0,0,0,0.13)"; g.fillRect(x + w * 0.72, y0, w * 0.28, CH - y0);
    const sx = Math.max(13, wMin * 0.15), sy = sx * 1.35, ww = sx * 0.56, wh = sy * 0.56, glassy = r() < 0.3;
    for (let yy = y0 + sy * 0.6; yy < CH; yy += sy) for (let xx = x + sx * 0.45; xx < x + w - ww; xx += sx) {
      const q = r();
      if (night) { if (q < 0.34) { g.globalAlpha = 0.35 + 0.65 * r(); g.fillStyle = q < 0.05 ? "#bcd4ff" : win; g.fillRect(xx, yy, ww, wh); } }
      else { g.globalAlpha = glassy ? 0.75 : 0.3 + 0.35 * q; g.fillStyle = q < 0.12 ? "#fff3d6" : glassy ? win : "#44566a"; g.fillRect(xx, yy, ww, wh); }
      g.globalAlpha = 1;
    }
  }
  const hz = g.createLinearGradient(0, HOR - 190, 0, HOR + 260);
  hz.addColorStop(0, night ? "rgba(120,80,110,0)" : "rgba(246,232,208,0)"); hz.addColorStop(0.5, night ? "rgba(150,96,110,0.2)" : "rgba(246,232,208,0.34)"); hz.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = hz; g.fillRect(0, HOR - 190, CW, 450);
}, [1, 1]);

// ---------------------------------------------------------------- the monitor wall: nine feeds (flat little pictures, a faint camera look)
const FW = 384, FH = 216;
const feed = (g: CanvasRenderingContext2D, i: number) => {
  const R = (c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const disc = (c: string, x: number, y: number, r: number) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const tree = (x: number, y: number, s: number, c = "#4d7f4a") => { R("#5a4634", x - 3 * s, y, 6 * s, 22 * s); disc(c, x, y - 8 * s, 18 * s); };
  const man = (x: number, y: number, s: number, c: string) => { R(c, x - 8 * s, y - 30 * s, 16 * s, 22 * s); R("#2c2f3a", x - 7 * s, y - 8 * s, 5 * s, 18 * s); R("#2c2f3a", x + 2 * s, y - 8 * s, 5 * s, 18 * s); disc("#e2b08c", x, y - 38 * s, 7.5 * s); };
  const car = (x: number, y: number, s: number, c: string) => {
    R(c, x - 34 * s, y - 14 * s, 68 * s, 14 * s); g.fillStyle = c; g.beginPath(); g.moveTo(x - 22 * s, y - 13 * s); g.lineTo(x - 12 * s, y - 27 * s); g.lineTo(x + 12 * s, y - 27 * s); g.lineTo(x + 24 * s, y - 13 * s); g.fill();
    for (const k of [-20, 20]) disc("#16181c", x + k * s, y, 7 * s);
  };
  const BOX = ["#b98a52", "#c79a60", "#8f6a40"];
  if (i === 0) {
    R("#a9d0ea", 0, 0, FW, 110); R("#8dab6e", 0, 96, FW, 40); R("#6b7078", 0, 130, FW, 86); R("#e8e2cf", 60, 40, 130, 80);
    g.fillStyle = "#a4563e"; g.beginPath(); g.moveTo(48, 44); g.lineTo(125, 6); g.lineTo(202, 44); g.fill();
    R("#6d4630", 112, 74, 26, 46); R("#7ea6c6", 76, 60, 24, 22); R("#7ea6c6", 152, 60, 24, 22); tree(250, 86, 1.3); tree(330, 92, 1.1, "#5d8f4e"); car(270, 176, 1.15, "#b9483a");
  }
  if (i === 1) {
    R("#5c626c", 0, 0, FW, FH); for (let k = 0; k < 7; k++) { R("#d9d6c8", 18 + k * 56, 20, 4, 76); R("#d9d6c8", 18 + k * 56, 130, 4, 76); }
    for (const [x, y, c] of [[48, 82, "#3d5f86"], [160, 82, "#d8d3c6"], [216, 82, "#8a3630"], [104, 196, "#3f4a44"], [328, 196, "#c69a3e"]] as [number, number, string][]) car(x, y, 0.72, c); man(260, 170, 0.8, "#d08a3a");
  }
  if (i === 2) {
    R("#d9c7a6", 0, 0, FW, FH); R("#a88b66", 0, 160, FW, 56); R("#5b3a28", 130, 30, 110, 136); R("#7a5138", 142, 44, 38, 50); R("#7a5138", 190, 44, 38, 50); R("#d8b84a", 222, 100, 8, 8);
    R("#c96f4a", 60, 96, 34, 66); disc("#4f8550", 77, 82, 28); R("#b98a52", 280, 130, 56, 40); R("#d9b27e", 280, 130, 56, 6); man(190, 176, 1.25, "#3a6f9a");
  }
  if (i === 3) {
    R("#2b3340", 0, 0, FW, FH);
    for (let y = 0; y < 4; y++) { R("#6a5138", 20, 34 + y * 48, 150, 6); R("#6a5138", 214, 34 + y * 48, 150, 6); for (let x = 0; x < 5; x++) { R(BOX[(x + y) % 3], 26 + x * 28, 10 + y * 48, 24, 24); R(BOX[(x * 2 + y) % 3], 220 + x * 28, 10 + y * 48, 24, 24); } }
    R("#3d4756", 172, 0, 40, FH); man(192, 190, 1.2, "#d08a3a");
  }
  if (i === 4) { R("#e6ebee", 0, 0, FW, 120); R("#b7bec6", 0, 120, FW, 96); R("#9cc4da", 24, 14, 150, 96); R("#dfe9ee", 96, 14, 5, 96); R("#6f5a46", 220, 84, 130, 60); R("#8a7058", 214, 78, 142, 10); man(286, 78, 1.1, "#7a3f6a"); tree(196, 104, 0.9); man(90, 186, 1.25, "#3d4f70"); }
  if (i === 5) {
    R("#12302a", 0, 0, FW, FH); R("#1d4a3e", 0, 130, FW, 86); for (const x of [40, 110, 310, 370]) disc("#2e6b58", x, 110, 40);
    g.fillStyle = "#b8f0d4"; g.beginPath(); g.ellipse(206, 168, 34, 14, 0, 0, 7); g.fill(); disc("#b8f0d4", 240, 152, 11); R("#b8f0d4", 184, 172, 5, 22); R("#b8f0d4", 222, 172, 5, 22);
    g.beginPath(); g.moveTo(233, 144); g.lineTo(236, 132); g.lineTo(242, 143); g.fill(); disc("#ffffff", 243, 150, 2.6);
  }
  if (i === 6) {
    R("#c9b48e", 0, 0, FW, FH); R("#8a5d3a", 0, 150, FW, 66);
    for (let x = 0; x < 6; x++) { R("#6a4630", 12 + x * 62, 18, 54, 100); for (let y = 0; y < 3; y++) for (let k = 0; k < 5; k++) R(["#c8433a", "#2f6f8a", "#e0a63a", "#4a7a52"][(k + y + x) % 4], 16 + x * 62 + k * 9, 24 + y * 32, 7, 22); }
    R("#4b5a6c", 110, 150, 170, 34); man(190, 150, 1, "#507a56");
  }
  if (i === 7) {
    R("#28405a", 0, 0, FW, FH); g.strokeStyle = "#4f7296"; g.lineWidth = 8;
    for (const [a, b, c, d] of [[0, 60, 384, 90], [0, 150, 384, 130], [90, 0, 120, 216], [250, 0, 230, 216]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    for (const [x, y, c] of [[100, 68, "#ffb23e"], [242, 80, "#58e08a"], [114, 146, "#58e08a"], [234, 138, "#ff5a4a"], [320, 86, "#58e08a"], [40, 152, "#ffb23e"]] as [number, number, string][]) { g.globalAlpha = 0.3; disc(c, x, y, 22); g.globalAlpha = 1; disc(c, x, y, 9); }
  }
  if (i === 8) {
    R("#8fb8d8", 0, 0, FW, 90); R("#7d8a76", 0, 84, FW, 30); R("#565c66", 0, 110, FW, 106); for (let k = 0; k < 6; k++) R("#e8e2cc", 20 + k * 66, 158, 36, 6);
    car(96, 148, 1.1, "#e0a63a"); car(290, 204, 1.25, "#39506e"); R("#39414c", 330, 20, 7, 92); R("#39414c", 300, 20, 36, 6); R("#ff4a3a", 296, 22, 10, 14);
  }
  const v = g.createRadialGradient(FW / 2, FH / 2, 70, FW / 2, FH / 2, 240); v.addColorStop(0, "rgba(10,20,40,0.02)"); v.addColorStop(1, "rgba(4,10,24,0.5)"); g.fillStyle = v; g.fillRect(0, 0, FW, FH);
  disc("#ff3b30", 20, 20, 7); g.fillStyle = "rgba(255,255,255,0.7)"; g.fillRect(34, 15, 54, 9);
};
const feedsTex = () => canvasTex("deathA:feeds", FW * 3, FH * 3, (g) => { for (let i = 0; i < 9; i++) { g.save(); g.translate((i % 3) * FW, Math.floor(i / 3) * FH); g.beginPath(); g.rect(0, 0, FW, FH); g.clip(); feed(g, i); g.restore(); } });
const rugTex = () => canvasTex("deathA:rug", 512, 512, (g) => {
  const r = rng(5);
  g.fillStyle = "#3c4f5e"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "#e6d8bc"; g.lineWidth = 10; g.strokeRect(26, 26, 460, 460); g.lineWidth = 4; g.strokeRect(48, 48, 416, 416);
  for (let i = 0; i < 14; i++) { g.fillStyle = ["#d9895f", "#e6d8bc", "#5d7c8c", "#c8a24c"][i % 4]; g.globalAlpha = 0.5; g.save(); g.translate(80 + r() * 350, 80 + r() * 350); g.rotate(r() * 3); g.fillRect(-40, -6, 80, 12); g.restore(); }
  g.globalAlpha = 1; for (let k = 0; k < 14000; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.07 * r()})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
});
/** long oak boards, quiet contrast */
const floorTex = () => canvasTex("deathA:floor", 1024, 1024, (g) => {
  const r = rng(6), n = 10, w = 1024 / n;
  for (let i = 0; i < n; i++) { const off = r() * 512; for (let j = -1; j < 3; j++) {
    const y = j * 512 + off, k = 0.93 + 0.13 * r(); g.fillStyle = `rgb(${150 * k},${106 * k},${72 * k})`; g.fillRect(i * w, y, w, 512);
    g.strokeStyle = "rgba(60,34,16,0.13)"; g.lineWidth = 2; for (let q = 0; q < 6; q++) { const x = i * w + 10 + q * 15 + r() * 6; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 6, y + 160, x - 6, y + 340, x + 2, y + 512); g.stroke(); }
    g.fillStyle = "rgba(40,22,10,0.4)"; g.fillRect(i * w, y, w, 3); } g.fillStyle = "rgba(40,22,10,0.4)"; g.fillRect(i * w, 0, 3, 1024); }
}, [1 / 2, 1 / 2]);
const artTex = (k: number) => canvasTex(`deathA:art${k}`, 384, 512, (g) => {
  g.fillStyle = ["#f0e6d2", "#e7dcc8", "#f0e6d2"][k]; g.fillRect(0, 0, 384, 512);
  const c = [["#d95f3e", "#2f6f73", "#dda13a"], ["#27395c", "#dda13a", "#d95f3e"], ["#2f6f73", "#e8b4a0", "#27395c"]][k];
  g.fillStyle = c[0]; g.beginPath(); g.arc(150 + 40 * k, 180, 92, 0, 7); g.fill(); g.fillStyle = c[1]; g.beginPath(); g.moveTo(30, 470); g.lineTo(180 + 20 * k, 220); g.lineTo(354, 470); g.fill();
  g.globalAlpha = 0.85; g.fillStyle = c[2]; g.fillRect(60, 360, 264, 46); g.globalAlpha = 1;
});

// ---------------------------------------------------------------- the fixed set
const mats = () => memo("deathA:office:m", () => ({
  floor: new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.42 }), rug: new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 1 }),
  wall: std("#e4ddd0", 0.9), wallD: std("#31424d", 0.85), ceil: std("#efeae0", 0.95), panel: std("#8a5d3c", 0.6), panelD: std("#5d3c26", 0.65), slat: std("#a87448", 0.6),
  frame: std("#23262b", 0.45, 0.5), metal: std("#8d9298", 0.35, 0.7), wood: std("#9a6638", 0.62), woodD: std("#4a2f1e", 0.6), legs: std("#202328", 0.5, 0.4),
  camW: std("#eceae4", 0.35), camK: std("#14161a", 0.25, 0.2), camG: std("#0b0e14", 0.06, 0.3, { envMapIntensity: 2 }), camL: glow("#4fb4ff", 1.6), camR: glow("#ff3a2c", 2.2),
  bez: std("#0d0f13", 0.4, 0.3), paper: std("#f5f1e6", 0.9), paperB: std("#e9dfc8", 0.9), black: std("#1b1d22", 0.55), coral: std("#e2704f", 0.5), pot: std("#e9e2d4", 0.7),
  green: std("#4f8a52", 0.8, 0, { side: THREE.DoubleSide }), greenD: std("#356b45", 0.8, 0, { side: THREE.DoubleSide }),
  b1: std("#c8503c", 0.7), b2: std("#2f6f8a", 0.7), b3: std("#e0a63a", 0.7), b4: std("#4a7a52", 0.7), b5: std("#ece4d2", 0.7), camel: std("#bd8f58", 0.95), camelD: std("#8f6a3e", 0.95), brass: std("#c79a4c", 0.35, 0.6),
  sofa: std("#50707a", 0.95), sofaD: std("#3d5862", 0.95), cush: std("#dda13a", 0.95), led: glow("#ffe6bc", 1.5), down: glow("#fff0d4", 1.8),
  art0: new THREE.MeshStandardMaterial({ map: artTex(0), roughness: 0.8 }), art1: new THREE.MeshStandardMaterial({ map: artTex(1), roughness: 0.8 }), art2: new THREE.MeshStandardMaterial({ map: artTex(2), roughness: 0.8 }),
} as Record<string, THREE.Material>));
const pane = () => memo("deathA:pane", () => new THREE.MeshStandardMaterial({ color: "#bcd8e4", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.08, depthWrite: false, envMapIntensity: 0.4 }));
const leaves = (P: Parts, c: V3, n: number, len: number, seed: number) => {
  const r = rng(seed), shape = new THREE.Shape(); shape.moveTo(0, 0); shape.bezierCurveTo(0.2, 0.25, 0.17, 0.75, 0, 1); shape.bezierCurveTo(-0.17, 0.75, -0.2, 0.25, 0, 0);
  for (let i = 0; i < n; i++) {
    const g = new THREE.ShapeGeometry(shape, 6), p = g.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j < p.count; j++) { const y = p.getY(j); p.setZ(j, 0.5 * y * y - 0.6 * Math.abs(p.getX(j))); }
    g.computeVertexNormals();
    const L = len * (0.7 + 0.5 * r());
    const m = new THREE.Matrix4().makeTranslation(...c).multiply(new THREE.Matrix4().makeRotationY((i / n) * 6.283 + r())).multiply(new THREE.Matrix4().makeRotationX(0.12 + 0.75 * r())).multiply(new THREE.Matrix4().makeScale(L, L, L));
    add(P, i % 3 ? "green" : "greenD", g, m);
  }
};
const plantPot = (P: Parts, c: V3, s: number, seed: number) => {
  cyl(P, "pot", c, 0.13 * s, 0.17 * s, 0.32 * s, 26); cyl(P, "woodD", [c[0], c[1] + 0.3 * s, c[2]], 0.155 * s, 0.155 * s, 0.025 * s, 20);
  leaves(P, [c[0], c[1] + 0.31 * s, c[2]], 22, 0.75 * s, seed);
};

function windowParts(): Parts {
  const P: Parts = {}, { x: X, z0 } = OF, H = OF.H;
  box(P, "frame", [-X, X], [0.001, 0.07], [z0 - 0.06, z0 + 0.04]); box(P, "frame", [-X, X], [H - 0.16, H - 0.001], [z0 - 0.06, z0 + 0.04]);
  for (const x of [-X + 0.04, -1.8, 0, 1.8, X - 0.04]) box(P, "frame", [x - 0.032, x + 0.032], [0.07, H - 0.16], [z0 - 0.05, z0 + 0.03]);
  box(P, "frame", [-X, X], [0.72, 0.76], [z0 - 0.04, z0 + 0.02]);
  return P;
}
function partitionParts(): Parts {
  const P: Parts = {}, { x: X, z1, door: D, doorH } = OF, H = OF.H, a: [number, number] = [z1, z1 + 0.06];
  for (const s of [-1, 1]) {           // solid ends with art, a glass middle with slim mullions
    const e: [number, number] = s < 0 ? [-X, -2.35] : [2.35, X];
    box(P, "wallD", e, [0, H], [z1, z1 + 0.14]);
    rbox(P, "woodD", [s * 2.95, 1.62, z1 - 0.015], [0.66, 0.86, 0.035], 0.006); plane(P, s < 0 ? "art0" : "art1", [s * 2.95, 1.62, z1 - 0.038], 0.58, 0.78, [0, Math.PI, 0]);
    for (const x of [D + 0.025, 1.45, 2.33]) box(P, "frame", [s * x - 0.022, s * x + 0.022], [0, H], a);
    box(P, "frame", s < 0 ? [-2.35, -D] : [D, 2.35], [0, 0.08], [a[0] + 0.002, a[1] - 0.002]);
  }
  box(P, "frame", [-2.35, 2.35], [H - 0.1, H], [a[0] + 0.002, a[1] - 0.002]); box(P, "frame", [-2.35, 2.35], [doorH, doorH + 0.05], [a[0] + 0.004, a[1] - 0.004]);
  const c = OF.cor;                    // the corridor
  box(P, "panel", [-X - 2, X + 2], [0, H], [c, c + 0.1]); for (let i = 0; i < 34; i++) box(P, "slat", [-5.4 + i * 0.32, -5.4 + i * 0.32 + 0.2], [0.1, H - 0.1], [c - 0.025, c + 0.01]);
  for (const [x, k] of [[-2.1, "art2"], [1.75, "art0"]] as [number, string][]) { rbox(P, "frame", [x, 1.55, c - 0.05], [0.84, 1.1, 0.04], 0.006); plane(P, k, [x, 1.55, c - 0.076], 0.76, 1.02, [0, Math.PI, 0]); }
  for (const x of [-3.0, -1.0, 1.0, 3.0]) cyl(P, "down", [x, H - 0.03, 4.6], 0.08, 0.08, 0.02, 20);
  plantPot(P, [2.65, 0, 5.2], 1.35, 4); plantPot(P, [-1.15, 0, 5.3], 1.1, 8);
  rbox(P, "sofaD", [-2.3, 0.26, 5.2], [1.3, 0.2, 0.5], 0.05); for (const x of [-2.85, -1.75]) box(P, "legs", [x - 0.02, x + 0.02], [0, 0.17], [5.0, 5.4]);
  return P;
}
function roomParts(): Parts {
  const P: Parts = {}, { x: X, z0, z1 } = OF, H = OF.H, r = rng(21);
  box(P, "floor", [-X - 2, X + 2], [-0.05, 0], [z0 - 0.1, OF.cor + 0.1]);
  box(P, "ceil", [-X - 2, X + 2], [H, H + 0.06], [z0 - 0.1, OF.cor + 0.1]);
  for (const z of [-2.1, 0.0, 2.1]) box(P, "led", [-2.2, 2.2], [H - 0.02, H - 0.004], [z - 0.035, z + 0.035]);
  // ---- the monitor wall (-x)
  box(P, "wallD", [-X - 0.1, -X], [0, H], [z0, z1]);
  const mx = -X + 0.07, mz = -0.75, W = 1.06, HH = 0.6;
  rbox(P, "bez", [-X + 0.025, 1.72, mz], [0.05, 3 * HH + 0.1, 3 * W + 0.1], 0.01);
  for (let i = 0; i < 9; i++) rbox(P, "bez", [mx, 1.72 + (1 - Math.floor(i / 3)) * HH, mz - ((i % 3) - 1) * W], [0.05, HH - 0.02, W - 0.02], 0.008);
  rbox(P, "panelD", [-X + 0.24, 0.36, mz], [0.44, 0.56, 3.5], 0.015); for (const z of [-1.9, -0.75, 0.4]) box(P, "brass", [-X + 0.462, -X + 0.472], [0.4, 0.42], [z - 0.12, z + 0.12]);
  for (const [z, k] of [[-2.2, 1], [-1.7, 3], [0.1, 2], [0.65, 0]] as [number, number][]) camProduct(P, k, at([-X + 0.26, 0.642, z], Math.PI / 2, 1.1));
  for (let i = 0; i < 5; i++) rbox(P, `b${1 + (i % 5)}`, [-X + 0.22, 0.642 + 0.014 + i * 0.028, -0.85], [0.2, 0.026, 0.3 - 0.012 * i], 0.004, 0.1 * (i % 3));
  // the corner by the door: a sofa
  rbox(P, "sofa", [-3.05, 0.27, 2.3], [0.85, 0.26, 1.55], 0.07); rbox(P, "sofa", [-3.42, 0.56, 2.3], [0.24, 0.62, 1.55], 0.08); for (const z of [1.5, 3.1]) rbox(P, "sofa", [-3.05, 0.42, z], [0.85, 0.36, 0.18], 0.07);
  rbox(P, "cush", [-3.18, 0.56, 1.85], [0.16, 0.36, 0.36], 0.07, 0.2); rbox(P, "paperB", [-3.18, 0.56, 2.75], [0.16, 0.36, 0.36], 0.07, -0.2);
  // ---- the product shelves (+x)
  box(P, "wall", [X, X + 0.1], [0, H], [z0, z1]);
  const sx: [number, number] = [X - 0.36, X - 0.002];
  box(P, "panel", [X - 0.03, X - 0.004], [0.06, 2.48], [-2.49, 2.49]);
  for (const z of [-2.5, -1.25, 0, 1.25, 2.5]) box(P, "woodD", sx, [0, 2.53], [z - 0.02, z + 0.02]);
  for (const y of [0.06, 0.5, 0.98, 1.46, 1.94, 2.5]) { box(P, "woodD", [sx[0] + 0.004, sx[1] - 0.001], [y - 0.02, y + 0.02], [-2.48, 2.48]); if (y > 0.6) box(P, "led", [X - 0.06, X - 0.045], [y - 0.034, y - 0.022], [-2.45, 2.45]); }
  for (let c = 0; c < 4; c++) [0.08, 0.52, 1.0, 1.48, 1.96].forEach((y, j) => {
    const zc = -1.875 + c * 1.25, t = (c * 2 + j * 3) % 5;
    if (j === 0) { for (const dz of [-0.28, 0.28]) rbox(P, "panelD", [X - 0.2, y + 0.16, zc + dz], [0.3, 0.32, 0.5], 0.01); return; }
    if (t === 0) { for (let i = 0; i < 11; i++) rbox(P, `b${1 + Math.floor(r() * 5)}`, [X - 0.17, y + 0.13 + 0.015 * (i % 3), zc - 0.45 + i * 0.062], [0.19, 0.25 + 0.03 * (i % 3), 0.048], 0.004); camProduct(P, 1, at([X - 0.2, y, zc + 0.4], -Math.PI / 2, 1.2)); }
    else if (t === 1) { for (const [dz, k] of [[-0.34, 0], [0.02, 2], [0.36, 3]] as [number, number][]) camProduct(P, k, at([X - 0.22, y, zc + dz], -Math.PI / 2 + dz * 0.4, 1.45)); }
    else if (t === 2) { for (let i = 0; i < 3; i++) rbox(P, ["camW", "b5", "camW"][i], [X - 0.19, y + 0.11, zc - 0.36 + i * 0.25], [0.2, 0.22, 0.2], 0.01); camProduct(P, 3, at([X - 0.21, y, zc + 0.42], -Math.PI / 2, 1.4)); }
    else if (t === 3) { cyl(P, "pot", [X - 0.19, y, zc - 0.3], 0.06, 0.08, 0.13, 18); leaves(P, [X - 0.19, y + 0.12, zc - 0.3], 12, 0.26, 3 + c + j); camProduct(P, 0, at([X - 0.22, y, zc + 0.12], -Math.PI / 2 + 0.2, 1.5)); camProduct(P, 1, at([X - 0.2, y, zc + 0.44], -Math.PI / 2, 1.2)); }
    else { cyl(P, "brass", [X - 0.19, y, zc + 0.3], 0.06, 0.05, 0.03, 18); cyl(P, "brass", [X - 0.19, y + 0.03, zc + 0.3], 0.015, 0.05, 0.16, 16); for (let i = 0; i < 6; i++) rbox(P, `b${1 + Math.floor(r() * 5)}`, [X - 0.18, y + 0.022 + i * 0.036, zc - 0.28], [0.2, 0.034, 0.34 - 0.02 * (i % 3)], 0.004, 0.08 * ((i % 3) - 1)); }
  });
  // ---- rug, plants
  box(P, "rug", [-1.9, 1.9], [0.004, 0.016], [-1.9, 1.35]);
  { const g = P.rug[0], p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 1.9) / 3.8, (p.getZ(i) + 1.9) / 3.25); }
  plantPot(P, [-3.05, 0, -2.85], 1.5, 2); plantPot(P, [2.75, 0, -2.95], 1.2, 5); plantPot(P, [2.9, 0, 3.0], 1.3, 9);
  // ---- the desk
  const d = DK, t = d.top;
  rbox(P, "wood", [0, t - 0.025, 0], [2 * d.x, 0.05, d.z1 - d.z0], 0.012);
  for (const s of [-1, 1]) { for (const z of [-0.355, 0.355]) box(P, "legs", [s * 1.02 - 0.025, s * 1.02 + 0.025], [0, t - 0.05], [z - 0.025, z + 0.025]); box(P, "legs", [s * 1.02 - 0.023, s * 1.02 + 0.023], [0.02, 0.06], [-0.33, 0.33]); }
  box(P, "woodD", [-0.99, 0.99], [0.3, t - 0.05], [0.28, 0.305]);
  // things that live on it: pens, papers, two notebooks, a product sample
  const L = d.top;
  cyl(P, "black", [-1.0, L, -0.3], 0.036, 0.038, 0.1, 18);
  for (const [dx, dz, k, a] of [[0.01, 0.01, "b1", 0.14], [-0.012, 0, "b3", -0.1], [0, -0.014, "b2", 0.05], [0.012, -0.01, "black", 0.2]] as [number, number, string, number][]) cyl(P, k, [-1.0 + dx, L + 0.03, -0.3 + dz], 0.0045, 0.0045, 0.14, 8, [a, 0, a * 0.8]);
  for (let i = 0; i < 4; i++) rbox(P, i % 2 ? "paper" : "paperB", [-0.96, L + 0.003 + i * 0.005, 0.18], [0.22, 0.0045, 0.3], 0.001, 0.05 * i);
  rbox(P, "b2", [0.98, L + 0.011, 0.24], [0.17, 0.022, 0.24], 0.004, -0.12); rbox(P, "b1", [0.985, L + 0.031, 0.235], [0.15, 0.018, 0.21], 0.004, 0.08);
  return P;
}
/** the chair: high back, cognac leather (its seat faces +z at yaw 0) */
function chairParts(): Parts {
  const P: Parts = {}, S = SEATY;
  for (let i = 0; i < 5; i++) { const ry = new THREE.Matrix4().makeRotationY((i / 5) * Math.PI * 2); add(P, "metal", new THREE.BoxGeometry(0.045, 0.03, 0.3), ry.clone().multiply(T(0, 0.09, 0.15, 0.1))); add(P, "black", new THREE.SphereGeometry(0.033, 12, 10), ry.clone().multiply(T(0, 0.033, 0.3))); }
  cyl(P, "metal", [0, 0.09, 0], 0.035, 0.028, 0.32, 16);
  rbox(P, "lea", [0, S - 0.055, 0.02], [0.56, 0.11, 0.54], 0.045); rbox(P, "leaD", [0, S - 0.115, 0.01], [0.48, 0.04, 0.46], 0.015);
  const B = T(0, S + 0.02, -0.25, -0.09);      // the back: three padded bands on a shell, leaning a little
  const pad = (y: number, h: number, w: number, k: string, dz = 0, th = 0.1) => { const Q: Parts = {}; rbox(Q, "x", [0, 0, 0], [w, h, th], 0.045); add(P, k, Q.x[0], B.clone().multiply(T(0, y, dz))); };
  pad(0.45, 0.94, 0.58, "leaD", -0.045, 0.06); pad(0.17, 0.3, 0.55, "lea"); pad(0.46, 0.29, 0.56, "lea"); pad(0.77, 0.32, 0.54, "lea", 0.004, 0.11);
  // the shell from behind: a seam frame and a brass handle, so the back is not a plain slab
  const back = (k: string, w: number, h: number, x: number, y: number, t: number) => { const Q: Parts = {}; rbox(Q, "x", [0, 0, 0], [w, h, t], 0.004); add(P, k, Q.x[0], B.clone().multiply(T(x, y, -0.077))); };
  back("lea", 0.46, 0.8, 0, 0.45, 0.012); for (const y of [0.22, 0.45, 0.68]) back("leaD", 0.44, 0.012, 0, y, 0.018); back("metal", 0.17, 0.022, 0, 0.83, 0.03);
  for (const x of [-0.12, 0.12]) back("leaD", 0.01, 0.78, x, 0.45, 0.017);
  for (const s of [-1, 1]) { rbox(P, "lea", [s * 0.315, S + 0.21, 0.0], [0.065, 0.05, 0.36], 0.022); rbox(P, "metal", [s * 0.315, S + 0.07, -0.02], [0.028, 0.26, 0.05], 0.01); rbox(P, "metal", [s * 0.29, S - 0.06, -0.02], [0.08, 0.025, 0.05], 0.008); }
  return P;
}
const chairM = () => memo("deathA:chairM", () => ({ lea: std("#a9602f", 0.5), leaD: std("#7c421f", 0.6), metal: std("#85898e", 0.35, 0.7), black: std("#1b1d22", 0.6), paper: std("#fff") } as Record<string, THREE.Material>));
export const YourChair: React.FC<{ position?: V3; yaw?: number; sy?: number }> = ({ position = CHAIR, yaw = 0, sy = 1 }) => <group position={position} rotation={[0, yaw * D2R, 0]} scale={[1, sy, 1]}><StaticParts id="deathA:chair" build={chairParts} mats={chairM()} /></group>;

/** a camel coat on a stand: "you" */
function coatParts(): Parts {
  const P: Parts = {};
  cyl(P, "woodD", [0, 0, 0], 0.17, 0.15, 0.03, 24); cyl(P, "woodD", [0, 0.03, 0], 0.018, 0.016, 1.72, 12);
  for (let i = 0; i < 4; i++) add(P, "woodD", new THREE.CylinderGeometry(0.009, 0.012, 0.17, 8), new THREE.Matrix4().makeRotationY((i / 4) * 6.283 + 0.5).multiply(T(0, 1.7, 0.06, 0.9)));
  const g = new THREE.CylinderGeometry(0.2, 0.3, 1.0, 40, 12, true), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + 0.07 * Math.sin(a * 7) * (0.5 - y), top = y > 0.32 ? Math.sqrt(Math.max(0.05, 1 - ((y - 0.32) / 0.19) ** 2)) : 1;
    p.setXYZ(i, p.getX(i) * f * (0.35 + 0.65 * top), y, p.getZ(i) * 0.5 * f * (0.4 + 0.6 * top));
  }
  g.computeVertexNormals(); g.translate(0, 1.13, 0.02); add(P, "camel", g);
  for (const s of [-1, 1]) { add(P, "camel", new THREE.CapsuleGeometry(0.062, 0.52, 6, 16), T(s * 0.235, 1.1, 0.02, 0.05, 0, s * 0.1)); add(P, "camelD", new THREE.BoxGeometry(0.07, 0.34, 0.012), T(s * 0.05, 1.36, 0.115, -0.08, 0, s * -0.22)); }
  add(P, "camelD", new THREE.BoxGeometry(0.008, 0.75, 0.01), T(0, 0.95, 0.165)); for (const y of [0.85, 1.02, 1.19]) add(P, "woodD", new THREE.CylinderGeometry(0.014, 0.014, 0.01, 14), T(0.045, y, 0.165, Math.PI / 2));
  return P;
}
const mugM = () => memo("deathA:mugM", () => ({ c: std("#e2704f", 0.4), in: std("#3a2016", 0.5) }));
export const CoralMug: React.FC<{ position: V3; rotY?: number }> = ({ position, rotY = 0 }) => {
  const m = mugM();
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh material={m.c} position={[0, 0.048, 0]} castShadow receiveShadow layers={NOINK}><cylinderGeometry args={[0.042, 0.04, 0.096, 28]} /></mesh>
      <mesh material={m.in} position={[0, 0.0975, 0]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK}><circleGeometry args={[0.036, 24]} /></mesh>
      <mesh material={m.c} position={[0.05, 0.05, 0]} castShadow layers={NOINK}><torusGeometry args={[0.026, 0.008, 10, 22]} /></mesh>
    </group>
  );
};
const lampM = () => memo("deathA:lampM", () => ({ arm: std("#c79a4c", 0.35, 0.6), shade: std("#1f3d3a", 0.5, 0.1, { side: THREE.DoubleSide }), on: glow("#ffe2a8", 3.2), off: std("#e8e2d2", 0.6) }));
export const LAMP: V3 = [0.86, DK.top, -0.28];
const DeskLamp: React.FC<{ on: number }> = ({ on }) => {
  const m = lampM();
  return (
    <group position={LAMP}>
      <mesh material={m.arm} position={[0, 0.011, 0]} castShadow layers={NOINK}><cylinderGeometry args={[0.07, 0.075, 0.022, 28]} /></mesh>
      <mesh material={m.arm} position={[0, 0.19, 0]} castShadow layers={NOINK}><cylinderGeometry args={[0.008, 0.008, 0.36, 12]} /></mesh>
      <group position={[-0.05, 0.37, 0.02]} rotation={[0, 0, -0.25]}>
        <mesh material={m.shade} castShadow layers={NOINK}><cylinderGeometry args={[0.045, 0.115, 0.12, 30, 1, true]} /></mesh>
        <mesh material={on > 0 ? m.on : m.off} position={[0, -0.02, 0]} layers={NOINK}><sphereGeometry args={[0.035, 16, 12]} /></mesh>
      </group>
    </group>
  );
};

/** his photo on the desk: the two of them (a drawing) */
const photoTex = () => canvasTex("deathA:photo", 192, 256, (g) => {
  g.fillStyle = "#9cc8dc"; g.fillRect(0, 0, 192, 256); g.fillStyle = "#7fae6a"; g.fillRect(0, 170, 192, 86);
  for (const [x, h, s, c] of [[70, "#3a2722", "#f1c6a2", "#e2704f"], [126, "#8a3a22", "#f3c9a8", "#1f6b5c"]] as [number, string, string, string][]) {
    g.fillStyle = c; g.beginPath(); g.ellipse(x, 232, 44, 60, 0, 0, 7); g.fill(); g.fillStyle = h; g.beginPath(); g.arc(x, 122, 37, 0, 7); g.fill(); if (x > 100) g.fillRect(x - 37, 120, 74, 64);
    g.fillStyle = s; g.beginPath(); g.ellipse(x, 136, 27, 32, 0, 0, 7); g.fill(); g.fillStyle = "#2b1b12"; g.beginPath(); g.arc(x - 10, 132, 3.5, 0, 7); g.arc(x + 10, 132, 3.5, 0, 7); g.fill();
    g.strokeStyle = "#2b1b12"; g.lineWidth = 3; g.beginPath(); g.arc(x, 142, 10, 0.3, 2.8); g.stroke();
  }
});
const photoM = () => memo("deathA:photoM", () => ({ f: std("#c79a4c", 0.4, 0.5), p: new THREE.MeshStandardMaterial({ map: photoTex(), roughness: 0.5 }) }));
export const Photo: React.FC<{ p: V3; yaw: number }> = ({ p, yaw }) => {
  const m = photoM();
  return <group position={p} rotation={[0, yaw, 0]}><group position={[0, 0.088, 0]} rotation={[-0.2, 0, 0]}><mesh material={m.f} castShadow layers={NOINK}><boxGeometry args={[0.135, 0.175, 0.012]} /></mesh><mesh material={m.p} position={[0, 0, 0.0085]} layers={NOINK}><planeGeometry args={[0.112, 0.15]} /></mesh></group></group>;
};
/** his closed laptop */
const lapM = () => memo("deathA:lapM", () => std("#a9adb3", 0.35, 0.6));
const Laptop: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => <group position={p} rotation={[0, yaw, 0]}>{[0.006, 0.0165].map((y, i) => <mesh key={i} material={lapM()} position={[0, y, 0]} castShadow receiveShadow layers={NOINK}><boxGeometry args={[0.33, i ? 0.006 : 0.012, 0.23]} /></mesh>)}</group>;

/** a small rack of products for the foreground of s2b */
export const CamRack: React.FC<{ id: string; position: V3; yaw?: number; kinds: number[]; gap?: number; scale?: number; face?: number }> = ({ id, position, yaw = 0, kinds, gap = 0.3, scale = 1.6, face = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <StaticParts id={`deathA:rack:${id}`} mats={mats()} build={() => {
      const P: Parts = {}, w = gap * kinds.length;
      rbox(P, "woodD", [0, -0.02, 0], [w + 0.1, 0.04, 0.32], 0.008); rbox(P, "legs", [0, -0.5, 0], [w * 0.9, 0.92, 0.24], 0.01);
      kinds.forEach((k, i) => camProduct(P, k, at([(i - (kinds.length - 1) / 2) * gap, 0.001, 0], face + 0.25 * (i % 2 ? -1 : 1), scale)));
      return P;
    }} />
  </group>
);

// ---------------------------------------------------------------- <Office>
const M2 = () => memo("deathA:office:m2", () => ({
  day: new THREE.MeshBasicMaterial({ map: skyline(false), fog: false, color: new THREE.Color(1.3, 1.3, 1.3) }), night: new THREE.MeshBasicMaterial({ map: skyline(true), fog: false, color: new THREE.Color(1.25, 1.25, 1.25) }),
  feeds: new THREE.MeshBasicMaterial({ map: feedsTex(), color: new THREE.Color(1.15, 1.15, 1.15) }), feedsN: new THREE.MeshBasicMaterial({ map: feedsTex(), color: new THREE.Color(0.8, 0.85, 0.95) }),
}));
const feedGeo = () => memo("deathA:feedGeo", () => {
  const W = 1.06, HH = 0.6, n = 54, pos = new Float32Array(n * 3), uvs = new Float32Array(n * 2);
  for (let i = 0; i < 9; i++) {
    const c = i % 3, r = Math.floor(i / 3), g0 = new THREE.PlaneGeometry(W - 0.06, HH - 0.06), uv = g0.attributes.uv as THREE.BufferAttribute;
    for (let k = 0; k < 4; k++) uv.setXY(k, (c + uv.getX(k)) / 3, (2 - r + uv.getY(k)) / 3);
    g0.rotateY(Math.PI / 2); g0.translate(-OF.x + 0.101, 1.72 + (1 - r) * HH, -0.75 - (c - 1) * W);
    const g = g0.toNonIndexed(); pos.set(g.attributes.position.array, i * 18); uvs.set(g.attributes.uv.array, i * 12);
  }
  const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.BufferAttribute(pos, 3)); G.setAttribute("uv", new THREE.BufferAttribute(uvs, 2)); G.computeVertexNormals(); return G;
});
/** the sun through the windows: a second directional light (the toon key stays the first one) with mullion shadows on the floor */
const Sun: React.FC<{ k: number; dir: V3 }> = ({ k, dir }) => {
  const l = React.useMemo(() => {
    const s = new THREE.DirectionalLight("#ffe9c4", 1); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.02; s.shadow.camera.layers.enable(NOINK);
    const c = s.shadow.camera; c.left = -5; c.right = 5; c.top = 4; c.bottom = -4; c.near = 1; c.far = 30; c.updateProjectionMatrix(); return s;
  }, []);
  l.intensity = k; l.position.set(dir[0] * 14, dir[1] * 14, dir[2] * 14 - 0.5); l.target.position.set(0, 0.6, -0.5);
  return <><primitive object={l} dispose={null} /><primitive object={l.target} dispose={null} /></>;
};
export type OfficeLight = { key: V3; keyColor?: string; keyI?: number };   // the toon key: direction TOWARD the light
export type OfficeProps = {
  night?: boolean; door?: number;                       // the glass door 0..1 (opens into the corridor)
  chairY?: number; chair?: number | null; chairAt?: V3;                  // your chair's yaw (deg, 0 = facing the door side); null = not drawn
  lamp?: number; corridor?: number;                     // the desk lamp, the corridor light 0..1
  light?: OfficeLight; target?: V3; shadowSize?: number; fill?: number; env?: number; sun?: number; ceilingLight?: number;
  sample?: boolean; laptop?: boolean; mug?: V3 | null; coat?: V3 | null; photo?: boolean; partition?: boolean; windows?: boolean;
};
export const Office: React.FC<OfficeProps> = ({ night = false, door = 0, chairY = 1, chair = 0, chairAt = CHAIR, lamp = night ? 1 : 0, corridor = 1, light, target = [0, 1.1, -0.6], shadowSize = 4, fill, env, sun = night ? 0 : 2.2, sample = true, laptop = true, mug = [0.6, DK.top, -0.2], coat = [-1.75, 0, 2.95], photo = true, partition = true, windows = true, ceilingLight = night ? 0 : 1 }) => {
  const m = mats(), V = M2(), L = light ?? { key: [0.3, 0.6, 1] as V3 }, { x: X, z0, z1, door: D, doorH } = OF;
  return (
    <group>
      <LookRig look={night ? "night" : "interior"} background={false} sunWorld={L.key} target={target} shadowSize={shadowSize} keyColor={L.keyColor ?? (night ? "#ffd49a" : "#fff0d8")} keyI={L.keyI ?? (night ? 0.5 : 0.9)}
        sky={night ? "#5a6a9c" : "#eef4ff"} ground={night ? "#33282a" : "#c0a488"} fillI={fill ?? (night ? 0.4 : 1.05)} fog={undefined} />
      <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={env ?? (night ? 0.08 : 0.42)} />
      {sun > 0 ? <Sun k={sun} dir={[-0.5, 0.62, -0.75]} /> : null}
      <mesh position={[0, 4.0, -38]} material={night ? V.night : V.day}><planeGeometry args={[84, 42]} /></mesh>
      <StaticParts id="deathA:room" build={roomParts} mats={m} noCast={["floor", "ceil", "wall", "wallD", "led", "camL", "camR", "rug"]} noRecv={["led", "camL", "camR"]} />
      <mesh geometry={feedGeo()} material={night ? V.feedsN : V.feeds} />
      {windows ? <><StaticParts id="deathA:windows" build={windowParts} mats={m} /><mesh position={[0, 1.45, z0 - 0.01]} material={pane()} renderOrder={5}><planeGeometry args={[2 * X, OF.H]} /></mesh></> : null}
      {partition ? <>
        <StaticParts id="deathA:partition" build={partitionParts} mats={m} noCast={["wallD", "panel", "slat", "down"]} noRecv={["down"]} />
        {[-1, 1].map((s) => <mesh key={s} position={[(s * (D + 2.35)) / 2, OF.H / 2, z1 + 0.03]} material={pane()} renderOrder={5}><planeGeometry args={[2.35 - D, OF.H - 0.1]} /></mesh>)}
        <group position={[D - 0.005, 0, z1 + 0.03]} rotation={[0, door * 84 * D2R, 0]}>
          {[0.04, doorH - 0.045].map((y) => <mesh key={y} position={[-(D - 0.01), y, 0]} material={m.frame} castShadow><boxGeometry args={[2 * D - 0.07, 0.06, 0.03]} /></mesh>)}
          {[-0.022, -2 * D + 0.04].map((x) => <mesh key={x} position={[x, doorH / 2, 0]} material={m.frame} castShadow><boxGeometry args={[0.035, doorH - 0.03, 0.032]} /></mesh>)}
          {[-0.045, 0.045].map((z) => <mesh key={`h${z}`} position={[-2 * D + 0.1, 1.05, z]} material={m.metal} castShadow><boxGeometry args={[0.022, 0.46, 0.022]} /></mesh>)}
          <mesh position={[-D + 0.01, doorH / 2, 0]} material={pane()} renderOrder={6}><planeGeometry args={[2 * D - 0.08, doorH - 0.12]} /></mesh>
        </group>
        {corridor > 0 ? <><pointLight position={[0, 2.5, 4.6]} color="#ffdcae" intensity={(night ? 11 : 6) * corridor} distance={7} decay={1.4} /><pointLight position={[-2.6, 2.4, 4.6]} color="#ffdcae" intensity={(night ? 4 : 3) * corridor} distance={5} decay={1.4} /></> : null}
      </> : null}
      {chair !== null ? <YourChair position={chairAt} yaw={chair} sy={chairY} /> : null}
      {sample ? <StaticParts id="deathA:sample" mats={m} build={() => { const P: Parts = {}; camProduct(P, 2, at([-0.97, DK.top + 0.021, 0.14], 0.35, 1.15)); return P; }} /> : null}
      <DeskLamp on={lamp} />
      {laptop ? <Laptop p={[-0.6, DK.top, -0.2]} yaw={0.08} /> : null}
      {mug ? <CoralMug position={mug} rotY={0.7} /> : null}
      {photo ? <Photo p={[-0.8, DK.top, -0.02]} yaw={Math.PI - 0.5} /> : null}
      {coat ? <group position={coat} rotation={[0, Math.PI - 0.5, 0]}><StaticParts id="deathA:coat" build={coatParts} mats={m} /></group> : null}
      {night ? <>
        {lamp > 0 ? <ShadowPoint position={[LAMP[0] - 0.07, LAMP[1] + 0.3, LAMP[2] + 0.04]} color="#ffc98a" intensity={3.4 * lamp} distance={6} decay={1.5} /> : null}
        <pointLight position={[-2.6, 1.7, -0.75]} color="#7fb2ff" intensity={4.5} distance={5} decay={1.4} />
        <pointLight position={[2.8, 1.5, 0]} color="#ffd39a" intensity={1.6} distance={3} decay={1.4} />
        <pointLight position={[0, 1.9, -2.9]} color="#8f8ad8" intensity={2.4} distance={5} decay={1.4} />
      </> : <>
        <pointLight position={[0, 2.5, 0.2]} color="#fff2dc" intensity={5 * ceilingLight} distance={7} decay={1.3} />
        <pointLight position={[0, 1.8, -2.8]} color="#e4f0ff" intensity={6} distance={7} decay={1.3} />
        <pointLight position={[2.6, 1.8, 0]} color="#ffe8c4" intensity={2.2} distance={3.4} decay={1.3} />
      </>}
    </group>
  );
};
