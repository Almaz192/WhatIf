// What If 09 "Bitcoin USB" (agent A): HIS ROOM for the whole video = the What If 05 bedroom (world/sleep/nights.tsx) with the
// study desk (world/sleep/study.tsx), copied here so the light, the window (night / sunny day / red-blue glow behind a drawn
// curtain with two silhouettes) and the chair (an office chair on wheels that rolls and reclines) are props.
// Metres, y up, the bedroom frame: back wall z = -3, the camera side is open (front = a wall with a shelf at z = +0.9 for the
// shots that look the other way). He sits at SIT facing +z; the laptop stands on the desk with its screen toward him (-z).
import React from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { untone } from "../../engine/tone";
import { memo, rng } from "../util";
import { Parts, V3, box, rbox, cyl, plane, std, canvasTex, wallWithHoles, StaticParts, NightView, ShadowPoint, WallClock, planksTex, paperTex } from "../sleep/nightsKit";

export const ROOM = { x0: -2.0, x1: 2.0, z0: -3.0, z1: 0.9, H: 2.7, win: { a: [-1.75, -0.45] as [number, number], y: [1.1, 2.2] as [number, number] } };
export const DESK = { x0: -0.2, x1: 1.12, z0: -1.06, z1: -0.44, top: 0.74 };
export const SIT: V3 = [0.45, 0, -1.36];
export const SEAT = 0.48;
const BED = { x0: -2.0, x1: 0.15, z0: -2.7, z1: -1.7, top: 0.5 };
const BLAMP: V3 = [0.75, 0.62, -2.6];

