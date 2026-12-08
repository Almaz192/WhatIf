// What If 02 "Invisible", segment 2 (agent B): the arena crowd - every seat of the bowl and the courtside rows filled
// with a seated "lite" figure in the hero's Retro-modern spirit (blocky head with a small painted face, hair cap,
// boxy torso, short sleeves, flat 3-step toon light), ONE instanced draw per tier. Per-instance colours (shirt, pants,
// skin, hair) and an act (calm, cheer, clap, towel wave, phone up, fist pump) with a phase; the vertex shader moves the
// arms, bobs the body and turns the head from shared uniforms (time, excitement, a crowd-wide eruption), so a moving
// crowd of ~15 000 costs no CPU per frame. Most of the home crowd wears the FOXES gold giveaway shirt (a Finals look).
// Seats taken by full <Person>s in a shot are left out (`skip`). Render-safe: instances built in useMemo, uniforms
// written during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { memo, rng } from "../util";
import { FLOOR_SEATS, SEATS, V3 } from "./arenaBowl";
import { crowdFace, TEAM } from "./arenaTex";

/** shared animation uniforms (write with setCrowd during render) */
export const CROWD_U = { uTime: { value: 0 }, uExcite: { value: 0.4 }, uCheer: { value: 0 } };
/** t seconds, excite 0..1 (overall energy), cheer 0..1 (everyone jumps into a cheer: the dunk) */
export const setCrowd = (t: number, excite: number, cheer: number) => { CROWD_U.uTime.value = t; CROWD_U.uExcite.value = excite; CROWD_U.uCheer.value = cheer; };

// ---------------------------------------------------------------- the figure (seated, facing +z, seat surface y 0.455)
const PART = { shirt: 0, pants: 1, head: 2, hair: 3, shoe: 4, hand: 5, towel: 6, phone: 7 };
export const SHOULDER: V3 = [0.215, 1.03, -0.06];
function tag(g: THREE.BufferGeometry, part: number, arm = 0, face = false, rx = 1, ry = 1, c: V3 = [0, 0, 0]) {
  const geo = g.index ? g : (() => { const idx: number[] = []; for (let i = 0; i < g.attributes.position.count; i++) idx.push(i); g.setIndex(idx); return g; })();
  const n = geo.attributes.position.count, p = geo.attributes.position as THREE.BufferAttribute;
  const uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    if (face && p.getZ(i) - c[2] > 0) { uv[2 * i] = 0.5 + ((p.getX(i) - c[0]) / rx) * 0.42; uv[2 * i + 1] = 0.5 + ((p.getY(i) - c[1]) / ry) * 0.42; }
    else { uv[2 * i] = 0.02; uv[2 * i + 1] = 0.02; }
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setAttribute("aPart", new THREE.BufferAttribute(new Float32Array(n).fill(part), 1));
  geo.setAttribute("aArm", new THREE.BufferAttribute(new Float32Array(n).fill(arm), 1));
  if (geo.attributes.normal === undefined) geo.computeVertexNormals();
  return geo;
}
const box = (w: number, h: number, d: number, at: V3, rot: V3 = [0, 0, 0]) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]);
  g.translate(...at);
  return g;
};
/** superellipsoid shaping of a unit-sphere point */
const se = (x: number, y: number, z: number, n: number) => { const k = 1 / Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, 1 / n); return [x * k, y * k, z * k]; };
/** a rounded block (superellipsoid), indexed */
const block = (rx: number, ry: number, rz: number, at: V3, seg: number, n = 2.8) => {
  const g = new THREE.SphereGeometry(1, seg, Math.max(4, Math.round(seg * 0.7)));
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = se(p.getX(i), p.getY(i), p.getZ(i), n);
    p.setXYZ(i, at[0] + x * rx, at[1] + y * ry * (y < 0 ? 1 - 0.08 * y * y : 1), at[2] + z * rz);
  }
  g.computeVertexNormals();
  return g;
};
/** hair: a slightly bigger block above a hairline (high at the front, low at the back); points below it collapse
 *  onto the hairline ring (degenerate, invisible) */
