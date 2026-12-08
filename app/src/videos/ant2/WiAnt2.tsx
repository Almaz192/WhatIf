// What If 01 "Ant" v2 — the whole video: shots1 (street), shots23 (rain + dew), shots4 (centipede), shots5 (cold +
// ending) and the voice (for previews; the final mix is done outside). Captions are a separate transparent composition
// (WiAnt2Captions); no CTA, no text tags (owner, 2026-11-30).
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { Shots, Shot } from "../../engine/Stage";
import { shots1 } from "./shots1";
import { shots23 } from "./shots23";
import { shots4 } from "./shots4";
import { shots5 } from "./shots5";
import { SEG, TOTAL } from "./timeline";
import CAPS from "../../../../videos/01-ant/captions/captions.json";

export const WI_ANT2_FRAMES = TOTAL;
// the dew -> stone hand-off is a dissolve (the dew camera keeps pushing into the drop while the stone shot fades in)
export const WI_ANT2_SHOTS: Shot[] = [...shots1(), ...shots23(), ...shots4(), ...shots5()]
  .map((s) => (s.from === SEG.monster ? { ...s, xfade: s.xfade ?? 12 } : s));
WI_ANT2_SHOTS.forEach((s, i) => {
  const prev = i ? WI_ANT2_SHOTS[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`WiAnt2: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? WI_ANT2_SHOTS[i - 1].id : "the start"} (${prev})`);
});
if (WI_ANT2_SHOTS[WI_ANT2_SHOTS.length - 1].to !== TOTAL) throw new Error(`WiAnt2: last shot ends at ${WI_ANT2_SHOTS[WI_ANT2_SHOTS.length - 1].to}, not ${TOTAL}`);

export const WiAnt2: React.FC<{ voice?: boolean }> = ({ voice = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={WI_ANT2_SHOTS} />
    {voice ? <Audio src={staticFile("audio/ant/voice.wav")} /> : null}
  </AbsoluteFill>
);

// ---------------------------------------------------------------- captions (What If style, same as v1)
// Montserrat Black 72, white, black stroke, soft dark shadow, short pop.
const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
export const WiAnt2Captions: React.FC = () => {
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
