// Zone 3 (soft green): the lawn at ant scale. Grass blades 20-60 AU tall (7-17 cm) grow in tufts like trees, V-folded
// ribbons with parallel veins, waxy sheen and a backlit glow (translucency); dew beads sit on them; a broad leaf lies
// at the grass base with one big dew drop (refractive, a speck of dust inside, caustic on the leaf, and a `pull`
// deformation for "water sticks like glue" when the hero touches it). Blades sway in the shared wind (util WIND).
// The same blade geometry / material makes the pass-through occluders (<PassBlade>, wipes.tsx).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { untone } from "../engine/tone";
import { useStage } from "../engine/context";
import { moodOf, MoodArg } from "./moods";
import { rockGeo } from "./rocks";
import { YARD, ZONES } from "./scale";
import { yardHeight } from "./terrain";
import { worldPatch } from "./thermal";
import { clamp, instanced, jitter, mat4, memo, mesh, noInk, NOISE_GLSL, rng, V3, WIND } from "./util";

// ---------------------------------------------------------------- blade geometry
/** one blade (base at the origin, grows +y, bends toward -z), V-folded, uv.x across, uv.y along */
export function bladeGeo(H: number, W: number, lean: number, twist: number, seed = 0) {
  return memo(`wi-blade:${H}:${W}:${lean}:${twist}:${seed}`, () => {
    const N = 18, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    const r = rng(seed), wob = (r() - 0.5) * 0.12;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const w = W * Math.pow(Math.min(1, (1 - t) * 3.2), 0.7) * (1 - 0.12 * t);
      const y = H * t * (1 - 0.18 * lean * t), z = -lean * H * 0.55 * t * t, x = wob * H * t * t;
      const a = twist * t, ca = Math.cos(a), sa = Math.sin(a), fold = 0.2 * w;
      for (const [u, k] of [[0, -1], [0.5, 0], [1, 1]] as const) {
        const lx = k * w * 0.5, lz = Math.abs(k) * fold;           // edges forward (V toward +z)
        pos.push(x + lx * ca - lz * sa, y, z + lx * sa + lz * ca);
        uv.push(u, t);
      }
    }
    for (let i = 0; i < N; i++) {
      const a = i * 3, b = (i + 1) * 3;
      idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.userData.H = H;
    return g;
  });
}
const VARIANTS: [number, number, number, number][] = [
  [26, 1.1, 0.35, 0.6], [34, 1.25, 0.5, -0.8], [42, 1.3, 0.3, 1.1], [50, 1.4, 0.65, -0.4],
  [58, 1.5, 0.45, 0.9], [30, 0.95, 0.85, -1.2], [46, 1.2, 0.95, 0.5], [38, 1.35, 0.2, -0.6],
];