const hairCap = (rx: number, ry: number, rz: number, at: V3, seg: number) => {
  const g = new THREE.SphereGeometry(1, seg, Math.max(4, Math.round(seg * 0.7)), 0, Math.PI * 2, 0, Math.PI * 0.72);
  const p = g.attributes.position as THREE.BufferAttribute;
  const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const hl = -0.4 + 0.82 * ss(-0.15, 0.75, z);
    if (y < hl) { const k = Math.sqrt(Math.max(0, 1 - hl * hl)) / Math.max(1e-3, Math.sqrt(Math.max(0, 1 - y * y))); x *= k; z *= k; y = hl; }
    const [a, b, c] = se(x, y, z, 2.8);
    p.setXYZ(i, at[0] + a * rx * 1.07, at[1] + b * ry * 1.06 + 0.006, at[2] + c * rz * 1.08);
  }
  g.computeVertexNormals();
  return g;
};
function figureGeometry(lod: 0 | 1) {
  const S = lod ? 6 : 8, H = lod ? 8 : 12, hc: V3 = [0, 1.27, -0.04], HR: V3 = [0.105, 0.125, 0.11];
  const parts: THREE.BufferGeometry[] = [];
  // body
  parts.push(tag(block(0.2, 0.26, 0.125, [0, 0.86, -0.07], S, 3.2), PART.shirt));
  parts.push(tag(box(0.36, 0.16, 0.3, [0, 0.55, -0.04]), PART.pants));
  for (const s of [-1, 1]) {
    parts.push(tag(box(0.15, 0.14, 0.44, [s * 0.1, 0.53, 0.17]), PART.pants));
    if (!lod) parts.push(tag(box(0.12, 0.44, 0.13, [s * 0.1, 0.28, 0.37]), PART.pants));
    if (!lod) parts.push(tag(box(0.12, 0.08, 0.24, [s * 0.1, 0.04, 0.43]), PART.shoe));
  }
  // head, neck, nose, ears, hair
  parts.push(tag(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 6, 1, true).translate(0, 1.14, -0.06), PART.head));
  parts.push(tag(block(HR[0], HR[1], HR[2], hc, H), PART.head, 0, true, HR[0], HR[1], hc));
  if (!lod) {
    parts.push(tag(box(0.03, 0.05, 0.05, [0, 1.245, hc[2] + HR[2] + 0.005], [0.5, 0, 0]), PART.head));
    for (const s of [-1, 1]) parts.push(tag(box(0.025, 0.07, 0.045, [s * (HR[0] + 0.01), 1.26, -0.05]), PART.head));
  }
  parts.push(tag(hairCap(HR[0], HR[1], HR[2], hc, H), PART.hair));
  // arms: hanging from the shoulder pivot (sleeve = shirt, forearm + hand = skin), elbow bent a little forward
  for (const s of [-1, 1]) {
    const [px, py, pz] = [s * SHOULDER[0], SHOULDER[1], SHOULDER[2]];
    parts.push(tag(block(0.062, 0.15, 0.065, [px, py - 0.12, pz], 6, 3), PART.shirt, s));
    const fa = box(0.085, 0.27, 0.09, [0, -0.135, 0]); fa.rotateX(-0.35); fa.translate(px, py - 0.25, pz);
    parts.push(tag(fa, PART.hand, s));
    const ha = box(0.075, 0.1, 0.085, [0, -0.31, 0.0]); ha.rotateX(-0.35); ha.translate(px, py - 0.25, pz);
    parts.push(tag(ha, PART.hand, s));
    // accessories on the hand: towel (left), phone (right); collapsed in the shader unless the act uses them
    if (s > 0) { const tw = new THREE.PlaneGeometry(0.34, 0.26, 1, 1); tw.translate(0.12, -0.08, 0); tw.rotateX(-0.35); tw.translate(px, py - 0.25 - 0.3, pz); parts.push(tag(tw, PART.towel, s)); }
    else { const ph = box(0.075, 0.15, 0.012, [0, -0.36, 0.05]); ph.rotateX(-0.35); ph.translate(px, py - 0.25, pz); parts.push(tag(ph, PART.phone, s)); }
  }
  const merged = mergeGeometries(parts.map((g) => { for (const a of Object.keys(g.attributes)) if (!["position", "normal", "uv", "aPart", "aArm"].includes(a)) g.deleteAttribute(a); return g; }))!;
  return merged;
}

