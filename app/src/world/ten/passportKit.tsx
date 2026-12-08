// What If 04 "Ten Million" (agent D: passport + airport): the small kit shared by passport.tsx, arrival.tsx and
// airport.tsx - maths helpers, canvas textures, box assembly with metre UVs, our fonts, and useLiveView (a camera
// in the world rendered into a texture every frame: the passport photo, the face-scan feed on the officer's monitor).
// Render-safety: geometry / canvas maps are built once per page (memo); the live-view camera is posed during render and
// drawn in useFrame before the engine's own render (priority 0.3, as world/inv/storeProps Monitor).
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { staticFile } from "remotion";
import { useAsset } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";

export type V3 = [number, number, number];
export type P2 = [number, number];
export const D2R = Math.PI / 180;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** world point -> person space of a person at pos, rotY (deg) */
export const toP = (w: V3, pos: V3, rotY: number): V3 => {
  const a = -rotY * D2R, x = w[0] - pos[0], z = w[2] - pos[2];
  return [x * Math.cos(a) + z * Math.sin(a), w[1] - pos[1], -x * Math.sin(a) + z * Math.cos(a)];
};
/** person space -> world */
export const fromP = (p: V3, pos: V3, rotY: number): V3 => {
  const a = rotY * D2R;
  return [pos[0] + p[0] * Math.cos(a) + p[2] * Math.sin(a), pos[1] + p[1], pos[2] - p[0] * Math.sin(a) + p[2] * Math.cos(a)];
};

// ---------------------------------------------------------------- fonts
export const D_SANS = "TenDSans", D_SERIF = "TenDSerif", D_MONO = "TenDMono";
/** Montserrat + DM Serif Display under our own family names; the "mono" passport line is Montserrat with wide spacing */
export function useDFonts() {
  return useAsset<boolean>("ten-d-fonts", async () => {
    const faces = [
      new FontFace(D_SANS, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" }),
      new FontFace(D_SERIF, `url(${staticFile("fonts/DMSerifDisplay-Regular.ttf")})`),
    ];
    await Promise.all(faces.map((f) => f.load()));
    for (const f of faces) (document.fonts as unknown as { add: (x: FontFace) => void }).add(f);
    return true;
  });
}

// ---------------------------------------------------------------- canvas textures
/** a canvas texture drawn once per page under `key` */
export const cvTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, o: { srgb?: boolean; wrap?: boolean } = {}) =>
  memo(`tenD:cv:${key}`, () => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    if (o.wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (o.srgb ?? true) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
/** letters spaced out by `sp` (share of the font size) */
export function spacedText(g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, sp: number, align: "left" | "center" = "left") {
  const ws = [...s].map((c) => g.measureText(c).width), tot = ws.reduce((a, b) => a + b, 0) + sp * px * (s.length - 1);
  let cx = align === "center" ? x - tot / 2 : x;
  const a0 = g.textAlign; g.textAlign = "left";
  [...s].forEach((c, i) => { g.fillText(c, cx, y); cx += ws[i] + sp * px; });
  g.textAlign = a0;
}

// ---------------------------------------------------------------- geometry assembly (metre UVs)
export type Parts = Record<string, THREE.BufferGeometry[]>;
const keepUV = (g: THREE.BufferGeometry) => {
  const o = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(o.attributes)) if (!["position", "normal", "uv"].includes(a)) o.deleteAttribute(a);
  if (!o.attributes.uv) o.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2));
  return o;
};
export const addGeo = (P: Parts, k: string, g: THREE.BufferGeometry) => { (P[k] ??= []).push(keepUV(g)); };
/** metre UVs on an axis-aligned geometry: each face takes the two axes it spans */
export function metreUV(g: THREE.BufferGeometry, tile = 1) {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u: number, v: number;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); } else if (ax >= az) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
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
/** a rounded box (centre c, size s), optionally turned about y */
export function rbox(P: Parts, k: string, c: V3, s: V3, r: number, yaw = 0) {
  const w = s[0], h = s[1], d = s[2], rr = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2 + rr, -h / 2); sh.lineTo(w / 2 - rr, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + rr);
  sh.lineTo(w / 2, h / 2 - rr); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - rr, h / 2); sh.lineTo(-w / 2 + rr, h / 2);
  sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - rr); sh.lineTo(-w / 2, -h / 2 + rr); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rr, -h / 2);
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -d / 2); g.computeVertexNormals();
  if (yaw) g.rotateY(yaw);
  g.translate(...c);
  addGeo(P, k, g);
}
/** a cylinder between two heights (axis y) */
export function cyl(P: Parts, k: string, c: P2, y: P2, r0: number, r1 = r0, seg = 20) {
  const g = new THREE.CylinderGeometry(r1, r0, y[1] - y[0], seg);
  g.translate(c[0], (y[0] + y[1]) / 2, c[1]);
  addGeo(P, k, g);
}
/** a cylinder from a to b (any axis) */
export function cylAB(P: Parts, k: string, a: V3, b: V3, r: number, seg = 12) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), L = va.distanceTo(vb);
  const g = new THREE.CylinderGeometry(r, r, L, seg);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  g.applyQuaternion(q); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  addGeo(P, k, g);
}
/** a flat quad facing +z, turned by yaw / pitch, 0..1 UVs (signs, screens, pictures) */
export function quad(P: Parts, k: string, c: V3, w: number, h: number, yaw = 0, pitch = 0) {
  const g = new THREE.PlaneGeometry(w, h);
  if (pitch) g.rotateX(pitch);
  if (yaw) g.rotateY(yaw);
  g.translate(...c);
  addGeo(P, k, g);
}
export function mergeParts(P: Parts) {
  const out: Record<string, THREE.BufferGeometry> = {};
  for (const [k, gs] of Object.entries(P)) if (gs.length) out[k] = mergeGeometries(gs, false)!;
  return out;
}
/** the merged parts as meshes, one per material key (NOINK, shadows on unless listed) */
export const PartsMesh: React.FC<{ geos: Record<string, THREE.BufferGeometry>; mats: Record<string, THREE.Material>; noCast?: string[]; noRecv?: string[] }> = ({ geos, mats, noCast = [], noRecv = [] }) => (
  <>
    {Object.entries(geos).map(([k, g]) => mats[k]
      ? <mesh key={k} geometry={g} material={mats[k]} castShadow={!noCast.includes(k)} receiveShadow={!noRecv.includes(k)} layers={NOINK} frustumCulled={false} />
      : null)}
  </>
);
export const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
export const glow = (color: string, i = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(i) });

