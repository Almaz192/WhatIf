// What If 03 "Last Human", agent D: the highway of s10, the next spring. A four-lane road out of town running along z
// (local space, its own place: no city around), the asphalt grey and cracked, the paint worn, sand blown onto the
// edges, grass in the cracks; guard rails, grass verges, a line of trees, hills in the haze; a few cars left on it.
//   HWY              the cross-section (lane lines, edges, rails)
//   <Highway />      asphalt (shader: texture, worn markings, crack network, sand, moss), rails, verges, hills, trees
//   <VergeGrass />   instanced grass clumps on the verges near the camera
//   CRACK + <CrackGrass f />  the close-up crack: dark soil in a broken seam, grass blades and wildflowers that grow
//   SPRING           a SkyState for B's <Sky> (clear spring morning, low sun in the east)
// Everything NOINK, built in useMemo / during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../engine/ink";
import { useTex } from "../textures";
import { bladeGeo } from "../grass";
import { memo, rng, NOISE_GLSL, fbm } from "../util";
import { sunAt, SkyState } from "./sky";
import { StreetTrees, TreeSpot } from "./road";

type V3 = [number, number, number];
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const HWY = { half: 7.4, lane: 3.6, edge: 7.15, shoulder: 8.7, rail: 9.0, z0: -420, z1: 80 };
export const SPRING: SkyState = {
  zenith: "#7099c8", horizon: "#e6e2d4", ground: "#9aa08a", sunDir: sunAt(-14, 17), sunCol: "#fff0d6", sunGlow: 0.9, disc: 1,
  twilight: 0.12, clouds: 0.3, stars: 0, milky: 0, airglow: 0, bright: 1,
};

