// What If 04 "Ten Million" (agent C): the small-town kit shared by town.tsx, bank.tsx, showroom.tsx and carwash.tsx.
// Geometry is assembled from boxes with UVs in METRES (so brick, plaster and concrete textures keep their real size on
// any wall), merged per material key and built once per page (memo). Materials are module-wide too (the two WebGL
// canvases of a crossfade share them). Sign texts are canvas textures in our own fonts (DM Serif Display for the
// classic signs, Montserrat for plain ones, Luckiest Guy for the car wash): plain words only, no brands, no logos.
// Render-safety: everything is built during render or in memo; useTex / useTownFonts hold the frame while loading.
import React from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { staticFile } from "remotion";
import { NOINK } from "../../engine/ink";
import { useAsset } from "../../engine/assets";
import { DISPLAY } from "../../engine/fonts";
import { useTex, TexSet } from "../textures";
import { memo, rng } from "../util";

export type V3 = [number, number, number];
export type P2 = [number, number];
export const D2R = Math.PI / 180;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// ---------------------------------------------------------------- fonts
export const SERIF = "TenSerif", SANS = "TenSans", FUN = DISPLAY;
/** DM Serif Display + Montserrat under our own family names (Luckiest Guy comes with the engine) */
export function useTownFonts() {
  return useAsset<boolean>("ten-town-fonts", async () => {
    const faces = [new FontFace(SERIF, `url(${staticFile("fonts/DMSerifDisplay-Regular.ttf")})`), new FontFace(SANS, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })];
    await Promise.all(faces.map((f) => f.load()));
    for (const f of faces) (document.fonts as unknown as { add: (x: FontFace) => void }).add(f);
    return true;
  });
}

// ---------------------------------------------------------------- canvas textures
/** a canvas texture drawn once per page under `key` */
export const cvTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, o: { srgb?: boolean; wrap?: boolean } = {}) =>
  memo(`ten:cv:${key}`, () => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    if (o.wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (o.srgb ?? true) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });

export type SignStyle = { bg: string; fg: string; font?: string; weight?: number; edge?: string; shadow?: string; spacing?: number; border?: string; italic?: boolean; size?: number };
/** a sign face: text centred on a board (w x h px); `size` = cap height as a share of h */
export const signTex = (text: string, w: number, h: number, s: SignStyle) => cvTex(`sign:${text}:${w}x${h}:${JSON.stringify(s)}`, w, h, (g) => {
  g.fillStyle = s.bg; g.fillRect(0, 0, w, h);
  if (s.border) { g.strokeStyle = s.border; g.lineWidth = h * 0.06; g.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16); }
  const px = Math.round(h * (s.size ?? 0.62));
  g.font = `${s.italic ? "italic " : ""}${s.weight ?? 700} ${px}px ${s.font ?? SANS}, sans-serif`;
  g.textAlign = "center"; g.textBaseline = "middle";
  const sp = s.spacing ?? 0;
  const chars = [...text], widths = chars.map((c) => g.measureText(c).width), total = widths.reduce((a, b) => a + b, 0) + sp * px * (chars.length - 1);
  let x = (w - total) / 2;
  const y = h * 0.53;
  chars.forEach((c, i) => {
    const cx = x + widths[i] / 2;
    if (s.shadow) { g.fillStyle = s.shadow; g.fillText(c, cx + px * 0.06, y + px * 0.07); }
    if (s.edge) { g.strokeStyle = s.edge; g.lineWidth = px * 0.14; g.lineJoin = "round"; g.strokeText(c, cx, y); }
    g.fillStyle = s.fg; g.fillText(c, cx, y);
    x += widths[i] + sp * px;
  });
});
/** striped awning canvas (vertical stripes, scalloped hem drawn by the geometry) */
export const stripeTex = (a: string, b: string) => cvTex(`stripe:${a}:${b}`, 256, 64, (g) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 32, 0, 32, 64); }
  const r = rng(7);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * 256, r() * 64, 2, 2); }
}, { wrap: true });

