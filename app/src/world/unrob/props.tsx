// What If 17: the things people hold and what flies about: the wide dust mop, the big money bag, the flashlight, the velvet rope round the robbers, the cartoon cloud of the fight,
// the notepad, glass on the floor, a stack in the hands. Pure functions of the frame.
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { Parts, add, box, canvasTex, cyl, mergeAll, rbox, std } from "../ten/motelKit";
import { memo } from "../util";
import { Inst, V3, rng, setInst, ss } from "../usb/kitB";
import { mtx } from "../vault/props";
import { BUN, bunBand, bunGeo, cashMats } from "../vault/vaultSet";
import { bagTop, CashBag } from "../ten/money";
import { glowTex, Halo, Mt } from "./bank";
const TAU = Math.PI * 2;
const G = <T extends THREE.BufferGeometry>(k: string, make: () => T): T => memo(`w17p:${k}`, make);
const Mesh: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material | THREE.Material[]; cast?: boolean }> = ({ g, m, cast = true }) => <mesh geometry={g} material={m} castShadow={cast} receiveShadow layers={NOINK} frustumCulled={false} />;
/** a matrix from a point, an axis (local +y) and a side direction (local +x) */
export const axisM = (p: V3, y: V3, x: V3 = [1, 0, 0], s = 1) => { const Y = new THREE.Vector3(...y).normalize(), X = new THREE.Vector3(...x); X.addScaledVector(Y, -X.dot(Y)).normalize(); const Z = new THREE.Vector3().crossVectors(X, Y); return new THREE.Matrix4().makeBasis(X.multiplyScalar(s), Y.multiplyScalar(s), Z.multiplyScalar(s)).setPosition(...p); };

// ================================================================ the mop: a long pole (local +y), the wide head at the origin (along x), cotton strands all round
export const MOP = { len: 1.42, w: 0.6 };
const mopHead = () => G("mopHead", () => { const gs: THREE.BufferGeometry[] = [], r = rng(14); for (let i = 0; i < 74; i++) { const u = i / 74, a = u * TAU, x = Math.cos(a) * 0.27, z = Math.sin(a) * 0.05, L = 0.1 + 0.05 * r(), g = new THREE.CapsuleGeometry(0.0135, L, 3, 8); g.translate(0, -L / 2, 0); g.rotateX(0.95 * Math.sin(a) * 1.25 + (r() - 0.5) * 0.2); g.rotateZ(Math.cos(a) * 1.15 + (r() - 0.5) * 0.3); g.translate(x, 0.045 + r() * 0.012, z); gs.push(g); } return mergeAll(gs.map((g) => g.toNonIndexed())); });
/** the head is 6 cm high; put the origin 2 mm over the floor. flop = the strands lag behind a swing (radians) */
export const Mop: React.FC<{ matrix: THREE.Matrix4; tilt?: number; flop?: number }> = ({ matrix, tilt = 0, flop = 0 }) => {
  const P = memo("w17p:mop", () => { const a: Parts = {}; rbox(a, "head", [0, 0.055, 0], [0.56, 0.03, 0.1], 0.012); cyl(a, "steel", [0, 0.06, 0], 0.03, 0.022, 0.1, 18); cyl(a, "pole", [0, 0.13, 0], 0.0165, 0.0165, MOP.len - 0.13, 16); cyl(a, "grip", [0, MOP.len - 0.24, 0], 0.0205, 0.0205, 0.2, 16); const s = new THREE.SphereGeometry(0.0205, 14, 10); s.translate(0, MOP.len - 0.04, 0); add(a, "grip", s); return Object.fromEntries(Object.entries(a).map(([k, g]) => [k, mergeAll(g)])) as Record<string, THREE.BufferGeometry>; });
  return (<group matrixAutoUpdate={false} matrix={matrix}>
    <Mesh g={P.pole} m={Mt("mopPole", () => std("#e7b354", 0.5))} /><Mesh g={P.grip} m={Mt("mopGrip", () => std("#2f7fb8", 0.6))} /><Mesh g={P.steel} m={Mt("mopSteel", () => std("#c4ccdc", 0.35, 0.6))} />
    <group rotation={[tilt, 0, 0]}><Mesh g={P.head} m={Mt("mopHead", () => std("#2f7fb8", 0.6))} /><group rotation={[flop, 0, 0]}><Mesh g={mopHead()} m={Mt("mopCotton", () => std("#f4efe2", 0.95, 0, { emissive: new THREE.Color("#8d8a86"), emissiveIntensity: 0.18 }))} /></group></group>
  </group>);
};