// ---------------------------------------------------------------- asphalt
const ASPHALT_GLSL = /* glsl */ `
${NOISE_GLSL}
vec2 hwHash2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
// distance to the nearest Voronoi edge (cell size 1)
float hwCells(vec2 p) {
  vec2 n = floor(p), f = fract(p), mr = vec2(0.0); float md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)), o = hwHash2(n + g), r = g + o - f; float d = dot(r, r);
    if (d < md) { md = d; mr = r; }
  }
  md = 8.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 g = vec2(float(i), float(j)), o = hwHash2(n + g), r = g + o - f;
    if (dot(mr - r, mr - r) > 0.00001) md = min(md, dot(0.5 * (mr + r), normalize(r - mr)));
  }
  return md;
}
`;
const fl = (x: number) => x.toFixed(3);
const asphaltMat = (tex: Record<string, THREE.Texture>) => memo("last:hwy:asphalt", () => {
  const m = new THREE.MeshStandardMaterial({ map: tex["asphalt.diff"], normalMap: tex["asphalt.nor"], roughness: 0.92, color: "#c9c6c0" });
  m.normalScale.set(0.8, 0.8);
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vWP;\n${ASPHALT_GLSL}`)
      .replace("#include <map_fragment>", `
        vec2 wuv = vWP.xz / 2.6;
        vec4 tA = texture2D(map, wuv), tB = texture2D(map, wuv * 0.37 + 0.31);
        vec3 asp = mix(tA.rgb, tB.rgb, 0.35);
        float x = vWP.x, z = vWP.z, ax = abs(x);
        float big = wiFbm(vWP.xz * 0.06), mid = wiNoise(vWP.xz * 0.9);
        asp *= 0.92 + 0.12 * big + 0.05 * mid;
        // sun-bleached lanes, darker oil band in the middle of each lane (old traffic)
        float laneC = abs(mod(x + ${fl(HWY.lane / 2)}, ${fl(HWY.lane)}) - ${fl(HWY.lane / 2)});
        asp *= mix(0.9, 1.0, smoothstep(0.2, 0.9, laneC));
        // paint: worn dashed lane lines, edge lines, the double centre line
        float wear = smoothstep(-0.35, 0.35, wiNoise(vWP.xz * vec2(9.0, 1.6)) + 0.25 * wiNoise(vWP.xz * 40.0));
        float dash = step(fract((z + 2.0) / 12.0), 0.25) * (1.0 - smoothstep(0.06, 0.08, abs(ax - ${fl(HWY.lane)})));
        float edge = 1.0 - smoothstep(0.075, 0.095, abs(ax - ${fl(HWY.edge)}));
        float ctr = 1.0 - smoothstep(0.045, 0.06, abs(ax - 0.12));
        float paint = max(max(dash, edge), ctr) * (0.35 + 0.65 * wear);
        asp = mix(asp, vec3(0.86, 0.85, 0.8), paint * 0.85);
        // the crack network: big blocks (Voronoi edges) + long transverse joints, wider and darker toward the shoulders
        float e1 = hwCells(vWP.xz * vec2(0.55, 0.32) + 3.0 * vec2(wiNoise(vWP.xz * 0.7), wiNoise(vWP.xz * 0.7 + 9.0)) * 0.12);
        float tj = abs(fract(z / 9.5 + 0.08 * wiNoise(vec2(x * 0.4, z * 0.05))) - 0.5) * 9.5;
        float wide = 0.012 + 0.02 * smoothstep(3.0, 7.0, ax) + 0.01 * (wiNoise(vWP.xz * 3.0) + 1.0);
        float crack = max(1.0 - smoothstep(wide * 0.4, wide, e1 * 1.6), (1.0 - smoothstep(wide * 0.5, wide * 1.1, tj)) * step(0.15, wiNoise(vec2(z * 0.11, 3.0)) + 0.5));
        crack *= smoothstep(-0.2, 0.3, wiNoise(vWP.xz * 0.35));
        // moss / grass in the wider cracks near the edges
        float moss = crack * smoothstep(4.0, 7.5, ax) * smoothstep(0.0, 0.6, wiNoise(vWP.xz * 1.3) + 0.4);
        asp = mix(asp, vec3(0.08, 0.07, 0.06), crack * 0.85);
        asp = mix(asp, vec3(0.32, 0.4, 0.16), moss * 0.8);
        // sand and dust blown onto the edges, a little everywhere
        float sand = smoothstep(${fl(HWY.edge - 1.4)}, ${fl(HWY.half + 0.6)}, ax) * (0.55 + 0.45 * wiNoise(vWP.xz * 0.8)) + 0.08 * (big + 0.5);
        asp = mix(asp, vec3(0.62, 0.56, 0.46), clamp(sand, 0.0, 0.85));
        diffuseColor.rgb *= asp;
      `);
  };
  m.customProgramCacheKey = () => "last-hwy-asphalt";
  return m;
});
const vergeMat = (tex: Record<string, THREE.Texture>) => memo("last:hwy:verge", () => {
  const m = new THREE.MeshStandardMaterial({ map: tex["soil.diff"], roughness: 0.95, vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vWP;\n${NOISE_GLSL}`)
      .replace("#include <map_fragment>", `
        vec3 s = texture2D(map, vWP.xz / 3.0).rgb;
        float g = 0.5 + 0.5 * wiFbm(vWP.xz * 0.12);
        vec3 grass = mix(vec3(0.28, 0.4, 0.12), vec3(0.46, 0.52, 0.2), g);
        diffuseColor.rgb *= mix(s * 1.4, grass, 0.78) * (0.85 + 0.3 * wiNoise(vWP.xz * 2.0));
      `);
  };
  m.customProgramCacheKey = () => "last-hwy-verge";
  return m;
});

