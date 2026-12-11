// What If 07 "Black Hole" (agent E): props of the ending (shotsE).
//   <Strokes n fill min? max? taper? />   n soft glowing capsules A -> B in the world (particles, streaks, lines of light); sizes are
//        metres but never below `min` output px, so nothing sparkles. fill(put): put(i, A, B, radius, colour, intensity, soft?)
//        soft 1 = a flat out-of-focus disc. max = MAX blending (chained segments join without bright dots: use it for lines)
//   <Motes tau rate dir at .../>          grains of light at many depths that all run along `dir` (so they converge on the point)
//   <Dissolve at R>children</Dissolve>    eats every toon / ink material of its children from far away toward `at`: what is farther
//        than R from `at` is gone, the edge glows. suitGrains(): points on the suit's surface for the atoms that replace it
//   <Atoms .../>                          the stream of atoms: born on the suit when the edge passes them, then along a river path
//   <BlueSuit .../>                       the OTHER astronaut: dark blue-grey suit, yellow details, bubble helmet, two tanks, a beard
//   <SoftRing/>, <RingGrains/>, <CalmSky/>   the gentle centre: a slow torus of pale blue light; a black sky with faint blue veils
//   <LightFigure .../>                    a human silhouette made of light; <Ripple .../> a wave of light round the ball's ring
// Everything is a pure function of its props (no clocks, no Math.random).
import React, { useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { NOINK, CARD_LOOK, untone } from "../../engine";
import { StageCtx } from "../../engine/context";
import { useSceneState } from "../../engine/assets";
import { You, YouSpec, YOU, youMats, printScreen } from "../../cast/You";
import { DIM, Mats, NoodleLeg } from "../../cast/rig";
import { makeToon, setToon, makeHull, setHull, ToonMat, sblob, rbox, ring, taper, INK, smoothNormals } from "../../cast/toon";
import { memo } from "../util";
import { holeEnv } from "./sky";
import type { HeroSuitProps } from "./suit";

export type V3 = [number, number, number];
const D2R = Math.PI / 180, TAU = Math.PI * 2;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const hash = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const OUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const NOISE = /* glsl */ `
float dh(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float dn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(dh(i), dh(i + vec3(1,0,0)), f.x), mix(dh(i + vec3(0,1,0)), dh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(dh(i + vec3(0,0,1)), dh(i + vec3(1,0,1)), f.x), mix(dh(i + vec3(0,1,1)), dh(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

// ================================================================ glowing strokes
// Drawn at w = 1 (so the profile is linear on screen); the log depth is written by hand (see engine/antiflicker.ts).
const ST_V = /* glsl */ `
attribute vec3 aA, aB, aC; attribute vec4 aS;
uniform float uMin; varying vec2 vP; varying vec3 vC; varying float vL, vR, vI, vSoft, vFragDepth;
const vec2 RES = vec2(1080.0, 1920.0);
void main() {
  vec4 a = viewMatrix * vec4(aA, 1.0), b = viewMatrix * vec4(aB, 1.0);
  float za = -a.z, zb = -b.z, zm = min(za, zb);
  vP = vec2(0.0); vC = aC; vL = 0.0; vR = 1.0; vI = 0.0; vSoft = aS.z; vFragDepth = 1.0;
  if (zm < 0.15 || aS.y <= 0.0005) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec4 ca = projectionMatrix * a, cb = projectionMatrix * b;
  vec2 pa = ca.xy / ca.w * RES * 0.5, pb = cb.xy / cb.w * RES * 0.5;
  float k = projectionMatrix[1][1] * 0.5 * RES.y, e = step(0.0, position.x);
  float wa = aS.x * k / za, wb = aS.x * k / zb, ra = clamp(wa, uMin, 230.0), rb = clamp(wb, uMin, 230.0), r = max(ra, rb);
  vec2 d = pb - pa; float L = length(d); vec2 t = L > 0.01 ? d / L : vec2(1.0, 0.0), n = vec2(-t.y, t.x);
  vP = vec2(position.x * (L * 0.5 + r), position.y * r);
  vL = L * 0.5; vR = mix(ra, rb, e);
  vI = aS.y * clamp(mix(wa, wb, e) / uMin, 0.4, 1.0) * smoothstep(0.2, 0.7, zm);
  vFragDepth = 1.0 + mix(za, zb, e);
  gl_Position = vec4(((pa + pb) * 0.5 + t * vP.x + n * vP.y) / (RES * 0.5), 0.0, 1.0);
}`;
const ST_F = /* glsl */ `
uniform float uTaper, uFC, uCore; varying vec2 vP; varying vec3 vC; varying float vL, vR, vI, vSoft, vFragDepth;
void main() {
  float r = length(vec2(max(abs(vP.x) - vL, 0.0), vP.y)) / max(vR, 1e-3), q = r * r, cut = clamp(1.0 - q, 0.0, 1.0);
  vec3 glow = vC * vC * exp(-q * 5.0) * 0.42 + vC * exp(-q * 20.0) * 0.95 + vec3(1.0, 0.97, 0.9) * exp(-q * 55.0) * uCore;
  vec3 disc = vC * (1.0 - smoothstep(0.72, 1.0, r)) * (0.5 + 0.5 * smoothstep(0.2, 0.9, r));
  vec3 c = mix(glow * cut, disc, vSoft);
  float e = abs(vP.x) / max(vL + vR * 0.5, 1e-3);
  c *= mix(1.0, 1.2 * (1.0 - smoothstep(0.05, 1.0, e)), uTaper * clamp(vL / max(vR, 1e-3) - 0.2, 0.0, 1.0));
  gl_FragDepth = clamp(log2(max(vFragDepth, 1.0)) * uFC, 0.0, 1.0);
  gl_FragColor = vec4(c * vI, 1.0);
${OUT}`;
export type Put = (i: number, a: THREE.Vector3, b: THREE.Vector3, r: number, c: V3, k: number, soft?: number) => void;
export const Strokes: React.FC<{ n: number; fill: (put: Put) => void; min?: number; max?: boolean; taper?: number; core?: number; order?: number; depth?: boolean }> = ({ n, fill, min = 5, max = false, taper: tp = 0, core = 1.1, order = 5, depth = true }) => {
  const { camera } = useThree();
  const mesh = useMemo(() => {
    const g = new THREE.PlaneGeometry(2, 2);
    for (const k of ["aA", "aB", "aC"]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aS", new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    const m = new THREE.ShaderMaterial({
      uniforms: { uMin: { value: 5 }, uTaper: { value: 0 }, uFC: { value: 0.1 }, uCore: { value: 1 } }, vertexShader: ST_V, fragmentShader: ST_F, transparent: true, depthWrite: false, depthTest: depth,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: max ? THREE.MaxEquation : THREE.AddEquation,
    });
    const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false;
    return im;
  }, [n, max, depth]);
  useEffect(() => () => { mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); mesh.dispose(); }, [mesh]);
  mesh.renderOrder = order;
  const u = (mesh.material as THREE.ShaderMaterial).uniforms;
  u.uMin.value = min; u.uTaper.value = tp; u.uCore.value = core; u.uFC.value = 1 / Math.log2((camera as THREE.PerspectiveCamera).far + 1);
  const at = (k: string) => mesh.geometry.getAttribute(k) as THREE.InstancedBufferAttribute;
  const A = at("aA"), B = at("aB"), C = at("aC"), S = at("aS");
  (S.array as Float32Array).fill(0);
  fill((i, a, b, r, c, k, soft = 0) => { if (i >= n || !(k > 0)) return; A.setXYZ(i, a.x, a.y, a.z); B.setXYZ(i, b.x, b.y, b.z); C.setXYZ(i, c[0], c[1], c[2]); S.setXYZW(i, r, k, soft, 0); });
  for (const x of [A, B, C, S]) x.needsUpdate = true;
  return <primitive object={mesh} dispose={null} />;
};
/** orthonormal side vectors of a direction */
export const sides = (d: THREE.Vector3): [THREE.Vector3, THREE.Vector3] => {
  const a = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize();
  return [new THREE.Vector3().crossVectors(d, a).normalize(), a];
};

// ================================================================ motes that stream into the point
/** tau = seconds of "stream time" (slow it down for slow motion), rate = d tau / d frame now (the streaks' length), at = the middle of the
 *  stream; the grains fill a tube of radius inner..outer round the line at + s * dir, s from back to front (m), and loop with soft ends */
export type MotesProps = { tau: number; rate: number; dir: V3; at?: V3; n?: number; inner?: number; outer?: number; back?: number; front?: number; speed?: number; swirl?: number; gain?: number; size?: number; color?: (h: number) => V3; focus?: number; seed?: number; shutter?: number };
const WARM = (h: number): V3 => (h < 0.5 ? [1, 0.76, 0.46] : h < 0.8 ? [0.82, 0.7, 1] : [1, 0.94, 0.86]);
export const Motes: React.FC<MotesProps> = ({ tau, rate, dir, at = [0, 0, 0], n = 420, inner = 0.8, outer = 7, back = -5, front = 34, speed = 4, swirl = 0.05, gain = 1, size = 0.011, color = WARM, focus = 3.5, seed = 0, shutter = 1.6 }) => {
  const st = useContext(StageCtx), cam = new THREE.Vector3(...(st?.cam.pos ?? [0, 0, 5]));
  const d = new THREE.Vector3(...dir).normalize(), [X, Y] = sides(d), o = new THREE.Vector3(...at), L = front - back;
  return <Strokes n={n} min={4.6} taper={0.85} fill={(put) => {
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    const pos = (i: number, T: number, out: THREE.Vector3) => {
      const v = speed * (0.7 + 0.6 * hash(i, seed + 1)), u0 = hash(i, seed + 2) * L + v * T, s = back + (((u0 % L) + L) % L);
      const R = inner + (outer - inner) * hash(i, seed + 3) ** 0.8, th = hash(i, seed + 4) * TAU + swirl * (s - back);
      out.copy(o).addScaledVector(d, s).addScaledVector(X, Math.cos(th) * R).addScaledVector(Y, Math.sin(th) * R);
      return s;
    };
    for (let i = 0; i < n; i++) {
      const s = pos(i, tau, b), s1 = pos(i, tau - rate * shutter, a);
      if (s1 > s) a.copy(b);                                             // just looped: no streak across the whole tube
      const dist = b.distanceTo(cam), h = hash(i, seed + 5), coc = Math.max(0, focus / Math.max(dist, 0.3) - 1.5) * 0.022;
      const sz = size * (0.6 + 1.5 * hash(i, seed + 6) ** 3), soft = clamp01(coc / 0.02), fade = ss(back, back + 2.5, s) * (1 - ss(front - 9, front, s));
      put(i, a, b, sz * 2.4 + coc, color(h), gain * fade * (0.45 + 0.9 * hash(i, seed + 7)) * (1 - 0.72 * soft), soft);
    }
  }} />;
};

// ================================================================ the dark centre, swollen
const DC_V = /* glsl */ `varying vec3 vDir; void main() { vec4 v = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0); v /= v.w; vDir = transpose(mat3(viewMatrix)) * (v.xyz / max(abs(v.z), 1e-6)); gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const DC_F = /* glsl */ `
varying vec3 vDir; uniform vec3 uH; uniform float uR, uT, uK;
${NOISE}
void main() {
  vec3 d = normalize(vDir); float t = acos(clamp(dot(d, uH), -1.0, 1.0)), x = t / uR;
  vec3 side = normalize(cross(uH, vec3(0.0, 1.0, 0.0))), up = cross(side, uH); vec2 p = normalize(vec2(dot(d, side), dot(d, up)) + 1e-6);
  float a = 2.2 * log(max(x, 0.02)) + uT * 0.35, c = cos(a), s = sin(a); vec2 q = vec2(c * p.x - s * p.y, s * p.x + c * p.y), b = q * x;
  float in_ = 1.0 - smoothstep(0.93, 1.03, x), sm = dn(vec3(b * 1.9 + 5.0, uT * 0.12)) * 0.65 + dn(vec3(b * 4.4 + 9.0, uT * 0.16)) * 0.35;
  float e = t - uR, n = 0.35 + 1.0 * dn(vec3(q * 2.6 + 3.0, uT * 0.3));
  vec3 col = vec3(0.16, 0.08, 0.30) * smoothstep(0.45, 0.85, sm) * in_ * smoothstep(0.08, 0.6, x) * 0.4;
  col += (vec3(1.0, 0.78, 0.5) * exp(-e * e / 0.000016) * 0.75 * n + vec3(0.62, 0.36, 0.9) * exp(-abs(e) / 0.03) * 0.2) * n * uK;   /* a thin bright edge */
  gl_FragColor = vec4(col, in_);
${OUT}`;
let dcQuad: THREE.PlaneGeometry | null = null;
/** put it after <InsideSky size small>: a black disc of angular radius `size` (deg) with a thin bright edge; the sky outside stays as dark as ever */
export const DarkCentre: React.FC<{ dir: V3; size: number; t: number; edge?: number }> = ({ dir, size, t, edge = 1 }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({ uniforms: { uH: { value: new THREE.Vector3() }, uR: { value: 0.1 }, uT: { value: 0 }, uK: { value: 1 } }, vertexShader: DC_V, fragmentShader: DC_F, transparent: false /* with the sky, before the bodies */, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), []);
  useEffect(() => () => m.dispose(), [m]);
  dcQuad ??= new THREE.PlaneGeometry(2, 2);
  (m.uniforms.uH.value as THREE.Vector3).set(...dir).normalize(); m.uniforms.uR.value = size * D2R; m.uniforms.uT.value = t; m.uniforms.uK.value = edge;
  return <mesh geometry={dcQuad} material={m} renderOrder={-39} frustumCulled={false} />;
};

// ================================================================ dissolving a person
const DS_FN = /* glsl */ `
varying vec3 vDsW, vDsP; uniform vec3 uDsC; uniform float uDsR;
${NOISE}
`;
const dsPatch = (m: THREE.ShaderMaterial, u: Record<string, THREE.IUniform>) => {
  if (m.userData.ds) return;
  m.userData.ds = true;
  const cut = (s: string, tail: string) => { const i = s.lastIndexOf("}"); return s.slice(0, i) + tail + s.slice(i); };
  m.uniforms.uDsC = u.uDsC; m.uniforms.uDsR = u.uDsR;
  m.vertexShader = "varying vec3 vDsW, vDsP;\n" + cut(m.vertexShader, "  vDsW = (modelMatrix * vec4(position, 1.0)).xyz; vDsP = position;\n");
  m.fragmentShader = DS_FN + cut(m.fragmentShader.replace("void main() {", `void main() {
  float dsN = 0.6 * dn(vDsP * 34.0 + 7.0) + 0.4 * dn(vDsP * 78.0 + 3.0), dsA = 0.08 + 0.22 * min(uDsR, 2.0);
  float dsE = uDsR - length(vDsW - uDsC) - dsA * (dsN - 0.5) * 2.0;
  if (dsE < 0.0) discard;`), `  float dsG = exp(-dsE / (0.014 + 0.045 * min(uDsR, 2.0)));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(2.6, 1.35, 0.42), clamp(dsG, 0.0, 1.0)) + vec3(1.2, 0.8, 0.4) * dsG * dsG;
`);
  m.needsUpdate = true;
};
/** at = the last point to go (world), R = radius still there (m); glass = 0..1 how much of the see-through parts is left */
export const Dissolve: React.FC<{ at: V3; R: number; glass?: number; children: React.ReactNode }> = ({ at, R, glass = 1, children }) => {
  const ref = useRef<THREE.Group>(null);
  const u = useMemo(() => ({ uDsC: { value: new THREE.Vector3() }, uDsR: { value: 1e3 } }), []);
  u.uDsC.value.set(...at); u.uDsR.value = R;
  useLayoutEffect(() => {
    const seen = new Set<THREE.Material>();
    ref.current?.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (!m || seen.has(m)) return;
      seen.add(m);
      if ((m as THREE.ShaderMaterial).isShaderMaterial) dsPatch(m as THREE.ShaderMaterial, u);
      else { if (m.opacity !== m.userData.op1) m.userData.op0 = m.opacity; m.opacity = m.userData.op0 * glass; m.userData.op1 = m.opacity; m.visible = glass > 0.01; m.transparent = true; }
    });
  });
  return <group ref={ref}>{children}</group>;
};

