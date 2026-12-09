// What If 05 "No Sleep" (agent A): his PARENTS' bedroom at 3 AM (s1 A2 "Everyone's asleep"). Metres, y up, floor 0.
// A queen bed with its headboard on the back wall (z = PB.Z0), mom (left from the foot) and dad (right) asleep under a
// quilt pulled up to the chin; their heads lie on the pillows (the shot draws them with <You headOnly>, at PB.heads).
// Pale blue floral wallpaper, a padded headboard, two nightstands: dad's with a red-digit alarm clock reading 3:00, mom's
// with a book and a glass; a window at the left with half-drawn curtains: cold moonlight in a soft shaft across the quilt.
// The quilt breathes (`breath` 0..1 lifts the bumps over their chests). Built once (memo), merged per material.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { memo } from "../util";
import { LookRig } from "../../engine/rig";

type V3 = [number, number, number];
export const PB = {
  X0: -2.4, X1: 2.4, Z0: -1.9, Z1: 2.6, H: 2.5,
  bed: { x0: -0.82, x1: 0.82, z0: -1.86, z1: 0.32, top: 0.56 },
  /** head centres on the pillows (mom = left from the foot = +x? no: seen from the foot looking -z, left is -x) */
  heads: { mom: [-0.4, 0.78, -1.42] as V3, dad: [0.4, 0.8, -1.4] as V3 },
  clock: [1.12, 0.6, -1.62] as V3,
  win: { x0: -2.4, z0: -1.2, z1: 0.0, y0: 0.9, y1: 2.15 },
};

function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) {
  return memo(`sleepPB:${key}`, () => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
    return t;
  });
}
const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const paper = () => canvasTex("paper", 512, 512, (g) => {
  g.fillStyle = "#9fb3c4"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * 128 + 64 + (j % 2) * 64, y = j * 128 + 64;
    g.fillStyle = "rgba(255,255,255,0.18)";
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * 12, y + Math.sin(a) * 12, 9, 6, a, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "rgba(230,190,120,0.25)"; g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
  }
}, [3, 1.4]);
const quiltTex = () => canvasTex("quilt", 512, 512, (g) => {
  const C = ["#d7a3a0", "#e9dcc4", "#b9c9a8", "#e3c08a"];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = C[(i + j * 3 + Math.floor(rnd(i * 8 + j) * 2)) % 4]; g.fillRect(i * 64, j * 64, 64, 64); }
  g.strokeStyle = "rgba(90,60,50,0.3)"; g.lineWidth = 2;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
}, [2, 2]);
const nightTex = () => canvasTex("night", 512, 512, (g) => {
  const s = g.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, "#0c1432"); s.addColorStop(1, "#2a3a66"); g.fillStyle = s; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#16213a"; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(i * 100 + 20, 420, 80 + rnd(i) * 30, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#eef1ff"; g.beginPath(); g.arc(330, 120, 30, 0, Math.PI * 2); g.fill();
});

type Parts = Record<string, THREE.BufferGeometry[]>;
const add = (P: Parts, k: string, g: THREE.BufferGeometry) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(a)) n.deleteAttribute(a);
  if (!n.attributes.uv) n.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
  (P[k] ??= []).push(n);
};
const box = (P: Parts, k: string, x: [number, number], y: [number, number], z: [number, number]) => {
  const g = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]);
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2); add(P, k, g);
};
const rbox = (P: Parts, k: string, c: V3, s: V3, r: number) => { const g = new RoundedBoxGeometry(s[0], s[1], s[2], 3, r); g.translate(...c); add(P, k, g); };
const cyl = (P: Parts, k: string, c: V3, r0: number, r1: number, h: number, seg = 20) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg); g.translate(c[0], c[1] + h / 2, c[2]); add(P, k, g); };

