// What If 11: the things people hold: gold bars, the black pouch, diamonds, bundles, the money burst, the stuffed (and ripped) hoodie. Pure functions of the frame.
import React, { useContext, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { StageCtx } from "../../engine/context";
import { NOINK } from "../../engine/ink";
import { blob3, INK, makeHull, makeToon, rbox as tRbox, sblob, setHull, setToon, facets, ring } from "../../cast/toon";
import { printScreen } from "../../cast/You";
import { untone } from "../../engine/tone";
import { canvasTex, std } from "../ten/motelKit";
import { memo } from "../util";
import { Inst, V3, clamp01, lerp, rng, setInst, setInstColor, ss } from "../usb/kitB";
import { BUN, bunBand, bunGeo, cashMats } from "./vaultSet";
const TAU = Math.PI * 2;
export const D2R = Math.PI / 180;
export const mtx = (p: V3 | THREE.Vector3, r: V3 = [0, 0, 0], s: number | V3 = 1, o: THREE.EulerOrder = "YXZ") => new THREE.Matrix4().compose(Array.isArray(p) ? new THREE.Vector3(...p) : p, new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], o)), typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));

// ---------------------------------------------------------------- one toon part (the same print + ink as the cast)
export const Toon: React.FC<{ geo: THREE.BufferGeometry; color: string; matrix: THREE.Matrix4; hull?: number; gain?: number; tint?: number; seed?: number; shadows?: boolean }> = ({ geo, color, matrix, hull = 1, gain = 0.95, tint = 0.4, seed = 2, shadows = true }) => {
  const st = useContext(StageCtx), { gl } = useThree();
  const m = useMemo(() => ({ fill: makeToon(), plate: makeToon({ plate: true }), hull: makeHull() }), []);
  const size = gl.getDrawingBufferSize(new THREE.Vector2()), W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const screen = printScreen(st, W, H, new THREE.Vector3().setFromMatrixPosition(matrix), 3.6), off = { w: 0.006, min: 1.6, max: 7, push: 0.004 };
  for (const t of [m.fill, m.plate]) setToon(t, { color, gain, tint, screen, off, seed, wob: 0.05 });
  setHull(m.hull, { res: [W, H], width: 0.009 * hull, pxMin: 1.8, pxMax: 9, pxScale, seed, ink: untone(INK) });
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh geometry={geo} material={m.fill} layers={NOINK} castShadow={shadows} receiveShadow frustumCulled={false} />
      <mesh geometry={geo} material={m.plate} layers={NOINK} renderOrder={1} frustumCulled={false} />
      <mesh geometry={geo} material={m.hull} layers={NOINK} renderOrder={2} frustumCulled={false} />
    </group>
  );
};

