// What If 05 "No Sleep" (agent C): the kit of the young family's small house (house.tsx): geometry helpers merged per
// material key (the approach of world/inv/bedroom.tsx), canvas textures (no text but clock numerals / the calendar),
// the painted night / dawn street outside the windows (one shader that mixes the two paintings smoothly), analog wall
// clocks with a ticking second hand, and the tear-off wall calendar.
// Render-safe: geometry and materials built once (memo / useMemo); everything per frame is written during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { memo } from "../util";

export type V3 = [number, number, number];
export const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------------------------------------------------------- canvas textures
export function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) {
  return memo(`hsTex:${key}`, () => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
    return t;
  });
}
export const grain = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a: number, s = 0) => {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd(i + s) < 0.5 ? "0,0,0" : "255,255,255"},${a * rnd(i * 5 + s)})`; g.fillRect(rnd(i * 3 + s) * w, rnd(i * 7 + s) * h, 2, 2); }
};

// ---------------------------------------------------------------- geometry parts (merged per material key)
export type Parts = Record<string, THREE.BufferGeometry[]>;
export const add = (P: Parts, k: string, g: THREE.BufferGeometry) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(a)) n.deleteAttribute(a);
  if (!n.attributes.uv) n.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
  (P[k] ??= []).push(n);
};
export const box = (P: Parts, k: string, x: [number, number], y: [number, number], z: [number, number]) => {
  const g = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]);
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  add(P, k, g);
};
/** a box whose UVs are in metres (tiling PBR maps keep their scale on any wall) */
export const wbox = (P: Parts, k: string, x: [number, number], y: [number, number], z: [number, number]) => {
  const g = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]);
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const u = ax > 0.5 ? p.getZ(i) : p.getX(i), v = ay > 0.5 ? p.getZ(i) : p.getY(i);
    uv.setXY(i, u, v);
  }
  add(P, k, g);
};
export const rbox = (P: Parts, k: string, x: [number, number], y: [number, number], z: [number, number], r: number) => {
  const g = new RoundedBoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0], 3, Math.min(r, (x[1] - x[0]) / 2.05, (y[1] - y[0]) / 2.05, (z[1] - z[0]) / 2.05));
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  add(P, k, g);
};
export const cyl = (P: Parts, k: string, c: V3, r0: number, r1: number, h: number, seg = 20) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg); g.translate(c[0], c[1] + h / 2, c[2]); add(P, k, g); };
/** a horizontal rod along x or z */
export const rod = (P: Parts, k: string, a: V3, b: V3, r: number, seg = 10) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const g = new THREE.CylinderGeometry(r, r, L, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  add(P, k, g);
};
export const sph = (P: Parts, k: string, c: V3, r: number, s: V3 = [1, 1, 1]) => { const g = new THREE.SphereGeometry(r, 20, 14); g.scale(...s); g.translate(...c); add(P, k, g); };
/** a soft superellipsoid blob (pillow, cushion, rolled towel) with seeded lumps */
export const puff = (P: Parts, k: string, c: V3, s: V3, n: number, lump = 0, seed = 0, rotY = 0) => {
  const g = new THREE.SphereGeometry(1, 36, 22);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const q = 1 / Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, 1 / n);
    x *= q; y *= q; z *= q;
    const l = 1 + lump * (Math.sin(x * 7 + seed) * Math.sin(z * 6 + seed * 2) + 0.5 * Math.sin(y * 9 + seed * 3));
    p.setXYZ(i, x * s[0] * l, y * s[1] * l, z * s[2] * l);
  }
  g.rotateY(rotY);
  g.translate(...c);
  g.computeVertexNormals();
  add(P, k, g);
};
/** a hanging curtain with pleats; axis "x" = hangs in a plane of constant z (spans x), "z" = constant x (spans z) */
export const curtain = (P: Parts, k: string, axis: "x" | "z", at: number, a0: number, a1: number, y0: number, y1: number, depth = 0.028) => {
  const g = new THREE.PlaneGeometry(a1 - a0, y1 - y0, 28, 6);
  if (axis === "z") g.rotateY(Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const s = axis === "z" ? p.getZ(i) : p.getX(i), yy = p.getY(i);
    const w = depth * Math.sin(s * 34) * (0.8 + 0.2 * (yy / (y1 - y0) + 0.5));
    if (axis === "z") p.setXYZ(i, at + w, (y0 + y1) / 2 + yy, (a0 + a1) / 2 + s);
    else p.setXYZ(i, (a0 + a1) / 2 + s, (y0 + y1) / 2 + yy, at + w);
  }
  g.computeVertexNormals();
  add(P, k, g);
};
/** a flat picture / panel facing +z (or rotated by rotY) */
export const panel = (P: Parts, k: string, c: V3, w: number, h: number, rotY = 0) => { const g = new THREE.PlaneGeometry(w, h); g.rotateY(rotY); g.translate(...c); add(P, k, g); };
export const mergeAll = (gs: THREE.BufferGeometry[]) => (gs.length === 1 ? gs[0] : mergeGeometries(gs, false)!);
export const std = (c: string, r = 0.8, m = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });
export const glow = (c: string, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: true });

/** the merged meshes of a parts table; materials by key (null = not drawn) */
export const PartsMesh: React.FC<{ id: string; build: () => Parts; mat: (k: string) => THREE.Material | null; noCast?: string[]; noReceive?: string[] }> = ({ id, build, mat, noCast = [], noReceive = [] }) => {
  const parts = useMemo(() => memo(`hsParts:${id}`, () => Object.entries(build()).map(([k, gs]) => [k, mergeAll(gs)] as [string, THREE.BufferGeometry])), [id, build]);
  return (
    <>
      {parts.map(([k, g]) => {
        const m = mat(k);
        if (!m) return null;
        return <mesh key={k} geometry={g} material={m} castShadow={!noCast.includes(k)} receiveShadow={!noReceive.includes(k)} frustumCulled={false} />;
      })}
    </>
  );
};

// ---------------------------------------------------------------- the street outside (painted, night <-> dawn)
// One layout drawn twice (night / dawn), so a mix between the paintings is a smooth time-lapse: the same houses, trees
// and lamps; the sky, the windows and the lamp pools change. Equirect-free: a big curved panorama strip (cylinder
// segment) around the house, its middle (u = 0.5) facing the view direction.
const VW = 3072, VH = 1024, HZ = 600;          // horizon (px from the top); the panorama spans ~150 deg
type House = { x: number; w: number; h: number; roof: number; col: string; roofCol: string; porch: boolean; lit: number[] };
const VIEW_HOUSES: House[] = (() => {
  const cols = ["#d9cdb8", "#b9c7cf", "#cdb9a6", "#c4cdb0", "#d8c39a", "#b7b2c4", "#e0d6c6"];
  const roofs = ["#5e4a42", "#4b505e", "#6a4e3c", "#4e5a4c", "#5a4652"];
  const out: House[] = [];
  let x = -40;
  for (let i = 0; x < VW + 40; i++) {
    const w = 150 + rnd(i + 3) * 70, h = 82 + rnd(i + 7) * 30;
    out.push({ x, w, h, roof: 46 + rnd(i + 11) * 26, col: cols[i % cols.length], roofCol: roofs[i % roofs.length], porch: rnd(i + 5) > 0.35, lit: [rnd(i + 21) > 0.82 ? 1 : 0, rnd(i + 23) > 0.9 ? 1 : 0] });
    x += w + 60 + rnd(i + 13) * 70;
  }
  return out;
})();
const LAMPS_X = [420, 1290, 2180, 2900];
const mixC = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
function paintView(g: CanvasRenderingContext2D, dawn: boolean) {
  const W = VW, H = VH;
  // sky
  const sky = g.createLinearGradient(0, 0, 0, HZ);
  if (!dawn) { sky.addColorStop(0, "#0b1430"); sky.addColorStop(0.55, "#1a2a52"); sky.addColorStop(1, "#33476e"); }
  else { sky.addColorStop(0, "#5a7fb8"); sky.addColorStop(0.45, "#a7b9d6"); sky.addColorStop(0.8, "#f3c9a0"); sky.addColorStop(1, "#ffd9a0"); }
  g.fillStyle = sky; g.fillRect(0, 0, W, HZ + 2);
  if (!dawn) {
    for (let i = 0; i < 260; i++) { const a = 0.25 + 0.55 * rnd(i + 400); g.fillStyle = `rgba(235,240,255,${a})`; const r = 1 + rnd(i + 401) * 1.6; g.beginPath(); g.arc(rnd(i + 402) * W, rnd(i + 403) * (HZ - 160), r, 0, Math.PI * 2); g.fill(); }
    // the moon (upper left of the middle) with a soft halo
    const mx = W * 0.4, my = 150;
    const halo = g.createRadialGradient(mx, my, 10, mx, my, 220); halo.addColorStop(0, "rgba(200,215,255,0.35)"); halo.addColorStop(1, "rgba(200,215,255,0)");
    g.fillStyle = halo; g.fillRect(mx - 230, my - 230, 460, 460);
    g.fillStyle = "#f1eedf"; g.beginPath(); g.arc(mx, my, 38, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(190,185,165,0.5)"; for (const [dx, dy, r] of [[-10, -8, 8], [12, 6, 6], [-4, 14, 5]]) { g.beginPath(); g.arc(mx + dx, my + dy, r, 0, Math.PI * 2); g.fill(); }
  } else {
    // the sun just under the horizon on the right of the middle: a warm glow, thin clouds lit from below
    const sx = W * 0.6, sy = HZ + 10;
    const sun = g.createRadialGradient(sx, sy, 0, sx, sy, 700); sun.addColorStop(0, "rgba(255,236,190,1)"); sun.addColorStop(0.15, "rgba(255,214,150,0.8)"); sun.addColorStop(1, "rgba(255,200,150,0)");
    g.fillStyle = sun; g.fillRect(0, 0, W, HZ + 2);
    for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(255,${190 + rnd(i) * 40},${170 + rnd(i + 2) * 30},0.55)`; g.beginPath(); g.ellipse(rnd(i + 30) * W, 200 + rnd(i + 31) * 260, 140 + rnd(i + 32) * 160, 10 + rnd(i + 33) * 10, 0, 0, Math.PI * 2); g.fill(); }
  }
  // far tree line and roofs beyond the street
  g.fillStyle = dawn ? "#6f7f7c" : "#101a2a";
  for (let x = -20; x < W + 40; x += 34) { g.beginPath(); g.arc(x, HZ - 40 - rnd(x) * 34, 30 + rnd(x + 1) * 18, 0, Math.PI * 2); g.fill(); }
  g.fillRect(0, HZ - 44, W, 50);
  // ground: lawns, sidewalk, the street (the bottom of the panorama is the street right in front of our house)
  const gr = g.createLinearGradient(0, HZ, 0, H);
  if (!dawn) { gr.addColorStop(0, "#1a2a26"); gr.addColorStop(1, "#0e1714"); } else { gr.addColorStop(0, "#6e8a5c"); gr.addColorStop(1, "#4d6a42"); }
  g.fillStyle = gr; g.fillRect(0, HZ, W, H - HZ);
  g.fillStyle = dawn ? "#b9b3a8" : "#3a3e48"; g.fillRect(0, HZ + 78, W, 18);         // far sidewalk
  g.fillStyle = dawn ? "#6b6a6e" : "#1c1e26"; g.fillRect(0, HZ + 96, W, 150);        // street
  g.fillStyle = dawn ? "#d8cfa0" : "#5a5640"; for (let x = 0; x < W; x += 120) g.fillRect(x, HZ + 168, 60, 5);
  g.fillStyle = dawn ? "#c2bcb0" : "#41444e"; g.fillRect(0, HZ + 246, W, 22);        // our sidewalk
  // houses across the street
  for (const [i, h] of VIEW_HOUSES.entries()) {
    const base = HZ + 60, top = base - h.h;
    const wall = dawn ? h.col : mixC(h.col, "#141c30", 0.8), roof = dawn ? h.roofCol : mixC(h.roofCol, "#0a0f1c", 0.75);
    g.fillStyle = wall; g.fillRect(h.x, top, h.w, h.h);
    g.fillStyle = roof; g.beginPath(); g.moveTo(h.x - 10, top + 2); g.lineTo(h.x + h.w / 2, top - h.roof); g.lineTo(h.x + h.w + 10, top + 2); g.fill();
    // chimney
    if (i % 3 === 0) { g.fillRect(h.x + h.w * 0.7, top - h.roof * 0.75, 14, h.roof * 0.6); }
    // windows (two up, two down) + the door
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      const wx = h.x + 18 + c * (h.w - 58), wy = top + 12 + r * (h.h * 0.46);
      const lit = !dawn && h.lit[(r + c) % 2] && r === 1 - c;
      g.fillStyle = lit ? "#ffcf86" : dawn ? "#8ea4b8" : "#1c2438";
      g.fillRect(wx, wy, 22, 22);
      g.fillStyle = dawn ? "#f4efe4" : mixC("#f4efe4", "#141c30", 0.75); g.fillRect(wx + 10, wy, 2, 22); g.fillRect(wx, wy + 10, 22, 2);
    }
    g.fillStyle = dawn ? "#7a4e3a" : "#24181a"; g.fillRect(h.x + h.w / 2 - 9, base - 34, 18, 34);
    if (h.porch) {
      g.fillStyle = dawn ? "#efe8da" : mixC("#efe8da", "#141c30", 0.78);
      g.fillRect(h.x + h.w / 2 - 40, base - 44, 80, 6);
      g.fillRect(h.x + h.w / 2 - 38, base - 40, 4, 40); g.fillRect(h.x + h.w / 2 + 34, base - 40, 4, 40);
    }
    // a lawn bush or two in front
    g.fillStyle = dawn ? "#4f6e44" : "#0f1a16";
    for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(h.x + 10 + k * (h.w / 2.4), base + 4 - rnd(i * 5 + k) * 4, 12 + rnd(i + k) * 8, 0, Math.PI * 2); g.fill(); }
  }
  // street trees (two kinds): round maples and tall narrow ones, on the lawns
  for (let i = 0; i < 14; i++) {
    const x = 80 + i * 225 + rnd(i + 70) * 80, base = HZ + 74, tall = rnd(i + 71) > 0.6;
    g.fillStyle = dawn ? "#4a3a30" : "#0d0f14"; g.fillRect(x - 5, base - (tall ? 120 : 90), 10, tall ? 120 : 90);
    g.fillStyle = dawn ? (tall ? "#3f5e3a" : "#58764a") : (tall ? "#0b1512" : "#101c18");
    if (tall) { g.beginPath(); g.ellipse(x, base - 150, 34, 86, 0, 0, Math.PI * 2); g.fill(); }
    else for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + (rnd(i * 9 + k) - 0.5) * 80, base - 120 - rnd(i * 9 + k + 1) * 50, 34 + rnd(k + i) * 14, 0, Math.PI * 2); g.fill(); }
  }
  // parked cars along the far curb (no brands: simple boxy shapes)
  for (const [k, x] of [260, 1010, 1720, 2480].entries()) {
    const c = ["#6e2a26", "#4a6a82", "#c4b48a", "#3c4a3a"][k];
    g.fillStyle = dawn ? c : mixC(c, "#0c1220", 0.75);
    g.beginPath(); g.roundRect(x, HZ + 104, 150, 30, 8); g.fill(); g.beginPath(); g.roundRect(x + 28, HZ + 84, 88, 26, 10); g.fill();
    g.fillStyle = dawn ? "#9fb4c4" : "#1a2234"; g.fillRect(x + 36, HZ + 89, 32, 15); g.fillRect(x + 74, HZ + 89, 34, 15);
    g.fillStyle = "#121212"; g.beginPath(); g.arc(x + 30, HZ + 134, 12, 0, Math.PI * 2); g.arc(x + 120, HZ + 134, 12, 0, Math.PI * 2); g.fill();
  }
  // streetlamps: poles + heads; at night a warm pool on the street and a halo (off at dawn)
  for (const x of LAMPS_X) {
    const base = HZ + 92;
    if (!dawn) {
      const pool = g.createRadialGradient(x + 40, base + 40, 5, x + 40, base + 40, 150);
      pool.addColorStop(0, "rgba(255,196,120,0.55)"); pool.addColorStop(1, "rgba(255,196,120,0)");
      g.fillStyle = pool; g.beginPath(); g.ellipse(x + 40, base + 40, 160, 46, 0, 0, Math.PI * 2); g.fill();
      const halo = g.createRadialGradient(x + 44, base - 196, 2, x + 44, base - 196, 70);
      halo.addColorStop(0, "rgba(255,220,160,0.9)"); halo.addColorStop(1, "rgba(255,200,140,0)");
      g.fillStyle = halo; g.fillRect(x - 40, base - 280, 170, 170);
    }
    g.fillStyle = dawn ? "#4a4c52" : "#1a1c22"; g.fillRect(x - 4, base - 200, 8, 200); g.fillRect(x - 4, base - 204, 52, 6);
    g.fillStyle = dawn ? "#d8d4c6" : "#ffe4b0"; g.fillRect(x + 32, base - 199, 24, 7);
  }
  grain(g, W, H, 26000, 0.06, dawn ? 7 : 3);
}
const viewTex = (dawn: boolean) => canvasTex(`view${dawn ? 1 : 0}`, VW, VH, (g) => paintView(g, dawn));

