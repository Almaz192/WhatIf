// What If 12 "Million by Midnight": the things of the story, part 1: the card, the clocks, signs, the receipt, the candy bar, the watch. Pure functions of the frame.
import React from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { canvasTex, std } from "../ten/motelKit";
import { SANS, FUN, useTownFonts } from "../ten/townKit";
import { gripStick, HandPose } from "../usb/handC";
import { FH, withHands } from "../vault/extras";
import { mtx } from "../vault/props";
import { V3, clamp01, rng, ss } from "../usb/kitB";
import { Parts, PartsB, cyl } from "../death/kitB";
import { YouSpec, youMats } from "../../cast/You";
import { Act, placed } from "../death/actB";
const TAU = Math.PI * 2;
export const D2R = Math.PI / 180;
const n2 = (x: number) => Math.round(x * 100) / 100;
export const M1 = (key: string, make: () => THREE.Material) => memo(`v12:${key}`, make);
export const G1 = <T extends THREE.BufferGeometry>(key: string, make: () => T): T => memo(`v12g:${key}`, make);
/** a rounded rectangle plate standing in xy, front +z, uv 0..1 over the front */
export const plate = (w: number, h: number, r: number, d: number) => G1(`plate${w}:${h}:${r}:${d}`, () => {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  if (d > 0) { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -d / 2); return g as THREE.BufferGeometry; }
  const g = new THREE.ShapeGeometry(s, 8), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g as THREE.BufferGeometry;
});

