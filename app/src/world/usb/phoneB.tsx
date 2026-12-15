// What If 09 "Bitcoin USB" (agent B), s10b (1196-1371): the phone close-up (fix round: upright, facing the camera, hands only).
// A generic feed (invented app, no logo): posts scroll and stop on one whose text is exactly `Bitcoin wallet asleep since 2016 just woke up.`
// (4 lines, big, readable by 1225); at "date" (1317) a finger taps the date row, which grows into the chip `6 months ago` (by 1336).
// The phone stands upright facing the lens (about 1 deg of tilt). Two stylised hands (own geometry: skin fill + dark back-hull outline, coral
// sleeves running off the bottom) hold its lower edge; the fingers stay below the text. Soft blurred sunny backdrop.
// Render-safe: the feed is one tall canvas drawn once (scrolled by a texture offset); the date chip is an overlay canvas keyed by its state.
import React, { useContext, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { NOINK } from "../../engine/ink";
import { StageCtx } from "../../engine/context";
import { untone } from "../../engine/tone";
import { printScreen } from "../../cast/You";
import { INK, makeHull, makeToon, mixHex, rbox, setHull, setToon, sblob } from "../../cast/toon";
import { HERO_MONTH6 } from "../../videos/usb/cast";
import { canvasTexture } from "../../engine/texcache";
import { canvasTex } from "../ten/motelKit";
import { SANS, useTownFonts } from "../ten/townKit";
import { Backdrop, V3, gl5, lerp, clamp01 } from "./kitB";

export const S10B = { from: 1196, to: 1371, stop: 1222, tap: 1317, chip: 1336 };
const SW = 540, SH = 1175, PH = { w: 0.072, h: 0.152, d: 0.008 };
const SCR = { w: 0.064, h: 0.14 };
// ---------------------------------------------------------------- the feed layout (px of the tall canvas)
const HEIGHTS = [330, 360, 310, 350, 340, 380, 330, 350, 340, 700, 340, 360, 330, 350];
const TARGET = 9, TOP = 70;
const cardY = (() => { const o: number[] = []; let y = TOP; for (const h of HEIGHTS) { o.push(y); y += h; } return o; })();
const FEED_H = cardY[HEIGHTS.length - 1] + HEIGHTS[HEIGHTS.length - 1] + 40;
const FINAL = cardY[TARGET] - 150;                                        // the scroll (px) where the post sits in the upper middle
const DATE_Y = cardY[TARGET] + 535;
const DATE_SCR = DATE_Y - FINAL;                                          // the date row on the screen after the last flick
const FLICKS: [number, number, number][] = [[1198, 13, 1050], [1205, 13, 1250], [1211, 13, FINAL - 2300]];
export const scrollAt = (f: number) => FLICKS.reduce((a, [f0, n, d]) => a + d * (1 - (1 - clamp01((f - f0) / n)) ** 3), 0);
const LINES = ["Bitcoin wallet", "asleep since", "2016 just", "woke up."];

const rrect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const DATE_TXT = "Jun 12  ·  3:41 AM";
const drawFeed = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#e6eaf1"; g.fillRect(0, 0, SW, FEED_H);
  let s = 71; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, SW, TOP - 6);
  g.fillStyle = "#c9d0dc"; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(SW / 2 - 24 + i * 24, 34, 6, 0, 7); g.fill(); }
  HEIGHTS.forEach((h, i) => {
    const y = cardY[i];
    g.fillStyle = "#ffffff"; g.fillRect(0, y, SW, h - 10);
    if (i === TARGET) {
      g.fillStyle = "#ff7a1a"; g.fillRect(0, y, 12, h - 10);
      g.fillStyle = "#ffb15a"; g.beginPath(); g.arc(66, y + 50, 30, 0, 7); g.fill();
      g.fillStyle = "#ffffff"; g.font = `900 34px ${SANS}, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("z", 65, y + 52);
      g.textAlign = "left"; g.fillStyle = "#10131a"; g.font = `800 32px ${SANS}, sans-serif`; g.fillText("Old Coin Bot", 112, y + 50);
      // the post text: the biggest size at which the widest line still fits
      g.font = `800 100px ${SANS}, sans-serif`;
      const wmax = Math.max(...LINES.map((l) => g.measureText(l).width)), F = Math.min(74, (SW - 40) / wmax * 100);
      g.fillStyle = "#10131a"; g.font = `800 ${F}px ${SANS}, sans-serif`; g.textBaseline = "alphabetic";
      LINES.forEach((l, k) => g.fillText(l, 22, y + 168 + k * F * 1.2));
      g.fillStyle = "#7b8494"; g.font = `600 27px ${SANS}, sans-serif`; g.textBaseline = "middle"; g.fillText(DATE_TXT, 24, DATE_Y);
      g.fillStyle = "#c3cad6";
      for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(50 + k * 160, y + 605, 14, 0, 7); g.fill(); }
      g.fillStyle = "#7b8494"; g.font = `600 24px ${SANS}, sans-serif`; ["4.8K", "12K", "31K"].forEach((t, k) => g.fillText(t, 72 + k * 160, y + 605));
      return;
    }
    const hue = Math.floor(r() * 360);
    g.fillStyle = `hsl(${hue},55%,62%)`; g.beginPath(); g.arc(62, y + 52, 28, 0, 7); g.fill();
    g.fillStyle = "#cfd5df"; rrect(g, 108, y + 34, 130 + r() * 90, 20, 10); g.fill(); g.fillStyle = "#e0e5ec"; rrect(g, 108, y + 62, 90, 14, 7); g.fill();
    const lines = 2 + Math.floor(r() * 2);
    g.fillStyle = "#d3d9e3"; for (let k = 0; k < lines; k++) { rrect(g, 28, y + 108 + k * 34, 330 + r() * 170, 20, 10); g.fill(); }
    if (r() < 0.62) {
      const iy = y + 108 + lines * 34 + 8, ih = h - 10 - (iy - y) - 46;
      const gr = g.createLinearGradient(0, iy, 0, iy + ih); gr.addColorStop(0, `hsl(${(hue + 30) % 360},60%,72%)`); gr.addColorStop(1, `hsl(${(hue + 80) % 360},50%,52%)`);
      g.fillStyle = gr; rrect(g, 28, iy, SW - 56, ih, 18); g.fill();
      g.fillStyle = "rgba(255,255,255,0.7)"; g.beginPath(); g.arc(120 + r() * 300, iy + ih * 0.35, 26, 0, 7); g.fill();
    }
    g.fillStyle = "#dbe0e8"; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(50 + k * 150, y + h - 36, 11, 0, 7); g.fill(); }
  });
};

// the date chip (overlay), 0 = the small grey date, 1 = the big `6 months ago` chip (fits inside with clear margins)
const CHIP = { x0: 24, y0: DATE_SCR - 22, w0: 290, h0: 44, x1: 20, y1: DATE_SCR - 62, w1: 500, h1: 124 };
const drawChip = (g: CanvasRenderingContext2D, u: number, tap: number) => {
  g.clearRect(0, 0, SW, SH);
  if (u <= 0.001 && tap <= 0.001) return;
  const e = u * u * (3 - 2 * u);
  if (tap > 0) { g.fillStyle = `rgba(255,122,26,${0.5 * (1 - tap)})`; g.beginPath(); g.arc(215, DATE_SCR, 14 + 56 * tap, 0, 7); g.fill(); }
  if (u <= 0.001) return;
  const x = lerp(CHIP.x0, CHIP.x1, e), y = lerp(CHIP.y0, CHIP.y1, e), w = lerp(CHIP.w0, CHIP.w1, e), h = lerp(CHIP.h0, CHIP.h1, e);
  const mix = (a: number, b: number) => Math.round(a + (b - a) * e);
  g.fillStyle = `rgb(255,${mix(255, 110)},${mix(255, 18)})`; rrect(g, x, y, w, h, h / 2.4); g.fill();
  if (e > 0.25) { g.strokeStyle = `rgba(255,255,255,${(e - 0.25) / 0.75})`; g.lineWidth = 5; rrect(g, x + 5, y + 5, w - 10, h - 10, h / 2.6); g.stroke(); }
  g.textAlign = "center"; g.textBaseline = "middle";
  const cx = x + w / 2, cy = y + h / 2 + 2;
  if (u < 0.5) { g.fillStyle = `rgba(123,132,148,${1 - u * 2})`; g.font = `600 ${Math.round(lerp(27, 40, e))}px ${SANS}, sans-serif`; g.fillText(DATE_TXT, cx, cy); }
  else {
    g.font = `900 100px ${SANS}, sans-serif`;
    const fit = ((CHIP.w1 - 110) / g.measureText("6 months ago").width) * 100;
    g.fillStyle = `rgba(255,255,255,${Math.min(1, (u - 0.45) * 3)})`; g.font = `900 ${Math.round(lerp(44, Math.min(62, fit), e))}px ${SANS}, sans-serif`; g.fillText("6 months ago", cx, cy);
  }
};

const Phone: React.FC<{ scroll: number; chipU: number; tap: number; frame: number }> = ({ scroll, chipU, tap, frame }) => {
  const fonts = useTownFonts();
  const M = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({ color: "#1c1f27", roughness: 0.35, metalness: 0.3 }),
    scr: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.1, 1.1) }),
    ov: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, color: new THREE.Color(1.1, 1.1, 1.1) }),
  }), []);
  const feed = fonts ? canvasTexture("usb:feed2", SW, FEED_H, 1, frame, drawFeed) : null;
  const q = Math.round(chipU * 24) / 24, tq = Math.round(tap * 8) / 8;
  const ov = fonts ? canvasTexture(`usb:chip2:${q}:${tq}`, SW, SH, 1, frame, (g) => drawChip(g, q, tq)) : null;
  if (feed) { feed.wrapS = feed.wrapT = THREE.ClampToEdgeWrapping; feed.repeat.set(1, SH / FEED_H); feed.offset.set(0, 1 - SH / FEED_H - scroll / FEED_H); }
  if (M.scr.map !== feed) { M.scr.map = feed; M.scr.needsUpdate = true; }
  if (M.ov.map !== ov) { M.ov.map = ov; M.ov.needsUpdate = true; }
  return (
    <group>
      <mesh material={M.body} layers={NOINK}><boxGeometry args={[PH.w, PH.h, PH.d]} /></mesh>
      <mesh material={M.scr} layers={NOINK} position={[0, 0, PH.d / 2 + 0.0004]}><planeGeometry args={[SCR.w, SCR.h]} /></mesh>
      <mesh material={M.ov} layers={NOINK} position={[0, 0, PH.d / 2 + 0.0009]} renderOrder={2}><planeGeometry args={[SCR.w, SCR.h]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- hands (phone space, metres), the same retro print as <You>: toon fill, off-register plate, brush outline
const SKIN = HERO_MONTH6.skin, SLEEVE = HERO_MONTH6.hoodie;
const _y = new THREE.Vector3(0, 1, 0);
const DATE_PT: V3 = [(215 / SW - 0.5) * SCR.w, (0.5 - DATE_SCR / SH) * SCR.h, PH.d / 2 + 0.0012];
const Hands: React.FC<{ f: number }> = ({ f }) => {
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const m = useMemo(() => ({ skin: makeToon(), plate: makeToon({ plate: true }), sl: makeToon(), nail: makeToon(), hull: makeHull(), thin: makeHull() }), []);
  const size = gl.getDrawingBufferSize(new THREE.Vector2()), BW = size.x || 1080, BH = size.y || 1920;
  const screen = printScreen(st, BW, BH, new THREE.Vector3(0, 1.4, 0), 4.2), off = { w: 0.0016, min: 2, max: 9, push: 0.001 };
  for (const t of [m.skin, m.plate]) setToon(t, { color: SKIN, gain: 1, tint: 0.2, screen, off, seed: 2, t0: -0.05 });
  setToon(m.sl, { color: SLEEVE, gain: 1, tint: 0.2, screen, off, seed: 4 });
  setToon(m.nail, { color: mixHex(SKIN, "#ffe9dc", 0.55), gain: 1, tint: 0.2, screen, seed: 5 });
  setHull(m.hull, { res: [BW, BH], width: 0.0006, pxMin: 4, pxMax: 9, pxScale: BH / 1920, seed: 1.3, ink: untone(INK) });
  setHull(m.thin, { res: [BW, BH], width: 0.0004, pxMin: 2.5, pxMax: 5, pxScale: BH / 1920, seed: 2.3, ink: untone(INK) });
  const part = (g: THREE.BufferGeometry, sleeve = false) => (
    <>
      <mesh geometry={g} material={sleeve ? m.sl : m.skin} layers={NOINK} />
      {sleeve ? null : <mesh geometry={g} material={m.plate} layers={NOINK} renderOrder={1} />}
      <mesh geometry={g} material={m.hull} layers={NOINK} renderOrder={2} />
    </>
  );
  /** a rounded finger from a to b (the tip), built at 10 x size; `nail` draws a nail near the tip */
  const pill = (a: V3, b: V3, r: number, seed: number, o: { nail?: boolean; sleeve?: boolean } = {}) => {
    const va = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(va), L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(_y, d.clone().normalize()), mid = va.addScaledVector(d, 0.5);
    const len = (Math.round(L * 200) / 200 + 2 * r) * 10;
    return (
      <group key={seed} position={mid} quaternion={q} scale={0.1}>
        {part(rbox(20 * r, len, 18 * r, 9 * r, 0.02, seed, 8), o.sleeve)}
        {o.nail ? <group position={[0, len / 2 - 10 * r, 8.6 * r]}>
          <mesh geometry={sblob(6 * r, 7.5 * r, 2 * r, 2.6, 0.01, 41, 24)} material={m.nail} layers={NOINK} renderOrder={3} />
          <mesh geometry={sblob(6 * r, 7.5 * r, 2 * r, 2.6, 0.01, 41, 24)} material={m.thin} layers={NOINK} renderOrder={3} />
        </group> : null}
      </group>
    );
  };
  // the other hand: only its pointing finger, it comes in from the lower right, taps the date and leaves the frame again
  const reach = gl5(S10B.tap - 22, S10B.tap - 3, f) * (1 - gl5(S10B.tap + 7, S10B.tap + 26, f));
  const press = f >= S10B.tap - 3 && f <= S10B.tap + 7 ? 0 : 0.003;
  const from: V3 = [0.085, -0.105, 0.05], tip: V3 = [lerp(from[0], DATE_PT[0], reach), lerp(from[1], DATE_PT[1], reach), lerp(from[2], DATE_PT[2] + 0.0085 + press, reach)];
  return (
    <group>
      {/* the holding hand: the palm behind the lower half, the thumb along the left bezel, three fingertips round the right bezel */}
      <group position={[0.0, -0.083, -0.022]} scale={0.1}>{part(rbox(0.74, 0.62, 0.22, 0.1, 0.02, 14, 8))}</group>
      {pill([0.0, -0.13, -0.024], [0.004, -0.26, -0.03], 0.027, 7, { sleeve: true })}
      {pill([-0.0415, -0.075, -0.004], [-0.0335, -0.036, 0.0095], 0.0078, 11, { nail: true })}
      {[-0.034, -0.0505, -0.067].map((y, i) => pill([0.044, y - 0.002, -0.004], [0.0345, y, 0.0075], 0.0072, 21 + i))}
      {reach > 0.001 ? <>
        {pill([tip[0] + 0.058, tip[1] - 0.075, tip[2] + 0.02], tip, 0.0082, 31, { nail: true })}
        <group position={[tip[0] + 0.074, tip[1] - 0.098, tip[2] + 0.012]} scale={0.1}>{part(rbox(0.5, 0.52, 0.26, 0.12, 0.02, 33, 8))}</group>
      </> : null}
    </group>
  );
};

const bokeh = () => canvasTex("usbPhoneBokeh", 512, 512, (g) => {
  const bg = g.createLinearGradient(0, 0, 512, 512); bg.addColorStop(0, "#f7dba6"); bg.addColorStop(0.55, "#efbb78"); bg.addColorStop(1, "#d99a62");
  g.fillStyle = bg; g.fillRect(0, 0, 512, 512);
  const blobs: [number, number, number, string][] = [[90, 110, 110, "rgba(255,246,214,0.9)"], [400, 70, 70, "rgba(255,238,190,0.7)"], [430, 330, 120, "rgba(255,214,150,0.5)"], [150, 400, 90, "rgba(255,232,180,0.6)"], [300, 210, 60, "rgba(255,250,230,0.6)"]];
  for (const [x, y, r, c] of blobs) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, "rgba(255,230,170,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); }
});

export const PhoneScene: React.FC<{ f: number }> = ({ f }) => {
  const scroll = scrollAt(f);
  const chipU = gl5(S10B.tap + 1, S10B.chip, f), tap = clamp01((f - (S10B.tap - 1)) / 9) * (f >= S10B.tap - 1 ? 1 : 0);
  const tilt = 0.015 * Math.sin(f * 0.03), sway = 0.0012 * Math.sin(f * 0.04);
  return (
    <>
      <Backdrop color="#e9bd80" />
      <hemisphereLight args={["#fff1d8", "#b88c5a", 1.0]} />
      <directionalLight position={[0.6, 1.2, 1.6]} intensity={2.2} color="#ffe8c4" />
      <mesh position={[0, 1.4, -0.8]} layers={NOINK}><planeGeometry args={[1.8, 2.4]} /><meshBasicMaterial map={bokeh()} toneMapped={false} /></mesh>
      <group position={[sway, 1.4, 0]} rotation={[0, 0, tilt]}>
        <Phone scroll={scroll} chipU={chipU} tap={tap} frame={f} />
        <Hands f={f} />
      </group>
    </>
  );
};
export const PHONE_CAM = { dist: 0.35 };
