// What If 07 "Black Hole" (agent D, v2): four million suns squeezed into one hole, and the light that climbs round it. Everything
// here lives in the world of one <Gargantua at r tilt roll face>: give the same `frame` = holeWorld(at, r, face, tilt, roll).
//   <SunSwarm q dq hole swallow gain? />  the outer ones end as part of the disk: fade gain to 0 there; thousands of real-sized suns (a Sun is 1/45 of the black ball) at every depth, some behind the
//       camera: they swirl in, pass the lens, flatten into the disk's plane and melt into the middle. q 0..1 = the whole fall, dq =
//       change of q per frame. Every sun is a pure function of q and its index (no per-frame random), drawn as a glowing ball with
//       a corona (near) or a soft dot >= 6 px (far), a short streak along its own motion, so nothing sparkles or strobes.
//   <SunCore hole r gain t />             the hot ball they make (pure light); shrink r to 0 = the last light falls in
//   <HoleMask at r />                     invisible ball that hides what is BEHIND the hole (legs, rocks): the black ball stays black
//   <Climb center ball front soft angle>   its child <Gargantua> is shown only on the side the light has reached: front 0..180 deg,
//       measured both ways (over the top and under) from `angle` (deg, 0 = right, + = up); a brighter crest runs ahead; center, ball = px
//   <RingArcs dir radius k fade? />    stars behind the ball smear into arcs on a circle of `radius` degrees and close into a ring at k = 1
//   <EdgeSky dir r t roll band fill />    the view back out from inside the edge: the whole universe in a cone of r degrees round
//       `dir`: stars crowd together as it shrinks, the disk's light crosses it as one bent band and lies along its rim; adds nothing outside (put it over black or <InsideSky>)
// The light layers blend but are flagged transparent: false on purpose: three draws them in the opaque list, in renderOrder (after
// the sky, before everybody), so the light never lands on top of a helmet or a suit.
import React, { useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { StageCtx } from "../../engine/context";
import { holeFrame } from "./gargantua";

type V3 = [number, number, number];
const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

export type HoleWorld = { at: V3; r: number; m: THREE.Matrix4 };
/** the hole's own axes (x, z = disk plane, y = pole, unit = horizon radius) as a matrix; same arguments as <Gargantua> */
export const holeWorld = (at: V3, r: number, face: V3, tilt: number, roll: number): HoleWorld => {
  const m = holeFrame(new THREE.Vector3(...face).sub(new THREE.Vector3(...at)), tilt, roll).clone();
  return { at, r, m: m.scale(new THREE.Vector3(r, r, r)).setPosition(...at) };
};
/** a Sun's radius in horizon radii: the black ball you see is 45 Suns wide */
export const SUN_R = 2.598 / 45;

// ---------------------------------------------------------------- the swarm
const SW_V = /* glsl */ `
attribute vec3 aA, aB, aC; attribute vec2 aS;
uniform vec2 uRes; uniform float uMin, uGlow;
varying vec2 vP; varying vec3 vC; varying float vL, vR, vI, vB;
void main() {
  vec4 va = viewMatrix * vec4(aA, 1.0), vb = viewMatrix * vec4(aB, 1.0);
  float zb = max(-vb.z, 1e-3), za = max(-va.z, 0.5 * zb);
  vec2 k = vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * uRes * 0.5;
  vec2 pa = va.xy / za * k, pb = vb.xy / zb * k;
  float body = aS.x * k.y / zb, want = body * uGlow, r = max(want, uMin);   /* glow radius in px, never below uMin */
  vec2 d = pb - pa; float L = length(d); vec2 t = L > 0.01 ? d / L : vec2(1.0, 0.0), n = vec2(-t.y, t.x);
  float L2 = min(L, r * 5.0) * (1.0 - smoothstep(9.0, 26.0, body));
  float calm = (1.0 / (1.0 + 0.5 * max(L / r - 0.6, 0.0))) * (1.0 - 0.9 * smoothstep(16.0, 46.0, L));   /* like a real shutter: the faster, the fainter */
  vP = vec2(position.x * (L2 * 0.5 + r), position.y * r);
  vL = L2 * 0.5; vR = r; vC = aC; vB = body;
  vI = aS.y * calm * clamp(pow(max(want, 0.01) / uMin, 1.3), 0.18, 1.0) * mix(1.0, 0.5, smoothstep(10.0, 60.0, body));
  vec2 c = pb + t * vP.x + n * vP.y;
  gl_Position = vb.z > -0.2 || aS.y <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(c / (uRes * 0.5), 0.0, 1.0);
}`;
const SW_F = /* glsl */ `
uniform float uGlow; varying vec2 vP; varying vec3 vC; varying float vL, vR, vI, vB;
void main() {
  float px = length(vec2(max(abs(vP.x) - vL, 0.0), vP.y)), r = px / max(vR, 1e-3), q = r * r, cut = clamp(1.0 - q, 0.0, 1.0); cut *= cut;
  vec3 sat = vC * vC * vC;
  vec3 dotc = (sat * exp(-q * 6.0) * 0.30 + vC * vC * exp(-q * 24.0) * 0.55 + vec3(1.0, 0.86, 0.62) * exp(-q * 70.0) * 0.55) * cut;
  float e = abs(vP.x) / max(vL + vR * 0.5, 1e-3);             /* streaks thin out toward both ends (no hard dashes) */
  dotc *= mix(1.0, 1.15 * (1.0 - smoothstep(0.1, 1.0, e)), clamp(vL / max(vR, 1e-3), 0.0, 1.0));
  float x = px / max(vB, 0.5), mu = sqrt(clamp(1.0 - x * x, 0.0, 1.0)), w = 1.2 / max(vB, 1.0);      /* near: a ball with limb darkening */
  vec3 ball = mix(sat * vec3(1.0, 0.7, 0.5), vC * vec3(1.0, 0.92, 0.72), pow(max(mu, 1e-4), 0.7)) * (0.65 + 0.75 * mu) * (1.0 - smoothstep(1.0 - w, 1.0 + w, x));
  float o = max(x - 1.0, 0.0);
  ball += sat * (0.5 * exp(-o * 2.6) + 0.06 * exp(-o * 0.8)) * smoothstep(1.0 - w, 1.0 + w, x) * cut;
  gl_FragColor = vec4(mix(dotc, ball, smoothstep(3.0, 7.0, vB) * (1.0 - smoothstep(0.35, 1.3, vL / max(vB, 1.0)))) * vI, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const N = 12000;
type Sun = { r0: number; a0: number; h: number; d: number; s: number; c: V3; w: number; b: number };
let SUNS: Sun[] | null = null;
const suns = () => SUNS ??= Array.from({ length: N }, (_, i) => {
  const k = hash(i, 5), u = hash(i, 1), g = hash(i, 6);
  const c: V3 = k < 0.55 ? [1, 0.66, 0.28] : k < 0.80 ? [1, 0.82, 0.5] : k < 0.93 ? [1, 0.44, 0.16] : [0.62, 0.78, 1];
  return {
    r0: 3.5 + 15.5 * Math.pow(u, 0.95), a0: hash(i, 2) * Math.PI * 2, h: (hash(i, 3) + hash(i, 7) - 1) * (3.5 + 14 * u), d: hash(i, 4),
    s: SUN_R * (i % 29 === 0 ? 1.7 + 1.1 * g : 0.65 + 0.7 * g), c, w: 0.8 + 0.5 * hash(i, 8), b: 0.55 + 0.6 * hash(i, 9),
  };
});
/** where a sun is at progress q (hole axes, unit = horizon radius); returns its distance to the middle */
const sunAt = (s: Sun, q: number, out: THREE.Vector3) => {
  const w = clamp01(q * 1.25 - 0.25 * s.d), fall = 0.62 * (0.75 * w + 0.25 * w * w), k = 1 - fall, R = s.r0 * k;
  const a = s.a0 + s.w * 0.4 * (1.0 / (0.24 + k) - 0.806) + q * 0.2;
  out.set(Math.cos(a) * R, s.h * k * (0.08 + 0.92 * k * k), Math.sin(a) * R);      // falls into the disk's plane on the way
  return R;
};
export type SunSwarmProps = { q: number; dq: number; hole: HoleWorld; gain?: number; res?: [number, number]; swallow?: number };
export const SunSwarm: React.FC<SunSwarmProps> = ({ q, dq, hole, gain = 1, res = [1080, 1920], swallow = 2 }) => {
  const st = useContext(StageCtx);
  const mesh = useMemo(() => {
    const g = new THREE.PlaneGeometry(2, 2);
    for (const k of ["aA", "aB", "aC"]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute("aS", new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2));
    const m = new THREE.ShaderMaterial({
      uniforms: { uRes: { value: new THREE.Vector2(1080, 1920) }, uMin: { value: 5 }, uGlow: { value: 5 } }, vertexShader: SW_V, fragmentShader: SW_F,
      transparent: false, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    });
    const im = new THREE.InstancedMesh(g, m, N);
    im.frustumCulled = false; im.renderOrder = -20;
    return im;
  }, []);
  useEffect(() => () => { mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); mesh.dispose(); }, [mesh]);
  ((mesh.material as THREE.ShaderMaterial).uniforms.uRes.value as THREE.Vector2).set(...res);
  const at = (k: string) => mesh.geometry.getAttribute(k) as THREE.InstancedBufferAttribute;
  const A = at("aA"), B = at("aB"), Cc = at("aC"), Sz = at("aS");
  const a = new THREE.Vector3(), b = new THREE.Vector3(), O = new THREE.Vector3(...hole.at), cam = new THREE.Vector3(...(st?.cam.pos ?? [0, 0, 30])), view = O.clone().sub(cam), D = view.length(); view.normalize();
  const rel = new THREE.Vector3();
  suns().forEach((s, i) => {
    sunAt(s, q - dq * 0.8, a);
    const R = sunAt(s, q, b);
    a.applyMatrix4(hole.m); b.applyMatrix4(hole.m);
    A.setXYZ(i, a.x, a.y, a.z); B.setXYZ(i, b.x, b.y, b.z); Cc.setXYZ(i, ...s.c);
    const left = ss(swallow, swallow + 1.6, R);                              // melts into the middle
    rel.copy(b).sub(cam); const z = rel.dot(view), side = rel.addScaledVector(view, -z).length() / hole.r * (D / Math.max(z, 1e-3));
    const hid = z > D ? ss(2.2, 3.6, side) : 1;                              // behind the ball
    const lens = ss(1.3, 3.2, z / hole.r);                                   // never right in the lens
    Sz.setXY(i, s.s * hole.r * (0.5 + 0.5 * left), s.b * gain * left * hid * lens);
  });
  for (const x of [A, B, Cc, Sz]) x.needsUpdate = true;
  return <primitive object={mesh} />;
};

// ---------------------------------------------------------------- the hot ball
const BB_V = /* glsl */ `
uniform float uR; varying vec2 vP;
void main() {
  vP = position.xy;
  vec4 v = viewMatrix * vec4(vec3(modelMatrix[3]), 1.0); v.xy += position.xy * uR;
  gl_Position = projectionMatrix * v;
}`;
const BALL_F = /* glsl */ `
uniform float uHot, uT, uExt; varying vec2 vP;
float h1(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main() {
  float r = length(vP) * uExt;                                /* r = 1: the body's size; the rim is soft, it is a ball of light */
  float z = sqrt(clamp(1.0 - r * r, 0.0, 1.0)); vec3 s = vec3(vP * uExt, z);
  float gr = 0.55 + 1.6 * n3(s * 5.0 + vec3(uT * 0.5, 0.0, uT * 0.3)) * n3(s * 2.0 + 4.0);
  float body = 1.0 - smoothstep(0.70, 1.08, r);
  vec3 hot = mix(vec3(0.95, 0.25, 0.03), vec3(1.0, 0.60, 0.19), z) * (0.50 + 1.25 * z * z * z) * gr * body;
  float o = max(r - 0.55, 0.0), fade = clamp(1.0 - r / uExt, 0.0, 1.0); fade *= fade;
  vec3 halo = vec3(1.0, 0.50, 0.17) * (exp(-o * 2.8) * 0.62 + exp(-o * 1.2) * 0.10) * fade;
  gl_FragColor = vec4((hot + halo) * uHot, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const SunCore: React.FC<{ at: V3; r: number; gain?: number; t?: number; ext?: number }> = ({ at, r, gain = 1, t = 0, ext = 5 }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uR: { value: 1 }, uHot: { value: 1 }, uT: { value: 0 }, uExt: { value: 5 } }, vertexShader: BB_V, fragmentShader: BALL_F,
    transparent: false, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  }), []);
  const g = useMemo(() => new THREE.PlaneGeometry(2, 2), []);
  useEffect(() => () => { m.dispose(); g.dispose(); }, [m, g]);
  m.uniforms.uR.value = r * ext; m.uniforms.uHot.value = gain; m.uniforms.uT.value = t; m.uniforms.uExt.value = ext;
  return <mesh geometry={g} material={m} position={at} renderOrder={-10} frustumCulled={false} visible={r > 1e-4 && gain > 1e-3} />;
};

