// What If 20 "Copy Yourself" (agent R): the candy store at night, c1 and c1b. Metres, y up, floor 0. Pure functions of the frame.
//   back wall z = -1.6 with two rows of clear gravity bins (BIN(i, row)), a counter (top y 0.86, front edge z -0.95) with lollipop jars, a pink and cream striped awning over it, a dark plum checker floor.
//   <CandyStore level? lever?/>   the set; level 0..1 = how full THE bin (HERO_BIN, lower row) still is, lever 0..1 = its handle is down
//   <StoreGlow target size? dim?/>  the light: warm show lamps under the awning, blue night from the shop window
//   <Pillow20 .../>  the pillowcase: open and filling (mode "open") or tied, bigger than a man (mode "sack")
//   <Avalanche t/>   the candy that pours out of THE bin into the pillowcase and over its rim (t = frames since the hatch opened)
//   <Trail from to/>, <Wrapped m color/>  loose candy on the floor, one wrapped candy
import React from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { LookRig } from "../../engine/rig";
import { memo, rng } from "../util";
import { add, box, canvasTex, cyl, glow, mergeAll, Parts, plane, rbox, std, V3 } from "../ten/motelKit";
import { Backdrop, clamp01, Inst, lerp, setInst, setInstColor, ss } from "../usb/kitB";
import { StaticParts } from "../sleep/nightsKit";

const TAU = Math.PI * 2, HP = Math.PI / 2;
const M = <T extends THREE.Material>(k: string, make: () => T): T => memo(`cp20m:${k}`, make);
const G = <T extends THREE.BufferGeometry>(k: string, make: () => T): T => memo(`cp20g:${k}`, make);
export const SHOP = { x0: -3.1, x1: 3.1, z0: -1.6, z1: 4, h: 2.95, top: 0.86, edge: -0.95 };
/** the bins: columns i = 0..13, rows 0 (lower) and 1 */
const BW = 0.36, BH = 0.5, BD = 0.3, PITCH = 0.415, ROW = [1.17, 1.83], ZF = -1.23;
const binX = (i: number) => (i - 7) * PITCH;
export const HERO_BIN = 7;                                                    // its centre is x = 0
export const CHUTE: V3 = [0, 1.115, -0.93];
/** the hinge of the big lever */
const HUB: V3 = [0.2, 1.43, -1.2];
export const leverAt = (k: number): V3 => { const a = lerp(0.62, -0.75, k); return [HUB[0], HUB[1] + 0.23 * Math.sin(a), HUB[2] + 0.23 * Math.cos(a)]; };
const RAINBOW = ["#ff4f7b", "#ffb21c", "#39c46a", "#2f9df0", "#a35be0", "#ff7a2a", "#ffe04a"];
type Kind = "ball" | "bean" | "wrap" | "gummy" | "mint";
const MIX: [Kind, string[]][] = [
  ["bean", RAINBOW], ["ball", ["#ff5c8a", "#ff9ab8", "#ffd3de"]], ["gummy", ["#37c26b", "#b8e04a", "#f7d23c"]], ["wrap", ["#ffc22e", "#ff8a1f"]], ["ball", ["#38a5f2", "#8fd3ff", "#ffffff"]], ["mint", ["#e8323c", "#ffffff"]],
  ["wrap", ["#c04ae0", "#7d4be8"]], ["ball", RAINBOW], ["gummy", ["#ff4a4a", "#ff7a2a", "#ffb01c"]], ["bean", ["#38c0b0", "#8fe6d6", "#fff2b0"]], ["wrap", ["#ff4f7b", "#ffffff"]], ["ball", ["#ffd42e", "#ffef9a", "#ff9e1c"]], ["bean", ["#7a48d8", "#c79af4", "#ff7ac0"]], ["gummy", ["#2f9df0", "#39c46a"]],
];
const kindGeo = (k: Kind) => G(`k:${k}`, () => {
  if (k === "ball") return new THREE.SphereGeometry(1, 12, 9);
  if (k === "bean") { const g = new THREE.CapsuleGeometry(0.68, 0.85, 4, 10); return g; }
  if (k === "gummy") { const g = new THREE.SphereGeometry(1, 10, 8), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const f = (v: number) => Math.sign(v) * Math.abs(v) ** 0.5 * 0.86; p.setXYZ(i, f(p.getX(i)), f(p.getY(i)), f(p.getZ(i))); } g.computeVertexNormals(); return g; }
  if (k === "mint") { const g = new THREE.CylinderGeometry(1, 1, 0.62, 16); g.rotateX(HP); return g; }
  return wrapGeo();
});
/** a wrapped candy along x: a ball and two pleated paper fans (unit = the radius of the ball) */
const wrapGeo = () => G("wrap", () => { const P: Parts = {}, b = new THREE.SphereGeometry(1, 14, 10); b.scale(1.18, 0.95, 0.95); add(P, "a", b); for (const s of [-1, 1]) { const c = new THREE.ConeGeometry(0.98, 1.05, 10, 1, true), p = c.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const q = i % 2 ? 1 : 0.72; p.setXYZ(i, p.getX(i) * q, p.getY(i), p.getZ(i) * q); } c.computeVertexNormals(); c.rotateZ(s * HP); c.translate(s * 1.52, 0, 0); add(P, "a", c); } return mergeAll(P.a); });
const candyMat = () => M("candy", () => std("#ffffff", 0.32, 0, { envMapIntensity: 1.5, side: THREE.DoubleSide }));