// ---------------------------------------------------------------- THE CARD
export const CARD = { w: 0.215, h: 0.138, t: 0.004 };
export const money = (v: number) => (v >= 100 ? `$${Math.round(v).toLocaleString("en-US")}` : `$${v.toFixed(2)}`);
const cardTex = (v: number) => {
  const red = v > 0 && v < 2, green = v === 0, txt = money(v);
  return canvasTex(`v12card:${txt}`, 1075, 690, (g) => {
    const b = g.createLinearGradient(0, 0, 1075, 690); b.addColorStop(0, "#ffd83a"); b.addColorStop(1, "#f7a91a"); g.fillStyle = b; g.fillRect(0, 0, 1075, 690);
    g.strokeStyle = "rgba(190,96,0,.2)"; g.lineWidth = 3;
    for (let i = 0; i < 26; i++) { g.beginPath(); for (let x = 0; x <= 1075; x += 25) g.lineTo(x, 30 + i * 27 + 14 * Math.sin(x / 96 + i * 0.5)); g.stroke(); }
    g.strokeStyle = "#14204a"; g.lineWidth = 20; g.beginPath(); g.roundRect(10, 10, 1055, 670, 60); g.stroke();
    g.fillStyle = "#14204a"; g.font = `900 92px ${SANS}`; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText("BALANCE", 62, 112);
    g.fillStyle = "#fff1b8"; g.beginPath(); g.roundRect(870, 58, 140, 100, 18); g.fill(); g.strokeStyle = "#b5730c"; g.lineWidth = 6; g.stroke();
    g.beginPath(); g.moveTo(870, 108); g.lineTo(1010, 108); g.moveTo(940, 58); g.lineTo(940, 158); g.stroke();
    g.fillStyle = "#060b1e"; g.beginPath(); g.roundRect(40, 186, 995, 300, 34); g.fill(); g.strokeStyle = "#2d3c7c"; g.lineWidth = 8; g.stroke();
    const col = red ? "#ff4a3d" : green ? "#4dff74" : "#8dffd2"; let s = 260; g.font = `900 ${s}px ${SANS}`;
    const w = g.measureText(txt).width; if (w > 930) { s = (s * 930) / w; g.font = `900 ${s}px ${SANS}`; }
    g.textAlign = "center"; g.shadowColor = col; g.shadowBlur = 34; g.fillStyle = col; g.fillText(txt, 538, 344); g.shadowBlur = 0; g.fillText(txt, 538, 344);
    g.fillStyle = "#14204a"; g.globalAlpha = 0.85;
    for (const i of [0, 3]) for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(90 + i * 230 + k * 44, 590, 13, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  });
};
const haloTex = () => canvasTex("v12halo", 256, 256, (g) => { const r = g.createRadialGradient(128, 128, 20, 128, 128, 126); r.addColorStop(0, "rgba(255,255,255,.9)"); r.addColorStop(0.5, "rgba(255,255,255,.28)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.clearRect(0, 0, 256, 256); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
/** the card: origin = centre, front +z; the same size in every shot. `v` the balance, `glow` the halo behind it */
export const Card: React.FC<{ matrix: THREE.Matrix4; v: number; glow?: number; k?: number }> = ({ matrix, v, glow = 0.5, k = 1 }) => {
  const font = useTownFonts(); if (!font) return null;
  const val = n2(v), t = cardTex(val), red = val > 0 && val < 2, hc = red ? "#ff5a40" : val === 0 ? "#63ff80" : "#ffd24a", gq = Math.round(glow * 10);
  const face = M1(`cardF:${money(val)}:${k}`, () => new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.42 * k, roughness: 0.42, polygonOffset: true, polygonOffsetFactor: -1 }));
  const halo = M1(`halo:${hc}:${gq}`, () => new THREE.MeshBasicMaterial({ map: haloTex(), color: hc, transparent: true, opacity: gq * 0.075, depthWrite: false, blending: THREE.AdditiveBlending }));
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      {gq > 0 ? <mesh position={[0, 0, -0.012]} scale={[CARD.w * 1.85, CARD.h * 2.1, 1]} material={halo} layers={NOINK} renderOrder={3}><planeGeometry args={[1, 1]} /></mesh> : null}
      <mesh geometry={plate(CARD.w, CARD.h, 0.013, CARD.t)} material={M1("cardB", () => std("#e8a012", 0.45))} layers={NOINK} castShadow />
      <mesh geometry={plate(CARD.w, CARD.h, 0.013, 0)} material={face} position={[0, 0, CARD.t / 2 + 0.0008]} layers={NOINK} />
      <mesh geometry={plate(CARD.w * 0.96, 0.03, 0.002, 0)} material={M1("cardS", () => std("#1a1f3a", 0.5))} position={[0, 0.034, -CARD.t / 2 - 0.0008]} rotation={[0, Math.PI, 0]} layers={NOINK} />
    </group>
  );
};
/** a hand pinching a flat thing by its lower edge: from the thing's world matrix to his right hand (the palm looks where the front looks) */
const GR = gripStick({ roll: 1, lean: 90, open: 0, size: [0.15, 0.1, 0.004], ring: [-2, 26, 38], pinky: [-8, 30, 42] });
const TAU1 = 41 * D2R, GC: V3 = [0.1135, 0.062, 0.016];
export const holdCard = (card: THREE.Matrix4, o: { along?: number; up?: number; s?: number; pole?: V3; h?: number } = {}): FH => {
  const s = o.s ?? 1.2, half = (o.h ?? CARD.h) / 2, e = new THREE.Vector3(Math.cos(TAU1), Math.sin(TAU1), 0), g = new THREE.Vector3(-Math.sin(TAU1), Math.cos(TAU1), 0), P = new THREE.Vector3(0, 0, 1);
  const c = new THREE.Vector3(...GC).addScaledVector(e, (half - (o.up ?? 0.016)) / s).addScaledVector(P, (o.along ?? 0) / s);
  const K = new THREE.Matrix4().makeBasis(P, e, g).scale(new THREE.Vector3(1 / s, 1 / s, 1 / s)).setPosition(c), H = card.clone().multiply(K.invert());
  const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), w = new THREE.Vector3().setFromMatrixPosition(H); H.extractBasis(x, y, z);
  return { side: -1, wrist: [w.x, w.y, w.z], dir: [x.x, x.y, x.z], palm: [y.x, y.y, y.z], pose: GR.pose as HandPose, pole: o.pole ?? [-0.9, 0.3, -0.2], s };
};
/** a matrix at p whose front (+z) looks at `to`; roll about the view axis, tip back */
export const faceTo = (p: V3, to: V3, roll = 0, tip = 0, s = 1) => { const yaw = Math.atan2(to[0] - p[0], to[2] - p[2]), pit = -Math.atan2(to[1] - p[1], Math.hypot(to[0] - p[0], to[2] - p[2])); return mtx(p, [pit + tip, yaw, roll], s); };