/** the painted street outside: a curved strip of radius R around `center`, its middle facing yaw (deg, 0 = the view
 *  looks toward -z). k = 0 night .. 1 dawn (any value: a smooth mix). y0 = the panorama's horizon height. */
export const StreetView: React.FC<{ center: V3; yaw?: number; R?: number; k?: number; horizonY?: number; gain?: number }> = ({ center, yaw = 0, R = 26, k = 0, horizonY = 1.0, gain = 1 }) => {
  const span = (150 * Math.PI) / 180, height = (R * span * VH) / VW;
  const geo = memo(`hsViewGeo:${R}`, () => {
    const g = new THREE.CylinderGeometry(R, R, height, 64, 1, true, Math.PI - span / 2, span);
    // CylinderGeometry thetaStart is measured from +z toward +x; the strip around -z is theta = pi
    return g;
  });
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uA: { value: viewTex(false) }, uB: { value: viewTex(true) }, uK: { value: 0 }, uG: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D uA; uniform sampler2D uB; uniform float uK; uniform float uG; varying vec2 vUv;
      void main(){ vec2 uv = vec2(1.0 - vUv.x, vUv.y); vec4 a = texture2D(uA, uv), b = texture2D(uB, uv);
        gl_FragColor = vec4(mix(a.rgb, b.rgb, uK) * uG, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: true, fog: false,
  }), []);
  mat.uniforms.uK.value = Math.min(1, Math.max(0, k));
  mat.uniforms.uG.value = gain;
  // the horizon line of the painting (HZ px from the top) sits at horizonY
  const yC = horizonY + height * (HZ / VH - 0.5);
  return <mesh geometry={geo} material={mat} position={[center[0], center[1] + yC, center[2]]} rotation={[0, (yaw * Math.PI) / 180, 0]} frustumCulled={false} />;
};

