// Segment 2-3 (owner: shots23): the RAIN set. A local version of the world's rain (world/rain.tsx) with what this shot
// needs: scripted drops (the far first drop, the glass ball beside him, the one that knocks him over, the drum beats on
// the leaf), drops that land ON the shelter leaf (small splashes + the leaf dents under them), a fixed rain patch (the
// world's <Rain> centres on a moving target), no impacts on / right next to the hero or the lens, the big scripted
// drops ray-traced (shots23_drop.tsx), and two look fixes noted by the world agent:
//  - crowns: clear refractive water (no milky "frozen white sheet"), a thinner flaring wall with beads on its spikes
//  - puddles: the water fades out toward the shore (no bright rim where the water plane grazes the ground)
// Also: the curled dry leaf the hero shelters under (a lean-to open toward RN), weeds, litter, the ant.
// Render-safety: matrices / uniforms are written during render; geometry / materials are created in useMemo.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { MacroLights } from "../../world/lights";
import { Ground } from "../../world/ground";
import { Grit } from "../../world/rocks";
import { Litter, litterAround } from "../../world/props";
import { bladeGeo, grassMaterial, setLeafLight, waterMaterial } from "../../world/grass";
import { waterLevel } from "../../world/rain";
import { RAIN } from "../../world/scale";
import { yardHeight } from "../../world/terrain";
import { setThermal, worldPatch } from "../../world/thermal";
import { clamp, instanced, jitter, mat4, memo, mesh, NOISE_GLSL, rng, setClock, setWet, smooth, useCamRange, V3 } from "../../world/util";
import { useStage } from "../../engine/context";
import { Ant } from "../../cast";
import { pathAt } from "../../cast/bug";
import { B, CAM_R, DRUM, R, RAIN_MOOD, R_FILL, R_RATE, RE, RN, SH, ANT_PATH, ANT_SPEED, antRain, add3x, dripAt, FILMS, filmGrow, shelterPoint, shelterTop, heroRainPosX } from "./shots23_plan";
import { BgCapture, dropMaterial, ENV_RAIN, GlassDrop } from "./shots23_drop";

const FS = 26;                                   // splash frames
const h1 = (a: number, b: number) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
/** the rain patch: around the hero's spot and the leaf */
const RCEN: V3 = add3x(add3x(SH.o, RN, 5.5), RE, 0.5);
const RRAD = 21;

