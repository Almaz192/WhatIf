// What If 04 "Ten Million" - motion titles over the 3D picture (owner 2026-12-07, draft 2 notes: "more motion, like
// Generations": big animated text on the key numbers, money animation in the hook, "Two years later" highlighted, the
// final "ten million ... ten dollars" animated, police signal at the arrest). DOM layer above <Shots>, absolute frames.
//   <Slam>        a line of big comic letters (Luckiest Guy) that slams in (scale 1.7 -> 1 with overshoot, 6 f, a 4-frame
//                 nudge of <= 4 px), holds, and leaves (scale + fade, 6 f). Words can pop one by one (`pops`).
//   <Stamp>       a red rubber stamp (outlined box, rotated) that thumps onto the screen (5 f) with ink specks.
//   <BillRain>    generic paper bills (no seals, no portraits) tumble down the frame.
//   <PoliceGlow>  red / blue glow breathing in from the left / right edges, smooth sine (~1.2 Hz), never a strobe.
//   <TenToTen>    the finale: "$10,000,000" in money green; on `drop` the ",000,000" falls off and "$10" turns red.
// Layout: titles live in y 230-560 (below the top UI of Shorts, above faces); captions stay at y ~1470.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";

const FONT = "WiTitle";
let fontP: Promise<void> | null = null;
const loadFont = () => fontP ??= new FontFace(FONT, `url(${staticFile("fonts/LuckiestGuy-Regular.ttf")})`)
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
/** holds the frame until the title font is in */
export const useTitleFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("title font"));
  useEffect(() => { loadFont().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  return ready;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const PAL = {
  money: { fill: "#4fd65a", stroke: "#08240f", ext: "#0f4d1f" },
  yellow: { fill: "#ffd21f", stroke: "#0b1f5c", ext: "#1d3fa8" },    // channel art: yellow letters, blue volume
  white: { fill: "#ffffff", stroke: "#111111", ext: "#3a3a3a" },
  red: { fill: "#ff3b30", stroke: "#3a0503", ext: "#7a0f0a" },
};
type Pal = (typeof PAL)[keyof typeof PAL];
const extrude = (c: string, n = 12) => Array.from({ length: n }, (_, i) => `${i * 0.5 + 0.5}px ${i + 1}px 0 ${c}`).join(", ") + ", 6px 18px 18px rgba(0,0,0,0.55)";
/** scale of a pop starting at f0 (0 before) */
const popK = (t: number) => (t < 0 ? 0 : [0.35, 0.8, 1.14, 1.08, 0.98, 1.0][t] ?? 1);
/** slam: big -> 1 with a small overshoot */
const slamK = (t: number) => (t < 0 ? 0 : [1.75, 1.42, 1.12, 0.96, 1.02, 1.0][t] ?? 1);
/** small impact nudge (px) for 4 frames after a slam */
const nudge = (t: number) => (t >= 0 && t < 4 ? [4, -3, 2, -1][t] : 0);

const letters = (p: Pal, size: number): React.CSSProperties => ({
  fontFamily: FONT, fontSize: size, lineHeight: 1, color: p.fill, WebkitTextStroke: `${Math.round(size / 19)}px ${p.stroke}`,
  paintOrder: "stroke fill", textShadow: extrude(p.ext, Math.round(size / 12.5)), letterSpacing: 3, whiteSpace: "nowrap",
});

export type SlamProps = {
  at: number; until: number; y: number; size?: number; pal?: Pal; rot?: number;
  /** words of the line and the frame each one appears (pop); default: the whole line slams at `at` */
  words?: { text: string; at: number }[]; text?: string; slam?: boolean;
};
export const Slam: React.FC<SlamProps> = ({ at, until, y, size = 140, pal = PAL.yellow, rot = -3, words, text, slam = true }) => {
  const f = useCurrentFrame();
  if (f < at || f >= until + 6) return null;
  const t = f - at;
  const out = interpolate(f, [until, until + 6], [1, 0], clamp);
  const k = (slam ? slamK(t) : popK(t)) * interpolate(f, [until, until + 6], [1, 0.82], clamp);
  const ws = words ?? [{ text: text ?? "", at }];
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: slam ? Math.min(1, (t + 1) / 2) * out : out }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", transform: `translate(${nudge(t)}px, ${nudge(t - 1) * 0.6}px) rotate(${rot}deg) scale(${k})`, transformOrigin: "50% 50%" }}>
        {ws.map((w, i) => (
          <span key={i} style={{ ...letters(pal, size), display: "inline-block", margin: "0 14px", transform: `scale(${words ? popK(f - w.at) : 1})`, transformOrigin: "50% 70%" }}>{w.text}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** deterministic 0..1 noise */
const rnd = (i: number, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

export const Stamp: React.FC<{ at: number; until: number; text: string; x?: number; y: number; rot?: number; size?: number }> = ({ at, until, text, x = 540, y, rot = -9, size = 120 }) => {
  const f = useCurrentFrame();
  if (f < at || f >= until + 6) return null;
  const t = f - at;
  const k = [2.4, 1.7, 1.15, 0.94, 1.02, 1][t] ?? 1;
  const a = Math.min(1, (t + 1) / 2) * interpolate(f, [until, until + 6], [1, 0], clamp);
  const red = "#e0241b";
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: a }}>
      <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) translate(${nudge(t) * 1.5}px, 0) rotate(${rot}deg) scale(${k})` }}>
        <div style={{ fontFamily: FONT, fontSize: size, lineHeight: 1, color: red, padding: "18px 36px 8px", border: `12px solid ${red}`, borderRadius: 18,
          background: "rgba(255,245,235,0.82)", boxShadow: "0 14px 30px rgba(0,0,0,0.45)", letterSpacing: 6, whiteSpace: "nowrap" }}>{text}</div>
        {t >= 2 && t < 12 ? Array.from({ length: 14 }, (_, i) => {   // ink specks flying out on the thump
          const ang = rnd(i, at) * Math.PI * 2, d = 160 + 220 * rnd(i, at + 1) + (t - 2) * 26, s = 8 + 14 * rnd(i, at + 2);
          return <div key={i} style={{ position: "absolute", left: "50%", top: "50%", width: s, height: s, borderRadius: "50%", background: red,
            opacity: interpolate(t, [2, 11], [0.9, 0], clamp), transform: `translate(${Math.cos(ang) * d}px, ${Math.sin(ang) * d * 0.55}px)` }} />;
        }) : null}
      </div>
    </AbsoluteFill>
  );
};

/** one generic bill: green paper, frame line, a "$" medallion - no seals, no faces, no real design */
const Bill: React.FC<{ w: number }> = ({ w }) => (
  <svg width={w} height={w * 0.43} viewBox="0 0 156 67" style={{ display: "block" }}>
    <rect x="1" y="1" width="154" height="65" rx="4" fill="#9fcf86" stroke="#2f5a26" strokeWidth="2" />
    <rect x="7" y="7" width="142" height="53" rx="3" fill="none" stroke="#4d7f3e" strokeWidth="2" />
    <ellipse cx="78" cy="33.5" rx="20" ry="20" fill="#cfe8bd" stroke="#4d7f3e" strokeWidth="2" />
    <text x="78" y="44" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="700" fontSize="30" fill="#2f5a26">$</text>
    <text x="20" y="25" fontFamily="Georgia, serif" fontWeight="700" fontSize="14" fill="#2f5a26">10</text>
    <text x="122" y="56" fontFamily="Georgia, serif" fontWeight="700" fontSize="14" fill="#2f5a26">10</text>
  </svg>
);
export const BillRain: React.FC<{ at: number; until: number; count?: number; seed?: number }> = ({ at, until, count = 22, seed = 1 }) => {
  const f = useCurrentFrame();
  if (f < at || f >= until) return null;
  const fade = interpolate(f, [until - 8, until], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: fade, overflow: "hidden" }}>
      {Array.from({ length: count }, (_, i) => {
        const start = at + Math.floor(rnd(i, seed) * 26), t = f - start;
        if (t < 0) return null;
        const x0 = 40 + rnd(i, seed + 1) * 1000, v = 26 + rnd(i, seed + 2) * 16, w = 120 + rnd(i, seed + 3) * 70;
        const y = -120 + t * v, x = x0 + Math.sin(t * 0.16 + i) * 46;
        const r = rnd(i, seed + 4) * 360 + t * (rnd(i, seed + 5) - 0.5) * 9, flip = Math.cos(t * 0.13 + i * 1.7);
        if (y > 2000) return null;
        return <div key={i} style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(${r}deg) scaleY(${0.35 + 0.65 * Math.abs(flip)})`,
          filter: "drop-shadow(4px 8px 6px rgba(0,0,0,0.35))" }}><Bill w={w} /></div>;
      })}
    </AbsoluteFill>
  );
};

