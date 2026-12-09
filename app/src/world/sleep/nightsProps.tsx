// What If 05 "No Sleep" (agent B): the small props of the night montage: dumbbells + rack, an acoustic guitar, a tower of
// books, a TV with a generic cartoon show, snack bowls and cans, a remote, a frying pan with a flame whoosh and a flipped
// pancake, and the plates of food (pancakes, pasta, a roast, a cake). Metres, y up. Every prop is a small group with a
// `pop` (0..1) where it appears during the shot (scale + a little drop), nothing random per frame.
// Render-safe: geometry / textures / materials are created once per page (memo) during render.
import React from "react";
import * as THREE from "three";
import { memo, rng } from "../util";
import { std, glow, canvasTex, V3 } from "./nightsKit";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** a springy pop-in: 0 -> 1.12 -> 1 */
export const popK = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : (1 - (1 - u) ** 3) * (1 + 0.14 * Math.sin(Math.PI * u)));
const G = {
  box: () => memo("sl:np:box", () => new THREE.BoxGeometry(1, 1, 1)),
  cyl: () => memo("sl:np:cyl", () => new THREE.CylinderGeometry(0.5, 0.5, 1, 28)),
  hex: () => memo("sl:np:hex", () => new THREE.CylinderGeometry(0.5, 0.5, 1, 6)),
  sph: () => memo("sl:np:sph", () => new THREE.SphereGeometry(0.5, 20, 14)),
  cone: () => memo("sl:np:cone", () => new THREE.ConeGeometry(0.5, 1, 16, 1, true)),
};
const M = (k: string, c: string, r = 0.7, m = 0, o: THREE.MeshStandardMaterialParameters = {}) => memo(`sl:np:m:${k}`, () => std(c, r, m, o));

// ---------------------------------------------------------------- dumbbells
/** a dumbbell in a hand: pass the hand bone's world matrix (youMats().haL / haR). The bar runs along the hand's z axis. */
export const Dumbbell: React.FC<{ m: THREE.Matrix4; off?: V3; size?: number }> = ({ m, off = [0, -0.07, 0.015], size = 1 }) => (
  <group matrixAutoUpdate={false} matrix={m}>
    <group position={off} scale={size}>
      <DumbbellBody />
    </group>
  </group>
);
/** the dumbbell itself, bar along z, centred on the origin */
export const DumbbellBody: React.FC = () => (
  <group>
    <mesh geometry={G.cyl()} material={M("chrome", "#cfd3d8", 0.25, 0.9)} rotation={[Math.PI / 2, 0, 0]} scale={[0.034, 0.26, 0.034]} castShadow />
    {[-1, 1].map((s) => (
      <React.Fragment key={s}>
        <mesh geometry={G.hex()} material={M("iron", "#3a3d44", 0.45, 0.6)} position={[0, 0, s * 0.115]} rotation={[Math.PI / 2, 0, Math.PI / 6]} scale={[0.17, 0.065, 0.17]} castShadow />
        <mesh geometry={G.hex()} material={M("iron2", "#4a4e57", 0.45, 0.6)} position={[0, 0, s * 0.158]} rotation={[Math.PI / 2, 0, Math.PI / 6]} scale={[0.13, 0.022, 0.13]} castShadow />
      </React.Fragment>
    ))}
  </group>
);
/** a two-tier dumbbell rack with five pairs per tier (small to big); faces +z */
export const DumbbellRack: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => {
  const frame = M("rackFrame", "#25272c", 0.5, 0.6);
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      {[-1, 1].map((s) => <mesh key={s} geometry={G.box()} material={frame} position={[s * 0.62, 0.36, 0]} scale={[0.04, 0.72, 0.4]} castShadow />)}
      {[0.3, 0.62].map((y) => <mesh key={y} geometry={G.box()} material={frame} position={[0, y, 0]} scale={[1.28, 0.035, 0.38]} castShadow receiveShadow />)}
      {[0.3, 0.62].map((y, row) => Array.from({ length: 5 }, (_, i) => {
        const k = 0.6 + 0.1 * i + (row ? 0 : 0.2);
        return (
          <group key={`${y}${i}`} position={[-0.5 + i * 0.25, y + 0.017 + 0.065 * k, 0]} scale={k} rotation={[0, 0, 0]}>
            <DumbbellBody />
          </group>
        );
      }))}
    </group>
  );
};
/** a flat bench with a pad and four legs, bar-less; length along x */
export const Bench: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <mesh geometry={G.box()} material={M("pad", "#2c3a52", 0.8)} position={[0, 0.42, 0]} scale={[1.1, 0.1, 0.3]} castShadow receiveShadow />
    <mesh geometry={G.box()} material={M("rackFrame", "#25272c", 0.5, 0.6)} position={[0, 0.36, 0]} scale={[1.0, 0.04, 0.12]} castShadow />
    {[-1, 1].map((s) => <mesh key={s} geometry={G.box()} material={M("rackFrame", "#25272c", 0.5, 0.6)} position={[s * 0.4, 0.18, 0]} scale={[0.05, 0.36, 0.34]} castShadow />)}
  </group>
);