// ================================================================ drop events (pure: any frame renders alone)
export type Ev = { n: number; x: number; z: number; r: number; fall: number; H: number; big: number; crown: number; g: number; puddle: number; leaf: boolean; tF: number; glass: boolean; key: string };
const puddleAt = (x: number, z: number) => RAIN.puddles.findIndex(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr * 0.85);
/** the film puddle under (x, z) at frame f: [index, water level] or null */
export function filmAt(x: number, z: number, f: number): [number, number] | null {
  for (let i = 0; i < FILMS.length; i++) {
    const F = FILMS[i], g = filmGrow(i, f), d = Math.hypot(x - F.c[0], z - F.c[2]);
    if (g > 0.05 && d < F.R * g * 0.85) return [i, filmLevel(i, f, yardHeight(x, z))];
  }
  return null;
}
/** the film's water surface over ground height gy */
export const filmLevel = (i: number, f: number, gy: number) => { const F = FILMS[i], g = filmGrow(i, f); return Math.max(gy + 0.025 + 0.035 * g, F.c[1] - 0.14 + 0.32 * g); };
function makeEv(n: number, x: number, z: number, r: number, fall: number, H: number, big = 1, crown = 1, glass = false, key = ""): Ev {
  const top = shelterTop(x, z), tF = H / fall, film = top === null ? filmAt(x, z, n + tF) : null;
  const g = top ?? (film ? film[1] : yardHeight(x, z));
  return { n, x, z, r, fall, H, big, crown, g, puddle: top === null ? (film ? 100 + film[0] : puddleAt(x, z)) : -1, leaf: top !== null, tF, glass, key };
}
/** scripted drops: impact frame -> spawn frame */
const SCRIPTED: Ev[] = (() => {
  const s = (d: { at: V3; n: number; r: number; fall: number; H: number; big: number }, crown: number, key: string) => makeEv(d.n - d.H / d.fall, d.at[0], d.at[2], d.r, d.fall, d.H, d.big, crown, true, key);
  const out = [s(R.D1, 1.2, "d1"), s(R.D2, 0.62, "d2"), s(R.D3, 0.72, "d3")];
  // drum beats: big drops on the leaf right above where he sits
  DRUM.forEach((d, i) => { const p = add3x(add3x(R.SIT, RN, -0.2 + 0.5 * i), RE, 0.35 - 0.7 * i); out.push(makeEv(d - 40 / 0.9, p[0], p[2], 0.75, 0.9, 40, 1.1, 0.9, false, `drum${i}`)); });
  return out;
})();
const FALL = 0.9, HGT = 44;
/** the camera's ground point at a frame (no drops right on / next to the lens) */
const camXZ = (f: number) => CAM_R.at(Math.round(f)).pos;
/** random drops spawned at frame n (deterministic), minus the ones that would hit the hero / the lens */
function randomAt(n: number): Ev[] {
  const rate = 2.2 * R_RATE(n), k = Math.floor(rate) + (h1(n, 5) < rate - Math.floor(rate) ? 1 : 0), out: Ev[] = [];
  for (let i = 0; i < k; i++) {
    const a = h1(n * 3.1 + i, 6) * Math.PI * 2, d = Math.sqrt(h1(n * 1.7 + i * 5.3, 7)) * RRAD;
    const x = RCEN[0] + Math.cos(a) * d, z = RCEN[2] + Math.sin(a) * d;
    const r = 0.32 + Math.pow(h1(n + i * 9.1, 8), 1.6) * 0.5;
    const e = makeEv(n, x, z, r, FALL, HGT);
    const fi = n + e.tF;
    if (!e.leaf) {
      const hp = heroRainPosX(fi);
      if (Math.hypot(x - hp[0], z - hp[2]) < 2.5) continue;
    }
    const cp = camXZ(fi), cm = camXZ(n + e.tF * 0.6);
    if (Math.hypot(x - cp[0], z - cp[2]) < 1.4 || Math.hypot(x - cm[0], z - cm[2]) < 1.0) continue;
    // keep the stage clear around the scripted splashes
    if (SCRIPTED.some((s) => s.glass && Math.abs(fi - (s.n + s.tF)) < 34 && Math.hypot(x - s.x, z - s.z) < 3.2)) continue;
    out.push(e);
  }
  return out;
}
/** every event that matters at frame f (falling or splashing) */
export function rainEvents(f: number): Ev[] {
  const out: Ev[] = [];
  const n0 = Math.floor(f - HGT / FALL - FS - 72);
  for (let n = n0; n <= f; n++) out.push(...randomAt(n));
  for (const s of SCRIPTED) if (f >= s.n && f < s.n + s.tF + 72) out.push(s);
  return out;
}
/** leaf hits this frame (for the leaf dents): [x, z, impact frame, strength] */
export function leafHits(evs: Ev[], f: number): THREE.Vector4[] {
  return evs.filter((e) => e.leaf && f >= e.n + e.tF && f < e.n + e.tF + 26).slice(-10).map((e) => new THREE.Vector4(e.x, e.z, e.n + e.tF, e.r * (e.key.startsWith("drum") ? 0.5 : 0.22)));
}

// ================================================================ geometry
/** the crown: a thin flaring water wall with a spiky rim (unit radius, unit height) */
function crownGeo() {
  return memo("s23v2-crown", () => {
    const N = 96, rows = 12, pos: number[] = [], idx: number[] = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= N; i++) {
      const t = j / rows, a = (i / N) * Math.PI * 2;
      const spike = t > 0.62 ? Math.pow(Math.max(0, Math.cos(a * 8 + Math.sin(a * 3) * 0.6)), 3) * 0.34 * (t - 0.62) / 0.38 : 0;
      const r = 1 + 0.12 * t + 0.42 * t * t * t + 0.025 * Math.sin(a * 11) * t, y = t + spike;
      pos.push(Math.cos(a) * r * (1 + spike * 0.25), y, Math.sin(a) * r * (1 + spike * 0.25));
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  });
}
/** local angles of the crown's spike tips: 8a + 0.6 sin 3a = 2 pi k */
const SPIKES = Array.from({ length: 8 }, (_, k) => { let a = (k / 8) * Math.PI * 2; for (let i = 0; i < 8; i++) a -= (8 * a + 0.6 * Math.sin(3 * a) - 2 * Math.PI * k) / (8 + 1.8 * Math.cos(3 * a)); return a; });
/** a falling drop: oblate, flattened underneath (unit radius) */
function dropGeo() {
  return memo("s23v2-fdrop", () => {
    const g = new THREE.SphereGeometry(1, 28, 18), p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y < 0 ? y * 0.74 : y * 0.95); p.setX(i, p.getX(i) * 1.05); p.setZ(i, p.getZ(i) * 1.05); }
    g.computeVertexNormals();
    return g;
  });
}

