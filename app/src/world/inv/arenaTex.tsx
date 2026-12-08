// What If 02 "Invisible", segment 2 (agent B): canvas textures of the NBA-Finals-style arena - the painted court, the
// centre-hung and end-wall scoreboards (made-up teams FOXES vs WAVES, no logos), the LED ribbon, suite windows,
// rafter banners, the ticket app on a phone, the crowd's face. All drawn once per page (memo) after the arena font
// (Montserrat, public/fonts) has loaded; the scoreboard and the app are keyed by their contents.
import { useEffect, useState } from "react";
import * as THREE from "three";
import { continueRender, delayRender, staticFile } from "remotion";
import { memo } from "../util";

export const ARENA_FONT = "WiArenaSans";
let fontP: Promise<void> | null = null;
let fontOk = false;
const loadArenaFont = () => fontP ??= new FontFace(ARENA_FONT, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); fontOk = true; });
/** true once the arena font is usable (holds the render until then) */
export function useArenaFont() {
  const [ok, setOk] = useState(fontOk);
  const [h] = useState(() => (fontOk ? null : delayRender("arena font")));
  useEffect(() => { if (ok) return; loadArenaFont().then(() => { setOk(true); if (h !== null) continueRender(h); }); }, [ok, h]);
  return ok;
}

/** team colours (made up): FOXES (home, burnt orange + gold) and WAVES (away, teal + cream) */
export const TEAM = {
  home: { name: "FOXES", main: "#d4622c", second: "#f0b23a", dark: "#5a2410" },
  away: { name: "WAVES", main: "#1f8a86", second: "#f4ead2", dark: "#0d3a3c" },
  apron: "#152238", line: "#fbf6ea",
};

const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const tex = (c: HTMLCanvasElement, srgb = true, mip = true) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  if (!mip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  return t;
};
const font = (px: number, w = 900) => `${w} ${px}px "${ARENA_FONT}", sans-serif`;

// ---------------------------------------------------------------- the court (whole floor inside the stands)
/** floor canvas extent (m): x in [-FX, FX], z in [-FZ, FZ]; canvas y grows with world z */
export const FLOOR = { FX: 19, FZ: 12, PPM: 104 };
export const COURT = { hx: 14.325, hz: 7.62, hoopX: 12.75, rim: 3.05 };
/** RGBA paint over the maple (alpha 0 = bare wood): navy apron out of bounds, orange keys and centre circle, lines */
export const courtPaint = () => memo("inv-arena:court", () => {
  const { FX, FZ, PPM } = FLOOR, W = Math.round(2 * FX * PPM), H = Math.round(2 * FZ * PPM);
  const c = canvas(W, H), g = c.getContext("2d")!;
  const X = (x: number) => (x + FX) * PPM, Z = (z: number) => (z + FZ) * PPM, M = (m: number) => m * PPM;
  const { hx, hz, hoopX } = COURT;
  g.clearRect(0, 0, W, H);
  // apron (out of bounds) painted navy, with a thin gold pinstripe 0.9 m outside the lines
  g.fillStyle = TEAM.apron; g.fillRect(0, 0, W, H);
  g.clearRect(X(-hx), Z(-hz), M(2 * hx), M(2 * hz));
  g.strokeStyle = TEAM.home.second; g.lineWidth = M(0.06);
  g.strokeRect(X(-hx - 0.9), Z(-hz - 0.9), M(2 * hx + 1.8), M(2 * hz + 1.8));
  // keys (lanes) and the centre circle in burnt orange
  for (const s of [-1, 1]) {
    const x0 = s * hx, x1 = s * (hx - 5.79);
    g.fillStyle = TEAM.home.main;
    g.fillRect(X(Math.min(x0, x1)), Z(-2.44), M(5.79), M(4.88));
  }
  g.fillStyle = TEAM.home.main;
  g.beginPath(); g.arc(X(0), Z(0), M(1.83), 0, Math.PI * 2); g.fill();
  g.fillStyle = TEAM.home.second;
  g.beginPath(); g.arc(X(0), Z(0), M(1.2), 0, Math.PI * 2); g.fill();
  // a made-up mark in the centre: a four-point star (no logo, no letters)
  g.fillStyle = TEAM.home.dark;
  g.beginPath();
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, r = k % 2 ? M(0.32) : M(0.95); g.lineTo(X(0) + Math.cos(a) * r, Z(0) + Math.sin(a) * r); }
  g.closePath(); g.fill();
  // lines (5 cm, cream)
  g.strokeStyle = TEAM.line; g.lineWidth = M(0.05); g.lineCap = "butt";
  const line = (pts: [number, number][]) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); };
  g.strokeRect(X(-hx) + M(0.025), Z(-hz) + M(0.025), M(2 * hx) - M(0.05), M(2 * hz) - M(0.05));
  line([[0, -hz], [0, hz]]);
  g.beginPath(); g.arc(X(0), Z(0), M(1.83), 0, Math.PI * 2); g.stroke();
  for (const s of [-1, 1]) {
    const bx = s * hoopX, ft = s * (hx - 5.79), cornerX = s * (hx - 4.27);
    // lane
    g.strokeRect(X(Math.min(s * hx, ft)), Z(-2.44), M(5.79), M(4.88));
    // free-throw circle
    g.beginPath(); g.arc(X(ft), Z(0), M(1.83), 0, Math.PI * 2); g.stroke();
    // three-point line: corners + arc
    line([[s * hx, -6.71], [cornerX, -6.71]]); line([[s * hx, 6.71], [cornerX, 6.71]]);
    const a = Math.asin(6.71 / 7.24);
    g.beginPath();
    if (s > 0) g.arc(X(bx), Z(0), M(7.24), Math.PI - a, Math.PI + a, false);
    else g.arc(X(bx), Z(0), M(7.24), -a, a, false);
    g.stroke();
    // restricted arc
    g.beginPath();
    if (s > 0) g.arc(X(bx), Z(0), M(1.22), Math.PI / 2, (3 * Math.PI) / 2, false);
    else g.arc(X(bx), Z(0), M(1.22), -Math.PI / 2, Math.PI / 2, false);
    g.stroke();
    // lane hash marks
    for (const d of [2.13, 3.0, 3.87, 4.74]) for (const zz of [-2.44, 2.44]) line([[s * (hx - d), zz], [s * (hx - d), zz + Math.sign(zz) * 0.2]]);
  }
  // sideline coaching box marks
  for (const s of [-1, 1]) line([[s * 8.53, -hz], [s * 8.53, -hz - 0.9]]);
  return tex(c);
});