const mats = () => memo("usbA:room:mats", () => ({
  floorB: new THREE.MeshStandardMaterial({ map: planksTex("b", [176, 124, 78], 4), roughness: 0.6 }),
  wallB: new THREE.MeshStandardMaterial({ map: paperTex("b", "#4f8f93", "#78b2b0"), roughness: 0.9 }),
  ceilB: std("#e8e0cc", 0.95), trim: std("#f1ead8", 0.6), bedWood: std("#8a5a36", 0.6), mattress: std("#f1ead8", 0.9), duvet: std("#c8643c", 0.85), duvetB: std("#e8b84a", 0.85),
  pillow: std("#f6efdc", 0.9), pillowB: std("#4a7a8a", 0.9), curtainB: std("#e0a83a", 0.9), frame: std("#f1ead8", 0.55), frameD: std("#2a2018", 0.6),
  glass: std("#20283a", 0.05, 0.2, { transparent: true, opacity: 0.1, depthWrite: false }), lampBase: std("#8a5a36", 0.5),
  rug: std("#c8a06a", 1), shelf: std("#7a5a3a", 0.7), wood: std("#a8743e", 0.55), woodD: std("#6a4426", 0.6), metal: std("#2f6f73", 0.45, 0.3), black: std("#1d1d22", 0.5),
  book1: std("#c8433a", 0.7), book2: std("#2f6f8a", 0.7), book3: std("#e0a63a", 0.7), book4: std("#4a7a52", 0.7),
} as Record<string, THREE.Material>));
function roomParts(): Parts {
  const P: Parts = {}, S = ROOM, b = BED, W = S.win, t = 0.05, zf: [number, number] = [S.z0 - 0.14, S.z0 + 0.03];
  box(P, "floorB", [S.x0 - 0.15, S.x1 + 0.15], [-0.06, 0], [S.z0 - 0.15, S.z1 + 0.8], 1);
  box(P, "ceilB", [S.x0 - 0.15, S.x1 + 0.15], [S.H, S.H + 0.05], [S.z0 - 0.15, S.z1], 1);
  wallWithHoles(P, "wallB", "z", [S.z0 - 0.15, S.z0], [S.x0, S.x1], S.H, [{ a: W.a, y: W.y }], 1);
  box(P, "wallB", [S.x0 - 0.15, S.x0], [0, S.H], [S.z0 - 0.15, S.z1], 1);
  box(P, "wallB", [S.x1, S.x1 + 0.15], [0, S.H], [S.z0 - 0.15, S.z1], 1);
  box(P, "trim", [S.x0, S.x1], [0, 0.1], [S.z0, S.z0 + 0.02]); box(P, "trim", [S.x0, S.x0 + 0.02], [0, 0.1], [S.z0, S.z1]); box(P, "trim", [S.x1 - 0.02, S.x1], [0, 0.1], [S.z0, S.z1]);
  // the window
  box(P, "frame", W.a, [W.y[0], W.y[0] + t], zf); box(P, "frame", W.a, [W.y[1] - t, W.y[1]], zf);
  box(P, "frame", [W.a[0], W.a[0] + t], W.y, zf); box(P, "frame", [W.a[1] - t, W.a[1]], W.y, zf);
  const mx = (W.a[0] + W.a[1]) / 2, my = (W.y[0] + W.y[1]) / 2;
  box(P, "frame", [mx - 0.02, mx + 0.02], W.y, [S.z0 - 0.1, S.z0 - 0.06]); box(P, "frame", W.a, [my - 0.02, my + 0.02], [S.z0 - 0.101, S.z0 - 0.061]);
  plane(P, "glass", [mx, my, S.z0 - 0.08], W.a[1] - W.a[0] - 0.08, W.y[1] - W.y[0] - 0.08);
  box(P, "frame", [W.a[0] - 0.07, W.a[1] + 0.07], [W.y[0] - 0.03, W.y[0]], [S.z0 - 0.14, S.z0 + 0.1]);
  for (const x of [W.a[0] - 0.1, W.a[1] + 0.1]) rbox(P, "curtainB", [x, 1.625, S.z0 + 0.07], [0.24, 1.45, 0.07], 0.03);
  box(P, "frameD", [W.a[0] - 0.26, W.a[1] + 0.26], [2.36, 2.385], [S.z0 + 0.05, S.z0 + 0.075]);       // the curtain rod
  // the bed
  box(P, "bedWood", [b.x0, b.x1], [0.12, 0.3], [b.z0, b.z1], 0.6);
  for (const x of [b.x0 + 0.05, b.x1 - 0.05]) for (const z of [b.z0 + 0.05, b.z1 - 0.05]) box(P, "woodD", [x - 0.03, x + 0.03], [0, 0.12], [z - 0.03, z + 0.03]);
  rbox(P, "bedWood", [b.x0 + 0.03, 0.8, (b.z0 + b.z1) / 2], [0.06, 0.95, b.z1 - b.z0 + 0.04], 0.02);
  rbox(P, "mattress", [(b.x0 + b.x1) / 2, 0.4, (b.z0 + b.z1) / 2], [b.x1 - b.x0 - 0.04, 0.2, b.z1 - b.z0 - 0.04], 0.04);
  rbox(P, "duvet", [(b.x0 + b.x1) / 2 + 0.28, b.top - 0.005, (b.z0 + b.z1) / 2], [b.x1 - b.x0 - 0.5, 0.075, b.z1 - b.z0 + 0.02], 0.03);
  rbox(P, "duvetB", [b.x1 - 0.3, b.top - 0.002, (b.z0 + b.z1) / 2], [0.12, 0.082, b.z1 - b.z0 + 0.025], 0.03);
  for (const z of [b.z0 + 0.28, b.z1 - 0.28]) rbox(P, "pillow", [b.x0 + 0.38, b.top + 0.055, z], [0.34, 0.13, 0.5], 0.06);
  // nightstand, lamp base, shelf with books, rug
  rbox(P, "bedWood", [BLAMP[0], 0.28, BLAMP[2]], [0.46, 0.56, 0.4], 0.012);
  cyl(P, "lampBase", [BLAMP[0], BLAMP[1] - 0.06, BLAMP[2]], 0.07, 0.05, 0.05, 18); cyl(P, "lampBase", [BLAMP[0], BLAMP[1] - 0.02, BLAMP[2]], 0.012, 0.012, 0.22, 8);
  box(P, "shelf", [0.9, 1.75], [1.45, 1.49], [S.z0, S.z0 + 0.2]);
  for (let i = 0; i < 7; i++) rbox(P, `book${1 + (i % 4)}`, [1.0 + i * 0.075, 1.49 + 0.1 + 0.012 * (i % 3), S.z0 + 0.1], [0.055, 0.2 + 0.024 * (i % 3), 0.14], 0.006);
  rbox(P, "rug", [-0.7, 0.012, -0.7], [1.5, 0.02, 1.3], 0.006);
  // the desk (no chair)
  const d = DESK;
  box(P, "wood", [d.x0, d.x1], [d.top - 0.035, d.top], [d.z0, d.z1]);
  box(P, "woodD", [d.x0 + 0.02, d.x1 - 0.02], [0.2, d.top - 0.035], [d.z1 - 0.03, d.z1 - 0.01]);
  box(P, "woodD", [d.x0 + 0.02, d.x0 + 0.06], [0, d.top - 0.035], [d.z0 + 0.02, d.z1 - 0.03]);
  box(P, "woodD", [d.x1 - 0.06, d.x1 - 0.02], [0, d.top - 0.035], [d.z0 + 0.02, d.z1 - 0.03]);
  return P;
}
/** the wall behind the camera for the shots that look toward +z (blurred: a shelf with books, a door) */
function frontParts(): Parts {
  const P: Parts = {}, z = 1.55;
  box(P, "wallB", [-2.15, 2.15], [0, 2.7], [z, z + 0.1], 1); box(P, "wallB", [-2.15, -2], [0, 2.7], [0.9, z], 1); box(P, "wallB", [2, 2.15], [0, 2.7], [0.9, z], 1); box(P, "ceilB", [-2.15, 2.15], [2.7, 2.75], [0.9, z], 1);
  box(P, "trim", [-1.5, -0.6], [0, 2.1], [z - 0.05, z - 0.005]); box(P, "bedWood", [-1.42, -0.68], [0, 2.02], [z - 0.07, z - 0.055]);
  for (const y of [0.35, 0.8, 1.25, 1.7]) { box(P, "shelf", [0.0, 1.5], [y, y + 0.04], [z - 0.28, z - 0.01]); for (let i = 0; i < 14; i++) if ((i + Math.round(y * 10)) % 5) rbox(P, `book${1 + ((i * 3 + Math.round(y * 4)) % 4)}`, [0.1 + i * 0.1, y + 0.16, z - 0.14], [0.075, 0.22 + 0.03 * (i % 3), 0.17], 0.006); }
  return P;
}

