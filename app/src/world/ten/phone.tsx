// What If 04 "Ten Million" (agent C): HIS PHONE in shot 6. A plain slab phone in a dark navy case (camera bump, no logo,
// no brand) with our own screens (no real app):
//   "photo"  a photo of banded cash stacks on a motel bedspread in a viewer, a round blue POST button (an up-arrow icon)
//            that lights up while his finger hovers over it (`press` 0..1)
//   "post"   a generic photo app (no real logo, no brand, no app name): a NEW POST preview - "you" + avatar, a vertical
//            photo of the red coupe from the showroom with "NEW RIDE!!", heart / comment / share icons, "0 likes", a big
//            gradient POST pill and under it a grey DELETE pill with a trash icon (his thumb comes from below, so the
//            buttons sit high); `press` lights POST up, `trash` turns DELETE red
//   "deleted" the same screen dimmed, a big "POST DELETED" card with a trash icon over it
//   "dark"   the screen off (in the pocket)
//   "call"   an incoming call: a warm blurred backdrop, a round avatar, "MOM", red / green answer buttons (the green one pulses)
//   "talk"   the call running: "MOM" and a small timer
// Units: metres. In phone space the screen faces +z, the long side is +y. `phoneOnHand` places it in a hand.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NOINK } from "../../engine/ink";
import { canvasTexture } from "../../engine/texcache";
import { youMats } from "../../cast/You";
import type { YouProps } from "../../cast/You";
import { memo } from "../util";
import { SANS, useTownFonts, V3 } from "./townKit";

export const PHONE = { w: 0.071, h: 0.15, d: 0.0085, scrW: 0.0655, scrH: 0.1425 };
export type PhoneScreen = "photo" | "post" | "deleted" | "dark" | "call" | "talk";
export type PhoneUI = { screen: PhoneScreen; press?: number; trash?: number; gone?: number; pulse?: number; secs?: number; bright?: number };

