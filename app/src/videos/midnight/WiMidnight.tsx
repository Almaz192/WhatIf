// What If 12 "Million by Midnight" - the whole video: the shots + the voice (previews only) + captions + titles.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "../../engine/Stage";
import { useSceneState } from "../../engine/assets";
import { shotsA } from "./shotsA";
import { shotsB } from "./shotsB";
import { CUT } from "./act";
import { useCoplanarQA } from "./coplanarQA";
import { TOTAL, W } from "./timeline";
import { PAL, Slam, useTitleFont } from "../tenmil/titles";
import CAPS from "../../../../videos/12-million-midnight/captions/captions.json";

export const WI_MIDNIGHT_FRAMES = TOTAL;
const SceneReset: React.FC = () => { const scene = useThree((s) => s.scene), camera = useThree((s) => s.camera); useCoplanarQA(scene, camera); useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null })); return null; };
const MAIN: Shot[] = [...shotsA(), ...shotsB()].map((s) => ({ ...s, xfade: undefined, scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> }));
MAIN.forEach((s, i) => { const prev = i ? MAIN[i - 1].to : 0; if (s.from !== prev || s.to <= s.from) throw new Error(`WiMidnight: shot ${s.id} [${s.from}, ${s.to}) does not follow ${prev}`); });
if (MAIN[MAIN.length - 1].to !== TOTAL) throw new Error("WiMidnight: the last shot does not end at TOTAL");

const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
const CAP0 = CUT.s2a - 2;                        // the first line is the title
export const WiMidnightCaptions: React.FC = () => {
  const f = useCurrentFrame();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => { loadFont().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  if (!ready || f < CAP0) return null;
  const g = (CAPS as Groups).groups.find((x) => f >= x.f0 && f < x.f1);
  if (!g) return null;
  const t = f - Math.max(g.f0, CAP0), pop = [0.9, 0.98, 1.04, 1.015][t] ?? 1, rise = [5, 2, 0, 0][t] ?? 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1470 - 72 * 0.62 + rise, textAlign: "center", whiteSpace: "nowrap", transform: `scale(${pop})`, fontFamily: FAMILY, fontWeight: 900, fontSize: 72, lineHeight: 1.2, color: "#ffffff", WebkitTextStroke: "10px #000000", paintOrder: "stroke fill", textShadow: SHADOW }}>{g.text}</div>
    </AbsoluteFill>
  );
};
const Titles: React.FC = () => {
  const ready = useTitleFont();
  if (!ready) return null;
  return (
    <>
      <Slam at={-8} until={CUT.s2a - 7} y={196} size={72} pal={PAL.white} rot={-3} text="WHAT IF YOU HAD TO SPEND" />
      <Slam at={W.million1 - 5} until={CUT.s2a - 7} y={284} size={146} pal={PAL.money} rot={-3} text="$1,000,000" />
      <Slam at={W.mid - 7} until={CUT.s2a - 7} y={436} size={112} pal={PAL.yellow} rot={-3} text="BY MIDNIGHT?" />
      <Slam at={W.math} until={CUT.s15a - 7} y={180} size={112} pal={PAL.white} rot={-2} text="$1.07 - $0.99" />
      <Slam at={W.eight} until={CUT.s15a - 7} y={300} size={118} pal={PAL.red} rot={-2} text="= 8¢ LEFT" />
    </>
  );
};
const Dark: React.FC = () => { const f = useCurrentFrame(), a = W.everything2, k = Math.max(0, Math.min(1, (f - a - 2) / 12)); return f >= a && f < CUT.s16a ? <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 42%, rgba(6,8,24,0) 22%, rgba(6,8,24,.86) 78%)", opacity: k, pointerEvents: "none" }} /> : null; };
export const WiMidnight: React.FC<{ voice?: boolean; captions?: boolean; titles?: boolean }> = ({ voice = true, captions = true, titles = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={MAIN} />
    <Dark />
    {titles ? <Titles /> : null}
    {captions ? <WiMidnightCaptions /> : null}
    {voice ? <Audio src={staticFile("audio/midnight/voice.wav")} /> : null}
  </AbsoluteFill>
);
