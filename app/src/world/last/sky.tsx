// What If 03 "Last Human": the sky over the city (agent B). A dome that rides with the camera (radius 0.92 x far, on
// NOINK, fog-free) drawn from a time-of-day state: zenith / horizon gradient, sun glow + disc, thin high clouds, an old
// contrail that spreads and fades, twilight, and the night: airglow at the horizon, a believable Milky Way (a tilted
// band with a warm bulge near the horizon, mottled star clouds and dark dust rifts) and ~9000 point stars, denser in
// the band. Colours are given as ON-SCREEN sRGB and untoned (engine tone.ts), so the horizon matches the fog colour
// (`skyFog(state)` gives the LookRig fog colour for a state). Presets: SKY.morning / noon / dusk / blue / night;
// mixSky(a, b, t) blends two of them (e.g. dusk -> night while the city goes dark).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useStage } from "../../engine/context";
import { untone } from "../../engine/tone";
import { NOINK } from "../../engine/ink";
import { NOISE_GLSL, memo, rng, V3 } from "../util";

export type SkyState = {
  zenith: string; horizon: string; ground: string;   // on-screen colours
  sunDir: V3; sunCol: string; sunGlow: number; disc: number; // glow strength, disc brightness (0 = hidden)
  twilight: number;   // warm band low on the sun side (0..1)
  clouds: number;     // thin high clouds 0..1
  stars: number; milky: number; airglow: number;
  bright: number;     // overall gain of the gradient
};
const n3 = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** a sun direction from azimuth (deg, 0 = +x east, 90 = +z south) and elevation (deg) */
export const sunAt = (az: number, el: number): V3 => {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  return [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)];
};
export const SKY: Record<"morning" | "noon" | "dusk" | "blue" | "night", SkyState> = {
  // low sun in the east: pale clear blue, warm haze at the horizon
  morning: { zenith: "#5f8fc8", horizon: "#e6dccb", ground: "#b9b1a4", sunDir: sunAt(8, 17), sunCol: "#fff0d8", sunGlow: 0.9, disc: 1, twilight: 0.15, clouds: 0.35, stars: 0, milky: 0, airglow: 0, bright: 1 },
  noon: { zenith: "#4f86cf", horizon: "#cfe0ef", ground: "#a9a69c", sunDir: sunAt(95, 58), sunCol: "#fffaf0", sunGlow: 0.6, disc: 1, twilight: 0, clouds: 0.45, stars: 0, milky: 0, airglow: 0, bright: 1 },
  // sun just under the horizon behind the city (west): orange band, deep blue overhead
  dusk: { zenith: "#24365f", horizon: "#e0906a", ground: "#2a2630", sunDir: sunAt(196, -3), sunCol: "#ff9a5c", sunGlow: 1.0, disc: 0, twilight: 1, clouds: 0.25, stars: 0.12, milky: 0, airglow: 0, bright: 1 },
  blue: { zenith: "#121c38", horizon: "#4f5c7d", ground: "#15161c", sunDir: sunAt(196, -9), sunCol: "#c07a6a", sunGlow: 0.55, disc: 0, twilight: 0.35, clouds: 0.1, stars: 0.5, milky: 0.15, airglow: 0.2, bright: 1 },
  // moonless, no light pollution
  night: { zenith: "#03050b", horizon: "#0f1420", ground: "#050608", sunDir: sunAt(196, -30), sunCol: "#000000", sunGlow: 0, disc: 0, twilight: 0, clouds: 0, stars: 1, milky: 1, airglow: 1, bright: 1 },
};
const mixC = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export function mixSky(a: SkyState, b: SkyState, t: number): SkyState {
  return {
    zenith: mixC(a.zenith, b.zenith, t), horizon: mixC(a.horizon, b.horizon, t), ground: mixC(a.ground, b.ground, t),
    sunDir: n3([lerp(a.sunDir[0], b.sunDir[0], t), lerp(a.sunDir[1], b.sunDir[1], t), lerp(a.sunDir[2], b.sunDir[2], t)]),
    sunCol: mixC(a.sunCol, b.sunCol, t), sunGlow: lerp(a.sunGlow, b.sunGlow, t), disc: lerp(a.disc, b.disc, t),
    twilight: lerp(a.twilight, b.twilight, t), clouds: lerp(a.clouds, b.clouds, t), stars: lerp(a.stars, b.stars, t),
    milky: lerp(a.milky, b.milky, t), airglow: lerp(a.airglow, b.airglow, t), bright: lerp(a.bright, b.bright, t),
  };
}
/** the fog colour (on-screen hex) that matches the sky's horizon */
export const skyFog = (s: SkyState) => s.horizon;

