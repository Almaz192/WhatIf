// Shots 4-5 props and effects (all render-safe: built in useMemo, written during render; the material swap for the
// thermal view runs during render on the previous commit's meshes AND in the commit itself via a callback ref /
// layout effect, so even a freshly mounted still is drawn hot):
//   <Chockstone>  the pebble wedged in the hiding crack (the hero crouches on it and climbs out from it)
//   <Hero45>      the hero (You) placed with an extra pitch pivot (the dive) and an optional heat view (fading glow)
//   <ColdAnt>     the ant, drawn cold (blue-violet) in the thermal view
//   <BreathPuffs> frosty breath puffs from the youMouth anchor (warm and additive in the thermal view)
//   <SoftFill>    a camera-side fill light for the dark centipede
import React, { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { untone } from "../../engine/tone";
import { You, youMouth, Ant } from "../../cast";
import type { YouProps, AntProps } from "../../cast";
import { THERMAL, THERMAL_GLSL, applyHeat, HeatGlow, rockGeo, triMaterial, useTex, mesh } from "../../world";
import type { V3 } from "./shots45_beats";
import { clamp01 } from "./shots45_beats";
import type { HeroState } from "./shots45_plan";
import { CHOCK } from "./shots45_plan";

const D2R = Math.PI / 180;

// ---------------------------------------------------------------- chockstone
export const Chockstone: React.FC = () => {
  const tex = useTex(["boulder.diff", "boulder.nor", "lichen.diff"]);
  const m = useMemo(() => {
    if (!tex) return null;
    const mat = triMaterial({ diff: tex["boulder.diff"], nor: tex["boulder.nor"], tile: 2.2, normalScale: 1.2, rough: 0.92, sat: 0.55, tint: "#b8a48c", under: 0.4, heat: 0.04, key: "a45-chock" });
    const o = mesh(rockGeo(4507, { detail: 4, rough: 0.16, facets: 6, flat: 0.55 }), mat);
    o.position.set(...CHOCK.at); o.scale.set(...CHOCK.scale); o.rotation.set(0.05, CHOCK.yaw * D2R, -0.04);
    return o;
  }, [tex]);
  return m ? <primitive object={m} dispose={null} /> : null;
};

// ---------------------------------------------------------------- heat material with a live heat value
/** like world/thermal heatMaterial, but the heat is a uniform (it fades frame by frame without recompiling) */
export function heatMat(heat = 0.92, rim = 0.3) {
  const u = { uHeat: { value: heat }, uHeatRim: { value: rim } };
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHeat = u.uHeat; sh.uniforms.uHeatRim = u.uHeatRim;
    sh.uniforms.uThermal = THERMAL.uThermal; sh.uniforms.uThermalCold = THERMAL.uThermalCold;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vHN; varying vec3 vHV;")
      // MeshBasicMaterial defines objectNormal only with an envmap / skinning: read the normal attribute directly
      .replace("#include <project_vertex>", "#include <project_vertex>\nvHN = normalize(normalMatrix * normal); vHV = -mvPosition.xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vHN; varying vec3 vHV;\nuniform float uHeat, uHeatRim;\n${THERMAL_GLSL}`)
      .replace("#include <dithering_fragment>", `{
        float fr = 1.0 - abs(dot(normalize(vHN), normalize(vHV)));
        gl_FragColor.rgb = wiIron(uHeat - uHeatRim * fr * fr);
      }\n#include <dithering_fragment>`);
  };
  m.customProgramCacheKey = () => "a45-heat-u";
  return { m, u };
}

/** swaps every mesh below to `mat` while `on` (render-time on the last commit + in the commit for new meshes) */
const HeatSwap: React.FC<{ on: boolean; mat: THREE.Material; children: React.ReactNode }> = ({ on, mat, children }) => {
  const ref = useRef<THREE.Group | null>(null);
  if (ref.current) applyHeat(ref.current, on, mat);
  const cb = useCallback((gr: THREE.Group | null) => { ref.current = gr; if (gr) applyHeat(gr, on, mat); }, [on, mat]);
  useLayoutEffect(() => { if (ref.current) applyHeat(ref.current, on, mat); });
  return <group ref={cb}>{children}</group>;
};

// ---------------------------------------------------------------- the hero
const PIVOT: V3 = [0, 0.3, 0.15];     // dive pitch pivot (person space, about the belly in the dive pose)
export type Hero45Props = { s: HeroState; heat?: number | null; glow?: number; glowSize?: number; youExtra?: Partial<YouProps> };
/** `heat` null/undefined = normal print look; a number = thermal view at that palette position (0.92 hot .. 0.5 cool) */
export const Hero45: React.FC<Hero45Props> = ({ s, heat, glow = 1, glowSize = 2.2, youExtra }) => {
  const hm = useMemo(() => heatMat(), []);
  const on = heat !== null && heat !== undefined;
  if (on) hm.u.uHeat.value = heat!;
  const pitch = s.pitch ?? 0;
  return (
    <>
      <group position={s.pos} rotation={[0, s.rotY * D2R, 0]}>
        <group position={PIVOT} rotation={[pitch * D2R, 0, 0]}>
          <group position={[-PIVOT[0], -PIVOT[1], -PIVOT[2]]}>
            <HeatSwap on={on} mat={hm.m}>
              <You pose={s.pose} t={s.t} expr={s.expr} look={s.look} shiver={s.shiver} blink={s.blink} {...youExtra} />
            </HeatSwap>
          </group>
        </group>
      </group>
      {on && glow > 0.01 ? <HeatGlow at={[s.pos[0], s.pos[1] + 0.62, s.pos[2]]} size={glowSize} amount={glow} /> : null}
    </>
  );
};
/** where the hero's mouth is this frame (no pitch: only used while sitting) */
export const heroMouth = (s: HeroState) => youMouth({ pose: s.pose, t: s.t, look: s.look, shiver: s.shiver, position: s.pos, rotationY: s.rotY });

// ---------------------------------------------------------------- the ant (cold in the thermal view)
export const ColdAnt: React.FC<AntProps & { thermal: boolean }> = ({ thermal, ...p }) => {
  const cm = useMemo(() => heatMat(0.24, 0.16), []);
  return <HeatSwap on={thermal} mat={cm.m}><Ant {...p} /></HeatSwap>;
};

// ---------------------------------------------------------------- frosty breath
const puffTex = () => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  // a soft cloud: a few overlapping blobs
  const blob = (x: number, y: number, r: number, a: number) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.5, `rgba(255,255,255,${a * 0.45})`); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  };
  blob(64, 64, 62, 0.42); blob(50, 58, 36, 0.3); blob(80, 70, 32, 0.26); blob(62, 82, 28, 0.2); blob(70, 50, 22, 0.18);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const PUFF_N = 9;