// ================================================================ materials
/** clear splash water: thin, refractive, glinting (fix for the milky crowns) */
function crownMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ color: "#f4f8f8", metalness: 0, roughness: 0.06, transmission: 0.9, ior: 1.333, thickness: 0.05, specularIntensity: 1, envMapIntensity: 1.2, side: THREE.DoubleSide, attenuationColor: new THREE.Color("#e8f4f4"), attenuationDistance: 2 });
  m.onBeforeCompile = (sh) => worldPatch(sh);
  m.customProgramCacheKey = () => "s23v2-crown";
  return m;
}
const MAXI = 24;
type PuddleU = { uImp: THREE.IUniform<THREE.Vector4[]>; uT: THREE.IUniform<number>; uP: THREE.IUniform<THREE.Vector4>; uYC: THREE.IUniform<number>; uLevel: THREE.IUniform<number> };
/** puddle water: ripples from impacts, the shore fades out by the (analytic) water depth, Fresnel opacity */
function puddleMaterial(i: number) {
  const [px, pz, pr, pd] = RAIN.puddles[i];
  const m = new THREE.MeshStandardMaterial({ color: "#2a251e", roughness: 0.05, metalness: 0, transparent: true, opacity: 1, envMapIntensity: 0.75, depthWrite: false });
  const U: PuddleU = {
    uImp: { value: Array.from({ length: MAXI }, () => new THREE.Vector4(0, 0, -1e3, 0)) }, uT: { value: 0 },
    uP: { value: new THREE.Vector4(px, pz, pr, pd) }, uYC: { value: yardHeight(px, pz) }, uLevel: { value: 0 },
  };
  m.userData.u = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPW;").replace("#include <project_vertex>", "#include <project_vertex>\nvPW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vPW; uniform vec4 uImp[${MAXI}]; uniform float uT; uniform vec4 uP; uniform float uYC; uniform float uLevel;\n${NOISE_GLSL}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          vec2 grad = vec2(0.0);
          for (int i = 0; i < ${MAXI}; i++) {
            vec4 im = uImp[i];
            float age = uT - im.z;
            if (age < 0.0 || age > 70.0) continue;
            vec2 d = vPW.xz - im.xy; float r = length(d) + 1e-4;
            float front = age * 0.11;
            float w = exp(-pow((r - front) / 0.35, 2.0)) * exp(-age / 28.0) * im.w;
            grad += d / r * w * cos((r - front) * 9.0) * 2.4;
          }
          grad += 0.04 * vec2(wiNoise(vPW.xz * 3.0 + uT * 0.05), wiNoise(vPW.xz * 3.0 + 7.0 - uT * 0.04));
          vec3 nW = normalize(vec3(-grad.x, 1.0, -grad.y));
          normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
          // shore: estimated water depth over the basin (terrain.ts puddle basin profile)
          float d = length(vPW.xz - uP.xy) / uP.z;
          float bas = uP.w * 1.6 * pow(max(0.0, 1.0 - d * d / 1.69), 2.0);
          float depth = uLevel - (uYC + uP.w * 1.6 - bas);
          float shore = smoothstep(0.0, 0.22, depth) * (1.0 - smoothstep(1.05, 1.28, d));
          float fres = 0.02 + 0.98 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 5.0);
          diffuseColor.a *= shore * mix(0.62, 0.95, fres);
        }`);
    worldPatch(sh, -0.05);
  };
  m.customProgramCacheKey = () => "s23v2-puddle";
  return m;
}

type FilmU = { uImp: THREE.IUniform<THREE.Vector4[]>; uT: THREE.IUniform<number>; uC: THREE.IUniform<THREE.Vector2>; uRad: THREE.IUniform<number>; uSeed: THREE.IUniform<number> };
/** a spreading puddle: a water surface draped over the ground (flat where the water is deep, a film elsewhere), its
 *  organic shoreline grows with the rain; ripples from impacts; alpha from the real water depth (no bright rim) */
function filmMaterial(seed: number) {
  const m = new THREE.MeshStandardMaterial({ color: "#2a251e", roughness: 0.05, metalness: 0, transparent: true, opacity: 1, envMapIntensity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  const U: FilmU = { uImp: { value: Array.from({ length: MAXI }, () => new THREE.Vector4(0, 0, -1e3, 0)) }, uT: { value: 0 }, uC: { value: new THREE.Vector2() }, uRad: { value: 0 }, uSeed: { value: seed } };
  m.userData.u = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
varying vec3 vPW; attribute float aDepth; varying float vDepth;`)
      .replace("#include <project_vertex>", `#include <project_vertex>
vPW = (modelMatrix * vec4(transformed, 1.0)).xyz; vDepth = aDepth;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vPW; varying float vDepth; uniform vec4 uImp[${MAXI}]; uniform float uT; uniform vec2 uC; uniform float uRad; uniform float uSeed;
${NOISE_GLSL}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          vec2 grad = vec2(0.0);
          for (int i = 0; i < ${MAXI}; i++) {
            vec4 im = uImp[i];
            float age = uT - im.z;
            if (age < 0.0 || age > 70.0) continue;
            vec2 d = vPW.xz - im.xy; float r = length(d) + 1e-4;
            float front = age * 0.11;
            float w = exp(-pow((r - front) / 0.35, 2.0)) * exp(-age / 28.0) * im.w;
            grad += d / r * w * cos((r - front) * 9.0) * 2.4;
          }
          grad += 0.05 * vec2(wiNoise(vPW.xz * 3.0 + uT * 0.05), wiNoise(vPW.xz * 3.0 + 7.0 - uT * 0.04));
          vec3 nW = normalize(vec3(-grad.x, 1.0, -grad.y));
          normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
          vec2 o = vPW.xz - uC; float an = atan(o.y, o.x);
          float edge = uRad * (1.0 + 0.22 * wiNoise(vec2(an * 2.2 + uSeed, uSeed)) + 0.12 * wiNoise(vec2(an * 6.0, uSeed + 3.0)));
          float inside = 1.0 - smoothstep(edge * 0.82, edge, length(o));
          float fres = 0.02 + 0.98 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 5.0);
          diffuseColor.a *= inside * mix(0.4, 0.92, smoothstep(0.03, 0.12, vDepth)) * mix(0.6, 1.0, fres);
        }`);
    worldPatch(sh, -0.05);
  };
  m.customProgramCacheKey = () => "s23v2-film";
  return m;
}
const FilmPuddle: React.FC<{ i: number; imps: THREE.Vector4[] }> = ({ i, imps }) => {
  const st = useStage(), f = st.f, F = FILMS[i], g = filmGrow(i, f);
  const o = useMemo(() => {
    const N = 72, S = F.R * 1.35, geo = new THREE.PlaneGeometry(2 * S, 2 * S, N, N); geo.rotateX(-Math.PI / 2);
    const P = geo.attributes.position as THREE.BufferAttribute, gy = new Float32Array(P.count);
    for (let k = 0; k < P.count; k++) { const x = P.getX(k) + F.c[0], z = P.getZ(k) + F.c[2]; P.setX(k, x); P.setZ(k, z); gy[k] = yardHeight(x, z); }
    geo.setAttribute("aDepth", new THREE.Float32BufferAttribute(new Float32Array(P.count), 1));
    const mat = filmMaterial(i * 3.7 + 1.3), me = mesh(geo, mat, [false, true]); me.renderOrder = 1;
    return { geo, gy, mat, me };
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const P = o.geo.attributes.position as THREE.BufferAttribute, A = o.geo.attributes.aDepth as THREE.BufferAttribute;
  for (let k = 0; k < P.count; k++) { const y = filmLevel(i, f, o.gy[k]); P.setY(k, y); A.setX(k, y - o.gy[k]); }
  P.needsUpdate = true; A.needsUpdate = true; o.geo.computeBoundingSphere();
  const U = o.mat.userData.u as FilmU;
  U.uT.value = f; U.uC.value.set(F.c[0], F.c[2]); U.uRad.value = F.R * g;
  U.uImp.value.forEach((v, j) => (j < imps.length ? v.copy(imps[j]) : v.set(0, 0, -1e3, 0)));
  o.me.visible = g > 0.02;
  return <primitive object={o.me} dispose={null} />;
};

// ================================================================ <RainDrops>: falling drops, splashes, puddles
const RainDrops: React.FC<{ evs: Ev[] }> = ({ evs }) => {
  const st = useStage(), f = st.f;
  const fill = R_FILL(f);
  const parts = useMemo(() => {
    const MAXD = 420, MAXS = 220;
    const dm = waterMaterial(1.2), sm = waterMaterial(0.4), cm = crownMaterial();
    const drops = instanced(dropGeo(), dm, Array.from({ length: MAXD }, () => new THREE.Matrix4()), undefined, [false, false]);
    const crowns = instanced(crownGeo(), cm, Array.from({ length: MAXS }, () => new THREE.Matrix4()), undefined, [false, false]);
    const spray = instanced(new THREE.SphereGeometry(1, 12, 8), sm, Array.from({ length: MAXS * 18 }, () => new THREE.Matrix4()), undefined, [false, false]);
    const jets = instanced(new THREE.SphereGeometry(1, 16, 12), sm, Array.from({ length: MAXS }, () => new THREE.Matrix4()), undefined, [false, false]);
    const pms = RAIN.puddles.map((_, i) => puddleMaterial(i));
    const pools = RAIN.puddles.map(([x, z, r], i) => { const g = new THREE.CircleGeometry(r * 1.32, 96); g.rotateX(-Math.PI / 2); const me = mesh(g, pms[i], [false, true]); me.position.set(x, 0, z); me.renderOrder = 1; return me; });
    return { drops, crowns, spray, jets, pms, pools, MAXD, MAXS };
  }, []);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Z = new THREE.Matrix4().makeScale(0, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  let nd = 0, ns = 0, nsp = 0, nj = 0;
  const imps: THREE.Vector4[] = [];
  const hero = heroRainPosX(f);
  for (const d of evs) {
    const t = f - d.n;
    if (t < 0) continue;
    if (t < d.tF) {
      if (d.glass) continue;                                    // the scripted glass balls are drawn by <GlassDrop>
      const y = d.g + d.H - d.fall * t * (0.8 + 0.2 * t / d.tF);
      if (y < d.g + d.r * 0.7 || nd >= parts.MAXD) continue;
      P.set(d.x, y, d.z); S.set(d.r, d.r * 1.08, d.r);
      parts.drops.setMatrixAt(nd++, M.compose(P, Q.identity(), S));
      continue;
    }
    const s = t - d.tF;
    const wl = d.puddle >= 0 && d.puddle < 100 ? waterLevel(d.puddle, fill) : d.g;
    if (d.puddle >= 0 && s < 70 && imps.length < MAXI) imps.push(new THREE.Vector4(d.x, d.z, d.n + d.tF, clamp(d.r * 1.4 * d.big)));
    if (s >= FS * d.big) continue;
    const u = s / (FS * d.big), base = Math.max(d.g, wl) - 0.02, rr = d.r * d.big;
    if (ns < parts.MAXS) {
      const Rc = rr * d.crown * (0.7 + 1.0 * (1 - Math.pow(1 - Math.min(1, u * 1.4), 2))) * (d.leaf ? 0.8 : 1);
      const Hc = rr * (d.puddle >= 0 ? 1.45 : 1.0) * (d.leaf ? 0.55 : 1) * Math.sin(Math.PI * Math.min(1, Math.pow(u, 0.65))) * (1 - smooth(0.5, 0.82, u));
      if (Hc > 0.12 * rr) {
        P.set(d.x, base, d.z); S.set(Rc, Hc, Rc);
        parts.crowns.setMatrixAt(ns++, M.compose(P, Q.setFromAxisAngle(Y, d.n * 1.7), S));
      }
      // beads on the spikes of the rim
      if (u > 0.12 && u < 0.72 && Hc > 0.12 * rr) for (let k = 0; k < SPIKES.length && nsp < parts.MAXS * 18; k++) {
        const a = SPIKES[k] - d.n * 1.7, rt = Rc * 1.67, yt = base + Hc * 1.34 + 0.05 * rr * u * (0.5 + h1(k, d.n));
        P.set(d.x + Math.cos(a) * rt, yt, d.z + Math.sin(a) * rt); S.setScalar(rr * (0.07 + 0.03 * h1(k + 3, d.n)) * Math.sin(Math.PI * (u - 0.12) / 0.6));
        parts.spray.setMatrixAt(nsp++, M.compose(P, Q.identity(), S));
      }
    }
    // spray: droplets thrown from the rim on ballistic arcs (never through the hero)
    const nS = Math.round(10 * d.big);
    for (let k = 0; k < nS && nsp < parts.MAXS * 18; k++) {
      const a = h1(d.n + k, 31) * Math.PI * 2, vh = (0.1 + h1(d.n, k + 7) * 0.16) * rr * 1.6, vv = (0.12 + h1(k, d.n + 3) * 0.2) * rr * 1.6;
      const tt = s + 2, y = base + rr * 0.8 + vv * tt - 0.006 * tt * tt;
      if (y < base) continue;
      const rad = rr * (1.1 + 0.4 * u) * d.crown + vh * tt, sz = rr * (0.08 + 0.07 * h1(k, d.n));
      const x = d.x + Math.cos(a) * rad, z = d.z + Math.sin(a) * rad;
      if (Math.hypot(x - hero[0], z - hero[2]) < 0.42 && y < hero[1] + 1.9) continue;
      P.set(x, y, z); S.setScalar(sz);
      parts.spray.setMatrixAt(nsp++, M.compose(P, Q.identity(), S));
    }
    if (d.puddle >= 0 && nj < parts.MAXS && u > 0.3) {
      const v = (u - 0.3) / 0.7, jh = rr * 2.4 * Math.sin(Math.PI * v);
      P.set(d.x, base + jh * 0.5, d.z); S.set(rr * 0.2, Math.max(1e-3, jh * 0.55), rr * 0.2);
      parts.jets.setMatrixAt(nj++, M.compose(P, Q.identity(), S));
    }
  }
  for (let i = nd; i < parts.MAXD; i++) parts.drops.setMatrixAt(i, Z);
  for (let i = ns; i < parts.MAXS; i++) parts.crowns.setMatrixAt(i, Z);
  for (let i = nsp; i < parts.MAXS * 18; i++) parts.spray.setMatrixAt(i, Z);
  for (let i = nj; i < parts.MAXS; i++) parts.jets.setMatrixAt(i, Z);
  for (const m of [parts.drops, parts.crowns, parts.spray, parts.jets]) m.instanceMatrix.needsUpdate = true;
  parts.pms.forEach((pm, i) => {
    const U = pm.userData.u as PuddleU;
    U.uT.value = f; U.uLevel.value = waterLevel(i, fill);
    U.uImp.value.forEach((v, j) => (j < imps.length ? v.copy(imps[j]) : v.set(0, 0, -1e3, 0)));
  });
  parts.pools.forEach((pl, i) => { pl.position.y = waterLevel(i, fill); pl.visible = fill > 0.02; });
  return (
    <>
      <primitive object={parts.drops} dispose={null} />
      <primitive object={parts.crowns} dispose={null} />
      <primitive object={parts.spray} dispose={null} />
      <primitive object={parts.jets} dispose={null} />
      {parts.pools.map((pl, i) => <primitive key={i} object={pl} dispose={null} />)}
      {FILMS.map((_, i) => <FilmPuddle key={`film${i}`} i={i} imps={imps} />)}
    </>
  );
};

// ================================================================ the shelter leaf (curled dry leaf, a lean-to)
const NU = 64, NT = 120;
function shelterGeo() {
  return memo("s23v2-shelter", () => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= NT; j++) for (let i = 0; i <= NU; i++) {
      const u = (i / NU) * 2 - 1, t = j / NT;
      pos.push(...shelterPoint(u, t)); uv.push(i / NU, t);
    }
    for (let j = 0; j < NT; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  });
}
type LeafU = { uHit: THREE.IUniform<THREE.Vector4[]>; uT: THREE.IUniform<number> };
/** dead leaf (props.tsx look: brown, veined, mottled) made wet: clear-coat sheen on top, duller paler underside,
 *  plus the dents where drops hit it (vertex shader, from uHit) */
function shelterMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0, side: THREE.DoubleSide, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.6 });
  const U: LeafU = { uHit: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -1e3, 0)) }, uT: { value: 0 } };
  m.userData.u = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vLU; uniform vec4 uHit[10]; uniform float uT;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vLU = uv;
        {
          float dy = 0.0;
          for (int i = 0; i < 10; i++) {
            vec4 h = uHit[i];
            float age = uT - h.z;
            if (age < 0.0 || age > 26.0) continue;
            float d = length(position.xz - h.xy);
            dy += -h.w * exp(-d * d / 1.1) * exp(-age / 5.0) * cos(age * 0.85);
            dy += -h.w * 0.12 * exp(-age / 7.0) * sin(age * 1.3);        // the whole leaf trembles a little
          }
          transformed.y += dy * (1.0 - pow(abs(uv.x * 2.0 - 1.0), 6.0) * step(uv.x, 0.5));
        }`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vLU;\n${NOISE_GLSL}`)
      .replace("#include <map_fragment>", `
        float u = vLU.x * 2.0 - 1.0, t = vLU.y;
        float along = t * 19.0, across = u * 6.0;
        float mid = 1.0 - smoothstep(0.0, 0.12, abs(u - 0.0));
        float lat = (1.0 - smoothstep(0.0, 0.07, abs(fract(t * 7.0 - abs(u) * 0.9) - 0.5))) * smoothstep(0.06, 0.16, abs(u)) * (1.0 - smoothstep(0.85, 0.97, abs(u)));
        float net = smoothstep(0.85, 0.97, 1.0 - abs(wiNoise(vec2(u * 30.0, t * 70.0))));
        float mot = wiFbm(vec2(u * 3.0, t * 8.0) + 2.0), spot = smoothstep(0.55, 0.78, wiNoise(vec2(u * 8.0, t * 22.0) + 7.0));
        vec3 col = mix(vec3(0.17, 0.08, 0.03), vec3(0.4, 0.22, 0.07), 0.5 + 0.6 * mot);
        col = mix(col, vec3(0.07, 0.035, 0.015), spot * 0.7 + 0.3 * smoothstep(0.8, 1.0, abs(u)));
        col = mix(col, col * 1.45 + 0.02, max(mid, lat * 0.6) + net * 0.2);
        if (!gl_FrontFacing) col = col * 1.15 + vec3(0.04, 0.03, 0.02);     // the underside: paler, dry
        diffuseColor.rgb *= col;
        float wiH = max(mid, lat * 0.7) + net * 0.3;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(wiH), hy = dFdy(wiH);
          vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2) * 0.02); }`)
      .replace("#include <clearcoat_normal_fragment_maps>", `#include <clearcoat_normal_fragment_maps>
        clearcoatNormal = gl_FrontFacing ? clearcoatNormal : normal;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <lights_fragment_begin>", `
        #ifdef USE_CLEARCOAT
          material.clearcoat *= gl_FrontFacing ? 1.0 : 0.0;
        #endif
        #include <lights_fragment_begin>`);
    worldPatch(sh, -0.02);
  };
  m.customProgramCacheKey = () => "s23v2-shelter";
  return m;
}
const Shelter: React.FC<{ hits: THREE.Vector4[] }> = ({ hits }) => {
  const st = useStage();
  const o = useMemo(() => { const mat = shelterMaterial(); const me = mesh(shelterGeo(), mat); return { me, mat }; }, []);
  const U = o.mat.userData.u as LeafU;
  U.uT.value = st.f;
  U.uHit.value.forEach((v, i) => (i < hits.length ? v.copy(hits[i]) : v.set(0, 0, -1e3, 0)));
  return <primitive object={o.me} dispose={null} />;
};