// ---------------------------------------------------------------- analogue clocks
const dialTex = () => canvasTex("v12dial", 1024, 1024, (g) => {
  const r = g.createRadialGradient(512, 512, 60, 512, 512, 512); r.addColorStop(0, "#fffdf2"); r.addColorStop(1, "#ffedc0"); g.fillStyle = r; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = "#1c2438";
  for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, big = i % 5 === 0; g.lineWidth = big ? 20 : 8; g.beginPath(); g.moveTo(512 + Math.sin(a) * (big ? 430 : 452), 512 - Math.cos(a) * (big ? 430 : 452)); g.lineTo(512 + Math.sin(a) * 486, 512 - Math.cos(a) * 486); g.stroke(); }
  g.font = `900 136px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle";
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * TAU; g.fillStyle = i === 12 ? "#d3241c" : "#1c2438"; g.fillText(String(i), 512 + Math.sin(a) * 342, 520 - Math.cos(a) * 342); }
});
const handG = (l: number, w: number) => G1(`hand${l}:${w}`, () => { const g = new THREE.BoxGeometry(w, l, 0.014); g.translate(0, l / 2 - 0.06, 0); return g; });
const handM = () => M1("handM", () => std("#141a2c", 0.5));
/** a clock face of radius r in xy, front +z; t = hours (9.5 = 9:30) */
export const Dial: React.FC<{ r: number; t: number; glow?: number }> = ({ r, t, glow = 0.7 }) => {
  const font = useTownFonts(); if (!font) return null;
  const d = dialTex(), k = r / 0.55, q = Math.round(glow * 10);
  return (
    <group scale={[k, k, k]}>
      <mesh geometry={G1("dial", () => new THREE.CircleGeometry(0.55, 64))} material={M1(`dialM${q}`, () => new THREE.MeshStandardMaterial({ map: d, emissiveMap: d, emissive: new THREE.Color("#fff3d2"), emissiveIntensity: q / 10, roughness: 0.6 }))} layers={NOINK} />
      <mesh geometry={handG(0.36, 0.05)} material={handM()} position={[0, 0, 0.018]} rotation={[0, 0, -((t % 12) / 12) * TAU]} layers={NOINK} />
      <mesh geometry={handG(0.5, 0.034)} material={handM()} position={[0, 0, 0.034]} rotation={[0, 0, -(t % 1) * TAU]} layers={NOINK} />
      <mesh geometry={G1("hub", () => { const g = new THREE.CylinderGeometry(0.036, 0.036, 0.02, 24); g.rotateX(Math.PI / 2); return g; })} material={M1("hubM", () => std("#d3241c", 0.4))} position={[0, 0, 0.046]} layers={NOINK} />
    </group>
  );
};
const postParts = (): Parts => {
  const P: Parts = {};
  cyl(P, "iron", [0, 0, 0], 0.24, 0.2, 0.16, 28); cyl(P, "iron", [0, 0.16, 0], 0.17, 0.12, 0.4, 24); cyl(P, "brass", [0, 0.56, 0], 0.13, 0.13, 0.04, 24); cyl(P, "iron", [0, 0.6, 0], 0.085, 0.065, 2.0, 20);
  cyl(P, "brass", [0, 1.5, 0], 0.092, 0.092, 0.05, 20); cyl(P, "brass", [0, 2.6, 0], 0.11, 0.11, 0.05, 24); cyl(P, "iron", [0, 2.65, 0], 0.1, 0.2, 0.16, 24); cyl(P, "iron", [0, 4.02, 0], 0.16, 0.05, 0.16, 20); cyl(P, "brass", [0, 4.18, 0], 0.05, 0.004, 0.16, 14);
  return P;
};
const iron = () => M1("iron", () => std("#1d4a43", 0.42, 0.55)), brass = () => M1("brass", () => std("#e0ae45", 0.28, 0.9));
/** a cast-iron street clock, two faces (+z and -z), face centre at y = 3.4 */
export const StreetClock: React.FC<{ p: V3; yaw?: number; t: number; glow?: number }> = ({ p, yaw = 0, t, glow = 0.7 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <PartsB id="v12clockpost" build={postParts} mats={{ iron: iron(), brass: brass() }} />
    <mesh position={[0, 3.4, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={G1("clkCase", () => new THREE.CylinderGeometry(0.64, 0.64, 0.24, 56))} material={iron()} layers={NOINK} castShadow />
    {[1, -1].map((s) => <group key={s} position={[0, 3.4, s * 0.126]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}><Dial r={0.55} t={t} glow={glow} /><mesh geometry={G1("clkRim", () => new THREE.TorusGeometry(0.585, 0.036, 12, 64))} material={brass()} layers={NOINK} /></group>)}
  </group>
);
// ---------------------------------------------------------------- the LED wall clock
const SEG: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg" };
const ledTex = (txt: string) => canvasTex(`v12led:${txt}`, 1200, 380, (g) => {
  g.fillStyle = "#0c0709"; g.fillRect(0, 0, 1200, 380);
  const n = txt.length, colons = (txt.match(/:/g) ?? []).length, big = n <= 5, dw = big ? 176 : 128, dh = big ? 270 : 232, cw = 54, gap = big ? 34 : 26, W = (n - colons) * dw + colons * cw + (n - 1) * gap, y = (380 - dh) / 2, th = big ? 38 : 30;
  let x = (1200 - W) / 2;
  const seg = (a: number, b: number, w: number, h: number, on: boolean) => { g.shadowBlur = on ? 30 : 0; g.shadowColor = "#ff2a1c"; g.fillStyle = on ? "#ff4a35" : "#2a0d10"; g.beginPath(); g.roundRect(a, b, w, h, 10); g.fill(); };
  for (const c of txt) {
    if (c === ":") { g.shadowBlur = 26; g.shadowColor = "#ff2a1c"; g.fillStyle = "#ff4a35"; for (const q of [0.3, 0.7]) { g.beginPath(); g.arc(x + cw / 2, y + dh * q, 20, 0, 7); g.fill(); } x += cw + gap; continue; }
    const s = SEG[c] ?? "", hh = dh / 2;
    const q: [string, number, number, number, number][] = [["a", th * 0.6, 0, dw - th * 1.2, th], ["g", th * 0.6, hh - th / 2, dw - th * 1.2, th], ["d", th * 0.6, dh - th, dw - th * 1.2, th], ["f", 0, th * 0.5, th, hh - th * 0.9], ["b", dw - th, th * 0.5, th, hh - th * 0.9], ["e", 0, hh + th * 0.35, th, hh - th * 0.9], ["c", dw - th, hh + th * 0.35, th, hh - th * 0.9]];
    for (const on of [false, true]) for (const [k, a, b, w, h] of q) if (s.includes(k) === on) seg(x + a, y + b, w, h, on);
    x += dw + gap;
  }
});
/** a red LED clock, w metres wide, front +z */
export const LedClock: React.FC<{ p: V3; w?: number; yaw?: number; txt: string; pulse?: number }> = ({ p, w = 1.5, yaw = 0, txt, pulse = 0 }) => {
  const h = (w * 380) / 1200, t = ledTex(txt), q = Math.round(pulse * 6), c = 1.25 + q * 0.08;
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0, -0.045]} geometry={G1(`ledB${w}`, () => new RoundedBoxGeometry(w + 0.12, h + 0.12, 0.09, 3, 0.03))} material={M1("ledB", () => std("#22262e", 0.4, 0.4))} layers={NOINK} castShadow />
      <mesh position={[0, 0, 0.01]} geometry={G1(`ledF${w}`, () => new THREE.PlaneGeometry(w, h))} material={M1(`ledM:${txt}:${q}`, () => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(c, c, c) }))} layers={NOINK} />
    </group>
  );
};

// ---------------------------------------------------------------- flat signs
export type SignOpt = { bg: string; fg: string; font?: string; border?: string; size?: number; sub?: string; subSize?: number; glow?: number; r?: number };
/** a printed sign standing in xy (front +z): one line (or two) of text on a plate with a border */
export const Sign: React.FC<{ matrix?: THREE.Matrix4; p?: V3; r?: V3; w: number; h: number; text: string; o: SignOpt; d?: number; back?: boolean }> = ({ matrix, p = [0, 0, 0], r = [0, 0, 0], w, h, text, o, d = 0.02, back }) => {
  const font = useTownFonts(); if (!font) return null;
  const W = 1024, H = Math.round((1024 * h) / w), key = `v12sign:${text}:${W}x${H}:${JSON.stringify(o)}`;
  const t = canvasTex(key, W, H, (g) => {
    g.fillStyle = o.bg; g.fillRect(0, 0, W, H); const rr = rng(text.length + H);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${i % 2 ? "255,255,255" : "0,0,0"},${0.035 * rr()})`; g.fillRect(rr() * W, rr() * H, 40 + rr() * 90, 3); }
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = Math.min(W, H) * 0.06; const q = g.lineWidth * 0.9; g.beginPath(); g.roundRect(q, q, W - 2 * q, H - 2 * q, 22); g.stroke(); }
    const line = (s: string, y: number, px: number) => { g.font = `900 ${px}px ${o.font ?? SANS}`; const m = g.measureText(s).width; if (m > W * 0.86) g.font = `900 ${(px * W * 0.86) / m}px ${o.font ?? SANS}`; g.fillText(s, W / 2, y); };
    g.fillStyle = o.fg; g.textAlign = "center"; g.textBaseline = "middle"; const s = H * (o.size ?? (o.sub ? 0.4 : 0.55));
    if (o.sub) { line(text, H * 0.38, s); line(o.sub, H * 0.74, H * (o.subSize ?? 0.2)); } else line(text, H * 0.53, s);
  });
  const mat = M1(`signM:${key}`, () => new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, ...(o.glow ? { emissiveMap: t, emissive: new THREE.Color("#ffffff"), emissiveIntensity: o.glow } : {}) }));
  return (
    <group {...(matrix ? { matrixAutoUpdate: false, matrix } : { position: p, rotation: r })}>
      <mesh geometry={plate(w, h, o.r ?? 0.02, d)} material={M1(`signB:${o.border ?? o.bg}`, () => std(o.border ?? o.bg, 0.6))} layers={NOINK} castShadow receiveShadow />
      <mesh geometry={plate(w, h, o.r ?? 0.02, 0)} material={mat} position={[0, 0, d / 2 + 0.002]} layers={NOINK} receiveShadow />
      {back ? <mesh geometry={plate(w, h, o.r ?? 0.02, 0)} material={mat} position={[0, 0, -d / 2 - 0.002]} rotation={[0, Math.PI, 0]} layers={NOINK} /> : null}
    </group>
  );
};
const soldTex = () => canvasTex("v12sold2", 768, 448, (g) => {
  g.clearRect(0, 0, 768, 448);
  const rr = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  // the die-cut white sticker edge with a soft drop shadow, then the red face
  g.save(); g.shadowColor = "rgba(30,0,0,.55)"; g.shadowBlur = 26; g.shadowOffsetY = 14; rr(34, 30, 700, 368, 92); g.fillStyle = "#fbf7ee"; g.fill(); g.restore();
  rr(58, 54, 652, 320, 72); const bg = g.createLinearGradient(0, 54, 0, 374); bg.addColorStop(0, "#ff4a36"); bg.addColorStop(0.55, "#e01f1f"); bg.addColorStop(1, "#a90f1b"); g.fillStyle = bg; g.fill();
  g.save(); rr(58, 54, 652, 320, 72); g.clip();
  g.fillStyle = "rgba(255,255,255,.16)"; g.beginPath(); g.moveTo(140, 54); g.lineTo(290, 54); g.lineTo(150, 374); g.lineTo(0, 374); g.closePath(); g.fill();      // a shine band
  g.fillStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.moveTo(320, 54); g.lineTo(360, 54); g.lineTo(220, 374); g.lineTo(180, 374); g.closePath(); g.fill();
  g.strokeStyle = "rgba(255,220,120,.9)"; g.lineWidth = 7; g.setLineDash([22, 14]); rr(80, 76, 608, 276, 56); g.stroke(); g.setLineDash([]); g.restore();
  // the word: yellow with a dark outline and a hard shadow
  g.font = `900 206px ${FUN}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.fillStyle = "#5a0710"; g.fillText("SOLD!", 392, 234); g.strokeStyle = "#3d0409"; g.lineWidth = 30; g.strokeText("SOLD!", 384, 222);
  const tg = g.createLinearGradient(0, 130, 0, 310); tg.addColorStop(0, "#fff6a8"); tg.addColorStop(0.45, "#ffd52e"); tg.addColorStop(1, "#ff9d00"); g.fillStyle = tg; g.fillText("SOLD!", 384, 222);
  // two little stars
  const star = (x: number, y: number, r: number) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, q = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = "#fff3b0"; g.fill(); g.strokeStyle = "#3d0409"; g.lineWidth = 5; g.stroke(); };
  star(104, 92, 34); star(676, 344, 28);
});
const popTex = (txt: string) => canvasTex(`v12pop${txt}`, 640, 200, (g) => {
  g.clearRect(0, 0, 640, 200); g.font = `900 132px ${FUN}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.strokeStyle = "#ffffff"; g.lineWidth = 30; g.strokeText(txt, 320, 104); g.strokeStyle = "#4a0508"; g.lineWidth = 12; g.strokeText(txt, 320, 104); g.fillStyle = "#ff2a22"; g.fillText(txt, 320, 104);
});
const sparkTex = () => canvasTex("v12spark", 128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, q = i % 2 ? 14 : 60; g.lineTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); } g.closePath(); g.fillStyle = "#ffe46a"; g.fill(); });
const flat = (key: string, map: THREE.Texture, c = "#efefef") => M1(key, () => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(c), transparent: true, alphaTest: 0.03, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
/** the SOLD! sticker: slams on with a spin and a squash (t = frames since it lands), sparks fly out; `price` = a red "-$3,999" rises from it */
export const Sold: React.FC<{ matrix: THREE.Matrix4; t: number; s?: number; price?: number; tilt?: number; pop?: number }> = ({ matrix, t, s = 0.4, price, tilt = 0.12, pop = s }) => {
  const font = useTownFonts(); if (!font || t < -3) return null;
  const pre = t < 0 ? 1 + 3 + t : 0, kx = t < 0 ? 2.6 - 0.45 * pre : ([1.32, 0.9, 1.07, 0.98][Math.floor(t)] ?? 1), ky = t < 0 ? kx : ([0.78, 1.12, 0.96, 1.01][Math.floor(t)] ?? 1);
  const rot = tilt + (t < 0 ? -0.9 + 0.3 * pre : 0.06 * Math.exp(-t / 3) * Math.cos(t * 1.7)), w = s * 1.71, h = s;
  const sp = t >= 0 && t < 9 ? t / 9 : -1, q = price ? clamp01((t - 2) / 22) : 0, pa = price ? (t < 2 ? 0 : t < 16 ? 1 : Math.max(0, 1 - (t - 16) / 10)) : 0;
  const sm = flat("soldM2", soldTex(), "#f2f2f2"), km = flat("sparkM", sparkTex(), "#ffffff");
  return (<group matrixAutoUpdate={false} matrix={matrix}>
    <mesh scale={[w * kx, h * ky, 1]} rotation={[0, 0, rot]} layers={NOINK} renderOrder={5} material={sm}><planeGeometry args={[1, 1]} /></mesh>
    {sp >= 0 ? Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * TAU + 0.4, d = s * (0.75 + 0.55 * sp), z = s * 0.22 * (1 - sp); return <mesh key={i} position={[Math.cos(a) * d * 1.25, Math.sin(a) * d * 0.8, 0.004]} rotation={[0, 0, a + sp * 2]} scale={[z, z, 1]} layers={NOINK} renderOrder={6} material={km}><planeGeometry args={[1, 1]} /></mesh>; }) : null}
    {price && pa > 0 ? <mesh position={[0, h * 0.55 + pop * 0.28 + pop * 0.7 * (1 - (1 - q) ** 2), 0.01]} scale={[pop * 1.5 * (0.7 + 0.3 * Math.min(1, t / 4)), pop * 0.47 * (0.7 + 0.3 * Math.min(1, t / 4)), 1]} layers={NOINK} renderOrder={7} material={M1(`popM${price}:${Math.round(pa * 10)}`, () => new THREE.MeshBasicMaterial({ map: popTex("-" + money(price)), transparent: true, opacity: pa, alphaTest: 0.03, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }))}><planeGeometry args={[1, 1]} /></mesh> : null}
  </group>);
};