// ---------------------------------------------------------------- analog wall clock
type ClockStyle = { rim: string; face: string; ink: string; hand: string; sec: string; numerals?: "all" | "four" };
const clockFace = (key: string, s: ClockStyle) => canvasTex(`clockFace:${key}`, 512, 512, (g) => {
  g.fillStyle = s.face; g.beginPath(); g.arc(256, 256, 252, 0, Math.PI * 2); g.fill();
  g.fillStyle = s.ink; g.strokeStyle = s.ink;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, big = i % 5 === 0;
    g.lineWidth = big ? 9 : 3.5;
    const r0 = big ? 206 : 220, r1 = 236;
    g.beginPath(); g.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0); g.lineTo(256 + Math.sin(a) * r1, 256 - Math.cos(a) * r1); g.stroke();
  }
  g.font = "bold 70px 'Patrick Hand', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let n = 1; n <= 12; n++) {
    if (s.numerals === "four" && n % 3) continue;
    const a = (n / 12) * Math.PI * 2;
    g.fillText(String(n), 256 + Math.sin(a) * 166, 262 - Math.cos(a) * 166);
  }
  grain(g, 512, 512, 3000, 0.05);
});
/** a round wall clock facing +z (rotY turns it), centre `pos`, radius r. `hours` = time (e.g. 3.0, 23.0); the second
 *  hand ticks once a second from `f` (frames). */
