// What If 10 "Faked Death" (agent B): the motel laptop (the plain silver laptop of What If 09 / 04, no logo) whose screen shows our security-camera
// software: "grid" = three camera windows (house, office, brother's room), "single" = one big window (the office) with a rewinding clock.
// The pictures are staticFile("death/feed_house.png" | "feed_office.png" | "feed_brother.png") (16:9, the coordinator swaps in real stills).
// Origin = the middle of the base's bottom, hinge at -z, the keyboard toward +z (the user); rotate with rotY (the user at -z: rotY = PI).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { staticFile } from "remotion";
import { NOINK } from "../../engine/ink";
import { canvasTexture } from "../../engine/texcache";
import { memo } from "../util";
import { std, canvasTex } from "../ten/motelKit";
import { SANS, useTownFonts } from "../ten/townKit";
import { useImage } from "./kitB";

type V3 = [number, number, number];
export const LAP = { w: 0.34, d: 0.235, base: 0.018, lid: 0.006, scrW: 0.318, scrH: 0.205, open: 104 };
export const FEEDS = { house: "death/feed_house.png", office: "death/feed_office.png", brother: "death/feed_brother.png" };
export type FeedScreen =
  | { mode: "off" }
  | { mode: "grid"; f: number }
  | { mode: "single"; f: number; clock: string; day: string; rewind: number };   // rewind 0..1: the cool "rewinding" tint and the scan band

const W = 1240, H = 800;
const rrect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const cover = (g: CanvasRenderingContext2D, im: HTMLImageElement | null, x: number, y: number, w: number, h: number, tint: string) => {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (im) { const k = Math.max(w / im.width, h / im.height); g.drawImage(im, x + (w - im.width * k) / 2, y + (h - im.height * k) / 2, im.width * k, im.height * k); }
  else { g.fillStyle = "#3a4048"; g.fillRect(x, y, w, h); }
  g.fillStyle = tint; g.fillRect(x, y, w, h);
  g.restore();
};
const tile = (g: CanvasRenderingContext2D, im: HTMLImageElement | null, x: number, y: number, w: number, h: number, name: string, f: number, live: boolean) => {
  cover(g, im, x, y, w, h, "rgba(20,40,40,0.18)");
  g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(x, y, w, 62);
  g.fillStyle = "#ff3b30"; if (live || Math.floor(f / 15) % 2 === 0) { g.beginPath(); g.arc(x + 34, y + 31, 12, 0, 7); g.fill(); }
  g.fillStyle = "#f2f7f2"; g.font = `800 38px ${SANS}, sans-serif`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(name, x + 62, y + 33);
  g.textAlign = "right"; g.font = `700 30px ${SANS}, sans-serif`; g.fillText("REC", x + w - 22, y + 33);
  g.strokeStyle = "#5a636e"; g.lineWidth = 4; g.strokeRect(x, y, w, h);
};
function draw(g: CanvasRenderingContext2D, s: FeedScreen, im: { house: HTMLImageElement | null; office: HTMLImageElement | null; brother: HTMLImageElement | null }) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  if (s.mode === "off") { g.fillStyle = "#07080c"; g.fillRect(0, 0, W, H); return; }
  g.fillStyle = "#0d1118"; g.fillRect(0, 0, W, H);
  if (s.mode === "grid") {
    g.fillStyle = "#181e29"; g.fillRect(0, 0, W, 92);
    g.fillStyle = "#e8eef6"; g.font = `900 52px ${SANS}, sans-serif`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("CAMERAS", 40, 48);
    g.fillStyle = "#38d27a"; g.beginPath(); g.arc(W - 360, 48, 13, 0, 7); g.fill();
    g.fillStyle = "#9fb0c6"; g.font = `700 36px ${SANS}, sans-serif`; g.textAlign = "right"; g.fillText("3 LIVE", W - 40, 50);
    const gx = 28, gy = 120, gw = 584, gh = 330;
    tile(g, im.house, gx, gy, gw, gh, "HOUSE", s.f, true);
    tile(g, im.office, gx + gw + 16, gy, gw, gh, "OFFICE", s.f, true);
    tile(g, im.brother, gx, gy + gh + 16, W - 56, 306, "BROTHER'S ROOM", s.f, true);
    return;
  }
  // single big window
  const r = s.rewind;
  cover(g, im.office, 0, 0, W, H, r > 0 ? `rgba(60,150,190,${0.22 * r})` : "rgba(20,40,40,0.1)");
  if (r > 0) {      // rewinding: soft horizontal scan band travelling up (slow), a darker vignette
    const y = (H * (1 - ((s.f * 0.017) % 1)));
    const b = g.createLinearGradient(0, y - 70, 0, y + 70); b.addColorStop(0, "rgba(170,230,255,0)"); b.addColorStop(0.5, `rgba(170,230,255,${0.2 * r})`); b.addColorStop(1, "rgba(170,230,255,0)");
    g.fillStyle = b; g.fillRect(0, y - 70, W, 140);
  }
  g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(0, 0, W, 130);
  g.fillStyle = "#ff3b30"; g.beginPath(); g.arc(52, 52, 17, 0, 7); g.fill();
  g.fillStyle = "#f2f7f2"; g.font = `900 60px ${SANS}, sans-serif`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("OFFICE", 90, 56);
  g.textAlign = "right"; g.font = `900 112px ${SANS}, sans-serif`; g.fillText(s.clock, W - 40, 66);
  g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(0, H - 90, W, 90);
  g.fillStyle = "#f2f7f2"; g.font = `800 50px ${SANS}, sans-serif`; g.textAlign = "left"; g.fillText(s.day, 40, H - 44);
  // the scrubber
  g.fillStyle = "#4a5360"; g.fillRect(330, H - 52, W - 400, 10);
  g.fillStyle = "#ff5a4a"; g.fillRect(330, H - 52, (W - 400) * (1 - r) * 0.04 + 14, 10);
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(330 + (W - 400) * (1 - r) * 0.04 + 14, H - 47, 15, 0, 7); g.fill();
}
const keysTex = () => canvasTex("deathB:keys", 1024, 400, (g) => {
  g.fillStyle = "#b9bcc1"; g.fillRect(0, 0, 1024, 400);
  const rows = [14, 14, 13, 12, 8], h = 80;
  rows.forEach((n, j) => {
    const ws = j === 4 ? [1, 1, 1, 1.2, 5.6, 1.2, 1, 1] : Array.from({ length: n }, (_, i) => (i === 0 || i === n - 1 ? 1.5 : 1)), sum = ws.reduce((a, b) => a + b, 0);
    let x = 4; for (const w of ws) { const pw = (w / sum) * 1016; g.fillStyle = "#23262b"; g.beginPath(); g.roundRect(x + 4, j * h + 5, pw - 8, h - 10, 9); g.fill(); x += pw; }
  });
}, [1, 1]);
const mats = () => memo("deathB:lap", () => ({ alu: std("#c3c7cc", 0.38, 0.6), keys: new THREE.MeshStandardMaterial({ map: keysTex(), roughness: 0.7 }), pad: std("#a9adb3", 0.35, 0.4), bezel: std("#101114", 0.4) }));
const geos = () => memo("deathB:lap:g", () => ({ base: new RoundedBoxGeometry(LAP.w, LAP.base, LAP.d, 4, 0.005), lid: new RoundedBoxGeometry(LAP.w, LAP.d, LAP.lid, 4, 0.0028) }));