type One = { p: V3; r: V3; s: number; c: string };
/** the candy one can see in a bin: two layers behind the front glass and a heap on top (bin space: x centre, y from the bottom, z from the front glass inward) */
const binFill = (mix: [Kind, string[]], seed: number, level: number): One[] => {
  const r = rng(seed * 13 + 5), out: One[] = [], R = 0.0225, w = BW / 2 - 0.035, top = (BH - 0.09) * level;
  for (let l = 0; l < 2; l++) for (let y = 0.03 + l * 0.018; y < top + 0.03; y += 0.036) for (let x = -w + (Math.round(y / 0.036) % 2) * 0.02; x <= w; x += 0.0405) {
    const h = top + 0.022 * Math.sin(x * 16 + seed) - y; if (h < 0) continue;
    out.push({ p: [x + (r() - 0.5) * 0.012, y + (r() - 0.5) * 0.01, -0.032 - l * 0.034 - r() * 0.01], r: [r() * 6, r() * 6, r() * 6], s: R * (0.92 + r() * 0.2), c: mix[1][Math.floor(r() * mix[1].length)] });
  }
  return out;
};
const fills = (skip: number) => memo(`cp20:fills${skip}`, () => { const by: Record<string, One[]> = {}; for (let row = 0; row < 2; row++) for (let i = 0; i < 15; i++) { if (row === 0 && i === skip) continue; const m = MIX[(i + row * 5) % MIX.length], x = binX(i), y = ROW[row]; for (const o of binFill(m, i + row * 20, 0.72 + 0.28 * ((i * 7 + row * 3) % 5) / 4)) (by[m[0]] ??= []).push({ ...o, p: [x + o.p[0], y + o.p[1], ZF + o.p[2]] }); } return by; });
const Heap: React.FC<{ list: One[]; kind: Kind; cast?: boolean }> = ({ list, kind, cast }) => <Inst geo={kindGeo(kind)} mat={candyMat()} count={list.length} cast={cast} receive fill={(im) => list.forEach((o, i) => { setInst(im, i, o.p, o.r, kind === "wrap" ? o.s * 0.8 : o.s); setInstColor(im, i, o.c); })} />;
const HERO_MIX: [Kind, string[]] = ["ball", RAINBOW];

