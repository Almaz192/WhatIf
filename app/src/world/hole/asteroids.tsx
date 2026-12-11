// What If 07 "Black Hole" v2: cratered asteroids (real 3D geometry, real shadows, a pure function of the seed and t).
//   <Asteroid seed size position rotation? spin? t? detail? tone? />     one rock. size = mean radius in metres; rotation in
//        degrees; spin = deg / s round its own axis (default 0); detail = mesh finishing: "hero" (close, default) | "mid" | "far"
//   <Asteroids t seed? layers? keep? tone? />     a stream of rocks in depth layers. Each layer = { n, min, max, size, pow?,
//        flow?, spin?, detail?, shadow?, roll?, core?, fade? }: n rocks inside the world box min..max, radii size[0]..size[1] (power law `pow`, default
//        2.6: many small, few big), drifting by flow (m / s; a rock leaving the box comes back on the other side, so make the
//        box larger than the picture), tumbling up to `spin` deg / s. roll = turns the whole box in the
//        picture (deg), core 0..1 = crowds the rocks toward the box's middle plane (a belt). fade 0..0.5 = rocks grow / shrink over this share of the box at its near and far end (no popping when they wrap along z). keep = [[x, y, z, radius], ...]: no rock enters these balls
//        (you, the ship, the camera's path). BELT = default near / middle / far layers for a camera at z ~ +6 looking along -z.
// Surface: big craters, lumps and flat breaks are in the mesh; small craters and grain are in the shader as a bent normal whose
// octaves fade out below ~2 pixels (no sparkle). Lit only by the scene's lights: use <GargLights>.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { memo, rng } from "../util";
import { noise3 } from "../rocks";

export type V3 = [number, number, number];
const D2R = Math.PI / 180;
export type RockDetail = "hero" | "mid" | "far";
const DET: Record<RockDetail, [number, number]> = { hero: [110, 46], mid: [34, 18], far: [12, 8] };   // [icosphere detail, craters]

/** a rock of mean radius ~1 */
export const asteroidGeo = (seed: number, detail: RockDetail = "hero") => memo(`garg-rock:${seed}:${detail}`, () => {
  const r = rng(seed * 7919 + 13), [det, nc] = DET[detail];
  const g0 = new THREE.IcosahedronGeometry(1, det); g0.deleteAttribute("normal"); g0.deleteAttribute("uv");
  const g = mergeVertices(g0, 1e-5), p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  const dirR = () => { const z = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - z * z); return new THREE.Vector3(s * Math.cos(a), z, s * Math.sin(a)); };
  const ax = [1.0 + 0.45 * r(), 0.72 + 0.22 * r(), 0.8 + 0.25 * r()], bend = 0.16 + 0.2 * r(), bd = dirR();
  const cuts = Array.from({ length: 5 }, () => ({ n: dirR(), d: 0.80 + 0.16 * r() }));
  const cr = Array.from({ length: 46 }, (_, i) => { const a = i < 3 ? 0.34 + 0.2 * r() : 0.055 + 0.20 * Math.pow(r(), 2.2); return { n: dirR(), a, k: a * (0.26 + 0.16 * r()) }; }).slice(0, nc);
  const s1 = seed * 3.17;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const x = v.x, y = v.y, z = v.z;
    let h = 1 + 0.20 * noise3(x * 1.2 + s1, y * 1.2, z * 1.2, seed) + 0.10 * noise3(x * 2.7, y * 2.7 + s1, z * 2.7, seed + 1) + 0.045 * noise3(x * 6.1, y * 6.1, z * 6.1 + s1, seed + 2) + 0.02 * noise3(x * 13, y * 13 + s1, z * 13, seed + 3);
    h *= 1 + bend * (v.dot(bd) * v.dot(bd) - 0.4);
    for (const c of cuts) { const d = v.dot(c.n) * h - c.d; if (d > 0) h -= d * 0.8 / Math.max(v.dot(c.n), 0.3); }
    for (const c of cr) {
      const q = Math.acos(Math.min(1, Math.max(-1, v.dot(c.n)))) / c.a;
      if (q > 2) continue;
      const bowl = q < 1 ? -(1 - q * q) * (1 - 0.25 * q * q) : 0, rim = Math.exp(-((q - 1.04) ** 2) / (q < 1.04 ? 0.018 : 0.10));
      h += c.k * (bowl * 0.95 + 0.30 * rim);
    }
    p.setXYZ(i, x * h * ax[0], y * h * ax[1], z * h * ax[2]);
  }
  g.computeVertexNormals(); g.computeBoundingSphere();
  return g;
});

