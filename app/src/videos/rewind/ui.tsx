// What If 14: everything drawn over the picture: the rewind bar (BORN .. NOW), the blue edge of a rewind, the titles, the captions. Absolute frames.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { PAL, Slam, useTitleFont } from "../tenmil/titles";
import { clamp01, even01, lerp } from "../../world/usb/kitB";
import { CUT, REWINDS, TOTAL, W } from "./timeline";
import CAPS from "../../../../videos/14-rewind-life/captions/captions.json";

const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" }).load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
export const useCapFont = () => {
  const [ready, setReady] = useState(false), [handle] = useState(() => delayRender("caption font"));
  useEffect(() => { loadFont().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  return ready;
};

// ---------------------------------------------------------------- where the marker stands: years 0 (BORN) .. 30 (NOW)
type Key = [number, number];
/** [frame, years]; between two keys the marker moves with soft ends; two keys on neighbouring frames = a jump */
const MARK: Key[] = [
  [0, 30], [W.racing, 30], [CUT.s2, 28.6], [CUT.s2 + 4, 28.6], [W.born, 0], [CUT.s3 - 1, 0], [CUT.s3, 30],
  [W.rw3 + 2, 30], [W.rw3 + 14, 29.2], [CUT.s4 - 1, 29.2], [CUT.s4, 30], [W.rw4 + 2, 30], [W.rw4 + 14, 29.2], [CUT.s5 - 1, 29.2], [CUT.s5, 30], [W.rw5 + 2, 30], [CUT.s6 - 8, 28.8], [CUT.s7 - 1, 28.8], [CUT.s7, 30],
  [W.hold + 6, 30], [CUT.s9, 25], [W.long + 6, 0], [CUT.s12, 0], [CUT.s12 + 14, 1.5], [CUT.s12 + 30, 5], [CUT.s13 - 2, 10], [CUT.s18, 10], [W.thirty + 8, 30], [CUT.s23 - 1, 30], [CUT.s23, 10], [CUT.s25 - 1, 10], [CUT.s25, 30],
  [W.rw25 + 4, 30], [CUT.s26 + 20, 17], [CUT.s27 - 8, 10], [TOTAL, 10],
];
export const markAt = (f: number) => { for (let i = 1; i < MARK.length; i++) { const [b, vb] = MARK[i], [a, va] = MARK[i - 1]; if (f < b) return b - a <= 1 ? va : lerp(va, vb, even01(clamp01((f - a) / (b - a)))); } return MARK[MARK.length - 1][1]; };
/** the furthest year that still exists (everything to the right of it is erased) */
const LIVE: Key[] = [[0, 30], [CUT.s9, 25], [W.long + 6, 0], [CUT.s23 - 1, 30], [CUT.s23, 30], [CUT.s26, 30], [CUT.s27 - 6, 10], [TOTAL, 10]];
const liveAt = (f: number) => { if (f >= CUT.s9 && f < CUT.s23) return markAt(f); if (f >= W.racing && f < CUT.s3) return markAt(f); for (let i = 1; i < LIVE.length; i++) { const [b, vb] = LIVE[i], [a, va] = LIVE[i - 1]; if (f < b) return f >= CUT.s23 && f < CUT.s26 ? 30 : lerp(va, vb, clamp01((f - a) / (b - a))); } return 10; };
/** when the thin bar is on screen (hard cuts only, on the shot borders) */
const SHOWN: [number, number][] = [[0, CUT.s6], [CUT.s7, CUT.s10], [CUT.s11, CUT.s13], [CUT.s16, CUT.s19], [CUT.s23, CUT.s28], [CUT.s34, TOTAL]];

const Icon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size * 1.5} height={size} viewBox="0 0 150 100" style={{ display: "block", overflow: "visible" }}>
    {[6, 74].map((x) => <path key={x} d={`M${x} 50 L${x + 62} 8 L${x + 62} 92 Z`} fill="#fff" stroke="#0b3f86" strokeWidth={11} strokeLinejoin="round" style={{ paintOrder: "stroke" }} />)}
  </svg>);
