// What If 04 "Ten Million": the town's background TREES (owner, draft 1: "one repeated tree", floating canopies).
// Four species, each a trunk standing on the ground and a crown of jittered leaf clumps (vertex-coloured: darker
// inside and below, lighter on top), two levels of detail (near: many small clumps, cast shadows; far: a few big clumps):
//   0 round broadleaf (maple / oak), 1 columnar poplar, 2 spruce (stacked cones), 3 birch (white trunk, light crown)
// Per tree: species, size, height stretch, yaw, a slight lean and a colour shift (instance colours). Everything is
// instanced (2 draw calls per species and LOD), built once per page (memo). The crown material carries a soft leafy
// noise that fades out with distance (no sparkle on far trees).
import React from "react";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../engine/ink";
import { useTex } from "../textures";
import { memo, rng } from "../util";

export type Sp = 0 | 1 | 2 | 3;
export type TreeI = { x: number; y: number; z: number; s: number; sy: number; yaw: number; sp: Sp; far: boolean; tint: number; seed: number };

type Crown = { c: number; rx: number; ry: number; n: [number, number]; cr: [number, number] };
const SPEC: Record<Sp, { trunk: [number, number, number]; crown?: Crown; leaf: string; bark: string }> = {
  0: { trunk: [0.27, 0.13, 6.0], crown: { c: 6.9, rx: 3.7, ry: 3.1, n: [18, 7], cr: [1.3, 2.0] }, leaf: "#4a7232", bark: "#6e6052" },
  1: { trunk: [0.2, 0.08, 8.4], crown: { c: 8.4, rx: 1.75, ry: 5.8, n: [14, 6], cr: [0.85, 1.3] }, leaf: "#56803a", bark: "#706252" },
  2: { trunk: [0.24, 0.05, 11.5], leaf: "#2c4a2e", bark: "#5a4a3c" },
  3: { trunk: [0.15, 0.07, 6.6], crown: { c: 7.0, rx: 2.4, ry: 2.8, n: [14, 6], cr: [0.85, 1.3] }, leaf: "#7c9c46", bark: "#dcd8cc" },
};

const strip = (g: THREE.BufferGeometry) => {
  const o = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(o.attributes)) if (!["position", "normal", "color"].includes(k)) o.deleteAttribute(k);
  return o;
};
/** a leaf clump: an icosahedron with its vertices pushed in / out (shared vertices, smooth normals, no cracks) */
function clump(r: number, detail: number, rand: () => number) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(r, detail);
  g.deleteAttribute("normal"); g.deleteAttribute("uv");
  g = mergeVertices(g);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const k = 0.82 + rand() * 0.3;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.92, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}
/** paint a crown part: species colour, darker low and inside, lighter on top, a per-clump shift */
function paint(g: THREE.BufferGeometry, base: THREE.Color, y0: number, y1: number, k: number) {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  const col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0)));
    const f = (0.5 + 0.62 * h) * k * (n.getY(i) < -0.2 ? 0.78 : 1);
    c.copy(base).multiplyScalar(f);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}
/** the crown geometry of a species at a level of detail (unit tree: ground at y = 0) */
const crownGeo = (sp: Sp, far: boolean) => memo(`ten:bt:crown:${sp}:${far}`, () => {
  const S = SPEC[sp], base = new THREE.Color(S.leaf), r = rng(101 + sp * 7 + (far ? 3 : 0));
  const parts: THREE.BufferGeometry[] = [];
  if (sp === 2) {
    // spruce: six stacked cones, narrowing upward, the tiers a little uneven
    const tiers = far ? 4 : 6;
    for (let k = 0; k < tiers; k++) {
      const u = k / tiers, y0 = 1.1 + u * 10.2, h = far ? 4.4 : 3.5, R = 3.1 * (1 - u * 0.86);
      let g: THREE.BufferGeometry = new THREE.ConeGeometry(R, h, far ? 7 : 10, 1, false);
      g.deleteAttribute("normal"); g.deleteAttribute("uv"); g = mergeVertices(g);
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const j = 0.86 + r() * 0.26; p.setXYZ(i, p.getX(i) * j, p.getY(i) - r() * 0.35, p.getZ(i) * j); }
      g.computeVertexNormals();
      g.translate(0, y0 + h / 2, 0);
      parts.push(strip(paint(g, base, 0.5, 13.5, 0.9 + r() * 0.2)));
    }
  } else {
    const C = S.crown!, n = far ? C.n[1] : C.n[0];
    for (let i = 0; i < n; i++) {
      // a point inside the crown ellipsoid, biased to the shell so the silhouette is lumpy
      let x = 0, y = 0, z = 0;
      do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; } while (x * x + y * y + z * z > 1 || x * x + y * y + z * z < 0.18);
      const cr = (far ? 1.35 : 1) * (C.cr[0] + r() * (C.cr[1] - C.cr[0]));
      const g = clump(cr, 1, r);
      g.translate(x * (C.rx - cr * 0.55), C.c + y * (C.ry - cr * 0.5), z * (C.rx - cr * 0.55));
      parts.push(strip(paint(g, base, C.c - C.ry, C.c + C.ry, 0.86 + r() * 0.26)));
    }
  }
  return mergeGeometries(parts, false)!;
});
/** the trunk (tapered, 6-7 sides) with two limbs into the crown for the broadleaves */
const trunkGeo = (sp: Sp, far: boolean) => memo(`ten:bt:trunk:${sp}:${far}`, () => {
  const [r0, r1, h] = SPEC[sp].trunk, seg = far ? 5 : 7;
  const parts: THREE.BufferGeometry[] = [];
  const t = new THREE.CylinderGeometry(r1, r0, h + 0.3, seg, 1, false); t.translate(0, (h + 0.3) / 2 - 0.3, 0); parts.push(t);
  if (!far && sp !== 2) {
    const C = SPEC[sp].crown!;
    for (const [a, l] of [[0.9, 0.5], [-1.1, 0.45], [2.6, 0.4]] as [number, number][]) {
      const L = C.rx * l + 0.8, g = new THREE.CylinderGeometry(r1 * 0.5, r1 * 0.85, L, 5, 1, true);
      g.translate(0, L / 2, 0); g.rotateZ(-0.75); g.rotateY(a); g.translate(0, h * 0.62, 0);
      parts.push(g);
    }
  }
  return mergeGeometries(parts.map((g) => g.toNonIndexed()), false)!;
});

