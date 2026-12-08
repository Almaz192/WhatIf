// What If 03 "Last Human" - the whole video: shotsA (home), shotsB (city + sky), shotsC (infrastructure), shotsD
// (store + roads), merged in time order, + the voice (for previews; the final mix is done outside) + captions (What If
// style, burned in with captions: true) + a fade to black at the end. No titles, no CTA.
// Coordinator file: agents do not edit it.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Shots, Shot } from "../../engine/Stage";
import { shotsA } from "./shotsA";
import { shotsB } from "./shotsB";
import { shotsC } from "./shotsC";
import { shotsD } from "./shotsD";
import { TOTAL } from "./timeline";
import CAPS from "../../../../videos/03-last-human/captions/captions.json";

export const WI_LAST_FRAMES = TOTAL;
export const WI_LAST_SHOTS: Shot[] = [...shotsA(), ...shotsB(), ...shotsC(), ...shotsD()].sort((a, b) => a.from - b.from);
WI_LAST_SHOTS.forEach((s, i) => {
  const prev = i ? WI_LAST_SHOTS[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`WiLast: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? WI_LAST_SHOTS[i - 1].id : "the start"} (${prev})`);
});
if (WI_LAST_SHOTS[WI_LAST_SHOTS.length - 1].to !== TOTAL) throw new Error(`WiLast: last shot ends at ${WI_LAST_SHOTS[WI_LAST_SHOTS.length - 1].to}, not ${TOTAL}`);

// ---------------------------------------------------------------- captions (What If style: Montserrat Black 72)
const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
export const WiLastCaptions: React.FC = () => {
  const f = useCurrentFrame();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => { loadFont().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  if (!ready) return null;
  const g = (CAPS as Groups).groups.find((x) => f >= x.f0 && f < x.f1);
  if (!g) return null;
  const t = f - g.f0, pop = [0.9, 0.98, 1.04, 1.015][t] ?? 1, rise = [5, 2, 0, 0][t] ?? 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", left: 0, right: 0, top: 1470 - 72 * 0.62 + rise, textAlign: "center", whiteSpace: "nowrap",
        transform: `scale(${pop})`, fontFamily: FAMILY, fontWeight: 900, fontSize: 72, lineHeight: 1.2, color: "#ffffff",
        WebkitTextStroke: "10px #000000", paintOrder: "stroke fill", textShadow: SHADOW,
      }}>{g.text}</div>
    </AbsoluteFill>
  );
};

const FadeOut: React.FC = () => {
  const f = useCurrentFrame();
  const a = interpolate(f, [TOTAL - 26, TOTAL - 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return a > 0 ? <AbsoluteFill style={{ background: "#000", opacity: a }} /> : null;
};

export const WiLast: React.FC<{ voice?: boolean; captions?: boolean }> = ({ voice = true, captions = false }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={WI_LAST_SHOTS} />
    {captions ? <WiLastCaptions /> : null}
    <FadeOut />
    {voice ? <Audio src={staticFile("audio/lasthuman/voice.wav")} /> : null}
  </AbsoluteFill>
);