// ---------------------------------------------------------------- geometry
/** verge height at |x| (a shallow ditch then a rise into the land) */
export const vergeY = (x: number, z: number) => {
  const ax = Math.abs(x), d = ax - HWY.shoulder;
  if (d <= 0) return -0.02;
  const ditch = -0.45 * Math.sin(Math.min(1, d / 5) * Math.PI) * (d < 5 ? 1 : 0);
  const rise = Math.max(0, d - 5) * 0.08 + Math.max(0, d - 30) * 0.12;
  return -0.02 + ditch + rise + (d > 5 ? fbm(x * 0.05, z * 0.05, 3, 7) * Math.min(1, (d - 5) / 20) * 6 : 0);
};
const vergeGeo = () => memo("last:hwy:vergegeo", () => {
  const parts: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const W = 260, L = HWY.z1 - HWY.z0, nx = 90, nz = 160;
    const g = new THREE.PlaneGeometry(W, L, nx, nz);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute, col: number[] = [];
    for (let i = 0; i < p.count; i++) {
      // pack the columns toward the road (fine near it, coarse far away)
      const u = (p.getX(i) + W / 2) / W, x = side * (HWY.shoulder - 0.05 + Math.pow(u, 2.2) * W), z = p.getZ(i) + (HWY.z0 + HWY.z1) / 2;
      p.setXYZ(i, x, vergeY(x, z), z);
      const k = 0.85 + 0.25 * fbm(x * 0.02, z * 0.02, 2, 3);
      col.push(k, k, k);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    // the mirrored (left) side: flip the winding so it faces up
    if (side < 0 && g.index) { const ix = g.index.array as Uint16Array | Uint32Array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.index.needsUpdate = true; }
    g.computeVertexNormals();
    parts.push(g);
  }
  return mergeGeometries(parts, false)!;
});
/** galvanised W-beam guard rail on posts along both edges */
const railGeo = () => memo("last:hwy:rail", () => {
  const s = new THREE.Shape();
  const P: [number, number][] = [[0, 0.52], [0.04, 0.55], [0.04, 0.6], [0.0, 0.64], [0.0, 0.69], [0.04, 0.72], [0.04, 0.77], [0.0, 0.8], [-0.012, 0.8], [0.028, 0.77], [0.028, 0.72], [-0.012, 0.69], [-0.012, 0.64], [0.028, 0.6], [0.028, 0.55], [-0.012, 0.52]];
  s.moveTo(P[0][0], P[0][1]); P.slice(1).forEach(([x, y]) => s.lineTo(x, y));
  const L = HWY.z1 - HWY.z0;
  const parts: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false, curveSegments: 1 });
    if (side < 0) g.scale(-1, 1, 1);
    g.translate(side * HWY.rail, 0, HWY.z0);
    parts.push(g.index ? g.toNonIndexed() : g);
    for (let z = HWY.z0 + 1; z < HWY.z1; z += 2.0) {
      const post = new THREE.BoxGeometry(0.1, 0.8, 0.06); post.translate(side * (HWY.rail + 0.08), 0.32, z);
      parts.push(post.index ? post.toNonIndexed() : post);
    }
  }
  return mergeGeometries(parts.map((g) => { for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k); return g; }), false)!;
});
/** far trees: lumpy canopies on trunks (instanced), along the verges and on the hills */
const farTreeGeo = () => memo("last:hwy:fartree", () => {
  const c = new THREE.IcosahedronGeometry(1, 2), p = c.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.22 * Math.sin(x * 7.1 + z * 5.7) * Math.cos(y * 6.3 + x * 3.1) + 0.12 * Math.sin(z * 13.0 + y * 11.0); p.setXYZ(i, x * n, y * n * 1.25 + 1.9, z * n); }
  c.computeVertexNormals();
  const t = new THREE.CylinderGeometry(0.1, 0.16, 1.6, 6); t.translate(0, 0.8, 0);
  const col = (g: THREE.BufferGeometry, hex: string) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (k !== "position" && k !== "normal") o.deleteAttribute(k); const n = o.attributes.position.count, a = new Float32Array(n * 3), cc = new THREE.Color(hex); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); o.setAttribute("color", new THREE.BufferAttribute(a, 3)); return o; };
  return mergeGeometries([col(c, "#ffffff"), col(t, "#4a3a2c")], false)!;
});
export function farTreeSpots() {
  return memo("last:hwy:fartrees", () => {
    const r = rng(61), out: { p: V3; s: number; c: THREE.Color }[] = [];
    for (let i = 0; i < 900; i++) {
      const side = r() < 0.5 ? -1 : 1, d = 16 + Math.pow(r(), 1.4) * 180, z = HWY.z0 + r() * (HWY.z1 - HWY.z0 - 40);
      const x = side * (HWY.shoulder + d);
      if (d < 34 && z > -150) continue;    // the near verges have real trees
      const s = 2.2 + r() * 2.4;
      out.push({ p: [x, vergeY(x, z) - 0.2, z], s, c: new THREE.Color().setHSL(0.22 + r() * 0.07, 0.32 + r() * 0.18, 0.17 + r() * 0.1) });
    }
    return out;
  });
}
/** the real (branchy, spring green) trees near the camera along the verges */
export const HWY_TREES = (): TreeSpot[] => memo("last:hwy:neartrees", () => {
  const r = rng(71), out: TreeSpot[] = [];
  for (const side of [-1, 1]) for (let z = -150; z < 30; z += 6 + r() * 7) {
    const x = side * (HWY.shoulder + 7 + r() * 16);
    out.push({ at: [x, vergeY(x, z) - 0.05, z], yaw: r() * 6.28, s: 1.05 + r() * 0.35, v: Math.floor(r() * 3) });
  }
  return out;
});

