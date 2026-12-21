// READY (agent A) - What If 15 "Stop Time": THE RAINY STREET (shots 22, 25b, 27..31). The town's main street (world/ten/town.tsx: runs along x, road z -5..5 at y = -0.15,
// sidewalks at y = 0 for |z| 5.25..9, shop fronts at z = +-9, lamps at x = -42, -28, -14, 0, 14, 28, 42 / z = +-5.65) on a grey day: overcast light, a wet road with puddles
// that mirror the sky, black cars, rain. RAIN LIVES IN WORLD TIME: while time runs it falls (streaks), while it stands thousands of big round beads hang in the air
// (time.ts fz / wf decide by themselves from the VIDEO frame `f`; force it with `still` 0..1).
//   <RainStreet target={[0, 1, 0]} f={f} />                                    light aimed at `target`, beads fill `area` (default: target +-15 m along x, the whole street, up to 6 m)
//   rain 0..1                 how much rain (0 = dry air, still wet road)        cars   list of [kind, x, z, yaw] (default BLACK_CARS; pass [] and add your own <Car color={BLACK} />)
//   tunnel={(p) => boolean}   beads for which it says true are not there.        Better: tunnel={runTunnel([x0, z], [x1, z])}: a clean person-sized corridor along a line, the beads he hit sit on its walls
//   lane={[{ eye, p, r }]}    keeps the line from the lens to a face free of beads (r = radius at the face, m)     near = no bead closer to the lens than this (default 1.1 m)
//   base={false}              only light + rain + cars without the town (e.g. behind a window: use <RainBeads> / <Rain> alone)
// <Umbrella m={matrix} color open /> = a black umbrella (origin = the grip in the fist, +y up the shaft).   ROAD = -0.15 (feet height on the road: position [x, ROAD, z], ground={ROAD}).
// Example camera (his run toward the lens): pos [4.5, 1.35, 0.35] look [0, 1.05, 0] fov 46.   From above over the cars: pos [16, 5.2, 4.2] look [-4, 0.6, -0.5] fov 44.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../engine/context";
import { HDRI, usePBR } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { LookRig } from "../../engine/rig";
import { UNTONE_GLSL } from "../../engine/tone";
import { SKY_HDRI } from "../lights";
import { Car, CarKind } from "../last/cars";
import { Sky, SKY, SkyState, sunAt } from "../last/sky";
import { Rain } from "../luck/rainA";
import { MainStreet } from "../ten/town";
import { TOWN } from "../ten/townLayout";
import { memo, NOISE_GLSL, rng } from "../util";
import { Toon, mtx } from "../vault/props";
import { rbox } from "../../cast/toon";
import { fz, wf } from "../../videos/stoptime/time";

export type V3 = [number, number, number];
export const ROAD = TOWN.road, BLACK = "#1f2124";
/** nose along the street; the sidewalks stay free */
export const BLACK_CARS: [CarKind, number, number, number][] = [
  ["sedan", -34, -3.85, 1], ["van", -25.5, -3.85, 1], ["sedan", -17.2, -3.85, 1], ["sedan", -7.2, -3.85, 1], ["van", 6.6, -3.85, 1], ["sedan", 17, -3.85, 1], ["sedan", 26, -3.85, 1],
  ["sedan", -30, 3.85, -1], ["sedan", -20.5, 3.85, -1], ["van", -11, 3.85, -1], ["sedan", -2.6, 3.85, -1], ["sedan", 9.6, 3.85, -1], ["van", 20.5, 3.85, -1], ["sedan", 32, 3.85, -1],
];
const GREY: SkyState = { ...SKY.noon, zenith: "#8d99a8", horizon: "#c3cbd3", ground: "#8a8f95", sunDir: sunAt(70, 60), sunCol: "#e8eef4", sunGlow: 0.05, disc: 0, clouds: 0 };

// ---------------------------------------------------------------- the tunnel
export type Tunnel = { a: [number, number]; b: [number, number]; w: number; h: number };
/** the clean corridor a person leaves from (x, z) to (x, z): w = half width at the shoulders */
export const runTunnel = (a: [number, number], b: [number, number], w = 0.68, h = 2.0): Tunnel => ({ a, b, w, h });
type TunnelProp = ((p: V3) => boolean) | Tunnel | Tunnel[];
/** where a bead goes: null = gone, or its new place on the wall of the corridor */
const push = (p: V3, t: Tunnel, r: number): V3 | null | undefined => {
  const dx = t.b[0] - t.a[0], dz = t.b[1] - t.a[1], L = Math.hypot(dx, dz) || 1e-6, ux = dx / L, uz = dz / L, qx = p[0] - t.a[0], qz = p[2] - t.a[1];
  const s = qx * ux + qz * uz, e = -qx * uz + qz * ux, y = p[1] - ROAD, over = s < 0 ? -s : s > L ? s - L : 0;
  // the cross-section: a box to the shoulders with a round top
  const top = t.h - t.w, ry = y > top ? y - top : 0, d = Math.hypot(e, ry, over * 1.15);
  if (d >= t.w) return undefined;                 // outside
  if (r > 0.85 || d < 1e-3) return null;          // knocked down
  const k = (t.w + 0.05 * r) / d; return [t.a[0] + ux * s - uz * e * k, ROAD + (ry ? top + ry * k : y), t.a[1] + uz * s + ux * e * k];
};