// ---------------------------------------------------------------- the sunny view, the drawn curtain, the silhouettes
const dayTex = () => canvasTex("usbA:day", 1024, 1024, (g) => {
  const s = g.createLinearGradient(0, 0, 0, 620); s.addColorStop(0, "#5fb0ee"); s.addColorStop(1, "#d4eefb"); g.fillStyle = s; g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = "rgba(255,255,255,0.9)"; for (const [x, y, r] of [[180, 210, 60], [250, 190, 80], [330, 220, 55], [720, 130, 50], [790, 115, 70], [860, 140, 46]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  const r = rng(4);
  g.fillStyle = "#e9dcc0"; g.fillRect(420, 470, 330, 260); g.fillStyle = "#b5523c"; g.beginPath(); g.moveTo(390, 480); g.lineTo(585, 350); g.lineTo(780, 480); g.fill();
  g.fillStyle = "#7fa8c4"; g.fillRect(480, 540, 70, 90); g.fillRect(620, 540, 70, 90);
  for (let i = 0; i < 70; i++) { g.fillStyle = ["#4f9a48", "#6db457", "#3d8040", "#86c765"][i % 4]; g.beginPath(); g.arc((i % 2 ? 0.03 + 0.36 * r() : 0.76 + 0.24 * r()) * 1024, 430 + r() * 280, 36 + r() * 60, 0, 7); g.fill(); }
  g.fillStyle = "#7fbf5a"; g.fillRect(0, 700, 1024, 324);
}, [1, 1]);
const CW = 704, CH = 736;      // the drawn curtain's picture: folds x the silhouettes behind it (redrawn every frame, deterministic)
const person = (g: CanvasRenderingContext2D) => {
  g.beginPath(); g.ellipse(0, 0, 46, 58, 0, 0, 7); g.fill(); g.fillRect(-20, 40, 40, 50);
  g.beginPath(); g.moveTo(-28, 68); g.quadraticCurveTo(-104, 82, -112, 150); g.lineTo(-118, 800); g.lineTo(118, 800); g.lineTo(112, 150); g.quadraticCurveTo(104, 82, 28, 68); g.fill();
};
const curtainCv = () => memo("usbA:curtain", () => { const c = document.createElement("canvas"); c.width = CW; c.height = CH; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { g: c.getContext("2d")!, t }; });
const folds = () => memo("usbA:folds", () => { const c = document.createElement("canvas"); c.width = CW; c.height = 1; const g = c.getContext("2d")!; for (let x = 0; x < CW; x++) { const v = Math.round(255 * Math.min(1, 0.72 + 0.17 * Math.sin(x * 0.13) + 0.1 * Math.sin(x * 0.047 + 1))); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, 1); } return c; });
/** men = [x 0..1 across the window, size] */
const drawCurtain = (men: number[]) => {
  const { g, t } = curtainCv();
  g.globalCompositeOperation = "source-over"; g.filter = "none"; g.drawImage(folds(), 0, 0, CW, CH);
  const v = g.createLinearGradient(0, 0, 0, CH); v.addColorStop(0, "rgba(0,0,0,0.25)"); v.addColorStop(0.5, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.3)"); g.fillStyle = v; g.fillRect(0, 0, CW, CH);
  g.filter = "blur(7px)"; g.fillStyle = "rgba(4,5,10,0.88)";
  men.forEach((x, i) => { g.save(); g.translate(x * CW, 250 + i * 26); g.scale(1.35, 1.35); person(g); g.restore(); });
  g.filter = "none"; t.needsUpdate = true;
  return t;
};
const viewM = () => memo("usbA:views", () => ({
  day: new THREE.MeshBasicMaterial({ map: dayTex(), fog: false, color: new THREE.Color(1.5, 1.5, 1.45) }),
  curtain: new THREE.MeshBasicMaterial({ map: curtainCv().t, fog: false }),
  shade: new THREE.MeshStandardMaterial({ color: "#f6dca8", roughness: 0.9, side: THREE.DoubleSide, emissive: new THREE.Color("#ffb860"), emissiveIntensity: 1.1 }),
}));
const _c = new THREE.Color();

export type RoomLight = { key: V3; keyColor: string; keyI?: number };      // the direction TOWARD the toon key light (the people are drawn by it)
export type RoomAProps = {
  light: RoomLight; target?: V3; clockH?: number; clockM?: number;
  lamp?: number;        // the bedside lamp (warm), 0..1
  fill?: number; env?: number; day?: number;       // day = 1: sun through the window, a bright room
  front?: boolean;      // the wall behind the camera side (shots looking at the laptop's screen)
  drawn?: string | null;     // the curtain is drawn and lit from outside in this colour (hex)
  men?: number[];       // silhouettes outside, x 0..1 across the window (outside 0..1 = hidden)
  amb?: string;         // hemisphere sky colour
  shadowSize?: number;
};
export const RoomA: React.FC<RoomAProps> = ({ light, target = [0.4, 1.1, -1.3], clockH = 1, clockM = 20, lamp = 1, fill = 0.55, env = 0.14, day = 0, front = false, drawn = null, men = [], amb, shadowSize = 3 }) => {
  const M = mats(), V = viewM(), S = ROOM, W = S.win, wx = (W.a[0] + W.a[1]) / 2, wy = (W.y[0] + W.y[1]) / 2;
  if (drawn) drawCurtain(men);
  if (drawn) V.curtain.color.copy(untone(_c.set(drawn)));
  V.shade.emissiveIntensity = 0.06 + 1.1 * lamp;
  return (
    <group>
      <LookRig look={day ? "interior" : "night"} background={false} sunWorld={light.key} target={target} shadowSize={shadowSize} keyColor={light.keyColor} keyI={light.keyI ?? 0.6} sky={amb ?? (day ? "#eef4ff" : "#6a78a8")} ground={day ? "#b89a78" : "#3a2e30"} fillI={fill} />
      <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={env} />
      <StaticParts id="usbA:room" build={roomParts} mats={M} />
      {front ? <StaticParts id="usbA:front" build={frontParts} mats={M} /> : null}
      <WallClock p={[0.28, 2.1, S.z0 + 0.03]} h={clockH} m={clockM} r={0.2} rim="#f1ead8" />
      <mesh position={[BLAMP[0], BLAMP[1] + 0.18, BLAMP[2]]} material={V.shade}><cylinderGeometry args={[0.1, 0.16, 0.2, 24, 1, true]} /></mesh>
      {lamp > 0 ? <ShadowPoint position={[BLAMP[0], BLAMP[1] + 0.2, BLAMP[2] + 0.1]} color="#ffbf78" intensity={4.2 * lamp} distance={6} decay={1.5} /> : null}
      {day ? <>
        <mesh position={[wx - 0.1, wy + 0.1, S.z0 - 1.6]} material={V.day} layers={NOINK}><planeGeometry args={[4.4, 4.4]} /></mesh>
        <pointLight position={[wx, 1.9, S.z0 + 0.5]} color="#fff3d8" intensity={7} distance={7} decay={1.2} />
        <pointLight position={[0.3, 2.2, 0.7]} color="#fff6e4" intensity={5} distance={7} decay={1.2} />
      </> : drawn ? null : <><pointLight position={[-1.1, 1.9, -2.6]} color="#6f8ce8" intensity={2.0} distance={5} decay={1.5} /><NightView p={[-1.1, 2.1, -6.5]} w={16} h={10} seed={2} moonX={0.55} /></>}
      {drawn ? <mesh position={[wx, 1.64, S.z0 + 0.035]} material={V.curtain} layers={NOINK}><planeGeometry args={[W.a[1] - W.a[0] + 0.1, 1.4]} /></mesh> : null}
    </group>
  );
};

// ---------------------------------------------------------------- the office chair (wheels on the floor; seat top at y = SEAT)
const chairM = () => memo("usbA:chair:m", () => ({ seat: std("#3a3f4a", 0.8), seatB: std("#4a505e", 0.8), metal: std("#2a2c30", 0.4, 0.5) }));
export const ChairA: React.FC<{ z?: number; x?: number; recline?: number }> = ({ z = SIT[2], x = SIT[0], recline = 0 }) => {
  const m = chairM();
  return (
    <group position={[x, 0, z - 0.02]}>
      {[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2 + 0.3; return <group key={i} rotation={[0, a, 0]}><mesh position={[0, 0.075, 0.14]} rotation={[0.12, 0, 0]} material={m.metal} castShadow><boxGeometry args={[0.04, 0.03, 0.28]} /></mesh><mesh position={[0, 0.03, 0.27]} rotation={[0, 0, Math.PI / 2]} material={m.metal}><cylinderGeometry args={[0.03, 0.03, 0.04, 14]} /></mesh></group>; })}
      <mesh position={[0, 0.25, 0]} material={m.metal}><cylinderGeometry args={[0.03, 0.03, 0.34, 14]} /></mesh>
      <group position={[0, SEAT - 0.04, 0]} rotation={[-recline * 0.4, 0, 0]}><mesh material={m.seat} castShadow receiveShadow><boxGeometry args={[0.46, 0.07, 0.44]} /></mesh></group>
      <group position={[0, SEAT, -0.2]} rotation={[-recline, 0, 0]}>
        <mesh position={[0, 0.04, -0.035]} material={m.metal}><boxGeometry args={[0.06, 0.16, 0.02]} /></mesh>
        <mesh position={[0, 0.34, -0.03]} material={m.seatB} castShadow receiveShadow><boxGeometry args={[0.44, 0.48, 0.055]} /></mesh>
      </group>
    </group>
  );
};
