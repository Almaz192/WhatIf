// v2: RAIN at ant scale (replaces the antlion pit in the video). A raindrop (2-5 mm) is a 0.7-1.8 AU glassy blob,
// half the hero's height; filmed like high-speed macro it falls slowly and heavily (default 0.9 AU per frame, ~1/100
// of real speed), lands with a crown splash (a thin water sheet with spiky rim) that throws droplets out on arcs,
// and in a puddle also shoots a little central jet and sends ripples across the water. Puddles fill up in the yard's
// basins (scale.ts RAIN.puddles); the ground darkens and turns glossy (util WIND.uWet).
// Deterministic: every drop is an event (spawn frame, place, size) hashed from the frame number, so any frame renders
// alone. Everything is written during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../engine/context";
import { waterMaterial } from "./grass";
import { RAIN } from "./scale";
import { yardHeight } from "./terrain";
import { worldPatch } from "./thermal";
import { clamp, instanced, mesh, NOISE_GLSL, V3 } from "./util";

export type RainProps = {
  center: V3;               // middle of the rain patch (the hero)
  radius?: number;          // drops land within this radius (default 26 AU)
  intensity?: number;       // 0..1: drops per frame = 2.2 x intensity (default 0.6)
  f0?: number;              // first frame drops start falling (default 0: already raining)
  fall?: number;            // fall speed, AU per frame (default 0.9: heavy, slow-motion macro)
  height?: number;          // drops appear this high above the ground (default 44)
  fill?: number;            // puddle fill 0..1 (default: grows with the rain, 0 -> 1 over 300 frames)
  seed?: number;
  avoid?: [number, number, number][];   // [x, z, r]: no impacts here (keep the hero dry if wanted)
};
const FS = 26;              // splash frames
const h1 = (a: number, b: number) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