// ---------------------------------------------------------------- <Highway>
export const Highway: React.FC<{ trees?: boolean }> = ({ trees = true }) => {
  const tex = useTex(["asphalt.diff", "asphalt.nor", "soil.diff"]);
  const objs = useMemo(() => {
    if (!tex) return null;
    const g = new THREE.Group();
    const L = HWY.z1 - HWY.z0;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(2 * HWY.shoulder, L, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, (HWY.z0 + HWY.z1) / 2), asphaltMat(tex));
    road.receiveShadow = true;
    const verge = new THREE.Mesh(vergeGeo(), vergeMat(tex)); verge.receiveShadow = true;
    const rail = new THREE.Mesh(railGeo(), new THREE.MeshStandardMaterial({ color: "#a9aca8", roughness: 0.45, metalness: 0.75 })); rail.castShadow = true; rail.receiveShadow = true;
    const spots = farTreeSpots();
    const far = new THREE.InstancedMesh(farTreeGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), spots.length);
    const m = new THREE.Matrix4();
    spots.forEach((s, i) => { far.setMatrixAt(i, m.compose(v3(...s.p), new THREE.Quaternion(), v3(s.s, s.s * (0.9 + (i % 5) * 0.08), s.s))); far.setColorAt(i, s.c); });
    far.instanceMatrix.needsUpdate = true; if (far.instanceColor) far.instanceColor.needsUpdate = true;
    far.castShadow = true; far.receiveShadow = true; far.frustumCulled = false;
    for (const o of [road, verge, rail, far]) o.layers.set(NOINK);
    g.add(road, verge, rail, far);
    return g;
  }, [tex]);
  return (
    <>
      {objs ? <primitive object={objs} dispose={null} /> : null}
      {trees ? <StreetTrees spots={HWY_TREES()} spring pits={false} /> : null}
    </>
  );
};

