// v2 (2026-11-30, owner: "the background looks like flat pictures"): the street around the shrink is real 3D at true
// distances, built in real metres and scaled x350 into ant units: terraced brick houses on both sides (doors with
// steps and recesses, framed windows with sills and lintels, roofs, chimneys), front-garden walls and a hedge, a
// parked car (low-poly, matte), lampposts, a bin, street trees. The HDRI is only the far sky now (lights.tsx SKY_HDRI).
// At human height it reads as the street; after the shrink the same objects are cliffs and towers in the blur.
// Everything is NOINK (no ink), static, built once per page (memo) and instanced along the street.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { triMaterial } from "./macro";
import { noise3 } from "./rocks";
import { ANT, STREET, YARD } from "./scale";
import { yardHeight } from "./terrain";
import { useTex } from "./textures";
import { worldPatch } from "./thermal";
import { jitter, mat4, memo, mesh, instanced, NOISE_GLSL, noInk, rng } from "./util";

type Parts = Record<string, THREE.BufferGeometry[]>;
const add = (P: Parts, k: string, g: THREE.BufferGeometry) => { (P[k] ??= []).push(g.index ? g.toNonIndexed() : g); };
/** axis-aligned box from ranges (metres) */
const box = (P: Parts, k: string, x: [number, number], y: [number, number], z: [number, number]) => {
  const g = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]);
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  add(P, k, g);
};
const merge = (P: Parts) => {
  const out: Record<string, THREE.BufferGeometry> = {};
  for (const [k, gs] of Object.entries(P)) {
    const clean = gs.map((g) => { for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal") g.deleteAttribute(a); return g; });
    out[k] = mergeGeometries(clean, false)!;
  }
  return out;
};

// ---------------------------------------------------------------- materials
function foliageMaterial(base: string, light: string) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  const C = (h: string) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vFP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\n#ifdef USE_INSTANCING\nvFP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\nvFP = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vFP;\n${NOISE_GLSL}
      float fol(vec3 p) { return (wiNoise(p.xy) + wiNoise(p.yz + 3.1) + wiNoise(p.zx + 7.7)) / 3.0; }`)
      .replace("#include <map_fragment>", `
        vec3 q = vFP / 16.0;                                  // leaves ~5 cm (17 AU)
        float big = wiFbm(vFP.xz / 600.0 + vFP.y / 900.0), leaf = fol(q), leaf2 = fol(q * 2.7 + 5.0);
        vec3 col = mix(${C(base)}, ${C(light)}, clamp(0.5 + 0.6 * big + 0.35 * leaf, 0.0, 1.0));
        col *= 0.75 + 0.35 * smoothstep(-0.4, 0.5, leaf2);
        diffuseColor.rgb *= col;
        float wiH = leaf + 0.5 * leaf2;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
          float hx = dFdx(wiH), hy = dFdy(wiH);
          vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
          float det = dot(dpx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2) * 1.2);
        }`);
    worldPatch(sh, -0.04);
  };
  m.customProgramCacheKey = () => `wi-foliage-${base}-${light}`;
  return m;
}
const flat = (c: string, rough = 0.8, metal = 0, env = 1) => {
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, envMapIntensity: env });
  m.onBeforeCompile = (sh) => worldPatch(sh);
  m.customProgramCacheKey = () => `wi-flat`;
  return m;
};
const glass = () => {
  const m = new THREE.MeshStandardMaterial({ color: "#1c232b", roughness: 0.06, metalness: 0.3, envMapIntensity: 1.4 });
  m.onBeforeCompile = (sh) => worldPatch(sh);
  m.customProgramCacheKey = () => `wi-glass`;
  return m;
};

// ---------------------------------------------------------------- a terraced house (facade at x = 0 facing -x, metres)
function houseParts(doorLeft: boolean) {
  return memo(`wi-house:${doorLeft}`, () => {
    const P: Parts = {}, s = doorLeft ? -1 : 1;
    const dz = -1.7 * s, wz = 1.15 * s;                 // door / bay window centres along z
    // walls with openings: built as slabs around the openings (so the openings have real depth)
    const W: [number, number] = [0, 0.35];
    box(P, "brick", [0.35, 9], [0, 6.3], [-3, 3]);      // body behind the facade skin
    const holes: { z: [number, number]; y: [number, number] }[] = [
      { z: [dz - 0.55, dz + 0.55], y: [0.34, 2.75] },                        // door + fanlight
      { z: [wz - 0.8, wz + 0.8], y: [0.95, 2.55] },                          // ground-floor window
      { z: [dz - 0.55, dz + 0.55], y: [3.55, 5.0] }, { z: [wz - 0.6, wz + 0.6], y: [3.55, 5.0] },   // first floor
    ];
    // facade skin: split into vertical strips between the openings' z ranges, then fill above / below each opening
    const cuts = [-3, ...holes.flatMap((h) => h.z), 3].sort((a, b) => a - b);
    for (let i = 0; i < cuts.length - 1; i++) {
      const z0 = cuts[i], z1 = cuts[i + 1], zm = (z0 + z1) / 2;
      const inHoles = holes.filter((h) => zm > h.z[0] && zm < h.z[1]).sort((a, b) => a.y[0] - b.y[0]);
      let y = 0;
      for (const h of inHoles) { if (h.y[0] > y) box(P, "brick", W, [y, h.y[0]], [z0, z1]); y = h.y[1]; }
      box(P, "brick", W, [y, 6.3], [z0, z1]);
    }
    box(P, "render", [-0.03, 0.36], [0, 0.42], [-3, 3]);                         // rendered plinth
    // door: recessed panel, frame, fanlight, steps
    box(P, "door", [0.3, 0.36], [0.34, 2.4], [dz - 0.48, dz + 0.48]);
    box(P, "glass", [0.3, 0.36], [2.45, 2.72], [dz - 0.48, dz + 0.48]);
    box(P, "trim", [0.0, 0.32], [2.4, 2.45], [dz - 0.55, dz + 0.55]);
    for (const zz of [dz - 0.52, dz + 0.52]) box(P, "trim", [0.0, 0.32], [0.34, 2.75], [zz - 0.03, zz + 0.03]);
    box(P, "stone", [-0.75, 0.3], [0, 0.17], [dz - 0.75, dz + 0.75]);
    box(P, "stone", [-0.42, 0.3], [0.17, 0.34], [dz - 0.68, dz + 0.68]);
    box(P, "trim", [0.31, 0.33], [1.0, 1.05], [dz - 0.1, dz + 0.1]);           // letter box
    // windows: recessed glass, white frames + glazing bars, stone sills and lintels
    const win = (zc: number, hw: number, y0: number, y1: number) => {
      box(P, "glass", [0.2, 0.24], [y0, y1], [zc - hw, zc + hw]);
      box(P, "trim", [0.14, 0.2], [y0, y0 + 0.07], [zc - hw, zc + hw]); box(P, "trim", [0.14, 0.2], [y1 - 0.07, y1], [zc - hw, zc + hw]);
      box(P, "trim", [0.14, 0.2], [y0, y1], [zc - hw, zc - hw + 0.07]); box(P, "trim", [0.14, 0.2], [y0, y1], [zc + hw - 0.07, zc + hw]);
      box(P, "trim", [0.16, 0.2], [y0, y1], [zc - 0.025, zc + 0.025]); box(P, "trim", [0.16, 0.2], [(y0 + y1) / 2 + 0.15, (y0 + y1) / 2 + 0.2], [zc - hw, zc + hw]);
      box(P, "stone", [-0.08, 0.36], [y0 - 0.1, y0], [zc - hw - 0.08, zc + hw + 0.08]);
      box(P, "stone", [-0.02, 0.36], [y1, y1 + 0.22], [zc - hw - 0.1, zc + hw + 0.1]);
    };
    win(wz, 0.8, 0.95, 2.55); win(dz, 0.55, 3.55, 5.0); win(wz, 0.6, 3.55, 5.0);
    // gutter, roof (front slope), ridge, chimney
    box(P, "dark", [-0.28, 0.1], [6.2, 6.38], [-3, 3]);
    const roof = new THREE.BoxGeometry(5.6, 0.12, 6.0);
    roof.translate(2.8, 0, 0); roof.rotateZ(Math.atan2(3.1, 4.9)); roof.translate(-0.25, 6.36, 0);
    add(P, "roof", roof);
    box(P, "dark", [4.5, 4.9], [9.3, 9.5], [-3, 3]);
    box(P, "brick", [4.1, 5.0], [8.4, 10.4], [2.55, 3.0]); box(P, "dark", [4.05, 5.05], [10.4, 10.55], [2.5, 3.05]);
    // front garden: low wall with a gate gap at the door, a path
    box(P, "brick", [-4.2, -3.9], [0, 0.75], [-3, dz - 0.65]); box(P, "brick", [-4.2, -3.9], [0, 0.75], [dz + 0.65, 3]);
    box(P, "stone", [-4.25, -3.85], [0.75, 0.82], [-3, dz - 0.65]); box(P, "stone", [-4.25, -3.85], [0.75, 0.82], [dz + 0.65, 3]);
    box(P, "path", [-3.9, -0.75], [0, 0.03], [dz - 0.6, dz + 0.6]);
    // privet hedge behind the garden wall, on the window side of the path
    const [h0, h1] = dz > 0 ? [-2.9, dz - 0.8] : [dz + 0.8, 2.9];
    const hg = hedgeGeo(h1 - h0, doorLeft ? 2 : 5).clone(); hg.translate(-3.25, 0, (h0 + h1) / 2); add(P, "hedge", hg);
    return merge(P);
  });
}

// ---------------------------------------------------------------- car, lamppost, bin, tree, hedge (metres)
function carParts() {
  return memo("wi-car", () => {
    const P: Parts = {};
    const body = new RoundedBoxGeometry(1.78, 0.66, 4.32, 4, 0.16); body.translate(0, 0.66, 0); add(P, "paint", body);
    // glasshouse: tapered box (windscreen raked back)
    const cab = new THREE.BoxGeometry(1.56, 0.5, 2.3, 1, 1, 1), cp = cab.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) if (cp.getY(i) > 0) { cp.setX(i, cp.getX(i) * 0.86); cp.setZ(i, cp.getZ(i) * 0.72 + 0.12); }
    cab.translate(0, 1.24, 0.15); cab.computeVertexNormals(); add(P, "glass", cab);
    const roof = new RoundedBoxGeometry(1.36, 0.06, 1.62, 2, 0.03); roof.translate(0, 1.5, 0.27); add(P, "paint", roof);
    for (const x of [-0.7, 0.7]) for (const [z0, z1] of [[-0.95, -0.8], [0.2, 0.3], [1.2, 1.35]] as [number, number][]) {
      const pil = new THREE.BoxGeometry(0.05, 0.5, z1 - z0); pil.translate(x * (z0 < -0.5 ? 0.97 : 1), 1.24, (z0 + z1) / 2 + 0.05); add(P, "paint", pil);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const t = new THREE.CylinderGeometry(0.33, 0.33, 0.23, 28); t.rotateZ(Math.PI / 2); t.translate(sx * 0.79, 0.33, sz * 1.38); add(P, "tyre", t);
      const h = new THREE.CylinderGeometry(0.2, 0.2, 0.235, 32); h.rotateZ(Math.PI / 2); h.translate(sx * 0.79, 0.33, sz * 1.38); add(P, "metal", h);
      // wheel detail (reads as a giant wheel at ant scale): sidewall bulge + ribs, rim lip, 5 spoke openings, nuts, centre cap
      const wx = sx * (0.79 + 0.118);
      for (const [rr, tt, mk] of [[0.27, 0.035, "tyre"], [0.305, 0.012, "dark"], [0.24, 0.012, "dark"], [0.2, 0.016, "metal"]] as [number, number, string][]) {
        const tor = new THREE.TorusGeometry(rr, tt, 8, 48); tor.rotateY(Math.PI / 2); tor.translate(wx - sx * 0.005, 0.33, sz * 1.38); add(P, mk, tor);
      }
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + 0.3, hole = new THREE.BoxGeometry(0.02, 0.07, 0.045);
        hole.rotateX(a); hole.translate(wx + sx * 0.002, 0.33 + Math.sin(a) * 0.12, sz * 1.38 + Math.cos(a) * 0.12); add(P, "dark", hole);
        const nut = new THREE.CylinderGeometry(0.012, 0.012, 0.03, 6); nut.rotateZ(Math.PI / 2);
        nut.translate(wx + sx * 0.01, 0.33 + Math.sin(a + 0.63) * 0.055, sz * 1.38 + Math.cos(a + 0.63) * 0.055); add(P, "metal", nut);
      }
      const cc = new THREE.CylinderGeometry(0.035, 0.04, 0.03, 16); cc.rotateZ(Math.PI / 2); cc.translate(wx + sx * 0.012, 0.33, sz * 1.38); add(P, "dark", cc);
      const arch = new THREE.BoxGeometry(0.06, 0.1, 0.9); arch.translate(sx * 0.9, 0.72, sz * 1.38); add(P, "dark", arch);
    }
    box(P, "dark", [-0.92, 0.92], [0.28, 0.5], [-2.22, -2.0]); box(P, "dark", [-0.92, 0.92], [0.28, 0.5], [2.0, 2.22]);
    box(P, "lamp", [-0.82, -0.5], [0.72, 0.84], [-2.18, -2.12]); box(P, "lamp", [0.5, 0.82], [0.72, 0.84], [-2.18, -2.12]);
    box(P, "tail", [-0.84, -0.55], [0.76, 0.88], [2.12, 2.18]); box(P, "tail", [0.55, 0.84], [0.76, 0.88], [2.12, 2.18]);
    box(P, "plate", [-0.26, 0.26], [0.38, 0.49], [-2.24, -2.2]); box(P, "plateY", [-0.26, 0.26], [0.38, 0.49], [2.2, 2.24]);
    for (const sx of [-1, 1]) box(P, "paint", [sx * 0.9 - 0.08, sx * 0.9 + 0.08], [1.0, 1.1], [-0.75, -0.62]);
    box(P, "dark", [-0.9, 0.9], [0.95, 0.99], [-0.86, 1.37]);
    // panel seams, handles, sills, arch flares (so the side reads as a car door at ant scale)
    for (const sx of [-1, 1]) {
      const x0 = sx * 0.895, x1 = sx * 0.905, xa: [number, number] = [Math.min(x0, x1), Math.max(x0, x1)];
      for (const z of [-0.88, 0.22, 1.12]) box(P, "dark", xa, [0.36, 0.97], [z - 0.008, z + 0.008]);
      box(P, "dark", xa, [0.36, 0.38], [-0.88, 1.12]);
      box(P, "metal", [sx * 0.9 - 0.02, sx * 0.9 + 0.02], [0.82, 0.85], [-0.62, -0.46]); box(P, "metal", [sx * 0.9 - 0.02, sx * 0.9 + 0.02], [0.82, 0.85], [0.42, 0.58]);
      box(P, "dark", [sx * 0.88 - 0.03, sx * 0.88 + 0.03], [0.3, 0.37], [-1.0, 1.0]);
      for (const sz of [-1, 1]) {
        const fl = new THREE.TorusGeometry(0.4, 0.035, 6, 24, Math.PI); fl.rotateY(Math.PI / 2); fl.translate(sx * 0.9, 0.33, sz * 1.38); add(P, "dark", fl);
      }
    }
    return merge(P);
  });
}
function lampParts() {
  return memo("wi-lamp", () => {
    const P: Parts = {};
    const base = new THREE.CylinderGeometry(0.11, 0.14, 0.7, 16); base.translate(0, 0.35, 0); add(P, "pole", base);
    const pole = new THREE.CylinderGeometry(0.05, 0.068, 5.6, 14); pole.translate(0, 3.5, 0); add(P, "pole", pole);
    const arm = new THREE.CylinderGeometry(0.035, 0.035, 1.1, 10); arm.rotateZ(Math.PI / 2); arm.translate(-0.55, 6.1, 0); add(P, "pole", arm);
    box(P, "pole", [-1.35, -0.85], [5.98, 6.1], [-0.14, 0.14]);
    box(P, "lampGlass", [-1.3, -0.9], [5.94, 5.98], [-0.11, 0.11]);
    return merge(P);
  });
}
function binParts() {
  return memo("wi-bin", () => {
    const P: Parts = {};
    const b = new THREE.CylinderGeometry(0.3, 0.26, 0.9, 24, 1, false); b.translate(0, 0.5, 0); add(P, "binBody", b);
    const lid = new THREE.SphereGeometry(0.31, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2); lid.scale(1, 0.4, 1); lid.translate(0, 0.95, 0); add(P, "binBody", lid);
    const rim = new THREE.TorusGeometry(0.3, 0.02, 6, 32); rim.rotateX(Math.PI / 2); rim.translate(0, 0.95, 0); add(P, "metal", rim);
    box(P, "dark", [-0.12, 0.12], [0.78, 0.86], [-0.31, -0.27]);
    const foot = new THREE.CylinderGeometry(0.2, 0.22, 0.06, 20); foot.translate(0, 0.03, 0); add(P, "metal", foot);
    return merge(P);
  });
}
function treeParts(seed: number) {
  return memo(`wi-tree:${seed}`, () => {
    const P: Parts = {}, r = rng(seed);
    const trunk = new THREE.CylinderGeometry(0.11, 0.2, 3.6, 14, 6); trunk.translate(0, 1.8, 0);
    const tp = trunk.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < tp.count; i++) { const y = tp.getY(i); tp.setX(i, tp.getX(i) + 0.04 * y * y * 0.1); }
    trunk.computeVertexNormals(); add(P, "bark", trunk);
    for (let i = 0; i < 4; i++) {
      const L = 1.5 + r(), br = new THREE.CylinderGeometry(0.04, 0.09, L, 8); br.translate(0, L / 2, 0);
      br.rotateZ(0.7 + r() * 0.3); br.rotateY(i * 1.6 + r()); br.translate(0, 2.8 + r() * 0.6, 0); add(P, "bark", br);
    }
    for (let i = 0; i < 9; i++) {
      const s = 1.0 + r() * 1.1, g = new THREE.IcosahedronGeometry(1, 3), gp = g.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < gp.count; k++) { const x = gp.getX(k), y = gp.getY(k), z = gp.getZ(k), n = 1 + 0.22 * noise3(x * 1.6 + i, y * 1.6, z * 1.6, seed); gp.setXYZ(k, x * n, y * n * 0.85, z * n); }
      g.scale(s, s, s); const a = r() * 6.28, d = r() * 1.6;
      g.translate(Math.cos(a) * d, 4.6 + r() * 1.8, Math.sin(a) * d); g.computeVertexNormals(); add(P, "leaves", g);
    }
    return merge(P);
  });
}
function hedgeGeo(len: number, seed: number) {
  return memo(`wi-hedge:${len}:${seed}`, () => {
    const g = new THREE.BoxGeometry(0.75, 1.25, len, 6, 10, Math.max(4, Math.round(len * 5)));
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = noise3(x * 2.2, y * 2.2, z * 2.2 + seed, seed) * 0.09 + noise3(x * 6, y * 6, z * 6, seed + 1) * 0.03;
      const k = 1 + n * 2.4;
      p.setXYZ(i, x * k, (y + 0.625) * (1 + n * 0.6), z + n * 0.3);
    }
    g.computeVertexNormals();
    return g;
  });
}

// ---------------------------------------------------------------- <StreetSet>
const DOOR_COLS = ["#2a3a5a", "#7a2422", "#1f4a38", "#2a2a2a", "#c8b46a", "#5a2e4a", "#efeee8"];
const CAR_TRIM: Record<string, THREE.Material> = {};
/** the 3D street: houses both sides, garden walls, hedge, cars, lampposts, bin, trees. `range`: z extent to build */
export const StreetSet: React.FC<{ houses?: boolean }> = ({ houses = true }) => {
  const tex = useTex(["brick.diff", "brick.nor", "slates.diff", "slates.nor", "bark.diff", "bark.nor"]);
  const objs = useMemo(() => {
    if (!tex) return [];
    const M = {
      brick: triMaterial({ diff: tex["brick.diff"], nor: tex["brick.nor"], tile: 520, normalScale: 0.9, rough: 0.92, key: "brick" }),
      roof: triMaterial({ diff: tex["slates.diff"], nor: tex["slates.nor"], tile: 520, normalScale: 0.8, rough: 0.8, sat: 0.6, key: "slates" }),
      bark: triMaterial({ diff: tex["bark.diff"], nor: tex["bark.nor"], tile: 260, normalScale: 1, rough: 0.95, key: "bark" }),
      render: flat("#a8a49a", 0.95), trim: flat("#e6e4dc", 0.6), stone: flat("#b4ab98", 0.9), dark: flat("#2a2c2e", 0.7),
      glass: glass(), door: flat("#ffffff", 0.5), path: flat("#8a8478", 0.95),
      leaves: foliageMaterial("#1e3412", "#4e6a26"), hedge: foliageMaterial("#1a3010", "#3e5e20"),
      pole: flat("#2e3a34", 0.55, 0.3), lampGlass: flat("#fff4dc", 0.3), binBody: flat("#24402e", 0.6, 0.1), metal: flat("#9a9a96", 0.35, 0.8),
      tyre: flat("#151515", 0.92), lamp: flat("#e8e8e0", 0.2), tail: flat("#8a1410", 0.3), plate: flat("#f0f0ea", 0.5), plateY: flat("#e8c830", 0.5),
    } as Record<string, THREE.Material>;
    const out: THREE.Object3D[] = [];
    const S = ANT;
    // houses: instanced per material along z, door left / right alternating, both sides
    if (houses) for (const side of [1, -1]) for (const doorLeft of [true, false]) {
      const parts = houseParts(doorLeft), r = rng(side > 0 ? 3 : 7), mats: THREE.Matrix4[] = [], cols: THREE.Color[] = [];
      let i = 0;
      for (let z = STREET.houseZ0; z < STREET.houseZ1; z += STREET.houseW, i++) {
        if ((i % 2 === 0) !== doorLeft) continue;
        const x = side > 0 ? STREET.facadeX : STREET.farFacadeX;
        const y = Math.min(yardHeight(x - side * 300, z), 0);
        mats.push(mat4([x, y, z + STREET.houseW / 2], [0, side > 0 ? 0 : Math.PI, 0], S));
        cols.push(jitter(DOOR_COLS[Math.floor(r() * DOOR_COLS.length)], r, 0.01, 0.05, 0.04));
      }
      for (const [k, g] of Object.entries(parts)) out.push(instanced(g, M[k], mats, k === "door" ? cols : undefined));
    }
    // cars
    for (const c of STREET.cars) {
      const parts = carParts(), paint = (CAR_TRIM[c.color] ??= flat(c.color, 0.48, 0.15, 0.8));
      const g = new THREE.Group();
      for (const [k, geo] of Object.entries(parts)) g.add(mesh(geo, k === "paint" ? paint : M[k]));
      g.position.set(c.x, YARD.roadY, c.z); g.rotation.y = c.yaw; g.scale.setScalar(S);
      out.push(noInk(g));
    }
    // lampposts, bins, trees
    for (const l of STREET.lamps) {
      const g = new THREE.Group();
      for (const [k, geo] of Object.entries(lampParts())) g.add(mesh(geo, M[k]));
      g.position.set(l.x, yardHeight(l.x, l.z), l.z); g.rotation.y = l.face > 0 ? Math.PI : 0; g.scale.setScalar(S);
      out.push(noInk(g));
    }
    for (const b of STREET.bins) {
      const g = new THREE.Group();
      for (const [k, geo] of Object.entries(binParts())) g.add(mesh(geo, M[k]));
      g.position.set(b.x, yardHeight(b.x, b.z), b.z); g.scale.setScalar(S);
      out.push(noInk(g));
    }
    STREET.trees.forEach((t, i) => {
      const g = new THREE.Group();
      for (const [k, geo] of Object.entries(treeParts(i + 1))) g.add(mesh(geo, M[k]));
      g.position.set(t.x, yardHeight(t.x, t.z) - 5, t.z); g.rotation.y = i * 1.3; g.scale.setScalar(S);
      out.push(noInk(g));
    });
    return out;
  }, [tex, houses]);
  return <>{objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</>;
};
