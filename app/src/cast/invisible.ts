// READY
// The invisible hero (What If 02 "Invisible"): <You invisible={v}>, v 0 = the normal print look, 1 = clear glass.
// The viewer still sees him (the people in the shot do not): every part becomes a glass shell that shows the world
// behind it, slightly bent (screen-space refraction with a little chromatic split) and softly tinted by the part's own
// colour (coral sweatshirt, denim, skin), a fresnel sheen toward the edges and a THIN LIGHT RIM (the brush hull
// re-inked in a cool white, thinner, a touch heavier on the lit side). The painted face stays printed on the glass
// (eyes, brows, mouth, blush), the hair is a darker glass cap, so the emotions read. He casts NO shadow.
// 0 < v < 1 (the hook): the glass sweeps out from both hands over the body (a glint runs along the front); the parts
// not reached yet keep the print look and still cast their shadow, the glass parts cast none.
// How: three's transmission pass (a MeshPhysicalMaterial with transmission = 1 whose shader is replaced in
// onBeforeCompile by the one below; it only borrows the transmission sampler = the opaque world rendered without him).
// So everything ELSE of the hero is kept out of the opaque list: the rim hull is transparent, the print parts are only
// drawn during the sweep. Props he holds are other objects: they stay fully visible.
// Render-safe: materials are created in useMemo, every uniform is written during render (kit.frame / kit.meshes).
// The sweep origin is in the space of <You>'s parent (world when <You> sits at the scene root).
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { UNTONE_GLSL, untone } from "../engine";
import { HAIR_GLSL } from "./toon";

const SWEEP_GLSL = /* glsl */ `
uniform vec3 uWiA;
uniform vec3 uWiB;
uniform float uWiR;
uniform float uWiW;
float wiDist(vec3 p) { return min(distance(p, uWiA), distance(p, uWiB)); }
float wiGlassAt(vec3 p) { return 1.0 - smoothstep(uWiR - uWiW, uWiR, wiDist(p)); }`;

const GLASS_VERT = /* glsl */ `
#include <common>
varying vec3 vWiN;
varying vec3 vWiV;
varying vec3 vWiW;
varying vec3 vWiObj;
void main() {
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  vWiN = normalize(transformedNormal);
  vWiV = mvPosition.xyz;
  vWiW = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vWiObj = position;
}`;

