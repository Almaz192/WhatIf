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
import { hudAt, hudTime, ROLL0 } from "./spree";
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
/** the spree counter: what he spends and what is left, top of the frame, from the first TV to the last couch */
const H0 = CUT.s9a, H1 = CUT.s10a;
const Hud: React.FC = () => {
  const f = useCurrentFrame(); if (f < H0 || f >= H1) return null;
  const [sp, left] = hudAt(f), [sp1] = hudAt(f - 1), hit = sp - sp1 > 1 && f <= ROLL0, inK = Math.min(1, (f - H0 + 1) / 5), drop = (1 - inK) * -60;
  const row = (label: string, v: number, c: string, big: number, bump: number) => (
    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 26, transform: `scale(${1 + bump})`, transformOrigin: "right center" }}>
      <span style={{ fontSize: big * 0.5, letterSpacing: 3, color: "#ffffff", opacity: 0.92 }}>{label}</span>
      <span style={{ fontSize: big, color: c, fontVariantNumeric: "tabular-nums" }}>{"$" + Math.round(v).toLocaleString("en-US")}</span>
    </div>);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 64 + drop, left: "50%", transform: "translateX(-50%) rotate(-1.5deg)", opacity: inK, padding: "14px 34px 16px", borderRadius: 30, background: "linear-gradient(180deg, rgba(14,16,30,0.86), rgba(30,10,20,0.82))", border: "5px solid #ffd52e", boxShadow: "0 10px 26px rgba(0,0,0,.55)", fontFamily: FAMILY, fontWeight: 900, lineHeight: 1.08, minWidth: 560, WebkitTextStroke: "4px #000", paintOrder: "stroke fill", textShadow: "3px 4px 0 rgba(0,0,0,.6)" }}>
        <div style={{ textAlign: "center", fontSize: 58, letterSpacing: 6, color: "#ff3b30", textShadow: "0 0 18px rgba(255,40,30,.8), 3px 4px 0 rgba(0,0,0,.6)", marginBottom: 4 }}>{hudTime(f)} PM</div>
        {row("SPENT", sp, "#ff4a3a", 66, hit ? 0.06 : 0)}
        {row("LEFT", left, "#4dff8a", 80, hit ? 0.04 : 0)}
      </div>
    </AbsoluteFill>);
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
    {titles ? <Hud /> : null}
    {captions ? <WiMidnightCaptions /> : null}
    {voice ? <Audio src={staticFile("audio/midnight/voice.wav")} /> : null}
  </AbsoluteFill>
);
