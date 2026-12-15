// What If 09 "Bitcoin USB" (agent A): his laptop = the plain silver laptop of What If 04 (world/ten/home.tsx, no logo), copied
// for new screens (a canvas redrawn each frame: dark / one PASSWORD box / the gold coin and "3,000 BTC"), real key rows and a
// USB port in the side the stick goes into. Origin = the middle of the base's bottom, hinge at -z, keyboard toward +z (the
// user): on his desk it is turned by rotY = PI. Also: the noodle cup, the fork, steam.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { canvasTex, std } from "../sleep/nightsKit";
import { useTownFonts, SANS } from "../ten/townKit";

type V3 = [number, number, number];
export const LAP = { w: 0.34, d: 0.235, base: 0.018, lid: 0.006, scrW: 0.318, scrH: 0.205, open: 104 };
const W = 1240, H = 800;
export type LapScreen = { mode: "off" | "wake" | "boot" | "password" | "coin" | "calm"; typed?: number; k?: number; caret?: boolean; spin?: number };
export const PASS = "K7#W?9X";

function coin(g: CanvasRenderingContext2D, cx: number, cy: number, R: number, spin: number) {
  const c = Math.cos(spin), w = Math.max(0.12, Math.abs(c)), th = R * 0.13 * Math.sin(spin);
  g.save(); g.translate(cx, cy);
  g.fillStyle = "#a8690f"; g.beginPath(); g.ellipse(th, 0, R * w, R, 0, 0, 7); g.fill(); g.fillRect(Math.min(0, th), -R, Math.abs(th), 2 * R);
  g.scale(w, 1);
  const gr = g.createLinearGradient(-R, -R, R, R); gr.addColorStop(0, "#fff0a8"); gr.addColorStop(0.45, "#ffc93c"); gr.addColorStop(1, "#d98f16");
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  g.strokeStyle = "#b8740f"; g.lineWidth = R * 0.05; g.beginPath(); g.arc(0, 0, R * 0.83, 0, 7); g.stroke();
  g.fillStyle = "#9a5d0a"; g.font = `900 ${R * 1.22}px ${SANS}, Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("B", R * 0.02, R * 0.075);
  g.restore();
}
function draw(g: CanvasRenderingContext2D, s: LapScreen) {
  const k = s.k ?? 1;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  if (s.mode === "off") { g.fillStyle = "#07080c"; g.fillRect(0, 0, W, H); return; }
  if (s.mode === "coin") {
    const b = g.createRadialGradient(W / 2, H * 0.42, 40, W / 2, H * 0.42, W * 0.62); b.addColorStop(0, "#6a4710"); b.addColorStop(0.55, "#2c1c08"); b.addColorStop(1, "#110a04");
    g.fillStyle = b; g.fillRect(0, 0, W, H);
    const sp = s.spin ?? 0;
    g.save(); g.translate(W / 2, H * 0.36); g.globalAlpha = 0.16 * k; g.fillStyle = "#ffd45a";
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + sp * 0.12; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, W, a, a + 0.2); g.fill(); }
    g.restore(); g.globalAlpha = 1;
    const kk = 0.55 + 0.45 * k;
    coin(g, W / 2, H * 0.35, 222 * kk, sp);
    g.save(); g.translate(W / 2, H * 0.83); g.scale(kk, kk); g.font = `900 176px ${SANS}, Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.strokeStyle = "#2a1703"; g.lineWidth = 22; g.strokeText("3,000 BTC", 0, 0); g.fillStyle = "#ffe27a"; g.fillText("3,000 BTC", 0, 0); g.restore();
    if (k < 1) { g.fillStyle = `rgba(255,240,190,${0.85 * (1 - k)})`; g.fillRect(0, 0, W, H); }
    return;
  }
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#16305a"); bg.addColorStop(1, "#0b1a34"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  if (s.mode === "calm") { g.fillStyle = "#12305e"; g.fillRect(0, 0, W, H); return; }
  if (s.mode === "wake") {      // just woken: plain blue with a ring of dots (no words yet: the box comes with the next shot)
    for (let i = 0; i < 8; i++) { const q = (i / 8) * Math.PI * 2; g.fillStyle = `rgba(255,255,255,${0.35 + 0.08 * i})`; g.beginPath(); g.arc(W / 2 + Math.cos(q) * 90, H * 0.5 + Math.sin(q) * 90, 20, 0, 7); g.fill(); }
    g.fillStyle = `rgba(7,8,12,${1 - k})`; g.fillRect(0, 0, W, H); return;
  }
  // one plain box: PASSWORD
  const cy = H * 0.54;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#ffffff"; g.font = `900 128px ${SANS}, Arial, sans-serif`; g.fillText("PASSWORD", W / 2, H * 0.24);
  g.fillStyle = "#f7f9fd"; g.beginPath(); g.roundRect(90, cy - 120, W - 180, 250, 34); g.fill();
  g.strokeStyle = "#ffc23a"; g.lineWidth = 12; g.stroke();
  const n = s.typed ?? 0, cw = 142, x0 = W / 2 - (cw * (PASS.length - 1)) / 2;
  g.fillStyle = "#14141a"; g.font = `900 158px ${SANS}, Arial, sans-serif`;
  for (let i = 0; i < Math.min(n, PASS.length); i++) g.fillText(PASS[i], x0 + i * cw, cy + 12);
  if (s.caret && n < PASS.length) { g.fillStyle = "#2b6fe0"; g.fillRect(x0 + n * cw - 60, cy - 78, 12, 166); }
  if (s.mode === "boot") { g.fillStyle = `rgba(7,8,12,${1 - k})`; g.fillRect(0, 0, W, H); }
}
const keysTex = () => canvasTex("usbA:keys", 1024, 400, (g) => {
  g.fillStyle = "#b9bcc1"; g.fillRect(0, 0, 1024, 400);
  const rows = [14, 14, 13, 12, 8], h = 80;
  rows.forEach((n, j) => {
    const ws = j === 4 ? [1, 1, 1, 1.2, 5.6, 1.2, 1, 1] : Array.from({ length: n }, (_, i) => (i === 0 || i === n - 1 ? 1.5 : 1)), sum = ws.reduce((a, b) => a + b, 0);
    let x = 4; for (const w of ws) { const pw = (w / sum) * 1016; g.fillStyle = "#23262b"; g.beginPath(); g.roundRect(x + 4, j * h + 5, pw - 8, h - 10, 9); g.fill(); x += pw; }
  });
}, [1, 1]);
const mats = () => memo("usbA:lap", () => ({
  alu: std("#c3c7cc", 0.38, 0.6), keys: new THREE.MeshStandardMaterial({ map: keysTex(), roughness: 0.7 }), pad: std("#a9adb3", 0.35, 0.4), bezel: std("#101114", 0.4), port: std("#050506", 0.9), rim: std("#8d9197", 0.4, 0.5),
}));
const geos = () => memo("usbA:lap:g", () => ({ base: new RoundedBoxGeometry(LAP.w, LAP.base, LAP.d, 4, 0.005), lid: new RoundedBoxGeometry(LAP.w, LAP.d, LAP.lid, 4, 0.0028) }));
/** the port's mouth on the +x / -x side of the base (laptop space): a stick plugged in has its plug tip 14 mm inside */
export const PORT = { x: LAP.w / 2, y: 0.0098, z: 0.045 };
export const LaptopA: React.FC<{ position: V3; rotY?: number; open?: number; screen: LapScreen; port?: 1 | -1; glow?: string; glowI?: number }> = ({ position, rotY = Math.PI, open = 1, screen, port = -1, glow = "#bfe0ff", glowI = 0.5 }) => {
  const font = useTownFonts();
  const M = mats(), G = geos(), L = LAP, ang = (open * L.open * Math.PI) / 180;
  const S = useMemo(() => { const c = document.createElement("canvas"); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return { g: c.getContext("2d")!, t, m: new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.1, 1.1, 1.1) }) }; }, []);
  if (font) { draw(S.g, screen); S.t.needsUpdate = true; }
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh geometry={G.base} position={[0, L.base / 2, 0]} material={M.alu} castShadow receiveShadow layers={NOINK} />
      <mesh position={[0, L.base + 0.0005, -0.03]} rotation={[-Math.PI / 2, 0, 0]} material={M.keys} receiveShadow layers={NOINK}><planeGeometry args={[L.w * 0.9, L.d * 0.48]} /></mesh>
      <mesh position={[0, L.base + 0.0005, 0.073]} rotation={[-Math.PI / 2, 0, 0]} material={M.pad} receiveShadow layers={NOINK}><planeGeometry args={[L.w * 0.34, L.d * 0.28]} /></mesh>
      <mesh position={[port * (PORT.x + 0.0002), PORT.y, PORT.z]} material={M.rim} layers={NOINK}><boxGeometry args={[0.0012, 0.0122, 0.0246]} /></mesh>
      <mesh position={[port * (PORT.x + 0.0007), PORT.y, PORT.z]} material={M.port} layers={NOINK}><boxGeometry args={[0.0012, 0.0092, 0.0214]} /></mesh>
      <group position={[0, L.base, -L.d / 2 + 0.004]}>
        <group rotation={[Math.PI / 2 - ang, 0, 0]}>
          <mesh geometry={G.lid} position={[0, L.d / 2, -L.lid / 2]} material={M.alu} castShadow layers={NOINK} />
          <mesh position={[0, L.d / 2, 0.0005]} material={M.bezel} layers={NOINK}><planeGeometry args={[L.w * 0.985, L.d * 0.97]} /></mesh>
          <mesh position={[0, L.d / 2 + 0.003, 0.0012]} material={S.m} layers={NOINK}><planeGeometry args={[L.scrW, L.scrH]} /></mesh>
          {glowI > 0 ? <pointLight position={[0, L.d / 2, 0.22]} color={glow} intensity={glowI} distance={2} decay={1.6} /> : null}
        </group>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- the cheap dinner
