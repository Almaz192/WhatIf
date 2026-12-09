// What If 05 "No Sleep" (agent C): the duvet of the family's double bed (house.tsx), after world/inv/bedroomDuvet.tsx
// (read-only) generalised to any bed and several sleepers: a cloth grid rebuilt every frame that lies over the mattress
// (round edge, both long sides and the foot hang down) and is lifted wherever a body part is under it (soft spheres
// sampled on the pelvis, lower torso, thighs, shins and feet of each posed rig, never the arms). `top` = the z of its
// top edge (it slides toward the foot as people sit up). Cream cotton with a terracotta and sage stripe band.
// Render-safe: the geometry / material are created in useMemo, the vertices are written during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { memo } from "../util";
import { youMats } from "../../cast/You";
import type { YouProps } from "../../cast/You";
import type { Bone } from "../../cast/rig";

type V3 = [number, number, number];
export type Placed = Pick<YouProps, "pose" | "t" | "look" | "reachL" | "reachR" | "position" | "rotationY" | "scale" | "breathe"> & { spec?: YouProps["spec"] };
/** the mattress: x0..x1 across, z0 = head end, z1 = foot end, top = mattress top (y) */
export type BedRect = { x0: number; x1: number; z0: number; z1: number; top: number };

const NU = 44, NV = 46;
const RC = 0.05, TH = 0.026;                  // mattress edge round, cloth offset over the mattress
const HANG = 0.36;                            // how far the cloth hangs past the round
const CLR = 0.024, SOFT = 0.13;

const duvetTex = () => memo("hsDuvetTex", () => {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 1024;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ece4d3"; g.fillRect(0, 0, 1024, 1024);
  // fine woven texture: soft horizontal + vertical threads
  for (let i = 0; i < 1024; i += 8) { g.fillStyle = "rgba(160,140,110,0.06)"; g.fillRect(0, i, 1024, 3); g.fillRect(i, 0, 3, 1024); }
  // the stripe band near the top edge (canvas bottom = v 0 with flipY): terracotta, sage, terracotta
  g.fillStyle = "#b8664a"; g.fillRect(0, 900, 1024, 22);
  g.fillStyle = "#8ea08a"; g.fillRect(0, 932, 1024, 12);
  g.fillStyle = "#b8664a"; g.fillRect(0, 954, 1024, 8);
  g.fillStyle = "#f6f1e6"; g.fillRect(0, 980, 1024, 44);
  for (let i = 0; i < 16000; i++) { const v = Math.sin(i * 12.9898) * 43758.5453; const r = v - Math.floor(v); g.fillStyle = `rgba(0,0,0,${0.05 * r})`; g.fillRect(((i * 7919) % 1024), ((i * 104729) % 1024), 2, 2); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
});

/** arc length e past the start of the mattress edge round -> [outward, below the top surface] */
function edge(e: number, top: number): [number, number] {
  const R = RC + TH, q = (Math.PI / 2) * R;
  if (e <= 0) return [e, 0];
  if (e < q) { const a = e / R; return [R * Math.sin(a), R * (1 - Math.cos(a))]; }
  const down = e - q, maxDown = top + TH - R - 0.012;
  if (down < maxDown) return [R, R + down];
  return [R + down - maxDown, R + maxDown];
}

type Ball = { x: number; y: number; z: number; r: number };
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
function balls(p: Placed, top: number): Ball[] {
  const M = youMats(p), out: Ball[] = [], k = p.scale ?? 1;
  const LOW0 = top + 0.15 * k, LOW1 = top + 0.27 * k;
  for (const [b, l, r] of SAMPLES) {
    _v.set(...l).applyMatrix4(M[b]);
    const w = 1 - Math.min(1, Math.max(0, (_v.y - LOW0) / (LOW1 - LOW0)));
    if (w > 0.01) out.push({ x: _v.x, y: _v.y, z: _v.z, r: r * k * w });
  }
  return out;
}
const smax = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + (h * h * k) / 4; };

export const BedDuvet: React.FC<{ bed: BedRect; bodies: Placed[]; top: number }> = ({ bed, bodies, top }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, NU - 1, NV - 1);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), 1 - uv.getY(i));   // v = 0 at the top edge
    return g;
  }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: duvetTex(), roughness: 0.95, side: THREE.DoubleSide }), []);
  const B = bodies.flatMap((b) => balls(b, bed.top));
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const Wf = bed.x1 - bed.x0 - 2 * RC, Lx = Wf + 2 * HANG + (Math.PI / 2) * (RC + TH) * 2;
  const zEdge = bed.z1 - RC, Lz = zEdge - top + HANG + (Math.PI / 2) * (RC + TH);
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    // across: arc length from the middle of the bed
    const a = (u - 0.5) * Lx, half = Wf / 2;
    let x: number, dyx: number;
    if (Math.abs(a) <= half) { x = (bed.x0 + bed.x1) / 2 + a; dyx = 0; }
    else { const [o, d] = edge(Math.abs(a) - half, bed.top); x = (bed.x0 + bed.x1) / 2 + Math.sign(a) * (half + o); dyx = d; }
    const ez = top + v * Lz - zEdge, [oz, dyz] = edge(ez, bed.top);
    const z = ez <= 0 ? top + v * Lz : zEdge + oz;
    let y = Math.max(0.012, bed.top + TH - Math.max(dyx, dyz) - Math.min(dyx, dyz) * 0.15);
    let hb = -1;
    for (const b of B) {
      const R = b.r + CLR, d = Math.hypot(x - b.x, z - b.z), t = d / (R + SOFT);
      if (t < 1) { const kk = 1 - t * t; hb = Math.max(hb, b.y + R * kk * kk * (1 + 0.6 * (1 - kk))); }
    }
    if (hb > 0) y = smax(y, hb, 0.04);
    // a soft fold line across the top band (the turned-down edge)
    if (v < 0.07) y += 0.012 * Math.sin((v / 0.07) * Math.PI);
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  // degenerate triangles (cloth piled at the floor / corners) give zero normals -> NaN in the lighting -> a black
  // block after bloom: give them a plain up normal
  const nrm = geo.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < nrm.count; i++) {
    const nx = nrm.getX(i), ny = nrm.getY(i), nz = nrm.getZ(i), l = Math.hypot(nx, ny, nz);
    if (!(l > 1e-4)) nrm.setXYZ(i, 0, 1, 0); else nrm.setXYZ(i, nx / l, ny / l, nz / l);
  }
  geo.computeBoundingSphere();
  return <mesh geometry={geo} material={mat} castShadow receiveShadow frustumCulled={false} />;
};
