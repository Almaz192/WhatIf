// What If 07 "Black Hole" (coordinator): the black hole, its ring of bent starlight, the stars, and the lights.
//   <HoleSky dir size ring? stars? band? einstein? glow? redden? gain? />   at infinity (follows the camera: no parallax)
//     dir       world direction (unit or not) from the camera toward the hole
//     size      angular RADIUS of the black ball, degrees (12 = big in a 40 deg lens, 30+ fills the frame, 60+ = you are
//               at the edge, 178 = all black). Animate it freely. size 0 = plain stars, no hole.
//     ring      brightness of the glowing ring 0..1.5 (default 1); einstein = ring radius / ball radius (default 1.42)
//     stars     0..1 (default 0.8); band = the faint Milky Way band 0..1 (default 0.5); glow = wide soft halo (default 1)
//     redden    0..1 tints the sky red; gain = overall brightness
//   <HoleLights key_? keyI? rim? target? shadowSize? />  one hard cool-white key light named "key" (people read only this
//     light) + a warm rim from the ring (metal / glass only) + a whisper of fill.
//   dirFrom(yawDeg, pitchDeg): yaw 0 = -z, + = toward +x; pitch + = up.
// The shader bends every view ray (thin-lens equation: source angle = t - tE^2 / t), so stars near the ball smear into
// arcs by themselves and slide around it when `dir` or `size` changes. Stars have a constant size on screen (>= 2.5 px).
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { StageCtx } from "../../engine/context";
import { useSceneState } from "../../engine/assets";
export { SPACE_GRADE as HOLE_GRADE } from "../space/backdrop";