// ---------------------------------------------------------------- the atoms
/** a point on the suit: on a bone (bone space) or on a noodle leg (u along it, angle round it) */
export type Grain = { bone?: keyof Mats; l?: V3; side?: 1 | -1; u?: number; a?: number; c: V3; s: number; h: number; h2: number };
const WHT: V3 = [1, 0.95, 0.88], ORG: V3 = [1, 0.46, 0.12], GLD: V3 = [1, 0.76, 0.28], BLU: V3 = [0.72, 0.82, 1];
export const suitGrains = (n: number): Grain[] => {
  const out: Grain[] = [], HC = DIM.headC;
  for (let i = 0; i < n; i++) {
    const k = hash(i, 1), a = hash(i, 2) * TAU, v = hash(i, 3), h = hash(i, 4), z = v * 2 - 1, q = Math.sqrt(Math.max(0, 1 - z * z));
    const col = (or0: number, or = or0 + 0.12): V3 => (h < or ? ORG : h < or + 0.2 ? GLD : h > 0.93 ? BLU : WHT);
    const g = (o: Omit<Grain, "c" | "s" | "h" | "h2">, or = 0.16) => out.push({ ...o, c: col(or), s: 0.6 + 1.6 * hash(i, 5) ** 4, h: hash(i, 6), h2: hash(i, 7) });
    if (k < 0.42) g({ side: i % 2 ? 1 : -1, u: v, a }, 0.18);
    else if (k < 0.62) g({ bone: "spine", l: [q * Math.cos(a) * 0.2, 0.14 + z * 0.2, q * Math.sin(a) * 0.15] }, 0.14);
    else if (k < 0.67) g({ bone: "pelvis", l: [q * Math.cos(a) * 0.17, z * 0.1, q * Math.sin(a) * 0.13] }, 0.1);
    else if (k < 0.73) g({ bone: "spine", l: [q * Math.cos(a) * 0.3, 0.1 + z * 0.22, -0.23 + 0.06 * q * Math.sin(a)] }, 0.5);
    else if (k < 0.85) { const s = i % 2 ? "L" : "R", up = v < 0.5, t = (v * 2) % 1; g({ bone: ((up ? "sh" : "el") + s) as keyof Mats, l: [Math.cos(a) * 0.066, -t * (up ? DIM.upper : DIM.fore + 0.1), Math.sin(a) * 0.066] }, 0.24); }
    else g({ bone: "head", l: [q * Math.cos(a) * 0.265, HC + z * 0.265, q * Math.sin(a) * 0.265] }, 0.3);
  }
  return out;
};
/** where a grain sits: M = bone matrices in PERSON space, legs = the sampled noodle legs, P = person -> world */
export const grainAt = (g: Grain, M: Mats, legs: { L: NoodleLeg; R: NoodleLeg }, P: THREE.Matrix4, out = new THREE.Vector3()) => {
  if (g.side) {
    const L = g.side > 0 ? legs.L : legs.R, i = Math.round(g.u! * (L.p.length - 1)), c = Math.cos(g.a!) * L.r[i], s = Math.sin(g.a!) * L.r[i];
    out.copy(L.p[i]).addScaledVector(L.x[i], c).addScaledVector(L.z[i], s);
  } else out.set(...g.l!).applyMatrix4(M[g.bone!]);
  return out.applyMatrix4(P);
};
export type Born = { f: number; p: THREE.Vector3; u: number };     // frame, place, where on the river (0..1)
/** river(u, out) = the centre line; the atoms leave the suit, join the river and run along it into the point (u = 1) */
export const Atoms: React.FC<{ f: number; grains: Grain[]; born: (Born | null)[]; river: (u: number, out: THREE.Vector3) => THREE.Vector3; life?: number; width?: number; gain?: number; keep?: (u: number, h: number) => number }> = ({ f, grains, born, river, life = 78, width = 0.24, gain = 1, keep }) => (
  <Strokes n={grains.length} min={4.2} max taper={0.7} core={0.25} order={6} fill={(put) => {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), c2 = new THREE.Vector3(), t = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0.3, 1, 0.2).normalize();
    const pos = (g: Grain, o: Born, F: number, out: THREE.Vector3) => {
      const age = Math.max(0, F - o.f), T0 = life * (0.6 + 1.2 * g.h) * (1 - 0.5 * o.u), x = age / T0, u = Math.min(0.9995, o.u + (1 - o.u) * (0.6 * x + 0.4 * x * x));
      const v = Math.min(u, 0.985);
      river(v, c); river(v + 0.01, c2); t.subVectors(c2, c).normalize(); river(u, c); N.crossVectors(t, UP).normalize(); B.crossVectors(t, N);
      const w = width * (0.2 + 1.1 * hash(g.h2 * 53, 5)) * (1 - u) ** 0.8 * (1 + 0.35 * Math.sin(u * 9)), ph = (Math.floor(g.h2 * 37) % 7) * (TAU / 7) + u * 9 + 0.9 * (hash(g.h * 97, 3) - 0.5);   // seven braided strands
      c.addScaledVector(N, Math.cos(ph) * w).addScaledVector(B, Math.sin(ph) * w);
      // it keeps its place relative to the river while the river carries it off, and is drawn into the strands little by little
      const k = ss(0, 7 + 9 * g.h2, age); river(o.u, c2); out.copy(o.p).sub(c2).multiplyScalar((1 - k) * (1 - u)); c2.copy(c); river(u, c); out.add(c).addScaledVector(c2.sub(c), k);
      return u;
    };
    grains.forEach((g, i) => {
      const o = born[i];
      if (!o || f < o.f) return;
      const u = pos(g, o, f, b); pos(g, o, f - 0.7, a);
      put(i, a, b, 0.0115 * g.s, g.c, gain * ss(-1, 3, f - o.f) * (1 - ss(0.93, 0.998, u)) * (0.35 + 0.6 * g.h2) * (keep ? keep(u, g.h) : 1));
    });
  }} />
);

