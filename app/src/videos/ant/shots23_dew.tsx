// Shot 3 set (owner: shots23): the dew leaf and its big drop, rebuilt for the close-ups (the world's <DewLeaf> read a bit
// flat / CG):
//  - DROP: a sessile water drop with REAL refraction: per pixel the view ray is refracted into the drop, traced to the
//    far side of the (ellipsoidal) drop, refracted out again (or totally reflected) and looked up in a capture of the
//    scene behind (<BgCapture>: the scene without the drops - and without the hero while he is between the camera and
//    the drop - rendered at half size before the frame; the leaf plane for downward rays) -> the world appears upside down and
//    magnified inside, the leaf texture and the caustic below are seen magnified through the bottom; slight dispersion
//    (three IORs), Fresnel reflection of a procedural "sky through grass" with the sun as a hot glint, the sun gathered
//    on the far inner wall, a dust speck inside (ray-traced, so it is magnified correctly), and the deformations: the
//    sessile shape, a sip dent at his mouth, the "glue" bridge that reaches for his fringe, a wobble when it snaps.
//  - LEAF: the same DEW leaf shape (world/grass.tsx), now with areoles (Voronoi pillows between raised veinlets),
//    pinnate veins and midrib, mottling, a wet clear-coat that glints on every pillow, a yellowed rim, and the drop's
//    analytic caustic on it (a bright ring-and-core where the drop focuses the sun, a dark halo around it).
//  - <DewSet>: the zone root for shot 3 (green mood lights, lawn, soil grit, moss cushion, this leaf + drop, extra
//    foreground grass tufts for the tracking shot).
// Render-safety: geometry / uniforms are written during render; materials are created in useMemo.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useStage } from "../../engine/context";
import { untone } from "../../engine/tone";
import { DEW, leafPoint, bladeGeo, grassMaterial, setLeafLight, Lawn } from "../../world/grass";
import { GRASS_KEEP } from "../../world/zones";
import { MacroLights, STREET_HDRI_ROT } from "../../world/lights";
import { Ground } from "../../world/ground";
import { Grit } from "../../world/rocks";
import { MossCushion, mossShootGeo } from "../../world/moss";
import { moodOf } from "../../world/moods";
import { setThermal, worldPatch } from "../../world/thermal";
import { yardHeight } from "../../world/terrain";
import { ZONES } from "../../world/scale";
import { clamp, instanced, jitter, mat4, memo, NOISE_GLSL, noInk, rng, setClock, useCamRange, V3 } from "../../world/util";

const BUMP_GLSL = /* glsl */ `
vec3 s23Bump(vec3 n, float h, float k) {
  vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
  float hx = dFdx(h), hy = dFdy(h);
  vec3 r1 = cross(dpy, n), r2 = cross(n, dpx);
  float det = dot(dpx, r1);
  vec3 grad = sign(det) * (hx * r1 + hy * r2);
  return normalize(abs(det) * n - grad * k);
}`;
const v3 = (c: THREE.Color) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;

