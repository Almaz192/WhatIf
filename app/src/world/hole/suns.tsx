// What If 07 "Black Hole" (agent D): four million suns squeezed into one ball, and the starlight bent into a ring.
//   <SunSwarm q dq center swallow gain? />  thousands of small glowing suns that swirl in from all sides and fall into `center`:
//       q 0..1 = the whole fall (0 = spread over the frame, already drifting in; 1 = all swallowed), dq = change of q per
//       frame. Every sun is a pure function of q and its index (no per-frame random), never smaller than ~4 px, drawn as a
//       short streak along its own motion, so nothing sparkles or strobes.
//   <SunBall center r hot black t />  the ball they make: hot = glow, black 0..1 = blackness eats it from the middle out
//   <RingArcs dir radius k fade? />  stars behind the ball smear into arcs on a circle of `radius` degrees round `dir` and
//       close into a full ring at k = 1 (at infinity, additive, behind everything; pair with <HoleSky ring={..}>)
//   <SkyPatch dir r rim? />  everything goes black except a round patch of sky of radius r degrees around `dir` (the edge
//       of the black hole closing behind you); stars = its own stars, which crowd together as it shrinks; fill = soft light
// All layers blend but are flagged transparent: false on purpose: three draws them in the opaque list, in renderOrder (after
// the sky, before everybody), so the light never lands on top of a helmet or a suit.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";

