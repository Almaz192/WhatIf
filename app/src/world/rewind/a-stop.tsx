// What If 14 (agent A): the bus stop on an autumn morning (shots 16, 23, 24, 27-34): the street of world/sleep/street.tsx in daylight with orange trees, leaves, a bench, a stop post, a bin.
// WORLD: the street runs along z. Left sidewalk x -7.1 .. -5.7 (top y 0.05), grass strip, curb x -4.58 .. -4.4 (y 0.12), roadway x -4.4 .. 4.4 (y 0.02).
//   the bus drives toward +z in the lane at x = BUS_X with its doors at the curb; STOP is the one camera point of all three lives.
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { Parts, PartsB, cyl, rbox } from "../death/kitB";
import { canvasTex, std } from "../ten/motelKit";
import { memo } from "../util";
import { Inst, V3, rng, setInst, setInstColor } from "../usb/kitB";
import { NightStreet, skyModel } from "../sleep/street";
import { StreetRig } from "../sleep/streetSky";
import { Bench } from "../sleep/streetProps";
import { Car } from "../last/cars";
import { Blob } from "../vault/extras";
import { BackTrees, Sp, TreeI } from "./a-trees";

/** the one camera point: low on the sidewalk, the bench on the left, the road and the bus on the right */
export const STOP = { pos: [-7.05, 1.18, 4.55] as V3, look: [-5.35, 1.02, -2] as V3, fov: 50 };
export const BUS_X = -3.12, ROAD_Y = 0.02, WALK_Y = 0.05;
export const BENCH = { position: [-6.55, WALK_Y, -0.35] as V3, rotationY: 26, seat: 0.4 };
export const BIN: V3 = [-7.504, 0, 0.226];
const POST = [-5.35, -5.2];
/** height of the ground at x (left half of the street) */
export const gy = (x: number) => (x < -7.1 ? 0 : x < -5.7 ? WALK_Y : x < -4.58 ? 0 : x < -4.4 ? 0.12 : ROAD_Y);

const norm = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
export const model = (warm: number) => memo(`rew:sky${warm}`, () => { const m = skyModel(1), dir = norm([0.42, 0.66, 0.72]); return { ...m, sunDir: dir, state: { ...m.state, sunDir: dir, zenith: warm ? "#6f9fd0" : "#4f8fdc", horizon: warm ? "#ffe9c4" : "#dcebf4", clouds: 0.45 }, fog: warm ? "#ffe6bf" : "#dfeaf0", key: { dir, color: warm ? "#ffdca0" : "#ffedcb", I: warm ? 3.3 : 3.2 }, hemi: { sky: warm ? "#ffe9cd" : "#d4e4f6", ground: warm ? "#b08a5c" : "#a08a66", I: 1.25 } }; });

