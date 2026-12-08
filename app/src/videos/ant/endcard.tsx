// End card of What If 01 (owner of this file: the shots45 builder): after the fade to dark on "Subscribe if you think
// you'd make it to sunrise", a soft sunrise glow comes up at the top of the frame and "SUBSCRIBE" pops in, in the
// channel-art style (reference/channel/channel_art.png): yellow comic letters (Luckiest Guy) with a black ink edge and
// a dark-blue 3D extrude toward the lower left. Held to the end of the video. Pure DOM, a function of the frame.
import React from "react";
import { AbsoluteFill } from "remotion";
import { DISPLAY } from "../../engine/fonts";
import { clamp01, ramp } from "./shots45_beats";

/** text-shadow stack: a dark-blue extrude (down-left), inked on its outer edge, plus a soft drop shadow */
const extrude = (depth: number) => {
  const out: string[] = [];
  for (let i = 1; i <= depth; i++) out.push(`${(-0.55 * i).toFixed(1)}px ${(0.85 * i).toFixed(1)}px 0 ${i < depth ? "#1c3a7a" : "#0b1630"}`);
  for (const [x, y] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) out.push(`${(-0.55 * depth + x * 3).toFixed(1)}px ${(0.85 * depth + y * 3).toFixed(1)}px 0 #0a1024`);
  out.push(`${-0.55 * depth - 6}px ${0.85 * depth + 14}px 26px rgba(0,0,0,0.55)`);
  return out.join(", ");
};

/** spring-ish pop: overshoot then settle (0 -> 1) */
const pop = (x: number) => {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return 1 - Math.exp(-6.5 * x) * Math.cos(9.5 * x);
};

export type EndCardProps = { f: number; from: number; sunrise: number; end: number };
export const EndCard: React.FC<EndCardProps> = ({ f, from, sunrise, end }) => {
  const lf = f - from;
  // the glow: a faint warm line at the top right away, swelling toward "sunrise", then breathing slowly
  const glow = 0.25 + 0.75 * ramp(f, from + 4, sunrise + 6);
  const rise = 40 * (1 - ramp(f, from, end));            // the glow centre creeps down into the frame a little
  const breathe = 1 + 0.03 * Math.sin((lf / 30) * 2.1);
  const text = pop(clamp01((lf - 3) / 22));
  const scale = 0.25 + 0.75 * text;
  const tilt = -4 + 1.2 * Math.sin((lf / 30) * 1.7) * ramp(lf, 20, 40);
  const bob = 6 * Math.sin((lf / 30) * 2.4) * ramp(lf, 20, 40);
  const rays = 0.07 * ramp(f, sunrise - 14, sunrise + 24);
  return (
    <AbsoluteFill style={{ background: "#03050d", overflow: "hidden" }}>
      {/* sky: night blue fading up into dawn at the top */}
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(58,46,96,${0.9 * glow}) 0%, rgba(24,26,64,${0.6 * glow}) 22%, rgba(6,9,24,0) 52%)` }} />
      {/* the sun's glow just above the top edge */}
      <AbsoluteFill style={{
        background: `radial-gradient(ellipse 1100px 760px at 50% ${-230 + rise}px, rgba(255,240,200,${0.95 * glow}) 0%, rgba(255,190,112,${0.85 * glow}) 20%, rgba(240,118,98,${0.5 * glow}) 42%, rgba(124,64,128,${0.22 * glow}) 66%, rgba(0,0,0,0) 100%)`,
        transform: `scale(${breathe})`, transformOrigin: "50% 0%",
      }} />
      {/* faint rays */}
      <AbsoluteFill style={{
        background: `repeating-conic-gradient(from 180deg at 50% ${-140 + rise}px, rgba(255,214,150,${rays}) 0deg 4deg, rgba(255,214,150,0) 4deg 13deg)`,
        maskImage: "linear-gradient(180deg, black 0%, transparent 34%)", WebkitMaskImage: "linear-gradient(180deg, black 0%, transparent 34%)",
      }} />
      {/* SUBSCRIBE */}
      <div style={{ position: "absolute", left: 0, top: 600 + bob, width: 1080, textAlign: "center", transform: `scale(${scale}) rotate(${tilt}deg)`, transformOrigin: "50% 50%", opacity: clamp01(text * 3) }}>
        <div style={{ position: "relative", display: "inline-block" }}>
          {/* back: the extrude + ink (a gradient fill clipped to the glyphs would let the shadow show through) */}
          <Word style={{ position: "absolute", left: 0, top: 0, color: "#1c3a7a", textShadow: extrude(22) }} />
          {/* front: yellow comic fill with a lighter top, ink edge */}
          <Word style={{ position: "relative", backgroundImage: "linear-gradient(180deg, #fff27a 0%, #ffd52a 46%, #f5b311 100%)", WebkitBackgroundClip: "text", backgroundClip: "text", WebkitTextFillColor: "transparent", color: "transparent" }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Word: React.FC<{ style: React.CSSProperties }> = ({ style }) => (
  <span style={{
    fontFamily: DISPLAY, fontSize: 176, lineHeight: 1, letterSpacing: 3, display: "inline-block", whiteSpace: "nowrap",
    WebkitTextStroke: "9px #0a0f1e", paintOrder: "stroke fill", padding: "10px 24px 26px", ...style,
  }}>SUBSCRIBE</span>
);
