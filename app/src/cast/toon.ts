// Toon look for the 3D people in the "Retro-modern" print style (<ROOT>\Generations\saved\retro-modern\styles\retro.js):
//  - ToonMaterial: flat local colour; a narrow band of fine HALFTONE DOTS (fixed ~3.6 px screen grid at 45 deg,
//    anchored to the character) along the terminator / cast-shadow edge, then a flat low-contrast shadow tone (the fill
//    mixed toward the retro shade() colour). Dots never cover a whole limb. No gloss, no gradients.
//    The output is written as untone(colour) so the screen shows the palette after the engine's Neutral tone map; the
//    key light only tints it a little (uTint) and the look sets the brightness (uGain).
//    PLATE variant: the same fill printed again OFF-REGISTER (shifted right/down on screen, pushed back in depth, no
//    depth write, drawn before the ink): the colour spills past the ink line like old print.
//    HEAD variant: analytic hairline (hair mass + its brush line) and the painted face texture (front projection).
//  - HullMaterial: inverted-hull ink outline in warm dark brown. Width is a world size clamped to a pixel range,
//    heavier on the shadow side (the 2D brush is heavier lower-left), plus a slow wobble along the part.
//  - geometry: cached procedural shapes with seeded lumps ("slightly imperfect"), squarish (superellipse) sections for
//    the angular mid-century forms, smooth hull normals.
import * as THREE from "three";
import { UNTONE_GLSL } from "../engine";

export const INK = "#2b1e18";
export const SHADE_TO = "#4a2012";
export const PAPER = "#fdf7ea";

const NOISE_GLSL = /* glsl */ `
float wiH31(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float wiNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(wiH31(i), wiH31(i + vec3(1, 0, 0)), f.x), mix(wiH31(i + vec3(0, 1, 0)), wiH31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(wiH31(i + vec3(0, 0, 1)), wiH31(i + vec3(1, 0, 1)), f.x), mix(wiH31(i + vec3(0, 1, 1)), wiH31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;

/** hairline height (in head-direction y) as a function of the azimuth around the head (0 = front): an angular,
 *  zig-zag fringe, high over the ears, low at the nape. Shared by the shader (hair colour + brush line) and the head
 *  geometry (the hair mass bulges out a little above it). */
export const HAIR_GLSL = /* glsl */ `
float wiTri(float x) { return abs(fract(x) - 0.5) * 2.0; }
float wiHairH(float az) {
  float a = abs(az);
  float h = a < 1.35 ? mix(0.4, 0.22, smoothstep(0.45, 1.35, a)) : mix(0.22, -0.72, smoothstep(1.5, 2.6, a));
  float teeth = (1.0 - smoothstep(0.55, 0.85, a)) * 0.17 * pow(wiTri(az * 1.9 + 0.3), 1.6);
  float nape = smoothstep(2.2, 2.7, a) * 0.1 * wiTri(az * 2.6 + 0.1);
  float sb = -0.2 * exp(-pow((a - 1.22) / 0.1, 2.0));
  return h - teeth - nape + sb;
}`;
export function hairH(az: number) {
  const a = Math.abs(az), ss = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const mix = (x: number, y: number, t: number) => x + (y - x) * t;
  const tri = (x: number) => Math.abs(x - Math.floor(x) - 0.5) * 2;
  const h = a < 1.35 ? mix(0.4, 0.22, ss(0.45, 1.35, a)) : mix(0.22, -0.72, ss(1.5, 2.6, a));
  const teeth = (1 - ss(0.55, 0.85, a)) * 0.17 * tri(az * 1.9 + 0.3) ** 1.6;
  const nape = ss(2.2, 2.7, a) * 0.1 * tri(az * 2.6 + 0.1);
  const sb = -0.2 * Math.exp(-(((a - 1.22) / 0.1) ** 2));
  return h - teeth - nape + sb;
}

const TOON_VERT = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
#ifdef PLATE
uniform vec2 uRes;
uniform float uOffW;
uniform vec2 uOffPx;
uniform float uPush;
#endif
varying vec3 vN;
varying vec3 vObjP;
varying vec3 vObjN;
void main() {
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  #include <fog_vertex>
  #ifdef PLATE
    vec4 mvq = mvPosition; mvq.z -= uPush;
    gl_Position = projectionMatrix * mvq;
    float ppm = projectionMatrix[1][1] * 0.5 * uRes.y / max(gl_Position.w, 1e-4);
    float o = clamp(uOffW * ppm, uOffPx.x, uOffPx.y);
    gl_Position.xy += vec2(0.77, -0.64) * o * 2.0 / uRes * gl_Position.w;
  #endif
  vN = normalize(transformedNormal);
  vObjP = position;
  vObjN = normal;
}`;