export type V3 = [number, number, number];
const D2R = Math.PI / 180;
export const dirFrom = (yaw: number, pitch = 0): V3 => [Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), -Math.cos(yaw * D2R) * Math.cos(pitch * D2R)];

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
uniform vec3 uH; uniform float uS, uE, uRing, uStars, uBand, uGlow, uPx, uRed, uK; varying vec3 vDir;
float h1(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { return 0.5 * n3(p) + 0.27 * n3(p * 2.1 + 7.3) + 0.15 * n3(p * 4.3 + 1.7) + 0.08 * n3(p * 8.7 + 4.1); }
/* one star layer: N cells per cube face, one star per cell kept inside the cell */
vec3 layer(vec3 d, float N, float dens, float px, float seed) {
  vec3 a = abs(d); vec2 uv; float face; float m;
  if (a.x >= a.y && a.x >= a.z) { m = a.x; uv = d.yz / m; face = d.x > 0.0 ? 0.0 : 1.0; }
  else if (a.y >= a.z) { m = a.y; uv = d.xz / m; face = d.y > 0.0 ? 2.0 : 3.0; }
  else { m = a.z; uv = d.xy / m; face = d.z > 0.0 ? 4.0 : 5.0; }
  vec2 g = (uv * 0.5 + 0.5) * N, c = floor(g);
  vec3 k = vec3(c + 1.0, face * 17.0 + seed);
  float r0 = h1(k);
  if (r0 > dens) return vec3(0.0);
  vec2 sp = c + 0.25 + 0.5 * vec2(h1(k + 11.0), h1(k + 23.0));
  float mag = pow(h1(k + 37.0), 3.0);
  float dist = length(g - sp) * 2.0 / N * m;              /* ~ angle to the star */
  float r = px * (2.1 + 2.2 * mag);
  float v = 1.0 - smoothstep(r * 0.35, r, dist);
  float w = h1(k + 51.0);
  vec3 col = w > 0.72 ? vec3(1.0, 0.84, 0.66) : (w < 0.25 ? vec3(0.72, 0.84, 1.0) : vec3(1.0));
  return col * v * (0.22 + 1.6 * mag);
}
vec3 sky(vec3 d) {
  vec3 c = (layer(d, 22.0, 0.7, uPx * 1.25, 1.0) * 1.3 + layer(d, 43.0, 0.55, uPx, 5.0)) * uStars;
  vec3 ax = normalize(vec3(0.45, 0.82, 0.35));            /* the Milky Way band */
  float b = dot(d, ax), e = exp(-b * b / 0.05);
  float f = fbm(d * 3.2 + 2.0), g = fbm(d * 6.0 + 9.0);
  c += uBand * e * (vec3(0.085, 0.075, 0.1) * smoothstep(0.25, 0.8, f) + vec3(0.13, 0.085, 0.05) * pow(g, 3.0) * 1.8);
  return c;
}
void main() {
  vec3 d = normalize(vDir);
  float ct = clamp(dot(d, uH), -1.0, 1.0);
  float t = acos(ct);
  vec3 perp = d - uH * ct; float pl = length(perp); perp = pl > 1e-5 ? perp / pl : vec3(0.0);
  vec3 col = vec3(0.0);
  if (uS <= 0.0001) col = sky(d);
  else if (t > uS * 0.97) {
    float tE = uS * uE, q = t / 3.14159265, k = 1.0 - q * q * q * q;
    float bt = t - k * tE * tE / t;                        /* where the ray really comes from */
    vec3 s = uH * cos(bt) + perp * sin(bt);
    float inner = smoothstep(uS * 1.02, tE, t);            /* ghost images inside the ring are fainter */
    col = sky(normalize(s)) * mix(0.25, 1.0, inner);
    /* the ring: all the starlight from behind the ball, smeared into a circle */
    vec3 side = abs(uH.y) < 0.95 ? normalize(cross(uH, vec3(0.0, 1.0, 0.0))) : vec3(1.0, 0.0, 0.0);
    vec3 up = cross(side, uH);
    vec2 a = vec2(dot(perp, side), dot(perp, up));         /* smooth round the circle, no seam */
    float var = 0.42 + 0.85 * n3(vec3(a * 1.6 + 3.0, 1.0)) + 0.4 * n3(vec3(a * 5.0 + 9.0, 4.0));
    float x = (t - tE) / uS;
    float wI = 0.075, wO = 0.115;
    float core = exp(-x * x / (2.0 * (x < 0.0 ? wI * wI : wO * wO)));
    float fil = 0.75 + 0.5 * n3(vec3(a * 3.0, x * 26.0));  /* fine concentric threads, static */
    float halo = exp(-abs(x) * (x < 0.0 ? 8.0 : 3.6));
    float edge = exp(-pow((t - uS * 1.05) / (uS * 0.018 + uPx), 2.0));
    vec3 hot = vec3(1.0, 0.86, 0.62), warm = vec3(1.0, 0.56, 0.22), cool = vec3(0.45, 0.62, 1.0);
    vec3 ringC = mix(warm, hot, core) * core * fil * 2.5 + mix(warm, cool * 0.55, smoothstep(0.1, 0.9, x)) * halo * 0.3 * uGlow + hot * edge * 0.4;
    col += ringC * var * uRing;
    col *= smoothstep(uS - uPx * 1.2, uS + uPx * 1.2, t);
  }
  float l = dot(col, vec3(0.3, 0.59, 0.11));
  col = mix(col, vec3(1.0, 0.13, 0.05) * l * 1.1, uRed);
  gl_FragColor = vec4(col * uK, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
let quad: THREE.PlaneGeometry | null = null;

const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
/** reflections for metal / glass: black, a warm glowing ring toward -z, a soft cool key patch up front */
export function holeEnv(gl: THREE.WebGLRenderer) {
  let t = envCache.get(gl);
  if (t) return t;
  const sc = new THREE.Scene();
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `varying vec3 vD; void main(){ vec3 d = normalize(vD); float t = acos(clamp(-d.z, -1.0, 1.0));
      vec3 c = vec3(0.012, 0.014, 0.02) + vec3(1.0, 0.66, 0.35) * exp(-pow((t - 0.6) / 0.1, 2.0)) * 1.6;
      c += vec3(0.8, 0.9, 1.0) * smoothstep(0.82, 0.98, dot(d, normalize(vec3(-0.5, 0.7, 0.6)))) * 2.4;
      gl_FragColor = vec4(c, 1.0); }`,
  });
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), m));
  const pm = new THREE.PMREMGenerator(gl);
  t = pm.fromScene(sc, 0, 0.1, 100).texture;
  pm.dispose(); m.dispose();
  envCache.set(gl, t);
  return t;
}