export const FeedLaptop: React.FC<{ position: V3; rotY?: number; screen: FeedScreen; glow?: string; glowI?: number; frame: number }> = ({ position, rotY = Math.PI, screen, glow = "#bfe0ff", glowI = 1, frame }) => {
  const font = useTownFonts();
  const imgs = { house: useImage(staticFile(FEEDS.house)), office: useImage(staticFile(FEEDS.office)), brother: useImage(staticFile(FEEDS.brother)) };
  const M = mats(), G = geos(), L = LAP, ang = (L.open * Math.PI) / 180;
  const sm = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.1, 1.1) }), []);
  const key = screen.mode === "off" ? "off" : screen.mode === "grid" ? `grid:${Math.floor(screen.f / 15) % 2}` : `single:${screen.clock}:${screen.day}:${Math.round(screen.rewind * 10)}:${Math.floor(screen.f / 2)}`;
  const ready = font && imgs.house && imgs.office && imgs.brother;
  const tex = ready ? canvasTexture(`deathB:feed:${key}`, W, H, 1, frame, (g) => draw(g, screen, imgs)) : null;
  if (sm.map !== tex) { sm.map = tex; sm.needsUpdate = true; }
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh geometry={G.base} position={[0, L.base / 2, 0]} material={M.alu} castShadow receiveShadow layers={NOINK} />
      <mesh position={[0, L.base + 0.0005, -0.03]} rotation={[-Math.PI / 2, 0, 0]} material={M.keys} receiveShadow layers={NOINK}><planeGeometry args={[L.w * 0.9, L.d * 0.48]} /></mesh>
      <mesh position={[0, L.base + 0.0005, 0.073]} rotation={[-Math.PI / 2, 0, 0]} material={M.pad} receiveShadow layers={NOINK}><planeGeometry args={[L.w * 0.34, L.d * 0.28]} /></mesh>
      <group position={[0, L.base, -L.d / 2 + 0.004]}>
        <group rotation={[Math.PI / 2 - ang, 0, 0]}>
          <mesh geometry={G.lid} position={[0, L.d / 2, -L.lid / 2]} material={M.alu} castShadow layers={NOINK} />
          <mesh position={[0, L.d / 2, 0.0005]} material={M.bezel} layers={NOINK}><planeGeometry args={[L.w * 0.985, L.d * 0.97]} /></mesh>
          <mesh position={[0, L.d / 2 + 0.003, 0.0012]} material={sm} layers={NOINK}><planeGeometry args={[L.scrW, L.scrH]} /></mesh>
          {glowI > 0 ? <pointLight position={[0, L.d / 2, 0.22]} color={glow} intensity={glowI} distance={2.2} decay={1.5} /> : null}
        </group>
      </group>
    </group>
  );
};
