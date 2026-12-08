// Segment 2-3 (owner: shots23): the ray-traced water drop shared by the rain and the dew shots (adapted from the frozen
// v1 edit, videos/ant/shots23_dew.tsx). Per pixel the view ray is refracted into the drop (an ellipsoid, centre uC,
// radii uR), traced to its far side, refracted out (or totally reflected) and looked up in a capture of the scene
// behind (<BgCapture>: the scene without the drops - and without the hero while he is in front of a drop - rendered at
// half size before the frame), so the world appears upside down and magnified inside, with slight dispersion, a Fresnel
// reflection of a procedural sky, the sun gathered on the far inner wall and an optional dust speck.
// v2 changes: uFloor (the ground under a falling drop), sky / ground colours per mood, the hero is hidden from the
// capture by toggling his group's visibility (he stays on NOINK, so he still casts shadows).
// Render-safety: uniforms / geometry are written during render; materials are created in useMemo.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { untone } from "../../engine/tone";
import { worldPatch } from "../../world/thermal";
import type { Mood } from "../../world/moods";
import { clamp, NOISE_GLSL, V3 } from "../../world/util";

export const DROP_LAYER = 8;
type DropU = {
  uC: THREE.IUniform<THREE.Vector3>; uR: THREE.IUniform<THREE.Vector3>; uSpeck: THREE.IUniform<THREE.Vector4>;
  uSunW: THREE.IUniform<THREE.Vector3>; uSunCol: THREE.IUniform<THREE.Color>; uBg: THREE.IUniform<number>; uFloor: THREE.IUniform<number>; uEnvMix: THREE.IUniform<number>; uGlint: THREE.IUniform<number>;
  uSky: THREE.IUniform<THREE.Color>; uGrass: THREE.IUniform<THREE.Color>; uGround: THREE.IUniform<THREE.Color>;
  uBgTex: THREE.IUniform<THREE.Texture | null>;
};
/** refractive water drop; `inst` = instanced beads (centre / radii from the instance matrix) */
export function dropMaterial(inst: boolean, key: string) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.035, ior: 1.333, specularIntensity: 1, envMapIntensity: 0 });
  const U: DropU = {
    uC: { value: new THREE.Vector3() }, uR: { value: new THREE.Vector3(1, 0.9, 1) }, uSpeck: { value: new THREE.Vector4(0, 0, 0, 0) },
    uSunW: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uBg: { value: 3.5 }, uFloor: { value: -1e5 }, uEnvMix: { value: 0 }, uGlint: { value: 0 },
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
        uniform vec4 uSpeck; uniform vec3 uSunW; uniform vec3 uSunCol; uniform float uBg; uniform float uFloor; uniform float uEnvMix; uniform float uGlint; uniform vec3 uSky, uGrass, uGround;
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
          if (dir.y < -0.02) tt = min(uBg, clamp((floorY - p.y) / dir.y, 0.02, 30.0));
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
          float floorY = uFloor > -1e4 ? uFloor : C.y - 0.7 * Rr.y;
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
            vec3 s = mix(dropBg(p2 + r2 * 0.01, r2, floorY), dropEnv(r2), uEnvMix) * (1.0 - 0.25 * tir);
            col[i] = s[i];
          }
          vec3 pe = pos + r1m * t2m;
          float g = max(dot(normalize((pe - C) / Rr), -uSunW), 0.0);
          col += uSunCol * (pow(g, 90.0) * 2.5 + pow(g, 14.0) * 0.06);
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
          {
            // clear-water read: a hot glint of the sun, a soft sky sheen toward the rim, a little inner light
            float sp = max(dot(reflect(-V, N), uSunW), 0.0);
            col += uGlint * uSunCol * (pow(sp, 700.0) * 26.0 + pow(sp, 70.0) * 0.7);
            col += uGlint * uSky * 0.22 * pow(1.0 - NoV, 2.5);
            col = mix(col, col * 1.15 + 0.02, uGlint * 0.6);
          }
          totalDiffuse = col * (1.0 - F) + refl * F;
        }`);
    worldPatch(sh);
  };
  m.customProgramCacheKey = () => `s23v2-drop-${inst ? 1 : 0}-${key}`;
  return m;
}
export type DropEnv = { sky: string; skyK: number; grass: string; grassK: number; ground: string; groundK: number };
export const ENV_GREEN: DropEnv = { sky: "#e8f2e4", skyK: 1.35, grass: "#5f8a2e", grassK: 0.55, ground: "#2c3a16", groundK: 0.5 };
export const ENV_RAIN: DropEnv = { sky: "#c8ced4", skyK: 1.05, grass: "#6c665c", grassK: 0.5, ground: "#3a342c", groundK: 0.45 };
/** write the mood's sun / sky into a drop material (during render) */
export function setDropLight(m: THREE.Material, mood: Mood, env: DropEnv) {
  const U = m.userData.drop as DropU;
  U.uSunW.value.set(...mood.sunDir).normalize();
  U.uSunCol.value.copy(untone(mood.sunCol)).multiplyScalar(mood.sunI * 0.9);
  U.uSky.value.copy(untone(env.sky)).multiplyScalar(env.skyK);
  U.uGrass.value.copy(untone(env.grass)).multiplyScalar(env.grassK);
  U.uGround.value.copy(untone(env.ground)).multiplyScalar(env.groundK);
}
/** a non-instanced drop's ellipsoid, floor and dust speck (during render) */
export function setDropShape(m: THREE.Material, c: V3, r: V3, o: { floor?: number; speck?: [number, number, number, number]; bg?: number; envMix?: number; glint?: number } = {}) {
  const U = m.userData.drop as DropU;
  U.uC.value.set(...c); U.uR.value.set(...r);
  U.uFloor.value = o.floor ?? -1e5;
  U.uBg.value = o.bg ?? 3.5;
  U.uEnvMix.value = o.envMix ?? 0; U.uGlint.value = o.glint ?? 0;
  if (o.speck) U.uSpeck.value.set(...o.speck); else U.uSpeck.value.w = 0;
}

/** renders the scene without the drops (and without `hide` objects) into a half-size HDR target before the frame's
 *  main render (priority 0.8: after the engine's camera refresh, before the composer); the drop materials refract it */
export const BgCapture: React.FC<{ mats: THREE.Material[]; hide?: React.RefObject<THREE.Object3D | null>[] }> = ({ mats, hide = [] }) => {
  const { gl, camera } = useThree();
  const rt = useMemo(() => {
    const v = gl.getDrawingBufferSize(new THREE.Vector2());
    return new THREE.WebGLRenderTarget(Math.max(2, Math.round(v.x / 2)), Math.max(2, Math.round(v.y / 2)), { type: THREE.HalfFloatType, depthBuffer: true, colorSpace: THREE.LinearSRGBColorSpace });
  }, [gl]);
  useEffect(() => () => rt.dispose(), [rt]);
  camera.layers.enable(DROP_LAYER);
  for (const m of mats) (m.userData.drop as DropU).uBgTex.value = rt.texture;
  useFrame(({ scene, camera: cam }) => {
    const mask = cam.layers.mask, prev = gl.getRenderTarget(), ac = gl.autoClear;
    const objs = hide.map((r) => r.current);
    const was = objs.map((o) => (o ? o.visible : false));
    objs.forEach((o) => { if (o) o.visible = false; });
    cam.layers.disable(DROP_LAYER);
    gl.setRenderTarget(rt); gl.autoClear = true; gl.clear(); gl.render(scene, cam);
    gl.setRenderTarget(prev); gl.autoClear = ac; cam.layers.mask = mask;
    objs.forEach((o, i) => { if (o) o.visible = was[i]; });
  }, 0.8);
  return null;
};

/** one ray-traced drop (a falling glass ball or a hanging drip): an oblate sphere with a material from dropMaterial()
 *  (created by the caller, who also hands it to its <BgCapture>) */
export const GlassDrop: React.FC<{ mat: THREE.Material; c: V3; r: number; sx?: number; sy?: number; floor?: number; mood: Mood; env: DropEnv; visible?: boolean }> = ({ mat, c, r, sx = 1.04, sy = 0.94, floor, mood, env, visible = true }) => {
  const me = useMemo(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), mat);
    m.layers.set(DROP_LAYER); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false;
    return m;
  }, [mat]);
  setDropLight(mat, mood, env);
  setDropShape(mat, c, [r * sx, r * sy, r * sx], { floor, bg: 6 });
  me.position.set(...c); me.scale.set(r * sx, r * sy, r * sx); me.visible = visible && r > 1e-3;
  return <primitive object={me} dispose={null} />;
};
export { clamp };