function build() {
  const P: Parts = {};
  const { X0, X1, Z0, Z1, H, bed, win } = PB;
  const fl = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0); fl.rotateX(-Math.PI / 2); fl.translate(0, 0, (Z0 + Z1) / 2); add(P, "floor", fl);
  box(P, "ceil", [X0, X1], [H, H + 0.1], [Z0, Z1]);
  const wp = (w: number, h: number, at: V3, ry: number) => { const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 1.6, uv.getY(i) * h / 1.6); g.rotateY(ry); g.translate(...at); add(P, "paper", g); };
  wp(X1 - X0, H, [0, H / 2, Z0], 0);
  wp(Z1 - Z0, H, [X1, H / 2, (Z0 + Z1) / 2], -Math.PI / 2);
  // left wall with the window opening (walls are planes; the window is a recess with a night view)
  wp(win.z0 - Z0, H, [X0, H / 2, (Z0 + win.z0) / 2], Math.PI / 2);
  wp(Z1 - win.z1, H, [X0, H / 2, (win.z1 + Z1) / 2], Math.PI / 2);
  wp(win.z1 - win.z0, win.y0, [X0, win.y0 / 2, (win.z0 + win.z1) / 2], Math.PI / 2);
  wp(win.z1 - win.z0, H - win.y1, [X0, (H + win.y1) / 2, (win.z0 + win.z1) / 2], Math.PI / 2);
  box(P, "trim", [X0, X0 + 0.04], [win.y0 - 0.05, win.y0], [win.z0 - 0.08, win.z1 + 0.08]);
  box(P, "trim", [X0, X0 + 0.03], [win.y0, win.y1 + 0.07], [win.z0 - 0.07, win.z0]);
  box(P, "trim", [X0, X0 + 0.03], [win.y0, win.y1 + 0.07], [win.z1, win.z1 + 0.07]);
  box(P, "trim", [X0, X0 + 0.03], [win.y1, win.y1 + 0.07], [win.z0, win.z1]);
  box(P, "trim", [X0 - 0.1, X0 - 0.07], [win.y0, win.y1], [(win.z0 + win.z1) / 2 - 0.015, (win.z0 + win.z1) / 2 + 0.015]);
  box(P, "curtain", [X0 + 0.06, X0 + 0.12], [0.2, 2.35], [win.z0 - 0.45, win.z0 + 0.12]);
  box(P, "curtain", [X0 + 0.06, X0 + 0.12], [0.2, 2.35], [win.z1 - 0.12, win.z1 + 0.45]);
  box(P, "trim", [X0, X1], [0, 0.1], [Z0, Z0 + 0.02]);
  // the bed: frame, mattress, padded headboard, pillows (the quilt is separate: it breathes)
  box(P, "woodD", [bed.x0 - 0.05, bed.x1 + 0.05], [0.12, 0.36], [bed.z0, bed.z1 + 0.05]);
  rbox(P, "mattress", [0, 0.46, (bed.z0 + bed.z1) / 2], [bed.x1 - bed.x0, 0.2, bed.z1 - bed.z0], 0.05);
  rbox(P, "head", [0, 0.95, Z0 + 0.05], [bed.x1 - bed.x0 + 0.2, 1.1, 0.09], 0.04);
  for (const x of [-0.4, 0.4]) rbox(P, "pillow", [x, 0.64, -1.58], [0.62, 0.15, 0.4], 0.07);
  for (const x of [bed.x0, bed.x1]) for (const z of [bed.z0 + 0.04, bed.z1]) box(P, "woodD", [x - 0.04, x + 0.04], [0, 0.14], [z - 0.04, z + 0.04]);
  // nightstands, a lamp (off) on each, dad's clock, mom's book + glass
  for (const s of [-1, 1]) {
    const x = s * 1.12;
    box(P, "wood", [x - 0.24, x + 0.24], [0, 0.55], [Z0 + 0.02, Z0 + 0.42]);
    box(P, "woodD", [x - 0.2, x + 0.2], [0.3, 0.33], [Z0 + 0.42, Z0 + 0.43]);
    cyl(P, "lampBase", [x + s * 0.08, 0.55, Z0 + 0.16], 0.06, 0.05, 0.22); cyl(P, "shade", [x + s * 0.08, 0.77, Z0 + 0.16], 0.14, 0.1, 0.18, 18);
  }
  rbox(P, "clock", [PB.clock[0], 0.6, PB.clock[2]], [0.18, 0.09, 0.08], 0.015);
  rbox(P, "book", [-1.08, 0.57, -1.55], [0.16, 0.03, 0.22], 0.004);
  cyl(P, "glass", [-1.25, 0.55, -1.62], 0.03, 0.033, 0.1, 14);
  // a dresser on the right wall with a mirror frame and photos
  box(P, "wood", [X1 - 0.5, X1 - 0.01], [0, 0.85], [0.2, 1.6]);
  box(P, "woodD", [X1 - 0.04, X1 - 0.01], [1.05, 1.9], [0.5, 1.3]);
  box(P, "mirror", [X1 - 0.05, X1 - 0.04], [1.1, 1.85], [0.55, 1.25]);
  const rug = new THREE.PlaneGeometry(2.4, 1.6); rug.rotateX(-Math.PI / 2); rug.translate(0, 0.005, 0.9); add(P, "rug", rug);
  const std = (c: string, r = 0.8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const M: Record<string, THREE.Material> = {
    floor: std("#7a5a40", 0.7), ceil: std("#e8e2d8", 0.95), paper: new THREE.MeshStandardMaterial({ map: paper(), roughness: 0.95 }),
    trim: std("#efe8da", 0.6), curtain: std("#c98a6a", 0.95), woodD: std("#5a3c28", 0.6), wood: std("#8a5e3e", 0.6),
    mattress: std("#f2ede2", 0.9), head: std("#6f7f9a", 0.95), pillow: std("#f4efe6", 0.9), lampBase: std("#c9a24a", 0.4, 0.5), shade: std("#efe3cc", 0.9),
    clock: std("#1c1a1c", 0.4), book: std("#8a3b30", 0.8), glass: new THREE.MeshStandardMaterial({ color: "#cfe0ee", roughness: 0.05, transparent: true, opacity: 0.4 }),
    mirror: std("#56647a", 0.1, 0.6), rug: std("#b98a5a", 1),
  };
  const objs: THREE.Object3D[] = [];
  for (const [k, gs] of Object.entries(P)) {
    const m = new THREE.Mesh(gs.length === 1 ? gs[0] : mergeGeometries(gs, false)!, M[k]);
    m.castShadow = !["floor", "ceil", "paper", "rug"].includes(k); m.receiveShadow = true; m.frustumCulled = false;
    objs.push(m);
  }
  const view = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.4), new THREE.MeshBasicMaterial({ map: nightTex() }));
  view.position.set(X0 - 0.6, 1.5, (win.z0 + win.z1) / 2); view.rotation.y = Math.PI / 2; objs.push(view);
  // the clock digits "3:00" (seven-segment, red)
  const seg = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff3a2a").multiplyScalar(1.6) });
  const S7: Record<string, number[]> = { "3": [0, 1, 2, 3, 6], "0": [0, 1, 2, 3, 4, 5] };
  const segBox = (i: number): [number, number, number, number] => [[0, 1, 0.8, 0.12], [0.86, 0.74, 0.12, 0.5], [0.86, 0.26, 0.12, 0.5], [0, -0.0, 0.8, 0.12], [-0.86, 0.26, 0.12, 0.5], [-0.86, 0.74, 0.12, 0.5], [0, 0.5, 0.8, 0.12]][i] as [number, number, number, number];
  const digits = new THREE.Group();
  ["3", "", "0", "0"].forEach((d, k) => {
    const cx = -0.05 + k * 0.03 - (k > 1 ? 0.0 : 0);
    if (!d) { for (const y of [0.012, 0.028]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.004, 0.004), seg); m.position.set(cx, y, 0); digits.add(m); } return; }
    for (const i of S7[d]) { const [x, y, w, h] = segBox(i); const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.011, h * 0.026 + 0.002), seg); m.position.set(cx + x * 0.0075, y * 0.04, 0); digits.add(m); }
  });
  digits.position.set(PB.clock[0], 0.575, PB.clock[2] + 0.042); objs.push(digits);
  return objs;
}