// ================================================================ the drop material
type DropU = {
  uC: THREE.IUniform<THREE.Vector3>; uR: THREE.IUniform<THREE.Vector3>; uSpeck: THREE.IUniform<THREE.Vector4>;
  uSunW: THREE.IUniform<THREE.Vector3>; uSunCol: THREE.IUniform<THREE.Color>; uBg: THREE.IUniform<number>;
  uSky: THREE.IUniform<THREE.Color>; uGrass: THREE.IUniform<THREE.Color>; uGround: THREE.IUniform<THREE.Color>;
  uBgTex: THREE.IUniform<THREE.Texture | null>;
};
/** layers of shot 3: the hero (left out of the drop's background capture while he is in front of it) and the drops */
export const HERO_LAYER = 7, DROP_LAYER = 8;
/** refractive water drop (see the header); `inst` = instanced small beads (centre / radii from the instance matrix) */
export function dropMaterial(inst: boolean, key: string) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.035, ior: 1.333, specularIntensity: 1, envMapIntensity: 0 });
  const U: DropU = {
    uC: { value: new THREE.Vector3() }, uR: { value: new THREE.Vector3(1, 0.9, 1) }, uSpeck: { value: new THREE.Vector4(0, 0, 0, 0) },
    uSunW: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uBg: { value: 3.5 },
    uSky: { value: new THREE.Color(1.2, 1.35, 1.3) }, uGrass: { value: new THREE.Color(0.1, 0.2, 0.04) }, uGround: { value: new THREE.Color(0.03, 0.05, 0.015) },
    uBgTex: { value: null },
  };
  m.userData.drop = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vDropC; varying vec3 vDropR; varying vec3 vS23W; uniform vec3 uC; uniform vec3 uR;")
      .replace("#include <worldpos_vertex>", `#include <worldpos_vertex>
        {
          vec4 wp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wp = instanceMatrix * wp;
          #endif
          vS23W = (modelMatrix * wp).xyz;
        }
        ${inst
          ? `vDropC = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
             vDropR = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));`
          : "vDropC = uC; vDropR = uR;"}`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vDropC; varying vec3 vDropR; varying vec3 vS23W; uniform sampler2D uBgTex; uniform mat4 projectionMatrix;
        uniform vec4 uSpeck; uniform vec3 uSunW; uniform vec3 uSunCol; uniform float uBg; uniform vec3 uSky, uGrass, uGround;
        ${NOISE_GLSL}`)
      .replace("#include <lights_pars_begin>", `#include <lights_pars_begin>
        vec3 dropEnv(vec3 d) {
          float h = d.y, az = atan(d.z, d.x);
          vec3 sky = uSky * (0.8 + 0.6 * smoothstep(0.15, 1.0, h));
          float bl = wiNoise(vec2(az * 6.0, 1.3)) * 0.5 + 0.5 + 0.25 * wiNoise(vec2(az * 17.0, 4.1));
          bl = smoothstep(0.4, 0.6, bl + (0.72 - h) * 1.6);
          vec3 c = mix(sky, uGrass * (0.75 + 0.5 * (wiNoise(vec2(az * 31.0, h * 3.0)) * 0.5 + 0.5)), bl);
          c = mix(c, uGround, smoothstep(0.02, -0.35, h));
          float s = max(dot(d, uSunW), 0.0);
          c += uSunCol * (pow(s, 3000.0) * 90.0 + pow(s, 90.0) * 1.2 + pow(s, 8.0) * 0.08);
          return c;
        }
        vec3 dropBg(vec3 p, vec3 dir, float floorY) {
          float tt = uBg;
          if (dir.y < -0.02) tt = clamp((floorY - p.y) / dir.y, 0.02, 12.0);
          vec3 tgt = p + dir * tt;
          vec4 cp = projectionMatrix * viewMatrix * vec4(tgt, 1.0);
          vec3 env = dropEnv(dir);
          if (cp.w <= 0.001) return env;
          vec2 uv = cp.xy / cp.w * 0.5 + 0.5;
          float e = smoothstep(-0.02, 0.06, uv.x) * smoothstep(1.02, 0.94, uv.x) * smoothstep(-0.02, 0.05, uv.y) * smoothstep(1.02, 0.95, uv.y);
          if (e <= 0.0) return env;
          vec3 s = texture2D(uBgTex, clamp(uv, 0.001, 0.999)).rgb;
          return mix(env, s, e);
        }`)
      .replace("#include <transmission_fragment>", `
        {
          vec3 pos = vS23W;
          vec3 V = normalize(cameraPosition - pos);
          vec3 N = normalize(inverseTransformDirection(normal, viewMatrix));
          float NoV = clamp(dot(N, V), 0.0, 1.0);
          float F = 0.02 + 0.98 * pow(1.0 - NoV, 5.0);
          vec3 C = vDropC, Rr = vDropR;
          float floorY = C.y - 0.7 * Rr.y;
          vec3 col = vec3(0.0), r1m = vec3(0.0);
          float t2m = 0.0;
          for (int i = 0; i < 3; i++) {
            float n = i == 0 ? 1.330 : (i == 1 ? 1.333 : 1.337);
            vec3 r1 = refract(-V, N, 1.0 / n);
            vec3 q = (pos - C) / Rr, d = r1 / Rr;
            float a = dot(d, d), b = dot(q, d), c = dot(q, q) - 1.0;
            float t2 = max((-b + sqrt(max(b * b - a * c, 0.0))) / a, 0.0);
            vec3 p2 = pos + r1 * t2;
            if (i == 1) { t2m = t2; r1m = r1; }
            vec3 n2 = normalize((p2 - C) / (Rr * Rr));
            vec3 r2 = refract(r1, -n2, n);
            float tir = 0.0;
            if (dot(r2, r2) < 1e-4) { r2 = reflect(r1, -n2); tir = 1.0; }
            vec3 s = dropBg(p2 + r2 * 0.01, r2, floorY) * (1.0 - 0.25 * tir);
            col[i] = s[i];
          }
          // the sun gathered on the far inner wall (backlit drops glow on the anti-sun side)
          vec3 pe = pos + r1m * t2m;
          float g = max(dot(normalize((pe - C) / Rr), -uSunW), 0.0);
          col += uSunCol * (pow(g, 90.0) * 2.5 + pow(g, 14.0) * 0.06);
          // dust speck inside (ray-traced along the refracted ray: magnified like the real thing)
          if (uSpeck.w > 0.0) {
            vec3 S = uSpeck.xyz;
            float ts = dot(S - pos, r1m);
            if (ts > 0.0 && ts < t2m) {
              vec3 cp = pos + r1m * ts, o = cp - S;
              float dd = length(o);
              vec3 on = o / max(dd, 1e-5);
              float ruff = uSpeck.w * (0.86 + 0.16 * wiNoise(vec2(atan(on.z, on.x) * 1.6 + on.y * 2.0, on.y * 2.5 + 1.7)) + 0.05 * wiNoise(vec2(atan(on.y, on.x) * 4.0, 2.3)));
              float mk = 1.0 - smoothstep(ruff * 0.82, ruff * 1.02, dd);
              vec3 sn = normalize(o - r1m * sqrt(max(ruff * ruff - dd * dd, 0.0)));
              float lit = 0.25 + 0.75 * max(dot(sn, uSunW), 0.0);
              vec3 sc = vec3(0.075, 0.05, 0.03) * lit + vec3(0.06, 0.045, 0.03) * smoothstep(0.55, 1.0, dd / ruff);
              col = mix(col, sc, mk * 0.96);
            }
          }
          col *= exp(-t2m * vec3(0.05, 0.012, 0.025));
          vec3 refl = dropEnv(reflect(-V, N));
          totalDiffuse = col * (1.0 - F) + refl * F;
        }`);
    worldPatch(sh);
  };
  m.customProgramCacheKey = () => `s23-drop-${inst ? 1 : 0}-${key}`;
  return m;
}
/** write the mood's sun / sky into a drop material (during render) */
function setDropLight(m: THREE.Material, mood: ReturnType<typeof moodOf>) {
  const U = m.userData.drop as DropU;
  U.uSunW.value.set(...mood.sunDir).normalize();
  U.uSunCol.value.copy(untone(mood.sunCol)).multiplyScalar(mood.sunI * 0.9);
  U.uSky.value.copy(untone("#e8f2e4")).multiplyScalar(1.35);
  U.uGrass.value.copy(untone("#5f8a2e")).multiplyScalar(0.55);
  U.uGround.value.copy(untone("#2c3a16")).multiplyScalar(0.5);
}

// ================================================================ the leaf
function leafGeo() {
  return memo("s23-leaf", () => {
    const NX = 72, NZ = 120, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    const y0 = leafRoot()[1];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const t = j / NZ, z = t * DEW.L, u = (i / NX) * 2 - 1;
      const hw0 = DEW.W * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.75) + 0.02;
      const serr = 1 + 0.018 * Math.sin(t * 130) * Math.abs(u) ** 8 + 0.01 * Math.sin(t * 47 + 1.3);
      const x = u * hw0 * serr;
      const P = leafPoint(x, z);
      pos.push(x, P[1] - y0 + 0.01 * (Math.abs(u) ** 6) * Math.sin(t * 23), z);
      uv.push(i / NX, t);
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i, bb = a + 1, c = a + NX + 1, d = c + 1;
      idx.push(a, c, bb, bb, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  });
}
/** the leaf's mesh origin (world): the base point of leafPoint's frame, at the base's height */
const leafRoot = (): V3 => { const x = DEW.leafAt[0], z = DEW.leafAt[2]; return [x, yardHeight(x, z) + 0.12, z]; };

type LeafU = { uSunView: THREE.IUniform<THREE.Vector3>; uSunCol: THREE.IUniform<THREE.Color>; uTrans: THREE.IUniform<number>; uDC: THREE.IUniform<THREE.Vector3>; uDR: THREE.IUniform<THREE.Vector3>; uSunW: THREE.IUniform<THREE.Vector3> };
function leafMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.48, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.35, clearcoat: 0.85, clearcoatRoughness: 0.16 });
  const U: LeafU = {
    uSunView: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uTrans: { value: 1 },
    uDC: { value: new THREE.Vector3() }, uDR: { value: new THREE.Vector3(1, 0.9, 1) }, uSunW: { value: new THREE.Vector3(0, 1, 0) },
  };
  m.userData.leaf = U;
  const C = (h: string) => v3(new THREE.Color(h));
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vLP; varying vec2 vLUv; varying vec3 vWP;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLP = position.xz; vLUv = uv;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec2 vLP; varying vec2 vLUv; varying vec3 vWP;
        uniform vec3 uSunView; uniform vec3 uSunCol; uniform float uTrans; uniform vec3 uDC, uDR, uSunW;
        ${NOISE_GLSL}
        ${BUMP_GLSL}
        vec2 s23Hash2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
        // Voronoi: x = F1, y = F2 - F1 (border distance)
        float s23Cell;
        vec2 s23Vor(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          float d1 = 8.0, d2 = 8.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y)), o = s23Hash2(i + g);
            o = 0.5 + 0.38 * sin(6.2831 * o);
            float d = length(g + o - f);
            if (d < d1) { d2 = d1; d1 = d; s23Cell = fract(o.x * 13.7 + o.y * 7.1); } else if (d < d2) d2 = d;
          }
          return vec2(d1, d2 - d1);
        }`)
      .replace("#include <map_fragment>", `
        float u = vLUv.x * 2.0 - 1.0, t = vLUv.y;
        float side = abs(u);
        vec2 P = vLP;                                     // leaf-local AU: x across, y along
        float ax = abs(P.x);
        // midrib and pinnate secondary veins (curving toward the tip)
        float mid = 1.0 - smoothstep(0.05, 0.16, ax);
        float sec = abs(fract((P.y - ax * 0.85 - 0.25 * ax * ax / 4.0) / 1.55) - 0.5);
        float secV = (1.0 - smoothstep(0.012, 0.05, sec * 1.55)) * smoothstep(0.12, 0.3, ax) * (1.0 - smoothstep(0.82, 0.96, side));
        // areoles: pillows between raised veinlets (two scales)
        vec2 Pw = P + 0.18 * vec2(wiNoise(P * 1.3 + 7.0), wiNoise(P * 1.3 + 2.0));     // organic, not a lattice
        vec2 vA = s23Vor(Pw * vec2(2.9, 2.5) + vec2(3.1, 1.7));
        float cellA = s23Cell;
        vec2 vB = s23Vor(Pw * vec2(8.0, 7.2) + vec2(11.3, 5.2));
        float vein3 = (1.0 - smoothstep(0.02, 0.13, vA.y)) * (0.55 + 0.45 * wiNoise(P * 3.1));
        float vein4 = 1.0 - smoothstep(0.02, 0.09, vB.y);
        float pillow = smoothstep(0.0, 0.5, vA.y) * (1.0 - 0.3 * vein4);
        float mot = wiFbm(P * 0.7 + 3.0), spec = wiNoise(P * 9.0);
        vec3 deep = ${C("#123f0e")}, base = ${C("#24661a")}, vein = ${C("#6f9a2c")};
        vec3 col = mix(deep, base, 0.5 + 0.35 * mot + 0.2 * pillow + 0.18 * (cellA - 0.5));
        col = mix(col, vein, clamp(mid * 0.8 + secV * 0.5 + vein3 * 0.16 + vein4 * 0.06, 0.0, 1.0));
        col *= 0.92 + 0.08 * spec;
        col = mix(col, ${C("#8a8f2e")}, smoothstep(0.86, 0.995, side) * 0.55);   // yellowed rim
        col = mix(col, col * 0.75, smoothstep(0.5, 1.0, mot) * 0.4);
        diffuseColor.rgb *= col;
        float s23H = pillow * 0.7 + mid * 0.8 + secV * 0.5 + vein3 * 0.18 + vein4 * 0.08 - 0.12 * spec;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        normal = s23Bump(normal, s23H, 0.012);`)
      .replace("#include <clearcoat_normal_fragment_maps>", `#include <clearcoat_normal_fragment_maps>
        clearcoatNormal = normalize(mix(clearcoatNormal, normal, 0.85));`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        {
          // the drop's caustic: light through the drop converges into a bright disc with a caustic ring, a dark halo
          vec3 o = vWP - uDC, L = normalize(uSunW);
          vec3 q = o / uDR, d = L / uDR;
          float a = dot(d, d), b = dot(q, d);
          float tc = -b / a;                                         // > 0: the drop is between this point and the sun
          float rho = sqrt(max(dot(q, q) - b * b / a, 0.0));          // impact parameter (drop radii)
          float zf = clamp(max(tc, 0.0) / (2.0 * uDR.x), 0.0, 0.85), sc = 1.0 - zf;
          float r0 = rho / sc;
          float lens = 0.85 / (sc * sc) * (1.0 - smoothstep(0.72, 0.86, r0))
                     + 3.2 / (sc * sc) * exp(-pow((r0 - 0.84) / 0.045, 2.0))
                     + 0.12;
          float inS = step(0.0, tc) * (1.0 - smoothstep(0.96, 1.04, rho)) * step(dot(q, q), 9.0);
          float k = mix(1.0, lens, inS);
          reflectedLight.directDiffuse *= k;
          reflectedLight.directSpecular *= min(k, 1.0);
        }`)
      .replace("#include <opaque_fragment>", `
        {
          vec3 V = normalize(vViewPosition);
          float back = max(0.0, -dot(normal, uSunView));
          float thru = pow(max(dot(-V, uSunView), 0.0), 4.0);
          outgoingLight += diffuseColor.rgb * uSunCol * uTrans * (0.5 * back + 1.2 * thru * (0.3 + back)) * vec3(0.8, 1.05, 0.45);
        }
        #include <opaque_fragment>`);
    worldPatch(sh);
  };
  m.customProgramCacheKey = () => "s23-leaf";
  return m;
}

