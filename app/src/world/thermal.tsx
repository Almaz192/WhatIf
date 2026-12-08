// "Thermal camera" look for the ending: every world material maps its lit brightness into the COLD end of an iron
// palette (black -> deep blue -> violet) when THERMAL.uThermal > 0, and the hero is drawn hot (heat material /
// <HeatGlow>): orange -> yellow -> white. The engine post chain cannot take extra passes, so the palette lives in the
// materials: worldPatch() adds it to every world shader (written during render through the shared uniform).
// For the cast: applyHeat(heroGroup, on) swaps every mesh of the hero to the heat material (skinning-safe, it is a
// patched MeshBasicMaterial) and back; <HeatGlow at=... size=...> adds a soft warm halo sprite.
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../engine/ink";
import { untone } from "../engine/tone";

/** shared uniforms: 0 = normal picture .. 1 = full thermal; coldGain scales how bright the cold world reads */
export const THERMAL = { uThermal: { value: 0 }, uThermalCold: { value: 0.5 } };
export const setThermal = (amount: number, cold = 0.5) => { THERMAL.uThermal.value = amount; THERMAL.uThermalCold.value = cold; };

/** iron palette, t 0..1 (linear HDR values, already compensating the Neutral tone map) */
export const THERMAL_GLSL = /* glsl */ `
uniform float uThermal, uThermalCold;
vec3 wiIron(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c0 = vec3(0.004, 0.004, 0.03), c1 = vec3(0.01, 0.03, 0.30), c2 = vec3(0.16, 0.03, 0.42), c3 = vec3(0.62, 0.05, 0.30);
  vec3 c4 = vec3(1.05, 0.30, 0.02), c5 = vec3(1.25, 0.85, 0.12), c6 = vec3(1.4, 1.35, 1.1);
  if (t < 0.18) return mix(c0, c1, t / 0.18);
  if (t < 0.36) return mix(c1, c2, (t - 0.18) / 0.18);
  if (t < 0.54) return mix(c2, c3, (t - 0.36) / 0.18);
  if (t < 0.72) return mix(c3, c4, (t - 0.54) / 0.18);
  if (t < 0.88) return mix(c4, c5, (t - 0.72) / 0.16);
  return mix(c5, c6, (t - 0.88) / 0.12);
}
vec3 wiThermalCold(vec3 lit, float heat) {
  float l = dot(lit, vec3(0.2126, 0.7152, 0.0722));
  float t = uThermalCold * (1.0 - exp(-2.2 * l)) + heat;     // the cold world stays in the blue-violet band
  return wiIron(t);
}`;

type Shader = { uniforms: Record<string, THREE.IUniform>; fragmentShader: string; vertexShader: string };
/** add the thermal palette to a world shader (call inside onBeforeCompile, after your own edits); `heat` shifts the
 *  material up the palette (the stone keeps the day's warmth: ~0.15, cold grass: -0.05) */
export function worldPatch(sh: Shader, heat = 0) {
  sh.uniforms.uThermal = THERMAL.uThermal;
  sh.uniforms.uThermalCold = THERMAL.uThermalCold;
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <common>", `#include <common>\n${THERMAL_GLSL}`)
    .replace("#include <dithering_fragment>", `gl_FragColor.rgb = mix(gl_FragColor.rgb, wiThermalCold(gl_FragColor.rgb, ${heat.toFixed(3)}), uThermal);\n#include <dithering_fragment>`);
}

/** hot body material for the hero in thermal view: core bright yellow-white, rim orange-red (fresnel) */
export function heatMaterial(heat = 0.92) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vHN; varying vec3 vHV;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvHN = normalize(normalMatrix * objectNormal); vHV = -mvPosition.xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vHN; varying vec3 vHV;\n${THERMAL_GLSL}`)
      .replace("#include <dithering_fragment>", `{
        float fr = 1.0 - abs(dot(normalize(vHN), normalize(vHV)));
        gl_FragColor.rgb = wiIron(${heat.toFixed(3)} - 0.3 * fr * fr);
      }\n#include <dithering_fragment>`);
  };
  m.customProgramCacheKey = () => `wi-heat-${heat}`;
  return m;
}
const HEAT_KEY = "__wiHeatOrig";
/** swap every mesh under `root` to the heat material (on) or back to its own material (off); call during render */
export function applyHeat(root: THREE.Object3D, on: boolean, mat: THREE.Material = sharedHeat()) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const ud = m.userData as Record<string, unknown>;
    if (on) { if (!ud[HEAT_KEY]) ud[HEAT_KEY] = m.material; m.material = mat; }
    else if (ud[HEAT_KEY]) { m.material = ud[HEAT_KEY] as THREE.Material; delete ud[HEAT_KEY]; }
  });
}
let _heat: THREE.Material | null = null;
const sharedHeat = () => (_heat ??= heatMaterial());

/** soft warm halo (additive camera-facing sprite on NOINK) around the hero in thermal view */
export const HeatGlow: React.FC<{ at: [number, number, number]; size?: number; amount?: number }> = ({ at, size = 1.8, amount = 1 }) => {
  const sprite = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 128;
    const g = cv.getContext("2d")!, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,0.35)"); gr.addColorStop(0.6, "rgba(255,255,255,0.06)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(cv);
    const mat = new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
    const s = new THREE.Sprite(mat);
    s.layers.set(NOINK);
    return s;
  }, []);
  sprite.position.set(at[0], at[1], at[2]);
  sprite.scale.set(size, size * 1.35, 1);
  (sprite.material as THREE.SpriteMaterial).color.copy(untone("#ff9a3a")).multiplyScalar(0.55 * amount);
  return <primitive object={sprite} dispose={null} />;
};
