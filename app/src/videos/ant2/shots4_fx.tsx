// What If 01 "Ant" v2, segment 4: the location and the props / effects (all render-safe: built in useMemo, written
// during render):
//   <Zone4>   the stone area: MacroLights + Ground + the big Stone + HidePebble + moss + litter + grit, with grit /
//             litter KEEP-OUTS around the hero's marks, both centipede paths and the low camera spots
//   <Hero4>   the hero (You) from a HeroState
//   <Drop>    the dew drop on a grain the segment starts in (hand-off from shots23: frame filled by refracted water)
//   <Boulder> the dark rock the side-on camera peeks from behind (the cut through darkness)
//   <Dust>    soft dust puffs (PUFFS) kicked up by the legs, the bolt and the train
//   <WarmFill> the warm light from the opening at the end (hand-off to the sunset)
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { untone } from "../../engine/tone";
import { useStage } from "../../engine/context";
import { You } from "../../cast";
import {
  Grit, Ground, HidePebble, HIDE, Litter, MacroLights, MossCushion, Stone, ZONES, YARD, litterAround, moodOf, rockGeo,
  setClock, setThermal, triMaterial, useCamRange, useTex, mesh, waterMaterial,
} from "../../world";
import type { MoodArg } from "../../world";
import {
  BOULDER, CAM_A, DROP, GAP_EXIT, H1, HA, HD, HS, PATH1, PATH2, PUFFS, CAM_A_DIR, CAM_A_SIDE, P1X, B1Z, add3, clamp01, lerp, mix3, pl,
} from "./shots4_plan";
import type { HeroState, V3 } from "./shots4_plan";

const D2R = Math.PI / 180;

// ---------------------------------------------------------------- the location
/** ground mesh centre (covers the pebble, the bus path and the view toward the stone) */
const ZC: V3 = [612, YARD.dirtY, 214];
const KEEP4: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  const c = (p: V3, r: number) => out.push([p[0], p[2], r]);
  c(HA, 2.3); c(H1, 2.2); c(HD, 1.8); c(HS, 1.6);
  for (let k = 0; k <= 6; k++) c(mix3(HA, H1, k / 6), 1.6);
  // both centipede paths (near the action only), every ~2.5 AU
  for (const tr of [PATH1, PATH2]) tr.pts.forEach((p, i) => { if (i % 4 === 0 && Math.hypot(p[0] - HA[0], p[2] - HA[2]) < 70) c(p, 2.3); });
  // shot A: the drop's line to the hero (the drop keeps its own grain), the camera spots
  for (let k = 0; k <= 13; k++) c(add3(add3(HA, CAM_A_DIR, 1 + k), CAM_A_SIDE, 0.7), 1.1);
  for (let k = 0; k <= 30; k++) c(mix3(CAM_A, GAP_EXIT, k / 30), 1.5);       // the crash zoom's line of sight
  // shot B: the side-on camera + the boulder, the bus camera, the glide to the pebble, the pebble camera
  c([P1X + 7.7, 0, B1Z], 1.6); c([P1X + 10.4, 0, B1Z + 1.4], 1.6);
  c(add3(HA, [5.4, 0, 1.6]), 1.4);
  for (let k = 0; k <= 8; k++) c(add3(mix3(HA, H1, k / 8), [4.9, 0, -0.8]), 1.3);         // following his spin
  for (let k = 0; k <= 6; k++) c(mix3(add3(H1, [4.9, 0, -0.8]), pl(0, -3.6), k / 6), 1.2);   // over to the pebble
  for (let k = 0; k <= 6; k++) c(mix3([P1X + 10, 0, B1Z + 1], add3(HA, [5.4, 0, 1.6]), k / 6), 1.2);
  for (let k = -3; k <= 1; k++) c(pl(0.5, k), 1.0);
  return out;
})();
const LITTER4 = litterAround([HIDE.center[0] + 6, 0, HIDE.center[2] - 4], 44, 9, { leaves: 3, seeds: 3, crumbs: 18, keep: [[HIDE.center[0], HIDE.center[2], 8], ...KEEP4, ...PATH2.pts.filter((_, i) => i % 3 === 0).map((p) => [p[0], p[2], 4.5] as [number, number, number])] });

export const Zone4: React.FC<{ mood?: MoodArg; target: V3; keyScale?: number; moss?: boolean }> = ({ mood = "shadow", target, keyScale, moss = true }) => {
  const st = useStage();
  const m = moodOf(mood);
  useCamRange(0.012, 60000);
  setClock(st.f, 0.3);
  setThermal(0);
  return (
    <>
      <MacroLights mood={m} target={target} keyScale={keyScale} shadowSize={44} />
      <Ground kind="dirt" center={ZC} r0={64} h0={0.24} />
      <Stone />
      <HidePebble />
      {moss ? <MossCushion center={ZONES.moss} mood={m} capsules={30} /> : null}
      <Litter items={LITTER4} />
      <Grit center={ZC} radius={76} count={3800} kind="dirt" seed={46} sizes={[0.04, 1.25]} power={2.7} crackBoost={0.3} keep={KEEP4} />
    </>
  );
};

// ---------------------------------------------------------------- the hero
export const Hero4: React.FC<{ s: HeroState }> = ({ s }) => (
  <You position={s.pos} rotationY={s.rotY} pose={s.pose} t={s.t} expr={s.expr} look={s.look} shiver={s.shiver} breathe={s.breathe} />
);