// ================================================================ background capture for the drops
/** renders the scene without the drops (and without the hero unless `hero`) into a half-size HDR target before the
 *  frame's main render (priority 0.8: after the engine's camera refresh, before the composer); the drop materials
 *  refract it. Its own shadow pass runs with the same lights, so the capture matches the frame. */
const BgCapture: React.FC<{ mats: THREE.Material[]; hero: boolean }> = ({ mats, hero }) => {
  const { gl, camera } = useThree();
  const rt = useMemo(() => {
    const v = gl.getDrawingBufferSize(new THREE.Vector2());
    return new THREE.WebGLRenderTarget(Math.max(2, Math.round(v.x / 2)), Math.max(2, Math.round(v.y / 2)), { type: THREE.HalfFloatType, depthBuffer: true, colorSpace: THREE.LinearSRGBColorSpace });
  }, [gl]);
  useEffect(() => () => rt.dispose(), [rt]);
  camera.layers.enable(HERO_LAYER); camera.layers.enable(DROP_LAYER);
  for (const m of mats) (m.userData.drop as DropU).uBgTex.value = rt.texture;
  useFrame(({ scene, camera: cam }) => {
    const mask = cam.layers.mask, prev = gl.getRenderTarget(), ac = gl.autoClear;
    cam.layers.disable(DROP_LAYER);
    if (!hero) cam.layers.disable(HERO_LAYER);
    gl.setRenderTarget(rt); gl.autoClear = true; gl.clear(); gl.render(scene, cam);
    gl.setRenderTarget(prev); gl.autoClear = ac; cam.layers.mask = mask;
  }, 0.8);
  return null;
};