/** pale limestone ashlar: blocks 1.1 x 0.55 m (2.2 m tile = 2 x 4 blocks), soft mottling, thin dark joints */
export const ashlarTex = () => cvTex("ashlar", 1024, 1024, (g) => {
  const r = rng(23);
  g.fillStyle = "#e6dcc6"; g.fillRect(0, 0, 1024, 1024);
  for (let row = 0; row < 4; row++) for (let k = -1; k < 3; k++) {
    const x = k * 512 + (row % 2 ? 256 : 0), y = row * 256, l = 222 + r() * 16;
    g.fillStyle = `rgb(${l + 6},${l},${l - 16})`; g.fillRect(x + 3, y + 3, 506, 250);
  }
  for (let i = 0; i < 2600; i++) { const v = r(); g.fillStyle = v > 0.5 ? `rgba(120,100,70,${r() * 0.06})` : `rgba(255,250,235,${r() * 0.08})`; g.beginPath(); g.arc(r() * 1024, r() * 1024, 2 + r() * 16, 0, 7); g.fill(); }
  g.fillStyle = "rgba(90,78,60,0.55)";
  for (let row = 0; row <= 4; row++) g.fillRect(0, row * 256 - 2, 1024, 4);
  for (let row = 0; row < 4; row++) for (let k = 0; k < 3; k++) g.fillRect(k * 512 + (row % 2 ? 256 : 0) - 2, row * 256, 4, 256);
}, { wrap: true });

// ---------------------------------------------------------------- geometry assembly
export type Parts = Record<string, THREE.BufferGeometry[]>;
const keepUV = (g: THREE.BufferGeometry) => {
  const o = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(o.attributes)) if (!["position", "normal", "uv"].includes(a)) o.deleteAttribute(a);
  if (!o.attributes.uv) o.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((o.attributes.position.count) * 2), 2));
  return o;
};
export const addGeo = (P: Parts, k: string, g: THREE.BufferGeometry) => { (P[k] ??= []).push(keepUV(g)); };
/** metre UVs on an axis-aligned geometry: each face takes the two axes it spans (x/y, z/y or x/z) */
export function metreUV(g: THREE.BufferGeometry, tile = 1, off: P2 = [0, 0]) {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u: number, v: number;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); } else if (ax >= az) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = (u + off[0]) / tile; uv[i * 2 + 1] = (v + off[1]) / tile;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}
/** an axis-aligned box from ranges, metre UVs (tile = metres per texture repeat) */
export function box(P: Parts, k: string, x: P2, y: P2, z: P2, tile = 1) {
  const g = new THREE.BoxGeometry(Math.max(1e-3, x[1] - x[0]), Math.max(1e-3, y[1] - y[0]), Math.max(1e-3, z[1] - z[0]));
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  addGeo(P, k, metreUV(g, tile));
}
/** a box rotated about y by `yaw` around its own centre (metre UVs taken before the turn) */
export function boxYaw(P: Parts, k: string, c: V3, size: V3, yaw: number, tile = 1) {
  const g = metreUV(new THREE.BoxGeometry(...size), tile);
  g.rotateY(yaw); g.translate(...c);
  addGeo(P, k, g);
}
/** a vertical cylinder (axis y) from y0 to y1 */
export function cyl(P: Parts, k: string, c: P2, y: P2, r0: number, r1 = r0, seg = 16) {
  const g = new THREE.CylinderGeometry(r1, r0, y[1] - y[0], seg);
  g.translate(c[0], (y[0] + y[1]) / 2, c[1]);
  addGeo(P, k, g);
}
/** a flat quad facing +z (or rotated by yaw about y) with 0..1 UVs (signs, pictures) */
export function quad(P: Parts, k: string, c: V3, w: number, h: number, yaw = 0, pitch = 0) {
  const g = new THREE.PlaneGeometry(w, h);
  if (pitch) g.rotateX(pitch);
  if (yaw) g.rotateY(yaw);
  g.translate(...c);
  addGeo(P, k, g);
}
/** a wall slab (front at z = zf facing +z, `depth` thick) with rectangular holes [x0, x1, y0, y1]: the slab is cut into
 *  grid cells and only the cells outside every hole are kept, so the reveals of the holes are real box faces */