// ---------------------------------------------------------------- the dew drop on its grain
export const Drop: React.FC = () => {
  const tex = useTex(["boulder.diff", "boulder.nor"]);
  const parts = useMemo(() => {
    if (!tex) return null;
    const water = mesh(new THREE.SphereGeometry(1, 64, 48), waterMaterial(6), [false, true]);
    (water.material as THREE.MeshPhysicalMaterial).roughness = 0.05;
    water.position.set(DROP.c[0], DROP.c[1], DROP.c[2]); water.scale.set(DROP.r, DROP.r * 0.86, DROP.r);
    const gm = triMaterial({ diff: tex["boulder.diff"], nor: tex["boulder.nor"], tile: 1.4, rough: 0.7, sat: 0.3, tint: "#9a8e80", under: 0.4, key: "s4-dropgrain" });
    const grain = mesh(rockGeo(4611, { detail: 3, rough: 0.16, facets: 6, flat: 0.7 }), gm);
    const top = DROP.c[1] - DROP.r * 0.86 + 0.03;
    grain.position.set(DROP.c[0], top - 0.2, DROP.c[2]); grain.scale.set(0.52, 0.24, 0.48);
    return [water, grain];
  }, [tex]);
  return parts ? <>{parts.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</> : null;
};

// ---------------------------------------------------------------- the dark boulder
export const Boulder: React.FC = () => {
  const tex = useTex(["boulder.diff", "boulder.nor"]);
  const o = useMemo(() => {
    if (!tex) return null;
    const mat = triMaterial({ diff: tex["boulder.diff"], nor: tex["boulder.nor"], tile: 1.6, normalScale: 1.1, rough: 0.9, sat: 0.3, tint: "#5e554c", under: 0.5, key: "s4-boulder" });
    const m = mesh(rockGeo(4623, { detail: 3, rough: 0.2, facets: 7 }), mat);
    m.position.set(BOULDER[0], BOULDER[1] + 0.12, BOULDER[2]); m.scale.set(0.62, 0.5, 0.7); m.rotation.set(0.1, 0.7, 0.05);
    return m;
  }, [tex]);
  return o ? <primitive object={o} dispose={null} /> : null;
};

// ---------------------------------------------------------------- dust puffs
const puffTex = () => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  const blob = (x: number, y: number, r: number, a: number) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.55, `rgba(255,255,255,${a * 0.4})`); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  };
  blob(64, 64, 62, 0.4); blob(48, 58, 34, 0.3); blob(80, 72, 30, 0.26); blob(60, 84, 26, 0.2); blob(72, 48, 22, 0.2);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const POOL = 110;
const hsh = (n: number) => { const x = Math.sin(n * 78.233) * 43758.5453; return x - Math.floor(x); };
/** the live dust puffs this frame (drag-slowed drift, growing, fading), lit a warm grey-tan */
export const Dust: React.FC<{ f: number; tint?: string }> = ({ f, tint = "#a8957a" }) => {
  const kit = useMemo(() => {
    const tex = puffTex(), grp = new THREE.Group();
    const sprites = Array.from({ length: POOL }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: true }));
      s.layers.set(NOINK); s.renderOrder = 4; s.visible = false; grp.add(s);
      return s;
    });
    return { sprites, grp };
  }, []);
  kit.sprites.forEach((s) => { s.visible = false; });
  const col = untone(tint);
  const live = PUFFS.map((p, i) => ({ p, i })).filter(({ p }) => f >= p.f0 && f < p.f0 + p.life).slice(-POOL);
  live.forEach(({ p, i }, k) => {
    const age = f - p.f0, u = age / p.life, tau = 22, drift = tau * (1 - Math.exp(-age / tau));
    const s = kit.sprites[k];
    s.visible = true;
    s.position.set(p.p[0] + p.v[0] * drift, p.p[1] + p.v[1] * drift + 0.25 * p.s1 * (1 - Math.pow(1 - u, 2)), p.p[2] + p.v[2] * drift);
    const size = lerp(p.s0, p.s1, 1 - Math.pow(1 - u, 2.2));
    s.scale.set(size, size * 0.8, 1);
    const mat = s.material as THREE.SpriteMaterial;
    mat.color.copy(col).multiplyScalar(0.9 + 0.2 * hsh(i));
    mat.opacity = Math.min(0.9, 1.4 * p.a * clamp01(u * 7) * Math.pow(1 - u, 1.2));
    mat.rotation = hsh(i * 3.3) * 6.28 + u * 0.5;
  });
  return <primitive object={kit.grp} dispose={null} />;
};

// ---------------------------------------------------------------- warm light from the opening (end of the segment)
export const WarmFill: React.FC<{ from: V3; target: V3; intensity: number; color?: string }> = ({ from, target, intensity, color = "#ffb27a" }) => {
  const l = useMemo(() => { const d = new THREE.DirectionalLight(); d.castShadow = false; d.layers.enableAll(); return d; }, []);
  l.color.set(color); l.intensity = intensity; l.visible = intensity > 0.001;
  l.position.set(...from); l.target.position.set(...target); l.target.updateMatrixWorld();
  return <><primitive object={l} dispose={null} /><primitive object={l.target} dispose={null} /></>;
};
void D2R;
