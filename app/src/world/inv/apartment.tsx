// What If 02 "Invisible", finale location (agent A): the girlfriend's cosy apartment in the evening. Metres, y up,
// floor y = 0. Room x [-3, 3], z [-3.2, 3]; the front door in the back wall (z = -3.2) at x = DOOR.x, hinged on its
// right edge (seen from inside), swinging into the room; a warm hallway behind it. A teal sofa facing +z in the middle
// (its back to the door), a rug and a coffee table with mugs in front, a floor lamp and a table lamp, fairy lights,
// a bookshelf, plants, a coat rack with a key bowl by the door, a window with the night city on the right wall.
// Every light has a lamp: the floor lamp (key), the table lamp, the fairy lights, the hallway ceiling light, the city.
// Built once (memo), the door angle is a prop.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { memo } from "../util";

type V3 = [number, number, number];
export const APT = {
  door: { x: -1.6, w: 0.95, h: 2.1, z: -3.2 },
  sofa: { x: 0.45, z: -1.0, w: 2.2 },          // centre of the seat, the seat front at z + 0.45
  seatY: 0.4,                                  // cushion top (a low lounge sofa: short cartoon legs reach the floor)
  lamp: [1.95, 0, -1.25] as V3,                 // floor lamp base
  key: [0.55, 0.75, 0.38] as V3,                // toward the floor lamp / table lamp mix (the people's key light)
};
export const APT_HINGE: V3 = [APT.door.x + APT.door.w / 2, 0, APT.door.z + 0.04];

