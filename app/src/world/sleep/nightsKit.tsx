// What If 05 "No Sleep" (agent B): the small kit shared by the night rooms (nights.tsx), the diner (diner.tsx) and the
// wedding (wedding.tsx): merged static parts per material, a wall clock (numerals + hands, any time), a painted night
// view for windows, a light helper, and the "pump" - skin muscles that grow on the hero's arms (<Pump>), drawn with the
// same toon print as <You>. Render-safe: geometry / textures are built once per page (memo) during render.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { StageCtx } from "../../engine/context";
import { CARD_LOOK } from "../../engine/looks";
import { untone } from "../../engine/tone";
import { memo, rng } from "../util";
import { Parts, V3, box, rbox, cyl, plane, mergeAll, std, glow, canvasTex, wallWithHoles } from "../ten/motelKit";
import { ShadowPoint } from "../ten/motel";
import { printScreen } from "../../cast/You";
import { makeToon, setToon, makeHull, setHull, sblob, INK } from "../../cast/toon";
import type { Mats } from "../../cast/rig";

export { box, rbox, cyl, plane, std, glow, canvasTex, wallWithHoles, mergeAll, ShadowPoint };
export type { Parts, V3 };

/** a static set: the parts merged per material key (one draw call each) */
export const StaticParts: React.FC<{ id: string; build: () => Parts; mats: Record<string, THREE.Material>; noCast?: string[]; noRecv?: string[] }> = ({ id, build, mats, noCast = ["floor", "ceil", "wall", "glass"], noRecv = ["glass"] }) => {
  const parts = memo(`sl:parts:${id}`, () => Object.entries(build()).map(([k, gs]) => [k, mergeAll(gs)] as [string, THREE.BufferGeometry]));
  return (
    <group>
      {parts.map(([k, g]) => <mesh key={k} geometry={g} material={mats[k] ?? mats.paper} castShadow={!noCast.includes(k)} receiveShadow={!noRecv.includes(k)} frustumCulled={false} />)}
    </group>
  );
};