/** the quilt: one soft cover over the two sleepers (a displaced grid), lumps over their bodies rise with `breath` */
const Quilt: React.FC<{ breath: [number, number] }> = ({ breath }) => {
  const { bed } = PB;
  const NU = 40, NV = 40;
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1, NU - 1, NV - 1), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: quiltTex(), roughness: 0.95, side: THREE.DoubleSide }), []);
  const pos = geo.attributes.position as THREE.BufferAttribute, uv = geo.attributes.uv as THREE.BufferAttribute;
  const x0 = bed.x0 - 0.22, x1 = bed.x1 + 0.22, z0 = -1.32, z1 = bed.z1 + 0.25, top = bed.top + 0.03;
  const bodies = [{ x: -0.4, b: breath[0] }, { x: 0.4, b: breath[1] }];
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i), v = 1 - uv.getY(i);
    let x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * v, y = top;
    // drape over the edges (sides and the foot)
    const ox = Math.max(bed.x0 - x, x - bed.x1, 0), oz = Math.max(z - bed.z1, 0);
    if (ox > 0) { y -= ox * 2.2; x = x < 0 ? bed.x0 - 0.04 - ox * 0.1 : bed.x1 + 0.04 + ox * 0.1; }
    if (oz > 0) { y -= oz * 2.2; z = bed.z1 + 0.04 + oz * 0.1; }
    // bodies: shoulders / chest bump near the top, a long low ridge of the legs
    for (const B of bodies) {
      const dx = (x - B.x) / 0.27, along = (z - z0) / (bed.z1 - z0);
      const chest = Math.exp(-dx * dx) * Math.exp(-(((along - 0.12) / 0.16) ** 2)) * (0.15 + 0.02 * B.b);
      const legs = Math.exp(-((dx / 0.8) ** 2)) * (along > 0.2 ? 0.08 * (1 - 0.4 * along) : 0) * Math.min(1, (along - 0.2) / 0.1 + 1);
      const hips = Math.exp(-dx * dx) * Math.exp(-(((along - 0.42) / 0.14) ** 2)) * 0.06;
      y += Math.max(chest, legs, hips) * (ox > 0 || oz > 0 ? 0 : 1);
    }
    y += 0.008 * Math.sin(u * 37) * Math.sin(v * 23);
    pos.setXYZ(i, x, Math.max(0.02, y), z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return <mesh geometry={geo} material={mat} rotation={[0, 0, 0]} castShadow receiveShadow frustumCulled={false} />;
};

export const ParentsBedroom: React.FC<{ breath?: [number, number] }> = ({ breath = [0, 0] }) => {
  const objs = useMemo(() => build(), []);
  return (
    <>
      {objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}
      <Quilt breath={breath} />
    </>
  );
};
/** moonlight from the window (the key the cast reads), a dim blue fill, the red clock glow */
export const ParentsLight: React.FC<{ target?: V3 }> = ({ target = [0, 0.7, -1.3] }) => (
  <>
    <LookRig look="night" background={false} keyColor="#b4c6ff" keyI={1.5} sunWorld={[-1, 0.75, 0.35]} target={target} shadowSize={3.5}
      sky="#3a4878" ground="#1a1612" fillI={0.85} fog={["#141a2c", 20, 60]} />
    <pointLight position={[PB.X0 + 0.4, 1.6, -0.6]} color="#9fb4ff" intensity={2.2} distance={4} decay={2} />
    <pointLight position={[PB.clock[0], 0.66, PB.clock[2] + 0.12]} color="#ff4a30" intensity={0.25} distance={0.8} decay={2} />
  </>
);