const GLSL = /* glsl */ `
varying vec3 vRk; varying mat3 vRn; varying vec3 vTone;
float rkH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec4 rkN(vec3 x) {                       /* value noise with its gradient */
  vec3 p = floor(x), w = fract(x), u = w * w * w * (w * (w * 6.0 - 15.0) + 10.0), du = 30.0 * w * w * (w * (w - 2.0) + 1.0);
  float a = rkH(p), b = rkH(p + vec3(1,0,0)), c = rkH(p + vec3(0,1,0)), d = rkH(p + vec3(1,1,0)), e = rkH(p + vec3(0,0,1)), f = rkH(p + vec3(1,0,1)), g = rkH(p + vec3(0,1,1)), h = rkH(p + vec3(1,1,1));
  float k0 = a, k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + g, k6 = a - b - e + f, k7 = -a + b + c - d + e - f - g + h;
  return vec4(k0 + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
    du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y)); }
/* small bowls with a raised lip: xyz = slope, w = height */
vec4 rkC(vec3 x, float seed) {
  vec3 ip = floor(x), fp = fract(x); vec4 s = vec4(0.0);
  for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec3 o = vec3(float(i), float(j), float(k)), c = ip + o + seed;
    float a = rkH(c * 1.7 + 3.1); if (a > 0.36) continue;
    vec3 d = fp - o - vec3(rkH(c + 1.3), rkH(c + 7.7), rkH(c + 13.9)); float R = 0.16 + 0.42 * pow(a / 0.36, 2.5), l = length(d), q = l / R;
    if (q > 1.55) continue;
    float e = q < 1.0 ? 0.05 : 0.07, t = q - 1.0, lip = exp(-t * t / e);
    s.w += (q < 1.0 ? -(1.0 - q * q) * 0.8 : 0.0) * R + 0.28 * lip * R;
    s.xyz += d / max(l, 1e-4) * ((q < 1.0 ? 1.6 * q : 0.0) + 0.28 * lip * (-2.0 * t / e));
  }
  return s; }
`;
/** rock material; `tone` = base colour */
const rockMat = () => {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.96, metalness: 0, envMapIntensity: 0.35 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRk; varying mat3 vRn; varying vec3 vTone; uniform vec3 uTone;\n#ifdef USE_INSTANCING\nattribute vec3 aTone;\n#endif")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vRk = position; vTone = uTone; mat3 rkM = mat3(modelViewMatrix);
        #ifdef USE_INSTANCING
          rkM = rkM * mat3(instanceMatrix); vTone *= aTone.x; vRk = position + aTone.yzx * 0.0;
        #endif
        vRn = mat3(normalize(rkM[0]), normalize(rkM[1]), normalize(rkM[2]));`);
    s.uniforms.uTone = m.userData.uTone; s.uniforms.uBump = m.userData.uBump;
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uBump;\n${GLSL}\nfloat rkAO;`)
      .replace("#include <color_fragment>", `
        vec3 rkP = vRk; float rkF = max(length(dFdx(vRk)), length(dFdy(vRk))) * 2.0;
        vec3 rkG = vec3(0.0); float rkHt = 0.0, q = 2.6, a = 0.20;
        for (int i = 0; i < 11; i++) { float k = 1.0 - smoothstep(0.18, 0.5, q * rkF); if (k <= 0.0) break; vec4 n = rkN(rkP * q + float(i) * 5.7); rkG += n.yzw * a * k * 1.25; rkHt += (n.x - 0.5) * a * k * 1.3; q *= 2.07; a *= 0.90; }
        float cH = 0.0; float cq = 3.3;
        for (int i = 0; i < 4; i++) { float k = 1.0 - smoothstep(0.10, 0.30, cq * rkF); if (k <= 0.0) break; vec4 c = rkC(rkP * cq + float(i) * 3.3, float(i) * 19.0); rkG += c.xyz * k * 0.5; cH += c.w * k; cq *= 2.35; }
        vec4 big = rkN(rkP * 1.7 + 9.0), mid = rkN(rkP * 5.3 + 2.0);
        float alb = 0.66 + 0.5 * big.x + 0.34 * (mid.x - 0.5) + 0.95 * rkHt + 0.30 * cH;
        rkAO = clamp(1.0 + 0.9 * min(cH, 0.0) + 0.5 * rkHt, 0.25, 1.15);
        diffuseColor.rgb = vTone * mix(vec3(1.06, 0.97, 0.88), vec3(0.94, 1.0, 1.06), smoothstep(0.35, 0.7, mid.x)) * clamp(alb, 0.25, 1.6);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 gv = vRn * rkG; gv -= normal * dot(gv, normal); normal = normalize(normal - gv * uBump); }`)
      .replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse *= rkAO; reflectedLight.directDiffuse *= mix(1.0, rkAO, 0.35);");
  };
  m.userData = { uTone: { value: new THREE.Color() }, uBump: { value: 0.5 } };
  m.customProgramCacheKey = () => "garg-rock5";
  return m;
};
const TONE = "#918d88";