// ---------------------------------------------------------------- hanging beads
const beadMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, fog: true,
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uAmt: { value: 1 }, uNear: { value: 1.1 }, uMin: { value: 2.1 } }]),
  vertexShader: /* glsl */ `
    #include <fog_pars_vertex>
    attribute vec4 aP; attribute float aR; uniform float uNear, uMin; varying vec2 vQ; varying float vA; varying float vPx;
    void main() {
      vec4 mvPosition = viewMatrix * vec4(aP.xyz, 1.0); float dz = -mvPosition.z;
      float k = projectionMatrix[1][1] * 960.0 / max(dz, 0.05), px = aP.w * k, P = max(px, uMin);
      vQ = position.xy * 1.35; vPx = P;
      vec4 c = projectionMatrix * mvPosition;
      c.xy += position.xy * vec2(P * 1.35 / 540.0, P * 1.35 / 960.0) * c.w;
      gl_Position = dz < uNear || aP.w <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : c;
      vA = min(1.0, 0.2 + 0.8 * px / uMin) * smoothstep(uNear, uNear + 0.5, dz) * (1.0 - 0.75 * smoothstep(12.0, 24.0, dz)) * aR;
      #include <fog_vertex>
    }`,
  fragmentShader: /* glsl */ `
    #include <fog_pars_fragment>
    uniform float uAmt; varying vec2 vQ; varying float vA; varying float vPx; ${UNTONE_GLSL}
    void main() {
      // a drop: round below, a small point on top
      vec2 q = vQ; q.y += 0.1; float w = q.y > 0.0 ? 1.0 - 0.42 * smoothstep(0.0, 1.15, q.y) : 1.0; float d = length(vec2(q.x / w, q.y > 0.0 ? q.y * 0.84 : q.y));
      float aa = 1.4 / vPx, a = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, d);
      if (a < 0.01) discard;
      float big = smoothstep(3.0, 7.0, vPx);
      vec3 body = mix(vec3(0.60, 0.76, 0.90), vec3(0.90, 0.97, 1.0), smoothstep(0.5, -0.75, q.y + 0.35 * q.x));   // light gathers at the bottom, like in a lens
      float rim = smoothstep(0.62, 0.98, d);
      vec3 col = mix(mix(vec3(0.86, 0.94, 1.0), body, big), vec3(0.13, 0.25, 0.42), rim * mix(0.35, 0.85, big));
      float hi = 1.0 - smoothstep(0.17, 0.27, length((q - vec2(-0.32, 0.26)) * vec2(1.0, 0.8)));
      col = mix(col, vec3(1.0), hi * big);
      gl_FragColor = vec4(untoneNeutral(pow(col, vec3(2.2))), a * vA * uAmt * mix(0.9, mix(0.78, 0.98, rim), big));
      #include <fog_fragment>
    }`,
});
export type BeadsProps = { area: { x: [number, number]; y: [number, number]; z: [number, number] }; density?: number; amount?: number; size?: number; tunnel?: TunnelProp; lane?: { eye: V3; p: V3; r: number }[]; near?: number; seed?: number };
/** thousands of drops hanging in the air of a world box (never moving) */
export const RainBeads: React.FC<BeadsProps> = ({ area, density = 6, amount = 1, size = 1, tunnel, lane = [], near = 1.1, seed = 5 }) => {
  const vol = (area.x[1] - area.x[0]) * (area.y[1] - area.y[0]) * (area.z[1] - area.z[0]), n = Math.min(60000, Math.round(vol * density));
  const o = useMemo(() => {
    const r = rng(seed), base = new Float32Array(n * 5);
    for (let i = 0; i < n; i++) { base[i * 5] = area.x[0] + r() * (area.x[1] - area.x[0]); base[i * 5 + 1] = area.y[0] + r() * (area.y[1] - area.y[0]); base[i * 5 + 2] = area.z[0] + r() * (area.z[1] - area.z[0]); base[i * 5 + 3] = 0.011 + 0.013 * r() ** 1.6; base[i * 5 + 4] = r(); }
    const g = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    const aP = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), aR = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); aP.setUsage(THREE.DynamicDrawUsage); g.setAttribute("aP", aP); g.setAttribute("aR", aR); g.instanceCount = n;
    const m = new THREE.Mesh(g, beadMat()); m.frustumCulled = false; m.renderOrder = 20; m.layers.set(NOINK); return { m, base, aP, aR };
  }, [n, seed, area.x[0], area.x[1], area.y[0], area.y[1], area.z[0], area.z[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const P = o.aP.array as Float32Array, A = o.aR.array as Float32Array, ts: Tunnel[] = !tunnel || typeof tunnel === "function" ? [] : Array.isArray(tunnel) ? tunnel : [tunnel], fn = typeof tunnel === "function" ? tunnel : null;
  const L = lane.map((l) => { const d = new THREE.Vector3(...l.p).sub(new THREE.Vector3(...l.eye)), len = d.length(); d.normalize(); return { ...l, d, len }; });
  for (let i = 0; i < n; i++) {
    let wall = false, q: V3 | null = [o.base[i * 5], o.base[i * 5 + 1], o.base[i * 5 + 2]]; const u = o.base[i * 5 + 4];
    if (fn && fn(q)) q = null;
    for (const t of ts) { if (!q) break; const k = push(q, t, u); if (k !== undefined) { q = k; wall = true; } }
    if (q) for (const l of L) { const x = q[0] - l.eye[0], y = q[1] - l.eye[1], z = q[2] - l.eye[2], s = x * l.d.x + y * l.d.y + z * l.d.z; if (s > 0 && s < l.len + 0.1 && Math.hypot(x - l.d.x * s, y - l.d.y * s, z - l.d.z * s) < l.r * (0.12 + 0.88 * (s / l.len))) { q = null; break; } }
    if (q) { P[i * 4] = q[0]; P[i * 4 + 1] = q[1]; P[i * 4 + 2] = q[2]; P[i * 4 + 3] = o.base[i * 5 + 3] * size * (wall ? 1.45 : 1); A[i] = 1; } else P[i * 4 + 3] = 0;
  }
  o.aP.needsUpdate = true; o.aR.needsUpdate = true;
  const U = (o.m.material as THREE.ShaderMaterial).uniforms; U.uAmt.value = amount; U.uNear.value = near; o.m.visible = amount > 0.01;
  return <primitive object={o.m} dispose={null} />;
};

// ---------------------------------------------------------------- the wet road: 9 mm above the dry one, puddles mirror the grey sky and the dark house fronts
const wetMat = (base: THREE.MeshStandardMaterial) => {
  const m = base.clone(); m.color.set("#8c9096"); m.roughness = 1; m.metalness = 0; m.polygonOffset = true; m.polygonOffsetFactor = 0; m.polygonOffsetUnits = -6;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vWP; ${NOISE_GLSL} ${UNTONE_GLSL}
      float pudM(vec2 p) { p *= vec2(0.55, 1.0); return smoothstep(0.13, 0.19, wiFbm(p * 0.8 + 2.7) * 0.85 + wiNoise(p * 2.6) * 0.15 + 0.10 * smoothstep(2.2, 4.6, abs(vWP.z))); }`)
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat pud = pudM(vWP.xz); diffuseColor.rgb *= mix(0.62, 0.36, pud);")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.42, 0.1, pud);")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(mix(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), pud * 0.96));")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        { vec3 V = normalize(cameraPosition - vWP); vec3 R = reflect(-V, vec3(0.0, 1.0, 0.0));
          float s = (R.z > 0.0 ? 9.0 - vWP.z : 9.0 + vWP.z) / max(abs(R.z), 1e-3), hy = R.y * s, hx = vWP.x + R.x * s;   // where the mirrored ray meets the row of shops
          float roof = 8.2 + 0.9 * wiNoise(vec2(floor(hx / 9.0) * 3.1, 1.3));
          float house = (1.0 - smoothstep(roof - 0.25, roof + 0.25, hy)) * (1.0 - smoothstep(55.0, 90.0, s));
          vec3 wall = mix(vec3(0.20, 0.21, 0.24), vec3(0.34, 0.33, 0.33), step(0.0, wiNoise(vec2(floor(hx / 9.0) + 0.5, 4.3))));
          vec3 refl = mix(vec3(0.70, 0.75, 0.80), wall, house);
          float fr = 0.05 + 0.95 * pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0);
          totalEmissiveRadiance += untoneNeutral(pow(refl, vec3(2.2))) * mix(0.36, 0.8, pud) * mix(0.16, 1.0, fr); }`);
  };
  m.customProgramCacheKey = () => "stop-wetroad"; return m;
};
export const WetMainRoad: React.FC = () => {
  const base = usePBR({ albedo: "world/tex/asphalt_02/diff.jpg", normal: "world/tex/asphalt_02/nor.jpg", arm: "world/tex/asphalt_02/arm.jpg", repeat: [1, 1], color: "#ffffff", metalness: 0 });
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(180, 9.98).rotateX(-Math.PI / 2).translate(0, ROAD + 0.009, 0), p = g.attributes.position as THREE.BufferAttribute, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 1.6; uv[i * 2 + 1] = p.getZ(i) / 1.6; } g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return g; }, []);
  const mat = useMemo(() => (base ? wetMat(base) : null), [base]);
  const line = memo("stop:line", () => new THREE.MeshStandardMaterial({ color: "#c79a2e", roughness: 0.4, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -10 }));
  if (!mat) return null;
  return <><mesh geometry={geo} material={mat} receiveShadow layers={NOINK} />{[-0.09, 0.09].map((z) => <mesh key={z} position={[0, ROAD + 0.015, z]} rotation={[-Math.PI / 2, 0, 0]} material={line} receiveShadow layers={NOINK}><planeGeometry args={[180, 0.1]} /></mesh>)}</>;
};