/** the Milky Way's frame: the galactic centre low in the east-north-east, the band rising nearly upright over the city */
/** a Milky Way frame from the galactic centre direction c and a second point q on the band */
export const galaxyFrame = (c: V3, q: V3) => {
  const C = n3(c), Q = n3(q);
  const N = n3([C[1] * Q[2] - C[2] * Q[1], C[2] * Q[0] - C[0] * Q[2], C[0] * Q[1] - C[1] * Q[0]]);
  const B = n3([N[1] * C[2] - N[2] * C[1], N[2] * C[0] - N[0] * C[2], N[0] * C[1] - N[1] * C[0]]);
  return { C, N, B };
};
// galactic centre east-north-east, clear of the towers; the band rises almost upright and passes just west of the
// zenith (reads well in a 9:16 frame). Shots may turn it (the sky wheels round over a night and over the months).
export const GALAXY = galaxyFrame(sunAt(-20, 34), sunAt(150, 70));

export type ContrailSpec = { from: V3; to: V3; amount: number; age: number };   // great-circle arc from -> to (dirs)

const SKY_FRAG = /* glsl */ `
uniform vec3 uZen, uHor, uGround, uSunDir, uSunCol;
uniform float uGlow, uDisc, uTwi, uClouds, uMilky, uAir, uBright, uTime;
uniform vec3 uGalC, uGalN, uGalB;
uniform vec3 uTrA, uTrB; uniform float uTrail, uTrAge;
varying vec3 vDir;
${NOISE_GLSL}
float fbm3(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * wiNoise(p); p = p * 2.07 + 13.7; a *= 0.5; } return v; }
vec3 milky(vec3 d) {
  float b = asin(clamp(dot(d, uGalN), -1.0, 1.0));
  float l = atan(dot(d, uGalB), dot(d, uGalC));
  float core = exp(-(l * l) / 0.55);
  float w = 0.11 + 0.1 * core;
  float band = exp(-(b * b) / (w * w));
  // star clouds: mottled brightness along the band
  float m = fbm3(vec2(l * 7.0, b * 9.0) + 3.0) * 0.5 + 0.5;
  float m2 = fbm3(vec2(l * 22.0, b * 26.0) + 9.0) * 0.5 + 0.5;
  float cloud = band * (0.35 + 0.9 * m * m) * (0.75 + 0.5 * m2);
  // bulge around the centre
  float bulge = exp(-(l * l * 4.0 + b * b * 18.0)) * 1.6;
  // dust lanes: the great rift (a dark split along the middle, wandering), plus patchy dark nebulae
  float rc = 0.012 * sin(l * 2.3) + 0.03 * fbm3(vec2(l * 3.0, 1.7));
  float rift = exp(-pow((b - rc) / (0.02 + 0.02 * core), 2.0)) * (0.55 + 0.45 * smoothstep(-0.2, 0.4, fbm3(vec2(l * 5.0, b * 12.0) + 21.0)));
  float dark = smoothstep(0.1, 0.55, fbm3(vec2(l * 9.0, b * 14.0) + 40.0)) * band;
  float lum = (cloud + bulge) * (1.0 - 0.85 * rift) * (1.0 - 0.5 * dark);
  vec3 col = mix(vec3(0.78, 0.84, 1.0), vec3(1.0, 0.82, 0.6), clamp(core * 0.9 + bulge * 0.4, 0.0, 1.0));
  // unresolved stars: fine grain inside the band
  float grain = smoothstep(0.55, 1.0, wiNoise(vec2(l * 420.0, b * 420.0)) * 0.5 + 0.5);
  return col * (lum * 0.06 + grain * band * 0.035);
}
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  // gradient: horizon -> zenith, darker toward the ground
  vec3 c = mix(uHor, uZen, pow(smoothstep(-0.02, 0.75, h), 0.55));
  c = mix(c, uGround, smoothstep(0.0, -0.12, h));
  // sun glow (Mie) and the twilight band on the sun side
  vec3 sd = normalize(uSunDir);
  float cs = max(dot(d, sd), 0.0);
  float hs = max(dot(normalize(vec3(d.x, 0.0, d.z) + 1e-5), normalize(vec3(sd.x, 0.0, sd.z) + 1e-5)), 0.0);
  c += uSunCol * uGlow * (pow(cs, 8.0) * 0.45 + pow(cs, 64.0) * 0.8);
  c += uSunCol * uTwi * pow(hs, 3.0) * exp(-max(h, 0.0) * 9.0) * 0.9 * step(-0.05, h);
  // sun disc
  c += uSunCol * uDisc * 18.0 * smoothstep(0.99985, 0.99993, cs);
  // airglow: a faint green-brown band 5-15 deg up
  c += vec3(0.010, 0.014, 0.008) * uAir * exp(-pow((h - 0.12) / 0.1, 2.0)) * step(0.0, h);
  // thin high clouds (plane projection)
  if (uClouds > 0.0 && h > 0.02) {
    vec2 q = d.xz / (h + 0.06) * 0.9 + vec2(uTime * 0.004, 0.0);
    float n = fbm3(q * vec2(0.7, 1.6) + 5.0);
    float cl = smoothstep(0.12, 0.55, n) * uClouds * smoothstep(0.02, 0.2, h);
    vec3 cc = mix(uHor * 1.05, vec3(1.0, 0.97, 0.94), 0.5) + uSunCol * uGlow * pow(cs, 4.0) * 0.4;
    c = mix(c, cc * uBright, cl * 0.55);
  }
  // the old contrail: a great-circle arc that spreads and thins with age
  if (uTrail > 0.0) {
    vec3 n = normalize(cross(uTrA, uTrB));
    float off = asin(clamp(dot(d, n), -1.0, 1.0));
    vec3 tA = normalize(uTrA), tB = normalize(cross(n, tA));
    float a = atan(dot(d, tB), dot(d, tA));
    float aEnd = atan(dot(uTrB, tB), dot(uTrB, tA));
    float along = smoothstep(-0.02, 0.06, a) * smoothstep(aEnd + 0.02, aEnd - 0.12, a);
    float w = 0.0035 + 0.012 * uTrAge;
    float brk = smoothstep(-0.35, 0.45, fbm3(vec2(a * 40.0, off * 300.0) + 7.0) + 0.3 - 0.5 * uTrAge);
    float tr = exp(-pow(off / w, 2.0)) * along * brk;
    float edge = exp(-pow(off / (w * 2.8), 2.0)) * along * 0.25;
    c = mix(c, vec3(0.97, 0.97, 0.98) * uBright, clamp((tr * (1.0 - 0.6 * uTrAge) + edge * uTrAge) * uTrail, 0.0, 0.85));
  }
  if (uMilky > 0.0) c += milky(d) * uMilky * smoothstep(-0.02, 0.18, h);
  gl_FragColor = vec4(c * uBright, 1.0);
}`;