// ---------------------------------------------------------------- the acoustic guitar
const guitarShape = () => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.27);
  s.bezierCurveTo(0.12, -0.27, 0.2, -0.2, 0.19, -0.1);
  s.bezierCurveTo(0.185, -0.04, 0.12, -0.02, 0.12, 0.05);
  s.bezierCurveTo(0.12, 0.1, 0.16, 0.12, 0.15, 0.18);
  s.bezierCurveTo(0.14, 0.225, 0.06, 0.24, 0, 0.24);
  s.bezierCurveTo(-0.06, 0.24, -0.14, 0.225, -0.15, 0.18);
  s.bezierCurveTo(-0.16, 0.12, -0.12, 0.1, -0.12, 0.05);
  s.bezierCurveTo(-0.12, -0.02, -0.185, -0.04, -0.19, -0.1);
  s.bezierCurveTo(-0.2, -0.2, -0.12, -0.27, 0, -0.27);
  return s;
};
const fretTex = () => canvasTex("sl:fret", 128, 512, (g) => {
  g.fillStyle = "#3a2418"; g.fillRect(0, 0, 128, 512);
  g.strokeStyle = "#c8c4b8"; g.lineWidth = 3;
  for (let i = 1; i < 14; i++) { const y = 512 - 512 * (1 - Math.pow(2, -i / 12)) * 1.9; if (y > 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); } }
  g.fillStyle = "#d8d0b8"; for (const y of [300, 220, 160]) { g.beginPath(); g.arc(64, y, 6, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = "#e8e4d6"; g.lineWidth = 2.2;
  for (let i = 0; i < 6; i++) { const x = 20 + i * 17.6; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
}, [1, 1]);
/** the guitar: origin = the centre of the body, +y along the neck, +z out of the soundboard; ~0.95 m long */
export const Guitar: React.FC<{ m?: THREE.Matrix4; p?: V3; rot?: V3; strum?: number }> = ({ m, p = [0, 0, 0], rot = [0, 0, 0] }) => {
  const body = memo("sl:np:gbody", () => {
    const g = new THREE.ExtrudeGeometry(guitarShape(), { depth: 0.085, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 20 });
    g.translate(0, 0, -0.0425); return g;
  });
  const mats = [M("gtop", "#d9a45a", 0.5), M("gside", "#8a4a24", 0.55)];
  const strings = memo("sl:np:gstr", () => new THREE.MeshBasicMaterial({ map: fretTex(), toneMapped: true }));
  const inner = (
    <>
      <mesh geometry={body} material={mats} castShadow receiveShadow />
      <mesh geometry={G.cyl()} material={M("hole", "#120a06", 0.9)} position={[0, 0.01, 0.0525]} scale={[0.115, 0.004, 0.115]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={G.cyl()} material={M("rosette", "#2b1a10", 0.6)} position={[0, 0.01, 0.0505]} scale={[0.15, 0.004, 0.15]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={G.box()} material={M("bridge", "#2b1a10", 0.5)} position={[0, -0.165, 0.058]} scale={[0.14, 0.022, 0.014]} />
      <mesh geometry={G.box()} material={M("neck", "#7a4a2a", 0.55)} position={[0, 0.46, -0.004]} scale={[0.052, 0.5, 0.03]} castShadow />
      <mesh position={[0, 0.455, 0.0125]} material={strings}><planeGeometry args={[0.048, 0.49]} /></mesh>
      <mesh geometry={G.box()} material={M("head", "#3a2418", 0.5)} position={[0, 0.76, -0.012]} rotation={[-0.16, 0, 0]} scale={[0.075, 0.13, 0.026]} />
      {[0, 1, 2].map((i) => [-1, 1].map((s) => <mesh key={`${i}${s}`} geometry={G.cyl()} material={M("peg", "#d6d2c4", 0.3, 0.8)} position={[s * 0.048, 0.725 + i * 0.04, -0.012]} rotation={[0, 0, Math.PI / 2]} scale={[0.014, 0.025, 0.014]} />))}
    </>
  );
  return m
    ? <group matrixAutoUpdate={false} matrix={m}>{inner}</group>
    : <group position={p} rotation={rot}>{inner}</group>;
};

// ---------------------------------------------------------------- the tower of books
const BOOK_COLS = ["#c8433a", "#2f6f8a", "#e0a63a", "#4a7a52", "#6a4a8a", "#d4784a", "#3a4a78", "#8a3a4a", "#5a8a8a", "#b08a4a"];
const bookSpec = (i: number) => {
  const r = rng(i * 7 + 3);
  return { w: 0.24 + r() * 0.06, d: 0.17 + r() * 0.04, h: 0.04 + r() * 0.035, yaw: (r() - 0.5) * 0.5, dx: (r() - 0.5) * 0.03, dz: (r() - 0.5) * 0.03, c: BOOK_COLS[i % BOOK_COLS.length] };
};
/** the tower on the floor at p: `count` books (a fractional part = the next book dropping in). `totalH(count)` gives its height */
export const bookTop = (count: number) => { let y = 0; for (let i = 0; i < Math.floor(count); i++) y += bookSpec(i).h; return y; };
export const BookTower: React.FC<{ p: V3; count: number; max?: number }> = ({ p, count, max = 40 }) => {
  let y = 0;
  const kids: React.ReactNode[] = [];
  for (let i = 0; i < Math.min(max, Math.ceil(count)); i++) {
    const b = bookSpec(i), u = clamp01(count - i);
    const drop = (1 - ss(0, 1, u)) * 0.22;
    kids.push(
      <group key={i} position={[b.dx, y + b.h / 2 + drop, b.dz]} rotation={[0, b.yaw, 0]} scale={[1, u < 1 ? 0.4 + 0.6 * u : 1, 1]}>
        <mesh geometry={G.box()} material={M(`bk${i % 10}`, b.c, 0.7)} scale={[b.w, b.h, b.d]} castShadow receiveShadow />
        <mesh geometry={G.box()} material={M("pages", "#efe6cf", 0.9)} position={[0, 0, 0.004]} scale={[b.w + 0.008, b.h * 0.72, b.d - 0.02]} />
      </group>,
    );
    y += b.h * (u < 1 ? 0 : 1);
  }
  return <group position={p}>{kids}</group>;
};
const pageTex = () => canvasTex("sl:bookpage", 256, 320, (g) => {
  g.fillStyle = "#f3ead2"; g.fillRect(0, 0, 256, 320);
  g.fillStyle = "rgba(70,60,50,0.55)";
  for (let y = 26; y < 296; y += 14) { const w = 186 - ((y * 7) % 40); g.fillRect(34, y, y % 98 < 14 ? 120 : w, 4); }
}, [1, 1]);
/** an open hardcover book lying face up in its own frame (width 0.44 along x, depth 0.3 along z, +y = the pages): two stiff
 *  covers, two page blocks with printed lines, a dark spine in the gutter, cream page edges. Hold it with both hands at its sides. */
export const OpenBook: React.FC<{ p: V3; rot: V3; color?: string }> = ({ p, rot, color = "#2f6f8a" }) => {
  const pg = memo("sl:np:pageM", () => new THREE.MeshStandardMaterial({ map: pageTex(), roughness: 0.9 }));
  const edge = M("pageEdge", "#efe3c4", 0.9), cover = M(`cov${color}`, color, 0.55), spine = M("spine", "#1c2c3a", 0.5), gold = M("bookGold", "#d8b04a", 0.4, 0.6);
  return (
    <group position={p} rotation={rot}>
      <mesh geometry={G.box()} material={cover} position={[0, 0, 0]} scale={[0.455, 0.016, 0.31]} castShadow />
      <mesh geometry={G.box()} material={spine} position={[0, 0.001, 0]} scale={[0.03, 0.018, 0.312]} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.105, 0.02, 0]} rotation={[0, 0, -s * 0.07]}>
          <mesh geometry={G.box()} material={edge} scale={[0.205, 0.03, 0.27]} castShadow />
          <mesh position={[0, 0.0155, 0]} rotation={[-Math.PI / 2, 0, 0]} material={pg}><planeGeometry args={[0.2, 0.265]} /></mesh>
        </group>
      ))}
      <mesh geometry={G.box()} material={gold} position={[0, -0.001, 0.156]} scale={[0.455, 0.004, 0.004]} />
    </group>
  );
};
export const Salad: React.FC<{ p: V3; pop?: number }> = ({ p, pop = 1 }) => popGroup(p, pop, (
  <>
    <mesh geometry={bowlGeo()} material={memo("sl:np:saladBowl", () => std("#f1ede0", 0.35, 0, { side: THREE.DoubleSide }))} scale={1.3} castShadow receiveShadow />
    {Array.from({ length: 9 }, (_, i) => <mesh key={i} geometry={G.sph()} material={M(i % 2 ? "lettuceA" : "lettuceB", i % 2 ? "#6fb04a" : "#9acb5a", 0.7)} position={[0.07 * Math.cos(i * 2.1), 0.1 + 0.02 * (i % 3), 0.07 * Math.sin(i * 2.1)]} scale={[0.1, 0.06, 0.1]} castShadow />)}
    {[0, 1, 2, 3].map((i) => <mesh key={i} geometry={G.sph()} material={M("tomato", "#d8392c", 0.35)} position={[0.08 * Math.cos(i * 1.6 + 0.4), 0.15, 0.08 * Math.sin(i * 1.6 + 0.4)]} scale={0.05} />)}
    {[0, 1].map((i) => <mesh key={i} geometry={G.cyl()} material={M("cuke", "#b8d88a", 0.5)} position={[0.03 - i * 0.06, 0.16, 0.0]} rotation={[Math.PI / 2, 0, i]} scale={[0.05, 0.012, 0.05]} />)}
  </>
));