// ---------------------------------------------------------------- materials
export type LeafLight = { uSunView: THREE.IUniform<THREE.Vector3>; uSunCol: THREE.IUniform<THREE.Color>; uTrans: THREE.IUniform<number> };
/** write the sun into a leafy material's uniforms (view space; during render) */
export function setLeafLight(m: THREE.Material, mood: MoodArg, cam: THREE.Camera, trans = 1) {
  const u = m.userData.leaf as LeafLight | undefined;
  if (!u) return;
  const md = moodOf(mood);
  u.uSunView.value.set(...md.sunDir).transformDirection(cam.matrixWorldInverse);
  u.uSunCol.value.set(md.sunCol).multiplyScalar(md.sunI * 0.5);
  u.uTrans.value = trans;
}
const BUMP_GLSL = /* glsl */ `
vec3 wiBump(vec3 n, float h, float k) {
  vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
  float hx = dFdx(h), hy = dFdy(h);
  vec3 r1 = cross(dpy, n), r2 = cross(n, dpx);
  float det = dot(dpx, r1);
  vec3 grad = sign(det) * (hx * r1 + hy * r2);
  return normalize(abs(det) * n - grad * k);
}`;
/** grass blade material: colour along the blade, veins, wax, translucency, wind sway (instanced) */
export function grassMaterial(o: { base?: string; mid?: string; tip?: string; sway?: number; key?: string } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0, side: THREE.DoubleSide });
  const leaf: LeafLight = { uSunView: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uTrans: { value: 1 } };
  m.userData.leaf = leaf;
  const C = (h: string) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, leaf, { uTime: WIND.uTime, uWind: WIND.uWind, uWindDir: WIND.uWindDir });
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime, uWind; uniform vec2 uWindDir; varying vec2 vBUv;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vBUv = uv;
        {
          #ifdef USE_INSTANCING
            vec3 iP = instanceMatrix[3].xyz;
          #else
            vec3 iP = modelMatrix[3].xyz;
          #endif
          float ph = dot(iP.xz, vec2(0.13, 0.071));
          float s = ${(o.sway ?? 1).toFixed(3)} * uWind * 0.0009 * position.y * position.y;
          transformed.xz += uWindDir * s * (sin(uTime * 1.5 + ph) + 0.35 * sin(uTime * 3.7 + ph * 2.3));
        }`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vBUv; uniform vec3 uSunView; uniform vec3 uSunCol; uniform float uTrans;\n${BUMP_GLSL}`)
      .replace("#include <map_fragment>", `
        float t = vBUv.y, u = vBUv.x;
        vec3 col = mix(${C(o.base ?? "#a9b260")}, ${C(o.mid ?? "#3f7226")}, smoothstep(0.0, 0.28, t));
        col = mix(col, ${C(o.tip ?? "#5f8a2e")}, smoothstep(0.7, 1.0, t));
        float veins = 0.5 + 0.5 * cos(u * 6.2832 * 11.0);
        float rib = 1.0 - smoothstep(0.0, 0.05, abs(u - 0.5));
        col *= 0.9 + 0.1 * veins;
        col = mix(col, col * 1.25 + 0.02, rib * 0.6);
        col *= 0.92 + 0.08 * sin(t * 140.0 + u * 7.0);
        diffuseColor.rgb *= col;
        float wiH = veins * 0.6 + rib;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        normal = wiBump(normal, wiH, 0.0035);`)
      .replace("#include <opaque_fragment>", `
        {
          vec3 V = normalize(vViewPosition);
          float back = max(0.0, -dot(normal, uSunView));
          float thru = pow(max(dot(-V, uSunView), 0.0), 4.0);
          outgoingLight += diffuseColor.rgb * uSunCol * uTrans * (0.4 * back + 1.1 * thru * (0.3 + back)) * vec3(0.8, 1.05, 0.45);
        }
        #include <opaque_fragment>`);
    worldPatch(sh);
  };
  m.customProgramCacheKey = () => `wi-grass-${o.key ?? "std"}-${o.sway ?? 1}`;
  return m;
}

// ---------------------------------------------------------------- lawn layout
export type LawnOpts = {
  center: V3; radius: number; seed?: number;
  spacing?: number;                     // tuft spacing (AU, default 4.2)
  keep?: [number, number, number][];    // [x, z, r] clearings (the hero's path, the dew leaf)
  scale?: number;                       // blade size multiplier (default 1)
};
type Blade = { v: number; m: THREE.Matrix4; c: THREE.Color; s: number };
export function lawnLayout(o: LawnOpts) {
  return memo(`wi-lawn:${JSON.stringify(o)}`, () => {
    const r = rng(o.seed ?? 9), sp = o.spacing ?? 4.2, R = o.radius, blades: Blade[] = [];
    for (let gx = -R; gx <= R; gx += sp) for (let gz = -R; gz <= R; gz += sp) {
      const x = o.center[0] + gx + (r() - 0.5) * sp * 0.9, z = o.center[2] + gz + (r() - 0.5) * sp * 0.9;
      const d = Math.hypot(x - o.center[0], z - o.center[2]);
      if (d > R * (0.9 + 0.1 * r())) continue;
      if (x < YARD.lawnX - 40) continue;
      let blocked = false;
      for (const [kx, kz, kr] of o.keep ?? []) if (Math.hypot(x - kx, z - kz) < kr) blocked = true;
      if (blocked) continue;
      const n = 3 + Math.floor(r() * 4), y = yardHeight(x, z) - 0.3, yaw0 = r() * Math.PI * 2;
      const dry = r() < 0.08;
      for (let i = 0; i < n; i++) {
        const v = Math.floor(r() * VARIANTS.length), s = (0.75 + r() * 0.5) * (o.scale ?? 1);
        const yaw = yaw0 + (i / n) * Math.PI * 2 + (r() - 0.5) * 0.8;
        const m = mat4([x + (r() - 0.5) * 0.8, y, z + (r() - 0.5) * 0.8], [(r() - 0.5) * 0.25, yaw, (r() - 0.5) * 0.2], s);
        const c = dry && i === 0 ? jitter("#d8c890", r, 0.02, 0.1, 0.06) : jitter("#ffffff", r, 0.03, 0.0, 0.08);
        blades.push({ v, m, c, s });
      }
    }
    return blades;
  });
}