// ---------------------------------------------------------------- materials
const NOISE = /* glsl */ `
varying vec3 vLeafP; varying float vLeafD;
float lh3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ln3(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(lh3(i), lh3(i + vec3(1, 0, 0)), f.x), mix(lh3(i + vec3(0, 1, 0)), lh3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(lh3(i + vec3(0, 0, 1)), lh3(i + vec3(1, 0, 1)), f.x), mix(lh3(i + vec3(0, 1, 1)), lh3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;
const leafMat = () => memo("ten:bt:leafmat", () => {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.88 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = "varying vec3 vLeafP; varying float vLeafD;\n" + sh.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      vec4 lw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        lw = instanceMatrix * lw;
      #endif
      vLeafP = (modelMatrix * lw).xyz; vLeafD = -mvPosition.z;`);
    sh.fragmentShader = NOISE + "\n" + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      float lk = 1.0 - smoothstep(25.0, 110.0, vLeafD);
      float ln = ln3(vLeafP * 2.6) * 0.6 + ln3(vLeafP * 6.0) * 0.4;
      diffuseColor.rgb *= mix(1.0, 0.68 + 0.6 * ln, lk);`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.1;");
  };
  m.customProgramCacheKey = () => "ten-bt-leaf";
  return m;
});
const barkMat = (tex: Record<string, THREE.Texture>) => memo("ten:bt:bark", () => new THREE.MeshStandardMaterial({ map: tex["bark.diff"], normalMap: tex["bark.nor"], color: "#ffffff", roughness: 0.95 }));

// tints: neutral, warm yellow-green, cool blue-green, deep, sunny
const TINTS = [[1, 1, 1], [1.1, 1.07, 0.82], [0.88, 0.97, 1.02], [0.8, 0.86, 0.78], [1.06, 1.1, 0.9]].map(([r, g, b]) => new THREE.Color(r, g, b));
const tintOf = (t: number, seed: number) => {
  const i = Math.floor(t * TINTS.length) % TINTS.length, j = (i + 1 + (seed % 2)) % TINTS.length, f = (t * TINTS.length) % 1;
  return TINTS[i].clone().lerp(TINTS[j], f * 0.5);
};

/** instanced trees for a list (built once per `key`) */
export const BackTrees: React.FC<{ trees: TreeI[]; id: string }> = ({ trees, id }) => {
  const tex = useTex(["bark.diff", "bark.nor"]);
  if (!tex) return null;
  const g = memo(`ten:bt:group:${id}`, () => {
    const grp = new THREE.Group();
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (const far of [false, true]) for (const sp of [0, 1, 2, 3] as Sp[]) {
      const mine = trees.filter((t) => t.sp === sp && t.far === far);
      if (!mine.length) continue;
      const crown = sp === 2 || SPEC[sp].crown ? new THREE.InstancedMesh(crownGeo(sp, far), leafMat(), mine.length) : null;
      const trunk = new THREE.InstancedMesh(trunkGeo(sp, far), barkMat(tex), mine.length);
      const bark = new THREE.Color(SPEC[sp].bark);
      mine.forEach((t, i) => {
        const r = rng(t.seed);
        e.set((r() - 0.5) * 0.06, t.yaw, (r() - 0.5) * 0.06);
        m.compose(new THREE.Vector3(t.x, t.y, t.z), q.setFromEuler(e), new THREE.Vector3(t.s * (0.92 + r() * 0.16), t.s * t.sy, t.s * (0.92 + r() * 0.16)));
        trunk.setMatrixAt(i, m); trunk.setColorAt(i, bark.clone().multiplyScalar(0.85 + r() * 0.3));
        if (crown) { crown.setMatrixAt(i, m); crown.setColorAt(i, tintOf(t.tint, t.seed)); }
      });
      for (const o of [trunk, crown]) {
        if (!o) continue;
        o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true;
        o.castShadow = !far; o.receiveShadow = !far; o.frustumCulled = false; o.layers.set(NOINK);
        grp.add(o);
      }
    }
    return grp;
  });
  return <primitive object={g} dispose={null} />;
};