// ---------------------------------------------------------------- grass clumps on the verges
const clumpGeo = (k: number) => memo(`last:hwy:clump:${k}`, () => {
  const r = rng(500 + k), parts: THREE.BufferGeometry[] = [];
  const n = 9 + Math.floor(r() * 7);
  for (let i = 0; i < n; i++) {
    const H = 0.18 + r() * 0.32, b = bladeGeo(H, 0.008 + r() * 0.006, 0.3 + r() * 0.7, (r() - 0.5) * 2, 600 + k * 20 + i).clone();
    b.rotateY(r() * Math.PI * 2);
    b.translate((r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.12);
    parts.push(b);
  }
  return mergeGeometries(parts, false)!;
});
const bladeMat = (key: string, base: string, tip: string) => memo(`last:blade:${key}`, () => {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7, side: THREE.DoubleSide });
  const u = { uBase: { value: new THREE.Color(base) }, uTip: { value: new THREE.Color(tip) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vT;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvT = uv.y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vT;\nuniform vec3 uBase, uTip;")
      .replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb *= mix(uBase, uTip, smoothstep(0.0, 1.0, vT));\n#ifdef USE_INSTANCING_COLOR\n#endif")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.1 * vT;");
  };
  m.customProgramCacheKey = () => `last-blade-${key}`;
  return m;
});
/** grass clumps on both verges (and in the sandy edge of the asphalt) between z0 and z1 */
export const VergeGrass: React.FC<{ z: [number, number]; n?: number; seed?: number }> = ({ z, n = 5000, seed = 3 }) => {
  const objs = useMemo(() => {
    const g = new THREE.Group(), r = rng(seed), K = 4;
    const lists: THREE.Matrix4[][] = Array.from({ length: K }, () => []);
    const cols: THREE.Color[][] = Array.from({ length: K }, () => []);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const side = r() < 0.5 ? -1 : 1, d = r() < 0.12 ? -1.2 + r() * 1.2 : Math.pow(r(), 1.3) * 14;   // a few in the sand on the asphalt edge
      const x = side * (HWY.shoulder + d), zz = z[0] + r() * (z[1] - z[0]);
      if (Math.abs(x) > HWY.rail - 0.25 && Math.abs(x) < HWY.rail + 0.25) continue;
      const s = (d < 0 ? 0.5 : 0.8) + r() * 0.7;
      m.compose(v3(x, vergeY(x, zz), zz), q.setFromAxisAngle(v3(0, 1, 0), r() * 6.28), v3(s, s * (0.8 + r() * 0.5), s));
      const k = Math.floor(r() * K);
      lists[k].push(m.clone()); cols[k].push(c.setHSL(0.22 + r() * 0.06, 0.4 + r() * 0.2, 0.75 + r() * 0.25).clone());
    }
    for (let k = 0; k < K; k++) {
      if (!lists[k].length) continue;
      const im = new THREE.InstancedMesh(clumpGeo(k), bladeMat("verge", "#3d5a1c", "#a8b84e"), lists[k].length);
      lists[k].forEach((mm, i) => { im.setMatrixAt(i, mm); im.setColorAt(i, cols[k][i]); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.layers.set(NOINK);
      g.add(im);
    }
    return g;
  }, [z, n, seed]);
  return <primitive object={objs} dispose={null} />;
};

// ---------------------------------------------------------------- the close-up crack
/** the crack of the close-up (s10b): a broken seam across the right lane near the dashed line (world x, z) */
export const CRACK = {
  main: [[2.55, 1.62], [2.78, 1.5], [2.95, 1.55], [3.12, 1.38], [3.3, 1.42], [3.46, 1.25], [3.62, 1.3], [3.8, 1.12], [3.98, 1.16], [4.2, 0.98]] as [number, number][],
  branch: [[3.12, 1.38], [3.18, 1.2], [3.1, 1.02], [3.16, 0.84]] as [number, number][],
  branch2: [[3.62, 1.3], [3.7, 1.48], [3.66, 1.66]] as [number, number][],
};
const seamGeo = () => memo("last:hwy:seam", () => {
  const parts: THREE.BufferGeometry[] = [];
  const r = rng(91);
  const strip = (pl: [number, number][], w0: number) => {
    const pos: number[] = [], idx: number[] = [];
    const pts: THREE.Vector2[] = [];
    // subdivide with jitter (a jagged seam)
    for (let i = 0; i < pl.length - 1; i++) for (let k = 0; k < 6; k++) {
      const t = k / 6, a = pl[i], b = pl[i + 1];
      pts.push(new THREE.Vector2(a[0] + (b[0] - a[0]) * t + (r() - 0.5) * 0.012, a[1] + (b[1] - a[1]) * t + (r() - 0.5) * 0.012));
    }
    pts.push(new THREE.Vector2(...pl[pl.length - 1]));
    pts.forEach((p, i) => {
      const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)], d = q.clone().sub(o).normalize(), n = new THREE.Vector2(-d.y, d.x);
      const w = w0 * (0.55 + 0.45 * Math.sin((i / pts.length) * Math.PI)) * (0.7 + r() * 0.6);
      pos.push(p.x + n.x * w, 0.0035, p.y + n.y * w, p.x - n.x * w, 0.0035, p.y - n.y * w);
      if (i < pts.length - 1) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    parts.push(g.toNonIndexed());
    return pts;
  };
  const main = strip(CRACK.main, 0.03), b1 = strip(CRACK.branch, 0.016), b2 = strip(CRACK.branch2, 0.014);
  return { geo: mergeGeometries(parts, false)!, pts: [...main, ...b1, ...b2] };
});
const flowerGeo = (kind: "dandelion" | "daisy" | "clover") => memo(`last:flower:${kind}`, () => {
  const parts: THREE.BufferGeometry[] = [];
  const col = (g: THREE.BufferGeometry, hex: string) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (k !== "position" && k !== "normal") o.deleteAttribute(k); const n = o.attributes.position.count, a = new Float32Array(n * 3), cc = new THREE.Color(hex); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); o.setAttribute("color", new THREE.BufferAttribute(a, 3)); return o; };
  if (kind === "daisy") {
    for (let i = 0; i < 16; i++) { const p = new THREE.PlaneGeometry(0.0045, 0.014); p.translate(0, 0.009, 0); p.rotateX(-Math.PI / 2 + 0.25); p.rotateY((i / 16) * Math.PI * 2); parts.push(col(p, "#f6f4ee")); }
    const c = new THREE.SphereGeometry(0.0045, 10, 6); c.scale(1, 0.5, 1); parts.push(col(c, "#e8b81c"));
  } else if (kind === "dandelion") {
    for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 20; i++) {
      const p = new THREE.PlaneGeometry(0.0028, 0.012 - ring * 0.003); p.translate(0, 0.006 - ring * 0.0015, 0); p.rotateX(-Math.PI / 2 + 0.3 + ring * 0.45); p.rotateY((i / 20) * Math.PI * 2 + ring * 0.2); parts.push(col(p, ring === 2 ? "#e8a810" : "#f2c21a"));
    }
  } else {
    for (let i = 0; i < 26; i++) { const p = new THREE.ConeGeometry(0.0022, 0.008, 4); p.translate(0, 0.004, 0); const a = (i / 26) * Math.PI * 2, t = 0.3 + (i % 3) * 0.3; p.rotateX(t); p.rotateY(a); p.translate(0, 0.003 + (i % 3) * 0.002, 0); parts.push(col(p, i % 2 ? "#c98ab8" : "#b874a8")); }
  }
  return mergeGeometries(parts, false)!;
});
type Plant = { at: V3; yaw: number; H: number; kind: "blade" | "dandelion" | "daisy" | "clover"; lean: number; seed: number; delay: number };
/** what grows in the crack: grass tufts all along it, and a few flowers */
export function crackPlants(): Plant[] {
  return memo("last:hwy:crackplants", () => {
    const { pts } = seamGeo(), r = rng(123), out: Plant[] = [];
    pts.forEach((p, i) => {
      // clumps where the seam is wide enough to hold soil, bare stretches between them
      const clump = Math.sin(i * 0.55 + 1.3) * Math.sin(i * 0.23 + 0.4);
      if (clump < -0.45 || r() < 0.12) return;
      const n = 2 + Math.floor(r() * (clump > 0.15 ? 15 : 5));
      for (let k = 0; k < n; k++) out.push({ at: [p.x + (r() - 0.5) * 0.025, 0.002, p.y + (r() - 0.5) * 0.025], yaw: r() * 6.28, H: 0.025 + Math.pow(r(), 2.2) * 0.19, kind: "blade", lean: 0.25 + r() * 0.9, seed: i * 7 + k, delay: r() });
    });
    const fl: [number, number, Plant["kind"], number][] = [[3.13, 1.4, "dandelion", 0.13], [3.42, 1.31, "daisy", 0.1], [3.24, 1.47, "daisy", 0.075], [3.36, 1.28, "clover", 0.05], [3.17, 1.08, "dandelion", 0.11], [3.6, 1.32, "daisy", 0.09], [3.02, 1.56, "clover", 0.045]];
    fl.forEach(([x, z, kind, H], i) => out.push({ at: [x, 0.002, z], yaw: r() * 6.28, H, kind, lean: 0.15 + r() * 0.2, seed: 900 + i, delay: 0.2 + i * 0.12 }));
    return out;
  });
}
const soilMat = () => memo("last:seam:mat", () => new THREE.MeshStandardMaterial({ color: "#2a2018", roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
const stemMat = () => memo("last:stem:mat", () => new THREE.MeshStandardMaterial({ color: "#5f8a34", roughness: 0.7, side: THREE.DoubleSide }));
const headMat = () => memo("last:fhead:mat", () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, emissive: "#000000" }));
/** the crack with its plants; grow 0..1 (blades rise, buds open), f for a breath of wind */
export const CrackGrass: React.FC<{ f: number; grow: number }> = ({ f, grow }) => {
  const seam = seamGeo(), plants = crackPlants();
  const base = useMemo(() => {
    const g = new THREE.Group();
    const s = new THREE.Mesh(seam.geo, soilMat()); s.receiveShadow = true; s.layers.set(NOINK); g.add(s);
    // a few crumbs of asphalt broken off along the seam
    const r = rng(17), crumbs = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.008, 0), new THREE.MeshStandardMaterial({ color: "#3a3936", roughness: 0.9 }), 70);
    for (let i = 0; i < 70; i++) { const p = seam.pts[Math.floor(r() * seam.pts.length)]; crumbs.setMatrixAt(i, new THREE.Matrix4().compose(v3(p.x + (r() - 0.5) * 0.08, 0.003, p.y + (r() - 0.5) * 0.08), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)), v3(0.5 + r(), 0.4 + r() * 0.5, 0.5 + r()))); }
    crumbs.castShadow = true; crumbs.receiveShadow = true; crumbs.layers.set(NOINK); g.add(crumbs);
    return g;
  }, [seam]);
  const t = f / 30;
  return (
    <>
      <primitive object={base} dispose={null} />
      {plants.map((p, i) => {
        const gr = Math.min(1, Math.max(0, (grow - p.delay * 0.3) / 0.7));
        const h = p.H * (0.72 + 0.28 * gr), sway = 0.06 * Math.sin(t * 1.7 + p.seed) * (p.H / 0.2);
        if (p.kind === "blade") {
          return <mesh key={i} geometry={bladeGeo(1, 0.05, p.lean, (p.seed % 5) * 0.3 - 0.6, p.seed % 23)} material={bladeMat(p.seed % 9 === 0 ? "crackdry" : "crack", p.seed % 9 === 0 ? "#6a6a3a" : "#3d5820", p.seed % 9 === 0 ? "#c4b47a" : "#8fa04a")} position={p.at} rotation={[sway, p.yaw, 0]} scale={[0.14 + (p.seed % 3) * 0.03, h, h]} castShadow receiveShadow layers={NOINK} />;
        }
        // a flower: stem, two leaves, the head (opening with grow)
        const open = p.kind === "clover" ? 1 : Math.min(1, Math.max(0.15, (grow - p.delay * 0.5) * 1.6));
        return (
          <group key={i} position={p.at} rotation={[sway * 0.6, p.yaw, p.lean * 0.3]}>
            <mesh geometry={stemGeo()} material={stemMat()} scale={[1, h, 1]} castShadow layers={NOINK} />
            {[0, 1, 2].map((k) => <mesh key={k} geometry={bladeGeo(1, 0.16, 1.4, 0.3, 40 + k)} material={bladeMat("crack", "#3d5820", "#8fa04a")} rotation={[0, k * 2.1 + 0.4, 0]} scale={[0.3, 0.05 + h * 0.25, 0.06 + h * 0.4]} castShadow layers={NOINK} />)}
            <mesh geometry={flowerGeo(p.kind)} material={headMat()} position={[0, h, 0]} rotation={[0.35, 0, 0]} scale={[1.6 * (0.45 + 0.55 * open), 1.6 * (0.6 + 0.4 * open), 1.6 * (0.45 + 0.55 * open)]} castShadow layers={NOINK} />
          </group>
        );
      })}
    </>
  );
};
const stemGeo = () => memo("last:stem:geo", () => { const g = new THREE.CylinderGeometry(0.0012, 0.0018, 1, 5); g.translate(0, 0.5, 0); return g; });
