// READY
// What If 10 "Faked Death" (agent B): the cop's CHEAP PHONE with a text thread (no real app, no logo): a plain dark slab with thick bezels, a chin
// button, a speaker slit; the screen shows our own thread: a header with the sender, big bubbles (a short line fills the width).
//   <TextPhone matrix | position rotation scale  title="UNKNOWN"  lines=[{ text, side: "in" | "out", at, lit? }]  f  on glow />
//   at  = the frame the bubble pops in (before it: not drawn; 6 frames of a soft pop). Put `at` <= the shot's first frame for a bubble that is
//         simply there. lit = the frame the line lights up (yellow text, bright rim, a small pulse).
//   f   = the current absolute frame; on = screen on (default 1); glow = strength of the screen's light on the surroundings (default 1).
// Phone space (metres): the screen faces +z, the long side is +y, origin = the middle of the body. PH = its size.
// Render-safe: the screen is a canvas texture keyed by the quantised state (cached by the engine), nothing is set in effects.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NOINK } from "../../engine/ink";
import { canvasTexture } from "../../engine/texcache";
import { memo } from "../util";
import { SANS, useTownFonts } from "../ten/townKit";

type V3 = [number, number, number];
export const PH = { w: 0.074, h: 0.152, d: 0.011, scrW: 0.062, scrH: 0.118, scrY: 0.0085 };
export type TextLine = { text: string; side: "in" | "out"; at: number; lit?: number };
export type TextPhoneProps = {
  matrix?: THREE.Matrix4; position?: V3; rotation?: V3; scale?: number;
  title?: string; lines: TextLine[]; f: number; on?: number | boolean; glow?: number;
  draft?: { text: string; until: number };   // a compose bar at the bottom with this text and a send arrow; it empties at `until`
};
const W = 540, H = Math.round((W * PH.scrH) / PH.scrW);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const INNER = 440;

/** the biggest size at which the text wraps into <= 4 lines inside the bubble width */
const fit = (g: CanvasRenderingContext2D, text: string) => {
  for (let s = 116; s >= 40; s -= 4) {
    g.font = `900 ${s}px ${SANS}, sans-serif`;
    const words = text.split(" "), rows: string[] = [];
    let cur = "", ok = true;
    for (const w of words) {
      if (g.measureText(w).width > INNER) { ok = false; break; }
      const t = cur ? `${cur} ${w}` : w;
      if (g.measureText(t).width <= INNER) cur = t; else { rows.push(cur); cur = w; }
    }
    if (!ok) continue;
    rows.push(cur);
    if (rows.length <= 4) return { s, rows };
  }
  return { s: 40, rows: [text] };
};
type Box = { y: number; h: number; s: number; rows: string[] };
const layout = (g: CanvasRenderingContext2D, lines: TextLine[], bottom: number): Box[] => {
  let y = 170;
  const out: Box[] = [];
  for (const l of lines) {
    const { s, rows } = fit(g, l.text), h = rows.length * s * 1.12 + 44;
    out.push({ y, h, s, rows }); y += h + 26;
  }
  // too tall: the thread is anchored to the bottom (newest lowest), the same offset for every frame
  const over = y - (H - bottom);
  if (over > 0) out.forEach((b) => { b.y -= over; });
  return out;
};
type St = { title: string; pops: number[]; lits: number[]; draft: string | null };
function drawScreen(g: CanvasRenderingContext2D, lines: TextLine[], st: St) {
  g.fillStyle = "#0b0d12"; g.fillRect(0, 0, W, H);
  const box = layout(g, lines, st.draft !== null ? 170 : 20);
  // header
  g.fillStyle = "#171b24"; g.fillRect(0, 0, W, 132);
  g.fillStyle = "#2c3340"; g.fillRect(0, 130, W, 3);
  g.fillStyle = "#ffffff"; g.font = `900 66px ${SANS}, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(st.title, W / 2, 78);
  g.fillStyle = "#8d96a8"; g.font = `700 28px ${SANS}, sans-serif`; g.textAlign = "left"; g.fillText("<", 28, 78);
  g.textAlign = "right"; g.fillText("2:14", W - 26, 36);
  lines.forEach((l, i) => {
    const p = st.pops[i], lit = st.lits[i];
    if (p <= 0) return;
    const b = box[i], k = (0.72 + 0.28 * Math.min(1, p) + 0.05 * Math.sin(Math.PI * Math.min(1, p))) * (1 + 0.035 * Math.sin(Math.PI * lit)), x0 = l.side === "in" ? 24 : W - 24 - (INNER + 40);
    const bw = INNER + 40, cx = x0 + bw / 2, cy = b.y + b.h / 2;
    g.save(); g.globalAlpha = clamp01(p * 1.6); g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy);
    const hot = lit > 0.5;
    if (hot) { g.shadowColor = "rgba(255,214,70,0.9)"; g.shadowBlur = 36; }
    g.fillStyle = hot ? "#3a3012" : l.side === "in" ? "#2b303b" : "#1f6f62";
    g.beginPath(); g.roundRect(x0, b.y, bw, b.h, 38); g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = hot ? "#ffd13a" : l.side === "in" ? "#4a5263" : "#3fb8a3"; g.lineWidth = hot ? 7 : 4; g.stroke();
    g.fillStyle = hot ? "#ffe066" : "#ffffff"; g.font = `900 ${b.s}px ${SANS}, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    b.rows.forEach((r, j) => g.fillText(r, cx, b.y + 22 + (j + 0.5) * b.s * 1.12 + 2));
    g.restore();
  });
  if (st.draft !== null) {      // the compose bar
    g.fillStyle = "#171b24"; g.fillRect(0, H - 150, W, 150);
    g.fillStyle = "#2b303b"; g.beginPath(); g.roundRect(22, H - 128, W - 150, 104, 52); g.fill();
    g.fillStyle = "#ffffff"; g.font = `900 64px ${SANS}, sans-serif`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(st.draft, 56, H - 74);
    g.fillStyle = "#2fbf9f"; g.beginPath(); g.arc(W - 62, H - 76, 50, 0, 7); g.fill();
    g.strokeStyle = "#ffffff"; g.lineWidth = 9; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(W - 62, H - 52); g.lineTo(W - 62, H - 100); g.moveTo(W - 84, H - 78); g.lineTo(W - 62, H - 100); g.lineTo(W - 40, H - 78); g.stroke();
  }
}

