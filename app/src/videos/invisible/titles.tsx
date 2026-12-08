// What If 02 "Invisible": big location titles (owner 2026-12-04: "NBA Finals большим текстом", "Area 51 вначале",
// "Girlfriend сверху"). Channel-art look: yellow comic letters (Luckiest Guy), dark outline, dark-blue 3D extrude.
// Coordinator file.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { HOOK_SHIFT as D, SEG, W } from "./timeline";

const FAMILY = "WiTitle";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/LuckiestGuy-Regular.ttf")})`)
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });

type Title = { lines: string[]; size: number; f0: number; f1: number };
// f0: pop in after the dissolve into the place; f1: gone (about 0.8 s after the voice names the place)
export const TITLES: Title[] = [
  // SEG / W are v1 frames; the video runs in v2 time (+HOOK_SHIFT)
  { lines: ["NBA FINALS"], size: 150, f0: SEG.arena + D + 8, f1: W.finals + D + 40 },
  { lines: ["AREA 51"], size: 175, f0: SEG.area + D + 8, f1: W.area + D + 45 },
  { lines: ["GIRLFRIEND'S", "PLACE"], size: 128, f0: SEG.finale + D + 8, f1: W.apartment + D + 40 },
];

const EXTRUDE = 14; // px of 3D depth
const extrude = (() => {
  const s: string[] = [];
  for (let i = 1; i <= EXTRUDE; i++) s.push(`${i * 0.55}px ${i}px 0 #1b2f5c`);
  s.push(`${EXTRUDE * 0.55 + 4}px ${EXTRUDE + 8}px 14px rgba(0,0,0,0.55)`);
  return s.join(", ");
})();

const TitleText: React.FC<{ t: Title; f: number }> = ({ t, f }) => {
  const k = f - t.f0, left = t.f1 - f;
  const pop = interpolate(k, [0, 5, 9, 13], [0.55, 1.12, 0.97, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const out = interpolate(left, [0, 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const tilt = interpolate(k, [0, 9], [-6, -2.5], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const drift = interpolate(k, [0, t.f1 - t.f0], [0, -10]);
  return (
    <div style={{
      position: "absolute", left: 0, right: 0, top: 170 + drift, textAlign: "center",
      transform: `rotate(${tilt}deg) scale(${pop * (0.85 + 0.15 * out)})`, opacity: out,
    }}>
      {t.lines.map((line) => (
        <div key={line} style={{
          fontFamily: FAMILY, fontSize: t.size, lineHeight: 1.02, color: "#ffd21f", whiteSpace: "nowrap",
          WebkitTextStroke: "7px #10131c", paintOrder: "stroke fill", textShadow: extrude,
          backgroundImage: "linear-gradient(180deg, #ffe466 0%, #ffcf1a 55%, #f5b400 100%)",
          WebkitBackgroundClip: "text", backgroundClip: "text",
        }}>{line}</div>
      ))}
    </div>
  );
};

export const WiInvTitles: React.FC = () => {
  const f = useCurrentFrame();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("title font"));
  useEffect(() => { loadFont().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  if (!ready) return null;
  const t = TITLES.find((x) => f >= x.f0 && f < x.f1);
  return t ? <AbsoluteFill style={{ pointerEvents: "none" }}><TitleText t={t} f={f} /></AbsoluteFill> : null;
};
