// What If 08 "Infinite Luck" (agent A): human-scale night rain = a copy of Glitch History's storm rain
// (GlitchHistory/app/src/world/storm/rain.tsx, <Rain> only), re-dressed for a lamp-lit street: falling streaks exactly as
// long as one frame of fall (no strobing), width clamped >= ~1.2 px with the opacity scaled by coverage, seeded
// once by index. A pure function of the frame.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../engine/context";
import { UNTONE_GLSL } from "../../engine/tone";
import { rng, V3 } from "../util";

const lin3 = (hex: string, out = new THREE.Vector3()) => { const c = new THREE.Color(hex); return out.set(c.r, c.g, c.b); };
const srng = rng;

const rainMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uT: { value: 0 }, uAmt: { value: 1 }, uBox: { value: new THREE.Vector3(8, 6, 8) }, uC: { value: new THREE.Vector3() },
    uWind: { value: new THREE.Vector2(0.12, 0.04) }, uSpeed: { value: 9 }, uCol: { value: new THREE.Vector3(0.7, 0.75, 0.8) },
    uFlash: { value: 0 }, uFlashCol: { value: new THREE.Vector3(1, 1, 1) }, uFollow: { value: 1 }, uOcc: { value: 0 },
  }]),
  vertexShader: /* glsl */ `
    #include <fog_pars_vertex>
    attribute vec4 aR; uniform float uT, uSpeed, uFollow, uOcc; uniform vec3 uBox, uC; uniform vec2 uWind;
    varying float vA; varying float vU; varying float vX;
    const vec2 RES = vec2(1080.0, 1920.0);
    void main() {
      float sp = uSpeed * (0.85 + 0.3 * aR.w);
      vec3 dir = normalize(vec3(uWind.x, -1.0, uWind.y));
      vec3 vel = dir * sp;
      // wrapped position in the box (riding with the camera when uFollow = 1)
      vec3 B = uBox * 2.0;
      vec3 base = vec3(aR.x, aR.y, aR.z) * B + vel * uT;
      vec3 c = uC + (fract((base - uC * uFollow) / B) - 0.5) * B;
      // streak: from where the drop was one frame ago to where it is now
      vec3 p0 = c - vel / 30.0, p1 = c;
      vec4 v0 = viewMatrix * vec4(p0, 1.0), v1 = viewMatrix * vec4(p1, 1.0);
      float dz = -v1.z;
      bool off = v0.z > -0.4 || v1.z > -0.4;
      vec4 c0 = projectionMatrix * v0, c1 = projectionMatrix * v1;
      vec2 a = (c0.xy / c0.w * 0.5 + 0.5) * RES, b = (c1.xy / c1.w * 0.5 + 0.5) * RES;
      float wpx = 0.0035 * projectionMatrix[1][1] * 960.0 / max(dz, 0.1);
      float W = max(wpx, 1.2);
      vec2 d = b - a; float L = length(d); vec2 dr = L > 1e-3 ? d / L : vec2(0.0, -1.0); vec2 nr = vec2(-dr.y, dr.x);
      float t = position.y * 0.5 + 0.5;
      vec2 px = mix(a, b, t) + nr * position.x * (W * 0.5 + 0.75);
      float z = mix(c0.z / c0.w, c1.z / c1.w, t);
      gl_Position = off ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(px / RES * 2.0 - 1.0, z, 1.0) * (uOcc > 0.5 ? max(dz, 0.1) : 1.0);
      vec4 mvPosition = v1;
      vA = min(1.0, wpx / 1.2) * smoothstep(0.4, 1.5, dz) * (0.55 + 0.45 * aR.w)
         * (1.0 - smoothstep(0.75, 1.0, max(abs(c.x - uC.x) / uBox.x, abs(c.z - uC.z) / uBox.z)));
      vU = t; vX = position.x * (W * 0.5 + 0.75) / (W * 0.5);
      #include <fog_vertex>
    }`,
  fragmentShader: /* glsl */ `
    #include <fog_pars_fragment>
    uniform float uAmt, uFlash; uniform vec3 uCol, uFlashCol; varying float vA; varying float vU; varying float vX;
    ${UNTONE_GLSL}
    void main() {
      float edge = 1.0 - smoothstep(0.6, 1.0 + 0.6, abs(vX));
      float a = vA * uAmt * 0.6 * edge * smoothstep(0.0, 0.25, vU) * (0.55 + 0.45 * vU);
      if (a < 0.003) discard;
      gl_FragColor = vec4(untoneNeutral(uCol) + uFlashCol * uFlash * 0.8, a);
      #include <fog_fragment>
    }`,
});

export type RainProps = {
  area?: V3 | { center: V3; size: V3 };   // half-size box around the camera (default [8, 6, 8]) or a fixed world box
  f?: number;
  amount?: number;          // 0..1 (default 1)
  count?: number;           // default 9000
  wind?: [number, number];  // slant (x, z per unit fall), default [0.12, 0.04]
  speed?: number;           // m/s (default 9)
  color?: string;           // streak colour (default a cool grey lit by the street lamps)
  seed?: number;
  occlude?: boolean;        // true: walls and people hide the rain behind them (the log depth buffer needs the real w); default false = the look of the finished videos
};
/** see header */
export const Rain: React.FC<RainProps> = (p) => {
  const st = useStage();
  const n = p.count ?? 9000;
  const mesh = useMemo(() => {
    const q = new THREE.BufferGeometry();
    q.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    q.setIndex([0, 1, 2, 0, 2, 3]);
    const g = new THREE.InstancedBufferGeometry();
    g.index = q.index; g.setAttribute("position", q.attributes.position);
    const r = srng(p.seed ?? 21), a = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i++) a[i] = r();
    g.setAttribute("aR", new THREE.InstancedBufferAttribute(a, 4));
    g.instanceCount = n;
    const m = new THREE.Mesh(g, rainMat()); m.frustumCulled = false; m.renderOrder = 20;
    return m;
  }, [n, p.seed]);
  const u = (mesh.material as THREE.ShaderMaterial).uniforms;
  const fixed = p.area && !Array.isArray(p.area) ? p.area as { center: V3; size: V3 } : null;
  u.uT.value = (p.f ?? st.f) / 30; u.uAmt.value = p.amount ?? 1; u.uSpeed.value = p.speed ?? 9;
  (u.uBox.value as THREE.Vector3).set(...(fixed ? fixed.size : (p.area as V3 | undefined) ?? [8, 6, 8]));
  (u.uC.value as THREE.Vector3).set(...(fixed ? fixed.center : st.cam.pos));
  u.uFollow.value = fixed ? 0 : 1; u.uOcc.value = p.occlude ? 1 : 0;
  (u.uWind.value as THREE.Vector2).set(...(p.wind ?? [0.12, 0.04]));
  lin3(p.color ?? "#b8c2cf", u.uCol.value); u.uFlash.value = 0;
  mesh.visible = (p.amount ?? 1) > 0.005;
  return <primitive object={mesh} dispose={null} />;
};