const skyMat = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
  uniforms: {
    uZen: { value: new THREE.Vector3() }, uHor: { value: new THREE.Vector3() }, uGround: { value: new THREE.Vector3() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Vector3() },
    uGlow: { value: 0 }, uDisc: { value: 0 }, uTwi: { value: 0 }, uClouds: { value: 0 }, uMilky: { value: 0 }, uAir: { value: 0 }, uBright: { value: 1 }, uTime: { value: 0 },
    uGalC: { value: new THREE.Vector3(...GALAXY.C) }, uGalN: { value: new THREE.Vector3(...GALAXY.N) }, uGalB: { value: new THREE.Vector3(...GALAXY.B) },
    uTrA: { value: new THREE.Vector3(1, 0, 0) }, uTrB: { value: new THREE.Vector3(0, 0, 1) }, uTrail: { value: 0 }, uTrAge: { value: 0 },
  },
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: SKY_FRAG,
});

// ---------------------------------------------------------------- point stars (denser in the band)
const starGeo = () => memo("last-stars", () => {
  const n = 9000, r = rng(2026), pos = new Float32Array(n * 3), att = new Float32Array(n * 3);
  const { C, N, B } = GALAXY;
  for (let i = 0; i < n; i++) {
    let d: V3;
    if (i < n * 0.42) {
      // in the band: gaussian latitude, longitude weighted toward the centre
      const g = () => { let s = 0; for (let k = 0; k < 4; k++) s += r(); return (s - 2) / 0.58; };
      const l = (r() < 0.5 ? g() * 0.9 : (r() - 0.5) * 2 * Math.PI), b = g() * 0.12;
      const cl = Math.cos(l), sl = Math.sin(l), cb = Math.cos(b), sb = Math.sin(b);
      d = [(C[0] * cl + B[0] * sl) * cb + N[0] * sb, (C[1] * cl + B[1] * sl) * cb + N[1] * sb, (C[2] * cl + B[2] * sl) * cb + N[2] * sb];
    } else {
      const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      d = [Math.cos(a) * s, u, Math.sin(a) * s];
    }
    if (d[1] < -0.05) d[1] = -d[1];
    pos.set(n3(d), i * 3);
    const m = r();
    const bright = m < 0.82 ? 0.25 + r() * 0.5 : m < 0.97 ? 0.8 + r() * 1.0 : 2.0 + r() * 3.0;
    att.set([bright, r() * 6.283, r()], i * 3);       // brightness, twinkle phase, colour temperature 0..1
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aStar", new THREE.BufferAttribute(att, 3));
  return g;
});
const starMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, fog: false,
  uniforms: { uR: { value: 1000 }, uAmt: { value: 0 }, uPx: { value: 1 }, uTime: { value: 0 } },
  vertexShader: `attribute vec3 aStar; uniform float uR, uPx, uTime; varying float vB; varying vec3 vC;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position * uR, 1.0);
      gl_Position = projectionMatrix * mv;
      float tw = 0.82 + 0.18 * sin(uTime * 3.1 + aStar.y * 7.0);
      float ext = smoothstep(0.0, 0.22, (mat3(modelMatrix) * position).y);   // extinction near the horizon (world up)
      vB = aStar.x * tw * ext;
      vC = mix(vec3(0.75, 0.83, 1.0), vec3(1.0, 0.86, 0.66), aStar.z);
      gl_PointSize = (1.3 + min(aStar.x, 2.5) * 0.9) * uPx * 1.6;
    }`,
  fragmentShader: `uniform float uAmt; varying float vB; varying vec3 vC;
    void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float a = exp(-dot(p, p) * 4.0); gl_FragColor = vec4(vC * vB * a * uAmt * 1.1, 1.0); }`,
});

