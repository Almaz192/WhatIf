// What If 07 "Black Hole" (agent B): INSIDE the black hole. One idea: every thread of light runs to ONE dark point.
//   <InsideSky dir size order? twist? rot? t door? doorR? gain? />   at infinity (follows the camera), drawn first
//     dir     world direction from the camera to the point; size = angular radius of the dark point, degrees
//     order   0 = the threads wander and wave, 1 = they run straight at the point
//     twist   how much the threads wind into a spiral near the point (0 = straight rays, 0.6 = a whirlpool)
//     rot     rotation of the whole funnel (radians); t = seconds (the slow flow of light into the point)
//     door    0..1 the point opens into a doorway of white-gold light of angular radius doorR (degrees)
//     pulse   -1 = none; else the log-radius of a bright wave that runs inward along all threads (0 = 90 deg away, -5 = the point)
//   <VisorStream .../>  the same funnel mirrored small on the helmet's glass (put it next to <HeroSuit> with the same props)
// Anti-sparkle: every line is at least ~1.5 output px wide and fades to the mean where the threads crowd together.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { NOINK } from "../../engine";
import { StageCtx } from "../../engine/context";
import { useSceneState } from "../../engine/assets";
import { youMats } from "../../cast/You";
import { DIM } from "../../cast/rig";
import { holeEnv } from "./sky";
import { HERO07, HeroSuitProps } from "./suit";

export type V3 = [number, number, number];
const D2R = Math.PI / 180;