export const WallClock: React.FC<{ pos: V3; rotY?: number; r?: number; hours: number; f: number; style: ClockStyle; id: string }> = ({ pos, rotY = 0, r = 0.16, hours, f, style, id }) => {
  const mats = useMemo(() => ({
    rim: std(style.rim, 0.45), face: new THREE.MeshStandardMaterial({ map: clockFace(id, style), roughness: 0.7 }),
    hand: std(style.hand, 0.5), sec: std(style.sec, 0.5), pin: std(style.hand, 0.4, 0.4),
  }), [id, style]);
  const rimG = memo(`hsClockRim:${r}`, () => { const g = new THREE.TorusGeometry(r, r * 0.09, 12, 48); return g; });
  const backG = memo(`hsClockBack:${r}`, () => { const g = new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.03, 48); g.rotateX(Math.PI / 2); return g; });
  const faceG = memo(`hsClockFaceG:${r}`, () => new THREE.CircleGeometry(r * 0.98, 48));
  const handG = memo("hsClockHand", () => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return g; });
  const sec = Math.floor(f / 30);
  const h12 = ((hours % 12) + 12) % 12;
  const aH = (h12 / 12) * Math.PI * 2, aM = ((hours % 1) + 0) * Math.PI * 2, aS = ((sec % 60) / 60) * Math.PI * 2 + 0.9;
  const hand = (a: number, len: number, w: number, z: number, m: THREE.Material, k: string, tail = 0) => (
    <mesh key={k} geometry={handG} material={m} position={[Math.sin(a) * -tail, -Math.cos(a) * -tail, z]} rotation={[0, 0, -a]} scale={[w, len + tail, 0.004]} castShadow />
  );
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh geometry={backG} material={mats.rim} position={[0, 0, 0.015]} castShadow receiveShadow />
      <mesh geometry={rimG} material={mats.rim} position={[0, 0, 0.034]} castShadow receiveShadow />
      <mesh geometry={faceG} material={mats.face} position={[0, 0, 0.032]} receiveShadow />
      {hand(aH, r * 0.5, r * 0.075, 0.042, mats.hand, "h")}
      {hand(aM, r * 0.76, r * 0.05, 0.049, mats.hand, "m")}
      {hand(aS, r * 0.82, r * 0.018, 0.056, mats.sec, "s", r * 0.18)}
      <mesh position={[0, 0, 0.06]} material={mats.pin}><cylinderGeometry args={[r * 0.05, r * 0.05, 0.006, 16]} /></mesh>
    </group>
  );
};
export const CLOCKS = {
  nursery: { rim: "#f4efe4", face: "#fbf6ec", ink: "#4a6e8c", hand: "#3a4a5e", sec: "#e2704f", numerals: "all" } as ClockStyle,
  hall: { rim: "#7a5236", face: "#f3ead6", ink: "#2e2420", hand: "#2a211c", sec: "#a8432e", numerals: "all" } as ClockStyle,
  living: { rim: "#2f3a40", face: "#efe8d8", ink: "#2a2a2a", hand: "#1e1e1e", sec: "#c8462e", numerals: "four" } as ClockStyle,
};