// ================================================================ <DewDrop>: leaf + big drop + beads
export type DropState = { sip: number; sipAt: V3; pull: number; pullAt: V3; wobble: number };
export const DewDrop: React.FC<{ center: V3; R: number; state: DropState; mood: Parameters<typeof moodOf>[0]; heroBehind: boolean }> = ({ center, R, state, mood, heroBehind }) => {
  const { camera } = useThree();
  const parts = useMemo(() => {
    const lm = leafMaterial();
    const leaf = new THREE.Mesh(leafGeo(), lm);
    leaf.position.set(...leafRoot()); leaf.rotation.set(0, DEW.yaw, 0);
    leaf.castShadow = true; leaf.receiveShadow = true; leaf.frustumCulled = false; noInk(leaf);
    const dg = new THREE.SphereGeometry(1, 128, 96);
    const base = Float32Array.from(dg.attributes.position.array as Float32Array);
    const dm = dropMaterial(false, "big");
    const drop = new THREE.Mesh(dg, dm); drop.castShadow = false; drop.receiveShadow = false; drop.frustumCulled = false; drop.layers.set(DROP_LAYER);
    // small beads on the leaf
    const r = rng(5), bm: THREE.Matrix4[] = [];
    for (let i = 0; i < 40; i++) {
      const z = 1.2 + r() * 13.5, hw = DEW.W * 0.44 * Math.sin(Math.PI * Math.pow(z / DEW.L, 0.8)), x = (r() * 2 - 1) * hw;
      if (Math.hypot(x - DEW.dropLocal[0], z - DEW.dropLocal[1]) < 2.6) continue;
      const rad = 0.05 + Math.pow(r(), 2.2) * 0.32, p = leafPoint(x, z);
      bm.push(mat4([p[0], p[1] + rad * 0.5, p[2]], [0, r() * 6, 0], [rad, rad * 0.74, rad]));
    }
    const bmat = dropMaterial(true, "beads");
    const beads = instanced(new THREE.SphereGeometry(1, 28, 20), bmat, bm, undefined, [false, false]);
    beads.layers.set(DROP_LAYER);
    return { leaf, lm, drop, dm, base, beads, bmat };
  }, []);
  const md = moodOf(mood);
  // leaf light + caustic uniforms
  const LU = parts.lm.userData.leaf as LeafU;
  LU.uSunView.value.set(...md.sunDir).transformDirection(camera.matrixWorldInverse);
  LU.uSunCol.value.set(md.sunCol).multiplyScalar(md.sunI * 0.5);
  LU.uTrans.value = 0.8;
  LU.uDC.value.set(...center); LU.uDR.value.set(R, R * 0.9, R); LU.uSunW.value.set(...md.sunDir).normalize();
  setDropLight(parts.dm, md); setDropLight(parts.bmat, md);
  // drop shape this frame
  const P = parts.drop.geometry.attributes.position as THREE.BufferAttribute, Bv = parts.base;
  const v = new THREE.Vector3(), n = new THREE.Vector3(), pd = new THREE.Vector3(), sd = new THREE.Vector3(), tmp = new THREE.Vector3();
  pd.set((state.pullAt[0] - center[0]) / R, (state.pullAt[1] - center[1]) / R, (state.pullAt[2] - center[2]) / R);
  const pl = pd.length();
  pd.normalize();
  const rs = 1 / Math.sqrt(pd.x * pd.x + (pd.y / 0.9) ** 2 + pd.z * pd.z);     // surface radius toward the hair
  const reach = Math.min(0.34, Math.max(0, pl - rs)) * clamp(state.pull);
  sd.set(state.sipAt[0] - center[0], state.sipAt[1] - center[1], state.sipAt[2] - center[2]).normalize();
  const wob = state.wobble;
  for (let i = 0; i < P.count; i++) {
    n.set(Bv[i * 3], Bv[i * 3 + 1], Bv[i * 3 + 2]);
    v.copy(n);
    v.y *= 0.9 * (1 + wob); v.x *= 1 - wob * 0.5; v.z *= 1 - wob * 0.5;
    if (v.y < -0.62) v.y = -0.62 - (v.y + 0.62) * 0.04;
    if (state.sip > 0) { const w = Math.pow(Math.max(0, n.dot(sd)), 10) * state.sip; v.multiplyScalar(1 - 0.16 * w); }
    if (reach > 0) {
      const c = n.dot(pd), ang = Math.acos(clamp(c, -1, 1));
      const w = Math.exp(-((ang / 0.2) ** 2));
      const along = v.dot(pd);
      tmp.copy(pd).multiplyScalar(along); const perp = v.clone().sub(tmp);
      v.copy(tmp).addScaledVector(pd, Math.pow(w, 1.6) * reach).add(perp.multiplyScalar(1 - Math.pow(w, 0.7) * 0.72 * Math.min(1, reach * 4)));
    }
    P.setXYZ(i, v.x, v.y, v.z);
  }
  P.needsUpdate = true;
  parts.drop.geometry.computeVertexNormals();
  parts.drop.position.set(...center); parts.drop.scale.setScalar(R);
  const DU = parts.dm.userData.drop as DropU;
  DU.uC.value.set(...center); DU.uR.value.set(R * (1 - wob * 0.5), R * 0.9 * (1 + wob), R * (1 - wob * 0.5));
  DU.uSpeck.value.set(center[0] + 0.24 * R, center[1] + 0.02 * R, center[2] - 0.18 * R, 0.07 * R);
  (parts.bmat.userData.drop as DropU).uSpeck.value.w = 0;
  return (
    <>
      <primitive object={parts.leaf} dispose={null} />
      <primitive object={parts.drop} dispose={null} />
      <primitive object={parts.beads} dispose={null} />
      <BgCapture mats={[parts.dm, parts.bmat]} hero={heroBehind} />
    </>
  );
};