const TOON_FRAG = /* glsl */ `
uniform vec3 uBase;
uniform vec3 uShadeC;
uniform float uGain;
uniform float uTint;
uniform float uT0;
uniform float uT1;
uniform float uRMax;
uniform float uShadeK;
uniform float uPitch;
uniform vec2 uAnchor;
uniform float uWob;
uniform float uWobF;
uniform float uSeed;
uniform float uShadowOn;
#ifdef HEAD
uniform vec3 uRad;
uniform vec3 uHair;
uniform vec3 uHairShade;
uniform float uHairOn;
uniform float uLineW;
uniform vec2 uLinePx;
uniform sampler2D uFaceA;
uniform sampler2D uFaceB;
uniform float uFaceMix;
uniform float uFaceR;
uniform float uFaceOn;
uniform float uFaceT0;
uniform float uFaceRMax;
#endif
varying vec3 vN;
varying vec3 vObjP;
varying vec3 vObjN;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${UNTONE_GLSL}
${NOISE_GLSL}
${HAIR_GLSL}
void main() {
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 L = normalize(vec3(0.45, 0.75, 0.5));
  vec3 kc = vec3(1.0);
  #if NUM_DIR_LIGHTS > 0
    L = directionalLights[0].direction;
    kc = directionalLights[0].color;
  #endif
  float x = dot(n, L) + uWob * (wiNoise(vObjP * uWobF + uSeed) - 0.5) * 2.0;
  vec3 base = uBase, shadeC = uShadeC;
  float t0 = uT0, rMax = uRMax, inkness = 0.0;
  #ifdef HEAD
    vec3 d = normalize(vObjP / uRad);
    float az = atan(d.x, d.z);
    float e = d.y - wiHairH(az);
    float ae = max(fwidth(e), 1e-5);
    float hairM = smoothstep(-ae, ae, e) * uHairOn;
    base = mix(base, uHair, hairM);
    shadeC = mix(shadeC, uHairShade, hairM);
    t0 = mix(uFaceT0, uT0, hairM);
    rMax = mix(uFaceRMax, uRMax, hairM);
    float mpp = length(fwidth(vObjP)) * 0.7071;
    float lpx = clamp(uLineW / max(mpp, 1e-6), uLinePx.x, uLinePx.y) * (0.65 + 0.7 * wiNoise(vec3(az * 7.0, d.y * 3.0, 1.7)));
    float de = abs(e - 0.5 * lpx * ae) / ae;                          // the line sits on the hair side of the edge
    float line = (1.0 - smoothstep(lpx * 0.5 - 0.7, lpx * 0.5 + 0.7, de)) * uHairOn * step(-0.66, d.y);
    if (uFaceOn > 0.5 && d.z > 0.0) {
      vec2 fuv = vObjP.xy / (2.0 * uFaceR) + 0.5;
      vec4 f = mix(texture2D(uFaceA, fuv), texture2D(uFaceB, fuv), uFaceMix);   // premultiplied alpha
      float w = smoothstep(0.05, 0.3, d.z) * (1.0 - hairM);
      base = base * (1.0 - f.a * w) + f.rgb * w;
      float lum = dot(f.rgb / max(f.a, 1e-3), vec3(0.3, 0.59, 0.11));
      inkness = w * f.a * (1.0 - smoothstep(0.012, 0.03, lum));
    }
    base = mix(base, INK_LIN, line);
    inkness = max(inkness, line);
  #endif
  // print shading (v2, owner 2026-11-30: fine and subtle): s = 0 lit .. 1 shadow side or cast shadow. A NARROW band of
  // fine fixed-size screen dots runs along the terminator / cast-shadow edge (dot radius grows with s until the dots
  // merge), beyond it a flat, low-contrast shadow tone - so dots never cover a whole limb, on every part alike.
  float sL = smoothstep(t0, uT1, -x);
  float sm = getShadowMask();
  float sC = (1.0 - smoothstep(0.2, 0.8, sm)) * uShadowOn;
  float s = max(sL, sC);
  vec2 fc = (gl_FragCoord.xy - uAnchor) / uPitch;
  vec2 q = vec2(fc.x + fc.y, fc.y - fc.x) * 0.70710678;
  float dd = length(fract(q) - 0.5) * uPitch;
  float r = rMax * uPitch * s;
  float dotM = (1.0 - smoothstep(r - 0.45, r + 0.45, dd)) * step(0.02, s);
  float flatM = smoothstep(0.8, 1.0, s);
  vec3 shadeFlat = mix(base, shadeC, uShadeK);
  vec3 col = mix(base, shadeFlat, max(dotM, flatM) * (1.0 - inkness));
  float km = max(kc.r, max(kc.g, kc.b));
  vec3 tint = km > 1e-4 ? kc / km : vec3(1.0);
  col *= mix(vec3(1.0), tint, uTint) * uGain;
  gl_FragColor = vec4(untoneNeutral(col), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

const HULL_VERT = /* glsl */ `
attribute vec3 hullN;
uniform vec2 uRes;
uniform float uW;
uniform vec2 uPx;
uniform float uWob;
uniform float uWobF;
uniform float uSeed;
uniform float uHeavy;
#include <common>
#include <fog_pars_vertex>
#include <lights_pars_begin>
${NOISE_GLSL}
void main() {
  vec3 nV = normalize(normalMatrix * hullN);
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vec4 c0 = projectionMatrix * mvPosition;
  float dz = max(-mvPosition.z, 0.05);
  vec4 c1 = projectionMatrix * vec4(mvPosition.xyz + nV * 0.01 * dz, 1.0);
  vec2 sd = (c1.xy / c1.w - c0.xy / c0.w) * uRes;
  float sl = length(sd);
  vec2 dir = sl > 1e-6 ? sd / sl : vec2(0.0);
  float ppm = projectionMatrix[1][1] * 0.5 * uRes.y / max(c0.w, 1e-4);     // pixels per metre at this depth
  float px = clamp(uW * ppm, uPx.x, uPx.y);
  px *= (1.0 - uWob) + 2.0 * uWob * wiNoise(position * uWobF + uSeed);
  vec3 L = vec3(0.45, 0.75, 0.5);
  #if NUM_DIR_LIGHTS > 0
    L = directionalLights[0].direction;
  #endif
  px *= 1.0 + uHeavy * clamp(-dot(nV, normalize(L)) * 1.3, -1.0, 1.0);
  c0.xy += dir * px * 2.0 / uRes * c0.w;
  gl_Position = c0;
  #include <fog_vertex>
}`;
const HULL_FRAG = /* glsl */ `
uniform vec3 uInk;
#include <common>
#include <fog_pars_fragment>
void main() {
  gl_FragColor = vec4(uInk, 1.0);
  #include <fog_fragment>
}`;

const lin = (hex: string) => new THREE.Color(hex);   // three converts sRGB hex to linear working space
const inkLin = lin(INK);
const INK_DEF = `vec3(${inkLin.r.toFixed(5)}, ${inkLin.g.toFixed(5)}, ${inkLin.b.toFixed(5)})`;
const hx = (c: string) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
/** sRGB mix of two hex colours (the 2D mix) */
export const mixHex = (a: string, b: string, t: number) => "#" + hx(a).map((v, i) => Math.round(v * (1 - t) + hx(b)[i] * t).toString(16).padStart(2, "0")).join("");
/** the retro halftone dot colour of a fill */
export const shadeOf = (c: string) => mixHex(c, SHADE_TO, 0.4);

export type ToonOpt = { head?: boolean; plate?: boolean };
export type ToonMat = THREE.ShaderMaterial & { isToon: true };
export function makeToon(o: ToonOpt = {}): ToonMat {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]);
  Object.assign(u, {
    uBase: { value: new THREE.Color() }, uShadeC: { value: new THREE.Color() },
    uGain: { value: 1 }, uTint: { value: 0.25 }, uT0: { value: -0.08 }, uT1: { value: 0.42 }, uRMax: { value: 0.74 }, uShadeK: { value: 0.62 },
    uPitch: { value: 7 }, uAnchor: { value: new THREE.Vector2() }, uWob: { value: 0.07 }, uWobF: { value: 9 },
    uSeed: { value: 0 }, uShadowOn: { value: 1 },
    uRad: { value: new THREE.Vector3(1, 1, 1) }, uHair: { value: new THREE.Color() }, uHairShade: { value: new THREE.Color() }, uHairOn: { value: 0 },
    uLineW: { value: 0.006 }, uLinePx: { value: new THREE.Vector2(1.2, 5) },
    uFaceA: { value: null }, uFaceB: { value: null }, uFaceMix: { value: 0 }, uFaceR: { value: 0.17 }, uFaceOn: { value: 0 },
    uFaceT0: { value: 0.3 }, uFaceRMax: { value: 0.27 },
    uRes: { value: new THREE.Vector2(1080, 1920) }, uOffW: { value: 0.014 }, uOffPx: { value: new THREE.Vector2(1.5, 7) }, uPush: { value: 0.03 },
  });
  const m = new THREE.ShaderMaterial({
    uniforms: u, vertexShader: TOON_VERT, fragmentShader: TOON_FRAG, lights: true, fog: true,
    defines: { ...(o.head ? { HEAD: "" } : {}), ...(o.plate ? { PLATE: "" } : {}), INK_LIN: INK_DEF },
  }) as ToonMat;
  if (o.plate) m.depthWrite = false;
  m.isToon = true;
  return m;
}
/** per-character halftone screen: dot pitch (px) and the screen point the grid is anchored to (moves with the person) */
export type Screen = { pitch: number; anchor: [number, number]; res: [number, number]; pxScale: number };
export type OffReg = { w: number; min: number; max: number; push: number };
export type ToonParams = { color: string; shade?: string; shadeK?: number; t0?: number; t1?: number; rMax?: number; gain?: number; tint?: number; seed?: number; wob?: number; shadow?: boolean; screen: Screen; off?: OffReg };
/** write a toon material's per-frame values */
export function setToon(m: THREE.ShaderMaterial, p: ToonParams) {
  const u = m.uniforms;
  (u.uBase.value as THREE.Color).set(p.color);
  (u.uShadeC.value as THREE.Color).set(p.shade ?? shadeOf(p.color));
  u.uT0.value = p.t0 ?? -0.08;
  u.uT1.value = p.t1 ?? 0.42;
  u.uRMax.value = p.rMax ?? 0.74;
  u.uShadeK.value = p.shadeK ?? 0.62;
  u.uGain.value = p.gain ?? 1;
  u.uTint.value = p.tint ?? 0.25;
  u.uSeed.value = p.seed ?? 0;
  u.uWob.value = p.wob ?? 0.07;
  u.uShadowOn.value = p.shadow === false ? 0 : 1;
  u.uPitch.value = p.screen.pitch;
  (u.uAnchor.value as THREE.Vector2).set(...p.screen.anchor);
  (u.uRes.value as THREE.Vector2).set(...p.screen.res);
  if (p.off) {
    u.uOffW.value = p.off.w;
    (u.uOffPx.value as THREE.Vector2).set(p.off.min * p.screen.pxScale, p.off.max * p.screen.pxScale);
    u.uPush.value = p.off.push;
  }
}

export function makeHull(): THREE.ShaderMaterial {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]);
  Object.assign(u, {
    uRes: { value: new THREE.Vector2(1080, 1920) }, uW: { value: 0.016 }, uPx: { value: new THREE.Vector2(1.6, 9) },
    uWob: { value: 0.32 }, uWobF: { value: 7 }, uSeed: { value: 0 }, uHeavy: { value: 0.42 }, uInk: { value: new THREE.Color() },
  });
  return new THREE.ShaderMaterial({ uniforms: u, vertexShader: HULL_VERT, fragmentShader: HULL_FRAG, lights: true, fog: true, side: THREE.BackSide });
}
export type HullParams = { res: [number, number]; width?: number; pxMin?: number; pxMax?: number; pxScale?: number; wob?: number; heavy?: number; seed?: number; ink?: THREE.Color };
export function setHull(m: THREE.ShaderMaterial, p: HullParams) {
  const u = m.uniforms, k = p.pxScale ?? 1;
  (u.uRes.value as THREE.Vector2).set(p.res[0], p.res[1]);
  u.uW.value = p.width ?? 0.016;
  (u.uPx.value as THREE.Vector2).set((p.pxMin ?? 1.6) * k, (p.pxMax ?? 9) * k);
  u.uWob.value = p.wob ?? 0.32;
  u.uHeavy.value = p.heavy ?? 0.42;
  u.uSeed.value = p.seed ?? 0;
  if (p.ink) (u.uInk.value as THREE.Color).copy(p.ink);
}

// ---------------------------------------------------------------- geometry
const G = new Map<string, THREE.BufferGeometry>();
export const geo = <T extends THREE.BufferGeometry>(key: string, make: () => T): T => {
  let g = G.get(key) as T | undefined;
  if (!g) { g = make(); G.set(key, g); }
  return g;
};
export const k3 = (...n: number[]) => n.map((v) => v.toFixed(4)).join(",");

/** 3D value noise in [0,1] (JS twin of wiNoise, used for lumps) */
const h31 = (x: number, y: number, z: number) => {
  let px = (x * 0.3183099 + 0.71) % 1, py = (y * 0.3183099 + 0.113) % 1, pz = (z * 0.3183099 + 0.419) % 1;
  px = (px < 0 ? px + 1 : px) * 17; py = (py < 0 ? py + 1 : py) * 17; pz = (pz < 0 ? pz + 1 : pz) * 17;
  const v = px * py * pz * (px + py + pz);
  return v - Math.floor(v);
};
export function noise3(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const L = (a: number, b: number, t: number) => a + (b - a) * t;
  return L(
    L(L(h31(ix, iy, iz), h31(ix + 1, iy, iz), fx), L(h31(ix, iy + 1, iz), h31(ix + 1, iy + 1, iz), fx), fy),
    L(L(h31(ix, iy, iz + 1), h31(ix + 1, iy, iz + 1), fx), L(h31(ix, iy + 1, iz + 1), h31(ix + 1, iy + 1, iz + 1), fx), fy), fz);
}

/** average the normals of coincident vertices (closes seams) and store them as `normal` and `hullN` */
export function smoothNormals(g: THREE.BufferGeometry, setNormal = true) {
  const p = g.attributes.position as THREE.BufferAttribute;
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.normal as THREE.BufferAttribute;
  const key = (i: number) => `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
  const acc = new Map<string, THREE.Vector3>();
  for (let i = 0; i < p.count; i++) {
    const k = key(i);
    let v = acc.get(k);
    if (!v) { v = new THREE.Vector3(); acc.set(k, v); }
    v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i);
  }
  const hull = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const v = acc.get(key(i))!.clone();
    if (v.lengthSq() < 1e-14) v.set(0, 1, 0);       // collapsed poles: never feed a zero normal to a shader (NaN)
    v.normalize();
    hull[i * 3] = v.x; hull[i * 3 + 1] = v.y; hull[i * 3 + 2] = v.z;
    if (setNormal) n.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute("hullN", new THREE.BufferAttribute(hull, 3));
  n.needsUpdate = true;
  return g;
}
/** seeded lumps: push every vertex along its (smoothed) normal by amp * noise (coincident vertices move together) */
export function lumpy(g: THREE.BufferGeometry, amp: number, freq: number, seed: number) {
  smoothNormals(g);
  if (amp > 0) {
    const p = g.attributes.position as THREE.BufferAttribute, h = g.attributes.hullN as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const d = amp * (noise3(x * freq + seed * 3.1, y * freq + seed * 1.7, z * freq - seed * 2.3) - 0.5) * 2;
      p.setXYZ(i, x + h.getX(i) * d, y + h.getY(i) * d, z + h.getZ(i) * d);
    }
    p.needsUpdate = true;
    g.deleteAttribute("normal");
    g.computeVertexNormals();
    smoothNormals(g);
  }
  g.computeBoundingSphere();
  return g;
}

