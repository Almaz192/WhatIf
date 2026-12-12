// What If 08 "Infinite Luck" (agent A): the night street AFTER RAIN. <LuckStreet> = What If 05's <NightStreet> (deep
// night, warm windows, lamps) + <WetRoad>: a glossy wet asphalt overlay on the central road (8 mm above it) with puddles,
// fine close-up asphalt detail (tile 0.7 m) and the streetlamps / lit windows REFLECTED in the water: an analytic mirror
// of every lamp head (the view ray reflected off the ripple-free puddle surface), long soft streaks on the wet asphalt,
// tight bright mirror images in the puddles. `rain` 0..1 adds ripple rings to the puddles and roughens the reflections.
// All deterministic (world-space noise, no per-frame random); written during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { usePBR } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { NOISE_GLSL } from "../util";
import { NightStreet, WinCtl, LAMPS, lampHead, HouseRef } from "../sleep/street";

type V3 = [number, number, number];
export const ROAD_Y = 0.02, WET_Y = 0.028;
/** the coin's spot: on the wet asphalt, 0.65 m from the right-hand curb, just past lamp 0 */
export const COIN_AT: V3 = [3.72, WET_Y + 0.0012, 1.6];      // the coin's bottom face just above the wet surface (no coplanar fight)
const NL = 14;
/** hand-placed puddles [x, z, rx, rz] (world): one right behind the coin that mirrors lamp 0's neighbours, bigger ones on */
export const PUDDLES: [number, number, number, number][] = [
  [3.45, 1.05, 0.32, 0.5], [3.9, -1.6, 0.55, 1.9], [2.4, -5.5, 1.1, 2.8], [-1.6, -9.5, 1.4, 3.2], [3.2, -14, 0.9, 3.5], [0.6, -22, 1.6, 4.5],
  [-3.2, -3, 0.8, 2.4], [-2.6, -30, 1.2, 5], [3.4, -38, 0.8, 4], [1.8, 6, 0.9, 1.6], [-0.8, 3.0, 0.7, 1.2],
];
const NP = PUDDLES.length;

// windows of the night: a few warm windows on both sides (static), the rest dark
const nightWindows: WinCtl = (h: HouseRef, k: number) => {
  const v = Math.sin(h.x * 0.37 + h.z * 1.13 + k * 2.7) * 43758.5453, r = v - Math.floor(v);
  if (k === h.porchK) return r < 0.6 ? 0.9 : 0;
  return r < 0.32 ? [0.85, r < 0.06 ? "#9fb4ff" : "#ffd79a"] : 0;
};