// ---------------------------------------------------------------- the material (MeshToon + instance palette + animation)
const gradient = () => {
  const d = new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
};
const VERT_HEAD = /* glsl */ `
attribute float aPart;
attribute float aArm;
attribute vec3 iShirt;
attribute vec3 iPants;
attribute vec3 iSkin;
attribute vec3 iHair;
attribute vec4 iAnim;
uniform float uTime;
uniform float uExcite;
uniform float uCheer;
varying vec3 vPal;
varying float vEmis;
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
`;
const VERT_POSE = /* glsl */ `
float mode = iAnim.x, ph = iAnim.y, en = iAnim.z, t = uTime;
float ex = clamp(uExcite * en * 1.3, 0.0, 1.0);
float cheer = clamp(uCheer * (0.55 + 0.6 * en) - 0.25 * step(3.5, mode) * step(mode, 4.5), 0.0, 1.0);
float s = aArm;
float raise = 0.32 + 0.04 * sin(t * 1.3 + ph * 6.0), outA = 0.07;
if (mode > 0.5 && mode < 1.5) { raise = mix(raise, 2.75 + 0.16 * sin(t * 8.0 + ph * 6.0), ex); outA = mix(outA, 0.42, ex); }
else if (mode > 1.5 && mode < 2.5) { float c = 0.5 + 0.5 * sin(t * 15.0 + ph * 6.0); raise = mix(raise, 1.25, ex); outA = mix(outA, -0.13 + 0.26 * c, ex); }
else if (mode > 2.5 && mode < 3.5 && s > 0.5) { raise = 2.55; outA = 0.25 + 0.45 * sin(t * 5.0 + ph * 6.0); }
else if (mode > 3.5 && mode < 4.5 && s < -0.5) { raise = 1.95; outA = -0.05; }
else if (mode > 4.5 && s < -0.5) { raise = mix(raise, 2.35 + 0.4 * sin(t * 7.5 + ph * 6.0), ex); outA = mix(outA, 0.12, ex); }
// the crowd-wide eruption (the dunk): arms up and shaking
raise = mix(raise, 2.8 + 0.15 * sin(t * 9.0 + ph * 6.0 + s), cheer);
outA = mix(outA, 0.38 + 0.05 * sin(t * 6.0 + ph), cheer);
float bob = (0.022 * ex + 0.05 * cheer) * max(0.0, sin(t * 7.5 + ph * 6.0));
mat3 R = mat3(1.0);
vec3 piv = vec3(0.0);
if (abs(s) > 0.5) { R = rotX(-raise) * rotZ(s * outA); piv = vec3(s * ${0.215}, ${1.03}, ${-0.06}); }
else if (aPart > 1.5 && aPart < 3.5) { R = rotY(iAnim.w + 0.18 * sin(t * 0.55 + ph * 6.0)) * rotX(-0.06 * cheer); piv = vec3(0.0, 1.13, -0.06); }
bool hide = (aPart > 5.5 && aPart < 6.5 && !(mode > 2.5 && mode < 3.5)) || (aPart > 6.5 && !(mode > 3.5 && mode < 4.5));
`;
let crowdMatCount = 0;
function crowdMaterial() {
  const m = new THREE.MeshToonMaterial({ color: 0xffffff, map: crowdFace(), gradientMap: gradient() });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, CROWD_U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\n${VERT_HEAD}`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n${VERT_POSE}\nobjectNormal = R * objectNormal;`)
      .replace("#include <begin_vertex>", `vec3 transformed = piv + R * (position - piv);\ntransformed.y += bob;\nif (hide) transformed = vec3(s * 0.2, 0.9, 0.0);`)
      .replace("#include <color_vertex>", `#include <color_vertex>
        vPal = aPart < 0.5 ? iShirt : aPart < 1.5 ? iPants : (aPart < 2.5 || (aPart > 4.5 && aPart < 5.5)) ? iSkin : aPart < 3.5 ? iHair : aPart < 4.5 ? vec3(0.82) : aPart < 6.5 ? ${new THREE.Color(TEAM.home.second).toArray().map((v) => v.toFixed(3)).join(", ").replace(/^/, "vec3(") + ")"} : vec3(0.06);
        vEmis = aPart > 6.5 ? 1.0 : 0.0;`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPal;\nvarying float vEmis;")
      .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb *= vPal;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vEmis * vec3(2.2, 2.4, 2.6);");
  };
  m.customProgramCacheKey = () => "inv-arena-crowd";
  crowdMatCount++;
  return m;
}

// ---------------------------------------------------------------- who sits where
const SHIRTS: [string, number][] = [
  [TEAM.home.second, 0.5], ["#e7a43a", 0.08], [TEAM.home.main, 0.1], ["#f4efe4", 0.07], ["#22242b", 0.07], [TEAM.away.main, 0.06],
  ["#5e80a6", 0.04], ["#8e8a3c", 0.03], ["#a8432e", 0.03], ["#9a9ca3", 0.02],
];
const PANTS = ["#2f3442", "#41557a", "#5e80a6", "#22242b", "#6b6a66", "#c9a06a"];
const SKINS = ["#f1c6a2", "#e8b088", "#c98c5d", "#b47a52", "#8a5a3c", "#7a4a30", "#f0c0a0", "#5c3a26"];
const HAIRS = ["#3a2722", "#1a1210", "#4a2a1c", "#a8432e", "#d8d2c6", "#16100c", "#6e4430", TEAM.home.main, TEAM.home.second, "#22242b"];
const pickW = (r: () => number, a: [string, number][]) => { let x = r() * a.reduce((s, [, w]) => s + w, 0); for (const [c, w] of a) { x -= w; if (x <= 0) return c; } return a[0][0]; };
export type CrowdSpot = { pos: V3; yaw: number; key: string; front?: boolean };
/** all spots: the bowl (tier 0 lower, 1 upper) and the courtside chairs */
export const CROWD_SPOTS: { lower: CrowdSpot[]; upper: CrowdSpot[]; floor: CrowdSpot[] } = (() => {
  const lower: CrowdSpot[] = [], upper: CrowdSpot[] = [], floor: CrowdSpot[] = [];
  for (const s of SEATS) (s.tier ? upper : lower).push({ pos: s.pos, yaw: s.yaw, key: `b${s.i}`, front: s.row < 3 });
  for (const s of FLOOR_SEATS) floor.push({ pos: [s.pos[0], s.pos[1] + 0.015, s.pos[2]], yaw: s.yaw, key: `f${s.side}${s.row}${s.k}` });
  return { lower, upper, floor };
})();