export const RewindBar: React.FC = () => {
  const f = useCurrentFrame();
  if (!SHOWN.some(([a, b]) => f >= a && f < b)) return null;
  const big = f < CUT.s3, L = big ? 90 : 120, R = big ? 990 : 960, y = big ? 1500 : 150, h = big ? 30 : 18, X = (yr: number) => lerp(L, R, yr / 30);
  const m = markAt(f), live = Math.max(m, liveAt(f)), stopHit = f >= CUT.s11 && f < CUT.s12, bump = stopHit ? [0, -9, 5, -3, 0][Math.min(4, Math.max(0, (f - W.noFF) % 20))] ?? 0 : f >= W.born && f < W.born + 4 ? [-10, 6, -3, 1][f - W.born] : 0;
  const red = stopHit && f >= W.noFF, dot = (f >= W.missed && f < CUT.s19) || f >= CUT.s23, dotPop = f >= W.missed && f < W.missed + 5 ? [0.4, 1.5, 1.25, 0.95, 1][f - W.missed] : 1;
  const seven = f >= CUT.s7 && f < CUT.s8, q = seven ? lerp(8, 26, 0.5 + 0.5 * Math.sin((f - CUT.s7) / 6.5)) : 0, qStop = seven && f >= W.to7 ? 10 : q;
  const fin = f >= CUT.s34, nowK = fin ? even01(clamp01((f - (CUT.s34 + 6)) / 16)) : 0, nowX = lerp(X(30), X(10), nowK), end = X(live);
  const lab: React.CSSProperties = { position: "absolute", fontFamily: FAMILY, fontWeight: 900, fontSize: big ? 46 : 34, letterSpacing: 2, color: "#fff", WebkitTextStroke: `${big ? 9 : 7}px #0b1636`, paintOrder: "stroke fill", whiteSpace: "nowrap", transform: "translateX(-50%)" };
  const ly = big ? y + 44 : y + 30, bits = live < 29.9 && !fin ? Array.from({ length: 9 }, (_, i) => i) : [];
  return (
    <AbsoluteFill style={{ pointerEvents: "none", transform: `translateX(${bump}px)` }}>
      <div style={{ position: "absolute", left: L - h * 0.7, top: y - h * 0.7, width: R - L + h * 1.4, height: h * 1.4, borderRadius: h, background: "rgba(8,14,34,.38)", border: `${big ? 4 : 3}px dashed rgba(255,255,255,.34)`, boxSizing: "border-box" }} />
      <div style={{ position: "absolute", left: L - h * 0.7, top: y - h * 0.7, width: Math.max(h * 1.4, end - L + h * 1.4), height: h * 1.4, borderRadius: h, background: "#0b1636", boxShadow: "0 6px 14px rgba(0,0,0,.45)" }} />
      <div style={{ position: "absolute", left: L - h * 0.3, top: y - h * 0.3, width: Math.max(0, X(m) - L + h * 0.3), height: h * 0.6, borderRadius: h, background: red ? "#ff4a3a" : "#ffd21f" }} />
      {live > m + 0.05 ? <div style={{ position: "absolute", left: X(m), top: y - h * 0.3, width: end - X(m) + h * 0.3, height: h * 0.6, borderRadius: h, background: "#8b96b4" }} /> : null}
      {bits.map((i) => { const age = ((f * 1.7 + i * 11) % 34) / 34, moving = Math.abs(markAt(f + 1) - markAt(f)) + Math.abs(liveAt(f + 1) - liveAt(f)) > 0.02; return moving ? <div key={i} style={{ position: "absolute", left: end + 10 + age * 60 + (i % 3) * 9, top: y - h * 0.4 + age * age * 90 - (i % 4) * 8, width: h * 0.42, height: h * 0.42, borderRadius: 3, background: "#ffd21f", opacity: 1 - age, transform: `rotate(${i * 40 + age * 200}deg)` }} /> : null; })}
      {dot ? <div style={{ position: "absolute", left: X(10), top: y, width: h * 1.7, height: h * 1.7, borderRadius: "50%", background: "#ffc400", border: `${big ? 6 : 5}px solid #0b1636`, boxSizing: "border-box", transform: `translate(-50%,-50%) scale(${dotPop})` }} /> : null}
      <div style={{ position: "absolute", left: X(m), top: y, width: big ? 62 : 42, height: big ? 62 : 42, borderRadius: "50%", background: "#fff", border: `${big ? 10 : 7}px solid ${red ? "#c01810" : "#0b1636"}`, boxSizing: "border-box", transform: "translate(-50%,-50%)", boxShadow: "0 5px 12px rgba(0,0,0,.5)" }} />
      {seven ? <div style={{ position: "absolute", left: X(qStop), top: y + 30, transform: "translateX(-50%)", width: 74, height: 74, borderRadius: 20, background: "#ffd21f", border: "6px solid #0b1636", boxSizing: "border-box", textAlign: "center", fontFamily: FAMILY, fontWeight: 900, fontSize: 52, lineHeight: "62px", color: "#0b1636" }}>?</div> : null}
      <div style={{ ...lab, left: X(0) + (big ? 24 : 14), top: ly }}>BORN</div>
      <div style={{ ...lab, left: fin ? nowX : X(30) - (big ? 14 : 8), top: ly, color: fin && nowK > 0.5 ? "#ffd21f" : "#fff", opacity: live < 29.5 && !fin && f >= CUT.s8 ? 0.35 : 1 }}>NOW</div>
    </AbsoluteFill>
  );
};
/** the thin blue edge and the ◄◄ sign while time runs backwards */
export const RewindEdge: React.FC = () => {
  const f = useCurrentFrame(), r = REWINDS.find(([a, b]) => f >= a && f < b);
  if (!r) return null;
  const k = Math.min(1, (f - r[0] + 1) / 4), big = f < CUT.s3;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: k }}>
      <AbsoluteFill style={{ boxShadow: "inset 0 0 90px 26px rgba(40,140,255,.55), inset 0 0 0 10px rgba(110,200,255,.55)" }} />
      <div style={{ position: "absolute", left: big ? 76 : 60, top: big ? 1366 : 250, filter: "drop-shadow(0 6px 10px rgba(0,0,0,.5))" }}><Icon size={big ? 92 : 84} /></div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- captions and titles
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
export const Captions: React.FC = () => {
  const f = useCurrentFrame(), ready = useCapFont();
  if (!ready || f < CUT.s3 || f >= CUT.s34) return null;                 // the hook and the finale have their own big letters
  const g = (CAPS as Groups).groups.find((x) => f >= x.f0 && f < x.f1);
  if (!g) return null;
  const t = f - Math.max(g.f0, CUT.s3), pop = [0.9, 0.98, 1.04, 1.015][t] ?? 1, rise = [5, 2, 0, 0][t] ?? 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1470 - 72 * 0.62 + rise, textAlign: "center", whiteSpace: "nowrap", transform: `scale(${pop})`, fontFamily: FAMILY, fontWeight: 900, fontSize: 72, lineHeight: 1.2, color: "#ffffff", WebkitTextStroke: "10px #000000", paintOrder: "stroke fill", textShadow: SHADOW }}>{g.text}</div>
    </AbsoluteFill>
  );
};
export const Titles: React.FC = () => {
  if (!useTitleFont()) return null;
  return (
    <>
      <Slam at={-8} until={CUT.s3 - 7} y={200} size={74} pal={PAL.white} rot={-3} text="WHAT IF YOU COULD" />
      <Slam at={-8} until={CUT.s3 - 7} y={286} size={196} pal={PAL.yellow} rot={-3} text="REWIND" />
      <Slam at={-8} until={CUT.s3 - 7} y={486} size={138} pal={PAL.white} rot={-3} text="YOUR LIFE?" />
      <Slam at={W.which} until={TOTAL + 9} y={1296} size={128} pal={PAL.white} rot={-2} words={[{ text: "WHICH", at: W.which }]} slam={false} />
      <Slam at={W.mistake} until={TOTAL + 9} y={1424} size={150} pal={PAL.yellow} rot={-2} words={[{ text: "MISTAKE", at: W.mistake }]} slam={false} />
      <Slam at={W.would} until={TOTAL + 9} y={1572} size={104} pal={PAL.white} rot={-2} words={[{ text: "WOULD", at: W.would }, { text: "YOU", at: W.would + 7 }, { text: "KEEP?", at: W.keep }]} slam={false} />
    </>
  );
};
