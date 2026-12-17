// What If 10 "Faked Death" (agent B): the MOTEL ROOM of What If 04 (world/ten/motel.tsx, used as it is) re-dressed as a hideout: a small table and a wooden
// chair between the bed and the lamp, noodle cups, a notepad, bottles, a duffel on the bed, a cork board of three photo cards on the back wall, and a dim
// light rig (the bedside lamp, the pink neon through the curtain gap, the laptop's cold glow) in place of the old bright one.
// Frame: the room's own (x [-2, 2], z [-2.4, 2.2], floor y = 0). The hero sits on the chair at SEAT_P facing +z, the laptop stands on the table (LAP_P),
// its screen toward him (rotY = PI).
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { MotelRoom, ShadowPoint, MOTEL, neonFlicker } from "../ten/motel";
import { CashBag } from "../ten/money";
import { NoodleCup, Steam } from "../usb/laptopA";
import { SANS, useTownFonts } from "../ten/townKit";
import { Parts, V3, PartsB, box, cyl, rbox, plane, std, canvasTex } from "./kitB";

export const TABLE = { x0: 0.4, x1: 1.5, z0: -0.25, z1: 0.4, top: 0.74 };
export const SEAT_P: V3 = [0.95, 0, -0.36];         // the chair's centre on the floor; the seat is 0.46 high
export const LAP_P: V3 = [0.9, TABLE.top, 0.2];
export const SEAT_Y = 0.46;

const boardTex = () => canvasTex("deathB:board", 1024, 640, (g) => {
  g.fillStyle = "#a9805a"; g.fillRect(0, 0, 1024, 640);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${60 + (i % 7) * 8},${40 + (i % 5) * 6},20,0.07)`; g.fillRect((i * 37) % 1024, (i * 91) % 640, 3, 3); }
  g.strokeStyle = "#5a3a1c"; g.lineWidth = 14; g.strokeRect(7, 7, 1010, 626);
  const cards: [string, string, number][] = [["BROTHER", "#6f7142", 40], ["PARTNER", "#27395c", 372], ["FIANCÉE", "#1f6b5c", 704]];
  cards.forEach(([name, col, x], i) => {
    g.save(); g.translate(x + 140, 300); g.rotate((i - 1) * 0.04); g.translate(-140, -240);
    g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(8, 10, 280, 380);
    g.fillStyle = "#f4efe3"; g.fillRect(0, 0, 280, 380);
    g.fillStyle = "#c9c4b4"; g.fillRect(18, 18, 244, 262);
    g.fillStyle = col; g.beginPath(); g.ellipse(140, 280, 100, 70, 0, Math.PI, 0); g.fill();       // shoulders
    g.fillStyle = "#e8b088"; g.beginPath(); g.arc(140, 150, 62, 0, 7); g.fill();                     // head
    g.fillStyle = "#3a2722"; g.beginPath(); g.arc(140, 134, 64, Math.PI, 0); g.fill();
    g.fillStyle = "#1a1a1e"; g.font = `900 46px ${SANS}, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, 140, 332);
    g.fillStyle = "#d8402e"; g.beginPath(); g.arc(140, -2, 14, 0, 7); g.fill();                      // the pin
    g.restore();
    g.fillStyle = "#c63a2a"; g.font = `900 120px ${SANS}, sans-serif`; g.textAlign = "center"; g.fillText("?", x + 140 + (i - 1) * 6, 560);
  });
}, [1, 1]);
const padTex = () => canvasTex("deathB:pad", 256, 340, (g) => {
  g.fillStyle = "#f3ecc8"; g.fillRect(0, 0, 256, 340);
  g.strokeStyle = "rgba(70,90,150,0.45)"; g.lineWidth = 2; for (let y = 40; y < 340; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  g.strokeStyle = "rgba(30,30,40,0.8)"; g.lineWidth = 4; g.lineCap = "round";
  for (let r = 0; r < 7; r++) { g.beginPath(); g.moveTo(22, 54 + r * 26); for (let x = 22; x < 40 + ((r * 67) % 170); x += 9) g.lineTo(x, 54 + r * 26 + ((x * 7 + r) % 9) - 4); g.stroke(); }
  g.strokeStyle = "#c63a2a"; g.lineWidth = 6; g.beginPath(); g.arc(190, 250, 34, 0, 7); g.stroke();
});
function buildProps(): Parts {
  const P: Parts = {};
  const T = TABLE;
  box(P, "tabletop", [T.x0, T.x1], [T.top - 0.04, T.top], [T.z0, T.z1]);
  for (const [x, z] of [[T.x0 + 0.04, T.z0 + 0.04], [T.x1 - 0.04, T.z0 + 0.04], [T.x0 + 0.04, T.z1 - 0.04], [T.x1 - 0.04, T.z1 - 0.04]] as [number, number][]) box(P, "legs", [x - 0.025, x + 0.025], [0, T.top - 0.04], [z - 0.025, z + 0.025]);
  // the chair
  const [cx, , cz] = SEAT_P;
  box(P, "chair", [cx - 0.23, cx + 0.23], [SEAT_Y - 0.04, SEAT_Y], [cz - 0.23, cz + 0.23]);
  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]] as [number, number][]) box(P, "chairLeg", [cx + x - 0.02, cx + x + 0.02], [0, SEAT_Y - 0.04], [cz + z - 0.02, cz + z + 0.02]);
  box(P, "chair", [cx - 0.23, cx + 0.23], [SEAT_Y + 0.2, SEAT_Y + 0.5], [cz - 0.26, cz - 0.23]);
  for (const x of [-0.2, 0.2]) box(P, "chairLeg", [cx + x - 0.02, cx + x + 0.02], [SEAT_Y, SEAT_Y + 0.5], [cz - 0.26, cz - 0.22]);
  // clutter on the table: a notepad, a pen, a water bottle, a takeaway tub, a phone-free corner
  plane(P, "pad", [1.3, T.top + 0.003, 0.0], 0.2, 0.27, [-Math.PI / 2, 0.3, 0]);
  cyl(P, "pen", [1.4, T.top + 0.013, 0.1], 0.004, 0.004, 0.14, 8, [0, 0, Math.PI / 2 - 0.4]);
  cyl(P, "bottle", [1.42, T.top, 0.3], 0.034, 0.034, 0.2, 14); cyl(P, "bottleCap", [1.42, T.top + 0.2, 0.3], 0.014, 0.014, 0.03, 10);
  
  // a chair-back jacket and a bag by the bed foot, shoes
  rbox(P, "jacket", [cx, SEAT_Y + 0.36, cz - 0.28], [0.44, 0.34, 0.07], 0.05);
  rbox(P, "shoe", [0.2, 0.05, 0.55], [0.12, 0.09, 0.28], 0.03, 0.6); rbox(P, "shoe", [0.42, 0.05, 0.6], [0.12, 0.09, 0.28], 0.03, 0.2);
  // the cork board on the back wall (right of the print)
  box(P, "boardBack", [0.78, 1.92], [1.02, 1.74], [-2.4, -2.37]);
  plane(P, "board", [1.35, 1.38, -2.368], 1.12, 0.7, [0, 0, 0]);
  // clothes on the bed
  rbox(P, "shirt", [-0.55, MOTEL.bed.top + 0.04, -0.7], [0.5, 0.08, 0.4], 0.04, 0.3); rbox(P, "shirt2", [-0.2, MOTEL.bed.top + 0.04, -1.55], [0.42, 0.07, 0.34], 0.04, -0.2);
  return P;
}
export const MotelProps: React.FC<{ f: number; cups?: boolean }> = ({ f, cups = true }) => {
  useTownFonts();
  const M = useMemo(() => ({
    tabletop: std("#8a6a48", 0.6), legs: std("#4a3a2c", 0.6), chair: std("#7a5a3c", 0.65), chairLeg: std("#4a3a2c", 0.6),
    pad: new THREE.MeshStandardMaterial({ map: padTex(), roughness: 0.9 }), pen: std("#1a2a5a", 0.4), bottle: std("#9ac8e8", 0.2, 0, { transparent: true, opacity: 0.7 }), bottleCap: std("#d8402e", 0.5),
    tub: std("#e8e2d0", 0.8), jacket: std("#3a3d44", 0.95), shoe: std("#3a2a20", 0.8), shirt: std("#7a8aa8", 1), shirt2: std("#c9b48a", 1),
    board: new THREE.MeshStandardMaterial({ map: boardTex(), roughness: 0.9 }), boardBack: std("#5a3a1c", 0.7),
  }) as Record<string, THREE.Material>, []);
  return (
    <group>
      <PartsB id="motelprops" build={buildProps} mats={M} noShadow={["board"]} />
      {cups ? <><NoodleCup p={[0.52, TABLE.top, 0.22]} s={1.3} /><Steam p={[0.52, TABLE.top + 0.14, 0.22]} t={f / 30} /><NoodleCup p={[0.6, TABLE.top, 0.0]} s={1.3} /></> : null}
      <CashBag position={[-0.55, MOTEL.bed.top + 0.12, -1.55]} rotation={[0, 1.2, 0]} fill={0.25} />
    </group>
  );
};

