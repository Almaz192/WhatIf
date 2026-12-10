// READY (agent A, 2026-12-10): stable API below; the look may still be tuned (never the signatures).
// What If 06 - deep black space around the station: the Earth below, the sun, a few soft stars, and the lights.
//   <SpaceBackdrop earth? stars? sun? lights? shadowTarget? shadowSize? />  everything in one; or the pieces:
//   <SpaceSky earth stars sun />  (no lights)      <SpaceLights target shadowSize sunI earthI />  (no sky)
//   SUN_DIR (world unit vector toward the sun), EARTH_DOWN = [0,-1,0] (toward the Earth's centre), SPACE_GRADE (use as
//   the shot's `grade`, with look "day" for the cast), SPACE_BG = black.
// World frame of the whole video: +y = away from the Earth (the station flies level, the Earth's centre straight below),
// metres. The sky is drawn at infinity: it follows the camera position (no parallax, so a pull-back never makes it
// slide), drawn first with no depth (every object is in front of it; DOF treats it as infinitely far).
// Earth: NASA Blue Marble "land_ocean_ice_cloud" 8192x4096 (public domain, assets/LICENSES.md), shaded in a shader:
// sun-lit day side with a soft terminator, richer ocean blue, sun glint on the water, haze toward the limb, a thin glowing
// blue atmosphere rim. The ISS altitude (420 km): the horizon is ~20 deg below level. Stars: few, soft, constant
// (>= 2.5 px at 1080 wide), dimmed when the sun is in frame. Render-safe: uniforms written during render.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { StageCtx } from "../../engine/context";
import { useAsset, assetUrl, useSceneState } from "../../engine/assets";
import type { GradeParams } from "../../engine/grade";

type V3 = [number, number, number];
import { SUN_DIR } from "./layout";
import { spaceEnv } from "./mats";
export { SUN_DIR };
export const EARTH_DOWN: V3 = [0, -1, 0];
export const SPACE_BG = "#000000";
const ID = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];
const curve = (d: number[]) => ID.map((v, i) => +(v + (d[i] ?? 0)).toFixed(4));
/** the space grade: true black, a touch of contrast, cool shadows, clean whites */
export const SPACE_GRADE: GradeParams = { ky: curve([0, -0.022, -0.02, 0.002, 0.016, 0.008, 0]), sat: [1.0, 1.08, 1.04], tintS: [0.014, -0.004], tintM: [0.002, 0], tintH: [-0.004, 0.002], vig: [0.22, 0.42] };

// sky geometry (scaled Earth: centre distance D, the real ratio R / (R + h) = 6371 / 6791)
const D = 900, R_E = D * (6371 / 6791), R_ATM = R_E * (1 + 70 / 6371);
export type EarthOpts = { lat?: number; lon?: number; heading?: number; brightness?: number };
export type SkyProps = {
  earth?: boolean | EarthOpts;   // default: on, sub-point 24N 22W (Atlantic off West Africa), heading 0
  stars?: number;                // brightness 0..1 (default 0.7); 0 = none
  sun?: boolean;                 // the sun disk + glow when it is in frame (default true)
};