// ---------------------------------------------------------------- the ball as an occluder (depth only)
const maskG = new THREE.SphereGeometry(1, 48, 32);
export const HoleMask: React.FC<{ at: V3; r: number }> = ({ at, r }) => {
  const m = useMemo(() => new THREE.MeshBasicMaterial({ colorWrite: false }), []);
  useEffect(() => () => m.dispose(), [m]);
  return <mesh geometry={maskG} material={m} position={at} scale={r * 2.57} renderOrder={-5} />;
};

// ---------------------------------------------------------------- the light climbs round the ball
const CLIMB_F = /* glsl */ `
uniform sampler2D uSky; uniform vec2 uCen; uniform float uAng, uFront, uSoft, uBall; varying vec2 vUv;
void main() {
  vec2 p = (vUv - uCen) * vec2(1080.0, 1920.0); float l = length(p);
  vec2 ax = vec2(cos(uAng), sin(uAng));
  float u = dot(p, ax), a = degrees(acos(clamp(u / max(l, 1.0), -1.0, 1.0)));      /* 0 at the start, 180 on the far side, both ways */
  a = mix(clamp(90.0 - 80.0 * u / uBall, 0.0, 180.0), a, smoothstep(0.55, 1.15, l / uBall));   /* straight across the ball */
  float k = 1.0 - smoothstep(uFront - uSoft, uFront, a), c = (a - uFront + uSoft * 0.75) / (uSoft * 0.45);
  vec3 s = texture2D(uSky, vUv).rgb * (1.0 + 0.9 * exp(-c * c) * smoothstep(0.0, 20.0, uFront) * (1.0 - smoothstep(180.0, 180.0 + uSoft, uFront)));
  gl_FragColor = vec4(s, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * k, k);
}`;
export const Climb: React.FC<{ center: [number, number]; front: number; ball: number; soft?: number; angle?: number; children: React.ReactNode }> = ({ center, front, ball, soft = 50, angle = 0, children }) => {
  const g = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const q = g.current?.children[0] as THREE.Mesh | undefined, m = q?.material as THREE.ShaderMaterial | undefined;
    if (!q || !m?.uniforms?.uSky) return;
    if (!m.uniforms.uFront) {
      Object.assign(m.uniforms, { uCen: { value: new THREE.Vector2() }, uAng: { value: 0 }, uFront: { value: 0 }, uBall: { value: 300 }, uSoft: { value: 50 } });
      m.fragmentShader = CLIMB_F; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.needsUpdate = true;
    }
    q.renderOrder = -39;
    (m.uniforms.uCen.value as THREE.Vector2).set(center[0] / 1080, 1 - center[1] / 1920);
    m.uniforms.uAng.value = angle * D2R; m.uniforms.uFront.value = front; m.uniforms.uSoft.value = soft; m.uniforms.uBall.value = ball;
  });
  return <group ref={g}>{children}</group>;
};

