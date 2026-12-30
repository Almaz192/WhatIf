// What If 20 "Copy Yourself" (agent H): the big office copier and the paper double. Metres, y up; the copier's own frame = the world when `p` is left out. Pure functions of the frame.
//   body x -0.72 .. 1.02, z -0.36 .. 0.36, glass top y CP.glassY; the output bay stands in front on the right (z 0.36 .. 0.68, top y CP.slit.y) with ONE slit on top: a standing sheet rises out of it (what is
//   still inside is hidden by the bay and the floor). console with keys, a big green button and a lamp in front on the left.
//   <Copier p? yaw? lid={0 shut..1 open} scan={0..1 | null} glow={0..1} press={0..1} lamp={0..1} reams?/>   scan = where the bright bar is under the glass (null = off)
//   <PaperDouble P k sheet t lift?>figure in its own frame (feet at 0, facing +z)</PaperDouble>   P = rigid matrix; k = thickness 0..1 (0 = 1.5 cm flat print), sheet = the white rectangle behind him
//   <Scraps P t seed?/>  the short ring of torn paper, t = seconds since the pop
//   <FaceGlow p s k/>  the light of the bar on whatever is above it (people are printed and take no point lights)
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { Inst, rng, setInst } from "../usb/kitB";
import { Parts, PartsB, V3, add, box, canvasTex, clamp01, cyl, glow, lerp, rbox, ss, std } from "../death/kitB";
import { mtx } from "../vault/props";

export const CP = { glassY: 0.803, glass: { x: [-0.66, 0.3] as [number, number], z: [-0.29, 0.25] as [number, number] }, slit: { x: 0.55, y: 0.34, z: 0.53, w: 0.88 }, main: { x: [-0.72, 0.5] as [number, number], z: [-0.36, 0.36] as [number, number] }, right: 1.02, start: [-0.02, 0.775, 0.45] as V3 };
export const SHEET = { w: 0.86, h: 1.86 };
const HP = Math.PI / 2;
const M = <T extends THREE.Material>(k: string, f: () => T): T => memo(`w20cp:${k}`, f);

