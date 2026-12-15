// What If 09 "Bitcoin USB" (agent B), s14 (1798-1911): a dark office. Three agents in plain dark jackets (AGENTS from cast.ts: no letters, no
// emblems, no badges) stand in a loose row facing a big wall screen (on the +x wall) that shows a single grey dot. At "move" (~1895) the dot
// lights up orange and all heads turn to it, the orange light on their faces. Metres, y up. They face +x; the camera sits at +z.
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { canvasTexture } from "../../engine/texcache";
import { You } from "../../cast/You";
import { AGENTS } from "../../videos/usb/cast";
import { memo } from "../util";
import { Backdrop, V3, blinkAt, gl5, lerp } from "./kitB";

export const S14 = { from: 1798, cut: 1862, to: 1911, dot: 1894 };
export const SCREEN_C: V3 = [2.9, 1.85, -0.9];
const SCREEN_ROT = -Math.PI / 2 + 0.55;      // the big screen stands on legs, turned a little toward the room's front
export const AGENT_POS: V3[] = [[1.15, 0, -1.95], [0.85, 0, -0.6], [1.3, 0, 0.8]];
/** shot 14a (a front view): the three stand close together, the woman in the middle */
const AGENT_FRONT: V3[] = [[0.95, 0, -0.43], [1.2, 0, 0.0], [0.95, 0, 0.43]];
const LOOK_FRONT: [number, number][] = [[-10, -6], [4, -7], [12, -5]];
const SW = 1024, SH = 576;

const drawScreen = (g: CanvasRenderingContext2D, lit: number, ring: number) => {
  const bg = g.createRadialGradient(SW / 2, SH / 2, 20, SW / 2, SH / 2, SW * 0.62);
  bg.addColorStop(0, lit > 0 ? `rgb(${Math.round(24 + 40 * lit)},${Math.round(30 + 14 * lit)},${Math.round(44 + 0 * lit)})` : "#1b2433"); bg.addColorStop(1, "#080b12");
  g.fillStyle = bg; g.fillRect(0, 0, SW, SH);
  g.lineWidth = 5; g.strokeStyle = "rgba(120,150,200,0.22)";
  for (const r of [105, 205, 305]) { g.beginPath(); g.arc(SW / 2, SH / 2, r, 0, 7); g.stroke(); }
  g.strokeStyle = "rgba(120,150,200,0.14)"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(SW / 2, 20); g.lineTo(SW / 2, SH - 20); g.moveTo(60, SH / 2); g.lineTo(SW - 60, SH / 2); g.stroke();
  if (lit > 0) {
    const gl = g.createRadialGradient(SW / 2, SH / 2, 10, SW / 2, SH / 2, 190);
    gl.addColorStop(0, `rgba(255,150,40,${0.85 * lit})`); gl.addColorStop(1, "rgba(255,120,20,0)");
    g.fillStyle = gl; g.fillRect(0, 0, SW, SH);
    if (ring > 0) { g.strokeStyle = `rgba(255,160,50,${0.8 * (1 - ring)})`; g.lineWidth = 7; g.beginPath(); g.arc(SW / 2, SH / 2, 50 + 250 * ring, 0, 7); g.stroke(); }
  }
  const r = 38 + 14 * lit;
  g.fillStyle = lit > 0.02 ? `rgb(${Math.round(200 + 55 * lit)},${Math.round(205 - 67 * lit)},${Math.round(215 - 185 * lit)})` : "#d2d8e4";
  g.beginPath(); g.arc(SW / 2, SH / 2, r, 0, 7); g.fill();
  if (lit > 0.3) { g.fillStyle = `rgba(255,220,160,${0.9 * lit})`; g.beginPath(); g.arc(SW / 2, SH / 2, r * 0.45, 0, 7); g.fill(); }
};

const M = () => memo("usb:office:mats", () => ({
  floor: new THREE.MeshStandardMaterial({ color: "#1b2230", roughness: 0.4, metalness: 0.3 }),
  wall: new THREE.MeshStandardMaterial({ color: "#2a3448", roughness: 0.9 }),
  desk: new THREE.MeshStandardMaterial({ color: "#232a38", roughness: 0.6 }),
  bezel: new THREE.MeshStandardMaterial({ color: "#0b0d12", roughness: 0.6 }),
  monWarm: new THREE.MeshBasicMaterial({ color: new THREE.Color("#e0a050").multiplyScalar(0.6) }),
  file: new THREE.MeshStandardMaterial({ color: "#8a6a44", roughness: 0.9 }),
  file2: new THREE.MeshStandardMaterial({ color: "#5a6c86", roughness: 0.9 }),
  mon: new THREE.MeshBasicMaterial({ color: new THREE.Color("#4a78c8").multiplyScalar(0.55) }),
}));
const Box: React.FC<{ p: V3; s: V3; m: THREE.Material }> = ({ p, s, m }) => <mesh position={p} scale={s} material={m} layers={NOINK} castShadow receiveShadow><boxGeometry args={[1, 1, 1]} /></mesh>;

/** the agents' heads: where each looks (yaw to the person's left +, pitch up +) before / after the dot lights */
const LOOK0: [number, number][] = [[-38, -8], [22, -28], [30, -8]];
const lookAt = (i: number, f: number): [number, number, number] => {
  const t = gl5(S14.dot - 1 + i * 2, S14.dot + 6 + i * 2, f);
  const idle = 3 * Math.sin(f * 0.035 + i * 2);
  return [lerp(LOOK0[i][0] + idle, 2, t), lerp(LOOK0[i][1], 2, t), 0];
};

