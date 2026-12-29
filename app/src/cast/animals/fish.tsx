// READY (agent F) - What If 18 "Talk to Animals": THE GOLDFISH in her round bowl. Print style of the animals of What If 16; the glass and the water are unlit see-through shells that never write depth.
//   <FishBowl position={[x, tableY, z]} rotationY={0} t={sec} lap={0} mood="excited" mouth={m} />      origin = the middle of the bowl's foot on the table, +z = toward the viewer
//   lap    0..1 one smooth round about the castle (feed an eased number). At 0 and 1 she hangs at the front glass, face to +z; about 0.5 she is behind the castle, her head to screen left
//   look   [yaw, pitch] deg, + = her left (screen right), + = up: about half turns the body, the pupils do the rest
//   mouth  0..1 lips part, dark cavity + tongue      mood "excited" | "blank" (empty stare, small pupils drifting apart, lips ajar) | "happy" (smile) | "thinking" (one brow up, eyes up and aside)
//   wiggle 0..1 = excited shimmy      bubbles 0..1 = how many bubbles (default 0.5)      blink 0..1 (left out: by itself)      shadows
// Sizes (m, scale 1): bowl 0.30 wide, 0.27 high, water level 0.215. She: body 0.08 + veil tail = about 0.12. FISH.eyes / FISH.mouth = bowl space at lap 0. fishMatrix(lap, t) = fish -> bowl space.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { NOINK, CARD_LOOK, UNTONE_GLSL } from "../../engine";
import { StageCtx } from "../../engine/context";
import { geo, INK, lathe, rbox, sblob, smoothNormals } from "../toon";
import { autoBlink, bake, Baked, blobSurf, Bones, decal, eyeBones, eyeParts, HIDE, mul, Part, place, Print, Rx, Ry, Rz, S, smooth, strand, T, V3 } from "../say/cat";
import { rng } from "../../world/util";

const TAU = Math.PI * 2;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

// ================================================================ kit: a thin closed shell on any surface F(p, q), p and q in -1..1 (fins, feathers, paper, stripes)
export const sheet = (F: (p: number, q: number) => THREE.Vector3, th: number, N = 16, M = 12): THREE.BufferGeometry => {
  const pos: number[] = [], idx: number[] = [], w = M + 1, K = (N + 1) * w, e = 2e-3, P: THREE.Vector3[] = [], Q: THREE.Vector3[] = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const p = (i / N) * 2 - 1, q = (j / M) * 2 - 1, c = F(p, q), n = F(Math.min(1, p + e), q).sub(F(Math.max(-1, p - e), q)).cross(F(p, Math.min(1, q + e)).sub(F(p, Math.max(-1, q - e))));
    if (n.lengthSq() < 1e-20) n.set(1, 0, 0); n.normalize().multiplyScalar(th * (1 - 0.8 * Math.max(Math.abs(p), Math.abs(q)) ** 6));
    P.push(c.clone().add(n)); Q.push(c.clone().sub(n));
  }
  [...P, ...Q].forEach((v) => pos.push(v.x, v.y, v.z));
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * w + j, b = a + w; idx.push(a, b, a + 1, b, b + 1, a + 1, K + a, K + a + 1, K + b, K + b, K + a + 1, K + b + 1); }
  const edge = (a: number, b: number) => idx.push(a, b, K + a, b, K + b, K + a);
  for (let i = 0; i < N; i++) { edge(i * w, (i + 1) * w); edge((i + 1) * w + M, i * w + M); }
  for (let j = 0; j < M; j++) { edge(j + 1, j); edge(N * w + j, N * w + j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); g.computeVertexNormals(); smoothNormals(g); g.computeBoundingSphere(); return g;
};
/** a part whose mesh is rebuilt from the props of this frame */
export const live = (bone: string, role: string, g: THREE.BufferGeometry, hull = 1): Baked => ({ key: `live:${bone}:${role}:${hull}`, bone, role, hull, fine: false, g });
/** rebuilds live parts when `key` changes and frees the old ones */
export const useLive = (key: string, make: () => Baked[]): Baked[] => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const l = useMemo(make, [key]);
  useEffect(() => () => l.forEach((b) => b.g.dispose()), [l]);
  return l;
};

