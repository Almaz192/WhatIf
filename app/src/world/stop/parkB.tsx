// What If 15 "Stop Time" (agent B): a sunny park for shot 4: a mown lawn with a gravel path, big trees, a white fence, a bench, houses behind; a dog hanging in the air behind a
// flying disc. Metres, y up, ground y = 0. Nothing moves here by itself.
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { sblob, taper, ring, tubePath, INK } from "../../cast/toon";
import { TownLight } from "../ten/town";
import { BackTrees, TreeI } from "../ten/backdropTrees";
import { Toon, mtx } from "../vault/props";
import { Inst, rng, setInst, setInstColor, V3 } from "../usb/kitB";
import { Parts, PartsB, box, canvasTex, cyl, rbox, std } from "../death/kitB";

const grassT = () => canvasTex("v15grass", 1024, 1024, (g) => { g.fillStyle = "#79b14a"; g.fillRect(0, 0, 1024, 1024); const r = rng(11); for (let i = 0; i < 26; i++) { const x = r() * 1024, y = r() * 1024, R = 60 + r() * 130, q = g.createRadialGradient(x, y, 5, x, y, R); const c = r() > 0.5 ? "150,200,90" : "78,134,52"; q.addColorStop(0, `rgba(${c},.34)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(0, 0, 1024, 1024); } for (let i = 0; i < 16000; i++) { const x = r() * 1024, y = r() * 1024; g.strokeStyle = ["rgba(58,112,40,.5)", "rgba(168,212,104,.45)", "rgba(98,152,60,.5)"][i % 3]; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 7, y - 6 - r() * 10); g.stroke(); } }, [16, 16]);
const pathT = () => canvasTex("v15gravel", 512, 512, (g) => { g.fillStyle = "#dcc79c"; g.fillRect(0, 0, 512, 512); const r = rng(12); for (let i = 0; i < 5000; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,244,214,.4)" : "rgba(140,112,74,.35)"; g.beginPath(); g.arc(r() * 512, r() * 512, 1.5 + r() * 3.5, 0, 7); g.fill(); } }, [10, 1.4]);
const houseT = () => canvasTex("v15parkHouses", 2048, 512, (g) => { g.clearRect(0, 0, 2048, 512); const r = rng(21), W = ["#f2e6cb", "#cfe0e6", "#f0c9a4", "#e7e2d4", "#d9a58c", "#c6d3b4"], R = ["#a8503c", "#5b6f86", "#7d4a3a", "#8a5f46"]; let x = 20, i = 0; while (x < 1900) { const w = 170 + r() * 110, h = 150 + r() * 70, y = 512 - h; g.fillStyle = W[i % 6]; g.fillRect(x, y, w, h); g.fillStyle = "rgba(60,50,70,.14)"; g.fillRect(x + w * 0.72, y, w * 0.28, h); g.fillStyle = R[i % 4]; g.beginPath(); g.moveTo(x - 18, y + 4); g.lineTo(x + w / 2, y - 96); g.lineTo(x + w + 18, y + 4); g.fill(); g.fillRect(x + w * 0.7, y - 100, 24, 60); for (const q of [0.14, 0.62]) { g.fillStyle = "#fffaf0"; g.fillRect(x + w * q - 6, y + 34, 54, 66); g.fillStyle = "#5f7f9c"; g.fillRect(x + w * q, y + 40, 42, 54); g.fillStyle = "#fffaf0"; g.fillRect(x + w * q + 19, y + 40, 5, 54); } g.fillStyle = "#5a7a5a"; g.fillRect(x + w * 0.42, 512 - 84, 38, 84); x += w + 60 + r() * 70; i++; } });
const TREES: TreeI[] = ([[-5.2, -9, 0.95, 0], [5.4, -12, 1.1, 0], [-1.6, -17, 1.15, 0], [9, -18, 1.05, 3], [-10, -15, 1.1, 3], [1.9, -23, 1.2, 0], [-6.5, -24, 1.2, 0], [13, -25, 1.2, 0], [-15, -24, 1.2, 0], [7.2, -28, 1.25, 1], [-11, -30, 1.3, 1], [3.4, -31, 1.2, 3], [-3.6, -31, 1.2, 0], [18, -30, 1.2, 0]] as [number, number, number, number][]).map(([x, z, s, sp], i) => ({ x, y: 0, z, s: s * 0.8, sy: 1, yaw: i * 1.7, sp: sp as TreeI["sp"], far: i > 5, tint: (i * 0.29) % 1, seed: 900 + i }));
const build = (): Parts => {
  const P: Parts = {};
  for (let i = -22; i <= 22; i++) { rbox(P, "white", [i * 0.5, 0.45, -13.2], [0.13, 0.9, 0.035], 0.012); if (i % 4 === 0) box(P, "white", [i * 0.5 + 0.2, i * 0.5 + 0.3], [0, 1.05], [-13.32, -13.22]); }
  for (const y of [0.28, 0.68]) box(P, "white", [-11.2, 11.2], [y, y + 0.09], [-13.26, -13.21]);
  for (let i = 0; i < 24; i++) { const g = new THREE.IcosahedronGeometry(0.8, 2); g.scale(1, 0.8, 0.7); g.translate(-12 + i * 1.05, 0.62, -14.4 - 0.2 * (i % 2)); (P.hedge ??= []).push(g); }
  // a bench by the path
  for (const k of [0, 1, 2]) rbox(P, "wood", [-2.75, 0.46, -5.5 + k * 0.14], [1.7, 0.04, 0.12], 0.012); for (const k of [0, 1]) rbox(P, "wood", [-2.75, 0.66 + k * 0.17, -5.63 - 0.03 * k], [1.7, 0.13, 0.035], 0.012);
  for (const x of [-3.4, -2.1]) { box(P, "iron", [x - 0.025, x + 0.025], [0, 0.45], [-5.56, -5.5]); box(P, "iron", [x - 0.025, x + 0.025], [0, 0.45], [-5.22, -5.16]); box(P, "iron", [x - 0.025, x + 0.025], [0.4, 0.95], [-5.68, -5.64]); }
  cyl(P, "iron", [3.5, 0, -7.2], 0.1, 0.07, 0.4, 14); cyl(P, "iron", [3.5, 0.4, -7.2], 0.045, 0.04, 2.7, 12); cyl(P, "globe", [3.5, 3.1, -7.2], 0.12, 0.2, 0.36, 16); cyl(P, "iron", [3.5, 3.45, -7.2], 0.23, 0.02, 0.16, 16);
  return P;
};
export const Park: React.FC<{ target: V3 }> = ({ target }) => {
  const m = memo("v15parkM", () => ({ white: std("#fbf6ea", 0.7), hedge: std("#4f8a3f", 0.95, 0, { flatShading: true }), wood: std("#b57d4c", 0.7), iron: std("#2f4238", 0.5, 0.3), globe: std("#fff8e4", 0.3), grass: new THREE.MeshStandardMaterial({ map: grassT(), roughness: 1 }), path: new THREE.MeshStandardMaterial({ map: pathT(), roughness: 1 }), house: new THREE.MeshBasicMaterial({ map: houseT(), transparent: true, alphaTest: 0.4 }) }));
  return (<>
    <TownLight target={target} shadowSize={7} />
    <mesh position={[0, 0, -8]} rotation={[-Math.PI / 2, 0, 0]} material={m.grass} receiveShadow layers={NOINK}><planeGeometry args={[90, 70]} /></mesh>
    <mesh position={[0, 0.012, -4.1]} rotation={[-Math.PI / 2, 0, 0.09]} material={m.path} receiveShadow layers={NOINK}><planeGeometry args={[60, 1.5]} /></mesh>
    <PartsB id="v15park" build={build} mats={m as Record<string, THREE.Material>} />
    <mesh position={[0, 2.9, -36]} material={m.house} layers={NOINK}><planeGeometry args={[46, 11.5]} /></mesh>
    <BackTrees trees={TREES} id="v15park" />
    {/* clover and daisies */}
    <Inst count={260} geo={memo("v15daisy", () => new THREE.SphereGeometry(0.02, 8, 6).scale(1, 0.55, 1))} mat={memo("v15daisyM", () => std("#ffffff", 0.8))} fill={(im) => { const r = rng(5); for (let i = 0; i < 260; i++) { const x = (r() - 0.5) * 16, z = 1.5 - r() * 12; setInst(im, i, [x, Math.abs(z + 4.1) < 1.6 ? -1 : 0.03, z], [0, 0, 0], 0.8 + r() * 0.7); setInstColor(im, i, ["#ffffff", "#ffe36a", "#ffb9cf"][i % 3]); } }} />
    <Inst count={900} cast={false} receive geo={memo("v15blade", () => { const g = new THREE.ConeGeometry(0.012, 0.13, 4); g.translate(0, 0.06, 0); return g; })} mat={memo("v15bladeM", () => std("#ffffff", 0.9))} fill={(im) => { const r = rng(6); for (let i = 0; i < 900; i++) { const x = (r() - 0.5) * 9, z = 1.8 - r() * 5; setInst(im, i, [x, z < -3.2 ? -1 : 0, z], [(r() - 0.5) * 0.7, r() * 3, (r() - 0.5) * 0.7], 0.7 + r() * 0.8); setInstColor(im, i, ["#7fb84e", "#9bcf62", "#5f9a3e"][i % 3]); } }} />
  </>);
};

// ---------------------------------------------------------------- the dog in mid-leap (the same toon dog as cast/people.tsx, legs flung out, ears flying)
const T3 = (p: V3, r: V3 = [0, 0, 0]) => mtx(p, r);
export const LeapDog: React.FC<{ matrix: THREE.Matrix4; fur?: string; patch?: string; collar?: string }> = ({ matrix, fur = "#e9c48c", patch = "#8a4f30", collar = "#2f7fd0" }) => {
  const q = (geo: THREE.BufferGeometry, color: string, m: THREE.Matrix4, hull = 1, k = 1) => <Toon key={k} geo={geo} color={color} matrix={matrix.clone().multiply(m)} hull={hull} seed={70 + k} gain={1} tint={0.25} />;
  const leg = (s: number, front: boolean, k: number) => { const hip = T3([s * 0.09, front ? 0.42 : 0.44, front ? 0.24 : -0.24], [front ? -1.25 - 0.12 * s : 1.05 + 0.15 * s, 0, 0]), kn = hip.clone().multiply(T3([0, -0.21, 0], [front ? 0.35 : -0.3, 0, 0])); return <React.Fragment key={k}>{q(taper(0.052, 0.042, 0.21, 0.04, 80 + k, 0.6, 2.4), fur, hip, 1, k)}{q(taper(0.04, 0.034, 0.19, 0.03, 84 + k, 0.6, 2.4), fur, kn, 1, k + 10)}{q(sblob(0.042, 0.027, 0.057, 2.4, 0.05, 88 + k, 14), "#fdf3e0", kn.clone().multiply(T3([0, -0.2, 0.015], [0.5, 0, 0])), 0.6, k + 20)}</React.Fragment>; };
  const head = T3([0, 0.74, 0.42], [-0.42, 0, 0.08]);
  return (<>
    {leg(1, true, 1)}{leg(-1, true, 2)}{leg(1, false, 3)}{leg(-1, false, 4)}
    {q(sblob(0.15, 0.15, 0.34, 2.4, 0.04, 70, 28), fur, T3([0, 0.5, 0]), 1, 30)}{q(sblob(0.105, 0.09, 0.13, 2.3, 0.05, 71, 20), patch, T3([0.045, 0.595, -0.08]), 0.6, 31)}
    {q(taper(0.078, 0.072, 0.18, 0.03, 72, 0.6, 2.2), fur, T3([0, 0.62, 0.27], [-0.9, 0, 0]), 1, 32)}{q(ring(0.074, 0.074, 0.032, 0.011, 0, 73, 2.2), collar, T3([0, 0.645, 0.335], [-0.9, 0, 0]), 0.6, 33)}
    {q(sblob(0.12, 0.11, 0.13, 2.5, 0.05, 74, 24), fur, head, 1, 34)}{q(sblob(0.066, 0.045, 0.1, 2.6, 0.04, 75, 18), fur, head.clone().multiply(T3([0, -0.015, 0.125], [-0.12, 0, 0])), 0.8, 35)}{q(sblob(0.052, 0.022, 0.08, 2.6, 0.04, 76, 18), fur, head.clone().multiply(T3([0, -0.085, 0.1], [0.38, 0, 0])), 0.7, 36)}{q(sblob(0.03, 0.01, 0.062, 2.4, 0.04, 77, 14), "#ef7f7a", head.clone().multiply(T3([0.004, -0.062, 0.125], [0.36, 0, 0])), 0.4, 37)}
    {q(sblob(0.03, 0.024, 0.022, 2.2, 0.05, 78, 12), INK, head.clone().multiply(T3([0, 0.018, 0.222])), 0, 38)}
    {[-1, 1].map((s) => <React.Fragment key={s}>{q(sblob(0.03, 0.036, 0.012, 2, 0.02, 79 + s, 14), "#fffaf0", head.clone().multiply(T3([s * 0.052, 0.04, 0.113], [0, s * 0.3, 0])), 0.5, 41 + s)}{q(sblob(0.015, 0.02, 0.01, 2, 0.02, 82 + s, 12), INK, head.clone().multiply(T3([s * 0.05, 0.046, 0.126], [0, s * 0.3, 0])), 0, 44 + s)}{q(sblob(0.022, 0.09, 0.055, 2.3, 0.06, 85 + s, 16), patch, head.clone().multiply(T3([s * 0.135, 0.07, -0.05], [-0.5, 0, s * 2.0])), 0.9, 47 + s)}</React.Fragment>)}
    {q(tubePath("v15tail", [[0, 0, 0], [0, 0.07, -0.1], [0.02, 0.17, -0.17], [0.03, 0.27, -0.17]], 0.027, 14), fur, T3([0, 0.57, -0.31]), 0.7, 50)}
  </>);
};
/** a flying disc: origin = centre, the flat side along y */
export const Disc: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => (<><Toon geo={sblob(0.15, 0.026, 0.15, 2.8, 0, 3, 40)} color="#ff4f7a" matrix={matrix} hull={1} seed={91} gain={1} tint={0.2} /><Toon geo={ring(0.093, 0.093, 0.012, 0.012, 0, 4, 2)} color="#ffe45c" matrix={matrix.clone().multiply(mtx([0, 0.024, 0]))} hull={0.3} seed={92} gain={1} tint={0.2} /></>);