export type HoleSkyProps = { dir?: V3; size?: number; ring?: number; einstein?: number; stars?: number; band?: number; glow?: number; redden?: number; gain?: number; env?: boolean };
export const HoleSky: React.FC<HoleSkyProps> = ({ dir = [0, 0, -1], size = 14, ring = 1, einstein = 1.42, stars = 0.8, band = 0.5, glow = 1, redden = 0, gain = 1, env = true }) => {
  const st = useContext(StageCtx);
  const { scene, gl } = useThree();
  useSceneState(scene, `hole-bg:${env}`, () => ({ background: new THREE.Color("#000000"), fog: null, ...(env ? { environment: holeEnv(gl), environmentIntensity: 1 } : {}) }));
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uH: { value: new THREE.Vector3(0, 0, -1) }, uS: { value: 0 }, uE: { value: 1.4 }, uRing: { value: 1 }, uStars: { value: 1 }, uBand: { value: 0.5 }, uGlow: { value: 1 }, uPx: { value: 0.0004 }, uRed: { value: 0 }, uK: { value: 1 } },
    vertexShader: VERT, fragmentShader: FRAG, depthWrite: false, depthTest: false, transparent: false,
  }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  quad ??= new THREE.PlaneGeometry(2, 2);
  const u = mat.uniforms;
  (u.uH.value as THREE.Vector3).set(...dir).normalize();
  u.uS.value = size * D2R; u.uE.value = einstein; u.uRing.value = ring; u.uStars.value = stars; u.uBand.value = band; u.uGlow.value = glow; u.uRed.value = redden; u.uK.value = gain;
  u.uPx.value = ((st?.cam.fov ?? 40) * D2R) / 1920;      // one output pixel (1080x1920) as an angle
  return <mesh geometry={quad} material={mat} renderOrder={-40} frustumCulled={false} />;
};

export type HoleLightsProps = { key_?: V3; keyI?: number; keyColor?: string; rim?: V3; rimI?: number; fill?: number; target?: V3; shadowSize?: number; shadows?: boolean };
/** `key_` = direction TOWARD the key light (default: up, camera-left, in front: [-0.5, 0.6, 0.65]); `rim` = toward the ring */
export const HoleLights: React.FC<HoleLightsProps> = ({ key_ = [-0.5, 0.6, 0.65], keyI = 3.0, keyColor = "#f2f6ff", rim = [0, 0.1, -1], rimI = 2.4, fill = 0.35, target, shadowSize = 4, shadows = true }) => {
  const st = useContext(StageCtx);
  const tg = target ?? st?.cam0.look ?? [0, 0, 0];
  const L = useMemo(() => {
    const k = new THREE.DirectionalLight(); k.name = "key";
    k.shadow.mapSize.set(2048, 2048); k.shadow.bias = -0.0003; k.shadow.normalBias = 0.02; k.shadow.camera.layers.enableAll();
    return { k, r: new THREE.DirectionalLight("#ffb066"), h: new THREE.HemisphereLight("#9fb4d8", "#5a3a26", 0.35) };
  }, []);
  const S = shadowSize, sc = L.k.shadow.camera;
  if (sc.right !== S) { sc.left = -S; sc.right = S; sc.top = S; sc.bottom = -S; sc.near = 1; sc.far = 160; sc.updateProjectionMatrix(); }
  const kd = new THREE.Vector3(...key_).normalize(), rd = new THREE.Vector3(...rim).normalize();
  L.k.color.set(keyColor); L.k.intensity = keyI; L.k.castShadow = shadows;
  L.k.position.set(tg[0] + kd.x * 60, tg[1] + kd.y * 60, tg[2] + kd.z * 60); L.k.target.position.set(...tg);
  L.r.intensity = rimI; L.r.position.set(tg[0] + rd.x * 60, tg[1] + rd.y * 60, tg[2] + rd.z * 60); L.r.target.position.set(...tg);
  L.h.intensity = fill;
  return <><primitive object={L.k} dispose={null} /><primitive object={L.k.target} dispose={null} /><primitive object={L.r} dispose={null} /><primitive object={L.r.target} dispose={null} /><primitive object={L.h} dispose={null} /></>;
};
