// Segment 5 props and effects (render-safe: built in useMemo, written during render; the thermal material swap runs
// during render on the last commit's meshes AND in the commit itself, so a freshly mounted still is drawn hot):
//   <Hero5>       the hero (You) with an optional thermal view (live heat value + fading glow)
//   <Ant5>        an ant: cold blue-violet in the thermal view, rime frost on its back at dawn
//   <Crumbs5>     bread crumbs (porous crumb, golden crust): the big one he hugs and eats down, the small ones he snatches
//   <GroundFrost> hoarfrost plates on the dirt that grow through the night and glint in the low dawn sun
//   <Moon>        a big moon disc + halo in the sky (the time-lapse moon), drawn behind everything
//   <HeatWisps>   warm wisps leaving his body in the thermal view
//   <BreathPuffs> frosty breath from the youMouth anchor (from the v1 edit)
import React, { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../engine/ink";
import { untone } from "../../engine/tone";
import { useStage } from "../../engine/context";
import { You, youMouth, youMats, youHand, Ant } from "../../cast";
import type { AntProps } from "../../cast";
import { THERMAL, THERMAL_GLSL, applyHeat, HeatGlow, worldPatch, yardHeight, noise3, NOISE_GLSL, rng } from "../../world";
import type { V3, HeroState, Crumb, AntState } from "./shots5_plan";
import { clamp01, placed } from "./shots5_plan";

const D2R = Math.PI / 180;

// ---------------------------------------------------------------- heat material with a live heat value
export function heatMat(heat = 0.92, rim = 0.3, key = "s5-heat") {
  const u = { uHeat: { value: heat }, uHeatRim: { value: rim } };
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHeat = u.uHeat; sh.uniforms.uHeatRim = u.uHeatRim;
    sh.uniforms.uThermal = THERMAL.uThermal; sh.uniforms.uThermalCold = THERMAL.uThermalCold;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vHN; varying vec3 vHV;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvHN = normalize(normalMatrix * normal); vHV = -mvPosition.xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vHN; varying vec3 vHV;\nuniform float uHeat, uHeatRim;\n${THERMAL_GLSL}`)
      .replace("#include <dithering_fragment>", `{
        float fr = 1.0 - abs(dot(normalize(vHN), normalize(vHV)));
        gl_FragColor.rgb = wiIron(uHeat - uHeatRim * fr * fr);
      }\n#include <dithering_fragment>`);
  };
  m.customProgramCacheKey = () => key;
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
export const Hero5: React.FC<{ s: HeroState; heat?: number | null; glow?: number; glowSize?: number; light?: { gain: number; tint: number } }> = ({ s, heat, glow = 1, glowSize = 2.2, light }) => {
  const hm = useMemo(() => heatMat(0.92, 0.3, "s5-heat-hero"), []);
  const on = heat !== null && heat !== undefined;
  if (on) hm.u.uHeat.value = heat!;
  return (
    <>
      <HeatSwap on={on} mat={hm.m}>
        <You pose={s.pose} t={s.t} expr={s.expr} look={s.look} shiver={s.shiver} blink={s.blink} reachL={s.reachL} position={s.pos} rotationY={s.rotY} light={light} />
      </HeatSwap>
      {on && glow > 0.01 ? <HeatGlow at={[s.pos[0], s.pos[1] + 0.8, s.pos[2]]} size={glowSize} amount={glow} /> : null}
    </>
  );
};
export const heroMouth = (s: HeroState) => youMouth(placed(s));

// ---------------------------------------------------------------- ants (cold in the thermal view, frosted at dawn)
/** rime crystals on an ant's back (ant space): points on the upper side of its body ellipsoids */
const RIME_PARTS: { c: V3; r: V3; n: number }[] = [
  { c: [0, 0.5, -0.63], r: [0.3, 0.27, 0.42], n: 150 }, { c: [0, 0.56, 0.2], r: [0.13, 0.12, 0.17], n: 40 },
  { c: [0, 0.53, 0.04], r: [0.11, 0.11, 0.14], n: 28 }, { c: [0, 0.6, 0.52], r: [0.21, 0.19, 0.22], n: 60 },
];
function rimePoints(seed: number) {
  const r = rng(seed), out: number[] = [], br: number[] = [];
  for (const P of RIME_PARTS) for (let i = 0; i < P.n * 2; i++) {
    const a = r() * Math.PI * 2, y = 0.3 + r() * 0.7, rr = Math.sqrt(1 - y * y);
    out.push(P.c[0] + Math.cos(a) * rr * P.r[0] * 1.03, P.c[1] + y * P.r[1] * 1.03, P.c[2] + Math.sin(a) * rr * P.r[2] * 1.03);
    br.push(0.35 + 0.65 * Math.pow(r(), 3));
  }
  return { pos: out, br };
}
/** fine frost sparkle: constant-size bright specks (additive), brightness per speck, scaled by uAmount (+ uGlint at dawn) */
const sparkleMaterial = (px: number) => {
  const u = { uAmount: { value: 0 }, uGlint: { value: 0 }, uPx: { value: px } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute float aBr; uniform float uPx, uAmount, uGlint; varying float vB;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        float tw = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453);
        vB = aBr * uAmount * (0.35 + uGlint * (0.4 + 1.6 * step(0.86, tw)));
        gl_PointSize = uPx * (0.7 + 0.6 * tw) * clamp(4.0 / -mv.z, 0.6, 1.6); }`,
    fragmentShader: `varying float vB; void main() { vec2 q = gl_PointCoord - 0.5; float d = length(q);
      float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vec3(0.82, 0.9, 1.0) * vB * a, 1.0); }`,
  });
  return { m, u };
};
export const Ant5: React.FC<{ a: AntState; t: number; thermal: boolean; seed?: number; glint?: number } & Partial<AntProps>> = ({ a, t, thermal, seed = 1, glint = 0 }) => {
  const cm = useMemo(() => heatMat(0.24, 0.16, "s5-heat-ant"), []);
  const rime = useMemo(() => {
    const sm = sparkleMaterial(2.6), pts = rimePoints(seed * 13 + 5), g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts.pos, 3)); g.setAttribute("aBr", new THREE.Float32BufferAttribute(pts.br, 1));
    const im = new THREE.Points(g, sm.m); im.frustumCulled = false; im.layers.set(NOINK); im.renderOrder = 4;
    return { im, sm };
  }, [seed]);
  rime.sm.u.uAmount.value = a.frost; rime.sm.u.uGlint.value = glint;
  rime.im.visible = a.frost > 0.01 && !thermal;
  return (
    <>
      <HeatSwap on={thermal} mat={cm.m}>
        <Ant position={a.pos} rotationY={a.rotY} t={t} speed={a.speed} antennae={a.antennae} jaws={a.jaws ?? 0.25} sniff={a.sniff} />
      </HeatSwap>
      <group position={a.pos} rotation={[0, a.rotY * D2R, 0]}><primitive object={rime.im} dispose={null} /></group>
    </>
  );
};

// ---------------------------------------------------------------- bread crumbs
/** a torn bread chunk, radius ~1 (superellipsoid + lumps + torn facets); `crustDir` = the side with the crust */
function crumbGeo(seed: number) {
  const key = `s5-crumb:${seed}`;
  return geoCache.get(key) ?? (() => {
    const r = rng(seed * 7 + 3);
    const g0 = new THREE.IcosahedronGeometry(1, 5);
    g0.deleteAttribute("normal"); g0.deleteAttribute("uv");
    const g = mergeVertices(g0);
    const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
    const planes = Array.from({ length: 3 }, (_, k) => ({ n: (k === 0 ? new THREE.Vector3(0.2, 0.35, -1) : new THREE.Vector3(r() * 2 - 1, (r() * 2 - 1) * 0.6, r() * 2 - 1)).normalize(), d: k === 0 ? 0.55 : 0.68 + r() * 0.2 }));
    const torn = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const e = (x: number, k: number) => Math.sign(x) * Math.pow(Math.abs(x), k);
      v.set(e(v.x, 0.62), e(v.y, 0.7), e(v.z, 0.62));
      const k = 1 + 0.09 * noise3(v.x * 2.1 + seed, v.y * 2.1, v.z * 2.1, seed) + 0.04 * noise3(v.x * 6, v.y * 6, v.z * 6 + seed, seed + 1);
      v.multiplyScalar(k);
      for (const pl of planes) { const d = v.dot(pl.n) - pl.d; if (d > 0) { v.addScaledVector(pl.n, -d * 0.92); torn[i] = Math.max(torn[i], Math.min(1, d * 8)); } }
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.setAttribute("aTorn", new THREE.BufferAttribute(torn, 1));
    g.computeVertexNormals();
    geoCache.set(key, g);
    return g;
  })();
}
const geoCache = new Map<string, THREE.BufferGeometry>();
const CELL_GLSL = /* glsl */ `
vec3 s5H33(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
float s5Cell(vec3 p) { vec3 i = floor(p), f = fract(p); float d = 1.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 o = vec3(float(x), float(y), float(z)); vec3 r = o + s5H33(i + o) - f; d = min(d, dot(r, r)); }
  return sqrt(d); }`;
function crumbMaterial() {
  const u = { uLift: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLift = u.uLift;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCP; varying vec3 vCN; varying float vTorn; attribute float aTorn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCP = position; vCN = normal; vTorn = aTorn;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vCP; varying vec3 vCN; varying float vTorn; uniform float uLift;\n${NOISE_GLSL}\n${CELL_GLSL}`)
      .replace("#include <map_fragment>", `
        float big = 1.0 - smoothstep(0.16, 0.26, s5Cell(vCP * 3.4));             // round air pockets
        float small = 1.0 - smoothstep(0.12, 0.2, s5Cell(vCP * 8.5 + 3.1));
        float pore = max(big, small * 0.8);
        float fine = smoothstep(0.5, 0.8, wiNoise(vCP.xz * 22.0 + vCP.y * 9.0));
        float crust = 1.0 - smoothstep(0.25, 0.6, vTorn + 0.15 * wiNoise(vCP.xz * 5.0));          // crust outside, crumb on torn faces
        vec3 crumbC = mix(vec3(0.88, 0.77, 0.54), vec3(0.97, 0.9, 0.7), wiNoise(vCP.xy * 3.0 + 2.0));
        crumbC *= 1.0 - 0.62 * pore - 0.1 * fine;
        vec3 crustC = mix(vec3(0.78, 0.42, 0.12), vec3(0.55, 0.25, 0.06), smoothstep(0.3, 0.8, wiNoise(vCP.xz * 4.0 + 7.0)));
        crustC = mix(crustC, vec3(0.86, 0.6, 0.25), 0.35 * smoothstep(0.6, 1.0, crust) * wiNoise(vCP.xy * 7.0));
        diffuseColor.rgb *= mix(crumbC, crustC * (1.0 - 0.15 * small), crust);
        float wiH = -pore * (1.0 - 0.7 * crust) - 0.25 * fine;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(wiH), hy = dFdy(wiH);
          vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2) * 0.08); }`)
      // a warm lift so the bread keeps its colour in the blue night (moonlight + a little bounce)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uLift;");
    worldPatch(sh, 0.02);
  };
  m.customProgramCacheKey = () => "s5-crumb";
  return { m, u };
}
/** half sizes of a crumb at scale 1 (the big one: 0.9 wide, 1.4 tall, 0.8 deep: as big as him) */
export const CRUMB_HALF: V3 = [0.45, 0.7, 0.4];
/** crumbs: `big` = size factor of the big one; `held` = an override position + size for crumbs in his hand */
export const Crumbs5: React.FC<{ crumbs: Crumb[]; f: number; big: number; lift: number; held: (c: Crumb) => { p: V3; k: number } | null }> = ({ crumbs, f, big, lift, held }) => {
  const kit = useMemo(() => {
    const cm = crumbMaterial();
    return { cm, objs: crumbs.map((c) => {
      const m = new THREE.Mesh(crumbGeo(c.seed), cm.m);
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.layers.set(NOINK);
      return m;
    }) };
  }, [crumbs]);
  const objs = kit.objs;
  kit.cm.u.uLift.value = lift;
  crumbs.forEach((c, i) => {
    const o = objs[i];
    let k = i === 0 ? big : 1, p = c.p;
    if (c.eat && f >= c.eat - 1) { const h = held(c); if (!h) { o.visible = false; return; } p = h.p; k = h.k; }
    o.visible = k > 0.01;
    const s = c.s * k;
    o.scale.set(CRUMB_HALF[0] * s, CRUMB_HALF[1] * s * (i === 0 ? 1 : 0.75), CRUMB_HALF[2] * s);
    o.rotation.set(c.tilt * 0.3, c.yaw, c.tilt * 0.2);
    const held0 = c.eat && f >= c.eat - 1;
    o.position.set(p[0], held0 ? p[1] : yardHeight(p[0], p[2]) + CRUMB_HALF[1] * s * (i === 0 ? 0.92 : 0.6), p[2]);
  });
  return <>{objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</>;
};
/** where a snatched crumb is: in the left hand from c.eat - 1 for a few frames, shrinking (eaten) */
export const heldCrumb = (c: Crumb, f: number, s: HeroState): { p: V3; k: number } | null => {
  const a = f - (c.eat - 1);
  if (a > 7) return null;
  const h = youHand(placed(s), 1, [0, -0.1, 0.06]);
  return { p: [h.x, h.y, h.z], k: Math.max(0, 1 - a / 7) * 0.8 };
};

// ---------------------------------------------------------------- hoarfrost on the ground
export const GroundFrost: React.FC<{ center: V3; radius: number; amount: number; glint?: number; keep?: [number, number, number][]; seed?: number }> = ({ center, radius, amount, glint = 0, keep = [], seed = 3 }) => {
  const kit = useMemo(() => {
    const sm = sparkleMaterial(2.2), r = rng(seed), pos: number[] = [], br: number[] = [];
    for (let i = 0; i < 26000; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radius, x = center[0] + Math.cos(a) * d, z = center[2] + Math.sin(a) * d;
      if (keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr)) continue;
      pos.push(x, yardHeight(x, z) + 0.03 + r() * 0.05, z); br.push(0.25 + 0.75 * Math.pow(r(), 4));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("aBr", new THREE.Float32BufferAttribute(br, 1));
    const im = new THREE.Points(g, sm.m); im.frustumCulled = false; im.layers.set(NOINK); im.renderOrder = 4;
    return { im, sm };
  }, [center[0], center[2], radius, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  kit.sm.u.uAmount.value = amount; kit.sm.u.uGlint.value = glint;
  kit.im.visible = amount > 0.01;
  return <primitive object={kit.im} dispose={null} />;
};

// ---------------------------------------------------------------- the moon
const moonTex = () => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 256;
  const g = cv.getContext("2d")!, r = rng(19);
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 118);
  gr.addColorStop(0, "#fbf8ee"); gr.addColorStop(0.85, "#eeeadc"); gr.addColorStop(1, "#d8d4c6");
  g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.fill();
  g.save(); g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.clip();
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(150,150,140,${0.18 + r() * 0.2})`; g.beginPath(); g.ellipse(50 + r() * 160, 50 + r() * 160, 14 + r() * 34, 10 + r() * 26, r() * 3, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 26; i++) { const x = 30 + r() * 200, y = 30 + r() * 200, rr = 2 + r() * 7; g.strokeStyle = "rgba(120,118,110,0.35)"; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.stroke(); }
  g.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const haloTex = () => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d")!, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.2, "rgba(255,255,255,0.35)"); gr.addColorStop(0.5, "rgba(255,255,255,0.08)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
};
/** the moon: a disc (radius `deg` degrees) + a halo, `dist` in front of the camera along `dir` */
export const Moon: React.FC<{ dir: V3; amount: number; deg?: number; dist?: number }> = ({ dir, amount, deg = 1.9, dist = 2400 }) => {
  const st = useStage();
  const kit = useMemo(() => {
    const disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), fog: false, depthWrite: false, transparent: true }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    disc.layers.set(NOINK); halo.layers.set(NOINK); disc.renderOrder = -8; halo.renderOrder = -7;
    const grp = new THREE.Group(); grp.add(halo, disc);
    return { disc, halo, grp };
  }, []);
  const c = st.cam.pos, R = dist * Math.tan(deg * D2R);
  kit.disc.position.set(c[0] + dir[0] * dist, c[1] + dir[1] * dist, c[2] + dir[2] * dist);
  kit.halo.position.copy(kit.disc.position);
  kit.disc.scale.set(2 * R, 2 * R, 1); kit.halo.scale.set(9 * R, 9 * R, 1);
  (kit.disc.material as THREE.SpriteMaterial).color.setScalar(1.6 * amount);
  (kit.disc.material as THREE.SpriteMaterial).opacity = clamp01(amount * 1.5);
  (kit.halo.material as THREE.SpriteMaterial).color.copy(untone("#9fb6ff")).multiplyScalar(0.5 * amount);
  kit.grp.visible = amount > 0.01;
  return <primitive object={kit.grp} dispose={null} />;
};

// ---------------------------------------------------------------- soft sprite (breath / wisps)
const puffTex = () => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  const blob = (x: number, y: number, r: number, a: number) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.5, `rgba(255,255,255,${a * 0.45})`); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  };
  blob(64, 64, 62, 0.42); blob(50, 58, 36, 0.3); blob(80, 70, 32, 0.26); blob(62, 82, 28, 0.2); blob(70, 50, 22, 0.18);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const h1 = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

/** warm wisps rising off the body in the thermal view (amount 0..1) */
const WISP_N = 34;
const WISP_BONES = ["spine", "spine", "neck", "head", "head", "shL", "shR", "elL", "elR", "pelvis", "hipL", "hipR"] as const;
export const HeatWisps: React.FC<{ s: HeroState; f: number; amount: number }> = ({ s, f, amount }) => {
  const kit = useMemo(() => {
    const tex = puffTex(), grp = new THREE.Group();
    const sp = Array.from({ length: WISP_N }, () => {
      const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
      const o = new THREE.Sprite(m); o.layers.set(NOINK); o.renderOrder = 6; grp.add(o);
      return o;
    });
    return { sp, grp };
  }, []);
  const M = youMats(placed(s));
  const cA = untone("#ffb040"), cB = untone("#d8204a");
  kit.sp.forEach((o, i) => {
    const P = 24 + 10 * h1(i + 1), ph = (f + h1(i + 7) * P) / P, cyc = Math.floor(ph), a = ph - cyc;
    const bone = WISP_BONES[Math.floor(h1(i * 3 + cyc * 17.7) * WISP_BONES.length)];
    const loc = new THREE.Vector3((h1(i + cyc * 3.1) - 0.5) * 0.2, (bone === "head" ? 0.2 : 0.1) + h1(i * 5 + cyc) * 0.12, (h1(i * 9 + cyc * 1.3) - 0.5) * 0.2);
    const p = loc.applyMatrix4(M[bone]);
    const out = new THREE.Vector3(h1(i * 2 + cyc) - 0.5, 0, h1(i * 4 + cyc) - 0.5).multiplyScalar(0.5 * a);
    o.position.set(p.x + out.x, p.y + 0.05 + 0.85 * Math.pow(a, 0.8), p.z + out.z);
    const sz = 0.1 + 0.42 * Math.pow(a, 0.7);
    o.scale.set(sz, sz * 1.5, 1);
    const mat = o.material as THREE.SpriteMaterial;
    mat.color.copy(cA).lerp(cB, a).multiplyScalar(0.9);
    mat.opacity = amount * Math.min(1, a * 6) * Math.pow(1 - a, 1.4) * 0.75;
    mat.rotation = h1(i + cyc * 2) * 6.28 + a;
    o.visible = mat.opacity > 0.004;
  });
  return <primitive object={kit.grp} dispose={null} />;
};

// ---------------------------------------------------------------- frosty breath (v1 shots45_fx)
const PUFF_N = 9;
export type Puff = { f0: number; dur?: number; amount?: number };
export const BreathPuffs: React.FC<{ f: number; puffs: Puff[]; mouth: (f: number) => { pos: THREE.Vector3; dir: THREE.Vector3 } }> = ({ f, puffs, mouth }) => {
  const kit = useMemo(() => {
    const tex = puffTex(), grp = new THREE.Group();
    const sprites = Array.from({ length: PUFF_N * 3 }, () => {
      const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false });
      const s = new THREE.Sprite(m); s.layers.set(NOINK); s.renderOrder = 5; s.visible = false; grp.add(s);
      return s;
    });
    return { sprites, grp };
  }, []);
  kit.sprites.forEach((s) => { s.visible = false; });
  const live = puffs.filter((p) => f >= p.f0 && f < p.f0 + (p.dur ?? 46)).slice(-3);
  const cN = untone("#dfe9ff");
  live.forEach((p, k) => {
    const dur = p.dur ?? 46, a = (f - p.f0) / dur, m0 = mouth(p.f0), mf = mouth(Math.min(f, p.f0 + 6));
    const base = mf.pos.clone().lerp(m0.pos, 0.5), dir = m0.dir.clone().add(new THREE.Vector3(0, 0.3, 0)).normalize();
    for (let i = 0; i < PUFF_N; i++) {
      const s = kit.sprites[k * PUFF_N + i];
      const h = (n: number) => h1(p.f0 * 13.1 + i * 7.7 + n * 3.3);
      const ai = clamp01(a * (1.1 + 0.25 * h(1)) - i * 0.035);
      if (ai <= 0 || ai >= 1) continue;
      const travel = 0.05 + 0.5 * (1 - Math.pow(1 - ai, 2.2)), spread = 0.06 + 0.26 * ai;
      const pos = base.clone().addScaledVector(dir, travel).add(new THREE.Vector3((h(2) - 0.5) * spread, 0.1 * ai + (h(3) - 0.5) * spread * 0.6, (h(4) - 0.5) * spread));
      const size = 0.07 + 0.36 * Math.pow(ai, 0.65) * (0.8 + 0.4 * h(5));
      s.visible = true; s.position.copy(pos); s.scale.set(size, size, 1);
      const mat = s.material as THREE.SpriteMaterial;
      mat.color.copy(cN).multiplyScalar(0.7); mat.opacity = (p.amount ?? 1) * Math.min(1, ai * 5) * Math.pow(1 - ai, 1.5) * 0.13; mat.rotation = h(6) * 6.28 + ai * 0.6;
    }
  });
  return <primitive object={kit.grp} dispose={null} />;
};

// ---------------------------------------------------------------- the sky's soft fill (no shadows)
/** the sky dome lights the shadow sides a little (a second directional light: the cast's print shading reads only the
 *  first, shadow-casting key, so this never changes the hero) */
export const SkyFill: React.FC<{ target: V3; color: string; intensity: number; az?: number; el?: number }> = ({ target, color, intensity, az = 300, el = 42 }) => {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  return <SoftFill from={[target[0] + Math.sin(a) * Math.cos(e) * 60, target[1] + Math.sin(e) * 60, target[2] - Math.cos(a) * Math.cos(e) * 60]} target={target} color={color} intensity={intensity} />;
};
// ---------------------------------------------------------------- a soft fill light (no shadows)
export const SoftFill: React.FC<{ from: V3; target: V3; color?: string; intensity: number }> = ({ from, target, color = "#ffe9d2", intensity }) => {
  const l = useMemo(() => { const d = new THREE.DirectionalLight(); d.castShadow = false; return d; }, []);
  l.color.set(color); l.intensity = intensity;
  l.position.set(...from); l.target.position.set(...target); l.target.updateMatrixWorld();
  return <><primitive object={l} dispose={null} /><primitive object={l.target} dispose={null} /></>;
};