// ---------------------------------------------------------------- bundles (matrices) and loose bills
export const Bundles: React.FC<{ list: THREE.Matrix4[]; cast?: boolean }> = ({ list, cast = true }) => {
  const B = cashMats(), n = Math.max(1, list.length);
  const fill = (im: THREE.InstancedMesh) => { for (let i = 0; i < n; i++) list[i] ? im.setMatrixAt(i, list[i]) : setInst(im, i, [0, -9, 0], [0, 0, 0], 0.0001); };
  return (<><Inst geo={bunGeo()} mat={B.stack} count={n} cast={cast} receive fill={fill} /><Inst geo={bunBand()} mat={B.band} count={n} fill={fill} /></>);
};
const billGeo = () => memo("v11:bill", () => {
  const g = new THREE.PlaneGeometry(0.25, 0.107, 8, 3); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.125; p.setY(i, 0.012 * x * x + 0.005 * Math.sin(x * 2.6 + p.getZ(i) * 20)); }
  g.computeVertexNormals(); return g;
});
const N = 170, DR = 2.3;
const burst = () => memo("v11:burst", () => { const r = rng(77); return Array.from({ length: N }, (_, i) => { let a = r() * TAU; if (Math.abs(Math.cos(a)) < 0.5) a += 1.1; const s = 1.6 + r() * 3.9; let vz = Math.sin(a) * s; if (vz > 0) vz *= 0.5; const zl = 0.78 + vz / 2.3; if (zl > 1.85 && zl < 2.62) vz = (1.8 - 0.78) * 2.3; return { vx: Math.cos(a) * s, vz, vy: 2.2 + r() * 6.5, y: 0.85 + r() * 0.4, t0: (i / N) ** 1.5 * 0.5, fall: 0.62 + r() * 0.35, ph: r() * 6, w: 1.6 + r() * 2.4, yaw: r() * TAU, k: 0.05 + r() * 0.08 }; }); });
/** the money bursts out of the hoodie at `at` (frames f since the rip, 30 fps): bills fly up, flutter down and stay on the floor */
export const MoneyBurst: React.FC<{ t: number; at: V3 }> = ({ t, at }) => {
  const b = burst(), B = cashMats();
  const fill = (im: THREE.InstancedMesh) => b.forEach((d, i) => {
    const u = t - d.t0; if (u <= 0) { setInst(im, i, [0, -9, 0], [0, 0, 0], 0.0001); return; }
    const yAt = (q: number) => d.y + (d.vy / DR) * (1 - Math.exp(-DR * q)) - d.fall * Math.max(0, q - (1 - Math.exp(-DR * q)) / DR);
    const floor = 0.006 + (i % 12) * 0.0016; let q = u;
    if (yAt(u) < floor) { let lo = 0, hi = u; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (yAt(m) > floor) lo = m; else hi = m; } q = lo; }
    const e = (1 - Math.exp(-DR * q)) / DR, land = ss(0.5, 0, yAt(q)), fl = Math.sin(q * d.w * 2.2 + d.ph);
    const x = THREE.MathUtils.clamp(at[0] + d.vx * e + d.k * fl * 2, -3, 1.72), z = THREE.MathUtils.clamp(at[2] + d.vz * e + d.k * Math.cos(q * d.w * 2 + d.ph), -3.6, 3.75);
    setInst(im, i, [x, Math.max(floor, yAt(q)), z], [(1 - land) * (fl * 0.9 + (1 - ss(0, 0.8, q)) * q * 9), d.yaw + q * d.w * 0.6, (1 - land) * Math.cos(q * d.w * 1.7 + d.ph) * 0.8], Math.min(1, u * 8));
  });
  return (<><Inst geo={billGeo()} mat={B.bill} count={N} cast receive fill={fill} /><Inst geo={billGeo()} mat={B.billBack} count={N} receive fill={fill} /></>);
};
/** bundles that fall out and tumble to the floor (ballistic): t seconds since `at` */
export const bundleFall = (t: number, at: V3, n: number, seed: number, v = 1): THREE.Matrix4[] => {
  const r = rng(seed), out: THREE.Matrix4[] = [];
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, s = (0.5 + r() * 1.5) * v, vy = (0.6 + r() * 2.2) * v, t0 = r() * 0.25, y0 = at[1] + (r() - 0.5) * 0.3, w = 3 + r() * 6, yaw = r() * TAU, u = Math.max(0, t - t0), fl = 0.004 + 0.0366 * (i % 2);
    const T = (vy + Math.sqrt(vy * vy + 19.6 * Math.max(0.01, y0 - fl))) / 9.8, q = Math.min(u, T), k = 1 - q / T, sl = u > T ? 0.16 * s * (1 - Math.exp(-(u - T) * 6)) : 0;
    if (t < t0) { out.push(mtx([0, -9, 0], [0, 0, 0], 0.0001)); continue; }
    out.push(mtx([at[0] + Math.cos(a) * (s * q + sl), Math.max(fl, y0 + vy * q - 4.9 * q * q), at[2] + Math.sin(a) * (s * q + sl)], [k * w * 0.9, yaw + q * 2, k * w * 0.6]));
  }
  return out;
};