const trees = () => memo("rew:stop:trees", () => {
  const out: TreeI[] = [], r = rng(14);
  const add = (x: number, z: number, sp: Sp, s: number, far = false, tint = r()) => out.push({ x, y: 0, z, s, sy: 0.9 + r() * 0.2, yaw: r() * 6.28, sp, far, tint, seed: Math.floor(r() * 1e9) });
  // the near ones, placed by hand for the STOP camera
  add(-9.6, -5.5, 0, 0.82, false, 0.02); add(-9.4, -15, 3, 0.95, false, 0.3); add(-9.8, -26, 0, 0.9, false, 0.45); add(8.9, -7, 3, 0.95, false, 0.1); add(9.6, -17, 0, 0.95, false, 0.25); add(9.2, -29, 0, 0.9, false, 0.9); add(9.4, 5, 0, 0.9, false, 0.6); add(-10.5, 6, 3, 0.9, false, 0.2); add(9.8, 16, 3, 0.9);
  for (let i = 0; i < 26; i++) for (const s of [-1, 1]) add(s * (9.3 + r() * 1.6), -38 - i * 11 - r() * 5, r() < 0.55 ? 0 : 3, 0.8 + r() * 0.35, i > 3);
  for (let i = 0; i < 46; i++) for (const s of [-1, 1]) add(s * (27 + r() * 22), 40 - i * 9 - r() * 6, ([0, 0, 3, 1, 2] as Sp[])[Math.floor(r() * 5)], 0.9 + r() * 0.5, true);
  for (let i = 0; i < 90; i++) add((r() - 0.5) * 420, -330 - r() * 160, ([0, 3, 1, 2] as Sp[])[Math.floor(r() * 4)], 1.1 + r() * 0.7, true);
  return out;
});
const LEAF = ["#e2742a", "#f0a92e", "#cf4e2a", "#f6c544", "#b8592a", "#ea8a34"];
const leafGeo = () => memo("rew:leafGeo", () => {
  const s = new THREE.Shape(), n = 40; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, k = 0.62 + 0.38 * Math.abs(Math.cos(a * 2.5)) ** 0.9, x = Math.sin(a) * k * 0.05, y = Math.cos(a) * k * 0.056; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 5.5 * x * x + 1.5 * z * z); } g.computeVertexNormals(); return g;
});
const leafMat = () => memo("rew:leafMat", () => std("#ffffff", 0.85, 0, { side: THREE.DoubleSide }));
const GN = 1700;
const ground = () => memo("rew:groundLeaves", () => { const r = rng(5); return Array.from({ length: GN }, (_, i) => { const q = r(); let x = q < 0.36 ? -5.7 + 1.1 * r() : q < 0.62 ? -7.1 - 4.5 * r() * r() - 0.02 : q < 0.74 ? -7.1 + 1.4 * r() : q < 0.9 ? -4.38 + 0.7 * r() * r() : -3.6 + 7.8 * r(); const z = 7.5 - 34 * r() ** 1.25; if (q >= 0.62 && q < 0.74 && r() < 0.5) x = -7.1 + 0.25 * r(); if (x > -5.7 && x < -4.6 && z > -2.6 && z < 0.4) x -= 4.2; return { p: [x, gy(x) + 0.006 + (i % 9) * 0.0011, z] as V3, r: [(r() - 0.5) * 0.35, r() * 6.28, (r() - 0.5) * 0.35] as V3, s: 0.75 + r() * 0.65, c: LEAF[Math.floor(r() * 6)] }; }); });
const GroundLeaves: React.FC = () => <Inst geo={leafGeo()} mat={leafMat()} count={GN} receive fill={(im) => ground().forEach((l, i) => { setInst(im, i, l.p, l.r, l.s); setInstColor(im, i, l.c); })} />;
/** leaves that drift down in front of the camera; f = scene time in frames */
export const FallingLeaves: React.FC<{ f: number; n?: number; c?: V3; span?: V3; size?: number }> = ({ f, n = 20, c = [-5.6, 0, -4.2], span = [7, 3.8, 6], size = 1 }) => (
  <Inst geo={leafGeo()} mat={leafMat()} count={n} cast fill={(im) => { const r = rng(91); for (let i = 0; i < n; i++) { const x0 = r(), z0 = r(), ph = r() * 6.28, sp = 0.5 + r() * 0.35, per = span[1] / sp, t = ((f / 30 + r() * per) % per + per) % per, x = c[0] + (x0 - 0.5) * span[0] + 0.28 * Math.sin(t * 1.9 + ph) + 0.12 * t, y = span[1] - sp * t, z = c[2] + (z0 - 0.5) * span[2] + 0.16 * Math.cos(t * 1.6 + ph); setInst(im, i, [x, y, z], [0.8 * Math.sin(t * 2.3 + ph), ph + t * 1.3, 0.8 * Math.cos(t * 1.9 + ph)], size * Math.min(1, y * 6, (span[1] - y) * 6) * 1.15); setInstColor(im, i, LEAF[i % 6]); } }} />
);
// ---------------------------------------------------------------- street furniture: the stop post (a bus picture, no words), the bin
const signTex = () => canvasTex("rew:stopSign", 512, 512, (g) => {
  g.fillStyle = "#fffaf0"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "#20242c"; g.lineWidth = 26; g.beginPath(); g.roundRect(24, 24, 464, 464, 50); g.stroke();
  g.fillStyle = "#20242c"; g.beginPath(); g.roundRect(112, 96, 288, 280, 44); g.fill(); g.fillRect(140, 360, 56, 60); g.fillRect(316, 360, 56, 60); g.fillStyle = "#fffaf0"; g.beginPath(); g.roundRect(144, 146, 224, 116, 16); g.fill(); g.beginPath(); g.arc(166, 318, 22, 0, 7); g.arc(346, 318, 22, 0, 7); g.fill();
});
const kit = (): Parts => {
  const P: Parts = {};
  cyl(P, "post", [POST[0], 0, POST[1]], 0.035, 0.035, 2.5, 12); cyl(P, "stone", [POST[0], -0.02, POST[1]], 0.13, 0.1, 0.09, 14); rbox(P, "ink", [POST[0], 2.24, POST[1] + 0.045], [0.5, 0.5, 0.025], 0.01);
  // the bin: a slatted drum with a steel rim
  const [x, y, z] = BIN; cyl(P, "inside", [x, y + 0.02, z], 0.205, 0.215, 0.56, 24); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; rbox(P, i % 2 ? "slat" : "slat2", [x + Math.sin(a) * 0.236, y + 0.32, z + Math.cos(a) * 0.236], [0.066, 0.56, 0.026], 0.008, a); }
  return P;
};
const rim = () => memo("rew:binRim", () => { const g = new THREE.TorusGeometry(0.245, 0.024, 12, 40); g.rotateX(Math.PI / 2); return g; });
const furnMats = () => memo("rew:stop:furn", () => ({ post: std("#5b6470", 0.4, 0.5), ink: std("#20242c", 0.7), stone: std("#b9b4a8", 0.9), inside: std("#1d2126", 0.95), slat: std("#7a4b2c", 0.8), slat2: std("#8b5936", 0.8), steel: std("#4a525c", 0.35, 0.6) }) as Record<string, THREE.Material>);
export const Bin: React.FC = () => { const M = furnMats(), [x, y, z] = BIN; return <>{[0.6, 0.07].map((h, i) => <mesh key={i} geometry={rim()} material={M.steel} position={[x, y + h, z]} layers={NOINK} castShadow receiveShadow />)}<mesh position={[x, y + 0.44, z]} rotation={[-Math.PI / 2, 0, 0]} material={M.inside} layers={NOINK}><circleGeometry args={[0.215, 28]} /></mesh><Blob p={[x, y + 0.004, z]} sx={0.75} sz={0.75} o={0.6} /></>; };