type Drop = { n: number; x: number; z: number; r: number; g: number; puddle: number };
/** drop events spawned at frame n */
function dropsAt(n: number, o: Required<Pick<RainProps, "center" | "radius" | "intensity" | "seed">> & { avoid: [number, number, number][] }): Drop[] {
  const rate = 2.2 * o.intensity, k = Math.floor(rate) + (h1(n, o.seed) < rate - Math.floor(rate) ? 1 : 0), out: Drop[] = [];
  for (let i = 0; i < k; i++) {
    const a = h1(n * 3.1 + i, o.seed + 1) * Math.PI * 2, d = Math.sqrt(h1(n * 1.7 + i * 5.3, o.seed + 2)) * o.radius;
    const x = o.center[0] + Math.cos(a) * d, z = o.center[2] + Math.sin(a) * d;
    if (o.avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
    const r = 0.35 + Math.pow(h1(n + i * 9.1, o.seed + 3), 1.6) * 0.55;
    const pi = RAIN.puddles.findIndex(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr * 0.8);
    out.push({ n, x, z, r, g: yardHeight(x, z), puddle: pi });
  }
  return out;
}

// ---------------------------------------------------------------- geometry
/** the crown: an open, flaring water sheet with a spiky rim (unit radius, unit height) */
function crownGeo() {
  const N = 96, rows = 10, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= N; i++) {
    const t = j / rows, a = (i / N) * Math.PI * 2;
    const spike = t > 0.7 ? Math.pow(Math.max(0, Math.cos(a * 7 + Math.sin(a * 3) * 0.6)), 2) * 0.24 * (t - 0.7) / 0.3 : 0;
    const r = 1 + 0.38 * t * t + 0.03 * Math.sin(a * 11) * t, y = t + spike;
    pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** a falling drop: oblate, flattened underneath (unit radius) */
function dropGeo() {
  const g = new THREE.SphereGeometry(1, 28, 18), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y < 0 ? y * 0.72 : y * 0.95); p.setX(i, p.getX(i) * 1.06); p.setZ(i, p.getZ(i) * 1.06); }
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- puddle water (ripples from impacts)
const MAXI = 24;
function puddleMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: "#2a241c", roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.85, envMapIntensity: 0.9 });
  const U = { uImp: { value: Array.from({ length: MAXI }, () => new THREE.Vector4(0, 0, -1e3, 0)) }, uT: { value: 0 } };
  m.userData.u = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPW;").replace("#include <project_vertex>", "#include <project_vertex>\nvPW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vPW; uniform vec4 uImp[${MAXI}]; uniform float uT;\n${NOISE_GLSL}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          vec2 grad = vec2(0.0);
          for (int i = 0; i < ${MAXI}; i++) {
            vec4 im = uImp[i];
            float age = uT - im.z;
            if (age < 0.0 || age > 70.0) continue;
            vec2 d = vPW.xz - im.xy; float r = length(d) + 1e-4;
            float front = age * 0.11;                                    // ring speed (AU / frame)
            float w = exp(-pow((r - front) / 0.35, 2.0)) * exp(-age / 28.0) * im.w;
            grad += d / r * w * cos((r - front) * 9.0) * 2.4;
          }
          vec3 nW = normalize(vec3(-grad.x, 1.0, -grad.y));
          normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
        }`);
    worldPatch(sh, -0.05);
  };
  m.customProgramCacheKey = () => "wi-puddle";
  return m;
}

export const Rain: React.FC<RainProps> = (p) => {
  const st = useStage();
  const f = st.f;
  const o = { center: p.center, radius: p.radius ?? 26, intensity: p.intensity ?? 0.6, seed: p.seed ?? 5, avoid: p.avoid ?? [] };
  const fall = p.fall ?? 0.9, H = p.height ?? 44, f0 = p.f0 ?? -10000;
  const fallN = Math.ceil(H / fall);
  const fill = p.fill ?? clamp((f - Math.max(f0, 0)) / 300 + 0.25);
  const parts = useMemo(() => {
    const MAXD = 220, MAXS = 140;
    const dm = waterMaterial(1.2), sm = waterMaterial(0.4);
    const cm = waterMaterial(0.12); (cm as THREE.MeshPhysicalMaterial).roughness = 0.22; (cm as THREE.MeshPhysicalMaterial).transmission = 0.82; (cm as THREE.MeshPhysicalMaterial).color.set("#f4f8f8");
    const drops = instanced(dropGeo(), dm, Array.from({ length: MAXD }, () => new THREE.Matrix4()), undefined, [false, false]);
    const crowns = instanced(crownGeo(), cm, Array.from({ length: MAXS }, () => new THREE.Matrix4()), undefined, [false, false]);
    const spray = instanced(new THREE.SphereGeometry(1, 12, 8), sm, Array.from({ length: MAXS * 12 }, () => new THREE.Matrix4()), undefined, [false, false]);
    const jets = instanced(new THREE.SphereGeometry(1, 16, 12), sm, Array.from({ length: MAXS }, () => new THREE.Matrix4()), undefined, [false, false]);
    (cm as THREE.MeshPhysicalMaterial).side = THREE.DoubleSide;
    const pm = puddleMaterial();
    const pools = RAIN.puddles.map(([x, z, r]) => { const g = new THREE.CircleGeometry(r * 1.35, 72); g.rotateX(-Math.PI / 2); const me = mesh(g, pm, [false, true]); me.position.set(x, 0, z); return me; });
    return { drops, crowns, spray, jets, pm, pools, MAXD, MAXS };
  }, []);
  // events alive this frame
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  let nd = 0, ns = 0, nsp = 0, nj = 0;
  const imps: THREE.Vector4[] = [];
  for (let n = Math.max(f0, f - fallN - FS - 70); n <= f; n++) {
    for (const d of dropsAt(n, o)) {
      const t = f - n;
      const tFall = H / fall;
      if (t < tFall) {
        if (nd >= parts.MAXD) continue;
        const y = d.g + H - fall * t * (0.8 + 0.2 * t / tFall);
        if (y < d.g + d.r * 0.7) continue;
        P.set(d.x, y, d.z); S.set(d.r, d.r * 1.08, d.r);
        parts.drops.setMatrixAt(nd++, M.compose(P, Q.identity(), S));
        continue;
      }
      const s = t - tFall;
      const wl = d.puddle >= 0 ? waterLevel(d.puddle, fill) : d.g;
      if (d.puddle >= 0 && s < 70 && imps.length < MAXI) imps.push(new THREE.Vector4(d.x, d.z, n + tFall, clamp(d.r * 1.4)));
      if (s >= FS) continue;
      const u = s / FS, base = Math.max(d.g, wl) - 0.02;
      if (ns < parts.MAXS) {
        const R = d.r * (0.9 + 1.7 * (1 - Math.pow(1 - u, 2))), Hc = d.r * (d.puddle >= 0 ? 1.5 : 1.05) * Math.sin(Math.PI * Math.min(1, Math.pow(u, 0.7)));
        P.set(d.x, base, d.z); S.set(R, Math.max(1e-3, Hc), R);
        parts.crowns.setMatrixAt(ns++, M.compose(P, Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), d.n * 1.7), S));
      }
      // spray: droplets thrown from the rim on ballistic arcs
      for (let k = 0; k < 10 && nsp < parts.MAXS * 12; k++) {
        const a = h1(d.n + k, 31) * Math.PI * 2, vh = (0.1 + h1(d.n, k + 7) * 0.16) * d.r * 1.6, vv = (0.12 + h1(k, d.n + 3) * 0.2) * d.r * 1.6;
        const tt = s + 2, y = base + d.r * 0.8 + vv * tt - 0.006 * tt * tt;
        if (y < base) continue;
        const rr = d.r * (1.1 + 0.4 * u) + vh * tt, sz = d.r * (0.09 + 0.08 * h1(k, d.n));
        P.set(d.x + Math.cos(a) * rr, y, d.z + Math.sin(a) * rr); S.setScalar(sz);
        parts.spray.setMatrixAt(nsp++, M.compose(P, Q.identity(), S));
      }
      // central jet in puddles
      if (d.puddle >= 0 && nj < parts.MAXS && u > 0.3) {
        const v = (u - 0.3) / 0.7, jh = d.r * 2.6 * Math.sin(Math.PI * v);
        P.set(d.x, base + jh * 0.5, d.z); S.set(d.r * 0.22, Math.max(1e-3, jh * 0.55), d.r * 0.22);
        parts.jets.setMatrixAt(nj++, M.compose(P, Q.identity(), S));
      }
    }
  }
  for (let i = nd; i < parts.MAXD; i++) parts.drops.setMatrixAt(i, Z);
  for (let i = ns; i < parts.MAXS; i++) parts.crowns.setMatrixAt(i, Z);
  for (let i = nsp; i < parts.MAXS * 12; i++) parts.spray.setMatrixAt(i, Z);
  for (let i = nj; i < parts.MAXS; i++) parts.jets.setMatrixAt(i, Z);
  for (const m of [parts.drops, parts.crowns, parts.spray, parts.jets]) m.instanceMatrix.needsUpdate = true;
  // puddles
  const U = parts.pm.userData.u as { uImp: { value: THREE.Vector4[] }; uT: { value: number } };
  U.uT.value = f;
  U.uImp.value.forEach((v, i) => (i < imps.length ? v.copy(imps[i]) : v.set(0, 0, -1e3, 0)));
  parts.pools.forEach((pl, i) => { pl.position.y = waterLevel(i, fill); pl.visible = fill > 0.02; });
  return (
    <>
      <primitive object={parts.drops} dispose={null} />
      <primitive object={parts.crowns} dispose={null} />
      <primitive object={parts.spray} dispose={null} />
      <primitive object={parts.jets} dispose={null} />
      {parts.pools.map((pl, i) => <primitive key={i} object={pl} dispose={null} />)}
    </>
  );
};
/** water surface height of puddle i at fill 0..1 */
export function waterLevel(i: number, fill: number) {
  const [x, z, , d] = RAIN.puddles[i];
  return yardHeight(x, z) + 1.6 * d * clamp(fill) * 0.9;
}
