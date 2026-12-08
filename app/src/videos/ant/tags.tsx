// What If 01 "Ant": the on-screen scale tags for the whole video (owned by shots1). Channel-art lettering: yellow comic
// letters (Luckiest Guy) with a thin dark outline and a dark-blue 3D extrude toward the lower left, slightly tilted;
// they pop in with a bounce, hold ~2 s and pop out, in the top third. Each tag is anchored to a word of the voice.
// Use: <AntTags/> in the global overlay of the video's <Shots> (DOM, on top of the 3D picture).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { DISPLAY } from "../../engine/fonts";
import { T } from "./timeline";

const at = T.at;
export type Tag = { id: string; lines: [string, string]; f0: number; hold?: number; tilt?: number; y?: number };
/** the five tags: [small first line, big second line] */
export const ANT_TAGS: Tag[] = [
  { id: "steps", lines: ["1 m =", "500 STEPS"], f0: at("five#2") - 2, tilt: -3 },
  { id: "street", lines: ["STREET =", "40 MIN"], f0: at("forty") - 2, tilt: 2.5 },
  { id: "people", lines: ["PEOPLE =", "600 m TALL"], f0: at("nobody") - 2, tilt: -2.5 },
  { id: "crater", lines: ["CRATER:", "20 m WIDE"], f0: at("twenty") - 2, tilt: 2.5 },
  { id: "bus", lines: ["CENTIPEDE =", "BUS"], f0: at("long") - 2, tilt: -3 },
];

const YEL_TOP = "#fff27a", YEL = "#ffd21c", YEL_LOW = "#f4a90e";
const BLUE = "#1d3f78", BLUE_DEEP = "#12284f", INK = "#0b1020";
const EXTRUDE = 13;   // px of 3D depth (toward the lower left)

/** one line of 3D comic letters: outline + extrude (back), then the yellow face with its own thin outline */
const Letters: React.FC<{ text: string; size: number }> = ({ text, size }) => {
  const ex = Math.round(EXTRUDE * (size / 130));
  const sh: string[] = [];
  for (let i = 1; i <= ex; i++) sh.push(`${-i}px ${i}px 0 ${i > ex - 2 ? BLUE_DEEP : BLUE}`);
  const out: string[] = [];
  for (let i = 0; i <= ex + 3; i++) out.push(`${-i}px ${i}px 0 ${INK}`);
  const base: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: "100%", textAlign: "center", whiteSpace: "nowrap", fontFamily: DISPLAY, fontSize: size, lineHeight: 1, letterSpacing: size * 0.02 };
  const stroke = Math.max(4, size * 0.07);
  return (
    <div style={{ position: "relative", height: size * 1.02, width: "100%" }}>
      {/* back: dark outline around face + extrude */}
      <div style={{ ...base, color: INK, WebkitTextStroke: `${stroke * 2}px ${INK}`, textShadow: out.join(",") }}>{text}</div>
      {/* the blue extrude */}
      <div style={{ ...base, color: BLUE, textShadow: sh.join(",") }}>{text}</div>
      {/* thin dark line between the face and the extrude */}
      <div style={{ ...base, color: INK, WebkitTextStroke: `${stroke * 0.9}px ${INK}` }}>{text}</div>
      {/* yellow face (top highlight -> warm bottom) */}
      <div style={{ ...base, backgroundImage: `linear-gradient(180deg, ${YEL_TOP} 8%, ${YEL} 46%, ${YEL_LOW} 100%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{text}</div>
    </div>
  );
};

const POP_IN = 9, POP_OUT = 7, HOLD = 60;
/** scale of a tag at local frame t (pop with overshoot, hold with a slight breathing, pop out) */
function popScale(t: number, hold: number) {
  if (t < 0) return 0;
  if (t < POP_IN) {
    const u = t / POP_IN;                                // 0 -> 1.18 -> 0.94 -> 1
    return u < 0.55 ? 1.18 * Math.sin((u / 0.55) * Math.PI / 2) : 1 + 0.18 * Math.cos(((u - 0.55) / 0.45) * Math.PI) * (1 - (u - 0.55) / 0.45 * 0.6) - 0.0;
  }
  if (t < POP_IN + hold) return 1 + 0.015 * Math.sin((t - POP_IN) * 0.18);
  const v = (t - POP_IN - hold) / POP_OUT;
  if (v >= 1) return 0;
  return v < 0.35 ? 1 + 0.1 * Math.sin((v / 0.35) * Math.PI / 2) : 1.1 * (1 - (v - 0.35) / 0.65) ** 1.6;
}

const TagView: React.FC<{ tag: Tag; f: number }> = ({ tag, f }) => {
  const hold = tag.hold ?? HOLD, t = f - tag.f0;
  const s = popScale(t, hold);
  if (s <= 0.001) return null;
  const wob = t < POP_IN + 4 ? Math.sin(t * 0.9) * 3 * Math.max(0, 1 - t / (POP_IN + 4)) : 0;
  const [l1, l2] = tag.lines;
  const big = l2.length > 9 ? 124 : 150, small = 104;
  return (
    <div style={{ position: "absolute", left: 0, top: tag.y ?? 250, width: 1080, display: "flex", justifyContent: "center", transform: `scale(${s}) rotate(${(tag.tilt ?? 0) + wob}deg)`, transformOrigin: "540px 150px" }}>
      <div style={{ width: 1000, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, filter: "drop-shadow(0 10px 14px rgba(0,0,0,0.35))" }}>
        <Letters text={l1} size={small} />
        <Letters text={l2} size={big} />
      </div>
    </div>
  );
};

/** all scale tags of video 01 (put in the global overlay) */
export const AntTags: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {ANT_TAGS.map((t) => <TagView key={t.id} tag={t} f={f} />)}
    </AbsoluteFill>
  );
};