// ---------------------------------------------------------------- a full-screen sky layer (at infinity)
const SKY_V = /* glsl */ `
varying vec3 vDir;
void main() {
  vec4 v = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0); v /= v.w;
  vDir = transpose(mat3(viewMatrix)) * (v.xyz / max(abs(v.z), 1e-6));
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
let quad: THREE.PlaneGeometry | null = null;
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
  return <mesh geometry={quad} material={m} renderOrder={-39.5} frustumCulled={false} />;
};

const EDGE_F = /* glsl */ `
precision highp float;
uniform vec3 uH; uniform float uR, uPx, uT, uRoll, uBand, uFill; varying vec3 vDir;
float h1(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 heat(float x) { vec3 c = mix(vec3(0.30, 0.022, 0.004), vec3(1.0, 0.20, 0.028), smoothstep(0.0, 0.34, x));
  c = mix(c, vec3(1.0, 0.50, 0.16), smoothstep(0.28, 0.62, x)); return mix(c, vec3(1.0, 0.84, 0.62), smoothstep(0.58, 1.05, x)); }
/* the stars shrink together with the sky: cells in units of its radius; a level shows only while its cells are 12..180 px wide */
vec3 level(vec2 p, float n, float rpx, float seed) {
  float cpx = rpx / n, k = smoothstep(9.0, 26.0, cpx) * (1.0 - smoothstep(95.0, 200.0, cpx));
  if (k <= 0.0) return vec3(0.0);
  vec2 g = p * n, c = floor(g); vec3 q = vec3(c + 300.0, seed);
  if (h1(q) > 0.12 + 0.62 * smoothstep(0.30, 0.72, n3(vec3((c + 0.5) / n * 4.5, 9.0)))) return vec3(0.0);   /* loose clusters and voids */
  vec2 sp = c + 0.2 + 0.6 * vec2(h1(q + 11.0), h1(q + 23.0));
  float m = pow(h1(q + 37.0), 3.4), d = length(g - sp) * cpx, w = h1(q + 51.0), rr = 1.10 + 0.35 * m;
  vec3 col = w < 0.3 ? mix(vec3(1.0, 0.62, 0.36), vec3(1.0, 0.93, 0.84), w / 0.3) : mix(vec3(1.0, 0.93, 0.84), vec3(0.62, 0.76, 1.0), (w - 0.3) / 0.7);
  return col * mix(0.10, 3.2, m) * k * exp(-d * d / (2.0 * rr * rr));
}
void main() {
  vec3 d = normalize(vDir), sd = normalize(cross(uH, vec3(0.0, 1.0, 0.0))), up = cross(sd, uH);
  vec2 pp = vec2(dot(d, sd), dot(d, up)); float sn = length(pp), t = atan(sn, dot(d, uH));
  pp *= (sn > 1e-5 ? t / sn : 1.0) / uR; float rho = length(pp), rpx = uR / uPx, e = 1.5 / rpx;     /* pp: 0 = straight back, 1 = the rim */
  vec3 c = vec3(0.0);
  if (rho < 1.6) {
    float ins = 1.0 - smoothstep(0.90, 0.985, rho);
    for (int i = 0; i < 7; i++) c += level(pp * (1.0 + 0.35 * rho * rho), exp2(float(i) + 1.0), rpx, float(i) * 13.0 + 3.0) * ins;
    float cl = n3(vec3(pp * 3.0, 2.0)) * 0.6 + n3(vec3(pp * 7.0, 5.0)) * 0.4;
    c += vec3(1.0, 0.90, 0.78) * uFill * (0.30 + 0.20 * cl + 1.1 * rho * rho * rho * rho) * ins;  /* the crowd of stars melts into a glow */
    /* the disk seen from below its edge: one bright bent band right across, and its second picture squeezed along the rim */
    vec2 q = vec2(cos(uRoll) * pp.x + sin(uRoll) * pp.y, -sin(uRoll) * pp.x + cos(uRoll) * pp.y);
    float y = q.y + 0.10 - 0.30 * q.x * q.x, h = uBand * (1.0 - 0.35 * q.x * q.x), x = y / h;
    float st = n3(vec3(q.x * 2.2 - uT * 0.25, x * 4.0, 1.0)) * 0.55 + n3(vec3(q.x * 4.0 - uT * 0.35, x * 12.0, 7.0)) * 0.60 * smoothstep(1.0, 3.0, h * rpx / 12.0);
    float b = exp(-x * x * 1.3) * smoothstep(0.1, 0.75, st + 0.25) * (1.0 - smoothstep(0.86, 0.98, rho));
    c = c * (1.0 - 0.9 * exp(-x * x)) + heat(0.35 + 0.65 * exp(-x * x * 1.6) * (0.55 + 0.6 * st)) * b * 1.7;
    float ph = atan(pp.y, pp.x), side = 0.75 + 0.35 * cos(ph - uRoll);
    float w1 = max(0.030, e * 1.6), w2 = max(0.0085, e), z1 = (rho - 0.945) / w1, z2 = (rho - 0.992) / w2;
    float th = 0.45 + 0.9 * n3(vec3(cos(ph) * 1.5, sin(ph) * 1.5, rho * 60.0));
    c += heat(0.62 * side * exp(-z1 * z1 * 0.4) * (0.7 + 0.5 * th)) * exp(-z1 * z1) * th * 1.15 * side + vec3(1.0, 0.80, 0.55) * exp(-z2 * z2) * 1.5 * side;
    float o = max(rho - 0.99, 0.0); c += vec3(1.0, 0.45, 0.16) * 0.07 * exp(-o * 8.0) * smoothstep(0.96, 1.0, rho) * (1.0 - smoothstep(1.3, 1.6, rho));
  }
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const EdgeSky: React.FC<{ dir: V3; r: number; t?: number; roll?: number; band?: number; fill?: number; fov?: number }> = ({ dir, r, t = 0, roll = -24, band = 0.05, fill = 0, fov = 40 }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uH: { value: new THREE.Vector3(0, 0, -1) }, uR: { value: 1 }, uPx: { value: 0.0004 }, uT: { value: 0 }, uRoll: { value: 0 }, uBand: { value: 0.05 }, uFill: { value: 0 } },
    vertexShader: SKY_V, fragmentShader: EDGE_F, depthWrite: false, depthTest: false, transparent: false, blending: THREE.AdditiveBlending,
  }), []);
  useEffect(() => () => m.dispose(), [m]);
  quad ??= new THREE.PlaneGeometry(2, 2);
  const u = m.uniforms;
  (u.uH.value as THREE.Vector3).set(...dir).normalize(); u.uR.value = r * D2R; u.uPx.value = (2 * Math.tan((fov * D2R) / 2)) / 1920; u.uT.value = t; u.uRoll.value = roll * D2R; u.uBand.value = band; u.uFill.value = fill;
  return <mesh geometry={quad} material={m} renderOrder={-38} frustumCulled={false} />;
};