// ---------------------------------------------------------------- scoreboards
export type Board = { home: number; away: number; clock: string; q: string; shot: string; flash?: number };
/** a team badge: a circle in the team colour with a simple geometric mark (fox ears / a wave), no letters */
function badge(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, team: "home" | "away") {
  const T = TEAM[team];
  g.fillStyle = T.second; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = T.main; g.beginPath(); g.arc(cx, cy, r * 0.86, 0, Math.PI * 2); g.fill();
  g.fillStyle = T.second;
  if (team === "home") {
    // two ears and a muzzle wedge
    g.beginPath(); g.moveTo(cx - r * 0.55, cy - r * 0.05); g.lineTo(cx - r * 0.38, cy - r * 0.6); g.lineTo(cx - r * 0.12, cy - r * 0.2); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(cx + r * 0.55, cy - r * 0.05); g.lineTo(cx + r * 0.38, cy - r * 0.6); g.lineTo(cx + r * 0.12, cy - r * 0.2); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(cx - r * 0.55, cy - r * 0.08); g.lineTo(cx + r * 0.55, cy - r * 0.08); g.lineTo(cx, cy + r * 0.6); g.closePath(); g.fill();
    g.fillStyle = T.dark; g.beginPath(); g.arc(cx, cy + r * 0.46, r * 0.09, 0, Math.PI * 2); g.fill();
  } else {
    g.lineWidth = r * 0.16; g.strokeStyle = T.second; g.lineCap = "round";
    for (const dy of [-0.25, 0.1, 0.45]) {
      g.beginPath();
      for (let i = 0; i <= 24; i++) { const u = i / 24, x = cx - r * 0.6 + u * r * 1.2, y = cy + dy * r - Math.sin(u * Math.PI * 2) * r * 0.13; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
  }
}
/** the LED look: dark gaps between pixel rows / columns */
function ledGrid(g: CanvasRenderingContext2D, W: number, H: number, pitch: number, a = 0.32) {
  g.fillStyle = `rgba(0,0,0,${a})`;
  for (let y = 0; y < H; y += pitch) g.fillRect(0, y, W, pitch * 0.28);
  for (let x = 0; x < W; x += pitch) g.fillRect(x, 0, pitch * 0.28, H);
}
/** one side screen of the centre-hung board (16:9-ish): score bug on top, the two teams, clock and period */
export const scoreScreen = (b: Board, wide: boolean) => memo(`inv-arena:score:${wide}:${b.home}:${b.away}:${b.clock}:${b.q}:${b.shot}:${b.flash ?? 0}`, () => {
  const W = wide ? 1024 : 768, H = 576;
  const c = canvas(W, H), g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#10182c"); bg.addColorStop(1, "#05070e");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const cx = W / 2;
  // team halves
  for (const [team, x0] of [["home", 0], ["away", W / 2]] as ["home" | "away", number][]) {
    const T = TEAM[team];
    g.fillStyle = T.main; g.fillRect(x0 + 18, 26, W / 2 - 36, 150);
    g.fillStyle = T.dark; g.fillRect(x0 + 18, 176, W / 2 - 36, 16);
    badge(g, x0 + 92, 101, 56, team);
    g.fillStyle = T.second; g.font = font(wide ? 64 : 50); g.textAlign = "left"; g.textBaseline = "middle";
    g.fillText(T.name, x0 + 162, 103);
  }
  // scores
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#fff7e0"; g.font = font(wide ? 250 : 200);
  g.fillText(String(b.home), W * 0.25, 350);
  g.fillText(String(b.away), W * 0.75, 350);
  // clock box
  g.fillStyle = "#000"; g.fillRect(cx - 120, 455, 240, 100);
  g.fillStyle = "#ffcf4a"; g.font = font(82); g.fillText(b.clock, cx, 508);
  g.fillStyle = "#9fe7ff"; g.font = font(58); g.fillText(b.q, cx, 300);
  // a home-score flash (the dunk): bright frame around the home half
  if (b.flash) { g.strokeStyle = `rgba(255,214,90,${b.flash})`; g.lineWidth = 26; g.strokeRect(13, 13, W / 2 - 26, H - 26); }
  ledGrid(g, W, H, 6);
  return tex(c, true);
});
/** the end-wall board: badges + names + scores in one long strip (3:1) */
export const endBoard = (b: Board) => memo(`inv-arena:end:${b.home}:${b.away}:${b.clock}:${b.q}`, () => {
  const W = 1536, H = 384, c = canvas(W, H), g = c.getContext("2d")!;
  g.fillStyle = "#070b16"; g.fillRect(0, 0, W, H);
  for (const [team, x0] of [["home", 0], ["away", W - 620]] as ["home" | "away", number][]) {
    const T = TEAM[team];
    g.fillStyle = T.main; g.fillRect(x0 + 20, 40, 600, 304);
    badge(g, x0 + 130, 192, 92, team);
    g.fillStyle = T.second; g.font = font(78); g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(T.name, x0 + 240, 120);
    g.fillStyle = "#fff7e0"; g.font = font(150); g.fillText(String(team === "home" ? b.home : b.away), x0 + 250, 255);
  }
  g.textAlign = "center"; g.fillStyle = "#9fe7ff"; g.font = font(70); g.fillText(b.q, W / 2, 130);
  g.fillStyle = "#ffcf4a"; g.font = font(110); g.fillText(b.clock, W / 2, 255);
  ledGrid(g, W, H, 6);
  return tex(c, true);
});
/** the shot clock on top of a backboard */
export const shotClockTex = (n: string) => memo(`inv-arena:shot:${n}`, () => {
  const c = canvas(256, 128), g = c.getContext("2d")!;
  g.fillStyle = "#050505"; g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#ff3b2a"; g.font = font(100); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(n, 128, 68);
  ledGrid(g, 256, 128, 5, 0.25);
  return tex(c, true, false);
});

// ---------------------------------------------------------------- ribbons, suites, banners
/** LED ribbon: chevrons and stripes in both teams' colours, no letters (repeats along u) */
export const ribbonTex = () => memo("inv-arena:ribbon", () => {
  const W = 1024, H = 64, c = canvas(W, H), g = c.getContext("2d")!;
  g.fillStyle = "#0b1020"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 16; i++) {
    const x = i * 64, col = i % 4 === 0 ? TEAM.home.second : i % 2 ? TEAM.home.main : "#fff2d4";
    g.fillStyle = col;
    g.beginPath(); g.moveTo(x, 6); g.lineTo(x + 30, 6); g.lineTo(x + 52, 32); g.lineTo(x + 30, 58); g.lineTo(x, 58); g.lineTo(x + 22, 32); g.closePath(); g.fill();
  }
  g.fillStyle = TEAM.away.main; g.fillRect(0, 0, W, 4); g.fillRect(0, H - 4, W, 4);
  ledGrid(g, W, H, 4, 0.3);
  const t = tex(c, true);
  t.wrapS = THREE.RepeatWrapping;
  return t;
});
/** suite windows: warm interiors with mullions and a few silhouettes (repeats along u) */
export const suiteTex = () => memo("inv-arena:suite", () => {
  const W = 512, H = 128, c = canvas(W, H), g = c.getContext("2d")!;
  g.fillStyle = "#1a1410"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 4; i++) {
    const x = i * 128 + 8, grd = g.createLinearGradient(0, 10, 0, H - 10);
    grd.addColorStop(0, "#ffd9a0"); grd.addColorStop(1, "#b87a46");
    g.fillStyle = grd; g.fillRect(x, 12, 112, H - 24);
    g.fillStyle = "rgba(40,24,16,0.85)";
    for (let k = 0; k < 3; k++) { const px = x + 14 + k * 34 + ((i * 13 + k * 7) % 11); g.beginPath(); g.arc(px, 60, 9, 0, Math.PI * 2); g.fill(); g.fillRect(px - 12, 70, 24, 50); }
  }
  const t = tex(c, true);
  t.wrapS = THREE.RepeatWrapping;
  return t;
});
/** a rafter banner: team colour, cream border, a big star and two stripes (no letters) */
export const bannerTex = (team: "home" | "away", i: number) => memo(`inv-arena:banner:${team}:${i}`, () => {
  const W = 256, H = 512, c = canvas(W, H), g = c.getContext("2d")!;
  const T = TEAM[team];
  g.fillStyle = T.main; g.fillRect(0, 0, W, H);
  g.strokeStyle = T.second; g.lineWidth = 14; g.strokeRect(12, 12, W - 24, H - 24);
  g.fillStyle = T.second;
  g.beginPath();
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 34 : 82; g.lineTo(128 + Math.cos(a) * r, 170 + Math.sin(a) * r); }
  g.closePath(); g.fill();
  for (let k = 0; k <= (i % 3); k++) g.fillRect(48, 300 + k * 44, 160, 22);
  // the pointed bottom
  g.fillStyle = "#000"; g.globalCompositeOperation = "destination-out";
  g.beginPath(); g.moveTo(0, H); g.lineTo(W / 2, H - 70); g.lineTo(W, H); g.closePath(); g.fill();
  g.globalCompositeOperation = "source-over";
  return tex(c, true);
});
/** front-wall ad panels: abstract team graphics (no brands, no letters) */
export const panelTex = () => memo("inv-arena:panel", () => {
  const W = 1024, H = 64, c = canvas(W, H), g = c.getContext("2d")!;
  const grd = g.createLinearGradient(0, 0, W, 0);
  grd.addColorStop(0, TEAM.home.main); grd.addColorStop(0.5, TEAM.home.second); grd.addColorStop(1, TEAM.home.main);
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.fillStyle = TEAM.apron;
  for (let i = 0; i < 8; i++) { const x = i * 128; g.beginPath(); g.moveTo(x + 20, H); g.lineTo(x + 64, 8); g.lineTo(x + 108, H); g.closePath(); g.fill(); }
  ledGrid(g, W, H, 4, 0.25);
  const t = tex(c, true);
  t.wrapS = THREE.RepeatWrapping;
  return t;
});

