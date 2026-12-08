// v2: small things that make the macro world feel lived-in, at true size in ant units (AU = real mm x 0.35):
//   leaf   - a fallen dry leaf (6 x 3.5 cm = 21 x 12 AU), curled, veined, autumn brown / ochre
//   cap    - a crown bottle cap (26.6 mm = 9.3 AU across, 21 flutes), painted metal, lying up or upside down
//   coin   - a coin (22 mm = 7.7 AU), brass, raised rim and worn relief
//   seed   - a sunflower seed (10 mm = 3.5 AU), striped
//   crumb  - bread crumbs (1-3 mm = 0.35-1 AU), porous, golden crust
// <Litter items=[...]> places them on the yard ground; litterAround() makes a natural scatter for a spot.
import React, { useMemo } from "react";
import * as THREE from "three";
import { noise3, rockGeo } from "./rocks";
import { yardHeight } from "./terrain";
import { worldPatch } from "./thermal";
import { instanced, jitter, mat4, memo, mesh, NOISE_GLSL, rng, V3 } from "./util";

export type LitterKind = "leaf" | "cap" | "coin" | "seed" | "crumb";
export type LitterItem = { kind: LitterKind; x: number; z: number; yaw?: number; flip?: boolean; scale?: number; tint?: string; lift?: number };

// ---------------------------------------------------------------- geometry
function leafGeo(seed: number) {
  return memo(`wi-deadleaf:${seed}`, () => {
    const r = rng(seed), NX = 22, NZ = 36, L = 21, W = 12, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    const curl = 0.8 + r() * 1.6, tipUp = 1.5 + r() * 2.5, twist = (r() - 0.5) * 0.5;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const t = j / NZ, u = (i / NX) * 2 - 1, hw = (W / 2) * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.8) + 0.05;
      const x = u * hw, z = t * L - L * 0.1;
      const crinkle = 0.25 * noise3(x * 0.35, z * 0.35, seed, seed) + 0.08 * noise3(x * 1.3, z * 1.3, seed + 3, seed);
      const y = curl * u * u * (hw / (W / 2)) + tipUp * Math.pow(t, 3) + twist * u * t * 3 + crinkle - 0.12 * Math.exp(-u * u * 60);
      pos.push(x, y + 0.2, z); uv.push(i / NX, t);
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    // stem
    const st = new THREE.CylinderGeometry(0.12, 0.2, 3.2, 6); st.rotateX(Math.PI / 2); st.translate(0, 0.25, -L * 0.1 - 1.4);
    const su = new Float32Array(st.attributes.position.count * 2).fill(0.5); st.setAttribute("uv", new THREE.BufferAttribute(su, 2));
    return { leaf: g, stem: st };
  });
}
function capGeo() {
  return memo("wi-cap", () => {
    // lathe-like: crown cap, open side down at y = 0, top at 2.1, 21 flutes on the skirt
    const R = 4.65, H = 2.1, N = 168, rows = 10, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    const prof: [number, number, number][] = [];    // [radius factor, y, v]
    for (let i = 0; i <= rows; i++) { const t = i / rows; prof.push([1.0 + 0.09 * t * t, H * (1 - t) - 0.05, 0.4 + 0.6 * t]); }   // skirt, flaring out
    const top: [number, number, number][] = [[0.93, H, 0.38], [0.6, H + 0.12, 0.25], [0.0, H + 0.18, 0.0]];       // domed top
    const all = [...top.reverse(), ...prof];
    for (let j = 0; j < all.length; j++) for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2, [rf, y, v] = all[j], skirt = j >= top.length ? (j - top.length) / rows : 0;
      const flute = 1 + 0.07 * skirt * Math.pow(Math.abs(Math.cos(a * 10.5)), 0.6) * Math.sign(Math.cos(a * 10.5));
      const rr = R * rf * flute;
      pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr); uv.push(i / N, v);
    }
    const n1 = N + 1;
    for (let j = 0; j < all.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * n1 + i, b = a + 1, c = a + n1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  });
}
function coinGeo() {
  return memo("wi-coin", () => {
    const R = 3.85, T = 0.62, prof: [number, number][] = [[0, T * 0.92], [R * 0.86, T * 0.95], [R * 0.88, T], [R * 0.995, T], [R, T * 0.9], [R, 0.06], [R * 0.99, 0], [0, 0]];
    const g = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 96);
    g.computeVertexNormals();
    return g;
  });
}
function seedGeo() {
  return memo("wi-seed", () => {
    const g = new THREE.SphereGeometry(1, 24, 14), p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (z + 1) / 2;    // z = length
      const w = 0.5 * (0.35 + 0.65 * Math.sin(Math.PI * Math.pow(t, 0.62)));
      p.setXYZ(i, x * w * 1.75, y * w * 1.0 + 0.5, z * 1.75);
    }
    g.computeVertexNormals();
    return g;
  });
}