// ---------------------------------------------------------------- the TV and its show
const showTex = () => canvasTex("sl:show", 512, 288, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 288); sky.addColorStop(0, "#37a9e6"); sky.addColorStop(0.6, "#ff9ac0"); sky.addColorStop(1, "#ffd270");
  g.fillStyle = sky; g.fillRect(0, 0, 512, 288);
  g.fillStyle = "#fff2a0"; g.beginPath(); g.arc(390, 82, 42, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#6a4aa8"; for (const [x, w, h] of [[20, 60, 130], [86, 48, 90], [140, 70, 150], [220, 50, 100], [276, 64, 120]]) g.fillRect(x, 230 - h, w, h);
  g.fillStyle = "#ffd84a"; for (let i = 0; i < 20; i++) g.fillRect(30 + (i % 5) * 12 + Math.floor(i / 5) * 0, 120 + Math.floor(i / 5) * 24, 8, 10);
  g.fillStyle = "#2fbf8a"; g.beginPath(); g.moveTo(0, 288); g.lineTo(0, 232); g.quadraticCurveTo(160, 196, 330, 244); g.quadraticCurveTo(430, 260, 512, 226); g.lineTo(512, 288); g.fill();
  // a round little hero and a friend
  g.fillStyle = "#e2704f"; g.beginPath(); g.arc(300, 214, 28, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#fdf7ea"; g.beginPath(); g.arc(291, 208, 7, 0, Math.PI * 2); g.arc(310, 208, 7, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#2b1e18"; g.beginPath(); g.arc(293, 209, 3, 0, Math.PI * 2); g.arc(312, 209, 3, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#2b6ad8"; g.beginPath(); g.arc(380, 222, 22, 0, Math.PI * 2); g.fill();
}, [1, 1]);
/** a TV facing +z in its own frame (turn it with `yaw`), on a low stand. level 0..1 = how bright the screen is; hue 0..1 = the slow colour drift */
export const TV: React.FC<{ p: V3; yaw?: number; level?: number; hue?: number; scroll?: number }> = ({ p, yaw = 0, level = 1, hue = 0, scroll = 0 }) => {
  const scr = memo("sl:np:tvscr", () => new THREE.MeshBasicMaterial({ map: showTex(), toneMapped: true }));
  const col = new THREE.Color().setHSL(0.55 + 0.1 * Math.sin(hue * Math.PI * 2), 0.18, 0.95).multiplyScalar(Math.max(0.05, level) * (0.9 + 0.1 * Math.sin(hue * 6.28 * 2)));
  scr.color.copy(col);
  const mp = (scr.map as THREE.Texture); mp.offset.x = scroll; mp.wrapS = THREE.RepeatWrapping;
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      <mesh geometry={G.box()} material={M("tvStand", "#6a4a32", 0.6)} position={[0, 0.25, 0]} scale={[1.2, 0.5, 0.42]} castShadow receiveShadow />
      <mesh geometry={G.box()} material={M("tvBody", "#16181c", 0.4)} position={[0, 0.82, 0]} scale={[0.96, 0.58, 0.06]} castShadow />
      <mesh geometry={G.box()} material={M("tvBody", "#16181c", 0.4)} position={[0, 0.54, 0]} scale={[0.3, 0.06, 0.16]} />
      <mesh position={[0, 0.82, 0.032]} material={scr}><planeGeometry args={[0.88, 0.5]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- snacks
const bowlGeo = () => memo("sl:np:bowl", () => {
  const pts = [[0, 0], [0.05, 0], [0.08, 0.012], [0.115, 0.05], [0.125, 0.075], [0.118, 0.077], [0.105, 0.05], [0.07, 0.022], [0, 0.018]].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 24);
});
/** a bowl of popcorn / chips on a surface at p; fill 0..1 = how heaped; pop 0..1 appears */
export const SnackBowl: React.FC<{ p: V3; color?: string; fill?: number; pop?: number; yaw?: number }> = ({ p, color = "#e8e2d4", fill = 1, pop = 1, yaw = 0 }) => {
  if (pop <= 0) return null;
  const k = popK(pop);
  const r = rng(Math.round(p[0] * 100) + 5);
  const pieces = memo(`sl:np:corn:${Math.round(p[0] * 100)}`, () => Array.from({ length: 16 }, () => [(r() - 0.5) * 0.15, 0.05 + r() * 0.05, (r() - 0.5) * 0.15, 0.03 + r() * 0.02] as [number, number, number, number]));
  return (
    <group position={[p[0], p[1] + (1 - pop) * 0.12, p[2]]} rotation={[0, yaw, 0]} scale={k}>
      <mesh geometry={bowlGeo()} material={memo(`sl:np:bowlM:${color}`, () => std(color, 0.4, 0, { side: THREE.DoubleSide }))} castShadow receiveShadow />
      {pieces.map((q, i) => (i < 4 + 12 * fill ? <mesh key={i} geometry={G.sph()} material={M("corn", "#f3e3a8", 0.85)} position={[q[0], q[1] * (0.7 + 0.3 * fill), q[2]]} scale={q[3] * 2.2} castShadow /> : null))}
    </group>
  );
};
export const Can: React.FC<{ p: V3; color?: string; pop?: number; yaw?: number; tip?: number }> = ({ p, color = "#d8433a", pop = 1, yaw = 0, tip = 0 }) => (pop <= 0 ? null : (
  <group position={[p[0], p[1] + (1 - pop) * 0.1, p[2]]} rotation={[tip, yaw, 0]} scale={popK(pop)}>
    <mesh geometry={G.cyl()} material={memo(`sl:np:can:${color}`, () => std(color, 0.35, 0.4))} position={[0, 0.06, 0]} scale={[0.066, 0.12, 0.066]} castShadow />
    <mesh geometry={G.cyl()} material={M("canTop", "#cfd3d8", 0.25, 0.9)} position={[0, 0.122, 0]} scale={[0.058, 0.006, 0.058]} />
    <mesh geometry={G.cyl()} material={M("canBand", "#f3ecd8", 0.5)} position={[0, 0.06, 0]} scale={[0.0675, 0.03, 0.0675]} />
  </group>
));
/** a TV remote held at a hand: pass the hand matrix */
export const Remote: React.FC<{ m: THREE.Matrix4; off?: V3; rot?: V3 }> = ({ m, off = [0, -0.07, 0.025], rot = [0.2, 0, 0] }) => (
  <group matrixAutoUpdate={false} matrix={m}>
    <group position={off} rotation={rot}>
      <mesh geometry={G.box()} material={M("remote", "#1c1d22", 0.4)} scale={[0.04, 0.03, 0.17]} castShadow />
      <mesh geometry={G.box()} material={M("remoteBtn", "#e2543a", 0.4)} position={[0, 0.017, 0.05]} scale={[0.02, 0.004, 0.02]} />
    </group>
  </group>
);

// ---------------------------------------------------------------- the pan, its flame and the pancake
const panGeo = () => memo("sl:np:pan", () => {
  const pts = [[0, 0], [0.12, 0], [0.15, 0.012], [0.155, 0.05], [0.147, 0.05], [0.14, 0.02], [0, 0.012]].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 28);
});
/** a frying pan at p (the pan's centre, bottom), tilted `tilt` rad about x (front up), handle toward +z... pointing back to the cook: the handle runs along +z (so face the cook toward -z of the pan) */
export const Pan: React.FC<{ p: V3; yaw?: number; tilt?: number; flame?: number; heat?: number; pancake?: number; f?: number }> = ({ p, yaw = 0, tilt = 0, flame = 0, heat = 0, pancake = 1, f = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <group rotation={[tilt, 0, 0]}>
      <mesh geometry={panGeo()} material={M("pan", "#26282c", 0.35, 0.7, { side: THREE.DoubleSide })} castShadow receiveShadow />
      <mesh geometry={G.box()} material={M("panHandle", "#c8433a", 0.6)} position={[0, 0.03, 0.29]} scale={[0.034, 0.026, 0.28]} castShadow />
      <mesh geometry={G.box()} material={M("panNeck", "#3a3d44", 0.4, 0.6)} position={[0, 0.026, 0.165]} scale={[0.03, 0.018, 0.06]} />
      {pancake > 0 ? <mesh geometry={G.cyl()} material={M("pancake", "#d8964a", 0.8)} position={[0, 0.03, 0]} scale={[0.22, 0.02, 0.22]} /> : null}
      <Flame k={flame} heat={heat} f={f} />
    </group>
  </group>
);
/** a flame whoosh over the pan: k 0..1.5 height; heat only widens the glow a bit. Cones with an additive glow, a slow sine sway (no random) */
export const Flame: React.FC<{ k: number; heat?: number; f?: number; base?: number }> = ({ k, base = 0.02, f = 0 }) => {
  if (k <= 0.01) return null;
  const outer = memo("sl:np:flameO", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff8a2a").multiplyScalar(1.6), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const inner = memo("sl:np:flameI", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe27a").multiplyScalar(1.8), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const tongues: [number, number, number, number][] = [[0, 0, 0.55, 1], [0.07, 0.03, 0.4, 0.75], [-0.06, 0.04, 0.42, 0.8], [0.02, -0.06, 0.36, 0.65], [-0.04, -0.04, 0.3, 0.6]];
  return (
    <group position={[0, base, 0]}>
      {tongues.map(([x, z, h, w], i) => (
        <group key={i} position={[x * 1.2, 0, z * 1.2]} rotation={[0.06 * Math.sin(f * 0.35 + i * 1.7), 0, 0.06 * Math.cos(f * 0.31 + i * 2.3)]}>
          <mesh geometry={G.cone()} material={outer} position={[0, (h * k) / 2, 0]} scale={[0.17 * w * (0.7 + 0.3 * k), h * k, 0.17 * w * (0.7 + 0.3 * k)]} />
          <mesh geometry={G.cone()} material={inner} position={[0, (h * k * 0.62) / 2, 0]} scale={[0.1 * w * (0.7 + 0.3 * k), h * k * 0.62, 0.1 * w * (0.7 + 0.3 * k)]} />
        </group>
      ))}
    </group>
  );
};
/** a pancake in flight (centre p, spun about x by `spin` rad) */
export const FlyingPancake: React.FC<{ p: V3; spin: number }> = ({ p, spin }) => (
  <group position={p} rotation={[spin, 0, 0]}>
    <mesh geometry={G.cyl()} material={M("pancake", "#d8964a", 0.8)} scale={[0.21, 0.022, 0.21]} castShadow />
    <mesh geometry={G.cyl()} material={M("pancakeB", "#b8742a", 0.8)} position={[0, -0.012, 0]} scale={[0.205, 0.004, 0.205]} />
  </group>
);

// ---------------------------------------------------------------- the dishes
const popGroup = (p: V3, pop: number, kids: React.ReactNode) => (pop <= 0 ? null : (
  <group position={[p[0], p[1] + (1 - pop) * 0.14, p[2]]} scale={popK(pop)}>{kids}</group>
));
const Plate: React.FC<{ r?: number }> = ({ r = 0.15 }) => (
  <>
    <mesh geometry={G.cyl()} material={M("plate", "#f4f2ea", 0.25)} position={[0, 0.008, 0]} scale={[r * 2, 0.016, r * 2]} castShadow receiveShadow />
    <mesh geometry={G.cyl()} material={M("plateIn", "#e6e2d6", 0.3)} position={[0, 0.017, 0]} scale={[r * 1.45, 0.004, r * 1.45]} />
  </>
);
export const Pancakes: React.FC<{ p: V3; pop?: number }> = ({ p, pop = 1 }) => popGroup(p, pop, (
  <>
    <Plate />
    {Array.from({ length: 5 }, (_, i) => <mesh key={i} geometry={G.cyl()} material={M(i % 2 ? "pancake" : "pancakeL", i % 2 ? "#d8964a" : "#e2a85a", 0.8)} position={[0.004 * (i % 3 - 1), 0.03 + i * 0.022, 0.004 * (i % 2)]} scale={[0.2 - 0.004 * i, 0.021, 0.2 - 0.004 * i]} castShadow />)}
    <mesh geometry={G.box()} material={M("butter", "#f6e27a", 0.5)} position={[0, 0.148, 0]} rotation={[0, 0.3, 0]} scale={[0.045, 0.02, 0.045]} />
    <mesh geometry={G.cyl()} material={M("syrup", "#8a4a1c", 0.2)} position={[0, 0.141, 0]} scale={[0.16, 0.004, 0.16]} />
  </>
));
export const Pasta: React.FC<{ p: V3; pop?: number }> = ({ p, pop = 1 }) => popGroup(p, pop, (
  <>
    <mesh geometry={bowlGeo()} material={memo("sl:np:pastaBowl", () => std("#e8e4d6", 0.35, 0, { side: THREE.DoubleSide }))} scale={1.25} castShadow receiveShadow />
    {Array.from({ length: 4 }, (_, i) => <mesh key={i} geometry={memo("sl:np:noodle", () => new THREE.TorusGeometry(0.09, 0.016, 8, 24))} material={M("noodle", "#efcf72", 0.7)} position={[0, 0.05 + i * 0.022, 0]} rotation={[Math.PI / 2, 0, i * 0.7]} scale={[1 - i * 0.12, 1 - i * 0.12, 1]} />)}
    <mesh geometry={G.sph()} material={M("sauce", "#c0392b", 0.4)} position={[0, 0.135, 0]} scale={[0.15, 0.07, 0.15]} />
    {[0, 1, 2].map((i) => <mesh key={i} geometry={G.sph()} material={M("basil", "#3f8a3a", 0.6)} position={[0.03 * Math.cos(i * 2.1), 0.172, 0.03 * Math.sin(i * 2.1)]} scale={[0.05, 0.012, 0.03]} rotation={[0, i, 0.2]} />)}
  </>
));
export const Roast: React.FC<{ p: V3; pop?: number }> = ({ p, pop = 1 }) => popGroup(p, pop, (
  <>
    <mesh geometry={G.cyl()} material={M("platter", "#f1ede0", 0.3)} position={[0, 0.01, 0]} scale={[0.5, 0.02, 0.32]} castShadow receiveShadow />
    <mesh geometry={G.sph()} material={M("roast", "#8a4a26", 0.65)} position={[0, 0.1, 0]} scale={[0.3, 0.17, 0.2]} castShadow />
    <mesh geometry={G.sph()} material={M("roastTop", "#a8602e", 0.6)} position={[0, 0.14, 0.02]} scale={[0.24, 0.1, 0.14]} />
    {[[-0.19, 0.045, 0.1], [0.2, 0.045, 0.09], [-0.12, 0.04, -0.12], [0.1, 0.04, -0.13]].map((q, i) => <mesh key={i} geometry={G.sph()} material={M("potato", "#d8b06a", 0.7)} position={[q[0], q[1] + 0.02, q[2]]} scale={[0.09, 0.07, 0.08]} castShadow />)}
    {[[0.0, 0.04, 0.14], [0.13, 0.04, 0.12], [-0.1, 0.04, 0.13]].map((q, i) => <mesh key={i} geometry={G.cyl()} material={M("carrot", "#e8782a", 0.6)} position={[q[0], q[1] + 0.012, q[2]]} rotation={[0, i * 0.8, Math.PI / 2]} scale={[0.03, 0.1, 0.03]} />)}
    <mesh geometry={G.sph()} material={M("sprig", "#3f8a3a", 0.6)} position={[0.0, 0.25, 0.0]} scale={[0.05, 0.03, 0.04]} />
  </>
));
export const Cake: React.FC<{ p: V3; pop?: number }> = ({ p, pop = 1 }) => popGroup(p, pop, (
  <>
    <mesh geometry={G.cyl()} material={M("cakeStand", "#e8e2d0", 0.3)} position={[0, 0.03, 0]} scale={[0.32, 0.02, 0.32]} castShadow />
    <mesh geometry={G.cyl()} material={M("cakeFoot", "#e8e2d0", 0.3)} position={[0, 0.012, 0]} scale={[0.08, 0.024, 0.08]} />
    <mesh geometry={G.cyl()} material={M("sponge", "#f4d8a0", 0.8)} position={[0, 0.09, 0]} scale={[0.26, 0.1, 0.26]} castShadow />
    <mesh geometry={G.cyl()} material={M("jam", "#c8434a", 0.6)} position={[0, 0.1, 0]} scale={[0.265, 0.018, 0.265]} />
    <mesh geometry={G.cyl()} material={M("sponge", "#f4d8a0", 0.8)} position={[0, 0.17, 0]} scale={[0.26, 0.07, 0.26]} castShadow />
    <mesh geometry={G.cyl()} material={M("frost", "#f6b6c8", 0.5)} position={[0, 0.213, 0]} scale={[0.275, 0.018, 0.275]} />
    {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} geometry={G.sph()} material={M("cherry", "#c4202c", 0.3)} position={[0.09 * Math.cos(i * 1.047), 0.232, 0.09 * Math.sin(i * 1.047)]} scale={0.04} />)}
    <mesh geometry={G.cyl()} material={M("candle", "#6ab0e8", 0.5)} position={[0, 0.255, 0]} scale={[0.014, 0.07, 0.014]} />
    <mesh geometry={G.sph()} material={glow("#ffd27a", 2.5)} position={[0, 0.31, 0]} scale={[0.022, 0.04, 0.022]} />
  </>
));