// ---------------------------------------------------------------- shaders
const EARTH_V = /* glsl */ `
varying vec3 vN; varying vec3 vP;
void main() { vN = normal; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const EARTH_F = /* glsl */ `
uniform sampler2D uDay; uniform vec3 uSun; uniform mat3 uRot; uniform float uK; uniform vec3 uC;
varying vec3 vN; varying vec3 vP;
void main() {
  vec3 n = normalize(vN);
  vec3 e = uRot * n;
  vec2 uv = vec2(atan(e.x, e.z) / 6.2831853 + 0.5, asin(clamp(e.y, -1.0, 1.0)) / 3.1415927 + 0.5);
  vec3 c = texture2D(uDay, uv).rgb;
  // ocean: the Blue Marble water is a dark navy; lift it to the ISS-photo blue, keep land and clouds
  float lum = dot(c, vec3(0.3, 0.59, 0.11));
  float water = smoothstep(0.02, 0.0, c.r - c.b * 0.55) * (1.0 - smoothstep(0.06, 0.2, lum));
  c = mix(c, vec3(0.012, 0.05, 0.16) + c * vec3(0.6, 1.3, 1.9), water);
  vec3 V = normalize(-(vP + uC));       // camera at the group origin, the sphere centred at uC
  float ndl = dot(n, uSun);
  float day = smoothstep(-0.08, 0.25, ndl);
  float lit = max(ndl, 0.0) * 0.85 + 0.15 * day;
  vec3 col = c * lit * 1.9;
  // sun glint on the water
  vec3 H = normalize(uSun + V);
  col += water * pow(max(dot(n, H), 0.0), 140.0) * vec3(1.0, 0.95, 0.85) * 2.2 * day;
  // aerial haze toward the limb
  float mu = max(dot(n, V), 0.0);
  float haze = pow(1.0 - mu, 2.6);
  col = mix(col, vec3(0.32, 0.55, 1.0) * (0.25 + 0.9 * day), haze * 0.75 * (0.25 + 0.75 * day));
  col += vec3(0.05, 0.12, 0.35) * pow(1.0 - mu, 6.0) * day;
  gl_FragColor = vec4(col * uK, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const ATM_F = /* glsl */ `
uniform vec3 uSun; uniform float uR; uniform float uRa; uniform vec3 uC; uniform float uK;
varying vec3 vN; varying vec3 vP;
void main() {
  vec3 d = normalize(vP + uC);                 // view ray from the camera (group origin); the shell is centred at uC
  vec3 cp = d * dot(uC, d);
  float h = length(cp - uC);
  float a = (h - uR) / (uRa - uR);
  float g = h > uR ? exp(-a * 5.0) : exp(-(uR - h) / (0.35 * (uRa - uR)));
  g *= smoothstep(1.0, 0.85, a);
  vec3 up = normalize(cp - uC);
  float sunSide = smoothstep(-0.35, 0.45, dot(up, uSun));
  vec3 col = mix(vec3(0.08, 0.22, 0.95), vec3(0.45, 0.78, 1.0), exp(-max(a, 0.0) * 3.0)) * g * (0.15 + 1.6 * sunSide);
  gl_FragColor = vec4(col * uK, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const STAR_V = /* glsl */ `
attribute float aSize; attribute vec3 aCol; uniform float uPx; varying vec3 vC;
void main() { vC = aCol; gl_PointSize = aSize * uPx; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const STAR_F = /* glsl */ `
uniform float uK; varying vec3 vC;
void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float a = 1.0 - smoothstep(0.35, 1.0, r); gl_FragColor = vec4(vC * a * uK, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SUN_F = /* glsl */ `
uniform float uK; varying vec2 vUv;
void main() { float r = length(vUv - 0.5) * 2.0; float core = 1.0 - smoothstep(0.1, 0.13, r); float halo = exp(-r * 7.0) * 1.2 + exp(-r * 2.6) * 0.18;
  gl_FragColor = vec4(vec3(1.0, 0.97, 0.92) * (core * 60.0 + halo * 6.0) * uK, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const UV_V = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const hash = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const starGeo = () => {
  const N = 900, pos: number[] = [], size: number[] = [], col: number[] = [];
  for (let i = 0; i < N; i++) {
    const z = hash(i, 1) * 2 - 1, a = hash(i, 2) * Math.PI * 2, r = Math.sqrt(1 - z * z);
    pos.push(r * Math.cos(a) * 800, z * 800, r * Math.sin(a) * 800);
    const m = hash(i, 3) ** 3.2;                         // mostly faint, a few bright
    size.push(2.5 + 2.2 * m);
    const k = 0.18 + 0.9 * m, warm = hash(i, 4);
    col.push(k * (warm > 0.7 ? 1.0 : 0.85), k * 0.92, k * (warm > 0.7 ? 0.82 : 1.0));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aSize", new THREE.Float32BufferAttribute(size, 1));
  g.setAttribute("aCol", new THREE.Float32BufferAttribute(col, 3));
  return g;
};
const geoCache: { stars?: THREE.BufferGeometry; earth?: THREE.SphereGeometry; atm?: THREE.SphereGeometry; quad?: THREE.PlaneGeometry } = {};

/** the matrix that takes a world direction to the Earth texture frame: world up -> (lat, lon), world -z -> heading */
function earthRot(lat: number, lon: number, heading: number) {
  const d = Math.PI / 180, la = lat * d, lo = lon * d;
  const up = new THREE.Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
  const north = new THREE.Vector3(-Math.sin(la) * Math.sin(lo), Math.cos(la), -Math.sin(la) * Math.cos(lo));
  const east = new THREE.Vector3().crossVectors(north, up).normalize();
  const h = heading * d;
  const fwd = north.clone().multiplyScalar(Math.cos(h)).addScaledVector(east, Math.sin(h));   // world -z
  const right = new THREE.Vector3().crossVectors(fwd, up).normalize();                       // world +x
  return new THREE.Matrix3().set(right.x, up.x, -fwd.x, right.y, up.y, -fwd.y, right.z, up.z, -fwd.z);
}

const loadEarth = () => new THREE.TextureLoader().loadAsync(assetUrl("space/earth_8k.jpg")).then((t) => {
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
  return t;
});

/** the sky at infinity: stars, the Earth with its atmosphere, the sun (no lights) */
export const SpaceSky: React.FC<SkyProps> = ({ earth = true, stars = 0.7, sun = true }) => {
  const st = useContext(StageCtx);
  const { scene, gl } = useThree();
  const day = useAsset<THREE.Texture>("tex:space/earth_8k.jpg", loadEarth);
  // black background, no fog, the space reflection map (black above, the blue Earth below, the sun) for metal / glass
  useSceneState(scene, "space-bg", () => ({ background: new THREE.Color(SPACE_BG), fog: null, environment: spaceEnv(gl), environmentIntensity: 1 }));
  const mats = useMemo(() => {
    const sunV = new THREE.Vector3(...SUN_DIR);
    const earthM = new THREE.ShaderMaterial({ uniforms: { uDay: { value: null }, uSun: { value: sunV }, uRot: { value: new THREE.Matrix3() }, uK: { value: 1 }, uC: { value: new THREE.Vector3(0, -D, 0) } }, vertexShader: EARTH_V, fragmentShader: EARTH_F, depthWrite: false, depthTest: false });
    const atmM = new THREE.ShaderMaterial({ uniforms: { uSun: { value: sunV }, uR: { value: R_E }, uRa: { value: R_ATM }, uC: { value: new THREE.Vector3(0, -D, 0) }, uK: { value: 1 } }, vertexShader: EARTH_V, fragmentShader: ATM_F, depthWrite: false, depthTest: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: false });   // opaque list: drawn first (renderOrder), never over the station
    const starM = new THREE.ShaderMaterial({ uniforms: { uPx: { value: 1 }, uK: { value: 1 } }, vertexShader: STAR_V, fragmentShader: STAR_F, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, transparent: false });   // opaque list: drawn first (renderOrder), never over the station
    const sunM = new THREE.ShaderMaterial({ uniforms: { uK: { value: 1 } }, vertexShader: UV_V, fragmentShader: SUN_F, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, transparent: false });   // opaque list: drawn first (renderOrder), never over the station
    return { earthM, atmM, starM, sunM };
  }, []);
  useEffect(() => () => { Object.values(mats).forEach((m) => m.dispose()); }, [mats]);
  geoCache.stars ??= starGeo();
  geoCache.earth ??= new THREE.SphereGeometry(R_E, 256, 192);
  geoCache.atm ??= new THREE.SphereGeometry(R_ATM, 160, 120);
  geoCache.quad ??= new THREE.PlaneGeometry(1, 1);
  const eo: EarthOpts = typeof earth === "object" ? earth : {};
  mats.earthM.uniforms.uDay.value = day;
  (mats.earthM.uniforms.uRot.value as THREE.Matrix3).copy(earthRot(eo.lat ?? 24, eo.lon ?? -22, eo.heading ?? 0));
  mats.earthM.uniforms.uK.value = eo.brightness ?? 1;
  const cam = st?.cam;
  const at: V3 = cam ? cam.pos : [0, 0, 0];
  // stars: constant size in output px; dimmed when the sun is in (or near) the frame
  mats.starM.uniforms.uPx.value = (st?.pxH ?? 1920) / 1920;
  let sunIn = 0;
  if (cam) {
    const f = new THREE.Vector3(cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2]).normalize();
    const ang = Math.acos(Math.min(1, f.dot(new THREE.Vector3(...SUN_DIR)))) * (180 / Math.PI);
    sunIn = 1 - Math.min(1, Math.max(0, (ang - cam.fov * 0.5) / 25));
  }
  mats.starM.uniforms.uK.value = stars * (1 - 0.8 * sunIn);
  // the sun billboard faces the camera
  const sunPos = new THREE.Vector3(...SUN_DIR).multiplyScalar(850);
  const sunQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(sunPos, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0)));
  return (
    <group position={at}>
      {stars > 0 ? <points geometry={geoCache.stars} material={mats.starM} renderOrder={-30} frustumCulled={false} /> : null}
      {sun ? <mesh geometry={geoCache.quad} material={mats.sunM} position={sunPos} quaternion={sunQ} scale={80} renderOrder={-29} frustumCulled={false} /> : null}
      {earth !== false && day ? <>
        <mesh geometry={geoCache.earth} material={mats.earthM} position={[0, -D, 0]} renderOrder={-28} frustumCulled={false} />
        <mesh geometry={geoCache.atm} material={mats.atmM} position={[0, -D, 0]} renderOrder={-27} frustumCulled={false} />
      </> : null}
    </group>
  );
};

export type SpaceLightsProps = {
  target?: V3;           // what the sun's shadow box centres on (default: the shot's first look point)
  shadowSize?: number;   // half-size of the shadow box (m), default 8
  sunI?: number;         // sun intensity (default 3.4)
  earthI?: number;       // blue earthshine from below (default 1.0)
  shadows?: boolean;     // default true
  sunDir?: V3;           // per-shot cheat of the sun direction (toward the light); the toon cards read THIS light as their key
};
/** hard white sunlight (shadows) + soft blue earthshine from below + a whisper of fill (space shadows stay deep) */
export const SpaceLights: React.FC<SpaceLightsProps> = ({ target, shadowSize = 8, sunI = 3.4, earthI = 1.0, shadows = true, sunDir }) => {
  const st = useContext(StageCtx);
  const tg = target ?? st?.cam0.look ?? [0, 0, 0];
  const L = useMemo(() => {
    const sun = new THREE.DirectionalLight("#fff6ea");
    sun.name = "key";
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02;
    sun.shadow.camera.layers.enableAll();
    const earth = new THREE.DirectionalLight("#7fa8e8");
    const hemi = new THREE.HemisphereLight("#06080c", "#2c4a80", 0.45);
    return { sun, earth, hemi };
  }, []);
  const S = shadowSize, sc = L.sun.shadow.camera;
  if (sc.right !== S) { sc.left = -S; sc.right = S; sc.top = S; sc.bottom = -S; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix(); }
  L.sun.intensity = sunI; L.sun.castShadow = shadows;
  const sd = sunDir ? new THREE.Vector3(...sunDir).normalize() : new THREE.Vector3(...SUN_DIR);
  L.sun.position.set(tg[0] + sd.x * 80, tg[1] + sd.y * 80, tg[2] + sd.z * 80);
  L.sun.target.position.set(...tg);
  L.earth.intensity = earthI;
  L.earth.position.set(tg[0] + 0.15 * 50, tg[1] - 50, tg[2] + 0.2 * 50);
  L.earth.target.position.set(...tg);
  return (
    <>
      <primitive object={L.sun} dispose={null} /><primitive object={L.sun.target} dispose={null} />
      <primitive object={L.earth} dispose={null} /><primitive object={L.earth.target} dispose={null} />
      <primitive object={L.hemi} dispose={null} />
    </>
  );
};

export type SpaceBackdropProps = SkyProps & { lights?: boolean | SpaceLightsProps; shadowTarget?: V3; shadowSize?: number };
/** sky + lights in one (lights default on) */
export const SpaceBackdrop: React.FC<SpaceBackdropProps> = ({ lights = true, shadowTarget, shadowSize, ...sky }) => (
  <>
    <SpaceSky {...sky} />
    {lights ? <SpaceLights target={shadowTarget} shadowSize={shadowSize} {...(typeof lights === "object" ? lights : {})} /> : null}
  </>
);
