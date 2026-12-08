// Zone 4 (dark shadows): a big flat stone (12 x 9 x 3 cm = 42 x 31 x 10 AU) lying in the dirt, its front (-z local)
// edge raised on a pebble so a dark gap opens underneath (where the centipede comes out), lichen on top, moss along
// the foot. The ground under it is occluded (terrain.ts occ -> AO), the stone's underside is darkened, and a black
// "throat" card sits inside the gap so it reads as a deep hole. The hiding crack (HIDE_CRACK) runs in front of it.
import React, { useMemo } from "react";
import * as THREE from "three";
import { triMaterial } from "./macro";
import { noise3, rockGeo } from "./rocks";
import { HIDE, STONE } from "./scale";
import { yardHeight } from "./terrain";
import { useTex } from "./textures";
import { memo, mesh, noInk, V3 } from "./util";

const TILT = Math.asin(STONE.gapH / STONE.size[2]);
/** stone mesh in its local frame (centre at origin, x = length, y = thickness, z = width) */
function stoneGeo() {
  return memo("wi-stone", () => {
    const g = new THREE.SphereGeometry(1, 160, 80);
    const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
    const [sx, sy, sz] = STONE.size.map((s) => s / 2);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      // superellipsoid-ish: flat top and bottom, rounded edges
      const ex = Math.sign(v.x) * Math.pow(Math.abs(v.x), 0.62), ez = Math.sign(v.z) * Math.pow(Math.abs(v.z), 0.62), ey = Math.sign(v.y) * Math.pow(Math.abs(v.y), 0.35);
      let x = ex * sx, y = ey * sy, z = ez * sz;
      const n1 = noise3(x * 0.09, y * 0.09, z * 0.09, 3), n2 = noise3(x * 0.35, y * 0.35, z * 0.35, 4), n3 = noise3(x * 1.3, y * 1.3, z * 1.3, 5);
      const k = 1 + 0.07 * n1 + 0.02 * n2 + 0.006 * n3;
      x *= k; z *= k; y = y * (1 + 0.1 * n1) + (y > 0 ? 0.6 * n2 + 0.9 * n1 : 0.3 * n2);
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  });
}
/** world transform of the stone: yaw, front edge lifted by STONE.gapH, back edge resting on the dirt */
export function stoneMatrix() {
  const c = STONE.center, hy = STONE.size[1] / 2, hz = STONE.size[2] / 2;
  const y = yardHeight(c[0], c[2]) - 0.9 + hy * Math.cos(TILT) + hz * Math.sin(TILT) - 0.4;
  const m = new THREE.Matrix4().makeRotationY(STONE.yaw).multiply(new THREE.Matrix4().makeRotationX(TILT));
  m.setPosition(c[0], y, c[2]);
  return m;
}
/** a point in stone-local coords -> world */
export const stonePoint = (lx: number, ly: number, lz: number): V3 => {
  const v = new THREE.Vector3(lx, ly, lz).applyMatrix4(stoneMatrix());
  return [v.x, v.y, v.z];
};

export const Stone: React.FC = () => {
  const tex = useTex(["lichen.diff", "lichen.nor", "mossy.diff", "mossy.nor"]);
  const parts = useMemo(() => {
    if (!tex) return null;
    const mat = triMaterial({
      diff: tex["lichen.diff"], nor: tex["lichen.nor"], tile: 16, normalScale: 1.1, rough: 0.92, sat: 0.7,
      diff2: tex["mossy.diff"], nor2: tex["mossy.nor"], tile2: 9,
      mix2: "smoothstep(0.1, 0.5, wiFbm(p.xz * 0.12) + 0.35 - abs(N.y) * 0.5) * 0.85",
      under: 0.18, heat: 0.16, key: "stone",
    });
    const s = mesh(stoneGeo(), mat);
    s.matrixAutoUpdate = false; s.matrix.copy(stoneMatrix());
    // the raising pebble under the front edge, and a black throat inside the gap
    const peb = mesh(rockGeo(61, { detail: 3, rough: 0.2, facets: 5 }), triMaterial({ diff: tex["lichen.diff"], nor: tex["lichen.nor"], tile: 3, rough: 0.9, sat: 0.4, key: "stone-peb" }));
    const pp = stonePoint(6, -STONE.size[1] / 2 - 1.4, -STONE.size[2] / 2 + 5);
    peb.position.set(pp[0], yardHeight(pp[0], pp[2]) + 1.0, pp[2]); peb.scale.set(2.6, 2.2, 2.4);
    const throat = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: "#030202", fog: false, side: THREE.DoubleSide }));
    const tp = stonePoint(0, -STONE.size[1] / 2 - 1.2, -STONE.size[2] / 2 + 3.6);
    throat.position.set(tp[0], tp[1], tp[2]); throat.rotation.set(0, STONE.yaw, 0); throat.scale.set(STONE.size[0] * 0.92, 3.4, 1);
    noInk(throat);
    return [s, peb, throat];
  }, [tex]);
  return parts ? <>{parts.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</> : null;
};