// ================================================================ a held stack of bundles (origin = the middle of the bottom, long side along x)
export const Stack: React.FC<{ matrix: THREE.Matrix4; n?: number; skew?: number }> = ({ matrix, n = 4, skew = 0 }) => { const B = cashMats(), L = Array.from({ length: n }, (_, i) => matrix.clone().multiply(mtx([skew * 0.012 * i, i * (BUN.h + 0.001), 0], [0, skew * (i - n / 2) * 0.12, 0]))); const fill = (im: THREE.InstancedMesh) => L.forEach((m, i) => im.setMatrixAt(i, m)); return (<><Inst key={`a${n}`} geo={bunGeo()} mat={B.stack} count={n} cast receive fill={fill} /><Inst key={`b${n}`} geo={bunBand()} mat={B.band} count={n} fill={fill} /></>); };

// ================================================================ THE money bag: the canvas duffel of What If 04 with OUR green bundles in its open mouth (the same money as on the shelves).
// Bag space as in world/ten/money.tsx (L .68 along x, the top at y = bagTop(fill)); scale it with the matrix. handles = false: the lying handles are left out (they would cut through a window or a back)
const lootList = (fill: number, seed: number) => memo(`w17p:loot${fill}:${seed}`, () => { const r = rng(seed * 13 + 5), out: THREE.Matrix4[] = [], top = bagTop(fill) - 0.052; for (let L = 0; L < 2; L++) for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { const x = (i - 1) * 0.158 + (r() - 0.5) * 0.02, z = (k - 1) * 0.071 + (r() - 0.5) * 0.008; out.push(mtx([x, top + L * 0.021 - Math.abs(x) * 0.05 - Math.abs(z) * 0.12, z], [(r() - 0.5) * 0.16, (r() - 0.5) * 0.24, (r() - 0.5) * 0.16 - x * 0.2], 0.6)); } return out; });
export const LootBag: React.FC<{ matrix: THREE.Matrix4; fill?: number; open?: number; handles?: boolean; carry?: number; seed?: number }> = ({ matrix, fill = 1, open = 1, handles = true, carry = 0, seed = 1 }) => {
  const L = open >= 0.5 && fill > 0.3 ? lootList(fill, seed) : [], B = cashMats(), put = (im: THREE.InstancedMesh) => L.forEach((m, i) => im.setMatrixAt(i, m));
  return (<><group ref={(g: THREE.Group | null) => { const inner = g?.children[0]?.children[0]; if (!inner) return; const ms = inner.children.filter((o) => (o as THREE.Mesh).isMesh); if (ms.length > 3) ms[ms.length - 1].visible = handles; }}><CashBag matrix={matrix} fill={fill} open={open} carry={carry} seed={seed} /></group>
    {L.length ? <group matrixAutoUpdate={false} matrix={matrix}><Inst geo={bunGeo()} mat={B.stack} count={L.length} cast receive fill={put} /><Inst geo={bunBand()} mat={B.band} count={L.length} fill={put} /></group> : null}</>);
};