function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) {
  return memo(`aptTex:${key}`, () => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
    return t;
  });
}
const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const planks = () => canvasTex("planks", 1024, 1024, (g) => {
  const W = 1024 / 6;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    const off = (i % 2) * 128, y = j * 256 + off - 128;
    const c = 150 + rnd(i * 9 + j) * 35;
    g.fillStyle = `rgb(${c},${c * 0.68},${c * 0.43})`; g.fillRect(i * W, y, W, 256);
    g.strokeStyle = "rgba(60,35,20,0.18)"; g.lineWidth = 2;
    for (let k = 0; k < 9; k++) { g.beginPath(); const x = i * W + 10 + k * 17 + rnd(k + i) * 6; g.moveTo(x, y); g.bezierCurveTo(x + 6, y + 80, x - 6, y + 170, x + 3, y + 256); g.stroke(); }
    g.fillStyle = "rgba(40,22,12,0.55)"; g.fillRect(i * W, y, 3, 256); g.fillRect(i * W, y, W, 3);
  }
}, [3, 3]);
const rugTex = () => canvasTex("rug", 512, 512, (g) => {
  g.fillStyle = "#c9b48e"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#a6503a"; g.lineWidth = 18; g.strokeRect(30, 30, 452, 452);
  g.strokeStyle = "#2f6f73"; g.lineWidth = 8; g.strokeRect(62, 62, 388, 388);
  g.fillStyle = "#a6503a";
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.beginPath(); const x = 116 + i * 70, y = 116 + j * 70; g.moveTo(x, y - 18); g.lineTo(x + 18, y); g.lineTo(x, y + 18); g.lineTo(x - 18, y); g.fill(); }
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${0.04 * rnd(i)})`; g.fillRect(rnd(i * 3) * 512, rnd(i * 7) * 512, 2, 2); }
});
const cityTex = () => canvasTex("aptCity", 512, 512, (g) => {
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, "#0d1736"); grd.addColorStop(0.6, "#28305e"); grd.addColorStop(1, "#5a4a6e");
  g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
  for (let b = 0; b < 9; b++) {
    const x = b * 60 - 10 + rnd(b) * 20, w = 50 + rnd(b + 3) * 30, top = 180 + rnd(b + 7) * 200;
    g.fillStyle = b % 2 ? "#151a2e" : "#1b2038"; g.fillRect(x, top, w, 512 - top);
    for (let y = top + 10; y < 500; y += 16) for (let xx = x + 6; xx < x + w - 8; xx += 12) if (rnd(xx * 3 + y) < 0.38) { g.fillStyle = rnd(xx + y) < 0.7 ? "#ffd38a" : "#bfe0ff"; g.fillRect(xx, y, 6, 8); }
  }
});
const artTex = (v: number) => canvasTex(`art${v}`, 256, 320, (g) => {
  const pal = [["#e7d9bf", "#d0643f", "#2f6f73", "#e2b443"], ["#2f3b5a", "#e2b443", "#d98a7a", "#f2ead8"]][v];
  g.fillStyle = pal[0]; g.fillRect(0, 0, 256, 320);
  g.fillStyle = pal[1]; g.beginPath(); g.arc(v ? 160 : 100, v ? 120 : 140, 70, 0, Math.PI * 2); g.fill();
  g.fillStyle = pal[2]; g.fillRect(v ? 30 : 120, 190, 150, 90);
  g.fillStyle = pal[3]; g.beginPath(); g.moveTo(40, 300); g.lineTo(220, 300); g.lineTo(130, 200); g.fill();
});

type Parts = Record<string, THREE.BufferGeometry[]>;
const add = (P: Parts, k: string, g: THREE.BufferGeometry) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(a)) n.deleteAttribute(a);
  (P[k] ??= []).push(n);
};
const box = (P: Parts, k: string, x: [number, number], y: [number, number], z: [number, number]) => {
  const g = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]);
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  add(P, k, g);
};
const rbox = (P: Parts, k: string, c: V3, s: V3, r: number) => { const g = new RoundedBoxGeometry(s[0], s[1], s[2], 3, r); g.translate(...c); add(P, k, g); };
const cyl = (P: Parts, k: string, c: V3, r0: number, r1: number, h: number, seg = 20) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg); g.translate(c[0], c[1] + h / 2, c[2]); add(P, k, g); };

function build() {
  const P: Parts = {};
  const { door } = APT;
  const X0 = -3, X1 = 3, Z0 = -3.2, Z1 = 3, H = 2.7;
  // shell
  box(P, "wall", [X0 - 0.1, X0], [0, H], [Z0, Z1]);
  box(P, "wallR", [X1, X1 + 0.1], [0, 0.9], [Z0, Z1]);
  box(P, "wallR", [X1, X1 + 0.1], [2.35, H], [Z0, Z1]);
  box(P, "wallR", [X1, X1 + 0.1], [0.9, 2.35], [Z0, -1.9]);
  box(P, "wallR", [X1, X1 + 0.1], [0.9, 2.35], [0.6, Z1]);
  box(P, "wallB", [X0, door.x - door.w / 2], [0, H], [Z0 - 0.1, Z0]);
  box(P, "wallB", [door.x + door.w / 2, X1], [0, H], [Z0 - 0.1, Z0]);
  box(P, "wallB", [door.x - door.w / 2, door.x + door.w / 2], [door.h, H], [Z0 - 0.1, Z0]);
  box(P, "wall", [X0, X1], [0, H], [Z1, Z1 + 0.1]);
  box(P, "ceil", [X0, X1], [H, H + 0.1], [Z0, Z1]);
  box(P, "skirt", [X0, X1], [0, 0.1], [Z0, Z0 + 0.02]);
  box(P, "skirt", [X0, X0 + 0.02], [0, 0.1], [Z0, Z1]);
  // door frame (trim) + hallway behind the door
  box(P, "trim", [door.x - door.w / 2 - 0.07, door.x - door.w / 2], [0, door.h + 0.07], [Z0, Z0 + 0.03]);
  box(P, "trim", [door.x + door.w / 2, door.x + door.w / 2 + 0.07], [0, door.h + 0.07], [Z0, Z0 + 0.03]);
  box(P, "trim", [door.x - door.w / 2 - 0.07, door.x + door.w / 2 + 0.07], [door.h, door.h + 0.07], [Z0, Z0 + 0.03]);
  box(P, "hallFloor", [door.x - 1.4, door.x + 1.4], [-0.02, 0], [Z0 - 2.2, Z0 - 0.1]);
  box(P, "hall", [door.x - 1.5, door.x + 1.5], [0, H], [Z0 - 2.3, Z0 - 2.2]);
  box(P, "hall", [door.x - 1.5, door.x - 1.4], [0, H], [Z0 - 2.2, Z0 - 0.1]);
  box(P, "hall", [door.x + 1.4, door.x + 1.5], [0, H], [Z0 - 2.2, Z0 - 0.1]);
  box(P, "hallCeil", [door.x - 1.5, door.x + 1.5], [H, H + 0.1], [Z0 - 2.3, Z0 - 0.1]);
  box(P, "hallLamp", [door.x - 0.25, door.x + 0.25], [H - 0.04, H], [Z0 - 1.3, Z0 - 0.9]);
  box(P, "neighbour", [door.x + 0.5, door.x + 1.3], [0, 2.05], [Z0 - 2.2, Z0 - 2.17]);       // off to the side: plain lit wall straight across
  // window (right wall) + sill + curtains
  box(P, "trim", [X1 - 0.12, X1], [0.86, 0.92], [-1.95, 0.65]);
  box(P, "trim", [X1 - 0.04, X1], [0.9, 2.35], [-0.67, -0.63]);
  box(P, "curtain", [X1 - 0.16, X1 - 0.1], [0.3, 2.55], [-2.6, -1.75]);
  box(P, "curtain", [X1 - 0.16, X1 - 0.1], [0.3, 2.55], [0.45, 1.3]);
  // sofa (teal), cushions
  const { sofa } = APT, sx = sofa.x, sz = sofa.z;
  rbox(P, "sofa", [sx, 0.19, sz], [sofa.w, 0.2, 0.92], 0.06);
  rbox(P, "sofa", [sx, 0.6, sz - 0.38], [sofa.w, 0.72, 0.2], 0.07);
  rbox(P, "sofa", [sx - sofa.w / 2 - 0.08, 0.43, sz], [0.2, 0.5, 0.92], 0.07);
  rbox(P, "sofa", [sx + sofa.w / 2 + 0.08, 0.43, sz], [0.2, 0.5, 0.92], 0.07);
  rbox(P, "seat", [sx - sofa.w / 4, 0.34, sz + 0.06], [sofa.w / 2 - 0.02, 0.12, 0.76], 0.05);
  rbox(P, "seat", [sx + sofa.w / 4, 0.34, sz + 0.06], [sofa.w / 2 - 0.02, 0.12, 0.76], 0.05);
  for (const [x, k] of [[sx - 0.85, "pillowA"], [sx + 0.9, "pillowB"]] as [number, string][]) rbox(P, k, [x, 0.6, sz - 0.24], [0.42, 0.38, 0.13], 0.06);
  for (const x of [sx - 1.05, sx + 1.05]) for (const z of [sz - 0.38, sz + 0.38]) cyl(P, "wood", [x, 0, z], 0.025, 0.02, 0.1, 8);
  // rug, coffee table with mugs and a plant
  const rug = new THREE.PlaneGeometry(2.6, 1.9); rug.rotateX(-Math.PI / 2); rug.translate(sx - 0.1, 0.005, sz + 1.25); add(P, "rug", rug);
  rbox(P, "wood", [sx - 0.1, 0.4, sz + 1.3], [1.1, 0.05, 0.6], 0.015);
  for (const x of [-0.5, 0.5]) for (const z of [-0.25, 0.25]) box(P, "woodD", [sx - 0.1 + x - 0.025, sx - 0.1 + x + 0.025], [0, 0.38], [sz + 1.3 + z - 0.025, sz + 1.3 + z + 0.025]);
  cyl(P, "mugA", [sx - 0.35, 0.425, sz + 1.25], 0.04, 0.045, 0.095); cyl(P, "mugB", [sx + 0.05, 0.425, sz + 1.42], 0.04, 0.045, 0.09);
  cyl(P, "pot", [sx + 0.28, 0.425, sz + 1.18], 0.06, 0.08, 0.12);
  add(P, "leaves", new THREE.IcosahedronGeometry(0.14, 1).translate(sx + 0.28, 0.66, sz + 1.18));
  rbox(P, "book", [sx - 0.15, 0.44, sz + 1.12], [0.24, 0.035, 0.17], 0.005);
  // floor lamp (key light) and a side table with a table lamp
  const L = APT.lamp;
  cyl(P, "metal", L, 0.16, 0.16, 0.03); cyl(P, "metal", L, 0.015, 0.015, 1.55, 8);
  cyl(P, "shade", [L[0], 1.42, L[2]], 0.22, 0.15, 0.3, 24);
  box(P, "woodD", [-1.45, -0.95], [0, 0.55], [-1.3, -0.8]);
  cyl(P, "lampBase", [-1.2, 0.55, -1.05], 0.08, 0.06, 0.22); cyl(P, "shade", [-1.2, 0.77, -1.05], 0.16, 0.11, 0.2, 20);
  // bookshelf (left wall), books, a picture, plants
  box(P, "woodD", [X0, X0 + 0.32], [0, 2.0], [1.45, 2.85]);
  for (let s = 0; s < 4; s++) {
    box(P, "wood", [X0 + 0.02, X0 + 0.32], [0.05 + s * 0.48, 0.08 + s * 0.48], [1.47, 2.83]);
    let z = 1.51;
    for (let b = 0; z < 2.77; b++) { const w = 0.03 + rnd(s * 17 + b) * 0.04, h = 0.24 + rnd(s * 31 + b) * 0.14; box(P, `book${(s + b) % 4}`, [X0 + 0.05, X0 + 0.28], [0.08 + s * 0.48, 0.08 + s * 0.48 + h], [z, z + w]); z += w + 0.004; }
  }
  cyl(P, "pot", [2.55, 0, 1.6], 0.16, 0.2, 0.34);
  for (let i = 0; i < 5; i++) add(P, "leaves", new THREE.IcosahedronGeometry(0.22 - i * 0.02, 1).translate(2.55 + Math.sin(i * 2.4) * 0.12, 0.55 + i * 0.16, 1.6 + Math.cos(i * 2.4) * 0.12));
  // by the door: coat rack with a jacket, a console with a key bowl, a mat
  cyl(P, "metal", [-2.72, 0, -1.95], 0.02, 0.02, 1.75, 8); cyl(P, "metal", [-2.72, 0, -1.95], 0.18, 0.18, 0.02);
  rbox(P, "coat", [-2.78, 1.35, -1.95], [0.16, 0.62, 0.42], 0.07);
  // two warm wall sconces (the left wall behind him in F4, the corner by the door behind him in F2)
  for (const [x, y, z, ry] of [[X0 + 0.035, 2.02, -0.45, 1], [-2.55, 2.2, Z0 + 0.035, 0]] as [number, number, number, number][]) {
    const bx = ry ? [x - 0.03, x + 0.0] : [x - 0.06, x + 0.06], bz = ry ? [z - 0.06, z + 0.06] : [z - 0.03, z];
    box(P, "metal", bx as [number, number], [y - 0.09, y + 0.05], bz as [number, number]);
    cyl(P, "sconce", [x + (ry ? 0.1 : 0), y - 0.08, z + (ry ? 0 : 0.1)], 0.075, 0.1, 0.15, 18);
  }
  box(P, "woodD", [-0.95, -0.15], [0, 0.8], [-3.18, -2.85]);
  cyl(P, "bowl", [-0.55, 0.8, -3.0], 0.05, 0.1, 0.05);
  const mat = new THREE.PlaneGeometry(0.9, 0.55); mat.rotateX(-Math.PI / 2); mat.translate(door.x, 0.006, Z0 + 0.45); add(P, "doormat", mat);
  // fairy lights along the back wall top (bulbs)
  for (let i = 0; i < 26; i++) { const x = -0.5 + i * 0.13, y = 2.3 - 0.08 * Math.sin((i % 6) / 6 * Math.PI); add(P, "bulb", new THREE.SphereGeometry(0.018, 8, 6).translate(x, y, Z0 + 0.03)); }
  // floor
  const fl = new THREE.PlaneGeometry(6, 6.2); fl.rotateX(-Math.PI / 2); fl.translate(0, 0, -0.1); add(P, "floor", fl);

  const std = (c: string, r = 0.8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const glow = (c: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
  const M: Record<string, THREE.Material> = {
    wall: std("#e6d6bf", 0.9), wallR: std("#e6d6bf", 0.9), wallB: std("#d6bca2", 0.9), ceil: std("#efe6d6", 0.95), skirt: std("#f4efe4", 0.6), trim: std("#f4efe4", 0.6),
    hall: std("#d9c38f", 0.9), hallFloor: std("#7d6a58", 0.8), hallCeil: std("#e9dfc8", 0.9), hallLamp: glow("#fff1d2", 3.2), neighbour: std("#7a4a3a", 0.6),
    curtain: std("#a6503a", 0.95), sofa: std("#2f6f73", 0.95), seat: std("#357a7e", 0.95), pillowA: std("#e2b443", 0.95), pillowB: std("#d0643f", 0.95),
    wood: std("#9a6a44", 0.6), woodD: std("#6e4a32", 0.6), rug: new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 1 }),
    mugA: std("#f2ead8", 0.4), mugB: std("#d0643f", 0.4), pot: std("#c7704a", 0.8), leaves: std("#3e6a34", 0.9), book: std("#2f3b5a", 0.7),
    metal: std("#2e2a26", 0.4, 0.7), shade: glow("#ffd9a0", 1.6), sconce: glow("#ffd9a0", 1.8), lampBase: std("#e2b443", 0.5),
    book0: std("#a6503a", 0.8), book1: std("#2f6f73", 0.8), book2: std("#e2b443", 0.8), book3: std("#f2ead8", 0.8),
    coat: std("#6b5a48", 0.95), bowl: std("#2f6f73", 0.4), doormat: std("#5a4636", 1), bulb: glow("#ffd08a", 4.0),
    floor: new THREE.MeshStandardMaterial({ map: planks(), roughness: 0.55 }),
  };
  const objs: THREE.Object3D[] = [];
  for (const [k, gs] of Object.entries(P)) {
    const g = gs.length === 1 ? gs[0] : mergeAll(gs);
    const m = new THREE.Mesh(g, M[k] ?? std("#ff00ff"));
    const lamp = M[k] instanceof THREE.MeshBasicMaterial;
    m.castShadow = !lamp && !["floor", "rug", "doormat", "ceil", "hallCeil", "wallB", "wall", "wallR"].includes(k); m.receiveShadow = !lamp;
    m.frustumCulled = false;
    objs.push(m);
  }
  // window (night city) and two pictures
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.45), new THREE.MeshBasicMaterial({ map: cityTex(), color: new THREE.Color(1.1, 1.1, 1.2) }));
  win.position.set(3.04, 1.62, -0.65); win.rotation.y = -Math.PI / 2; objs.push(win);
  for (const [v, p, ry] of [[0, [-2.98, 1.65, -1.2], Math.PI / 2], [1, [0.9, 1.75, -3.18], 0]] as [number, V3, number][]) {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.03), std("#2b2420", 0.5)); fr.position.set(...p); fr.rotation.y = ry; objs.push(fr);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.56), new THREE.MeshStandardMaterial({ map: artTex(v), roughness: 0.7 }));
    art.position.set(p[0] + (ry ? 0.017 : 0), p[1], p[2] + (ry ? 0 : 0.017)); art.rotation.y = ry; objs.push(art);
  }
  return objs;
}
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const mergeAll = (gs: THREE.BufferGeometry[]) => {
  const withUv = gs.map((g) => { if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; });
  return mergeGeometries(withUv, false)!;
};

/** the front door leaf (hinged on its right edge seen from inside), `open` 0..1 swings it into the room */
const AptDoor: React.FC<{ open: number }> = ({ open }) => {
  const mats = useMemo(() => ({ leaf: new THREE.MeshStandardMaterial({ color: "#f4efe4", roughness: 0.55 }), knob: new THREE.MeshStandardMaterial({ color: "#c9a24a", roughness: 0.3, metalness: 0.9 }) }), []);
  const { w, h } = APT.door;
  const leaf = memo("aptLeaf", () => new RoundedBoxGeometry(w - 0.02, h - 0.02, 0.045, 2, 0.008));
  const panel = memo("aptPanel", () => new RoundedBoxGeometry(w * 0.66, h * 0.32, 0.012, 2, 0.004));
  const knob = memo("aptKnob", () => new THREE.SphereGeometry(0.032, 14, 10));
  return (
    <group position={APT_HINGE} rotation={[0, open * 1.6, 0]}>   {/* + = into the room (it used to swing into the hall, through him) */}
      <mesh geometry={leaf} material={mats.leaf} position={[-w / 2, h / 2, 0]} castShadow receiveShadow />
      <mesh geometry={panel} material={mats.leaf} position={[-w / 2, h * 0.7, 0.026]} castShadow />
      <mesh geometry={panel} material={mats.leaf} position={[-w / 2, h * 0.3, 0.026]} castShadow />
      <mesh geometry={knob} material={mats.knob} position={[-w + 0.09, 1.0, 0.055]} castShadow />
      <mesh geometry={knob} material={mats.knob} position={[-w + 0.09, 1.0, -0.055]} />
    </group>
  );
};

export const Apartment: React.FC<{ door?: number }> = ({ door = 0 }) => {
  const objs = useMemo(() => build(), []);
  return (
    <>
      {objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}
      <AptDoor open={door} />
      <pointLight position={[APT.lamp[0], 1.45, APT.lamp[2]]} color="#ffcf92" intensity={7} distance={8} decay={2} castShadow={false} />
      <pointLight position={[-1.2, 0.85, -1.05]} color="#ffc98a" intensity={2.2} distance={4} decay={2} />
      <pointLight position={[0.9, 2.25, -2.9]} color="#ffd08a" intensity={1.4} distance={3.5} decay={2} />
      <pointLight position={[APT.door.x, 2.5, APT.door.z - 1.1]} color="#fff0d0" intensity={4} distance={4} decay={2} />
      <pointLight position={[-2.82, 1.92, -0.45]} color="#ffcf92" intensity={2.6} distance={3.6} decay={2} />
      <pointLight position={[-2.55, 2.1, -3.0]} color="#ffcf92" intensity={2.0} distance={3.2} decay={2} />
      <hemisphereLight args={["#5a6aa0", "#4a3426", 0.35]} />
    </>
  );
};