// ---------------------------------------------------------------- dew beads on blades
type Bead = { m: THREE.Matrix4; sway: [number, number] };
function beadLayout(blades: Blade[], seed: number, frac: number) {
  const r = rng(seed), out: Bead[] = [], p = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Vector3();
  for (const b of blades) {
    if (r() > frac) continue;
    const g = bladeGeo(...VARIANTS[b.v], b.v), P = g.attributes.position, N = g.attributes.normal, rows = P.count / 3;
    const k = 1 + Math.floor(r() * 4);
    for (let j = 0; j < k; j++) {
      const row = Math.floor((0.15 + r() * 0.7) * (rows - 1)), col = r() < 0.6 ? 1 : r() < 0.5 ? 0 : 2, vi = row * 3 + col;
      p.fromBufferAttribute(P, vi); n.fromBufferAttribute(N, vi);
      const rad = 0.1 + Math.pow(r(), 2) * 0.42;
      const yl = p.y;
      p.addScaledVector(n, rad * 0.55 * (r() < 0.5 ? 1 : -1) / b.s);
      q.copy(p).applyMatrix4(b.m);
      const ph = b.m.elements[12] * 0.13 + b.m.elements[14] * 0.071;
      out.push({ m: mat4([q.x, q.y, q.z], [0, r() * 6, 0], [rad, rad * 0.92, rad]), sway: [ph, 0.0009 * yl * yl * b.s] });
    }
  }
  return out;
}
/** water material: refractive (transmission), clear, a hint of green-blue in thickness */
export function waterMaterial(thickness = 0.8, sway = false) {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.02, transmission: 1, ior: 1.333, thickness,
    attenuationColor: new THREE.Color("#e6fff4"), attenuationDistance: 6, specularIntensity: 1, envMapIntensity: 1.3,
  });
  if (sway) m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: WIND.uTime, uWind: WIND.uWind, uWindDir: WIND.uWindDir });
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime, uWind; uniform vec2 uWindDir; attribute vec2 aSway;")
      .replace("#include <project_vertex>", `
        #ifdef USE_INSTANCING
        {
          float s = uWind * aSway.y;
          vec3 off = vec3(uWindDir.x, 0.0, uWindDir.y) * s * (sin(uTime * 1.5 + aSway.x) + 0.35 * sin(uTime * 3.7 + aSway.x * 2.3));
          transformed += inverse(mat3(instanceMatrix)) * off;
        }
        #endif
        #include <project_vertex>`);
    worldPatch(sh);
  };
  else m.onBeforeCompile = (sh) => worldPatch(sh);
  m.customProgramCacheKey = () => `wi-water-${sway ? 1 : 0}`;
  return m;
}