/** the dim hideout light: the bedside lamp (low), the pink neon through the curtain gap, the laptop's cold glow is added by the shot */
export const MotelLightsB: React.FC<{ f: number; hero: V3; lamp?: number; neon?: number; keyCol?: string; keyI?: number }> = ({ f, hero, lamp = 0.8, neon = 1, keyCol = "#bcd0ff", keyI = 0.55 }) => {
  const nf = neon * neonFlicker(f);
  const L = MOTEL.lampBulb, g = MOTEL.win.gap;
  return (
    <>
      <LookRig look="night" background={false} sunWorld={[0.15, 0.3, 1]} target={hero} shadowSize={3} keyColor={keyCol} keyI={keyI} sky="#222a44" ground="#1a1410" fillI={0.42} />
      <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.1} />
      <pointLight position={[0.0, 2.3, 0.4]} color="#8890b0" intensity={0.5} distance={6} decay={1.2} />
      <ShadowPoint position={[L[0], L[1] - 0.08, L[2] + 0.04]} color="#ffbf78" intensity={3.2 * lamp} distance={7} decay={1.5} />
      <pointLight position={[L[0], 2.2, L[2] + 0.4]} color="#ffbf78" intensity={0.6 * lamp} distance={5} decay={1.2} />
      <pointLight position={[MOTEL.X0 + 0.45, 1.5, g]} color="#ff3c86" intensity={1.8 * nf} distance={4.2} decay={1.6} />
      <pointLight position={[MOTEL.X0 + 0.5, 1.9, g + 0.9]} color="#ff4a90" intensity={0.8 * nf} distance={3.4} decay={1.5} />
    </>
  );
};
export const MotelSet: React.FC<{ f: number; hero: V3; cups?: boolean; keyCol?: string; keyI?: number }> = ({ f, hero, cups, keyCol, keyI }) => (
  <>
    <MotelLightsB f={f} hero={hero} keyCol={keyCol} keyI={keyI} />
    <MotelRoom neon={neonFlicker(f)} tvOn={0} bathLight={0.2} />
    <MotelProps f={f} cups={cups} />
  </>
);
void NOINK;