// ---------------------------------------------------------------- an umbrella
const canopy = () => memo("stop:canopy", () => {   // eight cloth panels, sagging between the ribs
  const N = 48, M = 8, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, u = j / M, rib = Math.abs(Math.cos(a * 4)), R = 0.56 * Math.sin(u * 1.22) / Math.sin(1.22) * (1 - 0.07 * (1 - rib) * u), y = 0.86 + 0.23 * (Math.cos(u * 1.35) - Math.cos(1.35)) / (1 - Math.cos(1.35)) - 0.02 * (1 - rib) * u + 0.02 * (1 - rib) * u * u; pos.push(Math.cos(a) * R, y, Math.sin(a) * R); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
});
export const Umbrella: React.FC<{ m: THREE.Matrix4; color?: string }> = ({ m, color = "#20232b" }) => {
  const cloth = memo(`stop:cloth${color}`, () => new THREE.MeshStandardMaterial({ color, roughness: 0.55, side: THREE.DoubleSide, emissive: new THREE.Color(color), emissiveIntensity: 0.25 }));
  return (<>
    <group matrixAutoUpdate={false} matrix={m}><mesh geometry={canopy()} material={cloth} castShadow layers={NOINK} /></group>
    <Toon geo={rbox(0.018, 1.06, 0.018, 0.006)} color="#7b828e" matrix={m.clone().multiply(mtx([0, 0.58, 0]))} hull={0.5} seed={31} />
    <Toon geo={rbox(0.034, 0.17, 0.034, 0.014)} color="#5a3a26" matrix={m.clone().multiply(mtx([0, 0.0, 0]))} hull={0.6} seed={32} />
  </>);
};

