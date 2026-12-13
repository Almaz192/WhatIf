// What If 08 "Infinite Luck" (agent B): props for the garage sale and the appraiser's workshop. Plain lit materials (the world
// look, no ink); everything is built once per page (memo) in metres and placed by the caller.
//   GarageTable   a folding table with a cloth and junk on it (boxes, a lamp, vases, books, a bear, a truck, a clock ...)
//   Painting      the dusty old oil painting in a worn gilt frame (a stormy landscape with a farmhouse), size 0.62 x 0.5
//   Bill5         a crumpled five-dollar bill (generic bill art: a "5" in the corners, no portrait, no seal)
//   SaleSign      the hand-lettered "GARAGE SALE" board on two stakes
//   LawnChair, CashBox, Magnifier, Glove
import React, { useMemo } from "react";
import * as THREE from "three";
import { memo, rng } from "../util";
import { Parts, V3, box, rbox, cyl, plane, std, canvasTex, StaticParts } from "../sleep/nightsKit";

// ---------------------------------------------------------------- textures
const paintingTex = () => canvasTex("luck:painting", 512, 410, (g) => {
  const r = rng(7);
  const sky = g.createLinearGradient(0, 0, 0, 230); sky.addColorStop(0, "#35435a"); sky.addColorStop(0.55, "#8d8a82"); sky.addColorStop(1, "#e3c590");
  g.fillStyle = sky; g.fillRect(0, 0, 512, 410);
  g.fillStyle = "rgba(235,225,205,0.55)"; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(60 + i * 85 + r() * 30, 60 + r() * 70, 70, 20, 0, 0, 7); g.fill(); }
  g.fillStyle = "#4e5a48"; g.beginPath(); g.moveTo(0, 235); for (let x = 0; x <= 512; x += 32) g.lineTo(x, 215 - 25 * Math.sin(x * 0.012 + 1) - r() * 10); g.lineTo(512, 270); g.lineTo(0, 270); g.fill();
  const fl = g.createLinearGradient(0, 250, 0, 410); fl.addColorStop(0, "#c9a24a"); fl.addColorStop(1, "#6e5a2a");
  g.fillStyle = fl; g.fillRect(0, 255, 512, 155);
  g.strokeStyle = "rgba(90,70,30,0.6)"; g.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = r() * 512; g.beginPath(); g.moveTo(x, 410); g.quadraticCurveTo(x + (r() - 0.5) * 60, 330, 256 + (x - 256) * 0.5, 262); g.stroke(); }
  g.fillStyle = "#6b4a36"; g.fillRect(300, 218, 80, 52); g.fillStyle = "#3d3028"; g.beginPath(); g.moveTo(292, 220); g.lineTo(340, 188); g.lineTo(388, 220); g.fill();
  g.fillStyle = "#f2d37a"; g.fillRect(322, 238, 14, 16);
  g.fillStyle = "#2e3a2a"; g.fillRect(116, 150, 10, 110); for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(120 + (r() - 0.5) * 60, 150 + (r() - 0.5) * 50, 34 + r() * 14, 0, 7); g.fill(); }
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "200,190,170" : "40,30,20"},${0.06 * r()})`; g.fillRect(r() * 512, r() * 410, 2 + r() * 8, 1 + r() * 2); }   // dust and age
  g.fillStyle = "rgba(190,175,150,0.28)"; g.fillRect(0, 0, 512, 410);                                                                                              // a film of dust
});
const billTex5 = () => canvasTex("luck:bill5", 512, 218, (g) => {
  g.fillStyle = "#cfd8bd"; g.fillRect(0, 0, 512, 218);
  g.strokeStyle = "#4b6a4a"; g.lineWidth = 10; g.strokeRect(10, 10, 492, 198); g.lineWidth = 2; g.strokeRect(22, 22, 468, 174);
  g.fillStyle = "#9db08e"; g.beginPath(); g.ellipse(256, 109, 62, 74, 0, 0, 7); g.fill(); g.strokeStyle = "#4b6a4a"; g.lineWidth = 5; g.stroke();
  g.fillStyle = "#3f5e40"; g.font = "800 46px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  for (const [x, y] of [[62, 54], [450, 54], [62, 166], [450, 166]]) g.fillText("5", x, y);
  g.font = "800 70px Arial, sans-serif"; g.fillText("5", 256, 112);
}, [1, 1]);
const saleTex = () => canvasTex("luck:salesign", 512, 300, (g) => {
  g.fillStyle = "#f3ead2"; g.fillRect(0, 0, 512, 300);
  g.strokeStyle = "#b8332b"; g.lineWidth = 12; g.strokeRect(12, 12, 488, 276);
  g.fillStyle = "#b8332b"; g.font = "900 104px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("GARAGE", 256, 98); g.fillText("SALE", 256, 205);
});
const tagTex = (txt: string) => canvasTex(`luck:tag:${txt}`, 128, 80, (g) => {
  g.fillStyle = "#f6e56a"; g.fillRect(0, 0, 128, 80); g.strokeStyle = "#8a6a1a"; g.lineWidth = 4; g.strokeRect(2, 2, 124, 76);
  g.fillStyle = "#1d1d1d"; g.font = "800 52px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 64, 42);
});
const clothTex = (a: string, b: string) => canvasTex(`luck:cloth:${a}${b}`, 128, 128, (g) => {
  g.fillStyle = a; g.fillRect(0, 0, 128, 128); g.fillStyle = b; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) g.fillRect(i * 32, j * 32, 32, 32);
}, [3, 2]);

// ---------------------------------------------------------------- the garage-sale table
export type Junk = "box" | "lamp" | "vase" | "books" | "bear" | "truck" | "clock" | "bowl" | "shoebox" | "teapot" | "robot" | "frame";
export type JunkItem = { k: Junk; x: number; z: number; yaw?: number; s?: number };
const JM = () => memo("luck:junkmats", () => ({
  card: std("#b99a6a", 0.9), card2: std("#8a6f4a", 0.9), white: std("#ece6d6", 0.7), red: std("#b5382c", 0.6), blue: std("#3f6f9a", 0.6), green: std("#5a8a5a", 0.6),
  yellow: std("#e0b83a", 0.6), brown: std("#6a4a32", 0.8), dark: std("#2a2a2e", 0.5), brass: std("#c9a24a", 0.35, 0.7), shade: std("#efe2c2", 0.9),
  fur: std("#a8744a", 1), cream: std("#e8d6b0", 0.9), pink: std("#d98a9a", 0.7), teal: std("#3a8a86", 0.5), glass: std("#bfe4e8", 0.2, 0.0, { transparent: true, opacity: 0.55 }),
  tableTop: std("#d9d4c8", 0.7), metal: std("#8d949c", 0.4, 0.7), legs: std("#6a727a", 0.45, 0.6),
}) as Record<string, THREE.Material>);
const junkInto = (P: Parts, it: JunkItem, y0: number) => {
  const s = it.s ?? 1, c = (dx: number, dy: number, dz: number): V3 => {
    const a = it.yaw ?? 0, ca = Math.cos(a), sa = Math.sin(a);
    return [it.x + (dx * ca + dz * sa) * s, y0 + dy * s, it.z + (-dx * sa + dz * ca) * s];
  };
  const yaw = it.yaw ?? 0;
  switch (it.k) {
    case "box": rbox(P, "card", c(0, 0.12, 0), [0.34 * s, 0.24 * s, 0.26 * s], 0.01, yaw); box(P, "card2", [it.x - 0.1 * s, it.x + 0.1 * s], [y0 + 0.241 * s, y0 + 0.246 * s], [it.z - 0.06 * s, it.z + 0.06 * s]); break;
    case "shoebox": rbox(P, "red", c(0, 0.06, 0), [0.32 * s, 0.12 * s, 0.2 * s], 0.008, yaw); rbox(P, "white", c(0, 0.126, 0), [0.33 * s, 0.014 * s, 0.21 * s], 0.005, yaw); break;
    case "lamp": cyl(P, "brass", c(0, 0, 0), 0.07 * s, 0.07 * s, 0.03 * s); cyl(P, "brass", c(0, 0.03, 0), 0.015 * s, 0.015 * s, 0.3 * s, 10); cyl(P, "shade", c(0, 0.3, 0), 0.13 * s, 0.09 * s, 0.17 * s, 20); break;
    case "vase": cyl(P, "teal", c(0, 0, 0), 0.07 * s, 0.1 * s, 0.17 * s, 18); cyl(P, "teal", c(0, 0.17, 0), 0.1 * s, 0.045 * s, 0.1 * s, 18); cyl(P, "teal", c(0, 0.27, 0), 0.045 * s, 0.06 * s, 0.05 * s, 18); break;
    case "bowl": cyl(P, "cream", c(0, 0, 0), 0.06 * s, 0.13 * s, 0.09 * s, 20); break;
    case "teapot": cyl(P, "pink", c(0, 0, 0), 0.11 * s, 0.1 * s, 0.14 * s, 18); cyl(P, "pink", c(0, 0.14, 0), 0.06 * s, 0.03 * s, 0.05 * s, 14); cyl(P, "pink", c(0.12 * s, 0.06, 0), 0.02 * s, 0.03 * s, 0.08 * s, 8, [0, 0, -1.0]); break;
    case "books": for (let i = 0; i < 4; i++) rbox(P, ["red", "blue", "green", "yellow"][i], c(0.01 * (i % 2), 0.025 + i * 0.045, 0), [0.24 * s, 0.04 * s, 0.17 * s], 0.004, yaw + 0.12 * i); break;
    case "bear": rbox(P, "fur", c(0, 0.11, 0), [0.17 * s, 0.2 * s, 0.13 * s], 0.05, yaw); rbox(P, "fur", c(0, 0.25, 0), [0.14 * s, 0.13 * s, 0.12 * s], 0.05, yaw);
      rbox(P, "fur", c(-0.06, 0.32, 0), [0.05 * s, 0.05 * s, 0.04 * s], 0.02, yaw); rbox(P, "fur", c(0.06, 0.32, 0), [0.05 * s, 0.05 * s, 0.04 * s], 0.02, yaw); rbox(P, "cream", c(0, 0.235, 0.055 * s), [0.06 * s, 0.045 * s, 0.03 * s], 0.01, yaw); break;
    case "truck": rbox(P, "yellow", c(0, 0.06, 0), [0.1 * s, 0.07 * s, 0.26 * s], 0.012, yaw); rbox(P, "blue", c(0, 0.115, 0.07 * s), [0.1 * s, 0.06 * s, 0.1 * s], 0.012, yaw);
      for (const [dx, dz] of [[-0.05, -0.08], [0.05, -0.08], [-0.05, 0.08], [0.05, 0.08]]) cyl(P, "dark", c(dx, 0.0, dz), 0.025 * s, 0.025 * s, 0.025 * s, 12, [0, 0, Math.PI / 2]); break;
    case "clock": rbox(P, "brown", c(0, 0.1, 0), [0.17 * s, 0.2 * s, 0.09 * s], 0.012, yaw); cyl(P, "cream", c(0, 0.1, 0.046 * s), 0.065 * s, 0.065 * s, 0.006 * s, 20, [Math.PI / 2, 0, 0]); break;
    case "robot": rbox(P, "metal", c(0, 0.09, 0), [0.12 * s, 0.16 * s, 0.09 * s], 0.01, yaw); rbox(P, "metal", c(0, 0.2, 0), [0.1 * s, 0.07 * s, 0.08 * s], 0.01, yaw); rbox(P, "red", c(0, 0.203, 0.04 * s), [0.07 * s, 0.014 * s, 0.01 * s], 0.003, yaw); break;
    case "frame": rbox(P, "brown", c(0, 0.13, 0), [0.22 * s, 0.26 * s, 0.015 * s], 0.003, yaw + 0.25); break;
  }
};
/** a folding table (top at 0.74) along x, centred at the origin, 1.8 x 0.75; the junk is given in table-local x / z */
export const GarageTable: React.FC<{ p: V3; yaw?: number; items?: JunkItem[]; cloth?: [string, string]; id: string; len?: number }> = ({ p, yaw = 0, items = [], cloth = ["#e8d9b4", "#d9c08a"], id, len = 1.8 }) => {
  const M = JM(), top = useMemo(() => new THREE.MeshStandardMaterial({ map: clothTex(cloth[0], cloth[1]), roughness: 0.9 }), [cloth]);
  const mats = { ...M, cloth: top };
  const build = () => {
    const P: Parts = {};
    box(P, "tableTop", [-len / 2, len / 2], [0.7, 0.735], [-0.375, 0.375]);
    box(P, "cloth", [-len / 2 - 0.005, len / 2 + 0.005], [0.735, 0.742], [-0.38, 0.38]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(P, "legs", [sx * (len / 2 - 0.12), 0, sz * 0.3], 0.017, 0.017, 0.7, 8);
    box(P, "metal", [-len / 2 + 0.1, len / 2 - 0.1], [0.62, 0.64], [-0.3, -0.28]);
    items.forEach((it) => junkInto(P, it, 0.742));
    return P;
  };
  return <group position={p} rotation={[0, yaw, 0]}><StaticParts id={id} build={build} mats={mats} noCast={[]} /></group>;
};

// ---------------------------------------------------------------- the painting
export const PAINTING = { w: 0.62, h: 0.5 };
/** the dusty gilt-framed painting; origin = the middle of its bottom edge, +z = its face, standing up (lean it with rotation x) */
export const Painting: React.FC<{ p?: V3; rot?: V3; matrix?: THREE.Matrix4; scale?: number }> = ({ p = [0, 0, 0], rot = [0, 0, 0], matrix, scale = 1 }) => {
  const M = useMemo(() => ({ gold: std("#b08a2e", 0.45, 0.6), goldD: std("#7a5a1c", 0.6, 0.4), canvas: new THREE.MeshStandardMaterial({ map: paintingTex(), roughness: 0.85 }), back: std("#8a7a62", 0.95) }), []);
  const build = () => {
    const P: Parts = {}, w = PAINTING.w, h = PAINTING.h, f = 0.06, d = 0.035;
    box(P, "gold", [-w / 2, w / 2], [0, f], [-d, 0]); box(P, "gold", [-w / 2, w / 2], [h - f, h], [-d, 0]);
    box(P, "gold", [-w / 2, -w / 2 + f], [0, h], [-d, 0]); box(P, "gold", [w / 2 - f, w / 2], [0, h], [-d, 0]);
    box(P, "goldD", [-w / 2 + f, w / 2 - f], [f, h - f], [-d, -d + 0.01]);     // the board behind the canvas
    box(P, "goldD", [-w / 2 + f, w / 2 - f], [f, f + 0.012], [-d + 0.01, -0.004]); box(P, "goldD", [-w / 2 + f, w / 2 - f], [h - f - 0.012, h - f], [-d + 0.01, -0.004]);   // the inner lip
    box(P, "back", [-w / 2, w / 2], [0, h], [-d - 0.004, -d]);
    plane(P, "canvas", [0, h / 2, -0.008], w - 2 * f, h - 2 * f);
    for (let i = 0; i < 5; i++) { const x = -w / 2 + 0.05 + i * 0.12; box(P, "goldD", [x - 0.012, x + 0.012], [h - f - 0.002, h - f + 0.0], [-d - 0.002, 0.004]); }   // worn corner dents
    return P;
  };
  const inner = <StaticParts id="luck-painting" build={build} mats={M as unknown as Record<string, THREE.Material>} noCast={[]} />;
  if (matrix) return <group matrixAutoUpdate={false} matrix={matrix} scale={scale}>{inner}</group>;
  return <group position={p} rotation={rot} scale={scale}>{inner}</group>;
};

// ---------------------------------------------------------------- the crumpled $5 bill
const crumpleGeo = (seed: number) => memo(`luck:crumple:${seed}`, () => {
  const g = new THREE.PlaneGeometry(0.156, 0.066, 16, 8), p = g.attributes.position as THREE.BufferAttribute, r = rng(seed);
  const ph = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, 0.007 * Math.sin(x * 70 + ph[0]) * Math.cos(y * 90 + ph[1]) + 0.004 * Math.sin((x + y) * 110 + ph[2]));
    p.setX(i, x * (1 - 0.18 * Math.abs(Math.sin(x * 40 + ph[0]))));
  }
  g.computeVertexNormals();
  return g;
});
/** a crumpled five (centre at the origin, lying in the xy plane: x along its length; give it a matrix / rotation) */
export const Bill5: React.FC<{ matrix: THREE.Matrix4; seed?: number }> = ({ matrix, seed = 3 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: billTex5(), roughness: 0.85, side: THREE.DoubleSide }), []);
  return <mesh geometry={crumpleGeo(seed)} material={m} matrixAutoUpdate={false} matrix={matrix} castShadow />;
};

// ---------------------------------------------------------------- sign, chair, cash box
export const SaleSign: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => {
  const M = useMemo(() => ({ wood: std("#8a6a44", 0.85), sign: new THREE.MeshStandardMaterial({ map: saleTex(), roughness: 0.8 }) }), []);
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      {[-0.4, 0.4].map((x) => <mesh key={x} material={M.wood} position={[x, 0.45, -0.03]}><boxGeometry args={[0.05, 0.9, 0.03]} /></mesh>)}
      <mesh material={M.sign} position={[0, 0.72, 0]} castShadow><boxGeometry args={[0.96, 0.58, 0.02]} /></mesh>
    </group>
  );
};
export const PriceTag: React.FC<{ p: V3; yaw?: number; txt?: string }> = ({ p, yaw = 0, txt = "$5" }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: tagTex(txt), roughness: 0.8 }), [txt]);
  return <mesh position={p} rotation={[-0.35, yaw, 0]} material={m}><boxGeometry args={[0.1, 0.062, 0.004]} /></mesh>;
};
export const LawnChair: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => {
  const build = () => {
    const P: Parts = {};
    for (const sx of [-1, 1]) { cyl(P, "alu", [sx * 0.24, 0, 0.2], 0.012, 0.012, 0.44, 8, [0.12, 0, 0]); cyl(P, "alu", [sx * 0.24, 0, -0.2], 0.012, 0.012, 0.44, 8, [-0.12, 0, 0]); cyl(P, "alu", [sx * 0.24, 0.43, -0.22], 0.012, 0.012, 0.5, 8, [-0.35, 0, 0]); }
    for (let i = 0; i < 6; i++) box(P, i % 2 ? "web1" : "web2", [-0.26, 0.26], [0.43, 0.445], [-0.21 + i * 0.075, -0.15 + i * 0.075]);
    for (let i = 0; i < 6; i++) rbox(P, i % 2 ? "web1" : "web2", [0, 0.55 + i * 0.075, -0.28 - i * 0.026], [0.52, 0.07, 0.012], 0.003, 0);
    return P;
  };
  const M = useMemo(() => ({ alu: std("#aab2ba", 0.35, 0.8), web1: std("#2f7f8f", 0.8), web2: std("#e8e2d2", 0.8) }), []);
  return <group position={p} rotation={[0, yaw, 0]}><StaticParts id="luck-lawnchair" build={build} mats={M} noCast={[]} /></group>;
};
export const CashBox: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => {
  const M = useMemo(() => ({ box: std("#7a8087", 0.45, 0.6), lid: std("#5a6068", 0.45, 0.6), tray: std("#d8d0b8", 0.8) }), []);
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      <mesh material={M.box} position={[0, 0.045, 0]}><boxGeometry args={[0.3, 0.09, 0.2]} /></mesh>
      <mesh material={M.lid} position={[0, 0.098, -0.07]} rotation={[-0.35, 0, 0]}><boxGeometry args={[0.3, 0.012, 0.1]} /></mesh>
      <mesh material={M.tray} position={[0, 0.088, 0.03]}><boxGeometry args={[0.28, 0.004, 0.12]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the appraiser's tools
/** a magnifying glass in a hand matrix (the lens ring up from the hand, handle in the fist); `hand` local frame: +y up the handle */
export const Magnifier: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => {
  const M = useMemo(() => ({ rim: std("#2a2a2e", 0.35, 0.7), glass: std("#dff2f6", 0.05, 0.0, { transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }), grip: std("#5a3a28", 0.7), brass: std("#c9a24a", 0.3, 0.8) }), []);
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh material={M.grip} position={[0, 0.08, 0]}><cylinderGeometry args={[0.012, 0.013, 0.17, 10]} /></mesh>
      <mesh material={M.brass} position={[0, 0.17, 0]}><cylinderGeometry args={[0.017, 0.013, 0.03, 10]} /></mesh>
      <mesh material={M.rim} position={[0, 0.275, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.062, 0.007, 8, 28]} /></mesh>
      <mesh material={M.glass} position={[0, 0.275, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[0.062, 24]} /></mesh>
    </group>
  );
};
/** a white cotton glove over a hand (hand-bone matrix): a slightly bigger rounded mitt + a cuff */
export const Glove: React.FC<{ matrix: THREE.Matrix4; k?: number }> = ({ matrix, k = 1 }) => {
  const M = useMemo(() => ({ w: std("#f6f3ec", 0.95), cuff: std("#e6e1d4", 0.95) }), []);
  return (
    <group matrixAutoUpdate={false} matrix={matrix} scale={k}>
      <mesh material={M.w} position={[0, -0.075, 0.004]}><boxGeometry args={[0.083, 0.095, 0.054]} /></mesh>
      <mesh material={M.cuff} position={[0, -0.018, 0.0]}><boxGeometry args={[0.07, 0.03, 0.052]} /></mesh>
    </group>
  );
};
void saleTex;

// ---------------------------------------------------------------- the appraiser's briefcase (draft 3, ext "case")
/** a dark leather briefcase. Case space: origin = the middle of its bottom face, x along its length, +y up (the lid on top),
 *  +z = its front (handle + two brass latches at the seam), the hinge along the back edge (z = -d/2, y = hb).
 *  open 0..1 = the lid swung up and back (0 .. 108 deg); latch [0..1, 0..1] = each latch flipped open */
export const CASE = { w: 0.46, d: 0.34, hb: 0.072, hl: 0.046, t: 0.012 };
export const caseHandle = (): V3 => [0, CASE.hb + 0.004, CASE.d / 2 + 0.045];
export const Briefcase: React.FC<{ matrix: THREE.Matrix4; open?: number; latch?: [number, number] }> = ({ matrix, open = 0, latch = [0, 0] }) => {
  const M = useMemo(() => ({ leather: std("#4a2e1f", 0.55, 0.05), dark: std("#2e1c13", 0.6), lining: std("#6e1e26", 0.9), brass: std("#c9a24a", 0.3, 0.8) }) as Record<string, THREE.Material>, []);
  const { w, d, hb, hl, t } = CASE;
  const buildBase = () => {
    const P: Parts = {};
    rbox(P, "leather", [0, t / 2, 0], [w, t, d], 0.004);                                                  // bottom
    rbox(P, "leather", [0, hb / 2, d / 2 - t / 2], [w, hb, t], 0.004); rbox(P, "leather", [0, hb / 2, -d / 2 + t / 2], [w, hb, t], 0.004);
    rbox(P, "leather", [w / 2 - t / 2, hb / 2, 0], [t, hb, d - 2 * t], 0.004); rbox(P, "leather", [-w / 2 + t / 2, hb / 2, 0], [t, hb, d - 2 * t], 0.004);
    box(P, "lining", [-w / 2 + t, w / 2 - t], [t, t + 0.002], [-d / 2 + t, d / 2 - t]);                   // lining on the floor of the tray
    box(P, "dark", [-w / 2 + 0.005, w / 2 - 0.005], [hb - 0.006, hb - 0.001], [d / 2 + 0.0005, d / 2 + 0.004]);   // a trim band along the seam
    // the handle: two posts + a grip, standing off the front face
    for (const sx of [-1, 1]) rbox(P, "dark", [sx * 0.07, hb, d / 2 + 0.022], [0.022, 0.026, 0.045], 0.006);
    rbox(P, "dark", [0, hb + 0.004, d / 2 + 0.047], [0.17, 0.026, 0.026], 0.011);
    return P;
  };
  const buildLid = () => {
    const P: Parts = {};   // lid space: the hinge line is the x axis; the lid lies along +z, its top at y = hl
    rbox(P, "leather", [0, hl - t / 2, d / 2], [w, t, d], 0.004);
    rbox(P, "leather", [0, (hl - t) / 2, d - t / 2], [w, hl - t, t], 0.004); rbox(P, "leather", [0, (hl - t) / 2, t / 2], [w, hl - t, t], 0.004);
    rbox(P, "leather", [w / 2 - t / 2, (hl - t) / 2, d / 2], [t, hl - t, d - 2 * t], 0.004); rbox(P, "leather", [-w / 2 + t / 2, (hl - t) / 2, d / 2], [t, hl - t, d - 2 * t], 0.004);
    box(P, "lining", [-w / 2 + t, w / 2 - t], [hl - t - 0.002, hl - t], [t, d - t]);
    return P;
  };
  const a = Math.min(1, Math.max(0, open)) * 1.885;
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <StaticParts id="luck-case-base" build={buildBase} mats={M} noCast={[]} />
      <group position={[0, hb, -d / 2]} rotation={[-a, 0, 0]}>
        <StaticParts id="luck-case-lid" build={buildLid} mats={M} noCast={[]} />
        {/* the latch plates on the lid's front edge: they flip up when opened */}
        {[-1, 1].map((sx, i) => (
          <group key={sx} position={[sx * 0.13, 0.004, d + 0.004]} rotation={[-1.6 * (latch[i] ?? 0), 0, 0]}>
            <mesh material={M.brass} position={[0, -0.012, 0.003]}><boxGeometry args={[0.04, 0.026, 0.006]} /></mesh>
          </group>
        ))}
      </group>
      {[-1, 1].map((sx) => <mesh key={sx} material={M.brass} position={[sx * 0.13, hb - 0.016, d / 2 + 0.003]}><boxGeometry args={[0.046, 0.022, 0.006]} /></mesh>)}
    </group>
  );
};
