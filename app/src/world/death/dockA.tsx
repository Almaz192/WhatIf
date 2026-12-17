// READY
// What If 10 "Faked Death" (agent A): the NIGHT RIVER DOCK of s1a, s1b, s7a. Metres, y up: the dock's deck is y = 0 and ends at z = 0 (the river is z > 0),
// the water is y = WL. A painted panorama (city lights across the river, cranes and sheds on the land side) is both the sky and what the water mirrors.
//   <DockSet f car={{ m, lights, glow }} foam mist land />   the whole set with its lights; the toon key is a prop of <DockSet>
//   <Splash f at f0 k />   droplets, a water crown and spray; <Beams m k/> the headlight cones (cut at the water line)
// Deterministic: seeded by index, pure functions of the frame, written while rendering.
import React, { useMemo } from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { useStage } from "../../engine/context";
import { memo, rng, NOISE_GLSL } from "../util";
import { Parts, V3, box, rbox, cyl, plane, std, glow, canvasTex, StaticParts, planksTex } from "../sleep/nightsKit";

export const WL = -2.0;
const EL0 = -3, EL1 = 42;                               // the panorama's elevation range (degrees)
const PW = 8192, PH = 1024;
const py = (el: number) => PH * (1 - (el - EL0) / (EL1 - EL0));
/** az: 0 = +z (across the river), + = toward +x; u = 0.5 + az / 360 */
const px = (az: number) => PW * (0.5 + az / 360);
const panoTex = () => {
  const t = canvasTex("deathA:pano", PW, PH, (g) => {
    const r = rng(31), hz = py(0), s = g.createLinearGradient(0, 0, 0, hz);
    s.addColorStop(0, "#0b1430"); s.addColorStop(0.55, "#16244c"); s.addColorStop(0.85, "#3a3f6a"); s.addColorStop(1, "#7a5a68"); g.fillStyle = s; g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(215,228,255,${0.2 + 0.6 * r()})`; g.beginPath(); g.arc(r() * PW, r() * hz * 0.75, 0.9 + 1.5 * r(), 0, 7); g.fill(); }
    for (let i = 0; i < 26; i++) {       // low clouds lit by the city
      const x = r() * PW, y = py(9 + 20 * r()), w = 240 + 420 * r();
      for (let k = 0; k < 7; k++) { const R = w * (0.2 + 0.14 * r()), q = g.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0, "rgba(120,110,150,0.22)"); q.addColorStop(1, "rgba(120,110,150,0)"); g.save(); g.translate(x + (k - 3) * w * 0.2, y + 14 * (r() - 0.5)); g.scale(1, 0.32); g.fillStyle = q; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.restore(); }
    }
    // the city: three rows of towers with lit windows
    const L: [number, number, number, number, string[], number][] = [[150, 46, 9.5, 2.5, ["#2a3158", "#262c50"], 0.3], [105, 66, 13.5, 3, ["#1a2144", "#1d2448", "#161c3a"], 0.42], [70, 84, 8, 2, ["#10162e", "#131a34"], 0.5]];
    for (const [n, wMin, hMax, hMin, cols, occ] of L) for (let i = 0; i < n; i++) {
      const az = -152 + (304 * (i + r() * 0.8)) / n, w = wMin * (0.7 + 0.8 * r()), hump = 0.55 + 0.45 * Math.cos(((az + 105) * Math.PI) / 70) ** 2, y0 = py(hMin + (hMax - hMin) * Math.pow(r(), 1.3) * hump), x = px(az);
      g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, y0, w, hz + 6 - y0);
      if (r() < 0.3) { g.fillRect(x + w * 0.45, y0 - 34, 4, 36); g.fillStyle = "#ff4a3a"; g.beginPath(); g.arc(x + w * 0.45 + 2, y0 - 34, 5, 0, 7); g.fill(); }
      const cw = 8.5, ch = 12; for (let y = y0 + 8; y < hz - 8; y += ch) for (let xx = x + 5; xx < x + w - 6; xx += cw) if (r() < occ) { g.globalAlpha = 0.45 + 0.55 * r(); g.fillStyle = ["#ffd58c", "#ffe9c0", "#ffc670", "#bcd8ff"][Math.floor(r() * 4)]; g.fillRect(xx, y, 4.6, 6.4); }
      g.globalAlpha = 1;
    }
    for (let i = 0; i < 260; i++) { const az = -152 + 304 * r(), c = ["#ffc46a", "#ffe2a8", "#ffb050", "#9fd0ff", "#ff6a4a"][Math.floor(r() * 5)], x = px(az), y = hz - 3 - 8 * r(), q = g.createRadialGradient(x, y, 0, x, y, 11); q.addColorStop(0, c); q.addColorStop(0.25, c); q.addColorStop(1, "rgba(255,180,90,0)"); g.fillStyle = q; g.fillRect(x - 11, y - 11, 22, 22); }
    // the land side: sheds, gantry cranes, a water tower, trees; a few lamps
    g.fillStyle = "#0d1226";
    for (const s0 of [-1, 1]) for (let i = 0; i < 9; i++) { const az = s0 * (148 + i * 4), x = px(az), w = 70 + 60 * r(), h = py(1.6 + 2.6 * r()); g.fillStyle = i % 2 ? "#0f1630" : "#0b1024"; g.fillRect(x - w / 2, h, w, hz + 6 - h); for (let k = 0; k < 4; k++) if (r() < 0.5) { g.fillStyle = "#ffcf86"; g.fillRect(x - w / 2 + 10 + k * 17, h + 16, 8, 8); } }
    g.strokeStyle = "#0a0f22"; g.lineWidth = 9; g.lineCap = "round";
    for (const az of [-166, -157, 160, 171]) { const x = px(az), y1 = py(13); g.beginPath(); for (const dx of [-34, 34]) { g.moveTo(x + dx, hz); g.lineTo(x + dx * 0.7, y1); } g.moveTo(x - 130, y1); g.lineTo(x + 70, y1); g.moveTo(x, y1 - 46); g.lineTo(x - 125, y1); g.moveTo(x, y1 - 46); g.lineTo(x + 65, y1); g.moveTo(x, y1); g.lineTo(x, y1 - 46); g.stroke(); g.fillStyle = "#ff4a3a"; g.beginPath(); g.arc(x, y1 - 50, 7, 0, 7); g.fill(); }
    const h2 = g.createLinearGradient(0, py(7), 0, hz); h2.addColorStop(0, "rgba(150,120,140,0)"); h2.addColorStop(1, "rgba(180,130,120,0.3)"); g.fillStyle = h2; g.fillRect(0, py(7), PW, hz - py(7));
    g.fillStyle = "#0a1020"; g.fillRect(0, hz, PW, PH - hz);
  }, [1, 1]);
  t.wrapT = THREE.ClampToEdgeWrapping; return t;
};
const SKY_GLSL = /* glsl */ `
uniform sampler2D uPano;
vec3 pano(vec3 d, float bias) {
  float el = degrees(asin(clamp(d.y, -1.0, 1.0))), u = 0.5 + degrees(atan(d.x, d.z)) / 360.0;
  return texture2D(uPano, vec2(u, clamp((el + 3.0) / 45.0, 0.002, 0.998)), bias).rgb;
}`;
const skyMat = () => memo("deathA:dock:sky", () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uPano: { value: panoTex() }, uC: { value: new THREE.Vector3() } },
  vertexShader: "varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }",
  fragmentShader: `${SKY_GLSL} varying vec3 vP; uniform vec3 uC; void main(){ vec3 c = pano(normalize(vP - uC), -0.5); gl_FragColor = vec4(c * 1.15 + c * c * 0.9, 1.0); }`,
}));

// ---------------------------------------------------------------- the water
const NL = 6;
export const DOCK_LAMPS: V3[] = [[3.35, 4.2, -0.75], [-3.35, 4.2, -5.2], [3.35, 4.2, -10.2], [-3.35, 4.2, -15.5]];
const waterMat = () => new THREE.ShaderMaterial({
  fog: false,
  uniforms: {
    uPano: { value: panoTex() }, uT: { value: 0 }, uLamp: { value: Array.from({ length: NL }, () => new THREE.Vector3(0, -99, 0)) },
    uH: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uHd: { value: new THREE.Vector3(0, 0, 1) }, uHi: { value: 0 }, uHs: { value: 1 }, uHc: { value: new THREE.Color("#ffe9b0") },
    uTail: { value: new THREE.Vector4(0, 0, 0, 0) }, uFoam: { value: new THREE.Vector4(0, 0, 1, 0) }, uRing: { value: new THREE.Vector4(0, 0, 0, 0) }, uBub: { value: new THREE.Vector4(0, 0, 1, 0) },
  },
  vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: /* glsl */ `${NOISE_GLSL}
  ${SKY_GLSL}
  varying vec3 vW; uniform float uT, uHi, uHs; uniform vec3 uLamp[${NL}], uH[2], uHd, uHc; uniform vec4 uTail, uFoam, uRing, uBub;
  float hgt(vec2 p) {
    float h = 0.5 * wiNoise(p * vec2(0.9, 1.3) + uT * vec2(0.22, 0.35)) + 0.28 * wiNoise(p * vec2(2.3, 3.1) - uT * vec2(0.4, 0.3)) + 0.12 * wiNoise(p * 6.0 + uT * 0.8);
    float d = length(p - uRing.xy), a = uRing.w;                       // rings running out from the car
    if (a > 0.0) { float env = smoothstep(uRing.z + 0.3, uRing.z - 0.6, d) * smoothstep(uRing.z - 5.5, uRing.z - 0.5, d); h += a * env * sin((d - uRing.z) * 5.2) / (1.0 + 0.12 * d); }
    return h;
  }
  void main(){
    vec3 V = normalize(cameraPosition - vW); float fd = length(cameraPosition - vW); vec2 p = vW.xz;
    float e = 0.03 + 0.004 * fd, h0 = hgt(p), k = 0.11 / (1.0 + fd * 0.02);
    vec3 N = normalize(vec3(-(hgt(p + vec2(e, 0.0)) - h0) / e * k, 1.0, -(hgt(p + vec2(0.0, e)) - h0) / e * k));
    vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.002; R = normalize(R);
    float fr = 0.05 + 0.95 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0);
    vec3 sky = pano(R, 1.2); sky = sky * 1.15 + sky * sky * 1.6;
    vec3 col = vec3(0.004, 0.011, 0.02) + sky * clamp(fr, 0.0, 0.9) * 0.85;
    for (int i = 0; i < ${NL}; i++) {                                   // the lamps' trails
      vec3 L = normalize(uLamp[i] - vW), d = R - L; vec3 sd = normalize(cross(vec3(0.0, 1.0, 0.0), V));
      float h = dot(d, sd), v = length(d - sd * h);
      col += vec3(1.0, 0.72, 0.4) * (exp(-h * h / 0.0016 - v * v / 0.035) * 2.6 + exp(-h * h / 0.02 - v * v / 0.3) * 0.10) / (1.0 + 0.002 * dot(uLamp[i] - vW, uLamp[i] - vW));
    }
    // the headlights: a pool where the beam meets the surface, a green-gold glow when they are under it
    vec2 hd = normalize(uHd.xz + vec2(1e-4)); float caus = 0.72 + 0.55 * clamp(wiNoise(p * 2.1 + uT * vec2(0.9, 0.7)) + 0.6 * wiNoise(p * 4.7 - uT * 1.1), -0.6, 1.0);
    for (int i = 0; i < 2; i++) {
      vec3 H = uH[i]; float dep = vW.y - H.y; vec2 c = H.xz; float att = 1.0;
      if (dep < 0.0) { float t = min(dep / min(uHd.y, -0.08), 14.0); c += uHd.xz * t; att = 1.0 / (1.0 + 0.1 * t); }
      vec2 d = p - c; float al = dot(d, hd), la = dot(d, vec2(-hd.y, hd.x)), u = max(dep, 0.0);
      float w = 0.4 + 0.22 * max(al, 0.0) + 0.3 * u;
      float beam = exp(-la * la / (w * w)) * exp(-max(al, 0.0) / (1.7 + 0.5 * u)) * smoothstep(-0.9 - u, 0.3, al);
      float core = exp(-dot(d, d) / (0.16 + 0.8 * u * u + 0.2 * u));
      vec3 cc = mix(uHc, vec3(0.2, 0.78, 0.55), clamp(0.25 + u * 0.55, 0.0, 1.0));
      col += cc * uHi * att * (beam * 1.25 * caus + core * (1.6 + 0.6 * caus)) * exp(-u * 0.35);
    }
    { vec2 d = p - uTail.xy; col += vec3(1.0, 0.07, 0.03) * uTail.w * exp(-dot(d, d) / uTail.z) * (0.6 + 0.5 * caus); }
    // white water
    { float d = length(p - uFoam.xy) / uFoam.z, n = wiFbm(p * 2.6 + uT * 0.4) * 0.5 + 0.5; float m = smoothstep(1.05, 0.25, d + (n - 0.5) * 0.9) * uFoam.w;
      float cells = smoothstep(0.35, 0.75, n + 0.4 * wiNoise(p * 9.0)); col = mix(col, vec3(0.55, 0.66, 0.74), clamp(m * cells, 0.0, 0.85)); }
    { float d = length(p - uBub.xy) / uBub.z, n = wiNoise(p * 15.0 + vec2(0.0, uT * 2.0)), q = smoothstep(0.35, 0.6, n) * smoothstep(1.0, 0.3, d) * uBub.w; col += vec3(0.34, 0.5, 0.48) * q; }
    float far = smoothstep(40.0, 240.0, fd); col = mix(col, vec3(0.10, 0.085, 0.13), far * 0.6);
    gl_FragColor = vec4(min(col, vec3(7.0)), 1.0);
  }`,
});
export type CarState = { m: THREE.Matrix4; lights: number; glow: number };
export const HEADL: V3[] = [[0.6, 0.71, 2.34], [-0.6, 0.71, 2.34]];
export type WaterFx = { foam?: [number, number, number, number]; ring?: [number, number, number, number]; tail?: [number, number, number, number]; bub?: [number, number, number, number] };
const Water: React.FC<{ f: number; car?: CarState | null; fx?: WaterFx }> = ({ f, car, fx }) => {
  const m = useMemo(waterMat, []), u = m.uniforms;
  u.uT.value = f / 30;
  DOCK_LAMPS.forEach((l, i) => (u.uLamp.value[i] as THREE.Vector3).set(...l));
  u.uHi.value = car ? car.glow : 0;
  if (car) { HEADL.forEach((h, i) => (u.uH.value[i] as THREE.Vector3).set(...h).applyMatrix4(car.m)); (u.uHd.value as THREE.Vector3).set(0, -0.06, 1).transformDirection(car.m); }
  (u.uFoam.value as THREE.Vector4).set(...(fx?.foam ?? [0, 0, 1, 0])); (u.uRing.value as THREE.Vector4).set(...(fx?.ring ?? [0, 0, 0, 0]));
  (u.uTail.value as THREE.Vector4).set(...(fx?.tail ?? [0, 0, 1, 0])); (u.uBub.value as THREE.Vector4).set(...(fx?.bub ?? [0, 0, 1, 0]));
  return <mesh position={[0, WL, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m} layers={NOINK} frustumCulled={false}><circleGeometry args={[420, 96]} /></mesh>;
};

// ---------------------------------------------------------------- the dock
const concreteWet = () => canvasTex("deathA:deck", 1024, 1024, (g) => {
  const r = rng(8); g.fillStyle = "#6c6f72"; g.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 26000; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.06 * r()})`; g.fillRect(r() * 1024, r() * 1024, 3, 3); }
  for (let k = 0; k < 18; k++) { const x = r() * 1024, y = r() * 1024, R = 60 + 130 * r(), q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, "rgba(20,24,30,0.5)"); q.addColorStop(1, "rgba(20,24,30,0)"); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  g.strokeStyle = "rgba(10,12,16,0.65)"; g.lineWidth = 6; for (const a of [256, 768]) { g.beginPath(); g.moveTo(0, a); g.lineTo(1024, a); g.moveTo(a, 0); g.lineTo(a, 1024); g.stroke(); }
}, [1 / 4, 1 / 4]);
const deckRough = () => canvasTex("deathA:deckR", 512, 512, (g) => {
  const r = rng(9); g.fillStyle = "#8a8a8a"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 16; k++) { const x = r() * 512, y = r() * 512, R = 40 + 80 * r(), q = g.createRadialGradient(x, y, R * 0.5, x, y, R); q.addColorStop(0, "#1a1a1a"); q.addColorStop(1, "rgba(26,26,26,0)"); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
}, [1 / 4, 1 / 4], false);
const contTex = (k: number, c: string) => canvasTex(`deathA:cont${k}`, 256, 128, (g) => { g.fillStyle = c; g.fillRect(0, 0, 256, 128); for (let x = 0; x < 256; x += 16) { g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(x, 0, 5, 128); g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x + 8, 0, 3, 128); } g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, 0, 256, 7); g.fillRect(0, 121, 256, 7); const r = rng(k + 3); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(90,40,20,${0.25 * r()})`; g.fillRect(r() * 256, r() * 60, 5, 30 + 40 * r()); } }, [1 / 2.4, 1 / 2.4]);
const mats = () => memo("deathA:dock:m", () => ({
  deck: new THREE.MeshStandardMaterial({ map: concreteWet(), roughnessMap: deckRough(), roughness: 0.75, metalness: 0.05 }),
  beam: std("#5e4a36", 0.65), pile: std("#4a3a2c", 0.8), steel: std("#5c646c", 0.5, 0.5), rust: std("#7a4a30", 0.8, 0.2), black: std("#16181c", 0.7),
  yellow: std("#d8a22e", 0.55), rope: std("#b89a68", 0.95), orange: std("#e2622e", 0.6), white: std("#e8e4da", 0.7), post: std("#2c3238", 0.5, 0.5),
  c0: new THREE.MeshStandardMaterial({ map: contTex(0, "#2f6f73"), roughness: 0.6 }), c1: new THREE.MeshStandardMaterial({ map: contTex(1, "#a8432e"), roughness: 0.6 }), c2: new THREE.MeshStandardMaterial({ map: contTex(2, "#c08a2e"), roughness: 0.6 }), c3: new THREE.MeshStandardMaterial({ map: contTex(3, "#3a4d74"), roughness: 0.6 }),
  shed: new THREE.MeshStandardMaterial({ map: contTex(4, "#6c6258"), roughness: 0.8 }), roof: std("#3a3f48", 0.6, 0.2), win: glow("#ffcf82", 1.5), bulb: glow("#ffdca0", 5), crate: new THREE.MeshStandardMaterial({ map: planksTex("dkC", [150, 112, 70], 9), roughness: 0.8 }),
} as Record<string, THREE.Material>));
function dockParts(): Parts {
  const P: Parts = {}, X = 4.2;
  box(P, "deck", [-X, X], [-0.35, 0], [-60, -0.32]);
  rbox(P, "beam", [0, -0.17, -0.165], [2 * X + 0.1, 0.34, 0.33], 0.02);
  for (const s of [-1, 1]) { rbox(P, "beam", [s * (X + 0.11), -0.12, -14], [0.22, 0.34, 28], 0.02); for (let i = 0; i < 9; i++) cyl(P, "pile", [s * (X - 0.1), WL - 1.2, -0.45 - i * 2.6], 0.17, 0.16, 3.1, 14); }
  for (const x of [-2.6, -0.9, 0.9, 2.6]) cyl(P, "pile", [x, WL - 1.2, 0.06], 0.17, 0.16, 3.0, 14);
  for (const x of [-3.3, 3.45]) { const g = new THREE.TorusGeometry(0.3, 0.12, 12, 28); g.translate(x, -0.62, 0.16); (P.black ??= []).push(g.toNonIndexed()); }
  // bollards at the end (he car went between them), a broken chain, a coil of rope, a life ring on a post
  for (const [x, z] of [[-1.95, -0.75], [2.1, -0.75], [-3.6, -4], [3.6, -5]] as [number, number][]) { cyl(P, "yellow", [x, 0, z], 0.13, 0.11, 0.42, 18); cyl(P, "yellow", [x, 0.42, z], 0.17, 0.17, 0.07, 18); cyl(P, "black", [x, 0.17, z], 0.126, 0.121, 0.1, 18); }
  for (let i = 0; i < 4; i++) { const g = new THREE.TorusGeometry(0.28 - 0.012 * i, 0.034, 8, 30); g.rotateX(Math.PI / 2); g.translate(-3.1, 0.035 + i * 0.055, -1.6); (P.rope ??= []).push(g.toNonIndexed()); }
  for (const z of [-2.6]) { cyl(P, "white", [-3.75, 0, z], 0.045, 0.045, 1.5, 12); const g = new THREE.TorusGeometry(0.27, 0.07, 12, 32); g.translate(-3.75, 1.2, z + 0.1); (P.orange ??= []).push(g.toNonIndexed()); }
  // lamp posts
  for (const [x, y, z] of DOCK_LAMPS) { const s = Math.sign(x); cyl(P, "post", [x + s * 0.45, 0, z], 0.075, 0.05, y + 0.12, 12); box(P, "post", [Math.min(x, x + s * 0.45), Math.max(x, x + s * 0.45)], [y + 0.08, y + 0.14], [z - 0.03, z + 0.03]); rbox(P, "post", [x, y + 0.06, z], [0.4, 0.08, 0.22], 0.03); rbox(P, "bulb", [x, y + 0.005, z], [0.3, 0.035, 0.15], 0.012); }
  return P;
}
/** the yard behind (seen in s1b): containers, a shed with lit windows, crates, drums */
function landParts(): Parts {
  const P: Parts = {};
  box(P, "deck", [-60, 60], [-0.4, -0.03], [-90, -19]);
  const C = (k: string, x: number, y: number, z: number, L = 5.2, D = 2.3) => box(P, k, [x - L / 2, x + L / 2], [y, y + 2.45], [z - D / 2, z + D / 2], 1);
  C("c1", -6.8, 0, -23); C("c0", -6.2, 2.5, -23.2); C("c3", -1.2, 0, -25.5); C("c2", -1.6, 2.5, -25.3); C("c0", 4.4, 0, -24.5); C("c1", 10.2, 0, -23.5); C("c3", 9.6, 2.5, -23.6); C("c2", -12.5, 0, -24); C("c1", 4.9, 2.5, -24.4);
  box(P, "shed", [-20, -8.4], [0, 4.2], [-38, -30]); box(P, "roof", [-20.4, -8], [4.2, 4.5], [-38.4, -29.6]); for (let i = 0; i < 4; i++) plane(P, "win", [-18.4 + i * 2.6, 2.6, -29.98], 1.3, 0.8);
  box(P, "shed", [7, 24], [0, 5.4], [-40, -31]); box(P, "roof", [6.6, 24.4], [5.4, 5.75], [-40.4, -30.6]); for (let i = 0; i < 5; i++) plane(P, "win", [8.8 + i * 3, 3.6, -30.98], 1.5, 0.9);
  // closer: crates and drums along the dock
  for (const [x, z, s, k] of [[-3.2, -7.5, 0.9, 0], [-3.3, -8.5, 0.8, 0], [-3.25, -7.6, 0.55, 1], [3.3, -7.2, 0.85, 0], [3.2, -12.5, 1.0, 0], [3.35, -13.6, 0.8, 0], [-3.2, -13, 0.95, 0]] as [number, number, number, number][]) rbox(P, "crate", [x, k ? 0.9 + s / 2 : s / 2, z], [s, s, s], 0.015, 0.1 * (x + z));
  for (const [x, z] of [[3.5, -3.1], [3.15, -3.65], [3.65, -3.8]] as [number, number][]) { cyl(P, "c3", [x, 0, z], 0.28, 0.28, 0.86, 22); cyl(P, "steel", [x, 0.86, z], 0.27, 0.27, 0.015, 22); }
  return P;
}
const haloTex = () => canvasTex("deathA:halo", 256, 256, (g) => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 127); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(0.08, "rgba(255,255,255,0.6)"); q.addColorStop(0.2, "rgba(255,255,255,0.22)"); q.addColorStop(0.45, "rgba(255,255,255,0.06)"); q.addColorStop(0.75, "rgba(255,255,255,0.012)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.clearRect(0, 0, 256, 256); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
export const Halo: React.FC<{ p: V3; s: number; color?: string; k?: number; depth?: boolean }> = ({ p, s, color = "#ffcf8a", k = 0.6, depth = true }) => <sprite position={p} scale={[s, s, 1]} layers={NOINK} renderOrder={12}><spriteMaterial map={haloTex()} color={color} transparent opacity={Math.max(0, Math.min(1, k))} depthWrite={false} depthTest={depth} blending={THREE.AdditiveBlending} fog={false} /></sprite>;
const puffTex = () => canvasTex("deathA:mist", 256, 256, (g) => { const r = rng(6); g.clearRect(0, 0, 256, 256); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 62 * Math.sqrt(r()), R = 26 + 36 * r(), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, "rgba(255,255,255,0.16)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 256, 256); } });
/** low mist over the water: a few wide soft cards drifting slowly */
const Mist: React.FC<{ f: number; k: number; list: [number, number, number, number][] }> = ({ f, k, list }) => <>{list.map(([x, y, z, s], i) => <sprite key={i} position={[x + 0.25 * Math.sin(f / 90 + i * 2), y, z]} scale={[s * 2.2, s * 0.55, 1]} layers={NOINK} renderOrder={7}><spriteMaterial map={puffTex()} color="#8f9cc0" transparent opacity={k * (0.75 + 0.25 * Math.sin(i * 3))} depthWrite={false} fog={false} /></sprite>)}</>;

export type DockSetProps = { f: number; car?: CarState | null; fx?: WaterFx; light: { key: V3; keyColor?: string; keyI?: number }; target?: V3; shadow?: number; land?: boolean; mist?: [number, number, number, number][]; mistK?: number; lampK?: number };
export const DockSet: React.FC<DockSetProps> = ({ f, car, fx, light, target = [0, 0, 1], shadow = 5, land = false, mist = [], mistK = 0.35, lampK = 1 }) => {
  const st = useStage(), sky = skyMat(), m = mats();
  (sky.uniforms.uC.value as THREE.Vector3).set(...st.cam.pos);
  return (
    <group>
      <LookRig look="night" background={false} sunWorld={light.key} target={target} shadowSize={shadow} keyColor={light.keyColor ?? "#a9c0ff"} keyI={light.keyI ?? 0.7} sky="#4a5a92" ground="#1a1c28" fillI={0.55} fog={["#0f1630", 60, 400]} />
      <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.1} />
      <mesh position={st.cam.pos} material={sky} renderOrder={-10} layers={NOINK} frustumCulled={false}><sphereGeometry args={[380, 48, 32]} /></mesh>
      <Water f={f} car={car} fx={fx} />
      <StaticParts id="deathA:dock" build={dockParts} mats={m} noCast={["bulb", "win"]} noRecv={["bulb", "win"]} />
      {land ? <StaticParts id="deathA:land" build={landParts} mats={m} noCast={["bulb", "win"]} noRecv={["bulb", "win"]} /> : null}
      {DOCK_LAMPS.map((l, i) => <React.Fragment key={i}><Halo p={[l[0], l[1] - 0.05, l[2] + 0.1]} s={2.6} k={0.55 * lampK} />{i < 3 ? <pointLight position={[l[0], l[1] - 0.25, l[2]]} color="#ffc27a" intensity={(i ? 16 : 22) * lampK} distance={11} decay={1.5} /> : null}</React.Fragment>)}
      <Mist f={f} k={mistK} list={mist} />
    </group>
  );
};

// ---------------------------------------------------------------- headlight beams (additive cones, cut at the water line)
const beamMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { uK: { value: 1 }, uT: { value: 0 } },
  vertexShader: "varying vec3 vW; varying vec3 vP; varying vec3 vN; void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `${NOISE_GLSL} varying vec3 vW; varying vec3 vP; varying vec3 vN; uniform float uK, uT; void main(){ if (vW.y < ${WL.toFixed(2)} - 0.02) discard; float u = clamp(vP.z / 9.0, 0.0, 1.0); vec3 V = normalize(cameraPosition - vW); float rim = pow(abs(dot(normalize(vN), V)), 1.6);
    float n = 0.78 + 0.3 * wiNoise(vW.xz * 0.9 + vW.y + uT * 0.4); float a = uK * rim * n * pow(1.0 - u, 1.7) * smoothstep(0.0, 0.03, u); gl_FragColor = vec4(vec3(1.0, 0.9, 0.66) * a, 1.0); }`,
});
const beamGeo = () => memo("deathA:beamGeo", () => { const g = new THREE.CylinderGeometry(1.75, 0.09, 9, 48, 24, true); g.translate(0, 4.5, 0); g.rotateX(Math.PI / 2); return g; });
export const Beams: React.FC<{ m: THREE.Matrix4; k: number; f: number; flare?: number }> = ({ m, k, f, flare = 1 }) => {
  const mat = useMemo(beamMat, []); mat.uniforms.uK.value = 0.6 * k; mat.uniforms.uT.value = f / 30;
  if (k <= 0.01) return null;
  return (
    <>
      <group matrixAutoUpdate={false} matrix={m}>{HEADL.map((h, i) => <mesh key={i} position={h} rotation={[0.05, i ? -0.03 : 0.03, 0]} geometry={beamGeo()} material={mat} layers={NOINK} renderOrder={10} frustumCulled={false} />)}</group>
      {HEADL.map((h, i) => { const p = new THREE.Vector3(h[0], h[1], h[2] + 0.08).applyMatrix4(m); const under = clampS(p.y - WL); return <React.Fragment key={i}><Halo p={[p.x, p.y, p.z]} s={2.3 * flare} color="#fff0cc" k={0.95 * k * under} /><Halo p={[p.x, p.y, p.z]} s={0.75 * flare} color="#ffffff" k={k * under} /></React.Fragment>; })}
    </>
  );
};
const clampS = (d: number) => { const t = Math.min(1, Math.max(0, (d + 0.05) / 0.3)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- the splash
const crownMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { uR: { value: 1 }, uY: { value: 1 }, uA: { value: 1 }, uS: { value: 0 }, uL: { value: 0.2 } },
  vertexShader: `${NOISE_GLSL} varying vec2 vU; varying float vJ; uniform float uR, uY, uS, uL; void main(){ float a = uv.x * 6.2831853, v = uv.y; vec2 c = vec2(cos(a), sin(a));
    float j = 0.5 + 0.5 * wiNoise(c * 2.6 + uS) + 0.35 * wiNoise(c * 7.0 + uS * 2.0); vJ = j; vU = uv; float r = uR * (0.72 + uL * v + 0.5 * v * v * uL); vec3 p = vec3(c.x * r, uY * v * (0.35 + 0.9 * max(j, 0.05)), c.y * r);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
  fragmentShader: `${NOISE_GLSL} varying vec2 vU; varying float vJ; uniform float uA, uS; void main(){ float a = vU.x * 6.2831853; vec2 c = vec2(cos(a), sin(a)); float s = 0.5 + 0.5 * wiNoise(vec2(c.x * 11.0 + uS, c.y * 11.0 + vU.y * 1.5)), t = 0.5 + 0.5 * wiNoise(vec2(c.x * 26.0 - uS, c.y * 26.0 + vU.y * 5.0));
    float al = uA * smoothstep(1.0, 0.55, vU.y) * (0.22 + 0.78 * smoothstep(0.3, 0.75, s * 0.7 + t * 0.4)); vec3 col = mix(vec3(0.34, 0.46, 0.6), vec3(0.86, 0.93, 0.98), smoothstep(0.35, 0.85, t * 0.6 + 0.4 * s + 0.2 * vU.y)); gl_FragColor = vec4(col, clamp(al, 0.0, 0.92)); }`,
});
const crownGeo = () => memo("deathA:crownGeo", () => new THREE.PlaneGeometry(1, 1, 160, 14));
const dropGeo = () => memo("deathA:dropGeo", () => new THREE.IcosahedronGeometry(1, 1));
const dropMat = () => memo("deathA:dropMat", () => new THREE.MeshStandardMaterial({ color: "#e6f0f6", roughness: 0.25, emissive: new THREE.Color("#8fa9c4"), emissiveIntensity: 0.5 }));
const ND = 900;
/** at = the impact on the water, f0 = the frame of the impact, k = size, dir = the way most of the water goes (unit xz) */
export const Splash: React.FC<{ f: number; f0: number; at: V3; k?: number; dir?: [number, number]; seed?: number }> = ({ f, f0, at, k = 1, dir = [0, 1], seed = 1 }) => {
  const eye = useStage().cam.pos;
  const t = (f - f0) / 30, im = useMemo(() => { const m = new THREE.InstancedMesh(dropGeo(), dropMat(), ND); m.frustumCulled = false; m.layers.set(NOINK); return m; }, []);
  const c1 = useMemo(crownMat, []), c2 = useMemo(crownMat, []);
  const D = useMemo(() => { const r = rng(seed * 17 + 3); return Array.from({ length: ND }, () => { const a = r() * 6.2832, o = 0.5 + 3.4 * Math.pow(r(), 1.2), v = 3.0 + 5.6 * Math.pow(r(), 1.4); return { a, o, v, t0: 0.16 * r() * r(), s: 0.008 + 0.02 * Math.pow(r(), 2.5), r: 0.3 + 0.9 * r() }; }); }, [seed]);
  const puffs = useMemo(() => { const r = rng(seed * 5 + 1); return Array.from({ length: 22 }, () => ({ a: r() * 6.28, o: 0.4 + 1.6 * r(), v: 1.6 + 3.2 * r(), s: 0.7 + 1.1 * r(), t0: 0.1 * r() })); }, [seed]);
  if (t < 0 || t > 2.2) return null;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), vel = new THREE.Vector3(), g = 9.2;
  D.forEach((d, i) => {
    const u = t - d.t0, ox = Math.cos(d.a) * d.o + dir[0] * 1.1, oz = Math.sin(d.a) * d.o + dir[1] * 1.1;
    const x = Math.cos(d.a) * d.r * k + ox * u * k, z = Math.sin(d.a) * d.r * k + oz * u * k, y = (d.v * u - 0.5 * g * u * u) * k;
    const far = Math.hypot(at[0] + x - eye[0], at[1] + y - eye[1], at[2] + z - eye[2]);      // none close to the lens
    const on = (u > 0 && y > -0.05 ? 1 : 0) * Math.min(1, Math.max(0, (far - 2.6) / 1.6)) * Math.min(1, Math.max(0.0001, 1.5 - u)); vel.set(ox, d.v - g * u, oz); const sp = vel.length();
    m4.compose(new THREE.Vector3(at[0] + x, at[1] + y, at[2] + z), q.setFromUnitVectors(up, vel.normalize()), new THREE.Vector3(d.s * k * on, d.s * k * on * (1 + 0.28 * sp), d.s * k * on)); im.setMatrixAt(i, m4);
  });
  im.instanceMatrix.needsUpdate = true;
  const crown = (mt: THREE.ShaderMaterial, T0: number, H: number, R: number, L: number, s: number) => { const u = Math.max(0, t - T0), y = Math.max(0.001, 4 * H * (u / 1.0) * (1 - u / 1.0)); mt.uniforms.uR.value = (0.55 + R * Math.sqrt(u)) * k; mt.uniforms.uY.value = y * k; mt.uniforms.uL.value = L; mt.uniforms.uS.value = s; mt.uniforms.uA.value = u > 0 && u < 1 ? Math.min(1, u * 14) * (1 - u) ** 0.6 : 0; };
  crown(c1, 0, 2.1, 1.5, 0.5, seed); crown(c2, 0.05, 3.0, 0.8, 0.28, seed + 4);
  return (
    <>
      <primitive object={im} dispose={null} />
      <group position={[at[0] + dir[0] * t * 0.6, at[1] - 0.02, at[2] + dir[1] * t * 0.6]}>{[c1, c2].map((c, i) => <mesh key={i} geometry={crownGeo()} material={c} layers={NOINK} renderOrder={9} frustumCulled={false} />)}</group>
      {puffs.map((p, i) => { const u = t - p.t0; if (u <= 0) return null; const y = p.v * u - 0.5 * 5.2 * u * u, a = Math.min(1, u * 9) * Math.max(0, 1 - u / 1.5) ** 1.3; return <sprite key={i} position={[at[0] + (Math.cos(p.a) * (0.4 + p.o * u) + dir[0] * u) * k, at[1] + Math.max(0.1, y + 0.4) * k, at[2] + (Math.sin(p.a) * (0.4 + p.o * u) + dir[1] * u) * k]} scale={[(p.s + 1.5 * u) * k, (p.s + 1.5 * u) * k, 1]} layers={NOINK} renderOrder={11}><spriteMaterial map={puffTex()} color="#c8d8e8" transparent opacity={0.75 * a} depthWrite={false} fog={false} /></sprite>; })}
    </>
  );
};
/** bubbles and little rings where the car went down */
export const Bubbles: React.FC<{ f: number; at: V3; k: number; R?: number }> = ({ f, at, k, R = 0.9 }) => {
  const N = 46, im = useMemo(() => { const m = new THREE.InstancedMesh(memo("deathA:bubGeo", () => new THREE.SphereGeometry(1, 14, 8, 0, 7, 0, Math.PI / 2)), memo("deathA:bubMat", () => new THREE.MeshStandardMaterial({ color: "#a8c8c4", roughness: 0.08, transparent: true, opacity: 0.55, emissive: new THREE.Color("#35524e"), emissiveIntensity: 0.6 })), N); m.frustumCulled = false; m.layers.set(NOINK); return m; }, []);
  const D = useMemo(() => { const r = rng(77); return Array.from({ length: N }, () => ({ a: r() * 6.28, d: Math.sqrt(r()), ph: r(), s: 0.02 + 0.06 * r() * r(), L: 16 + 18 * r() })); }, []);
  const m4 = new THREE.Matrix4();
  D.forEach((b, i) => { const u = (f / b.L + b.ph) % 1, s = k * b.s * Math.sin(Math.PI * Math.min(1, u * 1.1)) ** 0.5 || 0; m4.makeScale(Math.max(1e-5, s), Math.max(1e-5, s * 0.8), Math.max(1e-5, s)).setPosition(at[0] + Math.cos(b.a) * b.d * R, at[1], at[2] + Math.sin(b.a) * b.d * R); im.setMatrixAt(i, m4); });
  im.instanceMatrix.needsUpdate = true;
  return <primitive object={im} dispose={null} />;
};