// ---------------------------------------------------------------- <Lawn>
export type LawnProps = LawnOpts & { mood: MoodArg; dew?: number; litter?: number };
/** grass tufts + dew beads (+ dry litter blades lying on the soil) */
export const Lawn: React.FC<LawnProps> = ({ mood, dew = 0.35, litter = 260, ...o }) => {
  const { camera } = useThree();
  const blades = lawnLayout(o);
  const parts = useMemo(() => {
    const mat = grassMaterial();
    const byV: Blade[][] = VARIANTS.map(() => []);
    blades.forEach((b) => byV[b.v].push(b));
    const meshes: THREE.Object3D[] = byV.map((bs, v) => instanced(bladeGeo(...VARIANTS[v], v), mat, bs.map((b) => b.m), bs.map((b) => b.c)));
    // dew beads
    if (dew > 0) {
      const beads = beadLayout(blades, 41, dew);
      const g = new THREE.SphereGeometry(1, 20, 14);
      const im = instanced(g, waterMaterial(0.5, true), beads.map((b) => b.m), undefined, [false, false]);
      const sw = new Float32Array(beads.length * 2);
      beads.forEach((b, i) => { sw[i * 2] = b.sway[0]; sw[i * 2 + 1] = b.sway[1]; });
      g.setAttribute("aSway", new THREE.InstancedBufferAttribute(sw, 2));
      meshes.push(im);
    }
    // dry blades lying on the soil
    if (litter > 0) {
      const r = rng(77), ms: THREE.Matrix4[] = [], cs: THREE.Color[] = [];
      const dmat = grassMaterial({ base: "#a8946a", mid: "#b8a476", tip: "#8a7652", sway: 0, key: "dry" });
      for (let i = 0; i < litter; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * o.radius, x = o.center[0] + Math.cos(a) * d, z = o.center[2] + Math.sin(a) * d;
        if ((o.keep ?? []).some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr * 0.6)) continue;
        ms.push(mat4([x, yardHeight(x, z) + 0.12, z], [Math.PI / 2 - 0.04, r() * 6.28, (r() - 0.5) * 0.4], 0.1 + r() * 0.2));
        cs.push(jitter("#ffffff", r, 0.02, 0, 0.1));
      }
      meshes.push(instanced(bladeGeo(...VARIANTS[0], 0), dmat, ms, cs));
      return { meshes, mat, dmat };
    }
    return { meshes, mat, dmat: null };
  }, [blades, dew, litter]); // eslint-disable-line react-hooks/exhaustive-deps
  setLeafLight(parts.mat, mood, camera);
  if (parts.dmat) setLeafLight(parts.dmat, mood, camera, 0.3);
  return <>{parts.meshes.map((m, i) => <primitive key={i} object={m} dispose={null} />)}</>;
};

// ---------------------------------------------------------------- the leaf and the big dew drop
/** the dew leaf (a broad leaf lying at the grass base) and its drop, in world AU */
export const DEW = {
  leafAt: [ZONES.dew[0], 0, ZONES.dew[2]] as V3,   // y snapped to the ground in leafFrame
  yaw: 0.6,               // rad
  L: 16, W: 9.5,          // leaf length / width (4.5 x 2.7 cm)
  tilt: 0.03,             // rad, tip slightly up
  dropLocal: [3.1, 6.8] as [number, number],   // drop position on the leaf (across, along from the stem end): near the +x edge, in reach from the ground
  R: 0.95,                // drop radius (1.9 AU = 5.4 mm: a big dew drop, hip-high to the hero)
};
/** height of the leaf's upper surface in leaf-local coords (x across, z along from the stem, 0..L) */
export const leafLocalY = (x: number, z: number) => {
  const t = z / DEW.L, hw = DEW.W * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t), 0.8)), 0.75) + 1e-3;
  const u = x / hw;
  return 0.25 * u * u * hw * 0.25 - 0.12 * Math.exp(-u * u * 40) + 0.35 * Math.sin(t * 9 + x) * 0.05 + 0.25 * t * t;
};
const leafBase = () => { const x = DEW.leafAt[0], z = DEW.leafAt[2]; return [x, yardHeight(x, z) + 0.12, z] as V3; };
/** leaf-local (x across, z along) -> world point on the leaf's upper surface (the hero can walk on it) */
export function leafPoint(x: number, z: number, lift = 0): V3 {
  const b = leafBase(), c = Math.cos(DEW.yaw), s = Math.sin(DEW.yaw);
  const wx = b[0] + x * c + z * s, wz = b[2] - x * s + z * c;
  const y = Math.max(b[1] + leafLocalY(x, z) + z * Math.sin(DEW.tilt), yardHeight(wx, wz) + 0.12);   // draped over the soil
  return [wx, y + lift, wz];
}
/** where the drop sits (centre) */
export const dewDropCenter = (): V3 => { const p = leafPoint(DEW.dropLocal[0], DEW.dropLocal[1]); return [p[0], p[1] + DEW.R * 0.62, p[2]]; };

