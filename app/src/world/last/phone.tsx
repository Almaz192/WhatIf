// What If 03 "Last Human" (agent C): HIS PHONE for shot 3a. A plain slab phone in a muted teal case (camera bump, no
// logo, no brand), its lock screen is our own UI: a soft dawn wallpaper, the status bar (time, four signal bars,
// battery), a big clock 12:04 (noon) and, when the signal is gone, "No service" next to the empty bars and on a card
// under the clock. The bars drop one by one (the dying bar blinks before it goes).
// Units: metres. In phone space the screen faces +z, the long side is +y. `phoneMatrix` places it in his right hand.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NOINK } from "../../engine/ink";
import { canvasTexture } from "../../engine/texcache";
import { youMats } from "../../cast/You";
import type { YouProps } from "../../cast/You";
import { memo, UI_FONT, useUiFont, V3 } from "./plantKit";

export const PHONE = { w: 0.071, h: 0.15, d: 0.0085, scrW: 0.0655, scrH: 0.1425 };

/** what the screen shows: bars 0..4 (fractional = the next bar blinking out), `noSvc` 0..1 ("No service" fades in) */
export type PhoneUI = { bars: number; noSvc: number; bright?: number };

const W = 540, H = Math.round((W * PHONE.scrH) / PHONE.scrW);   // 540 x 1175 canvas
/** draw the lock screen for a quantised state */
function drawScreen(g: CanvasRenderingContext2D, full: number, blink: boolean, noSvc: number) {
  // wallpaper: dawn gradient with two soft hills
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#1d3f57"); gr.addColorStop(0.45, "#4c7d8c"); gr.addColorStop(0.72, "#e8a07a"); gr.addColorStop(1, "#f3c99a");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(40,70,80,0.55)"; g.beginPath(); g.moveTo(0, H * 0.8); g.bezierCurveTo(W * 0.3, H * 0.7, W * 0.6, H * 0.86, W, H * 0.76); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  g.fillStyle = "rgba(30,50,60,0.7)"; g.beginPath(); g.moveTo(0, H * 0.9); g.bezierCurveTo(W * 0.4, H * 0.82, W * 0.7, H * 0.95, W, H * 0.88); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  g.fillStyle = "#ffffff"; g.textBaseline = "middle";
  // status bar: time (left), [No service] bars battery (right)
  g.font = `700 34px ${UI_FONT}, sans-serif`; g.textAlign = "left"; g.fillText("12:04", 36, 44);
  // battery
  const bx = W - 36 - 50;
  g.strokeStyle = "#ffffff"; g.lineWidth = 3; g.beginPath(); g.roundRect(bx, 32, 46, 24, 6); g.stroke();
  g.fillRect(bx + 47, 39, 4, 10); g.fillRect(bx + 4, 36, 28, 16);
  // bars (4 ascending)
  const x0 = bx - 18 - 4 * 13;
  for (let i = 0; i < 4; i++) {
    const h = 10 + i * 6, x = x0 + i * 13, y = 56 - h;
    const on = i < full || (i === full && blink);
    g.fillStyle = on ? "#ffffff" : "rgba(255,255,255,0.32)";
    g.beginPath(); g.roundRect(x, y, 9, h, 2); g.fill();
  }
  if (noSvc > 0) {
    g.globalAlpha = noSvc;
    g.font = `600 30px ${UI_FONT}, sans-serif`; g.textAlign = "right"; g.fillText("No service", x0 - 14, 44);
    g.globalAlpha = 1;
  }
  // big clock
  g.textAlign = "center"; g.font = `300 168px ${UI_FONT}, sans-serif`; g.fillStyle = "rgba(255,255,255,0.96)";
  g.fillText("12:04", W / 2, 300);
  // the card under the clock
  if (noSvc > 0) {
    g.globalAlpha = noSvc;
    g.fillStyle = "rgba(20,28,34,0.55)"; g.beginPath(); g.roundRect(60, 430, W - 120, 120, 30); g.fill();
    // crossed-out bars icon
    for (let i = 0; i < 4; i++) { const h = 14 + i * 9; g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.roundRect(104 + i * 16, 512 - h, 11, h, 2); g.fill(); }
    g.strokeStyle = "#ff6a55"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(96, 506); g.lineTo(166, 452); g.stroke();
    g.fillStyle = "#ffffff"; g.font = `700 54px ${UI_FONT}, sans-serif`; g.textAlign = "left"; g.fillText("No service", 190, 490);
    g.globalAlpha = 1;
  }
}