// ================================================================ textures
const floorTex = () => canvasTex("cp20floor", 512, 512, (g) => { const r = rng(3); for (let i = 0; i < 4; i++) { const x = (i % 2) * 256, y = Math.floor(i / 2) * 256, d = (i + Math.floor(i / 2)) % 2; g.fillStyle = d ? "#33202f" : "#7a5263"; g.fillRect(x, y, 256, 256); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${d ? "120,80,110" : "240,200,210"},.05)`; g.beginPath(); g.ellipse(x + r() * 256, y + r() * 256, 10 + r() * 50, 5 + r() * 20, r() * 3, 0, 7); g.fill(); } g.strokeStyle = "rgba(20,10,18,.6)"; g.lineWidth = 3; g.strokeRect(x, y, 256, 256); } }, [1 / 0.8, 1 / 0.8]);
const wallTex = () => canvasTex("cp20wall", 256, 256, (g) => { g.fillStyle = "#2b7d7a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#348e8a"; g.fillRect(0, 0, 128, 256); g.fillStyle = "rgba(255,255,255,.05)"; g.fillRect(126, 0, 4, 256); }, [1 / 0.32, 1]);
const sheenTex = () => canvasTex("cp20sheen", 128, 192, (g) => { g.clearRect(0, 0, 128, 192); g.filter = "blur(1.5px)"; g.fillStyle = "rgba(255,255,255,.62)"; for (const [x, w] of [[14, 15], [38, 6]]) { g.beginPath(); g.moveTo(x + 34, 8); g.lineTo(x + 34 + w, 8); g.lineTo(x + w, 120); g.lineTo(x, 120); g.fill(); } g.filter = "none"; });
const swirl = (a: string, b: string) => canvasTex(`cp20sw${a}${b}`, 256, 256, (g) => { g.fillStyle = b; g.fillRect(0, 0, 256, 256); g.strokeStyle = a; g.lineWidth = 21; g.lineCap = "round"; g.beginPath(); for (let i = 0; i <= 220; i++) { const t = i / 220, q = t * TAU * 3.05, R = 4 + t * 122; const x = 128 + R * Math.cos(q), y = 128 + R * Math.sin(q); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); });
const exitTex = () => canvasTex("cp20exit", 256, 96, (g) => { g.fillStyle = "#0c5a37"; g.fillRect(0, 0, 256, 96); g.strokeStyle = "#d8ffe6"; g.lineWidth = 5; g.strokeRect(7, 7, 242, 82); g.fillStyle = "#f2fff6"; g.font = "900 62px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("EXIT", 152, 51); g.beginPath(); g.moveTo(24, 48); g.lineTo(52, 26); g.lineTo(52, 70); g.fill(); });

// ================================================================ the set
const scallop = (w: number, h: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, h); s.lineTo(-w / 2, 0); s.absarc(0, 0, w / 2, Math.PI, TAU, false); s.lineTo(w / 2, h); const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.001, bevelThickness: 0.001, bevelSegments: 1, curveSegments: 14 }); return g; };
const setParts = (): Parts => {
  const P: Parts = {}, { x0, x1, z0, z1, h, top, edge } = SHOP;
  box(P, "floor", [x0, x1], [-0.06, 0], [z0, z1]); box(P, "ceil", [x0, x1], [h, h + 0.05], [z0, z1]);
  box(P, "wall", [x0, x1], [0, h], [z0 - 0.1, z0]); box(P, "wall", [x0 - 0.1, x0], [0, h], [z0 - 0.1, z1]); box(P, "wall", [x1, x1 + 0.1], [0, h], [z0 - 0.1, z1]);
  // the counter: cream panels, a wooden top, a brass foot rail
  box(P, "cab", [x0, x1], [0.1, top - 0.03], [z0, edge - 0.06]); box(P, "kick", [x0, x1], [0, 0.12], [z0, edge - 0.12]); rbox(P, "top", [0, top - 0.02, (z0 + edge) / 2], [x1 - x0, 0.045, edge - z0 + 0.02], 0.012);
  for (let i = 0; i < 15; i++) rbox(P, i % 2 ? "panA" : "panB", [binX(i), 0.47, edge - 0.055], [PITCH - 0.05, 0.6, 0.03], 0.012);
  // the bins: clear boxes with bright edges, a steel lid and base, a chute with a lever, a price card
  for (let row = 0; row < 2; row++) { const y = ROW[row]; box(P, "back", [x0, x1], [y - 0.02, y + BH + 0.02], [z0, ZF - BD + 0.02]);
    for (let i = 0; i < 15; i++) { const x = binX(i), hw = BW / 2, hero = i === HERO_BIN && row === 0;
      rbox(P, "steel", [x, y + BH + 0.018, ZF - BD / 2], [BW + 0.02, 0.04, BD + 0.03], 0.01); rbox(P, "steel", [x, y - 0.018, ZF - BD / 2], [BW + 0.02, 0.045, BD + 0.03], 0.01);
      for (const s of [-1, 1]) { rbox(P, "edge", [x + s * (hw - 0.006), y + BH / 2, ZF], [0.016, BH - 0.01, 0.016], 0.005); box(P, "side", [x + s * (hw - 0.012) - 0.004, x + s * (hw - 0.012) + 0.004], [y + 0.01, y + BH - 0.01], [ZF - BD + 0.03, ZF - 0.01]); }
      if (!hero) box(P, `core${(i + row * 5) % MIX.length}`, [x - hw + 0.03, x + hw - 0.03], [y + 0.012, y + 0.62 * (BH - 0.09)], [ZF - BD + 0.04, ZF - 0.085]);
      const g = new THREE.PlaneGeometry(BW - 0.03, BH - 0.02); g.translate(x, y + BH / 2, ZF + 0.004); add(P, "sheen", g);
      // the chute: a steel mouth under the front, the lever beside it
      const c = new THREE.CylinderGeometry(0.062, 0.05, 0.13, 20, 1, true); c.rotateX(1.05); c.translate(x, y - 0.05, ZF + 0.055); if (!hero) add(P, "steelD", c);
      if (!hero) { rbox(P, "lever", [x + 0.115, y + 0.1, ZF + 0.03], [0.016, 0.1, 0.016], 0.006); const b = new THREE.SphereGeometry(0.021, 14, 10); b.translate(x + 0.115, y + 0.155, ZF + 0.04); add(P, "knob", b); }
      rbox(P, i % 3 ? "cardA" : "cardB", [x - 0.09, y + 0.045, ZF + 0.02], [0.11, 0.07, 0.008], 0.003); box(P, "ink", [x - 0.125, x - 0.055], [y + 0.047, y + 0.056], [ZF + 0.0245, ZF + 0.0265]); box(P, "ink", [x - 0.115, x - 0.065], [y + 0.03, y + 0.037], [ZF + 0.0245, ZF + 0.0265]);
    } }
  // the awning: sloped stripes and a scalloped valance, a hidden row of show lamps
  const ya = 2.72, yb = 2.5, za = z0, zb = -0.72, sl = Math.hypot(ya - yb, zb - za), an = Math.atan2(ya - yb, zb - za), sw = 0.24;
  for (let i = 0; i < 26; i++) { const x = x0 + sw / 2 + i * sw, k = i % 2 ? "awA" : "awB", g = new THREE.BoxGeometry(sw - 0.002, 0.018, sl); g.rotateX(an); g.translate(x, (ya + yb) / 2, (za + zb) / 2); add(P, k, g); const v = scallop(sw - 0.002, 0.12); v.translate(x, yb - 0.115, zb - 0.004); add(P, k, v); }
  for (let i = 0; i < 15; i++) { cyl(P, "lampB", [binX(i), 2.41, -0.98], 0.05, 0.03, 0.07, 16); const b = new THREE.SphereGeometry(0.04, 14, 10); b.translate(binX(i), 2.402, -0.98); add(P, "bulb", b); } box(P, "steelD", [x0, x1], [2.475, 2.495], [-1.0, -0.96]);
  // THE bin's own bigger chute
  const c = new THREE.CylinderGeometry(0.105, 0.075, 0.3, 26, 1, true); c.rotateX(1.12); c.translate(0, 1.16, -1.09); add(P, "steelD", c); const e = new THREE.TorusGeometry(0.105, 0.009, 10, 30); e.rotateX(1.12 - HP); e.translate(0, 1.16 + 0.15 * Math.cos(1.12), -1.09 + 0.15 * Math.sin(1.12)); add(P, "steel", e);
  // the gumball machine
  const gx = GUM[0], gz = GUM[2]; cyl(P, "red", [gx, 0, gz], 0.19, 0.16, 0.05, 28); cyl(P, "red", [gx, 0.05, gz], 0.05, 0.04, 0.72, 18); cyl(P, "red", [gx, 0.76, gz], 0.11, 0.15, 0.2, 28); rbox(P, "steel", [gx, 0.86, gz + 0.135], [0.1, 0.12, 0.04], 0.012); cyl(P, "steelD", [gx, 0.87, gz + 0.155], 0.026, 0.026, 0.03, 16, [HP, 0, 0]); cyl(P, "red", [gx, 1.33, gz], 0.1, 0.07, 0.05, 28);
  // skirting on the free wall over the awning: a shelf line
  box(P, "steelD", [x0, x1], [2.72, 2.745], [z0, z0 + 0.05]);
  plane(P, "exit", [-1.02, 2.27, -0.88], 0.36, 0.135); 
  return P;
};
export const GUM: V3 = [1.12, 0, -0.6];
const setMats = (): Record<string, THREE.Material> => memo("cp20:mats", () => ({
  floor: std("#ffffff", 0.32, 0, { map: floorTex(), envMapIntensity: 0.8 }), ceil: std("#3a4a55", 0.95), wall: std("#ffffff", 0.9, 0, { map: wallTex() }), cab: std("#e9d2bd", 0.7), kick: std("#2a1a22", 0.8), top: std("#9a5a34", 0.45), panA: std("#f4e3cd", 0.6), panB: std("#f08aa4", 0.6),
  back: std("#173f42", 0.9), steel: std("#d5dbe0", 0.3, 0.3), side: std("#9fd6dc", 0.08, 0, { transparent: true, opacity: 0.22, depthWrite: false }), steelD: std("#b9c3cb", 0.38, 0.15, { envMapIntensity: 1.6, side: THREE.DoubleSide }), edge: std("#d8f3f7", 0.12, 0, { emissive: new THREE.Color("#a8dfe8"), emissiveIntensity: 0.35 }), lever: std("#c4ccd4", 0.3, 0.6), knob: std("#e8323c", 0.35), cardA: std("#fff6dc", 0.8), cardB: std("#ffe04a", 0.8), ink: std("#3b2430", 0.9),
  sheen: new THREE.MeshBasicMaterial({ map: sheenTex(), transparent: true, opacity: 0.34, depthWrite: false }), awA: std("#fff0dc", 0.85), awB: std("#e8496f", 0.85), lampB: std("#c9a24a", 0.35, 0.6), bulb: glow("#ffdf9e", 3.4), red: std("#d8283a", 0.35),
  exit: new THREE.MeshBasicMaterial({ map: exitTex(), color: new THREE.Color("#ffffff").multiplyScalar(1.5) }), ...Object.fromEntries(MIX.map(([, c], i) => [`core${i}`, std(c[0], 0.8)])),
}));
const JARS: [number, string, string][] = [[-1.47, "#ff4f7b", "#ffffff"], [-0.85, "#2f9df0", "#fff3c4"], [0.84, "#39c46a", "#ffffff"], [1.68, "#ff9a1c", "#fff0b8"], [-2.1, "#a35be0", "#ffffff"]];
const JZ = -1.06;
/** a glass jar with seven big lollipops */
const Jar: React.FC<{ x: number; a: string; b: string }> = ({ x, a, b }) => { const pops = memo(`cp20:pops${x}`, () => { const r = rng(Math.round(x * 100) + 400); return Array.from({ length: 7 }, (_, i) => ({ dx: ((i % 4) - 1.5) * 0.047 + (i > 3 ? 0.024 : 0), y: i > 3 ? 0.4 + 0.03 * r() : 0.29 + 0.035 * r(), z: i > 3 ? -0.03 : 0.028, t: (((i % 4) - 1.5) * 0.047 + (i > 3 ? 0.024 : 0)) * -2.2, q: r() * 6 })); }); return (<group position={[x, SHOP.top + 0.003, JZ]}>
  <mesh geometry={G("jar", () => new THREE.LatheGeometry(([[0, 0.004], [0.088, 0.004], [0.098, 0.018], [0.1, 0.17], [0.084, 0.205], [0.088, 0.222]] as [number, number][]).map(([q, y]) => new THREE.Vector2(q, y)), 32))} material={M("jarG", () => std("#cfeef2", 0.05, 0, { transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2.2 }))} layers={NOINK} renderOrder={4} />
  <mesh position={[0, 0.215, 0]} rotation={[HP, 0, 0]} geometry={G("jarR", () => new THREE.TorusGeometry(0.088, 0.007, 8, 32))} material={setMats().edge} layers={NOINK} />
  {pops.map((o, i) => <group key={i} position={[o.dx * 0.5, 0.012, o.z]} rotation={[0, 0, o.t]}><mesh position={[0, o.y / 2, 0]} scale={[1, o.y, 1]} geometry={G("stick", () => new THREE.CylinderGeometry(0.0048, 0.0048, 1, 8))} material={M("stick", () => std("#fffaf0", 0.7))} castShadow layers={NOINK} /><mesh position={[0, o.y, 0]} rotation={[HP, 0, 0]} geometry={G("pop", () => new THREE.CylinderGeometry(0.047, 0.047, 0.018, 26))} material={[M(`popE${a}`, () => std(a, 0.3)), M(`popF${a}`, () => std("#ffffff", 0.25, 0, { map: swirl(a, b) })), M(`popF${a}`, () => std("#ffffff", 0.25, 0, { map: swirl(a, b) }))]} castShadow layers={NOINK} /></group>)}
</group>); };
export const CandyStore: React.FC<{ level?: number; lever?: number; jars?: boolean }> = ({ level = 1, lever = 0, jars = true }) => {
  const by = fills(HERO_BIN), L = leverAt(lever), hub = HUB, d = new THREE.Vector3(L[0] - hub[0], L[1] - hub[1], L[2] - hub[2]), q = Math.round(level * 24) / 24, hero = memo(`cp20:hero${q}`, () => binFill(HERO_MIX, 77, q).map((o) => ({ ...o, p: [o.p[0], ROW[0] + o.p[1], ZF + o.p[2]] as V3 })));
  return (<>
    <StaticParts id="cp20store" build={setParts} mats={setMats()} noCast={["floor", "ceil", "wall", "sheen", "side", "edge", "bulb", "exit", "ink", "awA", "awB", "lampB"]} noRecv={["sheen", "bulb", "exit"]} />
    {(Object.keys(by) as Kind[]).map((k) => <Heap key={k} kind={k} list={by[k]} />)}{hero.length ? <Heap kind={HERO_MIX[0]} list={hero} /> : null}
    <mesh position={[hub[0], hub[1], hub[2]]} geometry={G("hub", () => { const g = new THREE.CylinderGeometry(0.026, 0.026, 0.05, 18); g.rotateZ(HP); return g; })} material={setMats().steel} castShadow layers={NOINK} />
    <group matrixAutoUpdate={false} matrix={new THREE.Matrix4().compose(new THREE.Vector3(...hub), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1))}><mesh position={[0, 0.105, 0]} geometry={G("arm", () => new THREE.CylinderGeometry(0.012, 0.012, 0.21, 12))} material={setMats().lever} castShadow layers={NOINK} /><mesh position={[0, 0.23, 0]} rotation={[0, 0, HP]} geometry={G("grip", () => new THREE.CapsuleGeometry(0.022, 0.15, 6, 16))} material={setMats().knob} castShadow layers={NOINK} /></group>
    {jars ? JARS.map(([x, a, b]) => <Jar key={x} x={x} a={a} b={b} />) : null}
    <Inst geo={kindGeo("ball")} mat={candyMat()} count={260} receive fill={(im) => { const r = rng(8); for (let i = 0; i < 260; i++) { const y = -0.9 + (i / 260) * 1.45, a = i * 2.4, R = Math.sqrt(Math.max(0, 1 - y * y)) * 0.158; setInst(im, i, [GUM[0] + R * Math.cos(a), 1.145 + y * 0.158, GUM[2] + R * Math.sin(a)], [0, 0, 0], 0.0215); setInstColor(im, i, RAINBOW[Math.floor(r() * 7)]); } }} />
    <mesh position={[GUM[0], 1.145, GUM[2]]} geometry={G("globe", () => new THREE.SphereGeometry(0.2, 36, 24))} material={M("globe", () => std("#d8f3f7", 0.04, 0, { transparent: true, opacity: 0.2, depthWrite: false, envMapIntensity: 2.4 }))} layers={NOINK} renderOrder={5} />
  </>);
};
/** the light of the store at night: warm lamps on the candy, blue from the street window behind the camera; dim 0..1 scales the warm part */
export const StoreGlow: React.FC<{ target: V3; size?: number; dim?: number; keyDir?: V3; keyI?: number; keyColor?: string; fillI?: number }> = ({ target, size = 1.8, dim = 1, keyDir = [-0.55, 0.95, 0.75], keyI = 2.2, keyColor = "#ffdcae", fillI = 0.5 }) => (<>
  <LookRig look="interior" background={false} sunWorld={keyDir} target={target} shadowSize={size} keyColor={keyColor} keyI={keyI} sky="#8fa6e0" ground="#6a4356" fillI={fillI} />
  <Backdrop color="#101a38" /><HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.3} />
  {[-1.5, 0, 1.5].map((x) => <pointLight key={x} position={[x, 2.25, -0.86]} color="#ffc471" intensity={2.7 * dim} distance={3.4} decay={1.5} />)}
  <pointLight position={[2.4, 1.9, 1.6]} color="#5f86ff" intensity={3.2} distance={5} decay={1.4} />
</>);

// ================================================================ the pillowcase
const pillowTex = () => canvasTex("cp20pillow", 512, 512, (g) => { g.fillStyle = "#f7f1e4"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) { g.fillStyle = "#5f8fd0"; g.fillRect(i * 64 + 8, 0, 20, 512); g.fillStyle = "#a9c6ea"; g.fillRect(i * 64 + 40, 0, 6, 512); } g.fillStyle = "#f7f1e4"; g.fillRect(0, 0, 512, 62); g.fillStyle = "#5f8fd0"; g.fillRect(0, 52, 512, 9); });
const pillowMat = () => M("pillow", () => std("#ffffff", 0.92, 0, { map: pillowTex(), side: THREE.DoubleSide }));
/** rings from the hem (v = 0) to the bottom; prof(v) = [y, rx, rz, dx, dz], folds(v) = the depth of the creases */
const sackGeo = (prof: (v: number) => [number, number, number, number, number], folds: (v: number) => number, seed: number, nv = 46, nu = 84, lump = 0) => {
  const pos: number[] = [], uv: number[] = [], ix: number[] = [];
  for (let j = 0; j <= nv; j++) { const v = j / nv, [y, rx, rz, dx, dz] = prof(v), fo = folds(v); for (let i = 0; i <= nu; i++) { const a = ((i % nu) / nu) * TAU, k = 1 + fo * (0.55 * Math.sin(a * 9 + seed + 1.6 * Math.sin(v * 4)) + 0.45 * Math.sin(a * 14 + seed * 2 + v * 3)) + 0.035 * Math.sin(a * 3 + v * 6 + seed) * Math.sin(v * 3.1) + lump * ss(0.2, 0.4, v) * (Math.sin(a * 11 + 3 * Math.sin(v * 17)) * Math.sin(v * 37 + 2 * Math.sin(a * 5)) + 0.8 * Math.sin(a * 6 + v * 13)), q = (t: number) => Math.sign(t) * Math.abs(t) ** 0.88; pos.push(dx + rx * k * q(Math.cos(a)), y, dz + rz * k * q(Math.sin(a))); uv.push((i / nu) * 2, 1 - v); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const n = g.attributes.normal as THREE.BufferAttribute; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } return g;
};
/** the open mouth of the pillowcase (world) and its half sizes */
export const MOUTH = { p: [0.0, 1.0, -0.7] as V3, rx: 0.2, rz: 0.165 };
/** open: it stands on the floor, the hem held up at MOUTH; fill 0..1 swells the belly */
export const PillowOpen: React.FC<{ fill: number }> = ({ fill }) => {
  const q = Math.round(clamp01(fill) * 12) / 12;
  return <mesh position={[MOUTH.p[0], 0, MOUTH.p[2]]} geometry={G(`open${q}`, () => sackGeo((v) => { const y = lerp(MOUTH.p[1], 0.012, v), b = Math.sin(Math.PI * clamp01(v * 1.02) ** 1.15), e = 1 - ss(0.93, 1, v) * 0.55; return [y, (MOUTH.rx - 0.035 * v + (0.06 + 0.1 * q) * b) * e, (MOUTH.rz - 0.03 * v + (0.03 + 0.06 * q) * b) * e, 0, 0.05 * b * q]; }, (v) => 0.03 + 0.05 * ss(0, 0.2, v) * (1 - 0.6 * q) * (1 - ss(0.75, 1, v)), 2))} material={pillowMat()} castShadow receiveShadow layers={NOINK} />;
};
/** the heap that shows in the mouth: h 0..1 */
export const MouthHeap: React.FC<{ h: number }> = ({ h }) => h <= 0.02 ? null : <Inst geo={kindGeo("ball")} mat={candyMat()} count={210} cast receive fill={(im) => { const r = rng(31); for (let i = 0; i < 210; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 210), y = MOUTH.p[1] - 0.17 + h * (0.17 + 0.13 * (1 - q * q)) + (r() - 0.5) * 0.014; setInst(im, i, [MOUTH.p[0] + q * (MOUTH.rx - 0.022) * Math.cos(a), y, MOUTH.p[2] + q * (MOUTH.rz - 0.022) * Math.sin(a)], [0, 0, 0], 0.0235 * (0.95 + 0.15 * r())); setInstColor(im, i, RAINBOW[Math.floor(r() * 7)]); } }} />;
/** full and tied, bigger than a man: origin = the twisted neck, it hangs along -y; k = its size, wob = a wobble in radians */
export const Sack: React.FC<{ matrix: THREE.Matrix4; k?: number }> = ({ matrix, k = 1 }) => (<group matrixAutoUpdate={false} matrix={matrix.clone().multiply(new THREE.Matrix4().makeScale(k, k, k))}>
  <mesh geometry={G("sack", () => sackGeo((v) => { if (v < 0.12) { const u = v / 0.12; return [lerp(0.12, 0, u), lerp(0.085, 0.045, ss(0, 1, u)), lerp(0.075, 0.045, ss(0, 1, u)), 0, 0]; } const u = (v - 0.12) / 0.88, w = 0.045 + 0.5 * ss(0, 0.42, u) + 0.02 * u, d = 0.045 * (1 - u) + 0.45 * Math.sin(Math.PI * Math.min(1, u) ** 1.25) ** 0.75; return [-1.2 * u, w - 0.05 * Math.sin(Math.PI * clamp01((u - 0.55) / 0.45)), Math.max(0.006, d), 0, 0]; }, (v) => (v < 0.12 ? 0.16 : 0.15 * (1 - ss(0.12, 0.55, v)) + 0.016), 5, 90, 150, 0.026))} material={pillowMat()} castShadow receiveShadow layers={NOINK} />
  {/* lumps: the candy pushes from inside; a few pieces look out at the neck */}
  <mesh position={[0, 0.005, 0]} rotation={[HP, 0, 0]} geometry={G("tie", () => new THREE.TorusGeometry(0.055, 0.014, 10, 30))} material={M("tie", () => std("#e8496f", 0.8))} castShadow layers={NOINK} />
</group>);

// ================================================================ loose candy
const G0 = 9.8;
/** t = frames since the hatch opened */
export const Avalanche: React.FC<{ t: number }> = ({ t }) => {
  if (t <= 0) return null; const N = 620, s = t / 30;
  return <Inst geo={kindGeo("ball")} mat={candyMat()} count={N} cast receive fill={(im) => { const r = rng(52); for (let i = 0; i < N; i++) {
    const a = r(), b = r(), c = r(), d = r(), e = r(), born = (i / N) * 1.25, u = s - born, col = RAINBOW[Math.floor(e * 7)], R = 0.0225 * (0.95 + 0.15 * a); setInstColor(im, i, col); if (u < 0) { setInst(im, i, [0, -9, 0], [0, 0, 0], 0.0001); continue; }
    const an = a * TAU, q = Math.sqrt(b) * 0.082, p0: V3 = [CHUTE[0] + q * Math.cos(an), CHUTE[1] + 0.03 + q * Math.sin(an) * 0.45, CHUTE[2] - 0.05 + 0.03 * c], v: V3 = [(c - 0.5) * 0.42, 0.25 + 0.35 * d, 0.95 + 0.4 * (a - 0.4)], full = born > 0.42, yh = MOUTH.p[1] + (full ? 0.09 : -0.12);
    const th = (v[1] + Math.sqrt(v[1] * v[1] + 2 * G0 * Math.max(0.001, p0[1] - yh))) / G0;
    if (u < th) { setInst(im, i, [p0[0] + v[0] * u, p0[1] + v[1] * u - 0.5 * G0 * u * u, p0[2] + v[2] * u], [0, 0, 0], R); continue; }
    if (!full || c > 0.62) { setInst(im, i, [0, -9, 0], [0, 0, 0], 0.0001); continue; }
    // over the rim: one hop, the fall to the floor, two small bounces, then it rolls out
    const w = u - th, dir = -0.5 + (d - 0.35) * 4.4, sp = 0.62 + 0.5 * b, vx = Math.sin(dir) * sp, vz = Math.abs(Math.cos(dir)) * sp * 0.8 + 0.12, vy = 0.7 + 0.8 * a, x1 = p0[0] + v[0] * th, z1 = p0[2] + v[2] * th, t1 = (vy + Math.sqrt(vy * vy + 2 * G0 * (yh - R))) / G0; let y: number, k = w;
    if (w < t1) y = yh + vy * w - 0.5 * G0 * w * w; else { const w1 = w - t1, v1 = 1.5 * (0.7 + 0.5 * c), t2 = (2 * v1) / G0; y = R + (w1 < t2 ? v1 * w1 - 0.5 * G0 * w1 * w1 : 0); k = t1 + 0.5 * (1 - Math.exp(-2.2 * w1)); }
    setInst(im, i, [x1 + vx * k, y, z1 + vz * k], [0, 0, 0], R);
  } }} />;
};
/** pieces that lie on the floor already, along a path of floor points */
export const Trail: React.FC<{ path: V3[]; n?: number; w?: number; seed?: number }> = ({ path, n = 90, w = 0.16, seed = 4 }) => {
  const list = memo(`cp20:trail${JSON.stringify(path)}${n}${w}${seed}`, () => { const r = rng(seed), c = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p))); return Array.from({ length: n }, (_, i) => { const p = c.getPointAt(clamp01((i + r()) / n)), k: Kind = i % 5 === 0 ? "wrap" : "ball"; return { k, p: [p.x + (r() + r() - 1) * w, 0, p.z + (r() + r() - 1) * w] as V3, y: r() * 6, s: k === "wrap" ? 0.027 : 0.0245, c: RAINBOW[Math.floor(r() * 7)] }; }); });
  return <>{(["wrap", "ball"] as Kind[]).map((k) => { const L = list.filter((o) => o.k === k); return <Inst key={k} geo={kindGeo(k)} mat={candyMat()} count={L.length} cast receive fill={(im) => L.forEach((o, i) => { setInst(im, i, [o.p[0], o.s * 0.98, o.p[2]], [0, o.y, 0], o.s); setInstColor(im, i, o.c); })} />; })}</>;
};
/** one wrapped candy, r = the radius of its ball; its long axis is x */
export const Wrapped: React.FC<{ matrix: THREE.Matrix4; r?: number; color?: string }> = ({ matrix, r = 0.032, color = "#ffc22e" }) => <mesh matrixAutoUpdate={false} matrix={matrix.clone().multiply(new THREE.Matrix4().makeScale(r, r, r))} geometry={wrapGeo()} material={M(`wr${color}`, () => std(color, 0.35, 0, { side: THREE.DoubleSide }))} castShadow receiveShadow layers={NOINK} />;