// ================================================================ a flashlight (axis +z), its cone of light
const coneTex = () => canvasTex("w17Cone", 64, 256, (g) => { const q = g.createLinearGradient(0, 256, 0, 0); q.addColorStop(0, "rgba(255,255,255,.95)"); q.addColorStop(0.35, "rgba(255,255,255,.34)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.clearRect(0, 0, 64, 256); g.fillStyle = q; g.fillRect(0, 0, 64, 256); });
export const Flash: React.FC<{ matrix: THREE.Matrix4; on?: number; len?: number }> = ({ matrix, on = 1, len = 2.6 }) => (<group matrixAutoUpdate={false} matrix={matrix}>
  <Mesh g={G("flash", () => { const P: Parts = {}; cyl(P, "a", [0, -0.09, 0], 0.017, 0.017, 0.13, 18); cyl(P, "a", [0, 0.035, 0], 0.018, 0.032, 0.05, 20); const g = mergeAll(P.a); g.rotateX(Math.PI / 2); return g; })} m={Mt("flash", () => std("#39414f", 0.4, 0.5))} />
  {on > 0.02 ? <><mesh position={[0, 0, 0.088]} geometry={G("flashL", () => new THREE.CircleGeometry(0.029, 24))} material={Mt("flashL", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff3d0").multiplyScalar(6) }))} layers={NOINK} />
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.09 + len / 2]} geometry={G(`cone${len}`, () => { const g = new THREE.CylinderGeometry(len * 0.24, 0.03, len, 40, 1, true); return g; })} material={memo(`w17p:cone${Math.round(on * 10)}`, () => new THREE.MeshBasicMaterial({ map: coneTex(), color: "#ffeec4", transparent: true, opacity: 0.17 * on, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))} layers={NOINK} renderOrder={5} /></> : null}
</group>);
export const FlashHalo: React.FC<{ p: V3; k?: number }> = ({ p, k = 1 }) => <Halo p={p} s={0.55 * k} c="#ffeec0" k={0.75} />;

// ================================================================ the velvet rope round the three robbers: five turns over an ellipse and a brass hook
export const RopeWrap: React.FC<{ p: V3; rx: number; rz: number; y0: number; turns?: number; gap?: number; breathe?: number }> = ({ p, rx, rz, y0, turns = 4, gap = 0.085, breathe = 0 }) => (<group position={[p[0], p[1] + y0, p[2]]} scale={[1 + breathe, 1, 1 + breathe]}>
  <Mesh g={G(`wrap${rx}:${rz}:${turns}:${gap}`, () => { const n = turns * 48, pts = Array.from({ length: n + 1 }, (_, i) => { const a = (i / 48) * TAU, w = 1 + 0.02 * Math.sin(a * 3 + 1); return new THREE.Vector3(Math.cos(a) * rx * w, (i / 48) * gap + 0.018 * Math.sin(a * 2 + 0.6), Math.sin(a) * rz * w); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.031, 12); })} m={Mt("velvet", () => std("#c02a38", 0.72, 0, { emissive: new THREE.Color("#5a0c14"), emissiveIntensity: 0.35 }))} />
</group>);

// ================================================================ the cartoon cloud of the fight: round puffs that boil, stars, bills
const puffGeo = () => G("puff", () => new THREE.IcosahedronGeometry(1, 4));
/** f = frames since it began; R = its radius; at = the centre */
export const Cloud: React.FC<{ f: number; at: V3; R?: number; grow?: number }> = ({ f, at, R = 0.85, grow = 1 }) => {
  const N = 58, r = rng(23), D = Array.from({ length: N }, () => ({ a: r() * TAU, b: Math.acos(2 * r() - 1), k: 0.55 + 0.5 * r(), s: 0.2 + 0.2 * r(), w: 0.8 + 1.4 * r(), ph: r() * TAU }));
  return (<>
    <Inst geo={puffGeo()} mat={Mt("puff", () => std("#f1ead9", 0.95, 0, { emissive: new THREE.Color("#8f8779"), emissiveIntensity: 0.32 }))} count={N} cast receive fill={(im) => D.forEach((d, i) => { const t = f / 30, a = d.a + 2.6 * t * d.w, q = R * d.k * grow * (0.9 + 0.13 * Math.sin(t * 13 * d.w + d.ph)); setInst(im, i, [at[0] + Math.sin(d.b) * Math.cos(a) * q * 1.12, Math.max(0.16, at[1] + Math.cos(d.b) * q * 0.86), at[2] + Math.sin(d.b) * Math.sin(a) * q * 0.8], [0, 0, 0], d.s * R * 1.25 * grow * (0.9 + 0.14 * Math.sin(t * 11 + d.ph))); })} />
    <Inst geo={G("star", () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, q = i % 2 ? 0.45 : 1; i ? s.lineTo(Math.sin(a) * q, Math.cos(a) * q) : s.moveTo(0, 1); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }); })} mat={Mt("star", () => std("#ffd23e", 0.35, 0.1, { emissive: new THREE.Color("#ffb400"), emissiveIntensity: 1.1 }))} count={9} cast fill={(im) => { for (let i = 0; i < 9; i++) { const t = ((f / 30) * 1.5 + i / 9) % 1, a = i * 2.4 + Math.floor((f / 30) * 1.5 + i / 9) * 1.1, q = R * (0.8 + 0.95 * t) * grow; setInst(im, i, [at[0] + Math.cos(a) * q, at[1] + 0.18 + Math.sin(a * 1.7) * q * 0.62 + 0.25 * t, at[2] + 0.55 + 0.25 * Math.sin(a)], [0, 0, f * 0.16 + i], 0.075 * Math.sin(Math.PI * t)); } }} />
  </>);
};
/** puffs of dust at a foot or a fall: t = seconds since */
export const Dust: React.FC<{ t: number; at: V3; k?: number; n?: number }> = ({ t, at, k = 1, n = 16 }) => { if (t <= 0 || t > 0.8) return null; const e = 1 - Math.exp(-5 * t); return <Inst geo={puffGeo()} mat={Mt("dust", () => std("#b9b2a6", 1))} count={n} fill={(im) => { const r = rng(9); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.5, q = (0.3 + 0.42 * e * (0.6 + 0.6 * r())) * k; setInst(im, i, [at[0] + Math.cos(a) * q, at[1] + 0.02 + 0.09 * e * r(), at[2] + Math.sin(a) * q], [0, 0, 0], Math.max(0.0001, (0.022 + 0.03 * r()) * k * (1 - ss(0.12, 0.62, t)))); } }} />; };

// ================================================================ the notepad and the pen (the page looks along +z, its top edge is +y)
const padTex = () => canvasTex("w17Pad", 512, 720, (g) => { g.fillStyle = "#fff6d8"; g.fillRect(0, 0, 512, 720); g.strokeStyle = "rgba(90,130,190,.45)"; g.lineWidth = 3; for (let y = 120; y < 720; y += 62) { g.beginPath(); g.moveTo(24, y); g.lineTo(488, y); g.stroke(); } g.strokeStyle = "rgba(205,60,60,.6)"; g.beginPath(); g.moveTo(74, 0); g.lineTo(74, 720); g.stroke(); });
/** the written lines; w = how much of the last line is there (0..1) */
const inkTex = (q: number) => canvasTex(`w17Ink${q}`, 512, 720, (g) => { g.clearRect(0, 0, 512, 720); g.fillStyle = "#1f2c5c"; g.textBaseline = "alphabetic"; g.font = "italic 700 47px 'Segoe Print', 'Comic Sans MS', cursive"; ["3 robbers", "1 hero", "1 mop"].forEach((t, i) => g.fillText(t, 92, 174 + i * 124)); g.save(); g.beginPath(); g.rect(0, 480, 92 + (330 * q) / 20, 240); g.clip(); g.fillText("3 AM ...", 92, 546); g.restore(); });
export const PAD = { w: 0.13, h: 0.183 };
export const Notepad: React.FC<{ matrix: THREE.Matrix4; w: number }> = ({ matrix, w }) => { const q = Math.round(Math.min(1, Math.max(0, w)) * 20); return (<group matrixAutoUpdate={false} matrix={matrix}>
  <Mesh g={G("padB", () => { const P: Parts = {}; rbox(P, "a", [0, 0, -0.006], [PAD.w + 0.008, PAD.h + 0.008, 0.012], 0.004); return mergeAll(P.a); })} m={Mt("padB", () => std("#2a2f3c", 0.6))} />
  <mesh position={[0, 0, 0.0025]} scale={[PAD.w, PAD.h, 1]} geometry={G("pl", () => new THREE.PlaneGeometry(1, 1))} material={Mt("pad", () => std("#ffffff", 0.9, 0, { map: padTex() }))} receiveShadow layers={NOINK} /><mesh position={[0, 0, 0.0035]} scale={[PAD.w, PAD.h, 1]} geometry={G("pl", () => new THREE.PlaneGeometry(1, 1))} material={Mt(`ink${q}`, () => std("#ffffff", 0.9, 0, { map: inkTex(q), transparent: true, depthWrite: false }))} layers={NOINK} renderOrder={1} />
  <Mesh g={G("padW", () => { const P: Parts = {}; for (let i = 0; i < 9; i++) { const g = new THREE.TorusGeometry(0.0065, 0.0016, 6, 16); g.rotateY(Math.PI / 2); g.translate((i - 4) * 0.0135, PAD.h / 2 + 0.001, 0); add(P, "a", g); } return mergeAll(P.a); })} m={Mt("padW", () => std("#c9d0de", 0.3, 0.7))} />
</group>); };
/** a pen, its tip at the origin, the body along +y */
export const Pen: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => (<group matrixAutoUpdate={false} matrix={matrix}><Mesh g={G("pen", () => { const P: Parts = {}; cyl(P, "a", [0, 0, 0], 0.001, 0.0052, 0.018, 14); cyl(P, "a", [0, 0.0175, 0], 0.0056, 0.0056, 0.115, 16); return mergeAll(P.a); })} m={Mt("pen", () => std("#d23a34", 0.35, 0.1))} /></group>);
void box; void glowTex;
