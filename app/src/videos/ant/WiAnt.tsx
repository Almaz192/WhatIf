// What If 01 "Ant" — the whole video: shot 1 (shots1), shots 2-3 (shots23), shots 4-5 + end card (shots45), the global
// scale tags (tags.tsx) and the voice. Captions are a separate transparent composition (WiAntCaptions); sound is mixed
// outside (the voice here is for previews).
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { Shots, Shot } from "../../engine/Stage";
import { shots1Shots } from "./shots1";
import { shots23 } from "./shots23";
import { shots45Shots } from "./shots45";
import { AntTags } from "./tags";
import { SEG, TOTAL } from "./timeline";
import CAPS from "../../../../videos/01-ant/captions/old_v3/captions.json";

export const WI_ANT_FRAMES = TOTAL;
export const WI_ANT_SHOTS: Shot[] = [...shots1Shots(), ...shots23(), ...shots45Shots()];
WI_ANT_SHOTS.forEach((s, i) => {
  const prev = i ? WI_ANT_SHOTS[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`WiAnt: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? WI_ANT_SHOTS[i - 1].id : "the start"} (${prev})`);
});
if (WI_ANT_SHOTS[WI_ANT_SHOTS.length - 1].to !== TOTAL) throw new Error(`WiAnt: last shot ends at ${WI_ANT_SHOTS[WI_ANT_SHOTS.length - 1].to}, not ${TOTAL}`);

export const WiAnt: React.FC<{ voice?: boolean }> = ({ voice = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={WI_ANT_SHOTS} overlay={() => <AntTags />} />
    {voice ? <Audio src={staticFile("audio/ant/voice_v3A.wav")} /> : null}
  </AbsoluteFill>
);

// ---------------------------------------------------------------- captions (What If style)
// Montserrat Black 70, white, black stroke, soft dark shadow, short pop; hidden on the end card (SUBSCRIBE is on screen).
const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
export const WiAntCaptions: React.FC = () => {
  const f = useCurrentFrame();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => { loadFont().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  if (!ready) return null;
  const g = (CAPS as Groups).groups.find((x) => f >= x.f0 && f < x.f1);
  if (!g || f >= SEG.end - 60) return null;
  const t = f - g.f0, pop = [0.9, 0.98, 1.04, 1.015][t] ?? 1, rise = [5, 2, 0, 0][t] ?? 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", left: 0, right: 0, top: 1470 - 70 * 0.62 + rise, textAlign: "center", whiteSpace: "nowrap",
        transform: `scale(${pop})`, fontFamily: FAMILY, fontWeight: 900, fontSize: 70, lineHeight: 1.2, color: "#ffffff",
        WebkitTextStroke: "10px #000000", paintOrder: "stroke fill", textShadow: SHADOW,
      }}>{g.text}</div>
    </AbsoluteFill>
  );
};
