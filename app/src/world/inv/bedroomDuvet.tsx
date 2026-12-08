// What If 02 "Invisible" draft 2 (agent W): the duvet on HIS bed (bedroom.tsx), a cloth grid rebuilt every frame so it
// always lies OVER the hero's body and never through it: the sheet is draped over the mattress (round edge, hanging
// sides, on the floor past that), then lifted wherever a body part is under it (soft spheres sampled on the pelvis,
// lower torso, thighs, shins and shoes of the posed rig; never the arms). `top` slides its top edge along the bed (it
// slips into his lap as he sits up), `fold` throws the top half back over the foot half (a rolled fold, airborne in the
// middle of the throw). Navy cover with a cream window-pane check and a mustard top band (retro, no brands).
// Render-safe: the geometry / material are created in useMemo, the vertices are written during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { memo } from "../util";
import { youMats } from "../../cast/You";
import type { YouProps } from "../../cast/You";
import type { Bone } from "../../cast/rig";
import { BR, V3 } from "./bedroomLayout";

type Placed = Pick<YouProps, "pose" | "t" | "look" | "reachL" | "reachR" | "position" | "rotationY" | "scale" | "breathe">;

const NU = 34, NV = 48;
const XA = BR.bed.x0 + 0.02;                 // the sheet starts tucked at the wall side
const RC = 0.045, TH = 0.024;                // mattress edge round, sheet offset over the mattress
const LX = BR.bed.x1 - RC - XA + 0.3;        // across: the top + ~0.3 m hanging over the room side
export const DUVET_LZ = 1.78;                // along: from the top edge to past the foot end (hangs to the floor)
const CLR = 0.022, SOFT = 0.13;              // clearance over a body part, how far the cloth spreads off it

const duvetTex = () => memo("brDuvetTex", () => {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 1024;
  const g = c.getContext("2d")!;
  g.fillStyle = "#2b3f6b"; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = "rgba(242,234,216,0.55)"; g.lineWidth = 5;
  for (let i = 1; i < 12; i++) { const p = i * 88; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 1024); g.stroke(); g.beginPath(); g.moveTo(0, p + 40); g.lineTo(1024, p + 40); g.stroke(); }
  g.strokeStyle = "rgba(226,180,67,0.45)"; g.lineWidth = 3;
  for (let i = 1; i < 12; i++) { const p = i * 88 + 44; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 1024); g.stroke(); }
  g.fillStyle = "#f2ead8"; g.fillRect(0, 954, 1024, 70);                 // the top band (canvas bottom = v 0 with flipY)
  g.fillStyle = "#e2b443"; g.fillRect(0, 942, 1024, 12);
  for (let i = 0; i < 16000; i++) { const v = Math.sin(i * 12.9898) * 43758.5453; const r = v - Math.floor(v); g.fillStyle = `rgba(0,0,0,${0.06 * r})`; g.fillRect(((i * 7919) % 1024), ((i * 104729) % 1024), 2, 2); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
});

/** arc length e past the start of the mattress edge round -> [outward, below the top surface] (round, hang, floor) */
function edge(e: number): [number, number] {
  const R = RC + TH, q = (Math.PI / 2) * R;
  if (e <= 0) return [e, 0];
  if (e < q) { const a = e / R; return [R * Math.sin(a), R * (1 - Math.cos(a))]; }
  const down = e - q, maxDown = BR.bed.top + TH - R - 0.012;
  if (down < maxDown) return [R, R + down];
  return [R + down - maxDown, R + maxDown];
}

type Ball = { x: number; y: number; z: number; r: number };
/** body samples that can be UNDER the cloth: pelvis, lower torso, legs and shoes (never the arms: his hands always
 *  rest on top of it). A sample fades out as it rises clear of the mattress (the torso when he sits up). */
const SAMPLES: [Bone, V3, number][] = [];
{
  const S = (b: Bone, p: V3, r: number) => SAMPLES.push([b, p, r]);
  for (const x of [-0.06, 0.06]) { S("pelvis", [x, -0.03, 0.0], 0.12); S("spine", [x, 0.06, 0.0], 0.115); S("spine", [x, 0.17, 0.0], 0.115); }
  S("pelvis", [0.085, -0.08, -0.02], 0.095); S("pelvis", [-0.085, -0.08, -0.02], 0.095);
  for (const s of ["L", "R"] as const) {
    for (let i = 0; i <= 5; i++) S(`hip${s}` as Bone, [0, -0.37 * (i / 5), 0], 0.088);
    for (let i = 0; i <= 5; i++) S(`kn${s}` as Bone, [0, -0.36 * (i / 5), 0], 0.074);
    for (const z of [-0.05, 0.02, 0.09, 0.15]) S(`ft${s}` as Bone, [0, -0.02, z], 0.068);
  }
}
const _v = new THREE.Vector3();
const LOW0 = BR.bed.top + 0.15, LOW1 = BR.bed.top + 0.27;
function balls(p: Placed | null): Ball[] {
  if (!p) return [];
  const M = youMats(p), out: Ball[] = [];
  for (const [b, l, r] of SAMPLES) {
    _v.set(...l).applyMatrix4(M[b]);
    const w = 1 - Math.min(1, Math.max(0, (_v.y - LOW0) / (LOW1 - LOW0)));
    if (w > 0.01) out.push({ x: _v.x, y: _v.y, z: _v.z, r: r * (p.scale ?? 1) * w });
  }
  return out;
}
const smax = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + (h * h * k) / 4; };

export const Duvet: React.FC<{ body: Placed | null; top: number; fold?: number; air?: number }> = ({ body, top, fold = 0, air = 0 }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, NU - 1, NV - 1);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), 1 - uv.getY(i));   // v = 0 at the top edge
    return g;
  }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: duvetTex(), roughness: 0.95, side: THREE.DoubleSide }), []);
  const B = balls(body);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const RF = 0.055, sF = Math.max(0, Math.min(1, fold)) * DUVET_LZ * 0.5;
  const zEdge0 = BR.bed.z1 - RC;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const sx = u * LX, sz = v * DUVET_LZ;
    // the fold: the part above the fold line rolls over and lies back on top of the rest
    let zs = sz, lift = 0;
    if (sz < sF) {
      const d = sF - sz;
      if (d < Math.PI * RF) { const a = d / RF; zs = sF - RF * Math.sin(a); lift = RF * (1 - Math.cos(a)); }
      else { zs = sF + (d - Math.PI * RF); lift = 2 * RF; }
      lift += air * Math.sin(Math.PI * Math.min(1, d / Math.max(0.05, sF)));
    }
    // drape over the mattress: across (room side hangs down), along (the foot end hangs down)
    const ex = XA + sx - (BR.bed.x1 - RC), [ox, dyx] = edge(ex);
    const x = ex <= 0 ? XA + sx : BR.bed.x1 - RC + ox;
    const ez = top + zs - zEdge0, [oz, dyz] = edge(ez);
    const z = ez <= 0 ? top + zs : zEdge0 + oz;
    let y = Math.max(0.012, BR.bed.top + TH - dyx - dyz);
    // lifted over the body
    let hb = -1;
    for (const b of B) {
      const R = b.r + CLR, d = Math.hypot(x - b.x, z - b.z), t = d / (R + SOFT);
      if (t < 1) { const k = 1 - t * t; hb = Math.max(hb, b.y + R * k * k * (1 + 0.6 * (1 - k))); }
    }
    if (hb > 0) y = smax(y, hb, 0.04);
    pos.setXYZ(i, x, y + lift, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return <mesh geometry={geo} material={mat} castShadow receiveShadow frustumCulled={false} />;
};
