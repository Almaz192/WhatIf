// Segment 2-3 (owner: shots23): the DEW set - morning on the lawn after the rain. The dew leaf (world/grass.tsx DEW
// shape) rebuilt for close-ups (areoles, veins, wet clear-coat, the drop's caustic; adapted from the frozen v1 edit),
// the big ray-traced dew drop (bigger than him: radius DR) with its deformations - reaching for his hand, the "gum"
// bridge, the wobble when it snaps, swallowing his foot - a little drop with an ant that pulls its antenna out, the
// blade he grabs, a bee and a ladybug in the background.
// Render-safety: geometry / uniforms are written during render; materials are created in useMemo.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useStage } from "../../engine/context";
import { untone } from "../../engine/tone";
import { DEW, leafPoint, bladeGeo, grassMaterial, setLeafLight, Lawn } from "../../world/grass";
import { GRASS_KEEP } from "../../world/zones";
import { MacroLights } from "../../world/lights";
import { Ground } from "../../world/ground";
import { Grit } from "../../world/rocks";
import { setThermal, worldPatch } from "../../world/thermal";
import { yardHeight } from "../../world/terrain";
import { ZONES } from "../../world/scale";
import { clamp, instanced, jitter, mat4, memo, mesh, NOISE_GLSL, noInk, rng, setClock, setWet, useCamRange, V3 } from "../../world/util";
import { Bee, Ladybug } from "../../cast";
import { pathAt } from "../../cast/bug";
import { BgCapture, DROP_LAYER, dropMaterial, ENV_GREEN, setDropLight, setDropShape } from "./shots23_drop";
import { B, CAM_D, DB, DC, DR, GRAB_BLADE, KF, KL, MORNING, ANT_DROP, ANT_DROP_R, ANT_POS, UP, mixV, dl } from "./shots23_plan";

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