// ---------------------------------------------------------------- textures
/** wooden floor boards (uv in metres via worldUV; tile = 2 m) */
export const planksTex = (tag: string, base: [number, number, number], seed = 3) => canvasTex(`sl:planks:${tag}`, 512, 512, (g) => {
  const r = rng(seed), W = 512 / 6;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
    const off = (i % 2) * 85, y = j * 170 + off - 85, k = 0.82 + r() * 0.3;
    g.fillStyle = `rgb(${base[0] * k},${base[1] * k},${base[2] * k})`; g.fillRect(i * W, y, W, 171);
    g.strokeStyle = "rgba(40,24,12,0.16)"; g.lineWidth = 1.5;
    for (let n = 0; n < 6; n++) { const x = i * W + 6 + n * 12 + r() * 4; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 4, y + 50, x - 4, y + 110, x + 2, y + 171); g.stroke(); }
    g.fillStyle = "rgba(30,18,10,0.5)"; g.fillRect(i * W, y, 2, 171); g.fillRect(i * W, y, W, 2);
  }
}, [1 / 2, 1 / 2]);
/** painted concrete (garage floor) */
export const concreteTex = (tag: string, base: number, seed = 5) => canvasTex(`sl:conc:${tag}`, 512, 512, (g) => {
  const r = rng(seed);
  g.fillStyle = `rgb(${base},${base + 2},${base + 6})`; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 9000; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.04 * r()})`; g.fillRect(r() * 512, r() * 512, 3, 2); }
  g.strokeStyle = "rgba(0,0,0,0.22)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 256); g.lineTo(512, 256); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke();
}, [1 / 2.4, 1 / 2.4]);
/** wallpaper: a soft pattern of small diamonds on a flat colour (uv in metres, tile 1 m) */
export const paperTex = (tag: string, bg: string, fg: string, seed = 2) => canvasTex(`sl:paper:${tag}`, 256, 256, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  g.fillStyle = fg; g.globalAlpha = 0.55;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * 64 + 32 + (j % 2) * 32, y = j * 64 + 32;
    g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 7, y); g.lineTo(x, y + 9); g.lineTo(x - 7, y); g.closePath(); g.fill();
  }
  g.globalAlpha = 1;
  const r = rng(seed);
  for (let k = 0; k < 3000; k++) { g.fillStyle = `rgba(60,50,40,${0.05 * r()})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
}, [1, 1]);
/** cinder-block / painted brick wall (uv in metres) */
export const blockTex = (tag: string, base: [number, number, number], seed = 8) => canvasTex(`sl:block:${tag}`, 512, 512, (g) => {
  const r = rng(seed);
  g.fillStyle = `rgb(${base[0] * 0.7},${base[1] * 0.7},${base[2] * 0.7})`; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 4; row++) for (let i = -1; i < 3; i++) {
    const x = i * 256 + (row % 2) * 128, y = row * 128, k = 0.9 + r() * 0.2;
    g.fillStyle = `rgb(${base[0] * k},${base[1] * k},${base[2] * k})`; g.fillRect(x + 4, y + 4, 248, 120);
  }
  for (let k = 0; k < 7000; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.04 * r()})`; g.fillRect(r() * 512, r() * 512, 3, 3); }
}, [1 / 1.6, 1 / 1.6]);

/** a painted night view for a window: moon, stars, a tree line, far roofs with a few warm windows, a street lamp glow */
export const nightViewTex = (seed = 1, moonX = 0.7) => canvasTex(`sl:view:${seed}`, 1024, 640, (g) => {
  const r = rng(seed * 13 + 1);
  const sky = g.createLinearGradient(0, 0, 0, 640);
  sky.addColorStop(0, "#070c20"); sky.addColorStop(0.55, "#13204a"); sky.addColorStop(1, "#2a3a68");
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 640);
  for (let i = 0; i < 90; i++) { const a = r(); g.fillStyle = `rgba(225,232,255,${0.25 + 0.5 * a})`; const s = a > 0.9 ? 4 : 3; g.fillRect(r() * 1024, r() * 330, s, s); }
  const mx = moonX * 1024, my = 120;
  const halo = g.createRadialGradient(mx, my, 10, mx, my, 150);
  halo.addColorStop(0, "rgba(255,248,214,0.55)"); halo.addColorStop(1, "rgba(255,248,214,0)");
  g.fillStyle = halo; g.fillRect(mx - 160, my - 160, 320, 320);
  g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(mx, my, 48, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(210,196,150,0.55)"; for (const [dx, dy, rr] of [[-14, -8, 11], [16, 12, 8], [-4, 20, 6]]) { g.beginPath(); g.arc(mx + dx, my + dy, rr, 0, Math.PI * 2); g.fill(); }
  // far hills
  g.fillStyle = "#101a38"; g.beginPath(); g.moveTo(0, 640); g.lineTo(0, 400);
  for (let x = 0; x <= 1024; x += 32) g.lineTo(x, 380 + Math.sin(x * 0.011 + seed) * 26 + r() * 10);
  g.lineTo(1024, 640); g.fill();
  // roofs + warm windows
  let x = -20;
  while (x < 1050) {
    const w = 90 + r() * 120, top = 430 + r() * 60;
    g.fillStyle = r() < 0.5 ? "#0b1230" : "#0e1636"; g.fillRect(x, top, w, 640 - top);
    g.beginPath(); g.moveTo(x - 8, top); g.lineTo(x + w / 2, top - 38 - r() * 20); g.lineTo(x + w + 8, top); g.fill();
    if (r() < 0.45) { g.fillStyle = "#ffcf86"; g.fillRect(x + w * (0.2 + 0.4 * r()), top + 24, 20, 26); }
    x += w + 6 + r() * 20;
  }
  // trees in front: round crowns on trunks
  for (let i = 0; i < 9; i++) {
    const tx = (i + 0.3 + r() * 0.4) * 120, ty = 470 + r() * 40, tr = 55 + r() * 40;
    g.fillStyle = "#070d20"; g.fillRect(tx - 5, ty, 10, 640 - ty);
    for (let n = 0; n < 6; n++) { g.beginPath(); g.arc(tx + (r() - 0.5) * tr * 1.1, ty - tr * 0.3 + (r() - 0.5) * tr * 0.7, tr * (0.5 + 0.3 * r()), 0, Math.PI * 2); g.fill(); }
  }
  g.fillStyle = "#060b1a"; g.fillRect(0, 590, 1024, 50);
  // a street lamp
  const lx = 0.18 * 1024;
  const lg = g.createRadialGradient(lx, 470, 4, lx, 470, 90);
  lg.addColorStop(0, "rgba(255,214,140,0.8)"); lg.addColorStop(1, "rgba(255,214,140,0)");
  g.fillStyle = lg; g.fillRect(lx - 100, 370, 200, 200);
  g.fillStyle = "#0a1020"; g.fillRect(lx - 3, 470, 6, 170); g.fillStyle = "#ffe2a8"; g.beginPath(); g.arc(lx, 468, 8, 0, Math.PI * 2); g.fill();
}, [1, 1]);

/** a big painted plane that shows the night view behind a window (basic material, no fog, not lit) */
export const NightView: React.FC<{ p: V3; yaw?: number; w?: number; h?: number; seed?: number; moonX?: number }> = ({ p, yaw = 0, w = 12, h = 7.5, seed = 1, moonX = 0.7 }) => {
  const m = memo(`sl:viewMat:${seed}:${moonX}`, () => new THREE.MeshBasicMaterial({ map: nightViewTex(seed, moonX), fog: false, toneMapped: true }));
  return <mesh position={p} rotation={[0, yaw, 0]} material={m}><planeGeometry args={[w, h]} /></mesh>;
};

// ---------------------------------------------------------------- wall clock
export const clockFace = () => canvasTex("sl:clockface", 512, 512, (g) => {
  g.fillStyle = "#f6f1e4"; g.beginPath(); g.arc(256, 256, 250, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#2b2622"; g.lineCap = "round"; g.fillStyle = "#2b2622";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, r0 = 212;
    g.lineWidth = i % 3 ? 7 : 12; g.beginPath(); g.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0); g.lineTo(256 + Math.sin(a) * 238, 256 - Math.cos(a) * 238); g.stroke();
  }
  g.font = "bold 74px Arial, Helvetica, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  for (const n of [12, 3, 6, 9]) { const a = ((n % 12) / 12) * Math.PI * 2; g.fillText(String(n), 256 + Math.sin(a) * 160, 256 - Math.cos(a) * 160 + 4); }
}, [1, 1]);
/** a round wall clock (faces +z, turned by `yaw`): numerals 12/3/6/9, hour + minute hands at h:m. r = radius (m) */
export const WallClock: React.FC<{ p: V3; yaw?: number; h: number; m?: number; r?: number; rim?: string }> = ({ p, yaw = 0, h, m = 0, r = 0.2, rim = "#2b2622" }) => {
  const G = {
    rim: memo("sl:clock:rim", () => new THREE.TorusGeometry(1, 0.055, 8, 40)),
    disc: memo("sl:clock:disc", () => new THREE.CylinderGeometry(1, 1, 1, 40)),
    face: memo("sl:clock:face", () => new THREE.CircleGeometry(1, 40)),
    box: memo("sl:clock:box", () => new THREE.BoxGeometry(1, 1, 1)),
  };
  const faceM = memo("sl:clock:faceM", () => new THREE.MeshStandardMaterial({ map: clockFace(), roughness: 0.6 }));
  const rimM = memo(`sl:clock:rimM:${rim}`, () => std(rim, 0.45));
  const hand = memo("sl:clock:hand", () => std("#16120f", 0.5));
  const a = (((h % 12) + m / 60) / 12) * Math.PI * 2, b = (m / 60) * Math.PI * 2;
  return (
    <group position={p} rotation={[0, yaw, 0]} scale={r}>
      <mesh geometry={G.disc} material={rimM} rotation={[Math.PI / 2, 0, 0]} scale={[1.02, 0.1, 1.02]} />
      <mesh geometry={G.face} material={faceM} position={[0, 0, 0.056]} />
      <mesh geometry={G.rim} material={rimM} position={[0, 0, 0.05]} />
      <mesh geometry={G.box} material={hand} position={[Math.sin(a) * 0.23, Math.cos(a) * 0.23, 0.075]} rotation={[0, 0, -a]} scale={[0.075, 0.5, 0.025]} />
      <mesh geometry={G.box} material={hand} position={[Math.sin(b) * 0.36, Math.cos(b) * 0.36, 0.1]} rotation={[0, 0, -b]} scale={[0.05, 0.76, 0.025]} />
      <mesh geometry={G.disc} material={hand} position={[0, 0, 0.11]} rotation={[Math.PI / 2, 0, 0]} scale={[0.07, 0.05, 0.07]} />
    </group>
  );
};

// ---------------------------------------------------------------- lights
export type Lamp = { p: V3; color: string; i: number; d?: number; shadow?: boolean; decay?: number };
/** a night interior: the toon key points from `target` toward `sun` (the main lamp), practical point lights, a faint cool moon fill */
export const NightLights: React.FC<{ target: V3; sun: V3; keyColor?: string; keyI?: number; lamps: Lamp[]; env?: number; fill?: number; shadowSize?: number }> = ({ target, sun, keyColor = "#ffd3a0", keyI = 0.6, lamps, env = 0.1, fill = 0.4, shadowSize = 4 }) => (
  <>
    <LookRig look="night" background={false} sunWorld={[sun[0] - target[0], sun[1] - target[1], sun[2] - target[2]]} target={target} shadowSize={shadowSize} keyColor={keyColor} keyI={keyI} sky="#6a78a8" ground="#3a2e30" fillI={fill} />
    <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={env} />
    {lamps.map((l, i) => (l.shadow
      ? <ShadowPoint key={i} position={l.p} color={l.color} intensity={l.i} distance={l.d ?? 7} decay={l.decay ?? 1.5} />
      : <pointLight key={i} position={l.p} color={l.color} intensity={l.i} distance={l.d ?? 7} decay={l.decay ?? 1.5} />))}
  </>
);

// ---------------------------------------------------------------- the pump: skin muscles on the hero's arms
const sbl = {
  bi: () => sblob(0.05, 0.085, 0.056, 2.3, 0.05, 71, 26),
  fo: () => sblob(0.04, 0.095, 0.042, 2.3, 0.05, 72, 22),
  de: () => sblob(0.062, 0.058, 0.06, 2.3, 0.05, 73, 22),
};
/** growth k 0..1.2 (arm size), flex 0..1 (the biceps peaks when the forearm is curled). `m` = youMats of the hero (world). */
export const Pump: React.FC<{ m: Mats; skin: string; k: number; flex?: number; sleeve?: string; layer?: number }> = ({ m, skin, k, flex = 0, layer = NOINK }) => {
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const kit = useMemo(() => ({ fill: makeToon(), plate: makeToon({ plate: true }), hull: makeHull() }), []);
  useEffect(() => () => { kit.fill.dispose(); kit.plate.dispose(); kit.hull.dispose(); }, [kit]);
  const size = gl.getDrawingBufferSize(new THREE.Vector2());
  const W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const cl = CARD_LOOK[st?.look ?? "day"] ?? CARD_LOOK.day;
  const chest = new THREE.Vector3(0, 0.2, 0).applyMatrix4(m.spine);
  const screen = printScreen(st, W, H, chest, 3.6);
  const off = { w: 0.021, min: 2.4, max: 12, push: 0.045 };
  const p = { color: skin, gain: cl.gain, tint: cl.tint, rMax: 0.74, seed: 31.7, screen, off };
  setToon(kit.fill, p); setToon(kit.plate, p);
  setHull(kit.hull, { res: [W, H], width: 0.0168, pxMin: 1.5, pxMax: 9, pxScale, seed: 5.1, ink: untone(INK) });
  const part = (key: string, g: THREE.BufferGeometry, pos: V3, sc: V3, rot: V3 = [0, 0, 0]) => (
    <group key={key} position={pos} rotation={rot} scale={sc}>
      <mesh geometry={g} material={kit.fill} castShadow receiveShadow layers={layer} />
      <mesh geometry={g} material={kit.plate} receiveShadow layers={layer} renderOrder={1} />
      <mesh geometry={g} material={kit.hull} layers={layer} renderOrder={2} />
    </group>
  );
  if (k <= 0.001) return null;
  const arm = (s: 1 | -1) => {
    const sh = s > 0 ? m.shL : m.shR, el = s > 0 ? m.elL : m.elR;
    const g = 1 + 0.85 * k, gz = 1 + 0.75 * k + 0.35 * flex * k;
    return (
      <React.Fragment key={s}>
        <group matrixAutoUpdate={false} matrix={sh}>
          {part("bi", sbl.bi(), [s * 0.004, -0.15, 0.02 + 0.02 * k], [g, 1 + 0.2 * k, gz])}
          {part("de", sbl.de(), [s * 0.006, -0.02, 0.0], [1 + 0.25 * k, 1 + 0.2 * k, 1 + 0.25 * k])}
        </group>
        <group matrixAutoUpdate={false} matrix={el}>
          {part("fo", sbl.fo(), [0, -0.1, 0.0], [1 + 0.75 * k, 1 + 0.1 * k, 1 + 0.7 * k])}
        </group>
      </React.Fragment>
    );
  };
  return <>{arm(1)}{arm(-1)}</>;
};