export const PoliceGlow: React.FC<{ at: number; until: number; hz?: number }> = ({ at, until, hz = 1.2 }) => {
  const f = useCurrentFrame();
  if (f < at || f >= until) return null;
  const env = interpolate(f, [at, at + 10, until - 12, until], [0, 1, 1, 0], clamp);
  const ph = ((f - at) / 30) * hz * Math.PI * 2;
  const red = (0.5 + 0.5 * Math.sin(ph)) * env, blue = (0.5 - 0.5 * Math.sin(ph)) * env;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 55% at 0% 45%, rgba(255,40,30,0.85), rgba(255,40,30,0) 70%)", opacity: red * 0.75 }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 55% at 100% 45%, rgba(40,90,255,0.9), rgba(40,90,255,0) 70%)", opacity: blue * 0.75 }} />
    </AbsoluteFill>
  );
};

/** "$10,000,000" in money green; at `drop` the ",000,000" falls off and the "$10" goes red and grows */
export const TenToTen: React.FC<{ at: number; drop: number; until: number; y: number }> = ({ at, drop, until, y }) => {
  const f = useCurrentFrame();
  if (f < at || f >= until) return null;
  const t = f - at, d = f - drop;
  const size = 150;
  const fall = d < 0 ? 0 : d;
  const red = interpolate(d, [0, 6], [0, 1], clamp);
  const grow = d < 0 ? 1 : 1 + 0.38 * interpolate(d, [4, 12], [0, 1], clamp) * ([1, 1, 1, 1, 1.0, 1.08, 1.04][d - 2] ?? 1);
  const shift = interpolate(d, [4, 12], [0, 1], clamp);   // the "$10" slides to the centre once the zeros are gone
  const pal = red < 0.5 ? PAL.money : PAL.red;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", transform: `rotate(-3deg) scale(${slamK(t)})` }}>
        <span style={{ display: "inline-block", transform: `translateX(${shift * 250}px) scale(${grow})`, transformOrigin: "50% 60%" }}>
          <span style={{ ...letters(pal, size) }}>$10</span>
        </span>
        <span style={{ display: "inline-block", transform: `translate(${fall * 3}px, ${fall * fall * 3.2}px) rotate(${fall * 4}deg)`, opacity: interpolate(d, [6, 16], [1, 0], clamp) }}>
          <span style={{ ...letters(PAL.money, size) }}>,000,000</span>
        </span>
      </div>
    </AbsoluteFill>
  );
};