function leafGeo() {
  return memo("wi-dewleaf", () => {
    const NX = 40, NZ = 64, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const t = j / NZ, z = t * DEW.L, hw = DEW.W * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.75) + 0.02, u = i / NX * 2 - 1;
      const x = u * hw;
      pos.push(x, leafPoint(x, z)[1] - leafBase()[1], z);
      uv.push(i / NX, t);
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  });
}
function leafMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.45 });
  const leaf: LeafLight = { uSunView: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uTrans: { value: 1 } };
  m.userData.leaf = leaf;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, leaf);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vLUv;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLUv = uv;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vLUv; uniform vec3 uSunView; uniform vec3 uSunCol; uniform float uTrans;\n${BUMP_GLSL}
${NOISE_GLSL}`)
      .replace("#include <map_fragment>", `
        float u = vLUv.x * 2.0 - 1.0, t = vLUv.y;
        float side = abs(u);
        float mid = 1.0 - smoothstep(0.0, 0.028, side);                           // midrib
        float lat = 1.0 - smoothstep(0.0, 0.05, abs(fract(t * 7.0 - side * 1.3) - 0.5));   // secondary veins, angled
        lat *= smoothstep(0.04, 0.12, side) * (1.0 - smoothstep(0.8, 0.97, side));
        float net = smoothstep(0.86, 0.97, 1.0 - abs(wiNoise(vec2(u * 34.0, t * 60.0))));  // tertiary network
        float mot = wiNoise(vec2(u * 7.0, t * 12.0));
        vec3 col = mix(vec3(0.035, 0.09, 0.02), vec3(0.06, 0.135, 0.028), smoothstep(0.95, 0.1, side));
        col *= 1.0 + 0.14 * mot;
        col = mix(col, vec3(0.1, 0.17, 0.045), max(mid, lat * 0.55) + net * 0.25);
        col *= 1.0 - 0.3 * smoothstep(0.86, 1.0, side);
        diffuseColor.rgb *= col;
        float wiH = -max(mid, lat * 0.7) - net * 0.4 + 0.1 * mot;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\nnormal = wiBump(normal, wiH, 0.006);`)
      .replace("#include <opaque_fragment>", `
        {
          vec3 V = normalize(vViewPosition);
          float back = max(0.0, -dot(normal, uSunView));
          float thru = pow(max(dot(-V, uSunView), 0.0), 4.0);
          outgoingLight += diffuseColor.rgb * uSunCol * uTrans * (0.5 * back + 1.4 * thru * (0.3 + back)) * vec3(0.8, 1.05, 0.45);
        }
        #include <opaque_fragment>`);
    worldPatch(sh);
  };
  m.customProgramCacheKey = () => "wi-dewleaf";
  return m;
}
const radial = (key: string, stops: [number, string][]) => memo(`wi-radial:${key}`, () => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d")!, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, c]) => gr.addColorStop(o, c));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
});