// ---------------------------------------------------------------- live view: a world camera drawn into a texture
export type CamPose = { pos: V3; look: V3; fov: number; up?: V3 };
/** renders the scene from `pose` into a texture before every frame. `hide` objects are hidden while it draws (the
 *  screen that shows it, people who must not be in it). Returns the texture (linear, HDR radiance as the scene). */
export function useLiveView(res: P2, pose: CamPose, hide: React.RefObject<THREE.Object3D | null>[] = [], on = true) {
  const { gl, scene } = useThree();
  const kit = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(res[0], res[1], { type: THREE.HalfFloatType, samples: 4, colorSpace: THREE.NoColorSpace });
    const cam = new THREE.PerspectiveCamera(pose.fov, res[0] / res[1], 0.02, 80);
    cam.layers.enable(NOINK);
    return { rt, cam };
  }, [res[0], res[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => kit.rt.dispose(), [kit]);
  const c = kit.cam;
  c.position.set(...pose.pos);
  c.up.set(...(pose.up ?? [0, 1, 0]));
  c.lookAt(...pose.look);
  if (c.fov !== pose.fov) { c.fov = pose.fov; c.updateProjectionMatrix(); }
  c.updateMatrixWorld();
  useFrame(() => {
    if (!on) return;
    const prev = gl.getRenderTarget();
    const vis = hide.map((h) => (h.current ? h.current.visible : false));
    hide.forEach((h) => { if (h.current) h.current.visible = false; });
    gl.setRenderTarget(kit.rt); gl.clear(); gl.render(scene, c);
    gl.setRenderTarget(prev);
    hide.forEach((h, i) => { if (h.current) h.current.visible = vis[i]; });
  }, 0.3);
  return kit.rt.texture;
}

// ---------------------------------------------------------------- expressions
/** switch expression a -> b on a blink closed at frame `at` (never crossfade two different eye shapes) */
export const swapExpr = <E extends string>(f: number, at: number, a: E, b: E): { expr: E; blink?: number } =>
  ({ expr: f < at ? a : b, blink: Math.abs(f - at) < 3 ? 1 - Math.abs(f - at) / 3 : undefined });