export function wallHoles(P: Parts, k: string, x: P2, y: P2, zf: number, depth: number, holes: [number, number, number, number][], tile = 1) {
  const xs = [...new Set([x[0], x[1], ...holes.flatMap((h) => [h[0], h[1]])])].filter((v) => v >= x[0] && v <= x[1]).sort((a, b) => a - b);
  const ys = [...new Set([y[0], y[1], ...holes.flatMap((h) => [h[2], h[3]])])].filter((v) => v >= y[0] && v <= y[1]).sort((a, b) => a - b);
  for (let j = 0; j < ys.length - 1; j++) {
    let run: number | null = null;
    for (let i = 0; i < xs.length - 1; i++) {
      const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
      const solid = !holes.some((h) => cx > h[0] && cx < h[1] && cy > h[2] && cy < h[3]);
      if (solid && run === null) run = xs[i];
      if ((!solid || i === xs.length - 2) && run !== null) {
        const end = solid ? xs[i + 1] : xs[i];
        if (end - run > 1e-4) box(P, k, [run, end], [ys[j], ys[j + 1]], [zf - depth, zf], tile);
        run = null;
      }
    }
  }
}
/** a window: frame bars round a hole, a glass pane recessed `inset` behind the front, a sill below */
export function windowIn(P: Parts, h: [number, number, number, number], zf: number, o: { frame?: string; glass?: string; inset?: number; bar?: number; sill?: string | false; mullions?: number; transom?: number; frameDepth?: number } = {}) {
  const [x0, x1, y0, y1] = h, fr = o.frame ?? "trim", b = o.bar ?? 0.06, ins = o.inset ?? 0.12, fd = o.frameDepth ?? 0.07;
  const zg = zf - ins;
  box(P, fr, [x0, x1], [y0, y0 + b], [zg - fd / 2, zg + fd / 2]);
  box(P, fr, [x0, x1], [y1 - b, y1], [zg - fd / 2, zg + fd / 2]);
  box(P, fr, [x0, x0 + b], [y0, y1], [zg - fd / 2, zg + fd / 2]);
  box(P, fr, [x1 - b, x1], [y0, y1], [zg - fd / 2, zg + fd / 2]);
  const m = o.mullions ?? 0;
  for (let i = 1; i <= m; i++) { const xm = x0 + ((x1 - x0) * i) / (m + 1); box(P, fr, [xm - b * 0.4, xm + b * 0.4], [y0, y1], [zg - fd * 0.4, zg + fd * 0.4]); }
  if (o.transom !== undefined) box(P, fr, [x0, x1], [o.transom - b * 0.4, o.transom + b * 0.4], [zg - fd * 0.4, zg + fd * 0.4]);
  box(P, o.glass ?? "glassDark", [x0 + b * 0.5, x1 - b * 0.5], [y0 + b * 0.5, y1 - b * 0.5], [zg - 0.006, zg + 0.006]);
  if (o.sill !== false) box(P, o.sill ?? "trim", [x0 - 0.06, x1 + 0.06], [y0 - 0.07, y0], [zf - 0.02, zf + 0.06]);
}
/** merge the parts per key */
export function mergeParts(P: Parts) {
  const out: Record<string, THREE.BufferGeometry> = {};
  for (const [k, gs] of Object.entries(P)) if (gs.length) out[k] = mergeGeometries(gs, false)!;
  return out;
}