// ---------------------------------------------------------------- the little black pouch. origin: the middle of its base
/** open 0 = tied shut with a gold cord, 1 = the mouth wide open */
const pouchGeo = (open: number) => memo(`v11:pouch:${open.toFixed(2)}`, () => {
  const L = (a: number, b: number) => lerp(a, b, open), prof: [number, number, number][] = [[0.0, 0.002, 0], [0.05, 0.003, 0], [0.078, 0.02, 0.2], [0.09, 0.055, 0.4], [0.084, 0.09, 0.6], [L(0.056, 0.086), 0.118, L(1, 0.15)], [L(0.024, 0.086), 0.138, L(1, 0.15)], [L(0.03, 0.09), 0.152, L(1.2, 0.5)], [L(0.062, 0.106), L(0.19, 0.172), L(2, 1.1)]];
  const inner: [number, number, number][] = [[L(0.056, 0.101), L(0.188, 0.171), L(2, 1.1)], [L(0.02, 0.082), 0.146, L(1, 0.15)], [L(0.02, 0.076), 0.112, 0.15], [0.0, 0.104, 0]], all = [...prof, ...inner], S = 72, P: number[] = [], I: number[] = [];
  all.forEach(([r, y, k]) => { for (let i = 0; i <= S; i++) { const a = (i / S) * TAU, w = 1 + k * 0.075 * Math.cos(a * 9 + 0.6) + k * 0.03 * Math.cos(a * 4); P.push(Math.cos(a) * r * w, y + 0.004 * k * Math.sin(a * 9), Math.sin(a) * r * w); } });
  for (let j = 0; j < all.length - 1; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
});
const velvet = () => memo("v11:velvet", () => new THREE.MeshPhysicalMaterial({ color: "#16161f", roughness: 0.85, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color("#9aa2d8"), side: THREE.DoubleSide }));
const cord = () => memo("v11:cord", () => std("#f0bd45", 0.35, 0.5, { emissive: new THREE.Color("#7a4c08"), emissiveIntensity: 0.25 }));
export const Pouch: React.FC<{ matrix: THREE.Matrix4; open?: number }> = ({ matrix, open = 0 }) => {
  const o = Math.round(clamp01(open) * 20) / 20, r = lerp(0.028, 0.085, o), cy = lerp(0.139, 0.126, o);
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh geometry={pouchGeo(o)} material={velvet()} castShadow receiveShadow layers={NOINK} />
      <mesh position={[0, cy, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[r / 0.03, r / 0.03, 1]} geometry={memo("v11:cordRing", () => new THREE.TorusGeometry(0.03, 0.0055, 10, 48))} material={cord()} castShadow layers={NOINK} />
      {[-1, 1].map((s) => <group key={s} position={[s * 0.012, cy - 0.002, r + 0.006]} rotation={[0.25, 0, s * 0.3]}>
        <mesh position={[0, -0.034, 0]} geometry={memo("v11:cordEnd", () => new THREE.CylinderGeometry(0.0042, 0.0042, 0.066, 8))} material={cord()} layers={NOINK} />
        <mesh position={[0, -0.072, 0]} geometry={memo("v11:cordBead", () => new THREE.SphereGeometry(0.0095, 14, 10))} material={cord()} layers={NOINK} />
      </group>)}
    </group>
  );
};

// ---------------------------------------------------------------- diamonds
const gemGeo = () => memo("v11:gem", () => {
  const S = 8, ringP = (r: number, y: number, o: number) => Array.from({ length: S }, (_, i) => { const a = ((i + o) / S) * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r] as V3; });
  const t = ringP(0.3, 0.24, 0.5), c = ringP(0.5, 0.06, 0), g0 = ringP(0.5, 0, 0), P: number[] = [], tri = (a: V3, b: V3, d: V3) => P.push(...a, ...b, ...d), tip: V3 = [0, -0.5, 0], top: V3 = [0, 0.24, 0];
  for (let i = 0; i < S; i++) { const n = (i + 1) % S; tri(top, t[n], t[i]); tri(t[i], c[n], c[i]); tri(t[i], t[n], c[n]); tri(c[i], c[n], g0[n]); tri(c[i], g0[n], g0[i]); tri(g0[i], g0[n], tip); }
  const tone = ["#ffffff", "#d8f0ff", "#8fd0f8", "#f4fbff", "#5fb0ea", "#c4e8ff", "#ffffff", "#79c2f3", "#e4e0ff"], C: number[] = [], q = new THREE.Color();
  for (let i = 0; i < P.length / 9; i++) { q.set(tone[(i * 5 + Math.floor(i / 6)) % 9]); for (let k = 0; k < 3; k++) C.push(q.r, q.g, q.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
});
const gemMat = () => memo("v11:gemMat", () => new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.08, metalness: 0.25, flatShading: true, side: THREE.DoubleSide, envMapIntensity: 1.6, emissive: new THREE.Color("#4a90c8"), emissiveIntensity: 0.18 }));
export type Gem = { p: V3; r: V3; s: number };
export const Gems: React.FC<{ list: Gem[]; matrix?: THREE.Matrix4 }> = ({ list, matrix }) => {
  const c = ["#ffffff", "#dff2ff", "#c8e8ff", "#f4ecff"], kids = <Inst geo={gemGeo()} mat={gemMat()} count={list.length} cast receive fill={(im) => list.forEach((d, i) => { setInst(im, i, d.p, d.r, d.s); setInstColor(im, i, c[i % 4]); })} />;
  return matrix ? <group matrixAutoUpdate={false} matrix={matrix}>{kids}</group> : kids;
};
/** gems heaped in the open pouch (pouch space) */
export const heap = (n = 30, seed = 3, R = 0.066, y0 = 0.122, s0 = 0.034): Gem[] => { const r = rng(seed); return Array.from({ length: n }, (_, i) => { const a = i * 2.4, q = Math.sqrt((i + 0.5) / n) * R; return { p: [Math.cos(a) * q, y0 + 0.034 * (1 - (q / R) ** 2) + r() * 0.008, Math.sin(a) * q] as V3, r: [r() * 2.4 - 1.2, r() * 6, r() * 2.4 - 1.2] as V3, s: s0 * (0.75 + r() * 0.6) }; }); };
/** the few big stones on top of the heap that read as cut diamonds */
export const BIG: Gem[] = [{ p: [-0.03, 0.178, -0.022], r: [-0.75, 0.2, 0.25], s: 0.062 }, { p: [0.034, 0.172, 0.004], r: [-0.6, 0.5, -0.5], s: 0.054 }, { p: [-0.012, 0.172, 0.04], r: [-0.2, 0.1, 0.4], s: 0.05 }];
const starTex = () => canvasTex("v11Star", 128, 128, (g) => {
  g.fillStyle = "#000"; g.fillRect(0, 0, 128, 128); g.globalCompositeOperation = "lighter";
  const rg = g.createRadialGradient(64, 64, 0, 64, 64, 30); rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(0.3, "rgba(190,225,255,.45)"); rg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  for (const [w, h] of [[62, 4], [4, 62]]) { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, "#fff"); q.addColorStop(1, "rgba(0,0,0,0)"); g.save(); g.translate(64, 64); g.scale(w, h); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
});
/** twinkling stars at points (always facing the camera quaternion q); every star swells and fades smoothly */
export const Glints: React.FC<{ pts: V3[]; f: number; q: THREE.Quaternion; s: number }> = ({ pts, f, q, s }) => {
  const m = memo("v11:glint", () => new THREE.MeshBasicMaterial({ map: starTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false }));
  return <>{pts.map((p, i) => { const k = Math.max(0, Math.sin(f / (5.5 + (i % 4)) + i * 2.1)) ** 3; return k < 0.02 ? null : <mesh key={i} position={p} quaternion={q} scale={s * k * (0.7 + (i % 3) * 0.3)} material={m} layers={NOINK} renderOrder={9} geometry={memo("v11:glintGeo", () => new THREE.PlaneGeometry(1, 1))} />; })}</>;
};