const geo = () => memo("phone-geo", () => ({
  body: new RoundedBoxGeometry(PHONE.w, PHONE.h, PHONE.d, 4, 0.008),
  screen: new THREE.PlaneGeometry(PHONE.scrW, PHONE.scrH),
  bump: new RoundedBoxGeometry(0.026, 0.04, 0.003, 3, 0.006),
  lens: new THREE.CylinderGeometry(0.0055, 0.0055, 0.0025, 20).rotateX(Math.PI / 2),
}));

/** the phone with its live screen (phone space; place it with `matrix`) */
export const Phone: React.FC<{ matrix: THREE.Matrix4; ui: PhoneUI; frame: number }> = ({ matrix, ui, frame }) => {
  const font = useUiFont();
  const G = geo();
  const mats = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({ color: "#2f6461", roughness: 0.55, metalness: 0.05 }),
    rim: new THREE.MeshStandardMaterial({ color: "#1c1f22", roughness: 0.35, metalness: 0.5 }),
    screen: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    lens: new THREE.MeshStandardMaterial({ color: "#0b0c0e", roughness: 0.1, metalness: 0.6 }),
    glass: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.06, depthWrite: false }),
  }), []);
  const full = Math.floor(ui.bars + 1e-6);
  const frac = ui.bars - full;
  const blink = frac > 0.05 && Math.floor(frame / 3) % 2 === 0;
  const ns = Math.round(ui.noSvc * 6) / 6;
  const key = `phone:${full}:${blink ? 1 : 0}:${ns.toFixed(2)}:${font ? 1 : 0}`;
  const tex = font ? canvasTexture(key, W, H, 1, frame, (g) => drawScreen(g, full, blink, ns)) : null;
  if (mats.screen.map !== tex) { mats.screen.map = tex; mats.screen.needsUpdate = true; }
  mats.screen.color.setScalar(tex ? ui.bright ?? 1.15 : 0.02);
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh geometry={G.body} material={mats.body} layers={NOINK} castShadow receiveShadow />
      <mesh geometry={G.screen} material={mats.rim} layers={NOINK} position={[0, 0, PHONE.d / 2 + 0.0002]} scale={[1.04, 1.02, 1]} />
      <mesh geometry={G.screen} material={mats.screen} layers={NOINK} position={[0, 0, PHONE.d / 2 + 0.0005]} />
      <mesh geometry={G.screen} material={mats.glass} layers={NOINK} position={[0, 0, PHONE.d / 2 + 0.0008]} />
      <mesh geometry={G.bump} material={mats.rim} layers={NOINK} position={[-0.016, 0.047, -PHONE.d / 2 - 0.0012]} />
      <mesh geometry={G.lens} material={mats.lens} layers={NOINK} position={[-0.016, 0.056, -PHONE.d / 2 - 0.003]} />
      <mesh geometry={G.lens} material={mats.lens} layers={NOINK} position={[-0.016, 0.039, -PHONE.d / 2 - 0.003]} />
    </group>
  );
};

type Placed = Pick<YouProps, "pose" | "t" | "look" | "reachL" | "reachR" | "position" | "rotationY" | "scale" | "breathe" | "shiver">;
/** the phone held in his right hand: hand-bone local offset + rotation (radians, XYZ) */
export function phoneMatrix(p: Placed, local: V3 = [0.0, -0.1, 0.03], rot: V3 = [0, 0, 0]) {
  const m = youMats(p).haR;
  return m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...local), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
}
/** world position of a point in phone space */
export const phonePoint = (m: THREE.Matrix4, local: V3 = [0, 0, 0]) => new THREE.Vector3(...local).applyMatrix4(m);
