// What If 04 "Ten Million" (agent B): a small geometry kit shared by the motel (motel.tsx) and the diner (diner.tsx):
// boxes / rounded boxes / cylinders / planes in world metres, merged per material key (one draw call per material),
// world-metre uvs so PBR textures tile in metres; canvas textures (cached per page); a neon-tube text texture.
// Render-safety: geometry and textures are built once per page (memo) during render; nothing is set in effects.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { memo } from "../util";

export type V3 = [number, number, number];
export type Parts = Record<string, THREE.BufferGeometry[]>;

const keepAttrs = (g: THREE.BufferGeometry) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(a)) n.deleteAttribute(a);
  if (!n.attributes.uv) n.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
  return n;
};
export const add = (P: Parts, k: string, g: THREE.BufferGeometry) => { (P[k] ??= []).push(keepAttrs(g)); };
/** box mapping: each face gets uv = its two world coordinates / s */
export function worldUV(g: THREE.BufferGeometry, s = 1) {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u / s; uv[i * 2 + 1] = v / s;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}
/** axis-aligned box from ranges */
export const box = (P: Parts, k: string, x: [number, number], y: [number, number], z: [number, number], s = 1) => {
  const g = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]);
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  add(P, k, worldUV(g, s));
};
/** rounded box at centre c, size sz, turned rotY about y */
export const rbox = (P: Parts, k: string, c: V3, sz: V3, r: number, rotY = 0, s = 1) => {
  const g = new RoundedBoxGeometry(sz[0], sz[1], sz[2], 3, Math.min(r, Math.min(...sz) / 2 - 1e-4));
  worldUV(g, s);
  if (rotY) g.rotateY(rotY);
  g.translate(...c);
  add(P, k, g);
};
/** cylinder standing on c (bottom radius r0, top r1), optionally rotated (x, y, z rad) about its base */
export const cyl = (P: Parts, k: string, c: V3, r0: number, r1: number, h: number, seg = 20, rot?: V3) => {
  const g = new THREE.CylinderGeometry(r1, r0, h, seg);
  g.translate(0, h / 2, 0);
  if (rot) { g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]); }
  g.translate(...c);
  add(P, k, g);
};
/** a plane (w x h) rotated (x, y, z rad) and moved to c; its uv is 0..1 */
export const plane = (P: Parts, k: string, c: V3, w: number, h: number, rot: V3 = [0, 0, 0]) => {
  const g = new THREE.PlaneGeometry(w, h);
  g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]);
  g.translate(...c);
  add(P, k, g);
};
export const mergeAll = (gs: THREE.BufferGeometry[]) => (gs.length === 1 ? gs[0] : mergeGeometries(gs, false)!);

/** a wall slab in the plane x = const or z = const with rectangular holes (a, y ranges): split into strips */
export function wallWithHoles(P: Parts, k: string, axis: "x" | "z", at: [number, number], span: [number, number], H: number,
  holes: { a: [number, number]; y: [number, number] }[], s = 1) {
  const cuts = [span[0], ...holes.flatMap((h) => h.a), span[1]].sort((a, b) => a - b);
  for (let i = 0; i < cuts.length - 1; i++) {
    const a0 = cuts[i], a1 = cuts[i + 1];
    if (a1 - a0 < 1e-4) continue;
    const hole = holes.find((h) => h.a[0] <= a0 + 1e-6 && h.a[1] >= a1 - 1e-6);
    const ys: [number, number][] = hole ? [[0, hole.y[0]], [hole.y[1], H]] : [[0, H]];
    for (const y of ys) if (y[1] - y[0] > 1e-4) {
      if (axis === "z") box(P, k, [a0, a1], y, at, s); else box(P, k, at, y, [a0, a1], s);
    }
  }
}

// ---------------------------------------------------------------- materials / textures
export const std = (c: string, r = 0.8, m = 0, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
/** an emissive "glow" material (lamp bulbs, neon tubes): colour x strength, not tone-mapped down to grey */
export const glow = (c: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: true });

export const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1], srgb = true) => memo(`tenTex:${key}`, () => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
});

/** neon-tube lettering on black (use as `map` of an additive / basic material): glow halo + white-hot core */
export const neonText = (key: string, text: string, color: string, w = 1024, h = 256, font = "bold 170px 'Arial Rounded MT Bold', Arial, sans-serif") =>
  canvasTex(`neon:${key}`, w, h, (g) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
    g.font = font; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineJoin = "round"; g.lineCap = "round";
    for (const [blur, lw, a] of [[40, 22, 0.55], [18, 14, 0.8], [6, 9, 1]] as [number, number, number][]) {
      g.save(); g.shadowColor = color; g.shadowBlur = blur; g.strokeStyle = color; g.globalAlpha = a; g.lineWidth = lw;
      g.strokeText(text, w / 2, h / 2); g.restore();
    }
    g.strokeStyle = "#fff6f0"; g.lineWidth = 3.5; g.strokeText(text, w / 2, h / 2);
  }, [1, 1]);