// ================================================================ weeds (grass blades as trees in the mid / background)
const WEEDS: V3[] = (() => {
  const so = (n: number, e: number): V3 => { const p = add3x(add3x(SH.o, RN, n), RE, e); return [p[0], yardHeight(p[0], p[2]), p[2]]; };
  return [so(48, -9), so(52, 5), so(60, -2), so(44, 14), so(66, 11), so(55, -17), so(20, -13), so(22, 15), so(-12, -14), so(-10, 13), so(4, -16), so(6, 17), so(34, 22), so(36, -22)];
})();
const Weeds: React.FC = () => {
  const { camera } = useThree();
  const o = useMemo(() => {
    const mat = grassMaterial({ key: "s23v2-weeds", sway: 0.5, base: "#8a8a50", mid: "#3c5e24", tip: "#5a7a2c" });
    const r = rng(83), V: [number, number, number, number][] = [[34, 1.25, 0.5, -0.8], [42, 1.3, 0.3, 1.1], [26, 1.05, 0.7, 0.6], [50, 1.4, 0.65, -0.4]];
    const sets: THREE.Matrix4[][] = V.map(() => []), cols: THREE.Color[][] = V.map(() => []);
    for (const s of WEEDS) {
      const k = 3 + Math.floor(r() * 4), yaw0 = r() * 6.28;
      for (let i = 0; i < k; i++) {
        const v = Math.floor(r() * V.length), x = s[0] + (r() - 0.5) * 1.2, z = s[2] + (r() - 0.5) * 1.2;
        sets[v].push(mat4([x, yardHeight(x, z) - 0.3, z], [(r() - 0.5) * 0.25, yaw0 + (i / k) * 6.28 + (r() - 0.5) * 0.7, (r() - 0.5) * 0.25], 0.7 + r() * 0.5));
        cols[v].push(jitter("#ffffff", r, 0.03, 0.04, 0.1));
      }
    }
    const meshes = V.map((g, i) => instanced(bladeGeo(g[0], g[1], g[2], g[3], 200 + i), mat, sets[i], cols[i]));
    return { meshes, mat };
  }, []);
  setLeafLight(o.mat, RAIN_MOOD, camera, 0.4);
  return <>{o.meshes.map((m, i) => <primitive key={i} object={m} dispose={null} />)}</>;
};