// ================================================================ grass tufts at given spots (foreground "trees")
export const Tufts: React.FC<{ spots: V3[]; mood: Parameters<typeof moodOf>[0]; seed?: number; scale?: number }> = ({ spots, mood, seed = 61, scale = 1 }) => {
  const { camera } = useThree();
  const o = useMemo(() => {
    const mat = grassMaterial({ key: "s23-tufts", sway: 0.8 });
    const r = rng(seed), V: [number, number, number, number][] = [[34, 1.25, 0.5, -0.8], [42, 1.3, 0.3, 1.1], [50, 1.4, 0.65, -0.4], [28, 1.0, 0.8, 0.6]];
    const sets: THREE.Matrix4[][] = V.map(() => []), cols: THREE.Color[][] = V.map(() => []);
    for (const s of spots) {
      const k = 3 + Math.floor(r() * 3), yaw0 = r() * 6.28;
      for (let i = 0; i < k; i++) {
        const v = Math.floor(r() * V.length), x = s[0] + (r() - 0.5) * 0.7, z = s[2] + (r() - 0.5) * 0.7;
        sets[v].push(mat4([x, yardHeight(x, z) - 0.3, z], [(r() - 0.5) * 0.2, yaw0 + (i / k) * 6.28 + (r() - 0.5) * 0.7, (r() - 0.5) * 0.2], (0.75 + r() * 0.45) * scale));
        cols[v].push(jitter("#ffffff", r, 0.03, 0, 0.08));
      }
    }
    const meshes = V.map((g, i) => instanced(bladeGeo(g[0], g[1], g[2], g[3], 100 + i), mat, sets[i], cols[i]));
    return { meshes, mat };
  }, [JSON.stringify(spots), seed, scale]); // eslint-disable-line react-hooks/exhaustive-deps
  setLeafLight(o.mat, mood, camera);
  return <>{o.meshes.map((m, i) => <primitive key={i} object={m} dispose={null} />)}</>;
};