// ---------------------------------------------------------------- the tear-off wall calendar
/** a calendar page: the weekday on top, the big day number, a small month line */
const pageTex = (day: string, num: number) => canvasTex(`calPage:${day}${num}`, 256, 320, (g) => {
  g.fillStyle = "#fbf7ee"; g.fillRect(0, 0, 256, 320);
  g.fillStyle = day === "SUN" ? "#c8462e" : "#2b3f6b"; g.fillRect(0, 0, 256, 74);
  g.fillStyle = "#fbf7ee"; g.font = "60px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(day, 128, 40);
  g.fillStyle = "#1f1b18"; g.font = "150px 'Luckiest Guy', sans-serif";
  g.fillText(String(num), 128, 196);
  g.fillStyle = "#8a8070"; g.fillRect(40, 288, 176, 4);
  grain(g, 256, 320, 1600, 0.05);
});
export const CAL = { w: 0.2, h: 0.25, board: 0.012 };
/** pages: [weekday, number] from the top page down; `top` = index of the top page still attached; `torn` = the page
 *  being torn off: its index and a world-to-calendar-local matrix-free placement (position / rotation in calendar
 *  local space, metres / radians) so the shot can move it with the hand. The calendar faces +z. */
export const TearCalendar: React.FC<{ pos: V3; rotY?: number; pages: [string, number][]; top: number; torn?: { i: number; p: V3; r: V3 } | null }> = ({ pos, rotY = 0, pages, top, torn }) => {
  const mats = useMemo(() => ({
    board: std("#7a5236", 0.6), back: std("#efe6d4", 0.9), ring: std("#3a3a3a", 0.35, 0.7),
    pages: pages.map(([d, n]) => new THREE.MeshStandardMaterial({ map: pageTex(d, n), roughness: 0.92, side: THREE.DoubleSide })),
    edge: std("#ece4d2", 0.95),
  }), [pages]);
  const { w, h } = CAL;
  const pageG = memo("hsCalPage", () => new THREE.PlaneGeometry(w, h * 0.8));
  // pages stacked 6 mm apart (no two surfaces in one plane); the visible top page in front
  const stackZ = (i: number) => 0.03 + 0.006 * (pages.length - i);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh material={mats.board} position={[0, h * 0.5 + 0.015, 0.01]} castShadow receiveShadow><boxGeometry args={[w + 0.03, 0.05, 0.02]} /></mesh>
      <mesh material={mats.back} position={[0, 0, 0.005]} castShadow receiveShadow><boxGeometry args={[w + 0.01, h + 0.02, 0.01]} /></mesh>
      {/* the paper block under the visible pages (its front sits 6 mm behind the last page) */}
      <mesh material={mats.edge} position={[0, -h * 0.1, 0.017]} receiveShadow><boxGeometry args={[w, h * 0.8, 0.012]} /></mesh>
      {pages.map((_, i) => {
        if (i < top) return null;
        if (i > top + 1) return null;               // only the top two are ever seen
        return <mesh key={i} geometry={pageG} material={mats.pages[i]} position={[0, -h * 0.1, stackZ(i)]} receiveShadow />;
      })}
      {torn ? <mesh geometry={pageG} material={mats.pages[torn.i]} position={torn.p} rotation={torn.r} castShadow /> : null}
    </group>
  );
};
/** where an attached page sits (calendar local), for the tearing page's start pose */
export const calPageAt = (pages: number, i: number): V3 => [0, -CAL.h * 0.1, 0.03 + 0.006 * (pages - i)];