// ---------------------------------------------------------------- the ticket app (phone screen, 9:19.5)
export type AppState = { total: number; reveal: number };   // reveal 0..1: the order total pops in
/** a made-up ticket app: seat map with two highlighted courtside seats and ONE big total (no brand names) */
export const ticketApp = (s: AppState) => {
  const q = Math.round(s.reveal * 8) / 8;
  return memo(`inv-arena:app:${s.total}:${q}`, () => {
    const W = 540, H = 1170, c = canvas(W, H), g = c.getContext("2d")!;
    g.fillStyle = "#0e1320"; g.fillRect(0, 0, W, H);
    // status bar
    g.fillStyle = "#e9edf5"; g.font = font(30, 700); g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("9:41", 36, 40);
    g.fillRect(W - 92, 30, 50, 22); g.fillRect(W - 40, 36, 5, 10);
    // seat map: the court and the rows around it
    const mx = 50, my = 96, mw = W - 100, mh = 330;
    g.fillStyle = "#1b2336"; g.beginPath(); g.roundRect(mx, my, mw, mh, 28); g.fill();
    g.fillStyle = "#d9a56a"; g.fillRect(mx + 120, my + 100, mw - 240, mh - 200);
    g.strokeStyle = "#fff6e6"; g.lineWidth = 3; g.strokeRect(mx + 120, my + 100, mw - 240, mh - 200);
    g.beginPath(); g.moveTo(W / 2, my + 100); g.lineTo(W / 2, my + mh - 100); g.stroke();
    g.fillStyle = "#3a4660";
    for (let r = 0; r < 4; r++) for (let k = 0; k < 13; k++) {
      const x = mx + 60 + k * ((mw - 120) / 12), y = my + mh - 78 + r * 18;
      g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x, my + 78 - r * 18, 6, 0, Math.PI * 2); g.fill();
    }
    // the two seats (courtside, front row) glowing
    for (const k of [6, 7]) {
      const x = mx + 60 + k * ((mw - 120) / 12) - 18, y = my + mh - 78;
      g.fillStyle = "#ffcf4a"; g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(255,207,74,0.45)"; g.lineWidth = 8; g.beginPath(); g.arc(x, y, 22, 0, Math.PI * 2); g.stroke();
    }
    // the total card: one big number
    const cy = 456;   // high on the screen: the hands hold the bottom
    g.fillStyle = "#171f33"; g.beginPath(); g.roundRect(36, cy, W - 72, 300, 34); g.fill();
    g.fillStyle = "#8f9bb5"; g.font = font(34, 700); g.textAlign = "center"; g.fillText("TOTAL", W / 2, cy + 64);
    const k = Math.min(1, q * 1.15), pop = q < 1 ? 0.7 + 0.3 * k : 1;
    g.save(); g.globalAlpha = Math.min(1, q * 2); g.translate(W / 2, cy + 178); g.scale(pop, pop);
    g.fillStyle = "#ffffff"; g.font = font(100, 900); g.fillText("$" + s.total.toLocaleString("en-US"), 0, 0);
    g.restore();
    // the pay button (a shape, no words)
    g.fillStyle = "#2fbf71"; g.beginPath(); g.roundRect(70, 1020, W - 140, 96, 48); g.fill();
    g.strokeStyle = "#ffffff"; g.lineWidth = 9; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(W / 2 - 34, 1068); g.lineTo(W / 2 - 8, 1092); g.lineTo(W / 2 + 38, 1044); g.stroke();
    return tex(c, true);
  });
};

// ---------------------------------------------------------------- crowd face (tinted by the skin colour)
/** a small retro face on white (eyes, brows, wedge-nose shadow, mouth); u/v planar from the front of the head */
export const crowdFace = () => memo("inv-arena:face", () => {
  const S = 128, c = canvas(S, S), g = c.getContext("2d")!;
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, S, S);
  g.fillStyle = "#2b1e18";
  g.beginPath(); g.ellipse(46, 60, 6.5, 8, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(82, 60, 6.5, 8, 0, 0, Math.PI * 2); g.fill();
  g.fillRect(36, 44, 20, 4); g.fillRect(72, 44, 20, 4);
  g.fillStyle = "rgba(120,60,40,0.55)"; g.beginPath(); g.moveTo(64, 62); g.lineTo(58, 82); g.lineTo(68, 82); g.closePath(); g.fill();
  g.strokeStyle = "#5a2a1e"; g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.arc(64, 88, 12, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  g.fillStyle = "rgba(230,110,90,0.35)"; g.beginPath(); g.arc(36, 80, 8, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(92, 80, 8, 0, Math.PI * 2); g.fill();
  return tex(c, true);
});