// ================================================================ the leaf
const leafRoot = (): V3 => { const x = DEW.leafAt[0], z = DEW.leafAt[2]; return [x, yardHeight(x, z) + 0.12, z]; };
function leafGeo() {
  return memo("s23v2-dewleaf", () => {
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
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, bb = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, c, bb, bb, c, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  });
}
type LeafU = { uSunView: THREE.IUniform<THREE.Vector3>; uSunCol: THREE.IUniform<THREE.Color>; uTrans: THREE.IUniform<number>; uDC: THREE.IUniform<THREE.Vector3>; uDR: THREE.IUniform<THREE.Vector3>; uSunW: THREE.IUniform<THREE.Vector3> };
function leafMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.48, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.35, clearcoat: 0.85, clearcoatRoughness: 0.16 });
  const U: LeafU = { uSunView: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uTrans: { value: 1 }, uDC: { value: new THREE.Vector3() }, uDR: { value: new THREE.Vector3(1, 0.9, 1) }, uSunW: { value: new THREE.Vector3(0, 1, 0) } };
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
        vec2 P = vLP;
        float ax = abs(P.x);
        float mid = 1.0 - smoothstep(0.05, 0.16, ax);
        float sec = abs(fract((P.y - ax * 0.85 - 0.25 * ax * ax / 4.0) / 1.55) - 0.5);
        float secV = (1.0 - smoothstep(0.012, 0.05, sec * 1.55)) * smoothstep(0.12, 0.3, ax) * (1.0 - smoothstep(0.82, 0.96, side));
        vec2 Pw = P + 0.18 * vec2(wiNoise(P * 1.3 + 7.0), wiNoise(P * 1.3 + 2.0));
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
        col = mix(col, ${C("#8a8f2e")}, smoothstep(0.86, 0.995, side) * 0.55);
        col = mix(col, col * 0.75, smoothstep(0.5, 1.0, mot) * 0.4);
        diffuseColor.rgb *= col;
        float s23H = pillow * 0.7 + mid * 0.8 + secV * 0.5 + vein3 * 0.18 + vein4 * 0.08 - 0.12 * spec;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        normal = s23Bump(normal, s23H, 0.012);`)
      .replace("#include <clearcoat_normal_fragment_maps>", `#include <clearcoat_normal_fragment_maps>
        clearcoatNormal = normalize(mix(clearcoatNormal, normal, 0.85));`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        {
          vec3 o = vWP - uDC, L = normalize(uSunW);
          vec3 q = o / uDR, d = L / uDR;
          float a = dot(d, d), b = dot(q, d);
          float tc = -b / a;
          float rho = sqrt(max(dot(q, q) - b * b / a, 0.0));
          float zf = clamp(max(tc, 0.0) / (2.0 * uDR.x), 0.0, 0.85), sc = 1.0 - zf;
          float r0 = rho / sc;
          float lens = 0.85 / (sc * sc) * (1.0 - smoothstep(0.72, 0.86, r0)) + 3.2 / (sc * sc) * exp(-pow((r0 - 0.84) / 0.045, 2.0)) + 0.12;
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
  m.customProgramCacheKey = () => "s23v2-dewleaf";
  return m;
}

// ================================================================ a deformable ray-traced drop
export type Pull = { at: V3; amount: number; spread?: number; max?: number };
type DropSpec = { c: V3; R: number; pulls: Pull[]; wobble: number; flat?: number; bg?: number };
/** sessile drop shape + pulls (a tongue of water reaching toward a point) + wobble, written into the geometry */
function shapeDrop(g: THREE.BufferGeometry, base: Float32Array, s: DropSpec) {
  const P = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3(), n = new THREE.Vector3(), tmp = new THREE.Vector3(), perp = new THREE.Vector3();
  const pulls = s.pulls.filter((p) => p.amount > 0.001).map((p) => {
    const pd = new THREE.Vector3((p.at[0] - s.c[0]) / s.R, (p.at[1] - s.c[1]) / s.R, (p.at[2] - s.c[2]) / s.R);
    const pl = pd.length(); pd.normalize();
    const rs = 1 / Math.sqrt(pd.x * pd.x + (pd.y / 0.9) ** 2 + pd.z * pd.z);
    return { pd, reach: Math.min(p.max ?? 0.42, Math.max(0, pl - rs)) * clamp(p.amount), spread: p.spread ?? 0.22 };
  });
  const wob = s.wobble, fl = s.flat ?? -0.62;
  for (let i = 0; i < P.count; i++) {
    n.set(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]);
    v.copy(n);
    v.y *= 0.9 * (1 + wob); v.x *= 1 - wob * 0.5; v.z *= 1 - wob * 0.5;
    if (v.y < fl) v.y = fl - (v.y - fl) * 0.04;
    for (const p of pulls) {
      if (p.reach <= 0) continue;
      const ang = Math.acos(clamp(n.dot(p.pd), -1, 1)), w = Math.exp(-((ang / p.spread) ** 2));
      const along = v.dot(p.pd);
      tmp.copy(p.pd).multiplyScalar(along); perp.copy(v).sub(tmp);
      v.copy(tmp).addScaledVector(p.pd, Math.pow(w, 1.6) * p.reach).add(perp.multiplyScalar(1 - Math.pow(w, 0.7) * 0.6 * Math.min(1, p.reach * 3)));
    }
    P.setXYZ(i, v.x, v.y, v.z);
  }
  P.needsUpdate = true;
  g.computeVertexNormals();
}
const DeformDrop: React.FC<{ spec: DropSpec; mat: THREE.Material; seg?: number; speck?: boolean }> = ({ spec, mat, seg = 128, speck }) => {
  const o = useMemo(() => {
    const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75));
    const base = Float32Array.from(g.attributes.position.array as Float32Array);
    const me = new THREE.Mesh(g, mat); me.castShadow = false; me.receiveShadow = false; me.frustumCulled = false; me.layers.set(DROP_LAYER);
    return { g, base, me };
  }, [mat, seg]);
  shapeDrop(o.g, o.base, spec);
  const { c, R, wobble: wb } = spec;
  o.me.position.set(...c); o.me.scale.setScalar(R);
  setDropShape(mat, c, [R * (1 - wb * 0.5), R * 0.9 * (1 + wb), R * (1 - wb * 0.5)], { speck: speck ? [c[0] + 0.24 * R, c[1] + 0.02 * R, c[2] - 0.18 * R, 0.06 * R] : undefined, bg: spec.bg, envMix: 0.32, glint: 1 });
  return <primitive object={o.me} dispose={null} />;
};

// ================================================================ the gum bridge between the drop and his hand
const bridgeMat = () => new THREE.MeshPhysicalMaterial({ color: "#d8f0ff", roughness: 0.03, transmission: 0.92, thickness: 0.12, ior: 1.33, clearcoat: 1, clearcoatRoughness: 0.02, attenuationColor: new THREE.Color("#9fd4f4"), attenuationDistance: 0.4, specularIntensity: 1 });
const Bridge: React.FC<{ a: V3; b: V3; ra: number; rb: number; thin: number }> = ({ a, b, ra, rb, thin }) => {
  const o = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 28, 24, true);
    const base = Float32Array.from(g.attributes.position.array as Float32Array);
    const me = new THREE.Mesh(g, bridgeMat()); me.frustumCulled = false; me.castShadow = false; me.receiveShadow = false; noInk(me);
    return { g, base, me };
  }, []);
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), L = d.length();
  const P = o.g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) {
    const x = o.base[i * 3], y = o.base[i * 3 + 1], z = o.base[i * 3 + 2], s = y + 0.5;      // 0 at the drop, 1 at the hand
    const r = (ra * (1 - s) + rb * s) * (1 - thin * Math.pow(Math.sin(Math.PI * s), 0.8)) + 0.004;
    P.setXYZ(i, x * r, (s - 0.5) * L, z * r);
  }
  P.needsUpdate = true; o.g.computeVertexNormals();
  o.me.position.copy(A).addScaledVector(d, 0.5);
  o.me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  o.me.visible = L > 0.02;
  return <primitive object={o.me} dispose={null} />;
};

// ================================================================ single blades (the one he grabs, a few around)
const Blades: React.FC<{ spots: { at: V3; v: [number, number, number, number]; yaw: number; s?: number }[]; mood: typeof MORNING }> = ({ spots, mood }) => {
  const { camera } = useThree();
  const o = useMemo(() => {
    const mat = grassMaterial({ key: "s23v2-blades", sway: 0.25 });
    const grp = new THREE.Group();
    spots.forEach((sp, i) => {
      const me = mesh(bladeGeo(sp.v[0], sp.v[1], sp.v[2], sp.v[3], 300 + i), mat);
      me.position.set(sp.at[0], sp.at[1] - 0.25, sp.at[2]); me.rotation.set(0, sp.yaw, 0); me.scale.setScalar(sp.s ?? 1);
      grp.add(me);
    });
    return { grp: noInk(grp), mat };
  }, [JSON.stringify(spots)]); // eslint-disable-line react-hooks/exhaustive-deps
  setLeafLight(o.mat, mood, camera, 1.0);
  return <primitive object={o.grp} dispose={null} />;
};

// ================================================================ <DewSet>: the zone root of the dew shot
const GRIT_KEEP: [number, number, number][] = (() => { const L = leafPoint(0, 8); return [[L[0], L[2], 9.5]]; })();
/** lawn clearings: the leaf, the camera path, the hero's walk */
const LAWN_KEEP: [number, number, number][] = (() => {
  const out: [number, number, number][] = [...GRASS_KEEP()];
  for (let f = B.s3; f < B.end; f += 4) { const p = CAM_D.at(f).pos; out.push([p[0], p[2], 2.2]); }
  return out;
})();
export type DewState = { hand: V3; blob: number; foot: V3; drop: { pull: number; pullAt: V3; wobble: number; footIn: number; footAt: V3 }; bridge: number };
export const DewSet: React.FC<{ target: V3; s: DewState; hide: React.RefObject<THREE.Object3D | null>[] }> = ({ target, s, hide }) => {
  const st = useStage(), f = st.f;
  const { camera } = useThree();
  useCamRange(0.01, 60000);
  setClock(f, 0.1);
  setThermal(0);
  setWet(0.2);
  const m = MORNING;
  const c = ZONES.grass, mid: V3 = [(c[0] + ZONES.dew[0]) / 2, c[1], (c[2] + ZONES.dew[2]) / 2];
  const parts = useMemo(() => {
    const lm = leafMaterial();
    const leaf = new THREE.Mesh(leafGeo(), lm);
    leaf.position.set(...leafRoot()); leaf.rotation.set(0, DEW.yaw, 0);
    leaf.castShadow = true; leaf.receiveShadow = true; leaf.frustumCulled = false; noInk(leaf);
    const dm = dropMaterial(false, "dew-big"), am = dropMaterial(false, "dew-ant");
    // small beads on the leaf
    const r = rng(5), bm: THREE.Matrix4[] = [];
    for (let i = 0; i < 44; i++) {
      const z = 1.2 + r() * 13.5, hw = DEW.W * 0.44 * Math.sin(Math.PI * Math.pow(z / DEW.L, 0.8)), x = (r() * 2 - 1) * hw;
      if (Math.hypot(x - DEW.dropLocal[0], z - DEW.dropLocal[1]) < 3.0 || Math.hypot(x + 0.4, z - 4.6) < 1.6) continue;
      const rad = 0.05 + Math.pow(r(), 2.2) * 0.3, p = leafPoint(x, z);
      bm.push(mat4([p[0], p[1] + rad * 0.5, p[2]], [0, r() * 6, 0], [rad, rad * 0.74, rad]));
    }
    const bmat = dropMaterial(true, "dew-beads");
    const beads = instanced(new THREE.SphereGeometry(1, 28, 20), bmat, bm, undefined, [false, false]);
    beads.layers.set(DROP_LAYER);
    return { leaf, lm, dm, am, beads, bmat };
  }, []);
  // leaf light + caustic
  const LU = parts.lm.userData.leaf as LeafU;
  LU.uSunView.value.set(...m.sunDir).transformDirection(camera.matrixWorldInverse);
  LU.uSunCol.value.set(m.sunCol).multiplyScalar(m.sunI * 0.5);
  LU.uTrans.value = 0.8;
  LU.uDC.value.set(...DC); LU.uDR.value.set(DR, DR * 0.9, DR); LU.uSunW.value.set(...m.sunDir).normalize();
  setDropLight(parts.dm, m, ENV_GREEN); setDropLight(parts.am, m, ENV_GREEN); setDropLight(parts.bmat, m, ENV_GREEN);
  // the big drop: reaches for his hand, swallows his foot, wobbles
  const big: DropSpec = { c: DC, R: DR, wobble: s.drop.wobble, bg: 3.5, pulls: [
    { at: s.drop.pullAt, amount: s.drop.pull, max: 0.5, spread: 0.24 },
    { at: s.drop.footAt, amount: s.drop.footIn, max: 0.3, spread: 0.34 },
  ] };
  // the gum bridge: from the drop's tongue to the blob on his hand
  const toHand = new THREE.Vector3(s.hand[0] - DC[0], s.hand[1] - DC[1], s.hand[2] - DC[2]).normalize();
  const tongue: V3 = [DC[0] + toHand.x * DR * 1.2, DC[1] + toHand.y * DR * 0.9 * 1.2, DC[2] + toHand.z * DR * 1.2];
  // the ant's little drop: the antenna stuck in it, pulled out
  const ant = antState(f);
  void ANT_DROP_R;
  return (
    <>
      <MacroLights mood={m} target={target} shadowSize={20} />
      <Ground kind="lawn" center={mid} />
      <Lawn mood={m} center={mid} radius={110} keep={LAWN_KEEP} dew={0.4} />
      <Grit center={mid} radius={60} count={1600} kind="soil" seed={29} sizes={[0.05, 0.9]} power={2.6} crackBoost={0} keep={GRIT_KEEP} />
      <primitive object={parts.leaf} dispose={null} />
      <DeformDrop spec={big} mat={parts.dm} />
      <primitive object={parts.beads} dispose={null} />
      {s.bridge > 0 ? <Bridge a={tongue} b={s.hand} ra={0.16 * s.bridge + 0.05} rb={0.055} thin={0.55 + 0.4 * (1 - s.bridge)} /> : null}
      <Blades mood={m} spots={[
        { at: GRAB_BLADE, v: [38, 0.55, 0.3, 0.4], yaw: Math.atan2(KF[0], KF[2]) + 1.6 },
        { at: grnd(addv(addv(GRAB_BLADE, KL, 1.2), KF, -1.5)), v: [46, 1.35, 0.5, -0.6], yaw: 1.1 },
        { at: grnd(addv(addv(GRAB_BLADE, KL, 0.4), KF, -2.6)), v: [34, 1.15, 0.6, 0.8], yaw: 2.6 },
      ]} />
      <BackLife f={f} />
      <BgCapture mats={[parts.dm, parts.am, parts.bmat]} hide={hide} />
    </>
  );
};
const addv = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const grnd = (p: V3): V3 => [p[0], yardHeight(p[0], p[2]), p[2]];

// ================================================================ the ant at the little drop
const ANT0 = B.water3 - 6, ANT1 = B.glue + 2;          // antenna stuck .. pulled free
function antState(f: number) {
  const toDrop = new THREE.Vector3(ANT_DROP[0] - ANT_POS[0], 0, ANT_DROP[2] - ANT_POS[2]).normalize();
  const yaw = (Math.atan2(toDrop.x, toDrop.z) * 180) / Math.PI;
  // it leans back (backs off a little) while the antenna is stuck, then frees it with a jerk
  const back = 0.25 * clamp((f - ANT0) / (ANT1 - ANT0)) + 0.25 * clamp((f - ANT1) / 4);
  const pos: V3 = [ANT_POS[0] - toDrop.x * back, ANT_POS[1], ANT_POS[2] - toDrop.z * back];
  const stuck = f < ANT1 ? clamp((f - ANT0 + 14) / 14) : 0;
  const head = new THREE.Vector3(pos[0], pos[1] + 0.6, pos[2]).addScaledVector(toDrop, 0.6);
  const dropSurf = new THREE.Vector3(...ANT_DROP).addScaledVector(toDrop, -ANT_DROP_R * 0.85);
  const tip = head.clone().lerp(dropSurf, f < ANT1 ? 0.92 : 0.6);
  if (f >= ANT1) tip.y += 0.12 * Math.sin((f - ANT1) * 1.3) * Math.exp(-(f - ANT1) / 10);
  const dir = tip.clone().sub(new THREE.Vector3(...ANT_DROP)).normalize();
  const wobble = f > ANT1 ? 0.08 * Math.exp(-(f - ANT1) / 9) * Math.sin((f - ANT1) * 1.0) : 0;
  return {
    pos, yaw, speed: f > ANT0 && f < ANT1 + 6 ? -0.2 : 0, stuck, tip: tip.toArray() as V3, dir: dir.toArray() as V3, wobble,
    bridge: f > ANT1 - 10 && f < ANT1 ? 1 - (f - (ANT1 - 10)) / 10 : 0,
    sniff: f < ANT1 + 2 ? (dropSurf.toArray() as V3) : undefined, ant: f < ANT1 ? 0.3 : 1.4,
  };
}

// ================================================================ background life: a bee crossing, a ladybug on a blade
const BackLife: React.FC<{ f: number }> = ({ f }) => {
  const beeP: V3[] = [dl(-7, -15, 4.5), dl(1, -12.5, 4.0), dl(9, -15, 4.8)];
  const bs = (f - (B.dew - 12)) * 0.34, bp = pathAt(beeP.map((p) => [p[0], p[1] + 0.6 * Math.sin(f * 0.21), p[2]] as V3), bs);
  const lbPath: V3[] = [dl(7.5, -12, 0), dl(5.5, -11, 0)];
  const lb = pathAt(lbPath, clamp((f - B.s3) * 0.03, 0, 3.2));
  return (
    <>
      {bs > -2 && bs < 22 ? <Bee position={[bp.p.x, bp.p.y, bp.p.z]} rotationY={bp.yaw} t={f / 30} /> : null}
      <Ladybug position={[lb.p.x, lb.p.y, lb.p.z]} rotationY={lb.yaw} t={f / 30} speed={0.9} />
    </>
  );
};
export { UP, mixV, untone, jitter };