const geo = () => memo("death:tphone:geo", () => ({
  body: new RoundedBoxGeometry(PH.w, PH.h, PH.d, 4, 0.006),
  plane: new THREE.PlaneGeometry(1, 1),
  btn: new THREE.CylinderGeometry(0.0055, 0.0055, 0.0012, 20).rotateX(Math.PI / 2),
}));
export const TextPhone: React.FC<TextPhoneProps> = ({ matrix, position, rotation, scale = 1, title = "UNKNOWN", lines, f, on = 1, glow = 1, draft }) => {
  const font = useTownFonts();
  const G = geo();
  const mats = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({ color: "#1c1e22", roughness: 0.55, metalness: 0.1 }),
    bezel: new THREE.MeshStandardMaterial({ color: "#08090b", roughness: 0.3, metalness: 0.4 }),
    screen: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    btn: new THREE.MeshStandardMaterial({ color: "#3a3d44", roughness: 0.35, metalness: 0.7 }),
    slit: new THREE.MeshBasicMaterial({ color: "#000000" }),
  }), []);
  const onK = on === true ? 1 : on === false ? 0 : on;
  const pops = lines.map((l) => Math.round(clamp01((f - l.at + 1) / 6) * 6) / 6);
  const lits = lines.map((l) => (l.lit === undefined ? 0 : Math.round(clamp01((f - l.lit + 1) / 6) * 6) / 6));
  const dr = draft && f < draft.until ? draft.text : draft ? "" : null;
  const key = `death:tphone:${title}:${dr}:${lines.map((l, i) => `${l.side}${l.text}|${pops[i]}|${lits[i]}`).join("~")}`;
  const tex = font ? canvasTexture(key, W, H, 1, f, (g) => drawScreen(g, lines, { title, pops, lits, draft: dr })) : null;
  if (mats.screen.map !== tex) { mats.screen.map = tex; mats.screen.needsUpdate = true; }
  mats.screen.color.setScalar(tex && onK > 0 ? 1.05 * onK : 0.015);
  const kids = (
    <>
      <mesh geometry={G.body} material={mats.body} layers={NOINK} castShadow receiveShadow />
      {/* the bezel: a dark glass front, the screen sits in it (thick top, thicker chin) */}
      <mesh geometry={G.plane} material={mats.bezel} layers={NOINK} position={[0, 0, PH.d / 2 + 0.0003]} scale={[PH.w - 0.006, PH.h - 0.006, 1]} />
      <mesh geometry={G.plane} material={mats.screen} layers={NOINK} position={[0, PH.scrY, PH.d / 2 + 0.0008]} scale={[PH.scrW, PH.scrH, 1]} />
      <mesh geometry={G.btn} material={mats.btn} layers={NOINK} position={[0, -PH.h / 2 + 0.0105, PH.d / 2 + 0.0004]} />
      <mesh geometry={G.plane} material={mats.slit} layers={NOINK} position={[0, PH.h / 2 - 0.0075, PH.d / 2 + 0.0008]} scale={[0.02, 0.0024, 1]} />
      {onK > 0 && glow > 0 ? <pointLight position={[0, 0.01, 0.07]} color="#cfe0ff" intensity={0.5 * glow * onK} distance={1.1} decay={1.6} /> : null}
    </>
  );
  if (matrix) return <group matrixAutoUpdate={false} matrix={matrix}>{kids}</group>;
  return <group position={position} rotation={rotation} scale={scale}>{kids}</group>;
};