export const OfficeScene: React.FC<{ f: number; front?: boolean }> = ({ f, front = false }) => {
  const m = M();
  const lit = gl5(S14.dot - 1, S14.dot + 4, f), ring = f >= S14.dot + 2 ? ((f - S14.dot - 2) % 24) / 24 : 0;
  const q = Math.round(lit * 8) / 8, rq = Math.round(ring * 12) / 12;
  const tex = canvasTexture(`usb:officeScr:${q}:${rq}`, SW, SH, 1, f, (g) => drawScreen(g, q, rq));
  const sm = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.6) }), []);
  if (sm.map !== tex) { sm.map = tex; sm.needsUpdate = true; }
  return (
    <>
      <Backdrop color="#04060a" fog={["#04060a", 8, 28]} />
      <hemisphereLight args={["#9fb4e0", "#1c2233", front ? 1.3 : 2.4]} />
      <directionalLight position={[-3, 4, 5]} intensity={1.9} color="#a9bce6" />
      {front ? <>
        <pointLight position={[4.3, 1.9, 0.0]} color="#b4ccff" intensity={48} distance={9} decay={1.4} />
        {/* behind them: a row of monitors, shelves of evidence boxes and two wall lamps, so the room is not an empty blue */}
        {[-1.5, -0.5, 0.5, 1.5].map((z, i) => <group key={`bg${i}`}>
          <Box p={[-2.6, 1.5 + 0.25 * (i % 2), z]} s={[0.06, 0.5, 0.82]} m={m.bezel} />
          <Box p={[-2.555, 1.5 + 0.25 * (i % 2), z]} s={[0.02, 0.42, 0.74]} m={i === 1 ? m.monWarm : m.mon} />
          <Box p={[-2.5, 2.35, z]} s={[0.4, 0.05, 0.96]} m={m.desk} />
          {[-0.27, 0.08, 0.34].map((dz, j) => <Box key={j} p={[-2.5, 2.375 + 0.12 + 0.03 * ((i + j) % 2), z + dz]} s={[0.26, 0.24 + 0.06 * ((i + j) % 2), 0.22]} m={(i + j) % 3 ? m.file : m.file2} />)}
        </group>)}
        <pointLight position={[-1.9, 2.0, -0.9]} color="#6fa0ff" intensity={9} distance={4} decay={1.4} />
        <pointLight position={[-1.9, 2.2, 0.9]} color="#ffb060" intensity={7} distance={4} decay={1.4} />
      </> : null}
      <pointLight position={[2.45, 1.85, -0.65]} color={lit > 0.05 ? "#ff8a24" : "#7fa4ff"} intensity={lerp(13, 60, lit)} distance={11} decay={1.4} />
      <directionalLight position={[-4, 3, -4]} intensity={2.4} color="#8aa4d8" />
      <Box p={[0, -0.05, -1]} s={[18, 0.1, 14]} m={m.floor} />
      <Box p={[0, 1.7, -4.4]} s={[18, 3.6, 0.2]} m={m.wall} />
      <Box p={[5.6, 1.7, -1.0]} s={[0.2, 3.6, 14]} m={m.wall} />
      <Box p={[-5, 1.7, -1.0]} s={[0.2, 3.6, 14]} m={m.wall} />
      {/* the big screen: a bezel and the picture (the picture stands 2 cm clear of the bezel face) */}
      {front ? null : <group position={SCREEN_C} rotation={[0, SCREEN_ROT, 0]}>
        <Box p={[0, 0, -0.07]} s={[3.9, 2.2, 0.1]} m={m.bezel} />
        <mesh position={[0, 0, 0.0]} material={sm} layers={NOINK}><planeGeometry args={[3.6, 2.025]} /></mesh>
        <Box p={[-1.2, -1.45, -0.15]} s={[0.12, 0.9, 0.12]} m={m.bezel} />
        <Box p={[1.2, -1.45, -0.15]} s={[0.12, 0.9, 0.12]} m={m.bezel} />
      </group>}
      {/* desks with dim monitors along the back wall */}
      {[-3.0, -1.2, 0.6, 2.4].map((x, i) => (
        <group key={i}>
          <Box p={[x, 0.74, -3.5]} s={[1.5, 0.05, 0.75]} m={m.desk} />
          <Box p={[x - 0.65, 0.37, -3.5]} s={[0.06, 0.74, 0.7]} m={m.desk} />
          <Box p={[x + 0.65, 0.37, -3.5]} s={[0.06, 0.74, 0.7]} m={m.desk} />
          <Box p={[x, 1.08, -3.72]} s={[0.62, 0.38, 0.04]} m={m.mon} />
        </group>
      ))}
      {AGENTS.map((spec0, i) => { const spec = { ...spec0, top2: "#2f3a52", tie: undefined }; return (
        <You key={i} spec={spec} pose="stand" position={(front ? AGENT_FRONT : AGENT_POS)[i]} rotationY={90} t={f / 30 + i * 0.7} look={front ? [LOOK_FRONT[i][0] + 2 * Math.sin(f * 0.03 + i), LOOK_FRONT[i][1], 0] : lookAt(i, f)}
          expr={front ? "tired" : f < S14.dot + 2 + i * 2 ? "neutral" : "tense"} blink={blinkAt(f, [S14.dot + 1 + i * 2, 1818 + i * 9, 1841 + i * 6])} seed={20 + i} light={{ gain: front ? 1.22 : 1.35, tint: 0.3 }} />
      ); })}
    </>
  );
};