// ================================================================ <DewSet>: the zone root of shot 3
const GRIT_KEEP: [number, number, number][] = (() => { const L = leafPoint(0, 8); return [[L[0], L[2], 9.5]]; })();
export const DewSet: React.FC<{
  target: V3; drop: { center: V3; R: number; state: DropState; heroBehind: boolean }; moss: { center: V3; radius: number };
  keep: [number, number, number][]; tufts: V3[]; wind?: number;
}> = ({ target, drop, moss, keep, tufts, wind = 0.1 }) => {
  const st = useStage();
  useCamRange(0.01, 60000);
  setClock(st.f, wind);
  setThermal(0);
  const m = moodOf("green");
  const c = ZONES.grass, mid: V3 = [(c[0] + ZONES.dew[0]) / 2, c[1], (c[2] + ZONES.dew[2]) / 2];
  const lawnKeep = useMemo(() => [...GRASS_KEEP(), ...keep], [JSON.stringify(keep)]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <MacroLights mood={m} target={target} shadowSize={22} />
      <Ground kind="lawn" center={mid} sky={{ intensity: m.bgI, rot: STREET_HDRI_ROT }} />
      <Lawn mood={m} center={mid} radius={115} keep={lawnKeep} dew={0.35} />
      <Tufts spots={tufts} mood={m} />
      <DewDrop center={drop.center} R={drop.R} state={drop.state} mood={m} heroBehind={drop.heroBehind} />
      <MossCushion center={moss.center} radius={moss.radius} mood={m} seed={23} capsules={6} />
      <Grit center={mid} radius={60} count={1800} kind="soil" seed={29} sizes={[0.05, 0.9]} power={2.6} crackBoost={0} keep={GRIT_KEEP} />
    </>
  );
};