export type DewDropProps = {
  mood: MoodArg;
  pull?: { at: V3; amount: number };   // "sticks like glue": the drop reaches toward `at` (the hero's hand), 0..1
  sip?: number;                         // 0..1 a small bite taken out on the pull side (drinking)
  scale?: number;                       // drop size multiplier (default 1)
};
/** the leaf with the big dew drop (and a few small beads on it) */
export const DewLeaf: React.FC<DewDropProps> = ({ mood, pull, sip = 0, scale = 1 }) => {
  const { camera } = useThree();
  const st = useStage();
  const parts = useMemo(() => {
    const lm = leafMaterial();
    const leaf = mesh(leafGeo(), lm);
    const b = leafBase();
    leaf.position.set(...b); leaf.rotation.set(0, DEW.yaw, 0);
    const dg = new THREE.SphereGeometry(1, 72, 48);
    const base = Float32Array.from(dg.attributes.position.array as Float32Array);
    const drop = mesh(dg, waterMaterial(1.8), [false, false]);
    const speck = mesh(rockGeo(31, { detail: 2, rough: 0.35, facets: 4 }), new THREE.MeshStandardMaterial({ color: "#3a2c22", roughness: 0.9 }), [false, false]);
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: radial("ring", [[0, "#ffffff"], [0.45, "#ffffff"], [0.72, "#8a9a86"], [1, "#ffffff"]]), blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    const caus = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: radial("caus", [[0, "#ffffff"], [0.25, "rgba(255,250,220,0.8)"], [1, "rgba(255,240,200,0)"]]), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, fog: false }));
    [ring, caus].forEach((d) => { d.rotation.x = -Math.PI / 2; noInk(d); });
    // small beads on the leaf
    const r = rng(5), bm: THREE.Matrix4[] = [];
    for (let i = 0; i < 26; i++) {
      const z = 1.5 + r() * 13, hw = DEW.W * 0.42 * Math.sin(Math.PI * Math.pow(z / DEW.L, 0.8)), x = (r() * 2 - 1) * hw;
      if (Math.hypot(x - DEW.dropLocal[0], z - DEW.dropLocal[1]) < 2.4) continue;
      const rad = 0.06 + Math.pow(r(), 2) * 0.3, p = leafPoint(x, z);
      bm.push(mat4([p[0], p[1] + rad * 0.55, p[2]], [0, 0, 0], [rad, rad * 0.75, rad]));
    }
    const beads = instanced(new THREE.SphereGeometry(1, 20, 14), waterMaterial(0.4), bm, undefined, [false, false]);
    return { leaf, lm, drop, base, speck, ring, caus, beads };
  }, []);
  setLeafLight(parts.lm, mood, camera, 0.9);
  // drop shape this frame: a sessile drop (flattened, flat contact patch) + optional pull toward the hand
  const R = DEW.R * scale, c = dewDropCenter(), P = parts.drop.geometry.attributes.position as THREE.BufferAttribute, B = parts.base;
  const dir = new THREE.Vector3(), v = new THREE.Vector3();
  let reach = 0;
  if (pull && pull.amount > 0) { dir.set(pull.at[0] - c[0], pull.at[1] - c[1], pull.at[2] - c[2]); reach = Math.max(0, dir.length() / R - 1); dir.normalize(); }
  for (let i = 0; i < P.count; i++) {
    v.set(B[i * 3], B[i * 3 + 1], B[i * 3 + 2]);
    let y = v.y * 0.9;
    if (y < -0.62) y = -0.62 - (y + 0.62) * 0.05;
    v.y = y;
    if (reach > 0) {
      const w = Math.pow(Math.max(0, v.dot(dir) / v.length()), 10) * pull!.amount;
      v.addScaledVector(dir, w * Math.min(reach, 1.2) * 0.55);
    }
    if (sip > 0) { const w = Math.pow(Math.max(0, v.dot(dir)), 3) * sip; v.multiplyScalar(1 - 0.35 * w); }
    P.setXYZ(i, v.x, v.y, v.z);
  }
  P.needsUpdate = true;
  parts.drop.geometry.computeVertexNormals();
  parts.drop.position.set(...c); parts.drop.scale.setScalar(R);
  parts.speck.position.set(c[0] + 0.22 * R, c[1] - 0.05 * R, c[2] - 0.12 * R);
  parts.speck.scale.setScalar(0.065 * R); parts.speck.rotation.set(0.4, st.f * 0.002, 0.2);
  const md = moodOf(mood), sd = md.sunDir, foot: V3 = [c[0], c[1] - 0.58 * R, c[2]];
  const k = (0.6 * R) / Math.max(0.2, sd[1]);
  parts.caus.position.set(foot[0] - sd[0] * k, foot[1] + 0.03, foot[2] - sd[2] * k); parts.caus.scale.setScalar(R * 0.75);
  (parts.caus.material as THREE.MeshBasicMaterial).color.copy(untone("#fff4d8")).multiplyScalar(1.4 * md.sunI / 2.3);
  parts.ring.position.set(foot[0] - sd[0] * k * 0.9, foot[1] + 0.02, foot[2] - sd[2] * k * 0.9); parts.ring.scale.setScalar(R * 2.3);
  return (
    <>
      <primitive object={parts.leaf} dispose={null} />
      <primitive object={parts.drop} dispose={null} />
      <primitive object={parts.speck} dispose={null} />
      <primitive object={parts.ring} dispose={null} />
      <primitive object={parts.caus} dispose={null} />
      <primitive object={parts.beads} dispose={null} />
    </>
  );
};