export type AsteroidProps = { seed?: number; size?: number; position?: V3; rotation?: V3; spin?: number; t?: number; detail?: RockDetail; tone?: string; bump?: number; shadow?: boolean };
export const Asteroid: React.FC<AsteroidProps> = ({ seed = 1, size = 1, position = [0, 0, 0], rotation = [0, 0, 0], spin = 0, t = 0, detail = "hero", tone = TONE, bump = 0.5, shadow = true }) => {
  const m = useMemo(rockMat, []);
  useEffect(() => () => m.dispose(), [m]);
  m.userData.uTone.value.set(tone); m.userData.uBump.value = bump;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rotation[0] * D2R, rotation[1] * D2R, rotation[2] * D2R, "YXZ"));
  if (spin) { const r = rng(seed + 5); q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(r() - 0.5, r() + 0.2, r() - 0.5).normalize(), spin * t * D2R)); }
  return <mesh geometry={asteroidGeo(seed, detail)} material={m} position={position} quaternion={q} scale={size} castShadow={shadow} receiveShadow={shadow} />;
};

export type RockLayer = { n: number; min: V3; max: V3; size: [number, number]; pow?: number; flow?: V3; spin?: number; detail?: RockDetail; shadow?: boolean; roll?: number; core?: number; fade?: number };
/** default stream for a camera near z = +6 looking along -z: near (passing rocks), middle, far */
export const BELT: RockLayer[] = [
  { n: 14, min: [-7, -8, -10], max: [7, 8, 1], size: [0.05, 0.3], flow: [0.25, 0.06, 0.1], spin: 24, detail: "mid", shadow: true },
  { n: 70, min: [-34, -40, -90], max: [34, 40, -12], size: [0.18, 2.4], flow: [0.5, 0.1, 0.2], spin: 12, detail: "mid" },
  { n: 420, min: [-170, -190, -420], max: [170, 190, -95], size: [0.5, 7], flow: [1.0, 0.2, 0], spin: 6, detail: "far" },
];
const SHAPES = 6, Z = new THREE.Vector3(0, 0, 1);
type Rock = { p: V3; s: number; ax: THREE.Vector3; w: number; a0: number; q0: THREE.Quaternion; tone: number };
const Layer: React.FC<{ L: RockLayer; seed: number; t: number; keep: [number, number, number, number][]; mat: THREE.Material }> = ({ L, seed, t, keep, mat }) => {
  const rocks = useMemo(() => {
    const r = rng(seed * 131 + 7), e = 1 - (L.pow ?? 2.6), a = L.size[0] ** e, b = L.size[1] ** e;
    const sets: Rock[][] = Array.from({ length: SHAPES }, () => []);
    for (let i = 0; i < L.n; i++) sets[i % SHAPES].push({
      p: [r(), r(), r()], s: (a + (b - a) * r()) ** (1 / e), ax: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), w: (L.spin ?? 10) * (0.35 + 0.65 * r()) * (r() < 0.5 ? -1 : 1), a0: r() * 360,
      q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6.28, r() * 6.28, r() * 6.28)), tone: 0.7 + 0.6 * r(),
    });
    return sets;
  }, [L.n, L.size[0], L.size[1], L.pow, L.spin, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const meshes = useMemo(() => rocks.map((set, k) => {
    const g = asteroidGeo(101 + k, L.detail ?? "mid").clone();
    const tone = new Float32Array(set.length * 3); set.forEach((r, i) => { tone[i * 3] = r.tone; });
    g.setAttribute("aTone", new THREE.InstancedBufferAttribute(tone, 3));
    const im = new THREE.InstancedMesh(g, mat, Math.max(1, set.length)); im.frustumCulled = false; im.count = set.length;
    return im;
  }), [rocks, L.detail, mat]);
  useEffect(() => () => meshes.forEach((m) => { m.geometry.dispose(); m.dispose(); }), [meshes]);
  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4(), c = new THREE.Vector3(), fl = L.flow ?? [0, 0, 0];
  rocks.forEach((set, k) => {
    const im = meshes[k]; im.castShadow = im.receiveShadow = !!L.shadow;
    set.forEach((r, i) => {
      let grow = 1;
      const at = [0, 1, 2].map((j) => {
        const w = L.max[j] - L.min[j], u0 = r.p[j] * 2 - 1, u1 = j === 1 && L.core ? Math.sign(u0) * Math.abs(u0) ** (1 + 2 * L.core) : u0, u = (u1 + 1) / 2 + (fl[j] * t) / w;
        const v = u - Math.floor(u);
        if (j === 2 && L.fade) { const e = Math.min(1, Math.min(v, 1 - v) / L.fade); grow = e * e * (3 - 2 * e); }
        return w * (v - 0.5);
      });
      P.set(at[0], at[1], at[2]).applyAxisAngle(Z, (L.roll ?? 0) * D2R);
      P.x += (L.min[0] + L.max[0]) / 2; P.y += (L.min[1] + L.max[1]) / 2; P.z += (L.min[2] + L.max[2]) / 2;
      for (const [x, y, z, R] of keep) { c.set(x, y, z); const d = P.distanceTo(c), min = R + r.s * 1.5; if (d < min) P.sub(c).multiplyScalar(min / Math.max(d, 1e-3)).add(c); }
      Q.setFromAxisAngle(r.ax, (r.a0 + r.w * t) * D2R).multiply(r.q0);
      im.setMatrixAt(i, M.compose(P, Q, S.setScalar(r.s * Math.max(grow, 1e-4))));
    });
    im.instanceMatrix.needsUpdate = true;
  });
  return <>{meshes.map((m, i) => <primitive key={i} object={m} dispose={null} />)}</>;
};
export type AsteroidsProps = { t?: number; seed?: number; layers?: RockLayer[]; keep?: [number, number, number, number][]; tone?: string; bump?: number };
export const Asteroids: React.FC<AsteroidsProps> = ({ t = 0, seed = 3, layers = BELT, keep = [], tone = TONE, bump = 0.5 }) => {
  const m = useMemo(rockMat, []);
  useEffect(() => () => m.dispose(), [m]);
  m.userData.uTone.value.set(tone); m.userData.uBump.value = bump;
  return <>{layers.map((L, i) => <Layer key={i} L={L} seed={seed + i * 17} t={t} keep={keep} mat={m} />)}</>;
};