/** ellipsoid (radii) with lumps, centred at the origin */
export const blob3 = (rx: number, ry: number, rz: number, lump = 0.04, seed = 1, seg = 28) => geo(`blob:${k3(rx, ry, rz, lump)}:${seed}:${seg}`, () => {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  g.scale(rx, ry, rz);
  return lumpy(g, lump * Math.min(rx, ry, rz), 2.2 / Math.max(rx, ry, rz), seed);
});
/** squarish sections: push every vertex of a y-axis shape out onto a superellipse |x|^n + |z|^n = r^n (n = 2: round) */
export function squarish(g: THREE.BufferGeometry, n: number) {
  if (n === 2) return g;
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (r < 1e-7) continue;
    const c = Math.abs(x / r), s = Math.abs(z / r), k = 1 / Math.pow(c ** n + s ** n, 1 / n);
    p.setXYZ(i, x * k, p.getY(i), z * k);
  }
  return g;
}
/** a lathe from [radius, y] points (bottom -> top, ends at radius 0 so it is closed), scaled in x / z; sq > 2 = squarish */
export const lathe = (key: string, pts: [number, number][], sx = 1, sz = 1, segs = 36, lump = 0.0, seed = 1, sq = 2) => geo(`lathe:${key}:${k3(sx, sz, lump, sq)}:${seed}`, () => {
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), segs);
  squarish(g, sq);
  g.scale(sx, 1, sz);
  g.computeVertexNormals();
  const big = Math.max(...pts.map(([r]) => r)) * Math.max(sx, sz);
  return lumpy(g, lump * big, 2.4 / Math.max(big, 1e-3), seed);
});
/** a limb from its joint (y = 0) down to y = -L, radius r0 -> r1; cap = end-cap height / radius (1 = round ends,
 *  smaller = flatter, so two limbs meet in an angular, mitred-looking elbow); sq > 2 = squarish section */