function wetMaterial(base: THREE.MeshStandardMaterial) {
  const m = base.clone();
  m.color.set("#7c7a76");
  m.roughness = 1; m.metalness = 0;
  // drawn 8 mm above the road AND pulled forward in depth: no z-fight with NightStreet's road even with a near plane of 2 cm
  m.polygonOffset = true; m.polygonOffsetFactor = 0; m.polygonOffsetUnits = -6;   // no slope factor: at grazing views it pulled the road over the coin
  const U = {
    uLamp: { value: Array.from({ length: NL }, () => new THREE.Vector3()) },
    uLampOn: { value: 1 }, uRain: { value: 0 }, uT: { value: 0 },
    uSky: { value: new THREE.Color("#1d2a48") }, uWarm: { value: new THREE.Color("#ffc27a") },
    uPud: { value: 0.5 },
    uP: { value: PUDDLES.map((q) => new THREE.Vector4(...q)) },
  };
  m.userData.u = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vWP; uniform vec3 uLamp[${NL}]; uniform float uLampOn, uRain, uT, uPud; uniform vec3 uSky, uWarm; uniform vec4 uP[${NP}];
      ${NOISE_GLSL}
      float puddleMask(vec2 p) {
        float n = wiFbm(p * 0.55 + 3.1) * 0.7 + wiNoise(p * 2.3) * 0.3;
        // puddles gather near the curbs (the road is crowned)
        float edge = smoothstep(2.4, 4.2, abs(p.x));
        float m = smoothstep(0.12, 0.2, n + 0.22 * edge - 0.18 + (uPud - 0.5) * 0.4);
        float wob = wiNoise(p * 3.7) * 0.22 + wiNoise(p * 11.0) * 0.06;
        for (int i = 0; i < ${NP}; i++) {
          vec2 d = (p - uP[i].xy) / uP[i].zw;
          m = max(m, smoothstep(1.0, 0.86, length(d) + wob));
        }
        return m;
      }
      float wetMask(vec2 p) { return clamp(0.72 + 0.28 * wiNoise(p * 0.8 + 7.0), 0.0, 1.0); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float pud = puddleMask(vWP.xz), wet = wetMask(vWP.xz);
        // wet asphalt is darker; standing water darker still (the reflections carry it)
        diffuseColor.rgb *= mix(1.0, 0.45, wet) * mix(1.0, 0.35, pud);`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.32, wet);
        roughnessFactor = mix(roughnessFactor, 0.06 + 0.12 * uRain, pud);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        normal = normalize(mix(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), pud * 0.9));`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        {
          // analytic reflections: reflect the view ray off the (flat, maybe rippled) water; lamps = soft discs in that mirror
          vec3 V = normalize(cameraPosition - vWP);
          vec3 N = vec3(0.0, 1.0, 0.0);
          // rain ripples in the puddles (rings from deterministic impacts) + a slight wobble on the wet asphalt
          vec2 q = vWP.xz;
          float rip = 0.0;
          if (uRain > 0.0) {
            for (int k = 0; k < 6; k++) {
              vec2 cell = floor(q * 2.5 + float(k) * 17.3);
              float ph = fract(sin(dot(cell, vec2(12.9898, 78.233)) + float(k)) * 43758.5453);
              vec2 cpos = (cell + 0.5 + 0.3 * vec2(fract(ph * 7.1) - 0.5, fract(ph * 13.3) - 0.5) - float(k) * 17.3) / 2.5;
              float age = fract(uT * 1.3 + ph);
              float r = length(q - cpos);
              float ring = exp(-pow((r - age * 0.22) / 0.012, 2.0)) * (1.0 - age);
              rip += ring;
            }
            vec2 gq = vec2(wiNoise(q * 9.0 + uT * 2.0), wiNoise(q * 9.0 + 5.0 - uT * 2.0));
            N = normalize(vec3(gq.x * 0.12 * uRain + rip * 0.05, 1.0, gq.y * 0.12 * uRain));
          }
          vec3 R = reflect(-V, N);
          // the night sky + the warm haze of a lit town low on the horizon, broken up like rows of windows / trees
          float hz = exp(-abs(R.y) * 9.0);
          float rowz = 0.55 + 0.45 * wiNoise(vec2(atan(R.x, -R.z) * 18.0, 0.0));
          vec3 refl = uSky * (0.9 + 1.2 * clamp(R.y, 0.0, 1.0)) + vec3(1.0, 0.72, 0.42) * hz * rowz * 0.35;
          float sharp = mix(0.035, 0.012, pud);     // angular radius of a lamp's image
          float stretch = mix(5.0, 1.6, pud);       // wet asphalt stretches reflections toward the viewer
          for (int i = 0; i < ${NL}; i++) {
            vec3 L = normalize(uLamp[i] - vWP);
            // angle between R and L, split into the vertical plane (stretched) and the horizontal one
            vec3 d = R - L;
            vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), V));
            float h = dot(d, side), v = dot(d, vec3(0.0, 1.0, 0.0)) + dot(d, normalize(vec3(V.x, 0.0, V.z))) * 0.3;
            float a2 = (h * h) / (sharp * sharp) + (v * v) / (sharp * sharp * stretch * stretch);
            float fall = 1.0 / (1.0 + 0.004 * dot(uLamp[i] - vWP, uLamp[i] - vWP));
            refl += uWarm * (exp(-a2) * 5.0 + exp(-a2 * 0.08) * 0.35) * fall * uLampOn;
          }
          float fres = 0.04 + 0.96 * pow(1.0 - clamp(dot(V, vec3(0.0, 1.0, 0.0)), 0.0, 1.0), 5.0);
          float amt = mix(0.18 * wet, 1.0, pud) * mix(0.35, 1.0, fres);
          totalEmissiveRadiance += min(refl * amt, vec3(8.0));
        }`);
  };
  m.customProgramCacheKey = () => "luck-wetroad";
  return m;
}

export const WetRoad: React.FC<{ f: number; rain?: number; z0?: number; z1?: number; lampsOn?: number; puddles?: number }> = ({ f, rain = 0, z0 = -140, z1 = 30, lampsOn = 1, puddles = 0.5 }) => {
  const base = usePBR({ albedo: "world/tex/asphalt_02/diff.jpg", normal: "world/tex/asphalt_02/nor.jpg", arm: "world/tex/asphalt_02/arm.jpg", repeat: [1, 1], color: "#ffffff", metalness: 0 });
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(8.8, z1 - z0, 1, 1).rotateX(-Math.PI / 2).translate(0, WET_Y, (z0 + z1) / 2);
    const p = g.attributes.position as THREE.BufferAttribute, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 0.7; uv[i * 2 + 1] = p.getZ(i) / 0.7; }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    return g;
  }, [z0, z1]);
  const mat = useMemo(() => (base ? wetMaterial(base) : null), [base]);
  if (!mat) return null;
  const U = mat.userData.u;
  // the NL nearest central lamps to the camera's area (static list: the lamps near z in [z0, z1])
  const lamps = LAMPS.filter((l) => l.z < z1 + 20 && l.z > z0 - 20).sort((a, b) => Math.abs(a.z) - Math.abs(b.z)).slice(0, NL);
  lamps.forEach((l, i) => { const h = lampHead(l.n); (U.uLamp.value[i] as THREE.Vector3).set(h[0], h[1] - 0.25, h[2]); });
  for (let i = lamps.length; i < NL; i++) (U.uLamp.value[i] as THREE.Vector3).set(0, -100, 0);
  U.uLampOn.value = lampsOn; U.uRain.value = rain; U.uT.value = f / 30; U.uPud.value = puddles;
  return <mesh geometry={geo} material={mat} receiveShadow layers={NOINK} frustumCulled={false} />;
};

export type LuckStreetProps = { f: number; rain?: number; litLamps?: number[]; target?: V3; shadow?: number; cars?: boolean; puddles?: number };
/** the whole night street after rain (s1, s2, s15, s16, s18) */
export const LuckStreet: React.FC<LuckStreetProps> = ({ f, rain = 0, litLamps = [0], target = [COIN_AT[0], 0.5, COIN_AT[2]], shadow = 8, cars = true, puddles }) => (
  <>
    <NightStreet sky={0} moonAt={[-60, 26]} windows={nightWindows} litLamps={litLamps} target={target} shadow={shadow} cars={cars} stars={rain > 0 ? 0 : 1} moon={rain <= 0} />
    <WetRoad f={f} rain={rain} puddles={puddles} />
  </>
);