const GLASS_FRAG = /* glsl */ `
#include <common>
#include <lights_pars_begin>
uniform sampler2D transmissionSamplerMap;
uniform vec2 uWiRes;
uniform vec3 uWiTint;
uniform float uWiTintK;
uniform float uWiShift;
uniform float uWiLod;
uniform vec3 uWiRimC;
uniform float uWiRimK;
uniform float uWiRimP;
uniform float uWiBody;
uniform float uWiFront;
uniform float uWiGain;
uniform float uWiFaceK;
uniform float uWiHairK;
uniform float uWiFloor;
${SWEEP_GLSL}
#ifdef WI_HEAD
uniform vec3 uRad;
uniform vec3 uHair;
uniform float uHairOn;
uniform sampler2D uFaceA;
uniform sampler2D uFaceB;
uniform float uFaceMix;
uniform float uFaceR;
uniform float uFaceOn;
${HAIR_GLSL}
#endif
${UNTONE_GLSL}
varying vec3 vWiN;
varying vec3 vWiV;
varying vec3 vWiW;
varying vec3 vWiObj;
void main() {
  float d = wiDist(vWiW);
  if (1.0 - smoothstep(uWiR - uWiW, uWiR, d) < 0.5) discard;
  vec3 n = normalize(vWiN) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 v = normalize(-vWiV);
  float nv = clamp(dot(n, v), 0.0, 1.0);
  vec3 L = normalize(vec3(0.45, 0.75, 0.5));
  vec3 kc = vec3(1.0);
  #if NUM_DIR_LIGHTS > 0
    L = directionalLights[0].direction;
    kc = directionalLights[0].color;
  #endif
  float lam = max(dot(n, L), 0.0);
  // refraction: the world behind, shifted along the normal (more toward the edges), a little chromatic split
  vec2 uv = gl_FragCoord.xy / uWiRes;
  vec2 sh = n.xy * (uWiShift / uWiRes) * (0.45 + 0.55 * (1.0 - nv));
  vec3 bg;
  bg.r = textureLod(transmissionSamplerMap, uv - sh * 1.12, uWiLod).r;
  bg.g = textureLod(transmissionSamplerMap, uv - sh, uWiLod).g;
  bg.b = textureLod(transmissionSamplerMap, uv - sh * 0.88, uWiLod).b;
  vec3 tint = mix(vec3(1.0), uWiTint, uWiTintK);
  vec3 col = bg * tint * (0.9 + 0.1 * lam);
  col += uWiTint * uWiBody * (0.55 + 0.45 * lam);                 // a faint body of colour (reads on dark ground)
  #ifdef WI_HEAD
    vec3 dd = normalize(vWiObj / uRad);
    float az = atan(dd.x, dd.z);
    float e = dd.y - wiHairH(az);
    float ae = max(fwidth(e), 1e-5);
    float hairM = smoothstep(-ae, ae, e) * uHairOn;
    col = mix(col, col * mix(vec3(1.0), uHair, uWiHairK) + uHair * uWiBody, hairM);
  #endif
  // brightness floor (owner 2026-12-04): on dark ground the glass went near black (read as another, darker-skinned
  // character, dark bands over the eyes). As the refracted world gets darker, mix in the part's own print colour (skin,
  // sweatshirt, denim; the hair colour on the cap) so it never drops below uWiFloor of its normal print brightness
  // (display-linear). On bright ground lC >= lT and nothing changes.
  vec3 selfC = uWiTint;
  #ifdef WI_HEAD
    selfC = mix(selfC, uHair, hairM);
  #endif
  vec3 S = untoneNeutral(selfC * uWiGain * (0.88 + 0.12 * lam));
  const vec3 LW = vec3(0.2126, 0.7152, 0.0722);
  float lS = dot(S, LW), lC = dot(col, LW), lT = dot(untoneNeutral(selfC * uWiGain * uWiFloor), LW);
  col = mix(col, S, clamp((lT - lC) / max(lS - lC, 1e-4), 0.0, 1.0));
  // fresnel sheen toward the silhouette, brighter on the lit side
  float rim = pow(1.0 - nv, uWiRimP);
  col = mix(col, uWiRimC, clamp(rim * uWiRimK * (0.55 + 0.45 * lam), 0.0, 0.85));
  // the sweep front: a thin glint where the glass is spreading
  float fe = 1.0 - smoothstep(0.0, uWiW * 0.3, abs(d - (uWiR - 0.5 * uWiW)));
  col = mix(col, uWiRimC, fe * uWiFront * 0.5);
  #ifdef WI_HEAD
    if (uFaceOn > 0.5 && dd.z > 0.0) {
      vec2 fuv = vWiObj.xy / (2.0 * uFaceR) + 0.5;
      vec4 f = mix(texture2D(uFaceA, fuv), texture2D(uFaceB, fuv), uFaceMix);   // premultiplied alpha
      float w = smoothstep(0.05, 0.3, dd.z) * (1.0 - hairM) * f.a * uWiFaceK;
      vec3 fc = f.rgb / max(f.a, 1e-3);
      float km = max(kc.r, max(kc.g, kc.b));
      vec3 kt = km > 1e-4 ? kc / km : vec3(1.0);
      col = mix(col, untoneNeutral(fc * mix(vec3(1.0), kt, 0.25) * uWiGain), clamp(w, 0.0, 1.0));
    }
  #endif
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** kit-wide uniforms (one object per <You>, shared by all its glass / rim / sweep materials) */
type KitU = Record<string, THREE.IUniform>;
const kitUniforms = (): KitU => ({
  uWiRes: { value: new THREE.Vector2(1080, 1920) }, uWiShift: { value: 18 }, uWiLod: { value: 1.2 },
  uWiRimC: { value: new THREE.Color() }, uWiRimK: { value: 0.75 }, uWiRimP: { value: 3.2 }, uWiBody: { value: 0.07 },
  uWiFront: { value: 0 }, uWiGain: { value: 1 }, uWiFaceK: { value: 1 }, uWiHairK: { value: 0.82 }, uWiFloor: { value: 0.42 },
  uWiA: { value: new THREE.Vector3() }, uWiB: { value: new THREE.Vector3() }, uWiR: { value: 1e4 }, uWiW: { value: 0.1 },
  uWiRimA: { value: 0.9 }, uWiThin: { value: 0.36 }, uWiHeavy: { value: -0.35 },
});
/** per-role tint strength (by the role colour's lightness: dark colours tint less so the world still shows) */
const TINT_K = 0.5;

function patch(src: string, anchor: string, by: string, what: string) {
  if (!src.includes(anchor)) throw new Error(`invisible: ${what}: shader anchor not found (${anchor.slice(0, 40)}...)`);
  return src.replace(anchor, by);
}

function makeGlass(U: KitU, head: THREE.ShaderMaterial | null): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({ transmission: 1, roughness: 0, thickness: 0, ior: 1, metalness: 0 });
  const own: KitU = { uWiTint: { value: new THREE.Color() }, uWiTintK: { value: TINT_K } };
  if (head) for (const k of ["uRad", "uHair", "uHairOn", "uFaceA", "uFaceB", "uFaceMix", "uFaceR", "uFaceOn"]) own[k] = head.uniforms[k];
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, own);
    sh.vertexShader = GLASS_VERT;
    sh.fragmentShader = (head ? "#define WI_HEAD\n" : "") + GLASS_FRAG;
  };
  m.customProgramCacheKey = () => (head ? "wiGlassHead1" : "wiGlass1");
  m.userData.wi = own;
  return m;
}
/** a print material (toon fill / plate / head) that is cut away where the glass has already spread (the sweep) */
function makeSweepToon(U: KitU, src: THREE.ShaderMaterial): THREE.ShaderMaterial {
  const vs = patch(patch(src.vertexShader, "void main() {", "varying vec3 vWiW;\nvoid main() {", "toon vert"), "vObjN = normal;", "vObjN = normal;\n  vWiW = (modelMatrix * vec4(position, 1.0)).xyz;", "toon vert");
  const fs = patch(src.fragmentShader, "void main() {", `${SWEEP_GLSL}\nvarying vec3 vWiW;\nvoid main() {\n  if (wiGlassAt(vWiW) >= 0.5) discard;`, "toon frag");
  const m = new THREE.ShaderMaterial({ uniforms: { ...src.uniforms, uWiA: U.uWiA, uWiB: U.uWiB, uWiR: U.uWiR, uWiW: U.uWiW }, vertexShader: vs, fragmentShader: fs, lights: true, fog: true, defines: { ...src.defines } });
  m.depthWrite = src.depthWrite;
  return m;
}
/** the brush hull: ink where the print still is, a thin cool-white rim on the glass; transparent so the
 *  transmission pass (opaque objects only) never sees it */
function makeRimHull(U: KitU, src: THREE.ShaderMaterial): THREE.ShaderMaterial {
  let vs = patch(src.vertexShader, "void main() {", `${SWEEP_GLSL}\nuniform float uWiThin;\nuniform float uWiHeavy;\nvarying vec3 vWiW;\nvoid main() {`, "hull vert");
  vs = patch(vs, "px *= 1.0 + uHeavy *", "vec3 wiWp = (modelMatrix * vec4(position, 1.0)).xyz;\n  vWiW = wiWp;\n  float wiG = step(0.5, wiGlassAt(wiWp));\n  px *= mix(1.0, uWiThin, wiG);\n  px *= 1.0 + mix(uHeavy, uWiHeavy, wiG) *", "hull vert");
  const fs = patch(src.fragmentShader, "gl_FragColor = vec4(uInk, 1.0);",
    "float wiG = step(0.5, wiGlassAt(vWiW));\n  gl_FragColor = vec4(mix(uInk, uWiRimC, wiG), mix(1.0, uWiRimA, wiG));", "hull frag");
  const m = new THREE.ShaderMaterial({
    uniforms: { ...src.uniforms, uWiA: U.uWiA, uWiB: U.uWiB, uWiR: U.uWiR, uWiW: U.uWiW, uWiRimC: U.uWiRimC, uWiRimA: U.uWiRimA, uWiThin: U.uWiThin, uWiHeavy: U.uWiHeavy },
    vertexShader: vs,
    fragmentShader: patch(fs, "void main() {", `${SWEEP_GLSL}\nuniform vec3 uWiRimC;\nuniform float uWiRimA;\nvarying vec3 vWiW;\nvoid main() {`, "hull frag"),
    lights: true, fog: true, side: THREE.BackSide, transparent: true,
  });
  return m;
}
/** shadow caster for the print parts during the sweep: no shadow where the glass already is */
function makeSweepDepth(U: KitU): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uWiA: U.uWiA, uWiB: U.uWiB, uWiR: U.uWiR, uWiW: U.uWiW });
    sh.vertexShader = patch(patch(sh.vertexShader, "void main() {", "varying vec3 vWiW;\nvoid main() {", "depth vert"), "#include <project_vertex>", "#include <project_vertex>\n  vWiW = (modelMatrix * vec4(transformed, 1.0)).xyz;", "depth vert");
    sh.fragmentShader = patch(sh.fragmentShader, "void main() {", `${SWEEP_GLSL}\nvarying vec3 vWiW;\nvoid main() {\n  if (wiGlassAt(vWiW) >= 0.5) discard;`, "depth frag");
  };
  m.customProgramCacheKey = () => "wiSweepDepth1";
  return m;
}

export type GlassFrame = {
  v: number;                       // 0..1
  res: [number, number];           // drawing buffer px
  pxScale: number;                 // H / 1920
  hands: [THREE.Vector3, THREE.Vector3];   // sweep origins (parent space of <You>)
  scale: number;                   // <You> scale (sweep radius)
  gain: number;                    // the look's card gain (face colours)
};
export type GlassKit = {
  frame: (p: GlassFrame) => void;
  /** the meshes of one part in glass mode (replaces fill + plate + hull) */
  meshes: (g: THREE.BufferGeometry, fill: THREE.ShaderMaterial, plate: THREE.ShaderMaterial | null, hull: THREE.ShaderMaterial | null,
    o: { layer: number; cast: boolean; recv: boolean; head?: boolean }) => React.ReactNode[];
  v: number;
};

/** the per-<You> glass kit (null when the `invisible` prop is not used at all) */
export function useGlassKit(enabled: boolean): GlassKit | null {
  const kit = useMemo(() => {
    if (!enabled) return null;
    const U = kitUniforms();
    const glass = new Map<THREE.Material, THREE.MeshPhysicalMaterial>(), toon = new Map<THREE.Material, THREE.ShaderMaterial>(), hulls = new Map<THREE.Material, THREE.ShaderMaterial>();
    const depth = makeSweepDepth(U);
    const get = <M extends THREE.Material>(map: Map<THREE.Material, M>, src: THREE.Material, make: () => M) => { let m = map.get(src); if (!m) { m = make(); map.set(src, m); } return m; };
    const k: GlassKit & { dispose: () => void } = {
      v: 0,
      frame: (p) => {
        k.v = p.v;
        (U.uWiRes.value as THREE.Vector2).set(p.res[0], p.res[1]);
        U.uWiShift.value = 22 * p.pxScale;
        U.uWiLod.value = 2.0 + Math.log2(Math.max(p.pxScale, 0.25));   // the same blur in px at any output size
        U.uWiGain.value = p.gain;
        untone("#eef7ff", U.uWiRimC.value as THREE.Color);
        const W = 0.12 * p.scale, Rmax = 1.5 * p.scale;
        U.uWiW.value = W;
        (U.uWiA.value as THREE.Vector3).copy(p.hands[0]);
        (U.uWiB.value as THREE.Vector3).copy(p.hands[1]);
        U.uWiR.value = p.v >= 1 ? 1e4 : p.v <= 0 ? -1 : p.v * (Rmax + W);
        U.uWiFront.value = p.v > 0 && p.v < 1 ? 1 : 0;
      },
      meshes: (g, fill, plate, hull, o) => {
        const out: React.ReactNode[] = [];
        const gm = get(glass, fill, () => makeGlass(U, o.head ? fill : null));
        const own = gm.userData.wi as KitU;
        (own.uWiTint.value as THREE.Color).copy(fill.uniforms.uBase.value as THREE.Color);
        out.push(React.createElement("mesh", { key: "g", geometry: g, material: gm, layers: o.layer }));
        if (k.v < 1) {
          out.push(React.createElement("mesh", { key: "f", geometry: g, material: get(toon, fill, () => makeSweepToon(U, fill)), castShadow: o.cast, customDepthMaterial: depth, receiveShadow: o.recv, layers: o.layer }));
          if (plate) out.push(React.createElement("mesh", { key: "p", geometry: g, material: get(toon, plate, () => makeSweepToon(U, plate)), receiveShadow: o.recv, layers: o.layer, renderOrder: 1 }));
        }
        if (hull) out.push(React.createElement("mesh", { key: "h", geometry: g, material: get(hulls, hull, () => makeRimHull(U, hull)), layers: o.layer, renderOrder: 2 }));
        return out;
      },
      dispose: () => { glass.forEach((m) => m.dispose()); toon.forEach((m) => m.dispose()); hulls.forEach((m) => m.dispose()); depth.dispose(); },
    };
    return k;
  }, [enabled]);
  useEffect(() => () => { (kit as (GlassKit & { dispose: () => void }) | null)?.dispose(); }, [kit]);
  return kit;
}