// ================================================================ the bowl
const BC = 0.14, BR = 0.15, WATER = 0.215, NECK = 0.258;
const ballR = (y: number, r = BR) => Math.sqrt(Math.max(0, r * r - (y - BC) ** 2));
const profile = (r: number, y0: number, y1: number, n = 30): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / n; return [ballR(y, r), y]; });
const revolve = (key: string, pts: [number, number][]) => geo(`an18:rev:${key}`, () => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64); g.computeVertexNormals(); return g; });
const V = /* glsl */ `
varying vec3 vN; varying vec3 vV; varying vec3 vO;
void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -m.xyz; vO = position; gl_Position = projectionMatrix * m; }`;
const FR = (body: string) => /* glsl */ `
uniform float uGain; uniform vec3 uC; uniform vec3 uE; uniform vec4 uA; uniform float uT;
varying vec3 vN; varying vec3 vV; varying vec3 vO;
#include <common>
${UNTONE_GLSL}
float band(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) * (1.0 - smoothstep(b - s, b + s, x)); }
void main() {
  vec3 v = normalize(vV), n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  float f = 1.0 - clamp(abs(dot(n, v)), 0.0, 1.0);
  vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), v)), up = cross(v, rt);
  vec2 p = vec2(dot(n, rt), dot(n, up)); float r = length(p), an = atan(p.y, p.x + 1e-6);
  vec3 col = uC; float a = uA.x;
  ${body}
  gl_FragColor = vec4(untoneNeutral(col * uGain), clamp(a, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const BODY = {
  // uA = flat alpha, rim alpha, line alpha, highlight alpha
  glass: `a += uA.y * f * f; float l = smoothstep(0.78, 0.95, f); col = mix(col, uE, max(l, 0.5 * f)); a = mix(a, uA.z, l);
    float h = band(r, 0.66, 0.80, 0.02) * band(an, 2.15, 2.72, 0.04) + band(r, 0.66, 0.80, 0.02) * band(an, 2.88, 3.02, 0.03) + 0.7 * band(r, 0.80, 0.86, 0.015) * band(an, -0.95, -0.35, 0.05); h *= 1.0 - smoothstep(0.222, 0.236, vO.y);
    col = mix(col, vec3(1.0, 0.985, 0.94), clamp(h, 0.0, 1.0)); a = max(a, h * uA.w);`,
  water: `a += uA.y * f * f; col = mix(col, uE, smoothstep(0.4, 1.0, f));`,
  top: `float q = length(vO.xz) / 0.13; float w = sin(vO.x * 34.0 + 1.1 * sin(vO.z * 31.0 + uT * 1.1) + uT * 1.3) * sin(vO.z * 78.0 + 1.2 * sin(vO.x * 27.0 - uT * 0.9)); a += uA.y * smoothstep(0.55, 0.9, w) + uA.z * smoothstep(0.86, 0.99, q); col = mix(col, uE, smoothstep(0.55, 0.9, w));`,
};
type ShellKind = keyof typeof BODY;
const Shell: React.FC<{ g: THREE.BufferGeometry; m: THREE.Matrix4; kind: ShellKind; c: string; e: string; a: [number, number, number, number]; order: number; side?: THREE.Side; t?: number }> = ({ g, m, kind, c, e, a, order, side = THREE.FrontSide, t = 0 }) => {
  const st = useContext(StageCtx), cl = CARD_LOOK[st?.look ?? "day"] ?? CARD_LOOK.day;
  const M = useMemo(() => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: FR(BODY[kind]), transparent: true, depthWrite: false, side, uniforms: { uGain: { value: 1 }, uC: { value: new THREE.Color() }, uE: { value: new THREE.Color() }, uA: { value: new THREE.Vector4() }, uT: { value: 0 } } }), [kind, side]);
  useEffect(() => () => M.dispose(), [M]);
  M.uniforms.uGain.value = cl.gain; M.uniforms.uC.value.set(c); M.uniforms.uE.value.set(e); M.uniforms.uA.value.set(...a); M.uniforms.uT.value = t;
  return <mesh geometry={g} material={M} matrixAutoUpdate={false} matrix={m} layers={NOINK} renderOrder={order} />;
};

// ---------------------------------------------------------------- gravel, castle, weed
const GRAVEL = ["g0", "g1", "g2", "g3", "g4"];
const CZ = -0.026;                                                            // the castle stands a little behind the middle
const sceneryParts = (): Part[] => {
  const P: Part[] = [], r = rng(18), inR = BR - 0.004;
  P.push({ bone: "still", role: "bed", g: lathe("an18:bed", [[0.0001, 0.005], [ballR(0.005, inR - 0.002), 0.005], ...profile(inR - 0.002, 0.009, 0.036, 8), [0.09, 0.04], [0.05, 0.044], [0.0001, 0.045]], 1, 1, 48), hull: 0 });
  const put = (x: number, y: number, z: number, i: number) => { const s = 0.0062 + 0.0028 * r(); P.push({ bone: "still", role: GRAVEL[i % 5], g: sblob(s, s * 0.78, s * 0.9, 2.4, 0.12, 100 + (i % 6), 9), m: mul(T(x, y, z), Ry(r() * 360), Rx(r() * 30)), hull: 0.25 }); };
  let i = 0;
  for (const [y, n] of [[0.0095, 26], [0.0175, 32], [0.026, 37], [0.0345, 41]] as [number, number][]) for (let k = 0; k < n; k++) { const a = ((k + 0.5 * (i % 2) + 0.3 * r()) / n) * TAU, R = ballR(y, inR) - 0.0085; put(Math.sin(a) * R, y + 0.002 * r(), Math.cos(a) * R, i + Math.floor(r() * 5)); i++; }
  for (let k = 0; k < 170; k++) { const R = 0.104 * Math.sqrt((k + 0.5) / 170), a = k * 2.39996; if (Math.hypot(Math.sin(a) * R, Math.cos(a) * R - CZ) < 0.03) continue; put(Math.sin(a) * R, 0.0445 - 0.05 * R + 0.002 * r(), Math.cos(a) * R, i + Math.floor(r() * 5)); i++; }
  // the castle: a gatehouse with a real arch, two round towers with cone roofs, a flag
  const C = (role: string, g: THREE.BufferGeometry, m: THREE.Matrix4, hull = 0.5) => P.push({ bone: "still", role, g, m: mul(T(0, 0.04, CZ), m), hull });
  C("stone", rbox(0.05, 0.054, 0.024, 0.0015), T(0, 0.024, 0));
  for (const x of [-0.0135, 0, 0.0135]) C("stone", rbox(0.0075, 0.013, 0.02, 0.001), T(x, 0.054, 0));
  for (const k of [1, -1]) C("dark", geo(`an18:arch${k}`, () => sheet((p, q) => { const h = -0.004 + 0.0375 * (p + 1) / 2, w = 0.0115 * Math.sqrt(Math.max(0.0025, h < 0.022 ? 1 : 1 - ((h - 0.022) / 0.0116) ** 2)); return new THREE.Vector3(q * w, h, k * 0.0122); }, 0.0013, 22, 8)), T(0, 0.004, 0), 0.5);
  for (const [n, k] of [[0, 1], [1, -1]]) {
    const h = k > 0 ? 0.072 : 0.058;
    C("stone", lathe(`an18:tower${n}`, [[0.0001, 0], [0.0145, 0], [0.013, h - 0.008], [0.0165, h - 0.003], [0.0165, h + 0.004], [0.0001, h + 0.004]], 1, 1, 24), T(k * 0.03, 0, 0));
    C("roof", lathe(`an18:roof${n}`, [[0.0001, 0], [0.0195, 0], [0.0185, 0.003], [0.0001, 0.031]], 1, 1, 24), T(k * 0.03, h + 0.003, 0));
    C("dark", sblob(0.0042, 0.0065, 0.003, 2.6, 0, 5, 12), T(k * 0.0305, h - 0.022, 0.0128), 0);
  }
  // the weed: three ribbons right behind the lower tower
  return P;
};
const weed = (t: number): Baked[] => ([[-0.05, -0.052, 0.145, 0], [-0.034, -0.06, 0.115, 1.7], [-0.058, -0.036, 0.09, 3.1]] as [number, number, number, number][]).map(([x, z, h, ph], i) => live(`weed${i}`, i === 1 ? "weed2" : "weed", sheet((p, q) => {
  const u = (p + 1) / 2, w = 0.0085 * Math.sin(Math.PI * Math.min(0.97, 0.16 + 0.84 * u)) + 0.0006, s = Math.sin(u * 7 - t * 1.5 + ph);
  return new THREE.Vector3(x + q * w + 0.006 * u * s, 0.036 + h * u, z + 0.003 * u * Math.cos(u * 6 + ph) + q * q * 0.002);
}, 0.0011, 18, 4), 0.5));

// ================================================================ the fish (fish space: head to +z, metres)
const HB: V3 = [0.0315, 0.0345, 0.04], EYE = { x: 0.0215, y: 0.0125, z: 0.0265, yaw: 20, r: [0.0165, 0.0178, 0.0135] as V3 };
const LIP = 8, lipAB = (m: number): [number, number] => [0.0125 - 0.0012 * m, 0.0034 + 0.0092 * m];
const SIDES = [["L", 1], ["R", -1]] as ["L" | "R", 1 | -1][];
const fin = (key: string, len: number, spread: number) => geo(`an18:fin:${key}`, () => sheet((p, q) => { const s = (p + 1) / 2, a = q * spread * (0.55 + 0.45 * s), L = len * (1 - 0.18 * q * q + 0.05 * Math.cos(q * 9)); return new THREE.Vector3(0.0025 * s * Math.sin(q * 5), Math.sin(a) * s * L + q * 0.004 * (1 - s), -Math.cos(a) * s * L); }, 0.0011, 10, 12));
const fishParts = (): Part[] => {
  const s = blobSurf(...HB, 2.25), P: Part[] = [{ bone: "body", role: "fur", g: sblob(...HB, 2.25, 0.02, 11, 40) }];
  P.push({ bone: "body", role: "light", g: decal("an18:belly", s, 0, -58, 0.21, 34, 0.0011), hull: 0 });
  P.push({ bone: "body", role: "patch", g: decal("an18:back", s, 1, 60, 0.3, 27, 0.0011), hull: 0 });
  P.push({ bone: "body", role: "fin", hull: 0.5, g: geo("an18:dorsal", () => sheet((p, q) => { const u = (p + 1) / 2, v = (q + 1) / 2, z = 0.014 - 0.046 * u, y = HB[1] * Math.sqrt(Math.max(0.05, 1 - (z / 0.0405) ** 2)) - 0.004, h = 0.027 * Math.sin(Math.PI * (0.2 + 0.72 * u)) * (1 + 0.07 * Math.cos(u * 26)); return new THREE.Vector3(0.002 * v * u, y + v * h, z - v * 0.016); }, 0.0017, 18, 6)) });
  for (const [n, k] of SIDES) {
    for (const [i, [u, a]] of ([[0.5, 14], [0.5, -14], [0.63, 0], [0.63, -25], [0.75, 14], [0.75, -13]] as [number, number][]).entries()) {
      const pts = [-1, -0.5, 0, 0.5, 1].map((q) => { const uu = k * (u + 0.035 * (1 - q * q)), aa = ((a + q * 10) * Math.PI) / 180; return s.P(uu, aa).addScaledVector(s.N(uu, aa), 0.0002).toArray() as V3; });
      P.push({ bone: "body", role: "patch", g: strand(`an18:scale${n}${i}`, pts, s.N(k * u, 0).toArray() as V3, [0.0004, 0.0012, 0.0004], [0.0008, 0.0011, 0.0008], 4, 8), hull: 0 });
    }
    P.push({ bone: `pec${n}`, role: "fin", g: fin("pec", 0.034, 0.75), hull: 0.5 }, { bone: `pel${n}`, role: "fin", g: fin("pel", 0.022, 0.55), hull: 0.5 });
    P.push(...eyeParts(n, "patch", [38, 38], [27, 27]));
    P.push({ bone: `brow${n}`, role: "brow", hull: 0.25, g: strand(`an18:brow${n}`, [-46, -24, 0, 24, 46].map((d) => { const a = (d * Math.PI) / 180, e = ((60 - 0.006 * d * d) * Math.PI) / 180; return [1.27 * Math.sin(a) * Math.cos(e) * 1.15, 1.27 * Math.sin(e), 1.27 * Math.cos(a) * Math.cos(e)] as V3; }), [0, 0.8, 0.6], [0.05, 0.15, 0.17, 0.15, 0.05], [0.05, 0.13, 0.14, 0.13, 0.05], 4, 10) });
  }
  for (const c of [0, 1]) for (let i = 0; i <= LIP; i++) {
    const m = i / LIP, [a, b] = lipAB(m), g = geo(`an18:lip${c}${i}`, () => {
      const at = (f: number) => { const x = a * Math.cos(f); return new THREE.Vector3(x, b * Math.sin(f) + c * 34 * x * x, -26 * x * x); }, n = 40, k = 10, pos: number[] = [], idx: number[] = [];
      for (let u = 0; u < n; u++) { const f = (u / n) * TAU, p = at(f), tg = at(f + 1e-3).sub(at(f - 1e-3)).normalize(), z = new THREE.Vector3(0, 0, 1).addScaledVector(tg, -tg.z).normalize(), o = tg.clone().cross(z), r = (0.0036 + 0.0014 * Math.abs(Math.sin(f)) + (Math.sin(f) < 0 ? 0.0006 : 0)) * (1 - 0.2 * m); for (let v = 0; v < k; v++) { const h = (v / k) * TAU, q = p.clone().addScaledVector(o, Math.cos(h) * r).addScaledVector(z, Math.sin(h) * r); pos.push(q.x, q.y, q.z); } }
      for (let u = 0; u < n; u++) for (let v = 0; v < k; v++) { const A = u * k + v, B = ((u + 1) % n) * k + v, C = u * k + ((v + 1) % k), D = ((u + 1) % n) * k + ((v + 1) % k); idx.push(A, B, C, B, D, C); }
      const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals();
      // the outside of the ring looks away from its middle line
      const p0 = at(0), v0 = new THREE.Vector3(pos[0], pos[1], pos[2]).sub(p0), n0 = new THREE.Vector3().fromBufferAttribute(q.attributes.normal as THREE.BufferAttribute, 0); if (n0.dot(v0) < 0) { for (let j = 0; j < idx.length; j += 3) { const w = idx[j]; idx[j] = idx[j + 1]; idx[j + 1] = w; } q.setIndex(idx); q.computeVertexNormals(); }
      smoothNormals(q); q.computeBoundingSphere(); return q;
    });
    P.push({ bone: `lip${c}${i}`, role: "lip", g, hull: 0.5 });
  }
  P.push({ bone: "cav", role: "mouth", g: sblob(1, 1, 1, 2, 0, 5, 20), hull: 0 }, { bone: "tongue", role: "pink", g: sblob(1, 1, 1, 2, 0, 6, 16), hull: 0 });
  return P;
};
/** the veil tail: bend = how far it swings to her left (deg) */
const tail = (t: number, bend: number, amp: number): Baked[] => {
  const F = (lift: number) => (p: number, q: number) => {
    const s = (p + 1) / 2, a = q * 1.12, L = (0.047 + 0.03 * Math.abs(q) ** 1.4) * (1 + 0.035 * Math.cos(q * 15)), r = s * L, d = Math.cos(a) * r, b = ((bend + amp * 15 * Math.sin(t * 5.2 - s * 1.7)) * Math.PI / 180) * (0.35 + 0.65 * s);
    const x = s * (0.0045 * Math.sin(q * 7.5 + 0.6) + 0.004 * amp * Math.sin(t * 4.1 - s * 3 + q * 2.2)) + lift;
    return new THREE.Vector3(d * Math.sin(b) + x * Math.cos(b), 0.002 + 0.0085 * q * (1 - s) + Math.sin(a) * r * 1.06 - 0.01 * s * s, -0.0345 - d * Math.cos(b) + x * Math.sin(b));
  };
  const f = F(0), ray = (c: number, w: number, s0: number, s1: number) => sheet((p, q) => f(mix(s0, s1, (p + 1) / 2) * 2 - 1, c + q * w * (1 - 0.55 * Math.abs(p) ** 3)), 0.0019, 12, 3);
  return [live("tail", "fin", sheet(f, 0.0013, 16, 34), 0.5), ...[-0.78, -0.4, 0, 0.4, 0.78].map((c, i) => ({ ...live("tail", "patch", ray(c, 0.032, 0.05, 0.72 + 0.1 * Math.abs(c)), 0), key: `ray${i}` }))];
};

const FRONT = 0.15;
/** 1 while she faces the viewer at the front glass, 0 on the way round */
const facing = (u: number) => 1 - smooth(Math.min(u, 1 - u) / FRONT);
/** fish space -> bowl space */
export const fishMatrix = (lap: number, t: number, look: [number, number] = [0, 0], wiggle = 0) => {
  const u = clamp01(lap), w = facing(u), a = u * TAU, R = mix(0.092, 0.07, w), back = 0.5 - 0.5 * Math.cos(a);
  const y = mix(0.147, 0.137, back) + 0.0025 * Math.sin(t * 2.1) + wiggle * 0.004 * Math.sin(t * 17), yaw = 360 * u + 90 * (1 - w) + look[0] * 0.5 + (2 + 9 * wiggle) * Math.sin(t * (wiggle > 0.05 ? 21 : 2.6));
  return mul(T(Math.sin(a) * R, y, Math.cos(a) * R), Ry(yaw), Rx(-look[1] * 0.45), Rz((1 - w) * 7 + wiggle * 5 * Math.sin(t * 21 + 1)));
};
export type FishMood = "excited" | "blank" | "happy" | "thinking";
const MOODS: Record<FishMood, { open: number; pupil: number; apart: number; gaze: [number, number]; brow: [number, number, number, number]; rest: number; tilt: number; smile: 0 | 1; mx: number }> = {
  //                 lids        pupils                                    brow: raise L, R, tilt L, R (+ = inner end up)
  excited: { open: 62, pupil: 1.12, apart: 0, gaze: [0, 3], brow: [20, 20, 6, 6], rest: 0.12, tilt: 5, smile: 1, mx: 0 },
  blank: { open: 74, pupil: 0.62, apart: 15, gaze: [0, 2], brow: [16, 16, 20, 20], rest: 0.2, tilt: 22, smile: 0, mx: 0 },
  happy: { open: 60, pupil: 1.05, apart: 0, gaze: [0, 0], brow: [18, 18, 14, 14], rest: 0, tilt: 16, smile: 1, mx: 0 },
  thinking: { open: 30, pupil: 0.95, apart: 0, gaze: [16, 17], brow: [24, -10, 10, -16], rest: 0, tilt: 4, smile: 0, mx: -0.0035 },
};
const fishBones = (t: number, look: [number, number], mouth: number, mood: FishMood, wiggle: number, blink: number, w: number): Bones => {
  const I = new THREE.Matrix4(), B: Bones = { body: I, tail: I }, q = MOODS[mood], m = Math.max(q.rest, clamp01(mouth)), fl = 14 * Math.sin(t * (4.2 + 9 * wiggle));
  for (const [n, k] of SIDES) {
    B[`pec${n}`] = mul(T(k * 0.0285, -0.012, 0.004), Ry(-k * (42 + fl)), Rx(24), Rz(k * 42)); B[`pel${n}`] = mul(T(k * 0.012, -0.0305, -0.006), Ry(-k * (18 + 0.4 * fl)), Rx(-38));
    const at = mul(T(k * EYE.x, EYE.y, EYE.z), Ry(k * EYE.yaw), Rx(-3));
    eyeBones(B, n, at, EYE.r, [look[0] * 0.55 + q.gaze[0] - k * EYE.yaw * 0.72 + k * q.apart, look[1] * 0.55 + q.gaze[1]], blink, q.open, 58, q.tilt);
    B[`pup${n}`] = B[`pup${n}`].clone().multiply(S(q.pupil, q.pupil, 1));
    const i = k > 0 ? 0 : 1; B[`brow${n}`] = mul(at, S(...EYE.r), Rz(k * q.brow[2 + i] * -1), Rx(-q.brow[i] + 16 * blink));
  }
  const i = Math.round(m * LIP), [a, b] = lipAB(i / LIP), at = mul(T(q.mx, -0.0135 - 0.0068 * m, 0.0405 - 0.002 * m), Rx(4));
  B[`lip${q.smile}${i}`] = at; B.cav = mul(at, T(0, q.smile * 0.0012, -0.0035), S(a, b + 0.0008, 0.0056)); B.tongue = m > 0.3 ? mul(at, T(0, -b * 0.55, -0.0012), S(a * 0.62, b * 0.42, 0.0042)) : HIDE;
  void w; return B;
};
/** bowl space, scale 1, lap 0, look [0, 0] */
export const FISH: { eyes: V3; mouth: V3; face: V3; water: number; top: number; r: number } = { eyes: [0, 0.16, 0.108], mouth: [0, 0.133, 0.115], face: [0, 0.147, 0.11], water: WATER, top: 0.27, r: BR };
const C_STILL = { bed: "#6b5a78", g0: "#e8604c", g1: "#f3b83e", g2: "#3f8fb8", g3: "#f4ead2", g4: "#8a6bb0", stone: "#b9a9c4", roof: "#c8566b", dark: "#40324c", weed: "#4f9a4a", weed2: "#77b552" };
const C_FISH = { fur: "#f7862a", patch: "#dd5a1f", light: "#ffcb7a", fin: "#ffa851", brow: "#8f2f12", lip: "#f2604a", mouth: "#5e1a1c", pink: "#f0918c", white: "#fffaf0", iris: "#7a3a18", ink: INK };

export type FishBowlProps = { position?: V3; rotationY?: number; scale?: number; t: number; lap?: number; look?: [number, number]; mouth?: number; mood?: FishMood; wiggle?: number; bubbles?: number; blink?: number; shadows?: boolean };
export const FishBowl: React.FC<FishBowlProps> = ({ position, rotationY, scale, t, lap = 0, look = [0, 0], mouth = 0, mood = "excited", wiggle = 0, bubbles = 0.5, blink, shadows = true }) => {
  const root = place(position, rotationY, scale), w = facing(clamp01(lap)), fm = fishMatrix(lap, t, look, wiggle), fish = root.clone().multiply(fm), I = useMemo(() => new THREE.Matrix4(), []);
  const bend = mix(24, 66, w), veil = useLive(`tail:${t.toFixed(4)}:${bend.toFixed(2)}:${wiggle}`, () => tail(t, bend, 1 + 0.6 * wiggle)), weeds = useLive(`weed:${t.toFixed(4)}`, () => weed(t));
  const still = bake("an18:still", sceneryParts), body = bake("an18:fish", fishParts), at = new THREE.Vector3().setFromMatrixPosition(fm);
  const bub = Array.from({ length: 12 }, (_, i) => {
    if (i >= Math.round(bubbles * 12)) return null;
    const talk = i % 3 === 0 && w > 0.9, sp = 0.055 + 0.012 * (i % 4), y0 = talk ? 0.142 : 0.055, H = WATER - 0.004 - y0, q = (t * sp) / H + i * 0.391, u = q - Math.floor(q), y = y0 + H * u, r = (0.0032 + 0.0011 * (i % 3)) * (0.75 + 0.35 * u) * smooth(u * 9) * smooth((1 - u) * 25);
    const x = (talk ? 0.012 : 0.052 + 0.006 * (i % 2)) + 0.004 * Math.sin(y * 70 + i), z = talk ? 0.129 - 0.03 * u : -0.03 + 0.005 * (i % 3), d = Math.hypot(x - at.x, z - at.z, y - at.y);
    return r < 4e-4 || (!talk && d < 0.058) ? null : <Shell key={i} g={geo("an18:bub", () => new THREE.SphereGeometry(1, 20, 14))} m={mul(root, T(x, y, z), S(r))} kind="glass" c="#e8fbfb" e="#fdffff" a={[0.3, 0.4, 0.95, 0.95]} order={12} />;
  });
  return (<>
    <Print model={still} bones={{ still: I }} root={root} colors={C_STILL} line={0.0028} mid={[0, 0.06, 0]} shadows={shadows} />
    <Print model={weeds} bones={{ weed0: I, weed1: I, weed2: I }} root={root} colors={C_STILL} line={0.0028} mid={[-0.04, 0.1, -0.05]} shadows={shadows} />
    <Print model={[...body, ...veil]} bones={fishBones(t, look, mouth, mood, wiggle, blink ?? autoBlink(t, 7, 3.9), w)} root={fish} colors={C_FISH} line={0.0034} mid={[0, 0, 0]} shadows={shadows} />
    <Shell g={revolve("wb", profile(BR - 0.003, 0.004, WATER))} m={root} kind="water" c="#86cdd4" e="#5fb0bd" a={[0.3, 0.1, 0, 0]} order={10} side={THREE.BackSide} />
    {bub}
    <Shell g={geo("an18:surf", () => { const g = new THREE.CircleGeometry(ballR(WATER, BR - 0.004), 64); g.rotateX(-Math.PI / 2); return g; })} m={root.clone().multiply(T(0, WATER, 0))} kind="top" c="#a9e2e6" e="#f2ffff" a={[0.32, 0.2, 0.4, 0]} order={13} side={THREE.DoubleSide} t={t} />
    <Shell g={geo("an18:men", () => { const g = new THREE.TorusGeometry(ballR(WATER, BR - 0.0025), 0.0013, 8, 72); g.rotateX(Math.PI / 2); return g; })} m={root.clone().multiply(T(0, WATER, 0))} kind="water" c="#effdfd" e="#ffffff" a={[0.8, 0.2, 0, 0]} order={14} />
    <Shell g={revolve("wf", profile(BR - 0.003, 0.004, WATER))} m={root} kind="water" c="#8fd4da" e="#5aa9b6" a={[0.05, 0.22, 0, 0]} order={15} />
    <Shell g={revolve("glass", [[0.0001, 0.0006], [0.05, 0.0006], ...profile(BR, 0.002, NECK, 48), [ballR(NECK) + 0.0015, NECK + 0.006]])} m={root} kind="glass" c="#e4f6f6" e="#4f8792" a={[0.03, 0.2, 0.8, 0.62]} order={16} />
    <Shell g={geo("an18:rim", () => { const g = new THREE.TorusGeometry(ballR(NECK) + 0.002, 0.0046, 12, 72); g.rotateX(Math.PI / 2); return g; })} m={root.clone().multiply(T(0, NECK + 0.008, 0))} kind="water" c="#d8f1f2" e="#4f8792" a={[0.6, 0.35, 0, 0]} order={17} />
  </>);
};