// ================================================================ pictures
/** the little screen: one man, an arrow, two men (no letters) */
const screenT = () => canvasTex("w20cpScreen", 512, 224, (g) => {
  g.fillStyle = "#0f3b46"; g.fillRect(0, 0, 512, 224); g.strokeStyle = "rgba(150,240,230,.35)"; g.lineWidth = 6; g.strokeRect(10, 10, 492, 204); g.fillStyle = "#a8fff0";
  const man = (x: number) => { g.beginPath(); g.arc(x, 70, 25, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - 30, 102, 60, 76, 20); g.fill(); }; man(90); man(338); man(418); g.fillRect(162, 112, 66, 20); g.beginPath(); g.moveTo(222, 86); g.lineTo(272, 122); g.lineTo(222, 158); g.fill();
});
const barT = () => canvasTex("w20cpBar", 256, 8, (g) => { const q = g.createLinearGradient(0, 0, 256, 0); q.addColorStop(0, "rgba(190,255,232,0)"); q.addColorStop(0.35, "rgba(190,255,232,.32)"); q.addColorStop(0.5, "rgba(236,255,248,1)"); q.addColorStop(0.65, "rgba(190,255,232,.32)"); q.addColorStop(1, "rgba(190,255,232,0)"); g.clearRect(0, 0, 256, 8); g.fillStyle = q; g.fillRect(0, 0, 256, 8); });
const haloT = () => canvasTex("w20cpHalo", 256, 256, (g) => { const q = g.createRadialGradient(128, 128, 3, 128, 128, 126); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(0.35, "rgba(255,255,255,.46)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.clearRect(0, 0, 256, 256); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
const reamT = () => canvasTex("w20cpReam", 64, 256, (g) => { g.fillStyle = "#f4efe2"; g.fillRect(0, 0, 64, 256); const r = rng(4); for (let y = 0; y < 256; y += 5) { g.fillStyle = `rgba(110,100,86,${0.12 + 0.2 * r()})`; g.fillRect(0, y, 64, 1.6); } });

// ================================================================ the machine
const mats = (): Record<string, THREE.Material> => memo("w20cp:mats", () => ({
  body: std("#d8ccb2", 0.62), body2: std("#c6b999", 0.66), grey: std("#8f8d88", 0.6), greyD: std("#5d5e62", 0.6), dark: std("#2c2e33", 0.6), hole: std("#0c0d10", 0.95), rubber: std("#26272b", 0.9), steel: std("#c4c8cc", 0.35, 0.6),
  deck: std("#4a4d52", 0.55), blue: std("#3b6ea0", 0.7), paper: new THREE.MeshStandardMaterial({ map: reamT(), roughness: 0.95 }), white: std("#fbf6ea", 0.9), pad: std("#f4efe4", 0.85), cord: std("#2c2e33", 0.75), key: std("#efe9da", 0.55), keyR: std("#d8543c", 0.5), keyY: std("#e6b23a", 0.5),
}));
const ream = (P: Parts, c: V3, yaw: number, wrap = true) => { rbox(P, "paper", [c[0], c[1] + 0.03, c[2]], [0.3, 0.058, 0.215], 0.003, yaw); if (wrap) rbox(P, "blue", [c[0], c[1] + 0.03, c[2]], [0.16, 0.0595, 0.2175], 0.003, yaw); };
const build = (): Parts => {
  const P: Parts = {}, [x0, x1] = CP.main.x, [z0, z1] = CP.main.z, R = CP.right;
  for (const x of [x0 + 0.1, 0.42, R - 0.1]) for (const z of [z0 + 0.09, z1 - 0.09]) { cyl(P, "rubber", [x - 0.02, 0.036, z], 0.036, 0.036, 0.04, 18, [0, 0, -HP]); box(P, "greyD", [x - 0.03, x + 0.03], [0.05, 0.1], [z - 0.03, z + 0.03]); }
  // the main cabinet, the darker plinth, the deck round the glass
  rbox(P, "greyD", [(x0 + x1) / 2, 0.12, 0], [x1 - x0 - 0.03, 0.09, z1 - z0 - 0.03], 0.015);
  rbox(P, "body", [(x0 + x1) / 2, 0.42, 0], [x1 - x0, 0.56, z1 - z0], 0.022);
  rbox(P, "body2", [(x0 + x1) / 2, 0.736, 0], [x1 - x0 + 0.03, 0.116, z1 - z0 + 0.03], 0.026);
  box(P, "greyD", [x0 + 0.01, x1 - 0.01], [0.688, 0.7], [z1 - 0.02, z1 + 0.004]);
  rbox(P, "deck", [(x0 + x1) / 2 - 0.03, 0.794, -0.02], [x1 - x0 - 0.1, 0.014, 0.6], 0.004);
  // three paper drawers on the left of the front
  for (let i = 0; i < 3; i++) { const y = 0.255 + i * 0.163; rbox(P, "body2", [-0.32, y, z1 + 0.004], [0.72, 0.15, 0.03], 0.01); rbox(P, "dark", [-0.32, y + 0.035, z1 + 0.0185], [0.24, 0.036, 0.008], 0.003); rbox(P, "grey", [-0.32, y + 0.056, z1 + 0.026], [0.26, 0.012, 0.024], 0.005); rbox(P, "white", [-0.61, y, z1 + 0.02], [0.05, 0.05, 0.006], 0.002); rbox(P, "greyD", [-0.61, y - 0.018 + 0.01 * i, z1 + 0.0225], [0.036, 0.01 + 0.012 * i, 0.006], 0.001); }
  // the finisher on the right, with loose paper and an opened ream on it
  rbox(P, "greyD", [(x1 + R) / 2, 0.12, 0], [R - x1 - 0.03, 0.09, 0.66], 0.015); rbox(P, "body", [(x1 + R) / 2 + 0.005, 0.38, 0], [R - x1 + 0.01, 0.48, 0.7], 0.022); rbox(P, "grey", [(x1 + R) / 2 + 0.005, 0.61, 0], [R - x1 + 0.02, 0.03, 0.715], 0.012);
  rbox(P, "white", [0.77, 0.672, -0.1], [0.23, 0.09, 0.31], 0.003, 0.06); rbox(P, "white", [0.765, 0.7225, -0.1], [0.215, 0.012, 0.3], 0.003, -0.12);
  for (let i = 0; i < 5; i++) box(P, "greyD", [R + 0.006, R + 0.014], [0.24 + i * 0.045, 0.262 + i * 0.045], [-0.22, 0.12]);
  // the output bay: a chest with two lips and the slit between them
  const c = CP.slit, bx: [number, number] = [c.x - 0.49, c.x + 0.49];
  rbox(P, "body2", [c.x, 0.165, 0.52], [0.98, 0.31, 0.34], 0.024); rbox(P, "greyD", [c.x, 0.012, 0.52], [0.9, 0.03, 0.28], 0.008);
  rbox(P, "grey", [c.x, 0.316, 0.442], [0.97, 0.058, 0.125], 0.018); rbox(P, "grey", [c.x, 0.316, 0.618], [0.97, 0.058, 0.125], 0.018); box(P, "hole", [bx[0] + 0.03, bx[1] - 0.03], [0.3, 0.323], [0.5, 0.56]);
  for (const s of [-1, 1]) rbox(P, "grey", [c.x + s * 0.468, 0.34, 0.53], [0.035, 0.1, 0.18], 0.014);
  rbox(P, "dark", [c.x, 0.155, 0.692], [0.74, 0.18, 0.006], 0.002);
  { const s = new THREE.Shape(); s.moveTo(-0.055, -0.045); s.lineTo(-0.055, 0.005); s.lineTo(-0.1, 0.005); s.lineTo(0, 0.075); s.lineTo(0.1, 0.005); s.lineTo(0.055, 0.005); s.lineTo(0.055, -0.045); s.closePath(); const g = new THREE.ShapeGeometry(s); g.scale(0.9, 0.9, 1); g.translate(c.x, 0.143, 0.6975); add(P, "keyY", g); }
  return P;
};
const reamsParts = (): Parts => { const P: Parts = {}; ream(P, [1.24, 0, -0.1], 1.45); ream(P, [1.25, 0.06, -0.11], 1.62); ream(P, [1.23, 0.12, -0.09], 1.5); ream(P, [1.24, 0.18, -0.1], 1.3, false); return P; };
/** the console: its own frame, the plate slopes toward the person in front */
const consoleParts = (): Parts => {
  const P: Parts = {}; rbox(P, "body", [0, -0.012, 0], [0.7, 0.05, 0.19], 0.016); rbox(P, "dark", [0, 0.0145, 0], [0.655, 0.006, 0.15], 0.003);
  for (let i = 0; i < 12; i++) rbox(P, "key", [0.035 + (i % 3) * 0.036, 0.022, -0.05 + Math.floor(i / 3) * 0.034], [0.027, 0.014, 0.025], 0.004);
  rbox(P, "keyR", [0.262, 0.022, -0.046], [0.036, 0.014, 0.028], 0.005); rbox(P, "keyY", [0.305, 0.022, -0.046], [0.036, 0.014, 0.028], 0.005); rbox(P, "steel", [-0.16, 0.018, 0], [0.27, 0.008, 0.128], 0.003);
  return P;
};
const CON = { p: [-0.28, 0.745, 0.452] as V3, r: 0.34 };
const lidParts = (): Parts => {   // closed: origin = the hinge, the lid lies toward +z
  const P: Parts = {}; rbox(P, "body", [0, 0.04, 0.31], [1.06, 0.07, 0.62], 0.024); rbox(P, "body2", [-0.33, 0.105, 0.29], [0.34, 0.1, 0.56], 0.035); rbox(P, "grey", [0.17, 0.082, 0.3], [0.6, 0.02, 0.4], 0.008); rbox(P, "pad", [0, -0.001, 0.31], [0.98, 0.016, 0.55], 0.005); rbox(P, "greyD", [0, 0.03, 0.622], [0.24, 0.03, 0.02], 0.008); return P;
};
const cordG = (p: V3) => memo(`w20cp:cord${p}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.86, 0.2, -0.35], [0.9, 0.12, -0.48], [0.96, 0.016, -0.66], [1.2, 0.014, -1.0], [0.94, 0.014, -1.4], [1.18, 0.014, -1.82], [1.3, 0.05, -2.14], [1.32, 0.24, -2.23], [1.32, 0.31, -2.25]].map((q) => new THREE.Vector3(...(q as V3)))), 90, 0.012, 8));

export type CopierProps = { p?: V3; yaw?: number; lid?: number; scan?: number | null; glow?: number; press?: number; lamp?: number; reams?: boolean; cord?: boolean };
export const Copier: React.FC<CopierProps> = ({ p = [0, 0, 0], yaw = 0, lid = 0, scan = null, glow: G = 1, press = 0, lamp = 1, reams = true, cord = true }) => {
  const mt = mats(), g = CP.glass, gw = g.x[1] - g.x[0], gd = g.z[1] - g.z[0], cx = (g.x[0] + g.x[1]) / 2, cz = (g.z[0] + g.z[1]) / 2, bx = scan === null ? cx : lerp(g.x[0] + 0.07, g.x[1] - 0.07, clamp01(scan)), k = scan === null ? 0 : G;
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      <PartsB id="w20cp:body" build={build} mats={mt} />{reams ? <PartsB id="w20cp:reams" build={reamsParts} mats={mt} /> : null}
      {cord ? <mesh geometry={cordG([0, 0, 0])} material={mt.cord} layers={NOINK} castShadow receiveShadow /> : null}
      {/* the glass, the bar of light under it */}
      <mesh position={[cx, CP.glassY, cz]} rotation={[-HP, 0, 0]} layers={NOINK} receiveShadow material={M("glass", () => new THREE.MeshStandardMaterial({ color: "#3f6a68", roughness: 0.12, metalness: 0.1, emissive: new THREE.Color("#7fd8c8"), emissiveIntensity: 0.12, polygonOffset: true, polygonOffsetFactor: -1 }))}><planeGeometry args={[gw, gd]} /></mesh>
      {k > 0 ? <><mesh position={[bx, CP.glassY + 0.0012, cz]} rotation={[-HP, 0, 0]} layers={NOINK} renderOrder={2} material={M(`bar${Math.round(k * 10)}`, () => new THREE.MeshBasicMaterial({ map: barT(), color: new THREE.Color(3.4, 4.2, 3.9).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }))}><planeGeometry args={[0.34, gd - 0.01]} /></mesh>
        <pointLight position={[bx, CP.glassY + 0.14, cz + 0.02]} color="#d2fff0" intensity={1.0 * k} distance={2.6} decay={1.6} /></> : null}
      {/* the lid */}
      <group position={[-0.18, 0.812, -0.335]} rotation={[-lerp(0, 1.28, lid), 0, 0]}><PartsB id="w20cp:lid" build={lidParts} mats={mt} /></group>
      {/* the console */}
      <group position={CON.p} rotation={[CON.r, 0, 0]}><PartsB id="w20cp:console" build={consoleParts} mats={mt} />
        <mesh position={[-0.16, 0.0232, 0]} rotation={[-HP, 0, 0]} layers={NOINK} material={M("screen", () => new THREE.MeshBasicMaterial({ map: screenT(), color: new THREE.Color(1.5, 1.6, 1.6) }))}><planeGeometry args={[0.25, 0.109]} /></mesh>
        <mesh position={[0.262, 0.026 - 0.008 * press, 0.026]} layers={NOINK} castShadow material={M(press > 0.4 ? "startOn" : "start", () => new THREE.MeshStandardMaterial({ color: "#2fae58", roughness: 0.4, emissive: new THREE.Color("#2dff78"), emissiveIntensity: press > 0.4 ? 1.5 : 0.35 }))}><cylinderGeometry args={[0.032, 0.035, 0.022, 32]} /></mesh>
        <mesh position={[0.317, 0.022, 0.03]} layers={NOINK} material={M(`lamp${Math.round(lamp * 5)}`, () => glow("#4dff8a", 0.4 + 4 * lamp))}><sphereGeometry args={[0.0095, 16, 12]} /></mesh>
      </group>
    </group>
  );
};
/** the soft light of the bar in front of a face: additive, turned to the camera's side (+z) */
export const FaceGlow: React.FC<{ p: V3; s?: [number, number]; k?: number; color?: string }> = ({ p, s = [0.5, 0.34], k = 0.5, color = "#c9fff0" }) => (k <= 0.01 ? null : <mesh position={p} scale={[s[0], s[1], 1]} layers={NOINK} renderOrder={6} material={M(`fg${color}${Math.round(k * 20)}`, () => new THREE.MeshBasicMaterial({ map: haloT(), color: new THREE.Color(color).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))}><planeGeometry args={[1, 1]} /></mesh>);

// ================================================================ the paper double
const _V = new THREE.Matrix4(), _A = new THREE.Matrix4(), _W = new THREE.Matrix4();
/** squashes its children along the facing axis. The print (outline, shadow dots) is computed as if he were NOT squashed: the flat man is the photo of the round one, so he can swell without a jump */
export const Squash: React.FC<{ P: THREE.Matrix4; k: number; children: React.ReactNode }> = ({ P, k, children }) => {
  const Sk = new THREE.Matrix4().makeScale(1, 1, k), fix = P.clone().multiply(new THREE.Matrix4().makeScale(1, 1, 1 / k)).multiply(P.clone().invert());
  return (<group matrixAutoUpdate={false} matrix={P.clone().multiply(Sk)} ref={(g: THREE.Group | null) => { g?.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return;
    m.normalMatrix.getNormalMatrix = function (this: THREE.Matrix3, mv: THREE.Matrix4) { _W.copy(m.matrixWorld).invert(); _V.multiplyMatrices(mv, _W); _A.copy(_V).multiply(fix).multiply(m.matrixWorld); return THREE.Matrix3.prototype.getNormalMatrix.call(this, _A); } as typeof m.normalMatrix.getNormalMatrix; }); }}>{children}</group>);
};
const sheetG = (q: number) => memo(`w20cp:sheet${q}`, () => { const g = new THREE.PlaneGeometry(SHEET.w, SHEET.h, 22, 44), p = g.attributes.position as THREE.BufferAttribute, t = (q / 24) * Math.PI * 2; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), e = ss(0.22, SHEET.w / 2, Math.abs(x)), tp = ss(0.72, SHEET.h / 2, y); p.setZ(i, e * (0.016 * Math.sin(y * 5.2 + t + Math.sign(x)) - 0.006) + tp * (0.03 * tp + 0.012 * Math.sin(t + x * 4))); } g.computeVertexNormals(); return g; });
const paperM = () => M("scrapM", () => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95, side: THREE.DoubleSide, emissive: new THREE.Color("#eef4ff"), emissiveIntensity: 0.3 }));
/** cold white, a grey fade along the edges and an ink line on the very rim: reads as paper at once */
const sheetT = () => canvasTex("w20cpSheet", 430, 930, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 430, 930); for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(96,116,150,${0.17 * (1 - i / 16)})`; g.lineWidth = 2; g.strokeRect(i * 2 + 1, i * 2 + 1, 428 - i * 4, 928 - i * 4); } g.strokeStyle = "#33303a"; g.lineWidth = 7; g.strokeRect(0, 0, 430, 930); });
const sheetM = () => M("sheet", () => new THREE.MeshStandardMaterial({ map: sheetT(), roughness: 0.95, side: THREE.DoubleSide, emissive: new THREE.Color("#eaf1ff"), emissiveMap: sheetT(), emissiveIntensity: 0.32 }));
export const FLAT = 0.045;
export const PaperDouble: React.FC<{ P: THREE.Matrix4; k: number; sheet?: boolean; t?: number; children: React.ReactNode }> = ({ P, k, sheet = true, t = 0, children }) => {
  const up = sheet ? 0.045 : 0, th = Math.max(FLAT, k), q = ((Math.round(t * 24) % 24) + 24) % 24;
  return (<>{sheet ? <group matrixAutoUpdate={false} matrix={P.clone().multiply(mtx([0, SHEET.h / 2, -0.024]))}><mesh geometry={sheetG(q)} material={sheetM()} castShadow receiveShadow layers={NOINK} /></group> : null}
    <Squash P={P.clone().multiply(mtx([0, up, 0]))} k={th}>{children}</Squash></>);
};
// ================================================================ torn paper
const scrapG = () => memo("w20cp:scrap", () => { const s = new THREE.Shape(), n = 7, r = rng(8); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, q = 0.034 * (0.65 + 0.6 * r()); i ? s.lineTo(Math.cos(a) * q * 1.25, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q * 1.25, Math.sin(a) * q); } return new THREE.ShapeGeometry(s); });
const NS = 46;
export const Scraps: React.FC<{ P: THREE.Matrix4; t: number; seed?: number; size?: number; spread?: number }> = ({ P, t, seed = 1, size = 1, spread = 1 }) => {
  if (t < 0) return null; const r = rng(seed * 13 + 5);
  return <Inst geo={scrapG()} mat={paperM()} count={NS} cast fill={(im) => { for (let i = 0; i < NS; i++) {
    const a = (i / NS) * Math.PI * 2 + r() * 0.1, v = (1.5 + r() * 1.6) * spread, vz = (r() - 0.35) * 1.5, w = 4 + r() * 9, ph = r() * 6, sz = (0.7 + r() * 0.9) * size, D = 5.2, e = (1 - Math.exp(-D * t)) / D;
    const q = new THREE.Vector3(Math.cos(a) * (0.36 + v * e), 0.95 + Math.sin(a) * (0.8 + v * e), 0.02 + vz * e).applyMatrix4(P); q.y = q.y - 0.62 * Math.max(0, t - 0.12) ** 1.3 * (0.7 + 0.5 * r()); const y = Math.max(0.008 + (i % 6) * 0.0015, q.y), fl = y > 0.03 ? 1 : 0;
    setInst(im, i, [q.x + 0.03 * Math.sin(t * 5 + ph) * fl, y, q.z], fl ? [ph + w * t, a + t * 3, w * 0.7 * t] : [-HP, 0, ph], sz); } }} />;
};