// ---------------------------------------------------------------- v2: the hiding pebble
/** a smooth flat pebble (2 x 1.7 cm) resting on three grains, its front (-z local) edge HIDE.gap above the dirt:
 *  the hero crawls underneath. Points (world): entrance (on the ground just outside the gap), inside (under its middle). */
const HTILT = Math.atan((HIDE.gap - 0.45) / HIDE.size[2]);
export function hideMatrix() {
  const c = HIDE.center, gy = yardHeight(c[0], c[2]);
  const m = new THREE.Matrix4().makeRotationY(HIDE.yaw).multiply(new THREE.Matrix4().makeRotationX(HTILT));
  m.setPosition(c[0], gy + (HIDE.gap + 0.45) / 2 + HIDE.size[1] / 2 - 0.05, c[2]);
  return m;
}
const hidePt = (lx: number, ly: number, lz: number): V3 => { const v = new THREE.Vector3(lx, ly, lz).applyMatrix4(hideMatrix()); return [v.x, v.y, v.z]; };
export const HIDE_POINTS = {
  get entrance(): V3 { const p = hidePt(-1.2, 0, -HIDE.size[2] / 2 - 2.2); return [p[0], yardHeight(p[0], p[2]), p[2]]; },
  get inside(): V3 { const p = hidePt(-0.6, 0, 0.4); return [p[0], yardHeight(p[0], p[2]), p[2]]; },
  /** the direction to crawl in (horizontal unit vector) */
  get dir(): V3 { const a = this.entrance, b = this.inside, l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l]; },
};
function pebbleGeo() {
  return memo("wi-hidepebble", () => {
    const g = new THREE.SphereGeometry(1, 96, 48), p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
    const [sx, sy, sz] = HIDE.size.map((s) => s / 2);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const ex = Math.sign(v.x) * Math.pow(Math.abs(v.x), 0.8), ez = Math.sign(v.z) * Math.pow(Math.abs(v.z), 0.8), ey = Math.sign(v.y) * Math.pow(Math.abs(v.y), 0.65);
      const n = 1 + 0.05 * noise3(v.x * 1.4, v.y * 1.4, v.z * 1.4, 9) + 0.012 * noise3(v.x * 5, v.y * 5, v.z * 5, 10);
      p.setXYZ(i, ex * sx * n, ey * sy * n * (v.y < 0 ? 0.8 : 1), ez * sz * n);
    }
    g.computeVertexNormals();
    return g;
  });
}
export const HidePebble: React.FC = () => {
  const tex = useTex(["boulder.diff", "boulder.nor"]);
  const parts = useMemo(() => {
    if (!tex) return null;
    const mat = triMaterial({ diff: tex["boulder.diff"], nor: tex["boulder.nor"], tile: 4, normalScale: 0.5, rough: 0.55, sat: 0.35, tint: "#9a968e", under: 0.3, heat: 0.12, key: "hidepebble" });
    const peb = mesh(pebbleGeo(), mat);
    peb.matrixAutoUpdate = false; peb.matrix.copy(hideMatrix());
    const gm = triMaterial({ diff: tex["boulder.diff"], nor: tex["boulder.nor"], tile: 1.2, rough: 0.6, sat: 0.25, tint: "#8a8478", under: 0.5, key: "hidegrain" });
    const out: THREE.Object3D[] = [peb];
    const hz = HIDE.size[2] / 2, hx = HIDE.size[0] / 2;
    for (const [lx, lz, r] of [[-hx * 0.6, hz * 0.62, 0.55], [hx * 0.62, hz * 0.55, 0.6], [hx * 0.78, -hz * 0.45, 0.62]] as [number, number, number][]) {
      const w = hidePt(lx, 0, lz), g = mesh(rockGeo(81 + Math.round(lx * 10), { detail: 2, rough: 0.15 }), gm);
      g.position.set(w[0], yardHeight(w[0], w[2]) + r * 0.55, w[2]); g.scale.set(r * 1.2, r, r * 1.1);
      out.push(g);
    }
    return out;
  }, [tex]);
  return parts ? <>{parts.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</> : null;
};