type V3 = [number, number, number];
const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------------------------------------------------------- the swarm
const SW_V = /* glsl */ `
attribute vec3 aA, aB, aC; attribute vec2 aS;
uniform vec2 uRes; uniform float uMin;
varying vec2 vP; varying vec3 vC; varying float vL, vR, vI;
void main() {
  vec4 a = projectionMatrix * viewMatrix * vec4(aA, 1.0), b = projectionMatrix * viewMatrix * vec4(aB, 1.0);
  vec2 pa = a.xy / max(a.w, 1e-3) * uRes * 0.5, pb = b.xy / max(b.w, 1e-3) * uRes * 0.5;
  float ppm = projectionMatrix[1][1] * 0.5 * uRes.y / max(b.w, 1e-3);
  float want = aS.x * ppm, r = max(want, uMin);              /* glow radius in px, never below uMin */
  vec2 d = pb - pa; float L = length(d); vec2 t = L > 0.01 ? d / L : vec2(1.0, 0.0), n = vec2(-t.y, t.x);
  float L2 = min(L, r * 3.0);
  vP = vec2(position.x * (L2 * 0.5 + r), position.y * r);
  vL = L2 * 0.5; vR = r; vC = aC;
  vI = aS.y * (1.0 - 0.35 * L2 / (L2 + 2.0 * r)) * mix(0.75, 1.0, clamp(want / uMin, 0.0, 1.0));
  vec2 c = (pa + pb) * 0.5 + t * vP.x + n * vP.y;
  gl_Position = vec4(c / (uRes * 0.5) * b.w, b.z, b.w);
}`;
const SW_F = /* glsl */ `
uniform float uCore; varying vec2 vP; varying vec3 vC; varying float vL, vR, vI;
void main() {
  float r = length(vec2(max(abs(vP.x) - vL, 0.0), vP.y)) / max(vR, 1e-3);
  float q = r * r, cut = clamp(1.0 - q, 0.0, 1.0);
  vec3 c = (vC * vC * exp(-q * 5.5) * 0.62 + vC * exp(-q * 22.0) * 0.7 * mix(0.6, 1.0, uCore) + vec3(1.0, 0.95, 0.82) * exp(-q * 60.0) * 1.1 * uCore) * cut;
  float e = abs(vP.x) / max(vL + vR * 0.5, 1e-3);             /* streaks thin out toward both ends (no hard dashes) */
  c *= mix(1.0, 1.15 * (1.0 - smoothstep(0.1, 1.0, e)), clamp(vL / max(vR, 1e-3), 0.0, 1.0));
  gl_FragColor = vec4(c * vI, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const N = 9000;
type Sun = { r0: number; a0: number; h: number; d: number; s: number; c: V3; w: number; b: number };
let SUNS: Sun[] | null = null;
const suns = () => SUNS ??= Array.from({ length: N }, (_, i) => {
  const big = i < 46, mid = i < 700, k = hash(i, 5);
  const c: V3 = k < 0.5 ? [1, 0.64, 0.24] : k < 0.78 ? [1, 0.8, 0.46] : k < 0.92 ? [1, 0.42, 0.14] : [0.6, 0.78, 1];
  return {
    r0: 1.3 + 8.7 * Math.sqrt(hash(i, 1)), a0: hash(i, 2) * Math.PI * 2, h: hash(i, 3) + hash(i, 7) - 1, d: hash(i, 4),
    s: big ? 0.2 + 0.13 * hash(i, 6) : mid ? 0.085 + 0.07 * hash(i, 6) : 0.03 + 0.035 * hash(i, 6), c, w: 0.8 + 0.5 * hash(i, 8), b: 0.6 + 0.6 * hash(i, 9),
  };
});
/** where a sun is at progress q (swarm space: the swirl plane is x-y, z = depth); returns its distance to the middle */
const sunAt = (s: Sun, q: number, out: THREE.Vector3) => {
  const w = clamp01(q * 1.22 - 0.22 * s.d), fall = 0.26 * w + 0.74 * w * w * w, R = s.r0 * (1 - fall);
  const ang = s.a0 + s.w * (1.25 / (0.22 + R / s.r0) - 1.02) + q * 0.35;
  out.set(Math.cos(ang) * R, Math.sin(ang) * R, s.h * 4.2 * (R / s.r0) * (0.35 + 0.65 * (1 - fall)));
  return R;
};
export type SunSwarmProps = { q: number; dq: number; center?: V3; scale?: number; tilt?: V3; gain?: number; core?: number; res?: [number, number]; swallow?: number };
export const SunSwarm: React.FC<SunSwarmProps> = ({ q, dq, center = [0, 0, 0], scale = 1, tilt = [-0.62, 0.22, 0.25], gain = 1, core = 1, res = [1080, 1920], swallow = 0.5 }) => {
  const mesh = useMemo(() => {
    const g = new THREE.PlaneGeometry(2, 2);
    for (const k of ["aA", "aB", "aC"]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute("aS", new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2));
    const m = new THREE.ShaderMaterial({
      uniforms: { uRes: { value: new THREE.Vector2(1080, 1920) }, uMin: { value: 6 }, uCore: { value: 1 } }, vertexShader: SW_V, fragmentShader: SW_F,
      transparent: false, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    });
    const im = new THREE.InstancedMesh(g, m, N);
    im.frustumCulled = false; im.renderOrder = -20;
    return im;
  }, []);
  useEffect(() => () => { mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); mesh.dispose(); }, [mesh]);
  ((mesh.material as THREE.ShaderMaterial).uniforms.uRes.value as THREE.Vector2).set(...res);
  (mesh.material as THREE.ShaderMaterial).uniforms.uCore.value = core;
  const at = (k: string) => mesh.geometry.getAttribute(k) as THREE.InstancedBufferAttribute;
  const A = at("aA"), B = at("aB"), Cc = at("aC"), Sz = at("aS");
  const M = new THREE.Matrix4().compose(new THREE.Vector3(...center), new THREE.Quaternion().setFromEuler(new THREE.Euler(...tilt)), new THREE.Vector3().setScalar(scale));
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  suns().forEach((s, i) => {
    sunAt(s, q - dq * 0.4, a);
    const R = sunAt(s, q + dq * 0.4, b);
    a.applyMatrix4(M); b.applyMatrix4(M);
    A.setXYZ(i, a.x, a.y, a.z); B.setXYZ(i, b.x, b.y, b.z); Cc.setXYZ(i, ...s.c);
    const left = clamp01((R - swallow) / 0.5);                      // melts into the ball
    Sz.setXY(i, s.s * scale * 2.4 * (0.5 + 0.5 * left), s.b * gain * left);
  });
  for (const x of [A, B, Cc, Sz]) x.needsUpdate = true;
  return <primitive object={mesh} />;
};

// ---------------------------------------------------------------- the ball
const BB_V = /* glsl */ `
uniform float uR; varying vec2 vP;
void main() {
  vP = position.xy;
  vec4 v = viewMatrix * vec4(vec3(modelMatrix[3]), 1.0); v.xy += position.xy * uR;
  gl_Position = projectionMatrix * v;
}`;
const BALL_F = /* glsl */ `
uniform float uHot, uBlack, uT, uExt; varying vec2 vP;
float h1(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main() {
  float r = length(vP) * uExt, px = fwidth(r);                /* r = 1 at the edge of the ball */
  float disc = 1.0 - smoothstep(1.0 - px, 1.0 + px, r);
  float z = sqrt(clamp(1.0 - r * r, 0.0, 1.0));
  vec3 s = vec3(vP * uExt, z);
  float gr = 0.8 + 0.8 * n3(s * 5.0 + vec3(uT * 0.4, 0.0, uT * 0.25)) * n3(s * 2.0 + 4.0);
  float z2 = z * z;
  vec3 hot = (mix(vec3(0.85, 0.26, 0.03), vec3(1.0, 0.66, 0.2), z2) + vec3(1.0, 0.85, 0.55) * 0.5 * z2 * z2 * z2) * gr;
  float front = uBlack * 1.25;                                 /* blackness spreads from the middle to the rim */
  float b = uBlack <= 0.0 ? 0.0 : 1.0 - smoothstep(front - 0.3, front, r);
  float e = clamp(abs(r - front + 0.1) / 0.22, 0.0, 1.0);
  vec3 ember = vec3(1.0, 0.22, 0.04) * (1.0 - e * e * (3.0 - 2.0 * e));
  vec3 col = hot * uHot * (1.0 - b) * (1.0 - 0.5 * uBlack) + ember * uHot * 1.2 * step(0.001, uBlack) * (1.0 - smoothstep(0.8, 1.0, uBlack));
  float o = max(r - 1.0, 0.0), fade = clamp(1.0 - (r - 1.0) / max(uExt - 1.0, 0.01), 0.0, 1.0);
  vec3 halo = vec3(1.0, 0.46, 0.13) * (exp(-o * 6.0) * 0.62 + exp(-o * 1.7) * 0.26) * fade * fade * uHot * (1.0 - 0.85 * uBlack);
  gl_FragColor = vec4(col * disc + halo * (1.0 - disc), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.a = disc;                                       /* opaque inside, pure light outside */
}`;
export const SunBall: React.FC<{ center?: V3; r: number; hot?: number; black?: number; t?: number; ext?: number }> = ({ center = [0, 0, 0], r, hot = 1, black = 0, t = 0, ext = 5 }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uR: { value: 1 }, uHot: { value: 1 }, uBlack: { value: 0 }, uT: { value: 0 }, uExt: { value: 5 } }, vertexShader: BB_V, fragmentShader: BALL_F,
    transparent: false, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }), []);
  const g = useMemo(() => new THREE.PlaneGeometry(2, 2), []);
  useEffect(() => () => { m.dispose(); g.dispose(); }, [m, g]);
  m.uniforms.uR.value = r * ext; m.uniforms.uHot.value = hot; m.uniforms.uBlack.value = black; m.uniforms.uT.value = t; m.uniforms.uExt.value = ext;
  return <mesh geometry={g} material={m} position={center} renderOrder={-10} frustumCulled={false} />;
};

// ---------------------------------------------------------------- full-screen sky layers (at infinity)
const SKY_V = /* glsl */ `
varying vec3 vDir;
void main() {
  vec4 v = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0); v /= v.w;
  vDir = transpose(mat3(viewMatrix)) * (v.xyz / max(abs(v.z), 1e-6));
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
const NA = 13;
const ARC_F = /* glsl */ `
precision highp float;
uniform vec3 uH; uniform float uR, uG, uPx; uniform vec4 uA[${NA}]; varying vec3 vDir;   /* uA: angle, half length, radius factor, brightness */
void main() {
  vec3 d = normalize(vDir); float ct = clamp(dot(d, uH), -1.0, 1.0), t = acos(ct);
  vec3 side = abs(uH.y) < 0.95 ? normalize(cross(uH, vec3(0.0, 1.0, 0.0))) : vec3(1.0, 0.0, 0.0), up = cross(side, uH);
  float ph = atan(dot(d, up), dot(d, side) + 1e-7);
  vec3 c = vec3(0.0);
  for (int i = 0; i < ${NA}; i++) {
    vec4 a = uA[i];
    float dp = abs(mod(ph - a.x + 9.42477796, 6.2831853) - 3.14159265), R = uR * a.z;
    float along = max(dp - a.y, 0.0) * R, x = t - R;           /* distance to the arc, radians */
    float en = clamp(dp / max(a.y, 1e-3), 0.0, 1.0), taper = 1.0 - 0.8 * en * en;
    float w = max(uR * 0.03 * taper * smoothstep(0.0, 0.42, a.y), uPx * 2.4);
    float q = (x * x + along * along) / (w * w);
    vec3 tint = mod(float(i), 3.0) < 0.5 ? vec3(0.86, 0.91, 1.0) : (mod(float(i), 3.0) < 1.5 ? vec3(1.0, 0.82, 0.56) : vec3(1.0, 0.93, 0.8));
    c += tint * a.w * mix(1.0, 0.45, en * en * smoothstep(0.03, 0.2, a.y)) * (exp(-q) * 1.5 + exp(-sqrt(q) * 0.55) * 0.16);
  }
  c = c / (1.0 + 0.28 * max(c.r, max(c.g, c.b)));              /* overlapping arcs saturate softly into one ring */
  gl_FragColor = vec4(c * uG, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
let quad: THREE.PlaneGeometry | null = null;
/** k 0..1: stars drift up to the ball, smear along its edge, meet and close; fade multiplies the light */
export const RingArcs: React.FC<{ dir: V3; radius: number; k: number; fade?: number; fov?: number }> = ({ dir, radius, k, fade = 1, fov = 40 }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uH: { value: new THREE.Vector3(0, 0, -1) }, uR: { value: 0.1 }, uG: { value: 1 }, uPx: { value: 0.0004 }, uA: { value: Array.from({ length: NA }, () => new THREE.Vector4()) } },
    vertexShader: SKY_V, fragmentShader: ARC_F, depthWrite: false, depthTest: false, transparent: false, blending: THREE.AdditiveBlending,
  }), []);
  useEffect(() => () => m.dispose(), [m]);
  quad ??= new THREE.PlaneGeometry(2, 2);
  const u = m.uniforms;
  (u.uH.value as THREE.Vector3).set(...dir).normalize(); u.uR.value = radius * D2R; u.uG.value = fade; u.uPx.value = (fov * D2R) / 1920;
  (u.uA.value as THREE.Vector4[]).forEach((v, i) => {
    const h = hash(i, 31), h2 = hash(i, 32), e = ss(0.42 * h, 0.5 + 0.5 * h, k);
    v.set((i / NA) * Math.PI * 2 + 0.3 * (h2 - 0.5) + 0.5 * (1 - e) * (i % 2 ? 1 : -1), 0.004 + 0.5 * e * e, 1 + (0.22 + 0.75 * h2) * (1 - e) ** 1.6, 0.9 + 0.35 * h);
  });
  return <mesh geometry={quad} material={m} renderOrder={-39} frustumCulled={false} />;
};

const PATCH_F = /* glsl */ `
precision highp float;
uniform vec3 uH; uniform float uR, uRim, uPx, uStars, uFill; varying vec3 vDir;
float h1(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
/* the whole sky shrinks with the patch: stars sit on a grid in units of its radius, their size on screen stays the same */
vec3 dots(vec2 p, float n, float seed) {
  vec2 g = p * n, c = floor(g); vec3 k = vec3(c + 40.0, seed);
  if (h1(k) > 0.62) return vec3(0.0);
  vec2 sp = c + 0.16 + 0.68 * vec2(h1(k + 11.0), h1(k + 23.0));
  float m = h1(k + 37.0), r = min(uPx * (2.4 + 2.6 * m) * n / max(uR, 1e-4), 0.16), w = h1(k + 51.0);
  vec3 col = w > 0.6 ? vec3(1.0, 0.8, 0.55) : (w < 0.3 ? vec3(0.7, 0.83, 1.0) : vec3(1.0, 0.96, 0.9));
  return col * (1.0 - smoothstep(r * 0.35, r, length(g - sp))) * (0.35 + 1.1 * m);
}
void main() {
  vec3 d = normalize(vDir); float t = acos(clamp(dot(d, uH), -1.0, 1.0));
  float soft = max(uR * 0.07, uPx * 2.0);
  float a = smoothstep(uR - soft, uR + soft * 0.4, t);
  float x = (t - uR) / max(uR * 0.16, uPx * 5.0);
  float rim = exp(-x * x) + 0.12 * exp(-abs(x) * 0.8);
  vec3 c = mix(vec3(1.0, 0.6, 0.28), vec3(1.0, 0.88, 0.68), clamp(rim, 0.0, 1.0)) * rim * uRim;
  vec3 sd = abs(uH.y) < 0.95 ? normalize(cross(uH, vec3(0.0, 1.0, 0.0))) : vec3(1.0, 0.0, 0.0), up = cross(sd, uH);
  vec2 pp = vec2(dot(d, sd), dot(d, up)); pp = pp / max(length(pp), 1e-5) * t / max(uR, 1e-4);
  float rr = length(pp), ins = (1.0 - a) * step(dot(d, uH) * -1.0, 0.0);
  c += (dots(pp, 8.0, 3.0) + dots(pp, 15.0, 9.0) * 0.8) * uStars * ins;
  c += mix(vec3(0.8, 0.88, 1.0), vec3(1.0, 0.78, 0.5), clamp(rr, 0.0, 1.0)) * uFill * (0.42 + 0.35 * exp(-rr * rr * 3.0)) * ins;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.a = a;
}`;
export const SkyPatch: React.FC<{ dir: V3; r: number; rim?: number; stars?: number; fill?: number; fov?: number }> = ({ dir, r, rim = 1, stars = 0, fill = 0, fov = 40 }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uH: { value: new THREE.Vector3(0, 0, -1) }, uR: { value: 1 }, uRim: { value: 1 }, uPx: { value: 0.0004 }, uStars: { value: 0 }, uFill: { value: 0 } },
    vertexShader: SKY_V, fragmentShader: PATCH_F, depthWrite: false, depthTest: false, transparent: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }), []);
  useEffect(() => () => m.dispose(), [m]);
  quad ??= new THREE.PlaneGeometry(2, 2);
  const u = m.uniforms;
  (u.uH.value as THREE.Vector3).set(...dir).normalize(); u.uR.value = r * D2R; u.uRim.value = rim; u.uStars.value = stars; u.uFill.value = fill; u.uPx.value = (fov * D2R) / 1920;
  return <mesh geometry={quad} material={m} renderOrder={-38} frustumCulled={false} />;
};