export type Puff = { f0: number; dur?: number; amount?: number };
/** puffs of breath leaving the mouth (anchor from youMouth); `thermal` turns them into warm, additive wisps */
export const BreathPuffs: React.FC<{ f: number; puffs: Puff[]; mouth: (f: number) => { pos: THREE.Vector3; dir: THREE.Vector3 }; thermal: boolean }> = ({ f, puffs, mouth, thermal }) => {
  const kit = useMemo(() => {
    const tex = puffTex();
    const mk = (add: boolean) => {
      const sprites = Array.from({ length: PUFF_N * 3 }, () => {
        const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
        const s = new THREE.Sprite(m); s.layers.set(NOINK); s.renderOrder = 5; s.visible = false;
        return s;
      });
      return sprites;
    };
    const normal = mk(false), warm = mk(true);
    const grp = new THREE.Group(); [...normal, ...warm].forEach((s) => grp.add(s));
    return { normal, warm, grp };
  }, []);
  // hide all, then light up the live puffs (at most 3 at a time)
  [...kit.normal, ...kit.warm].forEach((s) => { s.visible = false; });
  const live = puffs.filter((p) => f >= p.f0 && f < p.f0 + (p.dur ?? 46)).slice(-3);
  const cN = untone("#e4eeff"), cW = untone("#ff9448");
  live.forEach((p, k) => {
    const dur = p.dur ?? 46, a = (f - p.f0) / dur, m0 = mouth(p.f0), mf = mouth(Math.min(f, p.f0 + 6));
    const base = mf.pos.clone().lerp(m0.pos, 0.5), dir = m0.dir.clone();
    for (let i = 0; i < PUFF_N; i++) {
      const s = (thermal ? kit.warm : kit.normal)[k * PUFF_N + i];
      const h = (n: number) => { const x = Math.sin((p.f0 * 13.1 + i * 7.7 + n * 3.3) * 12.9898) * 43758.5453; return x - Math.floor(x); };
      const ai = clamp01(a * (1.1 + 0.25 * h(1)) - i * 0.035);
      if (ai <= 0 || ai >= 1) continue;
      const travel = 0.05 + 0.5 * (1 - Math.pow(1 - ai, 2.2));
      const spread = 0.06 + 0.26 * ai;
      const pos = base.clone().addScaledVector(dir, travel)
        .add(new THREE.Vector3((h(2) - 0.5) * spread, 0.1 * ai + (h(3) - 0.5) * spread * 0.6, (h(4) - 0.5) * spread));
      const size = 0.09 + 0.5 * Math.pow(ai, 0.65) * (0.8 + 0.4 * h(5));
      const op = (p.amount ?? 1) * Math.min(1, ai * 5) * Math.pow(1 - ai, 1.5) * (thermal ? 0.5 : 0.36);
      s.visible = true;
      s.position.copy(pos);
      s.scale.set(size, size, 1);
      const mat = s.material as THREE.SpriteMaterial;
      mat.color.copy(thermal ? cW : cN);
      mat.opacity = op;
      mat.rotation = h(6) * 6.28 + ai * 0.6;
    }
  });
  return <primitive object={kit.grp} dispose={null} />;
};

// ---------------------------------------------------------------- fill light
/** a soft fill from a world direction (no shadows): lifts the dark red-brown centipede off the dark stone */
export const SoftFill: React.FC<{ from: V3; target: V3; color?: string; intensity: number }> = ({ from, target, color = "#ffe9d2", intensity }) => {
  const l = useMemo(() => { const d = new THREE.DirectionalLight(); d.castShadow = false; return d; }, []);
  l.color.set(color); l.intensity = intensity;
  l.position.set(...from); l.target.position.set(...target); l.target.updateMatrixWorld();
  return <><primitive object={l} dispose={null} /><primitive object={l.target} dispose={null} /></>;
};