/** the whole place. f = scene time (leaves); warm 1 = the memory (golden light); target = where the sun's shadow box looks */
export const StopTown: React.FC<{ f: number; warm?: number; target?: V3; shadow?: number; falling?: number; bench?: boolean; bin?: boolean; children?: React.ReactNode }> = ({ f, warm = 0, target = [-5.2, 0.5, -1], shadow = 11, falling = 18, bench = true, bin = true, children }) => (
  <>
    <StreetRig m={model(warm)} target={target} shadow={shadow} moon={false} stars={0} />
    <group position={[0, 0, -9]}><NightStreet sky={1} rig={false} trees={false} cars={false} lampsOn={0} /></group>
    <BackTrees trees={trees()} id="stop" /><GroundLeaves />{falling ? <FallingLeaves f={f} n={falling} /> : null}
    <Car kind="hatch" color="#c8473a" position={[3.3, 0, -17]} yaw={Math.PI} seed={3} lod={1} /><Car kind="sedan" color="#e9e3d2" position={[3.3, 0, -37]} yaw={Math.PI} seed={5} lod={0} /><Car kind="van" color="#6f8f86" position={[-10.4, 0, -14.5]} yaw={-Math.PI / 2} seed={6} lod={0} /><Car kind="sedan" color="#9a5a4a" position={[3.3, 0, -60]} yaw={Math.PI} seed={7} lod={0} />
    <PartsB id="rew:stopKit" build={kit} mats={furnMats()} /><mesh position={[POST[0], 2.24, POST[1] + 0.062]} layers={NOINK} material={memo("rew:stopSignM", () => new THREE.MeshStandardMaterial({ map: signTex(), roughness: 0.6 }))}><planeGeometry args={[0.47, 0.47]} /></mesh>
    {bench ? <><Bench {...BENCH} /><Blob p={[BENCH.position[0], BENCH.position[1] + 0.004, BENCH.position[2]]} sx={2.0} sz={0.95} yaw={(BENCH.rotationY * Math.PI) / 180} o={0.5} /></> : null}
    {bin ? <Bin /> : null}
    {children}
  </>
);