// ---------------------------------------------------------------- the receipt, the candy bar
export const RC = { w: 0.17, h: 0.27 };
const rcTex = () => canvasTex("v12receipt", 680, 1080, (g) => {
  g.fillStyle = "#fdfcf6"; g.fillRect(0, 0, 680, 1080); const r = rng(4);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(70,60,40,${0.05 * r()})`; g.fillRect(r() * 680, r() * 1080, 2, 8); }
  g.fillStyle = "#23262e"; g.textBaseline = "middle"; g.textAlign = "center"; g.font = `900 92px ${SANS}`; g.fillText("RECEIPT", 340, 118);
  const dash = (y: number) => { for (let x = 44; x < 636; x += 34) g.fillRect(x, y, 20, 7); }; dash(196);
  const row = (a: string, b: string, y: number, s: number, c = "#23262e") => { g.fillStyle = c; g.font = `900 ${s}px ${SANS}`; g.textAlign = "left"; g.fillText(a, 44, y); g.textAlign = "right"; g.fillText(b, 636, y); };
  row("CANDY BAR", "0.99", 316, 60); row("TAX", "0.08", 466, 104, "#d3241c"); g.fillStyle = "#23262e"; dash(566); row("TOTAL", "$1.07", 686, 88);
  g.fillStyle = "#23262e"; for (let x = 70; x < 610; ) { const w = 4 + Math.floor(r() * 4) * 4; g.fillRect(x, 830, w, 130); x += w + 6 + Math.floor(r() * 3) * 4; }
  g.font = `800 44px ${SANS}`; g.textAlign = "center"; g.fillText("THANK YOU", 340, 1014);
});
/** the receipt: origin = the middle of its lower visible edge, printed upward: `u` 0..1 of its length is out; a gentle curl */
export const Receipt: React.FC<{ matrix: THREE.Matrix4; u?: number; curl?: number }> = ({ matrix, u = 1, curl = 1 }) => {
  const font = useTownFonts(), q = Math.max(1, Math.round(clamp01(u) * 40)), c = Math.round(curl * 10); if (!font) return null;
  const g = G1(`rc${q}:${c}`, () => {
    const L = (RC.h * q) / 40, p = new THREE.PlaneGeometry(RC.w, L, 1, 24), a = p.attributes.position as THREE.BufferAttribute, uv = p.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) { const y = a.getY(i) + L / 2, t = y / RC.h; a.setY(i, y); a.setZ(i, -0.05 * (c / 10) * t * t); uv.setY(i, 1 - q / 40 + y / RC.h); }
    p.computeVertexNormals(); return p;
  });
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh geometry={g} layers={NOINK} castShadow receiveShadow material={M1("rcM", () => new THREE.MeshStandardMaterial({ map: rcTex(), emissiveMap: rcTex(), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.42, roughness: 0.85 }))} />
      <mesh geometry={g} layers={NOINK} material={M1("rcB", () => std("#efece0", 0.9, 0, { side: THREE.BackSide }))} />
    </group>
  );
};
export const BARS: [string, string, string][] = [["NUTTY", "#1f9c8c", "#fff"], ["CRUNCH", "#d8443a", "#fff"], ["BERRY", "#7a3fb0", "#fff"], ["CANDY", "#e8467c", "#fff"]];
const barTex = (i: number) => {
  const [n, bg, fg] = BARS[i % BARS.length];
  return canvasTex(`v12bar${i % BARS.length}`, 1024, 320, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 1024, 320); g.fillStyle = "rgba(255,255,255,.2)";
    for (let x = -300; x < 1100; x += 150) { g.beginPath(); g.moveTo(x, 320); g.lineTo(x + 60, 320); g.lineTo(x + 250, 0); g.lineTo(x + 190, 0); g.fill(); }
    g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(0, 0, 70, 320); g.fillRect(954, 0, 70, 320);
    g.strokeStyle = "rgba(40,10,20,.55)"; g.lineWidth = 16; g.lineJoin = "round"; g.font = `900 210px ${FUN}`; g.textAlign = "center"; g.textBaseline = "middle"; g.strokeText(n, 512, 178); g.fillStyle = fg; g.fillText(n, 512, 178);
  });
};
const barGeo = () => G1("bar", () => {
  const g = new THREE.BoxGeometry(0.17, 0.053, 0.024, 40, 6, 4), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.085, e = ss(0.84, 0.9, Math.abs(x)), y = p.getY(i) / 0.0265, pf = 1 - 0.35 * Math.abs(y) ** 3; p.setZ(i, p.getZ(i) * (1 - 0.86 * e) * pf); p.setY(i, p.getY(i) * (1 + 0.1 * e)); if (e > 0.5) p.setX(i, p.getX(i) + 0.0015 * Math.sin(p.getY(i) * 900)); }
  g.computeVertexNormals(); return g;
});
/** a candy bar in its wrapper: 0.17 x 0.053 x 0.024, front +z */
export const CandyBar: React.FC<{ matrix: THREE.Matrix4; i?: number; glow?: number }> = ({ matrix, i = 3, glow = 0.12 }) => {
  const font = useTownFonts(); if (!font) return null; const q = Math.round(glow * 20);
  return <mesh matrixAutoUpdate={false} matrix={matrix} geometry={barGeo()} layers={NOINK} castShadow receiveShadow material={M1(`barM${i % BARS.length}:${q}`, () => new THREE.MeshStandardMaterial({ map: barTex(i), emissiveMap: barTex(i), emissive: new THREE.Color("#ffffff"), emissiveIntensity: q / 20, roughness: 0.28, metalness: 0.15 }))} />;
};

// ---------------------------------------------------------------- the gold watch
const goldM = () => M1("gold", () => std("#ffc53a", 0.24, 1, { emissive: new THREE.Color("#8a4f00"), emissiveIntensity: 0.32, envMapIntensity: 1.6 }));
const gold2 = () => M1("gold2", () => std("#c98612", 0.35, 0.9, { emissive: new THREE.Color("#5a3000"), emissiveIntensity: 0.3 }));
const wdial = () => canvasTex("v12wdial", 256, 256, (g) => {
  const r = g.createRadialGradient(100, 90, 10, 128, 128, 130); r.addColorStop(0, "#2f4f9c"); r.addColorStop(1, "#0f1c46"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#ffe08a";
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.lineWidth = i % 3 ? 8 : 14; g.beginPath(); g.moveTo(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); g.lineTo(128 + Math.sin(a) * 114, 128 - Math.cos(a) * 114); g.stroke(); }
});
/** the gold wrist watch; its strap runs round y (the forearm), the dial looks along +z; t = hours */
export const GoldWatchB: React.FC<{ matrix: THREE.Matrix4; t: number; r?: number }> = ({ matrix, t, r = 0.052 }) => (
  <group matrixAutoUpdate={false} matrix={matrix}>
    {[-1, 0, 1].map((k) => <mesh key={k} position={[0, k * 0.012, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={G1(`wr${r}:${k ? 1 : 0}`, () => new THREE.TorusGeometry(r, k ? 0.0062 : 0.0072, 8, 40))} material={k ? goldM() : gold2()} layers={NOINK} castShadow />)}
    <group position={[0, 0, r + 0.004]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} geometry={G1("wcase", () => new THREE.CylinderGeometry(0.04, 0.043, 0.018, 40))} material={goldM()} layers={NOINK} castShadow />
      <mesh position={[0, 0, 0.0095]} geometry={G1("wbez", () => new THREE.TorusGeometry(0.0365, 0.0042, 10, 44))} material={goldM()} layers={NOINK} />
      <mesh position={[0, 0, 0.0108]} geometry={G1("wface", () => new THREE.CircleGeometry(0.034, 40))} material={M1("wfaceM", () => new THREE.MeshStandardMaterial({ map: wdial(), emissiveMap: wdial(), emissive: new THREE.Color("#fff"), emissiveIntensity: 0.4, roughness: 0.25 }))} layers={NOINK} />
      {[[0.018, 0.0046, ((t % 12) / 12) * TAU], [0.027, 0.0032, (t % 1) * TAU]].map(([l, w, a], i) => <mesh key={i} position={[(Math.sin(a) * l) / 2.4, (Math.cos(a) * l) / 2.4, 0.0124 + i * 0.0014]} rotation={[0, 0, -a]} layers={NOINK} material={M1("whand", () => new THREE.MeshBasicMaterial({ color: "#fff6da" }))}><boxGeometry args={[w, l, 0.001]} /></mesh>)}
      <mesh position={[0.046, 0, 0]} rotation={[0, 0, Math.PI / 2]} geometry={G1("wcrown", () => new THREE.CylinderGeometry(0.006, 0.006, 0.01, 12))} material={goldM()} layers={NOINK} />
    </group>
  </group>
);
/** where the watch sits on his left forearm: y along the arm, the dial toward `face` (world direction) */
export const onWrist = (s: YouSpec, a0: Act, hands: FH[], face: V3, back = 0.055): THREE.Matrix4 => {
  const a = hands.length ? withHands(s, a0, hands) : a0, m = youMats(placed(s, a)), e = new THREE.Vector3().setFromMatrixPosition(m.elL), w = new THREE.Vector3().setFromMatrixPosition(m.haL), y = e.sub(w).normalize(), z = new THREE.Vector3(...face);
  z.addScaledVector(y, -z.dot(y)).normalize(); const x = new THREE.Vector3().crossVectors(y, z);
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(w.addScaledVector(y, back));
};