const cupTex = () => canvasTex("usbA:cup", 1024, 400, (g) => {
  g.fillStyle = "#f4ead2"; g.fillRect(0, 0, 1024, 400); g.fillStyle = "#d8432e"; g.fillRect(0, 0, 1024, 70); g.fillRect(0, 330, 1024, 70);
  for (let k = 0; k < 3; k++) { g.strokeStyle = ["#e8a63a", "#d8432e", "#e8a63a"][k]; g.lineWidth = 20; g.beginPath(); for (let x = 0; x <= 1024; x += 8) { const y = 150 + k * 52 + 18 * Math.sin((x / 1024) * Math.PI * 2 * 12 + k); if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
}, [1, 1]);
const cupM = () => memo("usbA:cupM", () => ({ cup: new THREE.MeshStandardMaterial({ map: cupTex(), roughness: 0.7, side: THREE.DoubleSide }), soup: std("#c98a3a", 0.35), noodle: std("#f3d98c", 0.6), fork: std("#e9ecef", 0.35, 0.3) }));
const noodleG = () => memo("usbA:noodles", () => Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; return new THREE.TorusGeometry(0.012 + 0.004 * (i % 4), 0.0028, 8, 26).rotateX(Math.PI / 2 + 0.25 * Math.sin(a * 2)).translate(0.013 * Math.cos(a), 0.002 * (i % 3), 0.013 * Math.sin(a)); }));
export const NoodleCup: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => {
  const m = cupM();
  return (
    <group position={p} scale={s}>
      <mesh material={m.cup} position={[0, 0.055, 0]} castShadow receiveShadow><cylinderGeometry args={[0.048, 0.034, 0.11, 32, 1, true]} /></mesh>
      <mesh material={m.cup} position={[0, 0.0015, 0]}><cylinderGeometry args={[0.034, 0.034, 0.003, 32]} /></mesh>
      <mesh material={m.cup} position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.048, 0.0028, 8, 32]} /></mesh>
      <mesh material={m.soup} position={[0, 0.094, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.0455, 32]} /></mesh>
      <group position={[0, 0.097, 0]}>{noodleG().map((g, i) => <mesh key={i} geometry={g} material={m.noodle} />)}</group>
    </group>
  );
};
/** a fork: origin at the grip, tines toward +y, with noodles wound on it (load 0..1) and strands hanging */
export const Fork: React.FC<{ matrix: THREE.Matrix4; load?: number }> = ({ matrix, load = 1 }) => {
  const m = cupM();
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh material={m.fork} position={[0, 0.02, 0]} castShadow><boxGeometry args={[0.009, 0.13, 0.0032]} /></mesh>
      <mesh material={m.fork} position={[0, 0.092, 0]}><boxGeometry args={[0.021, 0.018, 0.0032]} /></mesh>
      {[-1.5, -0.5, 0.5, 1.5].map((i) => <mesh key={i} material={m.fork} position={[i * 0.0056, 0.113, 0]}><boxGeometry args={[0.0032, 0.03, 0.0032]} /></mesh>)}
      {load > 0 ? <group position={[0, 0.108, 0]} scale={[1, load, 1]}>{[0, 1, 2, 3].map((i) => <mesh key={i} material={m.noodle} position={[0, i * 0.005 - 0.008, 0]} rotation={[Math.PI / 2 + 0.2 * (i - 1.5), 0, 0]}><torusGeometry args={[0.0105 + 0.002 * (i % 2), 0.003, 8, 22]} /></mesh>)}</group> : null}
    </group>
  );
};
const steamM = () => memo("usbA:steam", () => [0, 1, 2, 3].map(() => new THREE.SpriteMaterial({ map: canvasTex("usbA:puff", 128, 128, (g) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, "rgba(255,255,255,0.8)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }, [1, 1]), transparent: true, depthWrite: false, opacity: 0 })));
export const Steam: React.FC<{ p: V3; t: number }> = ({ p, t }) => (
  <>{steamM().map((m, i) => { const u = (t * 0.45 + i * 0.25) % 1; m.opacity = 0.2 * Math.sin(Math.PI * u); return <sprite key={i} material={m} position={[p[0] + 0.015 * Math.sin(t * 1.3 + i * 2), p[1] + 0.19 * u, p[2]]} scale={[0.05 + 0.07 * u, 0.08 + 0.1 * u, 1]} layers={NOINK} />; })}</>
);