function buildCrowd(spots: CrowdSpot[], lod: 0 | 1, seed: number, skip: Set<string>, empty = 0.03) {
  const r = rng(seed);
  const base = memo(`inv-crowd-fig:${lod}`, () => figureGeometry(lod));
  const g = base.clone();
  const N = spots.length;
  const shirt = new Float32Array(N * 3), pants = new Float32Array(N * 3), skin = new Float32Array(N * 3), hair = new Float32Array(N * 3), anim = new Float32Array(N * 4);
  const mats: THREE.Matrix4[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  let n = 0;
  for (const sp of spots) {
    const roll = r();
    if (skip.has(sp.key) || roll < empty) { r(); r(); r(); r(); r(); r(); continue; }
    const sc = 0.93 + 0.13 * r();
    m.compose(new THREE.Vector3(sp.pos[0] + (r() - 0.5) * 0.06, sp.pos[1], sp.pos[2]), q.setFromAxisAngle(up, sp.yaw + (r() - 0.5) * 0.25), new THREE.Vector3(sc, sc, sc));
    mats.push(m.clone());
    c.set(pickW(r, SHIRTS)).multiplyScalar(0.9 + 0.2 * r()); c.toArray(shirt, n * 3);
    c.set(PANTS[Math.floor(r() * PANTS.length)]); c.toArray(pants, n * 3);
    c.set(SKINS[Math.floor(r() * SKINS.length)]); c.toArray(skin, n * 3);
    c.set(HAIRS[Math.floor(r() * HAIRS.length)]); c.toArray(hair, n * 3);
    // acts: calm 38 %, cheer 22 %, clap 22 %, towel 7 %, phone 5 %, fist pump 6 %
    const a = r();
    const mode = a < 0.38 ? 0 : a < 0.6 ? 1 : a < 0.82 ? 2 : a < 0.89 ? 3 : a < 0.94 ? 4 : 5;
    anim.set([mode, r(), 0.5 + 0.6 * r(), (r() - 0.5) * 0.5], n * 4);
    n++;
  }
  g.setAttribute("iShirt", new THREE.InstancedBufferAttribute(shirt.subarray(0, n * 3), 3));
  g.setAttribute("iPants", new THREE.InstancedBufferAttribute(pants.subarray(0, n * 3), 3));
  g.setAttribute("iSkin", new THREE.InstancedBufferAttribute(skin.subarray(0, n * 3), 3));
  g.setAttribute("iHair", new THREE.InstancedBufferAttribute(hair.subarray(0, n * 3), 3));
  g.setAttribute("iAnim", new THREE.InstancedBufferAttribute(anim.subarray(0, n * 4), 4));
  const im = new THREE.InstancedMesh(g, crowdMaterial(), Math.max(1, n));
  mats.forEach((x, i) => im.setMatrixAt(i, x));
  im.count = n;
  im.instanceMatrix.needsUpdate = true;
  im.frustumCulled = false;
  im.castShadow = false; im.receiveShadow = true;
  return im;
}

export type CrowdProps = {
  skip?: string[];          // spot keys rendered as full <Person>s in this shot (see floorKey)
  upper?: boolean;          // draw the upper tier (default true)
};
/** the key of a courtside chair (side +1 near / -1 far, row "A" / "B", chair index k) */
export const floorKey = (side: 1 | -1, row: "A" | "B", k: number) => `f${side}${row}${k}`;
export const ArenaCrowd: React.FC<CrowdProps> = ({ skip = [], upper = true }) => {
  const sk = skip.join(",");
  const o = useMemo(() => {
    const S = new Set(sk ? sk.split(",") : []);
    return {
      lower: buildCrowd(CROWD_SPOTS.lower, 0, 11, S),
      upper: buildCrowd(CROWD_SPOTS.upper, 1, 23, S),
      floor: buildCrowd(CROWD_SPOTS.floor, 0, 37, S, 0.02),
    };
  }, [sk]);
  return (
    <group>
      <primitive object={o.lower} />
      {upper ? <primitive object={o.upper} /> : null}
      <primitive object={o.floor} />
    </group>
  );
};
void crowdMatCount;