// ---------------------------------------------------------------- materials
function deadLeafMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vLU;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLU = uv;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vLU;\n${NOISE_GLSL}`)
      .replace("#include <map_fragment>", `
        float u = vLU.x * 2.0 - 1.0, t = vLU.y, side = abs(u);
        float mid = 1.0 - smoothstep(0.0, 0.035, side);
        float lat = (1.0 - smoothstep(0.0, 0.06, abs(fract(t * 6.0 - side * 1.1) - 0.5))) * smoothstep(0.05, 0.15, side) * (1.0 - smoothstep(0.8, 0.95, side));
        float net = smoothstep(0.85, 0.97, 1.0 - abs(wiNoise(vec2(u * 26.0, t * 44.0))));
        float mot = wiFbm(vec2(u * 3.0, t * 5.0) + 2.0), spot = smoothstep(0.55, 0.75, wiNoise(vec2(u * 9.0, t * 15.0) + 7.0));
        vec3 col = mix(vec3(0.20, 0.09, 0.03), vec3(0.42, 0.24, 0.07), 0.5 + 0.6 * mot);
        col = mix(col, vec3(0.08, 0.04, 0.02), spot * 0.7 + 0.35 * smoothstep(0.75, 1.0, side));
        col = mix(col, col * 1.45 + 0.02, max(mid, lat * 0.6) + net * 0.2);
        diffuseColor.rgb *= col;`);
    worldPatch(sh, -0.02);
  };
  m.customProgramCacheKey = () => "wi-deadleaf";
  return m;
}
function capMaterial(color: string) {
  const c = new THREE.Color(color);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.55, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vCU; varying vec3 vCP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCU = uv; vCP = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vCU; varying vec3 vCP;\n${NOISE_GLSL}`)
      .replace("#include <map_fragment>", `
        float rr = length(vCP.xz);
        vec3 paint = vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)});
        float ring = smoothstep(2.4, 2.5, rr) * (1.0 - smoothstep(2.9, 3.0, rr)) * step(1.9, vCP.y);
        vec3 col = mix(paint, vec3(0.85, 0.82, 0.75), ring);
        col = gl_FrontFacing ? col : vec3(0.62, 0.62, 0.6);                         // bare tin inside
        float scuff = smoothstep(0.35, 0.8, wiNoise(vCP.xz * 1.7 + vCP.y)) * 0.6 + smoothstep(0.7, 1.0, vCU.y) * 0.5;
        col = mix(col, vec3(0.55, 0.53, 0.5), clamp(scuff, 0.0, 1.0) * 0.6);
        float rust = smoothstep(0.55, 0.8, wiNoise(vCP.xz * 0.9 + 4.0)) * smoothstep(0.6, 1.0, vCU.y);
        col = mix(col, vec3(0.35, 0.16, 0.06), rust * 0.8);
        diffuseColor.rgb *= col;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.32, 0.75, smoothstep(0.55, 0.8, wiNoise(vCP.xz * 0.9 + 4.0)));")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = gl_FrontFacing ? 0.45 : 0.9;");
    worldPatch(sh, 0.0);
  };
  m.customProgramCacheKey = () => `wi-cap-${color}`;
  return m;
}
function coinMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: "#c8a050", roughness: 0.35, metalness: 1.0, envMapIntensity: 1.2 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vKP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvKP = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vKP;\n${NOISE_GLSL}`)
      .replace("#include <map_fragment>", `
        float rr = length(vKP.xz), an = atan(vKP.z, vKP.x);
        float relief = smoothstep(0.3, 0.7, wiNoise(vKP.xz * 1.3)) * (1.0 - smoothstep(2.6, 2.8, rr));     // worn head
        float letters = step(2.85, rr) * step(rr, 3.25) * step(0.5, fract(an * 9.0)) * step(0.4, fract(an * 27.0));
        float h = relief * 0.6 + letters * 0.5;
        float tarnish = smoothstep(0.2, 0.8, wiFbm(vKP.xz * 0.8 + 3.0));
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.55, 0.42, 0.3), tarnish * 0.55) * (0.9 + 0.2 * h);
        float wiH = h;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(wiH), hy = dFdy(wiH);
          vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2) * 0.06); }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.28, 0.6, smoothstep(0.2, 0.8, wiFbm(vKP.xz * 0.8 + 3.0)));");
    worldPatch(sh, 0.0);
  };
  m.customProgramCacheKey = () => "wi-coin";
  return m;
}
function seedMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSP = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vSP;\n${NOISE_GLSL}`)
      .replace("#include <map_fragment>", `
        float a = atan(vSP.y - 0.5, vSP.x);
        float stripe = smoothstep(0.35, 0.6, sin(a * 7.0 + wiNoise(vSP.xz * 2.0) * 1.5) * 0.5 + 0.5);
        vec3 col = mix(vec3(0.03, 0.03, 0.03), vec3(0.75, 0.73, 0.68), stripe * (0.6 + 0.4 * wiNoise(vSP.xz * 4.0 + 2.0)));
        diffuseColor.rgb *= col;`);
    worldPatch(sh, -0.02);
  };
  m.customProgramCacheKey = () => "wi-seed";
  return m;
}
function crumbMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRP; varying vec3 vRN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRP = position; vRN = normal;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vRP; varying vec3 vRN;\n${NOISE_GLSL}`)
      .replace("#include <map_fragment>", `
        float pore = smoothstep(0.35, 0.7, wiNoise(vRP.xy * 6.0) * 0.5 + wiNoise(vRP.yz * 6.0 + 3.0) * 0.5);
        float crust = smoothstep(0.2, 0.7, vRN.y + 0.3 * wiNoise(vRP.xz * 2.0));
        vec3 col = mix(vec3(0.78, 0.66, 0.44), vec3(0.5, 0.27, 0.08), crust) * (1.0 - 0.45 * pore);
        diffuseColor.rgb *= col;
        float wiH = -pore;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(wiH), hy = dFdy(wiH);
          vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2) * 0.03); }`);
    worldPatch(sh, 0.02);
  };
  m.customProgramCacheKey = () => "wi-crumb";
  return m;
}

// ---------------------------------------------------------------- placement
/** a natural scatter of litter around a spot (leaves, crumbs, seeds; optional cap / coin at given offsets) */
export function litterAround(center: V3, radius: number, seed = 1, o: { leaves?: number; seeds?: number; crumbs?: number; cap?: [number, number]; coin?: [number, number]; keep?: [number, number, number][] } = {}): LitterItem[] {
  const r = rng(seed), out: LitterItem[] = [];
  const free = (x: number, z: number, m = 0) => (o.keep ?? []).every(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) > kr + m);
  const spot = () => { const a = r() * 6.283, d = Math.sqrt(r()) * radius; return [center[0] + Math.cos(a) * d, center[2] + Math.sin(a) * d]; };
  for (let i = 0; i < (o.leaves ?? 3); i++) { const [x, z] = spot(); if (free(x, z, 10)) out.push({ kind: "leaf", x, z, yaw: r() * 6.28, scale: 0.75 + r() * 0.5, tint: ["#ffffff", "#ffd8a0", "#e0c080", "#b0a080"][i % 4] }); }
  for (let i = 0; i < (o.seeds ?? 4); i++) { const [x, z] = spot(); if (free(x, z, 2)) out.push({ kind: "seed", x, z, yaw: r() * 6.28, scale: 0.85 + r() * 0.3 }); }
  for (let i = 0; i < (o.crumbs ?? 30); i++) { const [x, z] = spot(); if (free(x, z, 0.5)) out.push({ kind: "crumb", x, z, yaw: r() * 6.28, scale: 0.35 + Math.pow(r(), 2) * 0.7 }); }
  if (o.cap) out.push({ kind: "cap", x: o.cap[0], z: o.cap[1], yaw: 0.6, flip: true });
  if (o.coin) out.push({ kind: "coin", x: o.coin[0], z: o.coin[1], yaw: 1.2 });
  return out;
}

export const Litter: React.FC<{ items: LitterItem[]; capColor?: string }> = ({ items, capColor = "#b8231c" }) => {
  const objs = useMemo(() => {
    const out: THREE.Object3D[] = [];
    const lm = deadLeafMaterial(), sm = seedMaterial(), cm = crumbMaterial();
    const crumbs: THREE.Matrix4[] = [], seeds: THREE.Matrix4[] = [], r = rng(11);
    for (const it of items) {
      const s = it.scale ?? 1, yaw = it.yaw ?? 0;
      // rest on the highest support under the footprint (a coin never sinks into a crack)
      const rr = it.kind === "cap" ? 4.6 * s : it.kind === "coin" ? 3.8 * s : it.kind === "leaf" ? 6 * s : 0;
      let y = yardHeight(it.x, it.z);
      if (rr > 0) for (let a = 0; a < 8; a++) y = Math.max(y, yardHeight(it.x + Math.cos(a * 0.785) * rr, it.z + Math.sin(a * 0.785) * rr));
      y += it.lift ?? 0;
      if (it.kind === "crumb") { crumbs.push(mat4([it.x, y + 0.25 * s, it.z], [r() * 6, yaw, r() * 6], [s * 0.5, s * 0.38, s * 0.45])); continue; }
      if (it.kind === "seed") { seeds.push(mat4([it.x, y - 0.1, it.z], [0, yaw, (r() - 0.5) * 0.5], s)); continue; }
      if (it.kind === "leaf") {
        const g = leafGeo(Math.floor(r() * 4) + 1), grp = new THREE.Group();
        const mat = it.tint && it.tint !== "#ffffff" ? lm.clone() : lm;
        if (mat !== lm) { mat.color.set(it.tint!); mat.onBeforeCompile = lm.onBeforeCompile; mat.customProgramCacheKey = lm.customProgramCacheKey; }
        grp.add(mesh(g.leaf, mat), mesh(g.stem, mat));
        grp.position.set(it.x, y - 0.25, it.z); grp.rotation.set(0, yaw, 0); grp.scale.setScalar(s);
        out.push(grp); continue;
      }
      if (it.kind === "cap") {
        const m = mesh(capGeo(), capMaterial(capColor));
        if (it.flip) { m.rotation.set(Math.PI, yaw, 0.04); m.position.set(it.x, y + 2.25 * s, it.z); } else { m.rotation.set(0.03, yaw, 0); m.position.set(it.x, y - 0.05, it.z); }
        m.scale.setScalar(s); out.push(m); continue;
      }
      if (it.kind === "coin") { const m = mesh(coinGeo(), coinMaterial()); m.position.set(it.x, y - 0.05, it.z); m.rotation.set(0.02, yaw, 0.03); m.scale.setScalar(s); out.push(m); }
    }
    if (crumbs.length) out.push(instanced(rockGeo(71, { detail: 2, rough: 0.35, facets: 3 }), cm, crumbs, crumbs.map(() => jitter("#ffffff", r, 0.02, 0.05, 0.08))));
    if (seeds.length) out.push(instanced(seedGeo(), sm, seeds));
    return out;
  }, [JSON.stringify(items), capColor]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</>;
};