// ================================================================ the other astronaut
const SLATE = "#4a5c74", NAVY = "#2c394b", YEL = "#f4c430", STEEL = "#aab4bf", BLK = "#20262e";
export const BLUE_SEED = 41;
export const BLUE07: YouSpec = { ...YOU, skin: "#8a5638", hair: "#17110e", hairDots: "#0a0706", hairStyle: "short", noCowlick: true, beard: "#17110e", beardStyle: "full", top: "sweat", hoodie: SLATE, jeans: SLATE, shoe: STEEL, sole: BLK, accent: YEL, build: 1.12, muscle: 0.9, harness: YEL };
const BR = 0.272, HC = DIM.headC;
/** a bubble helmet: a dark band over the crown and down the back, a wide round glass in front */
const bShell = () => memo("e07:shell", () => {
  const parts = [new THREE.SphereGeometry(BR, 44, 30, 168 * D2R, 204 * D2R, 0, 148 * D2R), new THREE.SphereGeometry(BR, 30, 6, 12 * D2R, 156 * D2R, 0, 27 * D2R), new THREE.SphereGeometry(BR, 30, 3, 12 * D2R, 156 * D2R, 138 * D2R, 10 * D2R)];
  const g = new THREE.BufferGeometry(), pos: number[] = [];
  for (const p of parts) pos.push(...(p.toNonIndexed().attributes.position.array as Float32Array));
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); smoothNormals(g); g.computeBoundingSphere();
  return g;
});
const bRim = () => memo("e07:rim", () => {
  const R = BR + 0.004, pt = (ph: number, th: number) => new THREE.Vector3(-R * Math.cos(ph * D2R) * Math.sin(th * D2R), R * Math.cos(th * D2R), R * Math.sin(ph * D2R) * Math.sin(th * D2R)), pts: THREE.Vector3[] = [], N = 12;
  for (let i = 0; i < N; i++) pts.push(pt(12 + (156 * (i + 0.5)) / N, 27));
  for (let i = 0; i < N; i++) pts.push(pt(168, 27 + (111 * (i + 0.5)) / N));
  for (let i = 0; i < N; i++) pts.push(pt(168 - (156 * (i + 0.5)) / N, 138));
  for (let i = 0; i < N; i++) pts.push(pt(12, 138 - (111 * (i + 0.5)) / N));
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, "centripetal"), 160, 0.011, 8, true); smoothNormals(g);
  return g;
});
const bGlass = () => memo("e07:glass", () => new THREE.SphereGeometry(BR + 0.004, 40, 30, 10 * D2R, 160 * D2R, 25 * D2R, 115 * D2R));
const bSeal = () => memo("e07:seal", () => { const g = new THREE.CylinderGeometry(0.16, 0.17, 0.11, 40, 4, true); g.translate(0, 0.006, 0); smoothNormals(g); return g; });
const GL_F = /* glsl */ `
varying vec3 vN, vV; uniform float uK; uniform vec3 uC;
void main() { vec3 n = normalize(vN), v = normalize(vV); float f = pow(clamp(1.0 - abs(dot(n, v)), 0.0, 1.0), 3.0);
  vec3 h = normalize(vec3(-0.45, 0.62, 0.64)); float s = pow(clamp(dot(n, h), 0.0, 1.0), 60.0);
  gl_FragColor = vec4((uC * f * 0.5 + vec3(0.8, 0.9, 1.0) * s * 0.55) * uK, 1.0);
${OUT}`;
const NV_V = "varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }";
type Role = { fill: ToonMat; plate: ToonMat };
/** glow = colour of the glass's edge glow (what surrounds him) */
export const BlueSuit: React.FC<Omit<HeroSuitProps, "jet" | "redden" | "dim" | "lamp" | "helmet" | "visor" | "pack"> & { glow?: string }> = ({ spec = BLUE07, glow = "#ffb070", ...p }) => {
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const mats = useMemo(() => ({
    bank: new Map<string, Role>(), hull: makeHull(), thin: makeHull(),
    glass: new THREE.ShaderMaterial({ uniforms: { uK: { value: 1 }, uC: { value: new THREE.Color() } }, vertexShader: NV_V, fragmentShader: GL_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  }), []);
  useEffect(() => () => { mats.bank.forEach((r) => { r.fill.dispose(); r.plate.dispose(); }); [mats.hull, mats.thin, mats.glass].forEach((m) => m.dispose()); }, [mats]);
  const B = youMats({ ...p, spec }), c0 = CARD_LOOK[st?.look ?? "day"] ?? CARD_LOOK.day, gain = p.light?.gain ?? c0.gain, tint = p.light?.tint ?? c0.tint;
  const size = gl.getDrawingBufferSize(new THREE.Vector2()), W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const screen = printScreen(st, W, H, new THREE.Vector3(0, 0.2, 0).applyMatrix4(B.spine)), off = { w: 0.021, min: 2.4, max: 12, push: 0.045 };
  const role = (name: string, color: string, shade: string): Role => {
    let r = mats.bank.get(name);
    if (!r) { r = { fill: makeToon(), plate: makeToon({ plate: true }) }; mats.bank.set(name, r); }
    const q = { color, shade, gain, tint, seed: mats.bank.size * 2.1, screen, off };
    setToon(r.fill, q); setToon(r.plate, q);
    return r;
  };
  const ink = untone(INK);
  setHull(mats.hull, { res: [W, H], width: 0.0168, pxMin: 1.5, pxMax: 9, pxScale, seed: 4.1, ink });
  setHull(mats.thin, { res: [W, H], width: 0.01, pxMin: 1, pxMax: 5.4, pxScale, seed: 5.3, ink, wob: 0.25 });
  mats.glass.uniforms.uK.value = gain; (mats.glass.uniforms.uC.value as THREE.Color).set(glow);
  const navy = role("navy", NAVY, "#161d28"), yel = role("yel", YEL, "#a87a12"), steel = role("steel", STEEL, "#68727e"), blk = role("blk", BLK, "#0e1115");
  const sh = p.shadows ?? true;
  let n = 0;
  const part = (g: THREE.BufferGeometry, r: Role, at?: V3, rt?: V3, hull: false | 0.5 | 1 = 1) => (
    <group key={n++} position={at} rotation={rt}>
      <mesh geometry={g} material={r.fill} castShadow={sh} receiveShadow={sh} layers={NOINK} />
      <mesh geometry={g} material={r.plate} receiveShadow={sh} layers={NOINK} renderOrder={1} />
      {hull !== false && <mesh geometry={g} material={hull === 0.5 ? mats.thin : mats.hull} layers={NOINK} renderOrder={2} />}
    </group>
  );
  const on = (m: THREE.Matrix4, kids: React.ReactNode, key: string) => <group key={key} matrixAutoUpdate={false} matrix={m}>{kids}</group>;
  const fz = 0.172 * 0.66 * 1.12 * 1.11, bz = -fz;
  const limbs: React.ReactNode[] = [];
  for (const [b, s] of [["haL", 1], ["haR", -1]] as [keyof Mats, number][]) limbs.push(on(B[b], <group>
    {part(sblob(0.064, 0.108, 0.06, 2.3, 0.04, 56 + s, 18), blk, [0, -0.068, 0.014])}
    {part(sblob(0.06, 0.06, 0.06, 2, 0, 66 + s, 16), blk, [0, 0.004, 0.005], undefined, false)}
    {part(ring(0.066, 0.066, 0.05, 0.02, 0, 58, 2), steel, [0, 0.032, 0.004], undefined, 0.5)}
  </group>, b));
  for (const b of ["shL", "shR"] as (keyof Mats)[]) limbs.push(on(B[b], <group>{[0, 1].map((i) => part(ring(0.08, 0.08, 0.022, 0.011, 0, 62, 2), yel, [0, -0.115 - 0.042 * i, 0], undefined, 0.5))}</group>, b));
  for (const b of ["elL", "elR"] as (keyof Mats)[]) limbs.push(on(B[b], part(sblob(0.078, 0.07, 0.078, 2.4, 0, 63, 18), navy, [0, -0.005, -0.008], undefined, 0.5), b));
  for (const b of ["knL", "knR"] as (keyof Mats)[]) limbs.push(on(B[b], part(sblob(0.088, 0.085, 0.086, 2.6, 0, 64, 18), navy, [0, 0, 0.012], undefined, 0.5), b));
  for (const b of ["hipL", "hipR"] as (keyof Mats)[]) limbs.push(on(B[b], part(ring(0.093, 0.093, 0.026, 0.012, 0, 65, 2), yel, [0, -0.2, 0], undefined, 0.5), b));
  return <>
    <You {...p} spec={spec} seed={BLUE_SEED} />
    {on(B.head, <group position={[0, HC + 0.005, 0.005]}>
      {part(bShell(), navy)}
      {part(bRim(), steel, undefined, undefined, 0.5)}
      {part(rbox(0.07, 0.034, 0.2, 0.012), yel, [0, BR + 0.002, -0.05], [-0.18, 0, 0], 0.5)}
      {part(ring(0.196, 0.196, 0.05, 0.032, 0, 51, 2), steel, [0, -0.218, 0], undefined, 0.5)}
      {[-1, 1].map((s) => part(taper(0.052, 0.052, 0.035, 0, 70 + s, 0.5), yel, [s * (BR - 0.022), -0.02, -0.035], [0, 0, (s * Math.PI) / 2], 0.5))}
      <mesh geometry={bGlass()} material={mats.glass} layers={NOINK} renderOrder={7} />
    </group>, "helm")}
    {on(B.spine, <group>
      {part(ring(0.204, 0.174, 0.05, 0.035, 0, 52, 2), steel, [0, 0.35, 0], undefined, 0.5)}
      {part(rbox(0.25, 0.1, 0.06, 0.024), navy, [0, 0.13, fz + 0.02])}
      {part(sblob(0.032, 0.032, 0.014, 2, 0, 71, 18), steel, [-0.07, 0.13, fz + 0.054], undefined, 0.5)}
      {[0, 1, 2].map((i) => part(rbox(0.026, 0.045, 0.014, 0.005), yel, [0.005 + i * 0.042, 0.13, fz + 0.054], undefined, 0.5))}
      {[-1, 1].map((s) => part(sblob(0.085, 0.235, 0.085, 3.2, 0, 72 + s, 22), steel, [s * 0.1, 0.12, bz - 0.095]))}
      {part(rbox(0.36, 0.05, 0.2, 0.02), yel, [0, 0.17, bz - 0.09], undefined, 0.5)}
      {part(rbox(0.2, 0.07, 0.1, 0.02), navy, [0, 0.37, bz - 0.085], undefined, 0.5)}
    </group>, "chest")}
    {on(B.neck, part(bSeal(), role("seal", "#39424d", "#20262d"), undefined, undefined, false), "seal")}
    {limbs}
  </>;
};

// ================================================================ the gentle centre
const SKY_V = `varying vec3 vDir; void main(){ vec4 v = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0); v /= v.w; vDir = transpose(mat3(viewMatrix)) * (v.xyz / max(abs(v.z), 1e-6)); gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const CALM_F = /* glsl */ `
varying vec3 vDir; uniform vec3 uH, uC; uniform float uT, uK, uG;
${NOISE}
void main() {
  vec3 d = normalize(vDir); float t = acos(clamp(dot(d, normalize(uH)), -1.0, 1.0));
  float v = dn(d * 2.6 + vec3(0.0, uT * 0.02, 4.0)) * 0.6 + dn(d * 6.5 + vec3(uT * 0.03, 2.0, 9.0)) * 0.3 + dn(d * 15.0 + 20.0) * 0.1;
  float m = smoothstep(0.42, 0.85, v);
  gl_FragColor = vec4(uC * (m * 0.16 * uK + uG * (exp(-t * 5.5) * 0.30 + exp(-t * 2.2) * 0.10) * (0.7 + 0.6 * v)), 1.0);
${OUT}`;
let quad: THREE.PlaneGeometry | null = null;
/** veils = faint blue clouds; glow = a soft light round `dir` */
export const CalmSky: React.FC<{ dir?: V3; t?: number; veils?: number; glow?: number; color?: string }> = ({ dir = [0, 0, -1], t = 0, veils = 1, glow = 1, color = "#7fb4ff" }) => {
  const { scene, gl } = useThree();
  useSceneState(scene, "calm-bg", () => ({ background: new THREE.Color("#000000"), fog: null, environment: holeEnv(gl), environmentIntensity: 0.6 }));
  const m = useMemo(() => new THREE.ShaderMaterial({ uniforms: { uH: { value: new THREE.Vector3() }, uC: { value: new THREE.Color() }, uT: { value: 0 }, uK: { value: 1 }, uG: { value: 1 } }, vertexShader: SKY_V, fragmentShader: CALM_F, depthWrite: false, depthTest: false }), []);
  useEffect(() => () => m.dispose(), [m]);
  quad ??= new THREE.PlaneGeometry(2, 2);
  (m.uniforms.uH.value as THREE.Vector3).set(...dir); (m.uniforms.uC.value as THREE.Color).set(color); m.uniforms.uT.value = t; m.uniforms.uK.value = veils; m.uniforms.uG.value = glow;
  return <mesh geometry={quad} material={m} renderOrder={-40} frustumCulled={false} />;
};
const RING_F = /* glsl */ `
varying vec3 vN, vV; varying vec2 vUv; uniform float uT, uK, uP, uS; uniform vec3 uC;
${NOISE}
void main() {
  float f = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0);
  float a = vUv.x * 6.2831853, b = vUv.y * 6.2831853 + a * 2.0 + uS;
  float A = a - uT; vec3 q = vec3(cos(A), sin(A), 0.0);
  float n1 = dn(q * 3.2 + vec3(0.0, 0.0, cos(b) * 0.7 + uS)), n2 = dn(q * 9.0 + vec3(cos(b) * 1.3, sin(b) * 1.3, uS + 3.0));
  float band = smoothstep(0.25, 0.85, n1 * 0.65 + n2 * 0.35);
  float soft = f * f * f * (1.0 - uP) + f * f * uP;
  gl_FragColor = vec4((uC * (0.16 + 1.15 * band) + vec3(0.85, 0.95, 1.0) * band * band * 0.6) * soft * uK, 1.0);
${OUT}`;
const RING_V = "varying vec3 vN, vV; varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }";
const torus = (r: number) => memo(`e07:torus${r}`, () => new THREE.TorusGeometry(1, r, 40, 180));
/** a slow ring of pale blue light in its own x-y plane (put it in a group to tilt it): soft tubes inside one another */
export const SoftRing: React.FC<{ R?: number; t: number; gain?: number; spin?: number; color?: string }> = ({ R = 1.6, t, gain = 1, spin = 0.5, color = "#8cc4ff" }) => {
  const ms = useMemo(() => [0, 1, 2].map(() => new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 1 }, uP: { value: 0 }, uS: { value: 0 }, uC: { value: new THREE.Color() } }, vertexShader: RING_V, fragmentShader: RING_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), []);
  useEffect(() => () => ms.forEach((m) => m.dispose()), [ms]);
  const T: [number, number, number, number][] = [[0.30, 0.34, 0.7, 0], [0.17, 0.62, 1, 1.7], [0.06, 1.5, 1.25, 4.1]];   // thickness, strength, speed, seed
  ms.forEach((m, i) => { const u = m.uniforms; u.uT.value = t * spin * T[i][2]; u.uK.value = gain * T[i][1]; u.uP.value = i / 2; u.uS.value = T[i][3]; (u.uC.value as THREE.Color).set(color); });
  return <>{T.map(([r], i) => <mesh key={i} geometry={torus(r)} material={ms[i]} scale={R} renderOrder={3} />)}</>;
};
/** grains that orbit the ring of <SoftRing> (world space: M = the ring group's matrix) */
export const RingGrains: React.FC<{ M: THREE.Matrix4; R?: number; t: number; spin?: number; n?: number; gain?: number }> = ({ M, R = 1.6, t, spin = 0.5, n = 520, gain = 1 }) => (
  <Strokes n={n} min={4.4} taper={0.6} core={0.6} fill={(put) => {
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    const at = (i: number, T: number, o: THREE.Vector3) => { const r = R * (1 + 0.34 * (hash(i, 1) + hash(i, 2) - 1)), z = R * 0.3 * (hash(i, 3) + hash(i, 4) - 1), th = hash(i, 5) * TAU + T * spin * (0.8 + 0.5 * hash(i, 6)); return o.set(Math.cos(th) * r, Math.sin(th) * r, z + 0.05 * Math.sin(T + i)).applyMatrix4(M); };
    for (let i = 0; i < n; i++) { at(i, t - 0.1, a); at(i, t, b); put(i, a, b, 0.017 * (0.7 + 1.1 * hash(i, 7) ** 3), hash(i, 8) < 0.7 ? [0.6, 0.8, 1] : [0.9, 0.96, 1], gain * (0.35 + 0.7 * hash(i, 9))); }
  }} />
);

// ================================================================ people made of light
const FIG_F = /* glsl */ `
varying vec3 vN, vV, vW; uniform vec3 uC; uniform float uK, uY0, uY1;
void main() { float f = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
  float g = smoothstep(0.0, 0.6, f) * (0.72 + 0.28 * f), y = smoothstep(uY0, uY1, vW.y);
  gl_FragColor = vec4((uC * g + vec3(1.0, 0.97, 0.9) * g * g * g * 0.25) * uK * y, 1.0);
${OUT}`;
const FIG_V = "varying vec3 vN, vV, vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0), mv = viewMatrix * w; vW = w.xyz; vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }";
const cap = (r: number, L: number) => memo(`e07:cap${r}:${L}`, () => { const g = new THREE.CapsuleGeometry(r, L, 10, 22); g.translate(0, -L / 2, 0); return g; });
const ell = () => memo("e07:ell", () => new THREE.SphereGeometry(1, 30, 22));
/** pose etc. as on <You>; MAX blending melts the parts into one soft body. y0..y1 = world heights where the legs fade out of nothing */
export const LightFigure: React.FC<{ suit: Omit<HeroSuitProps, "jet">; gain?: number; color?: string; y0?: number; y1?: number }> = ({ suit, gain = 1, color = "#ffd9a0", y0 = -9, y1 = -8 }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color() }, uK: { value: 1 }, uY0: { value: 0 }, uY1: { value: 1 } }, vertexShader: FIG_V, fragmentShader: FIG_F, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.MaxEquation }), []);
  useEffect(() => () => m.dispose(), [m]);
  (m.uniforms.uC.value as THREE.Color).set(color); m.uniforms.uK.value = gain; m.uniforms.uY0.value = y0; m.uniforms.uY1.value = y1;
  const B = youMats({ ...suit, spec: YOU });
  const on = (b: keyof Mats, kids: React.ReactNode, k: string) => <group key={k} matrixAutoUpdate={false} matrix={B[b]}>{kids}</group>;
  const c = (r: number, L: number) => <mesh geometry={cap(r, L)} material={m} layers={NOINK} renderOrder={4} />;
  const e = (at: V3, s: V3) => <mesh geometry={ell()} material={m} position={at} scale={s} layers={NOINK} renderOrder={4} />;
  return <>
    {on("head", e([0, DIM.headC - 0.035, 0], [0.13, 0.17, 0.145]), "h")}{on("neck", e([0, 0.0, 0], [0.082, 0.15, 0.08]), "n")}
    {on("spine", <>{e([0, 0.21, 0], [0.225, 0.17, 0.14])}{e([0, 0.02, 0], [0.165, 0.2, 0.12])}</>, "s")}{on("pelvis", e([0, -0.01, 0], [0.165, 0.14, 0.12]), "p")}
    {(["L", "R"] as const).map((s) => <React.Fragment key={s}>
      {on(`sh${s}`, c(0.07, DIM.upper), "a")}{on(`el${s}`, c(0.054, DIM.fore), "b")}{on(`ha${s}`, e([0, -0.05, 0.01], [0.046, 0.085, 0.04]), "c")}
      {on(`hip${s}`, c(0.088, DIM.thigh), "d")}{on(`kn${s}`, c(0.066, DIM.shin), "e")}{on(`ft${s}`, e([0, -0.04, 0.06], [0.055, 0.05, 0.13]), "f")}
    </React.Fragment>)}
  </>;
};

// ================================================================ a ripple of light round the ball
const RIP_F = /* glsl */ `
varying vec2 vP; uniform float uA, uH, uK, uW;
void main() {
  float r = length(vP), q = atan(vP.y, vP.x) - uA, a = abs(atan(sin(q), cos(q))) / 3.14159265;
  float x1 = (a - uH) / uW, lobe = exp(-x1 * x1) + 0.35 * exp(-max(uH - a, 0.0) * 5.0) * (1.0 - smoothstep(uH - 1.6 * uW, uH + 1.2 * uW, a));
  float x = r - 1.0;
  float prof = exp(-x * x / 0.0011) * 1.5 + exp(-abs(x) / 0.055) * 0.55 + step(0.0, x) * exp(-x / 0.3) * 0.28;
  float cut = 1.0 - smoothstep(1.7, 2.2, r);
  gl_FragColor = vec4(mix(vec3(1.0, 0.62, 0.26), vec3(1.0, 0.95, 0.85), clamp(prof, 0.0, 1.0)) * lobe * prof * cut * uK, 1.0);
${OUT}`;
/** R = the radius of the ring to light up (world), from = the angle (deg, 0 = right, 90 = up) where the wave starts, u 0..1 = how far it has run
 *  both ways round (1 = the two halves have met on the other side) */
export const Ripple: React.FC<{ at: V3; R: number; from: number; u: number; k: number; w?: number }> = ({ at, R, from, u, k, w = 0.09 }) => {
  const st = useContext(StageCtx);
  const m = useMemo(() => new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 }, uH: { value: 0 }, uK: { value: 0 }, uW: { value: 0.1 } }, vertexShader: "varying vec2 vP; void main(){ vP = position.xy * 2.3; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: RIP_F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }), []);
  useEffect(() => () => m.dispose(), [m]);
  if (k <= 0) return null;
  quad ??= new THREE.PlaneGeometry(2, 2);
  m.uniforms.uA.value = from * D2R; m.uniforms.uH.value = u; m.uniforms.uK.value = k; m.uniforms.uW.value = w;
  const P = new THREE.Vector3(...at), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...(st?.cam.pos ?? [0, 0, 10])), P, new THREE.Vector3(0, 1, 0)));
  return <mesh geometry={quad} material={m} position={P} quaternion={q} scale={R * 2.3} renderOrder={-20} frustumCulled={false} />;
};