// ---------------------------------------------------------------- the street
export type RainStreetProps = { target: V3; f: number; tunnel?: TunnelProp; rain?: number; still?: number; cars?: [CarKind, number, number, number][]; area?: BeadsProps["area"]; density?: number; size?: number; lane?: BeadsProps["lane"]; near?: number; shadow?: number; base?: boolean; bright?: number };
export const RainLight: React.FC<{ target: V3; shadow?: number; bright?: number }> = ({ target, shadow = 10, bright = 1 }) => (<>
  <LookRig look="day" background={false} sunWorld={sunAt(58, 62)} target={target} shadowSize={shadow} keyColor="#e4ebf3" keyI={0.95 * bright} sky="#c3cfdc" ground="#7e858e" fillI={1.75 * bright} fog={["#b4bec8", 26, 150]} envI={0.7} />
  <HDRI path={SKY_HDRI} intensity={0.8} rotation={30} />
  <Sky state={GREY} />
</>);
export const RainStreet: React.FC<RainStreetProps> = ({ target, f, tunnel, rain = 1, still, cars = BLACK_CARS, area, density = 10, size = 1.25, lane, near, shadow = 10, base = true, bright = 1 }) => {
  const st = useStage(), z = still ?? fz(f), a = area ?? { x: [target[0] - 15, target[0] + 15], y: [ROAD, 6], z: [-7, 7] } as BeadsProps["area"];
  return (<>
    <RainLight target={target} shadow={shadow} bright={bright} />
    {base ? <><MainStreet cars={false} coupe={false} /><WetMainRoad /></> : null}
    {cars.map(([k, x, cz, s], i) => <Car key={i} kind={k} color={BLACK} position={[x, ROAD, cz]} yaw={(s * Math.PI) / 2} seed={i + 3} lod={Math.abs(x - st.cam.pos[0]) < 22 ? 1 : 0} />)}
    <RainBeads area={a} density={density} size={size} amount={rain * z} tunnel={tunnel} lane={lane} near={near} />
    <Rain f={wf(f)} amount={rain * (1 - z)} area={[9, 6, 9]} count={7000} color="#dfe8f1" />
  </>);
};