const NOISE = /* glsl */ `
float h1(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
const VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vec4 v = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0);
  v /= v.w;
  vDir = transpose(mat3(viewMatrix)) * (v.xyz / max(abs(v.z), 1e-6));
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
const FRAG = /* glsl */ `
precision highp float;
uniform vec3 uH; uniform float uS, uPx, uT, uOrder, uTwist, uRot, uDoor, uDoorR, uK, uPulse; varying vec3 vDir;
${NOISE}
vec2 rot2(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
/* K threads round the point; each has its own place, width, brightness and slow beads of light running inward */
float threads(vec2 p, float lr, float st, float K, float seed, float wMax, float dens) {
  float a = atan(p.y, p.x) / 6.2831853 + 0.5;
  float g = a * K, c = floor(g), id = mod(c, K);
  vec3 k = vec3(id + 1.0, seed, seed * 1.7 + 2.0);
  if (h1(k) > dens) return 0.0;
  float pos = 0.5 + 0.26 * (h1(k + 13.0) - 0.5) + 0.12 * sin(lr * (0.9 + h1(k + 5.0)) + 6.28 * h1(k + 7.0)) * (1.0 - 0.7 * uOrder);
  float u = g - c;
  float cell = 6.2831853 / K * st;                         /* angular width of one cell here */
  float d = abs(u - pos) * cell;
  float w = max(uPx * 1.5, min(wMax * (0.35 + 0.9 * h1(k + 17.0)) * pow(st, 0.8), cell * 0.16));
  float line = exp(-d * d / (w * w)) + 0.22 * exp(-d * d / (w * w * 14.0));
  line *= smoothstep(0.0, 0.16, u) * smoothstep(1.0, 0.84, u);
  float z = lr * 0.75 + uT * (0.22 + 0.16 * h1(k + 29.0)) + 40.0 * h1(k + 31.0);
  float bead = 0.22 + 0.95 * smoothstep(0.42, 0.85, n3(vec3(z, id * 1.37, seed)));
  float crowd = smoothstep(uPx * 2.5, uPx * 9.0, cell);
  float mag = 0.25 + 0.95 * pow(h1(k + 41.0), 2.0);
  return line * bead * mag * crowd;
}
void main() {
  vec3 d = normalize(vDir);
  float ct = clamp(dot(d, uH), -1.0, 1.0), t = max(acos(ct), 1e-4), st = max(sin(t), 1e-4);
  vec3 perp = d - uH * ct; float pl = length(perp); perp = pl > 1e-6 ? perp / pl : vec3(0.0, 1.0, 0.0);
  vec3 side = normalize(cross(uH, vec3(0.0, 1.0, 0.0))), up = cross(side, uH);
  vec2 p0 = vec2(dot(perp, side), dot(perp, up));
  float lr = log(max(tan(min(t * 0.5, 1.55)), 1e-4));      /* 0 at 90 deg, -2.4 at 10 deg, -4.7 at 1 deg */
  float wave = (1.0 - uOrder) * (0.34 * sin(lr * 1.5 + uT * 0.16 + 1.0) + 0.5 * (n3(vec3(p0 * 1.3 + 4.0, lr * 0.8 + uT * 0.05)) - 0.5));
  vec2 p = rot2(p0, uTwist * (lr + 1.3) + uRot + wave);
  /* silky veils: fibres much longer than wide */
  float z = lr * 0.55 + uT * 0.11;
  float v1 = n3(vec3(p * 2.2 + 3.0, z)), v2 = n3(vec3(p * 7.0 + 8.0, z * 1.3 + 4.0)), v3 = n3(vec3(p * 19.0 + 30.0, z * 1.6 + 9.0));
  float fine = mix(0.5, v3, smoothstep(uPx * 30.0, uPx * 120.0, st));
  float veil = smoothstep(0.34, 0.95, v1 * 0.55 + v2 * 0.3 + fine * 0.25);
  float ridge = pow(clamp(1.0 - abs(2.0 * n3(vec3(p * 12.0 + 17.0, z * 1.2 + 2.0)) - 1.0), 0.0, 1.0), 9.0) * smoothstep(uPx * 25.0, uPx * 80.0, st);
  float th = threads(p, lr, st, 17.0, 1.0, 0.0050, 0.72) * 1.25 + threads(rot2(p, 0.21), lr, st, 37.0, 3.0, 0.0024, 0.6) * 0.62 + threads(rot2(p, 0.4), lr, st, 83.0, 6.0, 0.0013, 0.55) * 0.3;
  /* colour: deep blue-violet far away -> violet -> rose -> warm gold at the point */
  float q = clamp((-lr - 0.75) / 2.6, 0.0, 1.0);
  vec3 c0 = vec3(0.13, 0.15, 0.62), c1 = vec3(0.42, 0.24, 0.86), c2 = vec3(1.0, 0.45, 0.42), c3 = vec3(1.0, 0.66, 0.34);
  vec3 tint = q < 0.4 ? mix(c0, c1, q / 0.4) : (q < 0.72 ? mix(c1, c2, (q - 0.4) / 0.32) : mix(c2, c3, (q - 0.72) / 0.28));
  vec3 tintL = mix(tint, vec3(1.0, 0.93, 0.85), 0.42);
  float R = mix(uS, uDoorR, uDoor);
  float near = exp(-max(t - R, 0.0) / (0.026 + R * 0.5));
  vec3 col = tint * veil * (0.085 + 0.36 * q * q + 0.35 * near) + tint * ridge * (0.05 + 0.2 * q) + tintL * th * (0.6 + 1.3 * q);
  float pu = exp(-pow((lr - uPulse) / 0.34, 2.0)) * step(-90.0, uPulse);
  col *= 1.0 + 1.5 * pu;
  col += tint * pu * 0.06 * veil;
  /* the point: the light piles up round it, then nothing */
  col += c3 * near * near * 0.5 * (0.6 + 0.6 * v2);
  float inS = smoothstep(R * 1.12, R * 0.72, t);
  col *= 1.0 - inS;
  /* the darkness inside slowly swirls */
  vec2 b = rot2(p0, 2.2 * log(max(t / max(R, 1e-4), 0.02)) + uT * 0.35) * (t / max(R, 1e-4));
  float sm = n3(vec3(b * 1.9 + 5.0, uT * 0.12)) * 0.65 + n3(vec3(b * 4.4 + 9.0, uT * 0.16)) * 0.35;
  col += vec3(0.16, 0.08, 0.30) * smoothstep(0.45, 0.85, sm) * inS * smoothstep(0.08, 0.6, t / max(R, 1e-4)) * 0.55;
  /* the door (the threads step back so that the ring owns the picture) */
  col *= 1.0 - 0.45 * uDoor;
  if (uDoor > 0.001) {
    float x = (t - R) / max(uDoorR, 1e-4), o = uDoor;
    float core = exp(-x * x / 0.0022), glow = exp(-abs(x) * (x < 0.0 ? 5.0 : 2.4));
    float ray = 0.55 + 0.9 * n3(vec3(p * 5.0 + 2.0, lr * 0.7 + uT * 0.5)) + 0.5 * (n3(vec3(p * 15.0 + 6.0, lr * 0.9 + uT * 0.6)) - 0.5);
    col += vec3(1.0, 0.80, 0.48) * (glow * ray * 1.1) * o + vec3(1.0, 0.94, 0.80) * core * 7.0 * o;
    float ins = smoothstep(0.02, -0.10, x);
    float cl = n3(vec3(b * 1.5 + 2.0, uT * 0.2)) * 0.6 + n3(vec3(b * 3.6 + 2.0, uT * 0.25)) * 0.4;
    vec3 day = mix(vec3(1.0, 0.90, 0.66), vec3(0.80, 0.93, 1.0), smoothstep(0.75, 0.15, t / max(R, 1e-4)) * 0.8) * (0.85 + 0.75 * cl);
    col = mix(col, day * 1.35, ins * o);
  }
  gl_FragColor = vec4(max(col, 0.0) * uK, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
let quad: THREE.PlaneGeometry | null = null;
export type InsideSkyProps = { dir: V3; size?: number; order?: number; twist?: number; rot?: number; t?: number; door?: number; doorR?: number; gain?: number; pulse?: number };
export const InsideSky: React.FC<InsideSkyProps> = ({ dir, size = 2, order = 0.6, twist = 0.1, rot = 0, t = 0, door = 0, doorR = 7, gain = 1, pulse = -99 }) => {
  const st = useContext(StageCtx);
  const { scene, gl } = useThree();
  useSceneState(scene, "inside-bg", () => ({ background: new THREE.Color("#000000"), fog: null, environment: holeEnv(gl), environmentIntensity: 1 }));
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uH: { value: new THREE.Vector3(0, 0, -1) }, uS: { value: 0 }, uPx: { value: 0.0004 }, uT: { value: 0 }, uOrder: { value: 0 }, uTwist: { value: 0 }, uRot: { value: 0 }, uDoor: { value: 0 }, uDoorR: { value: 0.1 }, uK: { value: 1 }, uPulse: { value: -99 } },
    vertexShader: VERT, fragmentShader: FRAG, depthWrite: false, depthTest: false, transparent: false,
  }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  quad ??= new THREE.PlaneGeometry(2, 2);
  const u = mat.uniforms;
  (u.uH.value as THREE.Vector3).set(...dir).normalize();
  u.uS.value = Math.max(0.05, size) * D2R; u.uDoorR.value = doorR * D2R; u.uDoor.value = door; u.uT.value = t; u.uOrder.value = order; u.uTwist.value = twist; u.uRot.value = rot; u.uK.value = gain; u.uPulse.value = pulse;
  u.uPx.value = ((st?.cam.fov ?? 40) * D2R) / 1920;
  return <mesh geometry={quad} material={mat} renderOrder={-40} frustumCulled={false} />;
};

// ---------------------------------------------------------------- the funnel mirrored on the helmet's glass
const VIS_F = /* glsl */ `
precision highp float;
uniform float uT, uA, uRot; uniform vec2 uC; uniform vec3 uCol; varying vec2 vUv;
${NOISE}
void main() {
  vec2 q = (vUv - uC) * vec2(1.0, 1.25); float r = max(length(q), 1e-3);
  vec2 p = q / r; float lr = log(r), a = 0.9 * lr + uRot, c = cos(a), s = sin(a); p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  float n = n3(vec3(p * 2.6 + 3.0, lr * 0.5 + uT * 0.3));
  float l = exp(-r / 0.11) * (0.35 + 1.0 * smoothstep(0.3, 0.8, n)) + 0.30 * smoothstep(0.45, 0.85, n) * exp(-r / 0.26);
  l *= smoothstep(0.018, 0.05, r);
  vec2 e = smoothstep(vec2(0.0), vec2(0.10), vUv) * smoothstep(vec2(1.0), vec2(0.90), vUv);
  gl_FragColor = vec4(uCol * l * uA * e.x * e.y, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
let vis: THREE.BufferGeometry | null = null;
export const VisorStream: React.FC<Omit<HeroSuitProps, "jet"> & { amount?: number; at?: [number, number]; rot?: number; color?: string }> = ({ amount = 0.5, at = [0.2, 0.8], rot = 0, color = "#ffcf9a", ...p }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uA: { value: 0 }, uRot: { value: 0 }, uC: { value: new THREE.Vector2() }, uCol: { value: new THREE.Color() } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: VIS_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  vis ??= new THREE.SphereGeometry(0.262 + 0.013, 40, 30, 27 * D2R, 126 * D2R, 39 * D2R, 94 * D2R);
  const u = mat.uniforms;
  u.uT.value = p.t ?? 0; u.uA.value = amount; u.uRot.value = rot; (u.uC.value as THREE.Vector2).set(...at); (u.uCol.value as THREE.Color).set(color);
  const m = youMats({ ...p, spec: HERO07 }).head;
  return <group matrixAutoUpdate={false} matrix={m}><mesh geometry={vis} material={mat} position={[0, DIM.headC + 0.005, 0.005]} layers={NOINK} renderOrder={9} /></group>;
};

/** a soft shade over the face inside the visor (the painted whites of the eyes do not follow redden / dim): red 0..1 tints it, dim 0..1 takes it to black */
export const VisorShade: React.FC<Omit<HeroSuitProps, "jet"> & { red: number; fade: number }> = ({ red, fade, ...p }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  if (red <= 0 && fade <= 0) return null;
  vis ??= new THREE.SphereGeometry(0.262 + 0.013, 40, 30, 27 * D2R, 126 * D2R, 39 * D2R, 94 * D2R);
  mat.color.setRGB(0.62 * (1 - fade), 0.03 * (1 - fade), 0.015 * (1 - fade)); mat.opacity = Math.max(0.62 * red, fade);
  const m = youMats({ ...p, spec: HERO07 }).head;
  return <group matrixAutoUpdate={false} matrix={m}><mesh geometry={vis} material={mat} position={[0, DIM.headC + 0.005, 0.005]} layers={NOINK} renderOrder={10} /></group>;
};