// ---------------------------------------------------------------- the stuffed hoodie + pants (attached to the hero's bones)
type Mats = Record<string, THREE.Matrix4>;
const on = (b: THREE.Matrix4, p: V3, r: V3 = [0, 0, 0], s: number | V3 = 1) => b.clone().multiply(mtx(p, r, s));
/** a bundle standing on end, its printed face to the front (+z); tilt = leaning forward, roll = leaning sideways */
const RX90 = new THREE.Matrix4().makeRotationX(Math.PI / 2);
const face = (b: THREE.Matrix4, p: V3, tilt: number, roll: number, s: number, yaw = 0) => b.clone().multiply(mtx(p, [tilt, yaw, Math.PI / 2 + roll], s)).multiply(RX90);
const CORAL = "#e4573d";
/** k = hoodie 0..1, pk = pants 0..1, rip = 0..1 the front seam is torn (the sack goes limp with k) */
export const Stuffed: React.FC<{ m: Mats; k: number; pk: number; rip?: number; top: string; jeans: string; f: number }> = ({ m, k, pk, rip = 0, top, jeans }) => {
  const s = (a: number) => a * ss(0, 1, k), K = ss(0, 1, k), out: THREE.Matrix4[] = [];
  if (k > 0.25 && rip < 0.5) { const q = ss(0.25, 0.7, k);   // bundles out of the collar
    for (const [x, r, t, d] of [[-0.13, 0.42, 0.1, 0.1], [0.125, -0.5, 0.05, 0.105], [0.0, 0.1, -0.2, -0.12]] as const) out.push(face(m.spine, [x, 0.235 + 0.07 * q, d], 0.12 + t, r, 0.8)); }
  if (k > 0.5 && rip < 0.5) for (const [x, r] of [[-0.12, 0.3], [0.1, -0.25]] as const) out.push(face(m.spine, [x, -0.2, 0.215], -0.1, r, 0.8));   // under the hem
  if (pk > 0.3) { const q = ss(0.3, 1, pk); for (const [b, sx] of [["hipL", 1], ["hipR", -1]] as const) { out.push(on(m[b], [sx * (0.12 + 0.02 * q), 0.03 + 0.05 * q, 0.03], [0, Math.PI / 2, Math.PI / 2 - sx * 0.15], 0.75)); out.push(face(m[b], [sx * 0.07, 0.02 + 0.05 * q, 0.135], 0, sx * 0.25, 0.75)); } }
  const lump = tRbox(0.17, 0.05, 0.09, 0.018);
  return (<>
    {k > 0.02 ? <>
      <Toon geo={sblob(0.27, 0.225, 0.215, 2.5, 0.05, 71, 40)} color={top} matrix={on(m.spine, [0, 0.045, 0.02 + s(0.03)], [0, 0, 0], [0.64 + 0.4 * K, 0.78 + 0.26 * K, 0.5 + 0.56 * K])} seed={5} />
      <Toon geo={ring(0.2, 0.16, 0.05, 0.02, 0.02, 4, 2.6)} color={top} matrix={on(m.spine, [0, -0.135 - 0.04 * K, 0.02 + s(0.03)], [0, 0, 0], [0.85 + 0.22 * K, 1, 0.72 + 0.4 * K])} hull={0.8} seed={7} />
      {K > 0.45 ? ([[0.13, 0.1, 0.205, 0.5, 0.35], [-0.14, 0.02, 0.2, -0.4, -0.5], [0.02, -0.06, 0.232, 0, 0.15], [-0.05, 0.17, 0.2, -0.15, 0.7], [0.262, 0.02, 0.04, 1.5, 0.5], [-0.262, 0.07, 0.03, -1.5, -0.3]] as number[][]).map(([x, y, z, ry, rz], i) => { const q = ss(0.45, 1, K); return <Toon key={i} geo={lump} color={top} matrix={on(m.spine, [x * (0.9 + 0.11 * q), y, z * (0.9 + 0.13 * q) + 0.02], [0, ry, rz], 0.85 + 0.15 * q)} hull={0.55} seed={11 + i} />; }) : null}
    </> : null}
    {pk > 0.02 ? ([["hipL", "knL"], ["hipR", "knR"]] as const).map(([h, kn], i) => { const q = ss(0, 1, pk), sx = i ? -1 : 1; return <React.Fragment key={h}>
      <Toon geo={sblob(0.135, 0.185, 0.135, 2.4, 0.06, 31 + i, 32)} color={jeans} matrix={on(m[h], [sx * 0.022 * q, -0.165, 0.005], [0, 0, 0], [0.66 + 0.36 * q, 0.9 + 0.12 * q, 0.66 + 0.36 * q])} seed={21 + i} />
      <Toon geo={sblob(0.1, 0.13, 0.1, 2.4, 0.06, 41 + i, 28)} color={jeans} matrix={on(m[kn], [sx * 0.012 * q, -0.17, -0.005], [0, 0, 0], [0.7 + 0.34 * q, 1, 0.7 + 0.34 * q])} seed={23 + i} hull={0.8} />
    </React.Fragment>; }) : null}
    <Bundles list={out} />
    {rip > 0.02 ? <Tear m={m.spine} rip={rip} k={K} top={top} /> : null}
  </>);
};
const TORSO: [number, number][] = [[0.172, -0.136], [0.176, -0.08], [0.172, 0.0], [0.172, 0.1], [0.174, 0.19], [0.166, 0.25], [0.142, 0.29]];
const torsoR = (y: number) => { for (let i = 1; i < TORSO.length; i++) if (y <= TORSO[i][1]) { const [r0, y0] = TORSO[i - 1], [r1, y1] = TORSO[i]; return r0 + ((r1 - r0) * Math.max(0, y - y0)) / (y1 - y0); } return 0.142; };
const front = (y: number, x: number) => { const r = torsoR(y), u = Math.min(0.98, Math.abs(x) / r); return r * 0.66 * Math.pow(1 - u ** 3, 1 / 3); };
/** the torn front: a jagged hole down the middle (the cream tee under it) and flaps of the hoodie curling off its edge; on the body, or on the swollen sack */
const Tear: React.FC<{ m: THREE.Matrix4; rip: number; k: number; top: string }> = ({ m, rip, k, top }) => {
  const r = rng(13), n = 22, w = 0.072 * ss(0, 1, rip) + 0.004, h = 0.15, cy = 0.1, zAt = (x: number, y: number) => {
    const A = 0.27 * (0.64 + 0.4 * k), B = 0.225 * (0.78 + 0.26 * k), C = 0.215 * (0.5 + 0.56 * k), q = 1 - Math.abs(x / A) ** 2.5 - Math.abs((y - 0.045) / B) ** 2.5;
    return Math.max(front(y, x), k > 0.02 && q > 0 ? 0.02 + 0.03 * k + C * q ** 0.4 : 0); };
  const edge = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, j = i % 2 ? 1.18 : 0.78 + r() * 0.12; return [Math.sin(a) * w * j, cy + Math.cos(a) * h * (0.92 + (j - 1) * 0.3)] as [number, number]; });
  const geo = new THREE.BufferGeometry(), P: number[] = [], R = 5;
  const pt = (i: number, u: number): V3 => { const x = edge[i % n][0] * u, y = cy + (edge[i % n][1] - cy) * u; return [x, y, zAt(x, y) + 0.011]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < R; j++) { const a = pt(i, j / R), b = pt(i, (j + 1) / R), c = pt(i + 1, (j + 1) / R), d = pt(i + 1, j / R); P.push(...a, ...b, ...c, ...a, ...c, ...d); }
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.computeVertexNormals();
  const flap = facets("v11:flap", [[-0.026, 0, 0], [0.026, 0, 0], [0.004, 0.062, 0.014], [0, 0.004, -0.008], [0, 0.02, 0.012]]);
  return (<>
    <group matrixAutoUpdate={false} matrix={m}>
      <mesh geometry={geo} layers={NOINK} receiveShadow material={memo("v11:tee", () => std("#fff3da", 0.9, 0, { side: THREE.DoubleSide, emissive: new THREE.Color("#c9b48c"), emissiveIntensity: 0.55 }))} />
    </group>
    {edge.map(([x, y], i) => { if (i % 2) return null; const a = Math.atan2(x / w, (y - cy) / h); return <Toon key={i} geo={flap} color={top} matrix={on(m, [x * 1.1, y, zAt(x, y) + 0.016], [0.55 * Math.cos(a), 0.7 * Math.sin(a), -a], 0.75 + 0.35 * rip)} hull={0.5} seed={40 + i} shadows={false} />; })}
  </>);
};
void blob3; void CORAL; void BUN;