// ================================================================ moss crowns closing over the lens (hand-off to shots45)
/** moss shoot crowns placed in front of the camera's end position (`cam` = the camera of the last frame): the camera
 *  pushes into them, so the last frames are filled with out-of-focus moss leaflets */
export const MossVeil: React.FC<{ cam: { pos: V3; dir: V3 }; mood: Parameters<typeof moodOf>[0]; n?: number }> = ({ cam, mood, n = 16 }) => {
  const { camera } = useThree();
  const o = useMemo(() => {
    const mat = grassMaterial({ base: "#24401a", mid: "#3f7a1e", tip: "#9ccc48", sway: 0, key: "s23-veil" });
    const d = new THREE.Vector3(...cam.dir).normalize(), r = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize();
    const u = new THREE.Vector3().crossVectors(r, d).normalize(), grp = new THREE.Group(), R = rng(71);
    for (let i = 0; i < n; i++) {
      const dist = 0.2 + 2.0 * Math.pow(i / (n - 1), 1.3), spread = 0.2 + 0.35 * dist;
      const c = new THREE.Vector3(...cam.pos).addScaledVector(d, dist).addScaledVector(r, (R() - 0.5) * spread).addScaledVector(u, (R() - 0.5) * spread * 0.9);
      const H = 3.6 + R() * 1.4, sc = 0.9 + R() * 0.4;
      const m = new THREE.Mesh(mossShootGeo(H, 1 + (i % 4)), mat);
      m.position.set(c.x, c.y - H * 0.82 * sc, c.z); m.rotation.set((R() - 0.5) * 0.3, R() * 6.28, (R() - 0.5) * 0.3); m.scale.setScalar(sc);
      m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
      grp.add(m);
    }
    return { grp: noInk(grp), mat };
  }, [cam.pos.join(","), cam.dir.join(","), n]); // eslint-disable-line react-hooks/exhaustive-deps
  setLeafLight(o.mat, mood, camera, 1.0);
  return <primitive object={o.grp} dispose={null} />;
};