// ---------------------------------------------------------------- materials
export const TOWN_TEX = ["brick.diff", "brick.nor", "concrete.diff", "concrete.nor", "granular.nor", "granular.diff", "asphalt.diff", "asphalt.nor"];
const cloneRep = (t: THREE.Texture) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.needsUpdate = true; return c; };
/** the town's materials (module-wide once the textures are in) */
export function townMats(tex: TexSet) {
  return memo("ten:town:mats", () => {
    const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
    const plaster = (color: string) => std({ color, roughness: 0.92, normalMap: tex["granular.nor"], normalScale: new THREE.Vector2(0.35, 0.35) });
    const stone = std({ color: "#ffffff", map: ashlarTex(), roughness: 0.85, normalMap: tex["granular.nor"], normalScale: new THREE.Vector2(0.4, 0.4) });
    const glass = (opacity: number, color = "#9fb3bf") => std({ color, roughness: 0.08, metalness: 0.0, transparent: true, opacity, depthWrite: false, envMapIntensity: 0.45 });
    const M: Record<string, THREE.Material> = {
      brick: std({ map: tex["brick.diff"], normalMap: tex["brick.nor"], roughness: 0.95, color: "#e6d6cc" }),
      brickDark: std({ map: tex["brick.diff"], normalMap: tex["brick.nor"], roughness: 0.95, color: "#a88f86" }),
      brickPale: std({ map: tex["brick.diff"], normalMap: tex["brick.nor"], roughness: 0.95, color: "#f6e8d6" }),
      cream: plaster("#e8dcc2"), sage: plaster("#a9b79a"), rose: plaster("#d6a48e"), sky: plaster("#9fb8c4"), mustard: plaster("#d7b25e"), white: plaster("#f1ede4"),
      stone,
      trim: std({ color: "#f0ebe0", roughness: 0.6 }),
      trimGreen: std({ color: "#2f4f45", roughness: 0.55 }),
      trimRed: std({ color: "#7b2a26", roughness: 0.55 }),
      trimBlue: std({ color: "#28466a", roughness: 0.5 }),
      metal: std({ color: "#2b2e31", roughness: 0.45, metalness: 0.6 }),
      steel: std({ color: "#b9bcbd", roughness: 0.3, metalness: 0.85 }),
      glassDark: std({ color: "#20292f", roughness: 0.06, metalness: 0.5, envMapIntensity: 1.5 }),
      glassShop: glass(0.42, "#a9bcc6"),
      glassClear: glass(0.1, "#c9d8de"),
      roomDim: std({ color: "#6c5d4e", roughness: 0.9 }),
      roomShelf: std({ color: "#8a6a48", roughness: 0.8 }),
      roomGoods: std({ color: "#c9b48a", roughness: 0.8 }),
      lampGlow: std({ color: "#fff3d8", emissive: new THREE.Color("#ffe7bf"), emissiveIntensity: 1.6, roughness: 0.5 }),
      sidewalk: std({ map: cloneRep(tex["concrete.diff"]), color: "#d8d4cc", roughness: 0.95, normalMap: tex["concrete.nor"] }),
      walkBase: std({ color: "#6e6a64", roughness: 1 }),
      curb: std({ map: tex["granular.diff"], color: "#b8b4ac", roughness: 0.9 }),
      asphalt: std({ map: tex["asphalt.diff"], normalMap: tex["asphalt.nor"], color: "#a8a6a2", roughness: 0.95 }),
      lineYellow: std({ color: "#d9b23a", roughness: 0.8 }),
      lineWhite: std({ color: "#e4e2da", roughness: 0.8 }),
      lampMetal: std({ color: "#25362f", roughness: 0.5, metalness: 0.5 }),
      wood: std({ color: "#7a5636", roughness: 0.8 }),
      roof: std({ color: "#5d5953", roughness: 0.95, map: tex["granular.diff"] }),
      soil: std({ color: "#3e3226", roughness: 1 }),
      hedge: std({ color: "#4d6b34", roughness: 0.9, normalMap: tex["granular.nor"] }),
      dark: std({ color: "#121314", roughness: 0.9 }),
    };
    return M;
  });
}
/** a sign material (unlit-ish: the board is lit by the scene, the face is a standard map) */
export const signMat = (t: THREE.Texture, glow = 0) => memo(`ten:signmat:${t.uuid}:${glow}`, () => new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: glow ? new THREE.Color("#ffffff") : new THREE.Color("#000000"), emissiveMap: glow ? t : null, emissiveIntensity: glow }));
/** the town's textures + materials (null while loading: the frame is held) */
export function useTownMats() {
  const tex = useTex(TOWN_TEX);
  const fonts = useTownFonts();
  return tex && fonts ? townMats(tex) : null;
}

// ---------------------------------------------------------------- drawing merged parts
const NO_CAST = new Set(["glassShop", "glassClear", "glassDark", "lampGlow", "lineYellow", "lineWhite"]);
/** meshes for merged parts: material by key from `mats` (or `extra`), NOINK, shadows on (glass does not cast) */
export const PartsMesh: React.FC<{ parts: Record<string, THREE.BufferGeometry>; mats: Record<string, THREE.Material>; extra?: Record<string, THREE.Material>; shadows?: boolean }> = ({ parts, mats, extra, shadows = true }) => (
  <>
    {Object.entries(parts).map(([k, g]) => {
      const m = extra?.[k] ?? mats[k];
      if (!m) return null;
      const tr = (m as THREE.MeshStandardMaterial).transparent;
      return <mesh key={k} geometry={g} material={m} castShadow={shadows && !NO_CAST.has(k) && !tr} receiveShadow={!tr} layers={NOINK} frustumCulled={false} renderOrder={tr ? 5 : 0} />;
    })}
  </>
);
