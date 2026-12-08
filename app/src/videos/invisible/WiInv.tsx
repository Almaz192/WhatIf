// What If 02 "Invisible" - the whole video: shotsA (hook), shotsB (NBA Finals), shotsC (store), shotsD (Area 51),
// shotsA_end (the girlfriend's apartment) + the voice (for previews; the final mix is done outside) + captions (What If
// style, burned in with captions: true) + big location titles (titles.tsx, owner 2026-12-04). No CTA.
// Coordinator file: agents do not edit it.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Shots, Shot } from "../../engine/Stage";
import { shotsAHook } from "./shotsA";
import { shotsBArena } from "./shotsB";
import { shotsCStore } from "./shotsC";
import { shotsDArea } from "./shotsD";
import { shotsAFinale } from "./shotsA_end";
import { A1_END_V1, TOTAL, TOTAL_V2, WAKE_END } from "./timeline";
import { shotsAWake } from "./shotsA_wake";
import { WiInvTitles } from "./titles";
import CAPS from "../../../../videos/02-invisible/captions/captions.json";

export const WI_INV_FRAMES = TOTAL_V2;
export const WI_INV_SHOTS: Shot[] = [...shotsAHook(), ...shotsBArena(), ...shotsCStore(), ...shotsDArea(), ...shotsAFinale()];
WI_INV_SHOTS.forEach((s, i) => {
  const prev = i ? WI_INV_SHOTS[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`WiInv: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? WI_INV_SHOTS[i - 1].id : "the start"} (${prev})`);
});
if (WI_INV_SHOTS[WI_INV_SHOTS.length - 1].to !== TOTAL) throw new Error(`WiInv: last shot ends at ${WI_INV_SHOTS[WI_INV_SHOTS.length - 1].to}, not ${TOTAL}`);
// voice v2: the new wake-up shot(s) [0, WAKE_END) in v2 time, then the v1 table from A2 on, delayed by HOOK_SHIFT
const REST = WI_INV_SHOTS.filter((s) => s.from >= A1_END_V1);
if (REST[0].from !== A1_END_V1) throw new Error(`WiInv: no v1 shot starts at ${A1_END_V1}`);
const WAKE = shotsAWake();
WAKE.forEach((s, i) => { const prev = i ? WAKE[i - 1].to : 0; if (s.from !== prev || s.to <= s.from) throw new Error(`WiInv: wake shot ${s.id} does not follow`); });
if (WAKE[WAKE.length - 1].to !== WAKE_END) throw new Error(`WiInv: wake shots end at ${WAKE[WAKE.length - 1].to}, not ${WAKE_END}`);

// ---------------------------------------------------------------- captions (What If style: Montserrat Black 72)
const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
export const WiInvCaptions: React.FC = () => {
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

export const WiInv: React.FC<{ voice?: boolean; captions?: boolean }> = ({ voice = true, captions = false }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Sequence durationInFrames={WAKE_END}><Shots shots={WAKE} /></Sequence>
    <Sequence from={WAKE_END}><Sequence from={-A1_END_V1}><Shots shots={REST} /></Sequence></Sequence>
    <WiInvTitles />
    {captions ? <WiInvCaptions /> : null}
    {voice ? <Audio src={staticFile("audio/invisible/voice.wav")} /> : null}
  </AbsoluteFill>
);