// ================================================================ <RainSet>: the zone root of the rain shot
const LITTER = (() => {
  const keep: [number, number, number][] = [];
  const so = (n: number, e: number) => add3x(add3x(SH.o, RN, n), RE, e);
  for (let n = -6; n <= 12; n += 1.5) { const p = so(n, 0.4); keep.push([p[0], p[2], 2.6]); }
  const sh = so(0, 0); keep.push([sh[0], sh[2], 11.5]);
  return litterAround(RCEN, 40, 23, { leaves: 3, seeds: 4, crumbs: 26, keep });
})();
const GRIT_KEEP: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  const so = (n: number, e: number) => add3x(add3x(SH.o, RN, n), RE, e);
  for (let n = -3; n <= 11; n += 1) { const p = so(n, 0.4); out.push([p[0], p[2], 1.8]); }
  for (const d of [R.D2.at, R.D3.at, R.H0]) out.push([d[0], d[2], 2.2]);
  const a = so(5.25, 1.65); out.push([a[0], a[2], 1.6]);
  return out;
})();
export const RainSet: React.FC<{ target: V3; hide: React.RefObject<THREE.Object3D | null>[] }> = ({ target, hide }) => {
  const st = useStage(), f = st.f;
  useCamRange(0.01, 30000);
  setClock(f, 0.22);
  setThermal(0);
  setWet(0.55 + 0.45 * clamp((f - B.s2 + 40) / 160));
  const evs = rainEvents(f);
  const mats = useMemo(() => ({ d1: dropMaterial(false, "rain-d1"), d2: dropMaterial(false, "rain-d2"), d3: dropMaterial(false, "rain-d3"), drip: dropMaterial(false, "rain-drip") }), []);
  const glass = (key: "d1" | "d2" | "d3") => {
    const e = SCRIPTED.find((s) => s.key === key)!, t = f - e.n;
    if (t < 0 || t >= e.tF) return null;
    const y = e.g + e.H - e.fall * t * (0.8 + 0.2 * t / e.tF);
    return <GlassDrop key={key} mat={mats[key]} c={[e.x, y, e.z]} r={e.r} floor={e.g} mood={RAIN_MOOD} env={ENV_RAIN} />;
  };
  const ant = antRain(f), ap = pathAt(ANT_PATH, ant.s);
  return (
    <>
      <MacroLights mood={RAIN_MOOD} target={target} shadowSize={26} />
      <Ground kind="dirt" center={RCEN} />
      <Grit center={RCEN} radius={48} count={2600} kind="dirt" seed={53} sizes={[0.04, 1.1]} power={2.8} crackBoost={0} keep={GRIT_KEEP} />
      <Litter items={LITTER} />
      <Weeds />
      <Shelter hits={leafHits(evs, f)} />
      <RainDrops evs={evs} />
      {glass("d1")}{glass("d2")}{glass("d3")}
      <Drip mat={mats.drip} />
      <Ant position={[ap.p.x, yardHeight(ap.p.x, ap.p.z), ap.p.z]} rotationY={ap.yaw} t={f / 30} speed={ant.speed} antennae={ant.speed > 0.5 ? 0.6 : 0.45} />
      <BgCapture mats={[mats.d1, mats.d2, mats.d3, mats.drip]} hide={hide} />
    </>
  );
};
const Drip: React.FC<{ mat: THREE.Material }> = ({ mat }) => {
  const st = useStage(), d = dripAt(st.f);
  return <GlassDrop mat={mat} c={d.c} r={d.r} sx={1 / Math.sqrt(d.s)} sy={d.s * 0.98} mood={RAIN_MOOD} env={ENV_RAIN} visible={st.f > B.falling - 24} />;
};