export const taper = (r0: number, r1: number, L: number, lump = 0.05, seed = 1, cap = 1, sq = 2) => geo(`taper:${k3(r0, r1, L, lump, cap, sq)}:${seed}`, () => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 7; i++) { const a = -Math.PI / 2 + (i / 7) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a) * r1), -L + Math.sin(a) * r1 * cap)); }
  for (let i = 1; i <= 7; i++) { const a = (i / 7) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a) * r0), Math.sin(a) * r0 * cap)); }
  const g = new THREE.LatheGeometry(pts, 24);
  squarish(g, sq);
  g.computeVertexNormals();
  return lumpy(g, lump * Math.max(r0, r1), 1.6 / Math.max(r0, r1, 0.01), seed);
});
/** rounded box centred at the origin */
export const rbox = (sx: number, sy: number, sz: number, r: number, lump = 0.0, seed = 1, seg = 5) => geo(`rbox:${k3(sx, sy, sz, r, lump)}:${seed}:${seg}`, () => {
  const g = new THREE.BoxGeometry(1, 1, 1, seg * 2, seg * 2, seg * 2);
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  const h = [sx / 2 - r, sy / 2 - r, sz / 2 - r].map((v) => Math.max(v, 1e-4));
  const v = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i) * sx, p.getY(i) * sy, p.getZ(i) * sz);
    c.set(THREE.MathUtils.clamp(v.x, -h[0], h[0]), THREE.MathUtils.clamp(v.y, -h[1], h[1]), THREE.MathUtils.clamp(v.z, -h[2], h[2]));
    d.subVectors(v, c);
    if (d.lengthSq() < 1e-12) d.set(n.getX(i), n.getY(i), n.getZ(i));
    d.normalize();
    p.setXYZ(i, c.x + d.x * r, c.y + d.y * r, c.z + d.z * r);
    n.setXYZ(i, d.x, d.y, d.z);
  }
  return lumpy(g, lump * Math.min(sx, sy, sz), 2.0 / Math.max(sx, sy, sz), seed);
});
/** a closed ring band (cuffs, hems) around an ellipse rx x rz, w tall, t thick */
export const ring = (rx: number, rz: number, w: number, t: number, lump = 0.0, seed = 1, sq = 2) => geo(`ring:${k3(rx, rz, w, t, lump, sq)}:${seed}`, () => {
  const pts: THREE.Vector2[] = [], tt = t / Math.max(rx, rz), n = 10;
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI; pts.push(new THREE.Vector2(1 + tt * 0.5 * (1 + Math.cos(a)), (w / 2) * Math.sin(a))); }
  const g = new THREE.LatheGeometry([new THREE.Vector2(0.97, -w / 2), ...pts, new THREE.Vector2(0.97, w / 2)], 32);
  squarish(g, sq);
  g.scale(rx, 1, rz);
  g.computeVertexNormals();
  return lumpy(g, lump * w, 3 / Math.max(rx, rz), seed);
});
/** a bent tube along points (strings, antennae), closed caps */
export const tubePath = (key: string, pts: [number, number, number][], r: number, seg = 24) => geo(`tube:${key}:${k3(r)}`, () => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, seg, r, 8, false);
  return smoothNormals(g);
});
/** superellipsoid ("rounded block": n 2 = ellipsoid, 3 = boxy) with lumps */
export const sblob = (rx: number, ry: number, rz: number, n = 2.6, lump = 0.04, seed = 1, seg = 28) => geo(`sblob:${k3(rx, ry, rz, n, lump)}:${seed}:${seg}`, () => {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 / Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, 1 / n);
    p.setXYZ(i, x * k * rx, y * k * ry, z * k * rz);
  }
  g.computeVertexNormals();
  return lumpy(g, lump * Math.min(rx, ry, rz), 2.2 / Math.max(rx, ry, rz), seed);
});
/** an angular wedge (the retro nose): a faceted convex solid from points, flat facets for the fill, smooth hull normals */
export const facets = (key: string, pts: [number, number, number][]) => geo(`facets:${key}`, () => {
  const ps = pts.map((q) => new THREE.Vector3(...q));
  // convex hull by brute force (few points): keep every triangle with all other points behind it
  const idx: number[] = [], c = ps.reduce((a, b) => a.clone().add(b), new THREE.Vector3()).multiplyScalar(1 / ps.length);
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) for (let k = j + 1; k < ps.length; k++) {
    const n = new THREE.Vector3().subVectors(ps[j], ps[i]).cross(new THREE.Vector3().subVectors(ps[k], ps[i]));
    if (n.lengthSq() < 1e-12) continue;
    let pos = 0, neg = 0;
    for (let m = 0; m < ps.length; m++) { if (m === i || m === j || m === k) continue; const d = n.dot(new THREE.Vector3().subVectors(ps[m], ps[i])); if (d > 1e-9) pos++; else if (d < -1e-9) neg++; }
    if (pos && neg) continue;
    const out = n.dot(new THREE.Vector3().subVectors(ps[i], c)) > 0;
    if (out) idx.push(i, j, k); else idx.push(i, k, j);
  }
  const pos: number[] = [];
  for (const i of idx) pos.push(ps[i].x, ps[i].y, ps[i].z);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  smoothNormals(g, false);
  g.computeBoundingSphere();
  return g;
});