const v3 = (hex: string) => { const c = untone(hex); return new THREE.Vector3(c.r, c.g, c.b); };
const lin = (hex: string) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };

export type SkyProps = { state: SkyState; contrail?: ContrailSpec; starScale?: number; milkyScale?: number;
  galaxy?: [V3, V3];             // [centre, a second point on the band] (directions); default GALAXY
};
/** the sky dome (put it in any outdoor shot; it follows the camera) */
export const Sky: React.FC<SkyProps> = ({ state: s, contrail, starScale = 1, milkyScale = 1, galaxy }) => {
  const st = useStage();
  const { camera } = useThree();
  const mat = useMemo(skyMat, []);
  const sMat = useMemo(starMat, []);
  const objs = useMemo(() => {
    const g = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), mat);
    dome.renderOrder = -10; dome.frustumCulled = false; dome.layers.set(NOINK);
    const stars = new THREE.Points(starGeo(), sMat);
    stars.renderOrder = -9; stars.frustumCulled = false; stars.layers.set(NOINK);
    g.add(dome, stars);
    return { g, dome, stars };
  }, [mat, sMat]);
  const R = (camera as THREE.PerspectiveCamera).far * 0.92;
  const u = mat.uniforms;
  u.uZen.value.copy(v3(s.zenith)); u.uHor.value.copy(v3(s.horizon)); u.uGround.value.copy(v3(s.ground));
  u.uSunDir.value.set(...s.sunDir); u.uSunCol.value.copy(lin(s.sunCol));
  u.uGlow.value = s.sunGlow; u.uDisc.value = s.disc; u.uTwi.value = s.twilight; u.uClouds.value = s.clouds;
  u.uMilky.value = s.milky * milkyScale; u.uAir.value = s.airglow; u.uBright.value = s.bright; u.uTime.value = st.f / 30;
  u.uTrail.value = contrail?.amount ?? 0; u.uTrAge.value = contrail?.age ?? 0;
  if (contrail) { u.uTrA.value.set(...n3(contrail.from)); u.uTrB.value.set(...n3(contrail.to)); }
  sMat.uniforms.uR.value = R * 0.97; sMat.uniforms.uAmt.value = s.stars * starScale; sMat.uniforms.uPx.value = st.pxH / 1920; sMat.uniforms.uTime.value = st.f / 30;
  // turn the Milky Way (band uniforms + the band's point stars) to this shot's frame
  const G = galaxy ? galaxyFrame(galaxy[0], galaxy[1]) : GALAXY;
  u.uGalC.value.set(...G.C); u.uGalN.value.set(...G.N); u.uGalB.value.set(...G.B);
  const m0 = new THREE.Matrix4().makeBasis(new THREE.Vector3(...GALAXY.C), new THREE.Vector3(...GALAXY.N), new THREE.Vector3(...GALAXY.B));
  const m1 = new THREE.Matrix4().makeBasis(new THREE.Vector3(...G.C), new THREE.Vector3(...G.N), new THREE.Vector3(...G.B));
  objs.stars.quaternion.setFromRotationMatrix(m1.multiply(m0.transpose()));
  objs.dome.scale.setScalar(R);
  objs.g.position.set(...st.cam.pos);
  objs.stars.visible = s.stars * starScale > 0.01;
  return <primitive object={objs.g} dispose={null} />;
};
