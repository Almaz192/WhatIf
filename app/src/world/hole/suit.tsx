// What If 07 "Black Hole" (coordinator): YOU in a modern white spacesuit with orange accents, a big clear visor (the face
// always reads) and a jetpack with two side thrusters. Built on the channel's people model like Suit60 (world/space).
//   <HeroSuit {...YouProps without spec/seed} jet? redden? dim? lamp? helmet? visor? pack? />
//     jet     0..1 blue-white flames from both thrusters (smooth breathing, no random flicker); they lean with the body
//     redden  0..1 the whole figure turns red (the crew's view); dim 0..1 fades it toward black
//     lamp    0..1 two small helmet lamps glow
//     visor   false = no glass; helmet false = no helmet at all (hair visible); pack false = no jetpack
//     rim     the light of the accretion disk on the toon figure: { dir: direction TOWARD the disk (world), k?: strength (1),
//             wash?: how much the side facing it turns warm (0.4) } - a crisp warm edge. Left out = the figure as before
//   The shirt, collar and backpack never show inside the helmet (they are cut away inside its ball).
//   HERO07 (spec), HERO07_SEED; suitPoint(props, "nozL" | "nozR" | "tether" | "lampL" | "lampR" | "chest") -> world point
// Anything that places the body (position, rotationY, pose, look, reachL/R, t, scale) works exactly as on <You>; to tilt
// the whole body put it in a <group rotation> (then transform suitPoint yourself).
import React, { useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { NOINK, CARD_LOOK, untone } from "../../engine";
import { StageCtx } from "../../engine/context";
import { You, YouProps, YouSpec, YOU, youMats, printScreen, HARNESS_LOCAL } from "../../cast/You";
import { DIM } from "../../cast/rig";
import { makeToon, setToon, makeHull, setHull, ToonMat, sblob, rbox, ring, taper, INK, mixHex, smoothNormals } from "../../cast/toon";
import { memo } from "../util";
import { canvasTex } from "../ten/motelKit";

export type V3 = [number, number, number];
const D2R = Math.PI / 180, ID4 = new THREE.Matrix4();
const WHITE = "#eef0f1", ORANGE = "#f07a2b", GREY = "#9aa3ab", DARK = "#343a42";
export const HERO07_SEED = 7;
/** the channel hero's face and hair (no cowlick: it would poke the helmet) in a white suit */
export const HERO07: YouSpec = { ...YOU, top: "sweat", hoodie: WHITE, jeans: WHITE, shoe: "#d9dde0", sole: DARK, accent: ORANGE, noCowlick: true, build: 1.1, muscle: 0.8, harness: DARK };

const HC = DIM.headC, R = 0.262;
const P0 = 24, P1 = 156, T0 = 36, T1 = 136;       // the face opening of the helmet (deg)
const shellGeo = () => memo("s07:shell", () => {
  const parts = [
    new THREE.SphereGeometry(R, 44, 30, P1 * D2R, (360 - (P1 - P0)) * D2R, 0, 146 * D2R),
    new THREE.SphereGeometry(R, 22, 8, P0 * D2R, (P1 - P0) * D2R, 0, T0 * D2R),
    new THREE.SphereGeometry(R, 22, 4, P0 * D2R, (P1 - P0) * D2R, T1 * D2R, (146 - T1) * D2R),
  ];
  const g = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [];
  for (const p of parts) { const q = p.toNonIndexed(); pos.push(...(q.attributes.position.array as Float32Array)); uv.push(...(q.attributes.uv.array as Float32Array)); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); smoothNormals(g); g.computeBoundingSphere();
  return g;
});
const visorGeo = () => memo("s07:visor", () => new THREE.SphereGeometry(R + 0.006, 36, 26, (P0 - 3) * D2R, (P1 - P0 + 6) * D2R, (T0 - 3) * D2R, (T1 - T0 + 6) * D2R));
/** the visor's orange frame: a tube along the opening's rim */
const rimGeo = () => memo("s07:rim", () => {
  const pt = (ph: number, th: number) => new THREE.Vector3(-(R + 0.004) * Math.cos(ph * D2R) * Math.sin(th * D2R), (R + 0.004) * Math.cos(th * D2R), (R + 0.004) * Math.sin(ph * D2R) * Math.sin(th * D2R));
  const pts: THREE.Vector3[] = [], N = 12;
  for (let i = 0; i < N; i++) pts.push(pt(P0 + ((P1 - P0) * (i + 0.5)) / N, T0));
  for (let i = 0; i < N; i++) pts.push(pt(P1, T0 + ((T1 - T0) * (i + 0.5)) / N));
  for (let i = 0; i < N; i++) pts.push(pt(P1 - ((P1 - P0) * (i + 0.5)) / N, T1));
  for (let i = 0; i < N; i++) pts.push(pt(P0, T1 - ((T1 - T0) * (i + 0.5)) / N));
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, "centripetal"), 160, 0.0125, 8, true);
  smoothNormals(g);
  return g;
});
/** the soft neck seal between the helmet ring and the body ring (no gap when the head tips back or turns) */
const sealGeo = () => memo("s07:seal", () => { const g = new THREE.CylinderGeometry(0.158, 0.167, 0.105, 40, 4, true); g.translate(0, 0.008, 0); smoothNormals(g); return g; });
/** the folded gaiter from the body ring to the helmet ring: follows both, so no dark gap opens however far the head tips */
const GN = 40, GM = 10;
const gaiterGeo = () => {
  const g = new THREE.BufferGeometry(), idx: number[] = [];
  for (let j = 0; j < GM; j++) for (let i = 0; i < GN; i++) { const a = j * (GN + 1) + i, b = a + GN + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((GN + 1) * (GM + 1) * 3), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((GN + 1) * (GM + 1) * 2), 2));
  g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 4);
  return g;
};
const setGaiter = (g: THREE.BufferGeometry, spine: THREE.Matrix4, head: THREE.Matrix4) => {
  const P = g.attributes.position as THREE.BufferAttribute, hi = head.clone().invert(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= GN; i++) {
    const t = (i / GN) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
    a.set(0.187 * c, 0.345, 0.16 * s).applyMatrix4(spine);
    d.set(c, 0, s).transformDirection(spine).transformDirection(hi); d.y = 0; d.normalize();
    b.set(0.181 * d.x, HC - 0.2, 0.005 + 0.181 * d.z).applyMatrix4(head);
    v.set(c, 0, s).transformDirection(spine);
    for (let j = 0; j <= GM; j++) { const u = j / GM, f = (j % 2 ? 0.009 : -0.004) * Math.sin(Math.PI * u); P.setXYZ(j * (GN + 1) + i, a.x + (b.x - a.x) * u + v.x * f, a.y + (b.y - a.y) * u + v.y * f, a.z + (b.z - a.z) * u + v.z * f); }
  }
  P.needsUpdate = true; g.computeVertexNormals(); smoothNormals(g);
};
const glassTex = () => canvasTex("s07:glass", 512, 512, (g) => {
  g.clearRect(0, 0, 512, 512);
  const st = (cx: number, cy: number, rx: number, ry: number, a: number, o: number) => {
    g.save(); g.translate(cx, cy); g.rotate(a); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(255,255,255,${o})`); gr.addColorStop(0.6, `rgba(255,255,255,${o * 0.7})`); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  };
  st(400, 92, 70, 20, 0.5, 0.9); st(448, 150, 20, 13, 0.8, 0.8); st(80, 400, 60, 12, 0.9, 0.35);
}, [1, 1]);

const FLAME_F = /* glsl */ `
uniform float uT, uA; uniform vec3 uTint; varying vec2 vUv;
void main() { float y = clamp(vUv.y, 0.001, 0.999), x = abs(vUv.x - 0.5) * 2.0;
  float w = mix(0.62, 0.08, pow(y, 0.8)) * (1.0 + 0.05 * sin(uT * 21.0 + y * 7.0));
  float b = smoothstep(w, w * 0.25, x) * pow(1.0 - y, 1.2) * smoothstep(0.0, 0.03, y);
  float core = smoothstep(w * 0.5, 0.0, x) * pow(1.0 - y, 2.4);
  vec3 c = mix(vec3(0.18, 0.42, 1.0), vec3(0.75, 0.9, 1.0), core) * b * 2.6 + vec3(1.0, 0.95, 0.85) * core * 3.0;
  gl_FragColor = vec4(c * uA * uTint, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const UV_V = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }";
/** three crossed planes hanging down -y from the nozzle (length 1, width 0.4), uv.y 0 at the nozzle */
const flameGeo = () => memo("s07:flame", () => {
  const g = new THREE.BufferGeometry(), p: number[] = [], uv: number[] = [];
  for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
    const c = Math.cos(a) * 0.2, s = Math.sin(a) * 0.2;
    const q: [number, number, number, number, number][] = [[-c, 0, -s, 0, 0], [c, 0, s, 1, 0], [c, -1, s, 1, 1], [-c, 0, -s, 0, 0], [c, -1, s, 1, 1], [-c, -1, -s, 0, 1]];
    for (const [x, y, z, u, v] of q) { p.push(x, y, z); uv.push(u, v); }
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
});

/** two additions to the toon and outline shaders of this figure only: (1) everything that belongs to the body is cut away
 *  inside the helmet's ball (uHelm = its centre and radius, world), (2) a warm print-style rim from the disk */
type Kit = { uHelm: { value: THREE.Vector4 }; uRimD: { value: THREE.Vector3 }; uRimC: { value: THREE.Color }; uRimK: { value: THREE.Vector2 } };
const CUT_F = "  if (uCut > 0.5 && distance(vWp7, uHelm.xyz) < uHelm.w) discard;\n";
const patch07 = (m: THREE.ShaderMaterial, kit: Kit) => {
  if (m.userData.s07) return;
  m.userData.s07 = true;
  Object.assign(m.uniforms, kit, { uCut: { value: 0 } });
  m.vertexShader = m.vertexShader.replace("void main() {", "varying vec3 vWp7;\nvoid main() {\n  vWp7 = (modelMatrix * vec4(position, 1.0)).xyz;");
  m.fragmentShader = m.fragmentShader.replace("void main() {", "varying vec3 vWp7; uniform vec4 uHelm; uniform float uCut; uniform vec3 uRimD, uRimC; uniform vec2 uRimK;\nvoid main() {\n" + CUT_F)
    .replace("gl_FragColor = vec4(untoneNeutral(col), 1.0);", `if (uRimK.x > 0.0) {
    vec3 Lr = normalize((viewMatrix * vec4(uRimD, 0.0)).xyz); float nl = dot(n, Lr), nv = clamp(n.z, 0.0, 1.0);
    col *= mix(vec3(1.0), uRimC * 1.12, uRimK.y * smoothstep(-0.15, 0.75, nl) * (1.0 - inkness));
    float edge = smoothstep(0.46, 0.56, 1.0 - nv) * smoothstep(0.02, 0.16, nl);
    col = mix(col, mix(uRimC, vec3(1.0, 0.86, 0.66), 0.35 * smoothstep(0.3, 0.8, nl)) * 1.22, clamp(uRimK.x, 0.0, 1.0) * edge * (1.0 - 0.85 * inkness));
  }
  gl_FragColor = vec4(untoneNeutral(col), 1.0);`);
  m.needsUpdate = true;
};
type Role = { fill: ToonMat; plate: ToonMat };
export type HeroSuitProps = Omit<YouProps, "spec" | "seed"> & { jet?: number; redden?: number; dim?: number; lamp?: number; helmet?: boolean; visor?: boolean; pack?: boolean; spec?: YouSpec; rim?: Rim };
export type Rim = { dir: V3; k?: number; wash?: number; color?: string };
const FRONT_Z = 0.172 * 0.66 * 1.1 * 1.11, BACK_Z = -0.172 * 0.66 * 1.1 * 1.11;
const NOZ: V3 = [0.285, -0.16, BACK_Z - 0.1];       // thruster mouth (spine space), x mirrored
const LAMP: V3 = [R * 0.8, HC + 0.16, 0.12];
export type SuitAnchor = "nozL" | "nozR" | "tether" | "lampL" | "lampR" | "chest";
const LOCAL: Record<SuitAnchor, ["spine" | "pelvis" | "head", V3]> = {
  nozL: ["spine", NOZ], nozR: ["spine", [-NOZ[0], NOZ[1], NOZ[2]]], tether: ["pelvis", HARNESS_LOCAL],
  lampL: ["head", LAMP], lampR: ["head", [-LAMP[0], LAMP[1], LAMP[2]]], chest: ["spine", [0, 0.1, FRONT_Z + 0.1]],
};
export const suitPoint = (p: Omit<HeroSuitProps, "jet">, which: SuitAnchor) => {
  const [b, l] = LOCAL[which];
  return new THREE.Vector3(...l).applyMatrix4(youMats({ ...p, spec: HERO07 })[b]);
};

export const HeroSuit: React.FC<HeroSuitProps> = ({ jet = 0, redden = 0, dim = 0, lamp = 0, helmet = true, visor = true, pack = true, spec: specIn = HERO07, rim, ...p }) => {
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const mats = useMemo(() => ({
    bank: new Map<string, Role>(), hull: makeHull(), hullThin: makeHull(),
    visor: new THREE.MeshStandardMaterial({ color: "#bfe0ff", roughness: 0.08, metalness: 0.0, transparent: true, opacity: 0.1, depthWrite: false }),
    streak: new THREE.MeshBasicMaterial({ map: glassTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    lamp: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: true }),
    flame: new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uA: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) } }, vertexShader: UV_V, fragmentShader: FLAME_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  }), []);
  useEffect(() => () => { mats.bank.forEach((r) => { r.fill.dispose(); r.plate.dispose(); }); [mats.hull, mats.hullThin, mats.visor, mats.streak, mats.lamp, mats.flame].forEach((m) => m.dispose()); }, [mats]);
  const kit = useMemo<Kit>(() => ({ uHelm: { value: new THREE.Vector4(0, -1e6, 0, 0) }, uRimD: { value: new THREE.Vector3(0, 0, -1) }, uRimC: { value: new THREE.Color("#ff9a48") }, uRimK: { value: new THREE.Vector2() } }), []);
  const gaiter = useMemo(gaiterGeo, []);
  useEffect(() => () => gaiter.dispose(), [gaiter]);
  const you = useRef<THREE.Group>(null), gear = useRef<THREE.Group>(null);
  kit.uRimD.value.set(...(rim?.dir ?? [0, 0, -1])).normalize(); kit.uRimC.value.set(rim?.color ?? "#ff9a48");
  kit.uRimK.value.set(rim ? (rim.k ?? 1) * (1 - dim) * (1 - redden) : 0, rim?.wash ?? 0.4);
  const C = (c: string) => { const r = redden > 0 ? mixHex(c, mixHex("#1a0202", "#ff2a14", parseInt(c.slice(3, 5), 16) / 255), redden) : c; return dim > 0 ? mixHex(r, "#000000", dim) : r; };
  const spec = useMemo<YouSpec>(() => {
    if (!redden && !dim) return specIn;
    const o = { ...specIn } as Record<string, unknown>;
    for (const k of ["skin", "hair", "hairDots", "hoodie", "jeans", "shoe", "sole", "accent", "harness", "top2"]) if (typeof o[k] === "string") o[k] = C(o[k] as string);
    return o as unknown as YouSpec;
  }, [specIn, redden, dim]); // eslint-disable-line react-hooks/exhaustive-deps
  const K = p.scale ?? 1, sh = p.shadows ?? true, layer = p.layer ?? NOINK;
  const B = youMats({ ...p, spec });
  // runs before the canvas draws this frame: patch new materials, mark the meshes that belong to the body (cut inside the helmet)
  useLayoutEffect(() => {
    const body = you.current?.children[0], g = gear.current;
    if (!body || !g) return;
    g.updateWorldMatrix(true, true); body.updateWorldMatrix(true, true);
    const hc = helmet ? new THREE.Vector3(0, HC + 0.005, 0.005).applyMatrix4(B.head).applyMatrix4(g.matrixWorld) : new THREE.Vector3(0, -1e6, 0);
    kit.uHelm.value.set(hc.x, hc.y, hc.z, R * 0.972 * K * new THREE.Vector3().setFromMatrixColumn(g.matrixWorld, 0).length());
    const headAt = body.children.findIndex((c) => { let h = false; c.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (m?.defines && "HEAD" in m.defines) h = true; }); return h; });
    const mark = (root: THREE.Object3D, cut: number) => root.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (!m?.isShaderMaterial || !(m.uniforms.uInk || m.uniforms.uBase)) return;
      patch07(m, kit);
      o.onBeforeRender = () => { m.uniforms.uCut.value = cut; m.uniformsNeedUpdate = true; };      // materials are shared between parts
    });
    body.children.forEach((c, i) => mark(c, headAt >= 0 && (i === headAt || i === headAt - 1) ? 0 : 1));   // neck and head stay
    g.children.forEach((c) => mark(c, c.name === "s07:keep" ? 0 : 1));
  });
  const cl0 = CARD_LOOK[st?.look ?? "day"] ?? CARD_LOOK.day;
  const cl = { gain: p.light?.gain ?? cl0.gain, tint: p.light?.tint ?? cl0.tint };
  const size = gl.getDrawingBufferSize(new THREE.Vector2());
  const W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const screen = printScreen(st, W, H, new THREE.Vector3(0, 0.2, 0).applyMatrix4(B.spine));
  const off = { w: 0.021 * K, min: 2.4, max: 12, push: 0.045 * K };
  const role = (name: string, color: string, shade?: string): Role => {
    let r = mats.bank.get(name);
    if (!r) { r = { fill: makeToon(), plate: makeToon({ plate: true }) }; mats.bank.set(name, r); }
    const q = { color: C(color), shade: shade ? C(shade) : undefined, gain: cl.gain, tint: cl.tint, seed: mats.bank.size * 2.1, screen, off };
    setToon(r.fill, q); setToon(r.plate, q);
    return r;
  };
  const ink = untone(C(INK));
  setHull(mats.hull, { res: [W, H], width: 0.0168 * K, pxMin: 1.5, pxMax: 9, pxScale, seed: 4.1, ink });
  setHull(mats.hullThin, { res: [W, H], width: 0.01 * K, pxMin: 1, pxMax: 5.4, pxScale, seed: 5.3, ink, wob: 0.25 });
  const white = role("white", WHITE, "#8d98a6"), org = role("orange", ORANGE, "#a8481a"), grey = role("grey", GREY, "#5b646d"), dark = role("dark", DARK, "#1d2126");
  let n = 0;
  const part = (g: THREE.BufferGeometry, r: Role, at?: V3, rt?: V3, sc?: V3 | number, hull: false | 0.5 | 1 = 1) => (
    <group key={n++} position={at} rotation={rt} scale={sc}>
      <mesh geometry={g} material={r.fill} castShadow={sh} receiveShadow={sh} layers={layer} />
      <mesh geometry={g} material={r.plate} receiveShadow={sh} layers={layer} renderOrder={1} />
      {hull !== false && <mesh geometry={g} material={hull === 0.5 ? mats.hullThin : mats.hull} layers={layer} renderOrder={2} />}
    </group>
  );
  const onBone = (m: THREE.Matrix4, kids: React.ReactNode, key: string) => <group key={key} name={key === "helm" || key.startsWith("seal") ? "s07:keep" : "s07:cut"} matrixAutoUpdate={false} matrix={m}>{kids}</group>;
  const lit = (1 - dim) * (1 - 0.5 * redden);
  mats.visor.opacity = 0.1 * lit; mats.streak.color.setScalar(0.55 * lit);
  mats.lamp.color.setRGB(0.25 + 4 * lamp, 0.25 + 4 * lamp, 0.28 + 3.6 * lamp);
  const t = p.t ?? 0, j = Math.max(0, jet);
  mats.flame.uniforms.uT.value = t; mats.flame.uniforms.uA.value = j * (1 - dim);
  (mats.flame.uniforms.uTint.value as THREE.Vector3).set(1, 1 - 0.85 * redden, 1 - 0.95 * redden);

  const helm = helmet ? onBone(B.head, (
    <group position={[0, HC + 0.005, 0.005]}>
      {part(shellGeo(), white)}
      {part(rimGeo(), org, undefined, undefined, undefined, 0.5)}
      {part(ring(0.19, 0.19, 0.05, 0.032, 0, 51, 2), grey, [0, -0.212, 0], undefined, undefined, 0.5)}
      {[-1, 1].map((s) => <React.Fragment key={`lm${s}`}>
        {part(rbox(0.055, 0.045, 0.07, 0.016), dark, [s * R * 0.8, 0.155, 0.085], undefined, undefined, 0.5)}
        <mesh geometry={sblob(0.017, 0.015, 0.008, 2, 0, 91, 14)} material={mats.lamp} position={[s * R * 0.8, 0.155, 0.124]} layers={layer} />
      </React.Fragment>)}
      {visor ? <>
        <mesh geometry={visorGeo()} material={mats.visor} layers={layer} renderOrder={7} />
        <mesh geometry={visorGeo()} material={mats.streak} layers={layer} renderOrder={8} scale={1.004} />
      </> : null}
    </group>
  ), "helm") : null;
  const fz = FRONT_Z, jl = (0.5 + 0.5 * j) * (1 + 0.05 * Math.sin(t * 17));
  const chest = onBone(B.spine, (
    <group>
      {part(ring(0.2, 0.17, 0.05, 0.035, 0, 52, 2), grey, [0, 0.35, 0], undefined, undefined, 0.5)}
      {part(rbox(0.2, 0.13, 0.07, 0.022), grey, [0, 0.12, fz + 0.025])}
      {part(rbox(0.06, 0.035, 0.015, 0.006), org, [-0.045, 0.145, fz + 0.066], undefined, undefined, 0.5)}
      {part(rbox(0.06, 0.07, 0.015, 0.006), dark, [0.045, 0.125, fz + 0.066], undefined, undefined, 0.5)}
      {part(sblob(0.014, 0.014, 0.01, 2, 0, 92, 12), org, [-0.055, 0.095, fz + 0.066], undefined, undefined, false)}
      {pack ? <>
        {/* backpack + two thrusters on short arms, seen from the front on both sides of the body */}
        {part(rbox(0.36, 0.46, 0.17, 0.05), white, [0, 0.12, BACK_Z - 0.1])}
        {[-1, 1].map((s) => <React.Fragment key={`th${s}`}>
          {part(rbox(0.12, 0.05, 0.06, 0.02), grey, [s * 0.215, 0.02, NOZ[2]], undefined, undefined, 0.5)}
          {part(sblob(0.062, 0.12, 0.062, 2.6, 0.02, 94 + s, 20), org, [s * NOZ[0], 0.0, NOZ[2]])}
          {part(taper(0.034, 0.056, 0.07, 0, 96 + s, 0.4), dark, [s * NOZ[0], NOZ[1] + 0.085, NOZ[2]], undefined, undefined, 0.5)}
          {j > 0.01 ? <mesh geometry={flameGeo()} material={mats.flame} position={[s * NOZ[0], NOZ[1] + 0.01, NOZ[2]]} scale={[0.42 + 0.2 * j, 0.75 * jl, 0.42 + 0.2 * j]} layers={layer} renderOrder={6} /> : null}
        </React.Fragment>)}
      </> : null}
    </group>
  ), "chest");
  const limbs: React.ReactNode[] = [];
  if (helmet) { setGaiter(gaiter, B.spine, B.head); limbs.push(onBone(ID4, part(gaiter, role("gaiter", "#b9c0c6", "#6f7983"), undefined, undefined, undefined, false), "seal")); }
  if (helmet) limbs.push(onBone(B.neck, part(sealGeo(), role("seal", "#4a525b", "#2b3138"), undefined, undefined, undefined, false), "seal0"));
  for (const [b, s] of [["haL", 1], ["haR", -1]] as [keyof typeof B, number][]) limbs.push(onBone(B[b], (
    <group>
      {part(sblob(0.065, 0.11, 0.061, 2.3, 0.04, 56 + s, 18), grey, [0, -0.068, 0.014])}
      {/* the glove's wrist: no bare skin between the glove and the cuff when the wrist bends */}
      {part(sblob(0.061, 0.062, 0.061, 2, 0, 66 + s, 16), grey, [0, 0.004, 0.005], undefined, undefined, false)}
      {part(ring(0.064, 0.064, 0.04, 0.022, 0, 58, 2), org, [0, 0.03, 0.004], undefined, undefined, 0.5)}
    </group>
  ), b));
  for (const b of ["elL", "elR"] as (keyof typeof B)[]) limbs.push(onBone(B[b], part(ring(0.072, 0.072, 0.036, 0.012, 0, 59, 2), grey, [0, -0.01, 0], undefined, undefined, 0.5), b));
  for (const b of ["shL", "shR"] as (keyof typeof B)[]) limbs.push(onBone(B[b], part(ring(0.08, 0.08, 0.04, 0.012, 0, 62, 2), org, [0, -0.1, 0], undefined, undefined, 0.5), b));
  for (const b of ["knL", "knR"] as (keyof typeof B)[]) limbs.push(onBone(B[b], part(ring(0.076, 0.076, 0.04, 0.012, 0, 60, 2), grey, [0, -0.01, 0], undefined, undefined, 0.5), b));
  return <><group ref={you}><You {...p} spec={spec} seed={HERO07_SEED} /></group><group ref={gear}>{helm}{chest}{limbs}</group></>;
};