const W = 540, H = Math.round((W * PHONE.scrH) / PHONE.scrW);   // 540 x 1175
/** the cash photo (drawn once): stacks of bills fanned on a patterned bedspread, seen from above */
const drawCashPhoto = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = "#7a3f36"; g.fillRect(x, y, w, h);
  for (let i = -10; i < 30; i++) { g.strokeStyle = i % 2 ? "rgba(214,160,92,0.35)" : "rgba(40,20,16,0.25)"; g.lineWidth = 9; g.beginPath(); g.moveTo(x + i * 40, y); g.lineTo(x + i * 40 - h * 0.6, y + h); g.stroke(); }
  let s = 11; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let k = 0; k < 26; k++) {
    const cx = x + w * (0.1 + 0.8 * r()), cy = y + h * (0.12 + 0.76 * r()), a = (r() - 0.5) * 1.4, bw = w * 0.34, bh = bw * 0.43;
    g.save(); g.translate(cx, cy); g.rotate(a);
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(-bw / 2 + 6, -bh / 2 + 8, bw, bh);
    g.fillStyle = "#cbd6b6"; g.fillRect(-bw / 2, -bh / 2, bw, bh);
    g.strokeStyle = "#4b6a4a"; g.lineWidth = 5; g.strokeRect(-bw / 2 + 6, -bh / 2 + 6, bw - 12, bh - 12);
    g.fillStyle = "#9db08e"; g.beginPath(); g.ellipse(0, 0, bh * 0.3, bh * 0.36, 0, 0, 7); g.fill();
    g.fillStyle = "#d9b44a"; g.fillRect(-bw * 0.08, -bh / 2 - 2, bw * 0.16, bh + 4);
    g.restore();
  }
  // a little vignette, like a flash photo
  const v = g.createRadialGradient(x + w / 2, y + h / 2, h * 0.2, x + w / 2, y + h / 2, h * 0.75);
  v.addColorStop(0, "rgba(255,240,210,0.12)"); v.addColorStop(1, "rgba(0,0,0,0.45)");
  g.fillStyle = v; g.fillRect(x, y, w, h);
  g.restore();
};
const arrowUp = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number) => {
  g.strokeStyle = "#ffffff"; g.lineWidth = s * 0.16; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); g.moveTo(cx, cy + s * 0.42); g.lineTo(cx, cy - s * 0.38); g.stroke();
  g.beginPath(); g.moveTo(cx - s * 0.32, cy - s * 0.08); g.lineTo(cx, cy - s * 0.4); g.lineTo(cx + s * 0.32, cy - s * 0.08); g.stroke();
};
const handset = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number, rot: number) => {
  g.save(); g.translate(cx, cy); g.rotate(rot);
  g.fillStyle = "#ffffff"; g.beginPath();
  g.moveTo(-s * 0.5, -s * 0.1); g.quadraticCurveTo(0, -s * 0.42, s * 0.5, -s * 0.1); g.lineTo(s * 0.42, s * 0.14); g.lineTo(s * 0.2, s * 0.06);
  g.lineTo(s * 0.18, -s * 0.06); g.quadraticCurveTo(0, -s * 0.14, -s * 0.18, -s * 0.06); g.lineTo(-s * 0.2, s * 0.06); g.lineTo(-s * 0.42, s * 0.14); g.closePath(); g.fill();
  g.restore();
};
/** where the POST button sits on the screen (0..1 of the screen, from the top-left) - legacy "photo" screen */
export const POST_BTN = { u: 0.5, v: 0.86 };
/** the "post" screen: the POST pill and the trash button (0..1 of the screen, from the top-left) */
export const POST_PILL = { u: 0.42, v: 0.77, w: 0.66, h: 0.095 };
export const TRASH_BTN = { u: 0.4, v: 0.892, w: 0.56, h: 0.07 };
/** the red coupe in the showroom, as a phone photo (front 3/4, low wedge, dark rims; no badge, no text) */
const drawCarPhoto = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const wall = g.createLinearGradient(0, y, 0, y + h * 0.62);
  wall.addColorStop(0, "#2c3442"); wall.addColorStop(1, "#5a6372");
  g.fillStyle = wall; g.fillRect(x, y, w, h * 0.62);
  g.fillStyle = "#b5221c"; g.fillRect(x, y + h * 0.34, w, h * 0.05);                      // the red band on the wall
  for (const k of [0.2, 0.5, 0.8]) {
    const sp = g.createRadialGradient(x + w * k, y + h * 0.04, 2, x + w * k, y + h * 0.3, h * 0.42); sp.addColorStop(0, "rgba(255,244,214,0.55)"); sp.addColorStop(1, "rgba(255,244,214,0)");
    g.fillStyle = sp; g.fillRect(x, y, w, h * 0.62);
    g.fillStyle = "#fffbe8"; g.beginPath(); g.ellipse(x + w * k, y + h * 0.04, w * 0.07, h * 0.014, 0, 0, 7); g.fill();
  }
  const fl = g.createLinearGradient(0, y + h * 0.62, 0, y + h);
  fl.addColorStop(0, "#8a9098"); fl.addColorStop(1, "#4e545c");
  g.fillStyle = fl; g.fillRect(x, y + h * 0.62, w, h * 0.38);
  // the car (centre-left, nose toward the lower right)
  const X = (u: number) => x + w * u, Y = (v: number) => y + h * v;
  g.fillStyle = "rgba(0,0,0,0.28)"; g.beginPath(); g.ellipse(X(0.52), Y(0.8), w * 0.46, h * 0.05, 0, 0, 7); g.fill();
  g.fillStyle = "#c4151b";
  g.beginPath(); g.moveTo(X(0.06), Y(0.6)); g.lineTo(X(0.1), Y(0.52)); g.lineTo(X(0.36), Y(0.47)); g.lineTo(X(0.62), Y(0.5));
  g.lineTo(X(0.92), Y(0.6)); g.lineTo(X(0.97), Y(0.68)); g.lineTo(X(0.94), Y(0.76)); g.lineTo(X(0.08), Y(0.74)); g.closePath(); g.fill();
  g.fillStyle = "#e0353a"; g.beginPath(); g.moveTo(X(0.1), Y(0.53)); g.lineTo(X(0.62), Y(0.51)); g.lineTo(X(0.92), Y(0.61)); g.lineTo(X(0.5), Y(0.6)); g.closePath(); g.fill();
  g.fillStyle = "#16191d";                                                                    // cabin glass
  g.beginPath(); g.moveTo(X(0.24), Y(0.49)); g.lineTo(X(0.36), Y(0.4)); g.lineTo(X(0.52), Y(0.4)); g.lineTo(X(0.66), Y(0.51)); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.moveTo(X(0.38), Y(0.415)); g.lineTo(X(0.46), Y(0.415)); g.lineTo(X(0.4), Y(0.47)); g.lineTo(X(0.33), Y(0.47)); g.closePath(); g.fill();
  g.fillStyle = "#1b1c1e"; g.fillRect(X(0.4), Y(0.62), w * 0.2, h * 0.03);                  // side intake
  g.fillStyle = "#f4f6f8"; g.beginPath(); g.moveTo(X(0.84), Y(0.6)); g.lineTo(X(0.95), Y(0.645)); g.lineTo(X(0.94), Y(0.66)); g.lineTo(X(0.83), Y(0.62)); g.closePath(); g.fill();
  for (const [u, r] of [[0.24, 0.085], [0.78, 0.095]] as [number, number][]) {
    g.fillStyle = "#111213"; g.beginPath(); g.arc(X(u), Y(0.74), w * r, 0, 7); g.fill();
    g.fillStyle = "#3a3d41"; g.beginPath(); g.arc(X(u), Y(0.74), w * r * 0.62, 0, 7); g.fill();
    g.strokeStyle = "#16181a"; g.lineWidth = 4;
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; g.beginPath(); g.moveTo(X(u), Y(0.74)); g.lineTo(X(u) + Math.cos(a) * w * r * 0.6, Y(0.74) + Math.sin(a) * w * r * 0.6); g.stroke(); }
  }
  // the caption sticker
  g.fillStyle = "rgba(0,0,0,0.55)"; g.beginPath(); g.roundRect(X(0.08), Y(0.86), w * 0.84, h * 0.1, 18); g.fill();
  g.fillStyle = "#ffffff"; g.font = `900 52px ${SANS}, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("NEW RIDE!!", X(0.5), Y(0.912));
  g.restore();
};
const heart = (g: CanvasRenderingContext2D, hx: number, hy: number, s: number) => {
  g.beginPath(); g.moveTo(hx, hy + s * 0.62); g.bezierCurveTo(hx - s * 1.1, hy - s * 0.15, hx - s * 0.5, hy - s * 0.95, hx, hy - s * 0.32);
  g.bezierCurveTo(hx + s * 0.5, hy - s * 0.95, hx + s * 1.1, hy - s * 0.15, hx, hy + s * 0.62); g.stroke();
};
const trashIcon = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number, col: string) => {
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = s * 0.12; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); g.moveTo(cx - s * 0.5, cy - s * 0.38); g.lineTo(cx + s * 0.5, cy - s * 0.38); g.stroke();
  g.beginPath(); g.moveTo(cx - s * 0.16, cy - s * 0.4); g.lineTo(cx - s * 0.12, cy - s * 0.55); g.lineTo(cx + s * 0.12, cy - s * 0.55); g.lineTo(cx + s * 0.16, cy - s * 0.4); g.stroke();
  g.beginPath(); g.moveTo(cx - s * 0.38, cy - s * 0.28); g.lineTo(cx - s * 0.3, cy + s * 0.55); g.lineTo(cx + s * 0.3, cy + s * 0.55); g.lineTo(cx + s * 0.38, cy - s * 0.28); g.closePath(); g.stroke();
  for (const dx of [-0.13, 0.13]) { g.beginPath(); g.moveTo(cx + s * dx, cy - s * 0.12); g.lineTo(cx + s * dx * 0.9, cy + s * 0.38); g.stroke(); }
};
/** the generic photo app: a new post ready to go */
function drawPost(g: CanvasRenderingContext2D, press: number, trash: number, gone: number, status: (dark: boolean) => void) {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H);
  status(false);
  // header: avatar + "you", "now"
  const av = g.createLinearGradient(60, 100, 120, 160); av.addColorStop(0, "#f7b733"); av.addColorStop(1, "#fc4a1a");
  g.fillStyle = av; g.beginPath(); g.arc(78, 140, 34, 0, 7); g.fill();
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(78, 140, 27, 0, 7); g.fill();
  g.fillStyle = "#e8c0a0"; g.beginPath(); g.arc(78, 140, 23, 0, 7); g.fill();
  g.fillStyle = "#2a2f45"; g.beginPath(); g.arc(78, 130, 21, Math.PI, 0); g.fill();
  g.fillStyle = "#111111"; g.textAlign = "left"; g.textBaseline = "middle"; g.font = `800 38px ${SANS}, sans-serif`; g.fillText("you", 128, 132);
  g.fillStyle = "#8a8a8a"; g.font = `500 26px ${SANS}, sans-serif`; g.fillText("just now", 128, 166);
  for (let i = 0; i < 3; i++) { g.fillStyle = "#222222"; g.beginPath(); g.arc(W - 80 + i * 18, 140, 5, 0, 7); g.fill(); }
  // the photo (a little wider than tall: the buttons have to sit high, his thumb comes from below)
  const py = 196, ph = 560;
  drawCarPhoto(g, 0, py, W, ph);
  // icons + likes
  const iy = py + ph + 46;
  g.strokeStyle = "#111111"; g.lineWidth = 6; g.lineCap = "round"; g.lineJoin = "round";
  heart(g, 60, iy, 30);
  g.beginPath(); g.ellipse(150, iy - 2, 30, 26, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(132, iy + 18); g.lineTo(124, iy + 34); g.lineTo(144, iy + 24); g.stroke();
  g.beginPath(); g.moveTo(212, iy - 26); g.lineTo(270, iy - 26); g.lineTo(240, iy + 30); g.lineTo(234, iy); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(234, iy); g.lineTo(270, iy - 26); g.stroke();
  g.fillStyle = "#111111"; g.font = `800 34px ${SANS}, sans-serif`; g.textAlign = "right"; g.fillText("0 likes", W - 36, iy);
  // the POST pill
  const pw = POST_PILL.w * W * (1 + 0.05 * press), ph2 = POST_PILL.h * H * (1 + 0.05 * press), px = POST_PILL.u * W - pw / 2, pyy = POST_PILL.v * H - ph2 / 2;
  if (press > 0) { g.fillStyle = `rgba(252,74,140,${0.3 * press})`; g.beginPath(); g.roundRect(px - 18 * press, pyy - 18 * press, pw + 36 * press, ph2 + 36 * press, ph2 / 2 + 18 * press); g.fill(); }
  const pg = g.createLinearGradient(px, 0, px + pw, 0);
  pg.addColorStop(0, press > 0.5 ? "#ff6a8e" : "#f0457a"); pg.addColorStop(1, press > 0.5 ? "#ffb347" : "#f7893b");
  g.fillStyle = pg; g.beginPath(); g.roundRect(px, pyy, pw, ph2, ph2 / 2); g.fill();
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.font = `900 ${Math.round(70 * (1 + 0.05 * press))}px ${SANS}, sans-serif`; g.fillText("POST", POST_PILL.u * W, POST_PILL.v * H + 3);
  // the DELETE pill (grey; red while his thumb is on it)
  const tw = TRASH_BTN.w * W, th = TRASH_BTN.h * H, tx = TRASH_BTN.u * W - tw / 2, ty = TRASH_BTN.v * H - th / 2;
  g.fillStyle = trash > 0.5 ? "#e0453a" : "#ececef"; g.beginPath(); g.roundRect(tx, ty, tw, th, th / 2); g.fill();
  const tc = trash > 0.5 ? "#ffffff" : "#4a4f56";
  trashIcon(g, tx + 62, ty + th / 2, 46, tc);
  g.fillStyle = tc; g.font = `800 40px ${SANS}, sans-serif`; g.textAlign = "center"; g.fillText("DELETE", tx + tw / 2 + 26, ty + th / 2 + 2);
  if (gone <= 0) return;
  // deleted: the screen dims, a dark card "POST DELETED" with a trash icon grows in (gone 0..1 over a few frames)
  g.fillStyle = `rgba(20,20,24,${0.62 * gone})`; g.fillRect(0, 0, W, H);
  const cy = H * 0.47, k = 0.8 + 0.2 * gone;
  g.save(); g.globalAlpha = Math.min(1, gone * 1.5); g.translate(W / 2, cy); g.scale(k, k); g.translate(-W / 2, -cy);
  g.fillStyle = "#1d1f24"; g.beginPath(); g.roundRect(46, cy - 190, W - 92, 380, 44); g.fill();
  g.fillStyle = "#e0453a"; g.beginPath(); g.arc(W / 2, cy - 62, 78, 0, 7); g.fill();
  trashIcon(g, W / 2, cy - 62, 78, "#ffffff");
  g.fillStyle = "#ffffff"; g.font = `900 58px ${SANS}, sans-serif`; g.textAlign = "center"; g.fillText("POST", W / 2, cy + 68);
  g.fillText("DELETED", W / 2, cy + 130);
  g.restore();
}
function drawScreen(g: CanvasRenderingContext2D, ui: Required<Pick<PhoneUI, "screen" | "press" | "trash" | "gone" | "pulse" | "secs">>) {
  const status = (dark: boolean) => {
    g.fillStyle = dark ? "#ffffff" : "#1a1a1a"; g.font = `700 32px ${SANS}, sans-serif`; g.textAlign = "left"; g.textBaseline = "middle";
    g.fillText("10:24", 36, 44);
    const bx = W - 36 - 50;
    g.strokeStyle = g.fillStyle; g.lineWidth = 3; g.beginPath(); g.roundRect(bx, 32, 46, 24, 6); g.stroke(); g.fillRect(bx + 47, 39, 4, 10); g.fillRect(bx + 4, 36, 34, 16);
    for (let i = 0; i < 4; i++) { const h = 10 + i * 6; g.beginPath(); g.roundRect(bx - 70 + i * 13, 56 - h, 9, h, 2); g.fill(); }
  };
  if (ui.screen === "dark") { g.fillStyle = "#050607"; g.fillRect(0, 0, W, H); return; }
  if (ui.screen === "post" || ui.screen === "deleted") { drawPost(g, ui.press, ui.trash, ui.screen === "deleted" ? ui.gone : 0, status); return; }
  if (ui.screen === "photo") {
    g.fillStyle = "#0c0d10"; g.fillRect(0, 0, W, H);
    status(true);
    // top bar: back chevron, a round avatar, dots
    g.strokeStyle = "#ffffff"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(58, 112); g.lineTo(40, 132); g.lineTo(58, 152); g.stroke();
    g.fillStyle = "#e2704f"; g.beginPath(); g.arc(112, 132, 26, 0, 7); g.fill();
    for (let i = 0; i < 3; i++) { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(W - 60 + i * 0 , 112 + i * 20, 5, 0, 7); g.fill(); }
    drawCashPhoto(g, 0, 190, W, Math.round(W * 1.25));
    // the action row: heart, comment, and the big POST button
    const by = POST_BTN.v * H, bx = POST_BTN.u * W, p = ui.press;
    g.strokeStyle = "#ffffff"; g.lineWidth = 6;
    g.beginPath(); const hx = 80, hy = by; g.moveTo(hx, hy + 22); g.bezierCurveTo(hx - 40, hy - 6, hx - 18, hy - 34, hx, hy - 12); g.bezierCurveTo(hx + 18, hy - 34, hx + 40, hy - 6, hx, hy + 22); g.stroke();
    g.beginPath(); g.ellipse(W - 80, by - 4, 30, 24, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(W - 96, by + 16); g.lineTo(W - 104, by + 32); g.lineTo(W - 84, by + 20); g.stroke();
    const R = 64 * (1 + 0.1 * p);
    if (p > 0) { g.fillStyle = `rgba(80,160,255,${0.35 * p})`; g.beginPath(); g.arc(bx, by, R + 26 * p, 0, 7); g.fill(); }
    g.fillStyle = p > 0.5 ? "#5aa8ff" : "#2f7fe0"; g.beginPath(); g.arc(bx, by, R, 0, 7); g.fill();
    arrowUp(g, bx, by, R * 1.05);
    return;
  }
  // call / talk
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#3a4a6a"); gr.addColorStop(0.55, "#7a5a6a"); gr.addColorStop(1, "#c98a6a");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  status(true);
  g.fillStyle = "rgba(255,255,255,0.22)"; g.beginPath(); g.arc(W / 2, 330, 96, 0, 7); g.fill();
  g.fillStyle = "rgba(255,255,255,0.85)"; g.beginPath(); g.arc(W / 2, 306, 36, 0, 7); g.fill();
  g.beginPath(); g.ellipse(W / 2, 392, 62, 40, 0, Math.PI, 0); g.fill();
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `800 112px ${SANS}, sans-serif`; g.fillText("MOM", W / 2, 520);
  if (ui.screen === "call") {
    g.font = `500 34px ${SANS}, sans-serif`; g.fillStyle = "rgba(255,255,255,0.8)"; g.fillText("mobile", W / 2, 600);
    const y = H - 210, pulse = ui.pulse;
    g.fillStyle = `rgba(80,220,120,${0.35 * (1 - pulse)})`; g.beginPath(); g.arc(W - 140, y, 66 + 40 * pulse, 0, 7); g.fill();
    g.fillStyle = "#e0453a"; g.beginPath(); g.arc(140, y, 66, 0, 7); g.fill(); handset(g, 140, y, 72, Math.PI * 0.75);
    g.fillStyle = "#3cc46a"; g.beginPath(); g.arc(W - 140, y, 66, 0, 7); g.fill(); handset(g, W - 140, y, 72, 0);
  } else {
    const s = Math.max(0, Math.floor(ui.secs));
    g.font = `500 40px ${SANS}, sans-serif`; g.fillStyle = "rgba(255,255,255,0.85)"; g.fillText(`0:${String(s).padStart(2, "0")}`, W / 2, 604);
    g.fillStyle = "#e0453a"; g.beginPath(); g.arc(W / 2, H - 210, 66, 0, 7); g.fill(); handset(g, W / 2, H - 210, 72, Math.PI * 0.75);
  }
}

const geo = () => memo("ten:phone:geo", () => ({
  body: new RoundedBoxGeometry(PHONE.w, PHONE.h, PHONE.d, 4, 0.008),
  screen: new THREE.PlaneGeometry(PHONE.scrW, PHONE.scrH),
  bump: new RoundedBoxGeometry(0.026, 0.04, 0.003, 3, 0.006),
  lens: new THREE.CylinderGeometry(0.0055, 0.0055, 0.0025, 20).rotateX(Math.PI / 2),
}));

/** the phone with its live screen (phone space; place it with `matrix`) */
export const Phone: React.FC<{ matrix: THREE.Matrix4; ui: PhoneUI; frame: number }> = ({ matrix, ui, frame }) => {
  const font = useTownFonts();
  const G = geo();
  const mats = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({ color: "#26344a", roughness: 0.55, metalness: 0.05 }),
    rim: new THREE.MeshStandardMaterial({ color: "#14171a", roughness: 0.35, metalness: 0.5 }),
    screen: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    lens: new THREE.MeshStandardMaterial({ color: "#0b0c0e", roughness: 0.1, metalness: 0.6 }),
    glass: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.05, depthWrite: false }),
  }), []);
  const q = { screen: ui.screen, press: Math.round((ui.press ?? 0) * 8) / 8, trash: Math.round((ui.trash ?? 0) * 8) / 8, gone: Math.round((ui.gone ?? 1) * 8) / 8, pulse: Math.round((ui.pulse ?? 0) * 8) / 8, secs: Math.floor(ui.secs ?? 0) };
  const key = `ten:phone:${q.screen}:${q.press}:${q.trash}:${q.gone}:${q.pulse}:${q.secs}`;
  const tex = font ? canvasTexture(key, W, H, 1, frame, (g) => drawScreen(g, q)) : null;
  if (mats.screen.map !== tex) { mats.screen.map = tex; mats.screen.needsUpdate = true; }
  mats.screen.color.setScalar(tex ? ui.bright ?? 1.05 : 0.02);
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
/** the phone held in a hand: hand-bone local offset + rotation (radians, XYZ); side -1 = right hand, +1 = left */
export function phoneOnHand(p: Placed, local: V3 = [0.0, -0.1, 0.03], rot: V3 = [0, 0, 0], side: 1 | -1 = -1) {
  const m = side < 0 ? youMats(p).haR : youMats(p).haL;
  return m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...local), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
}
/** world position of a point in phone space */
export const phonePoint = (m: THREE.Matrix4, local: V3 = [0, 0, 0]) => new THREE.Vector3(...local).applyMatrix4(m);
/** the screen point (u, v from the top-left, 0..1) in phone space */
export const screenLocal = (u: number, v: number): V3 => [(u - 0.5) * PHONE.scrW, (0.5 - v) * PHONE.scrH, PHONE.d / 2 + 0.001];
