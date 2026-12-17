// What If 10 "Faked Death" - the whole video: shotsA (river, car, office) + shotsB (gate, phones, motel, the brother), merged in time order + the
// voice (previews only) + captions + titles + the security-camera overlay. Hard cuts. Coordinator file: agents do not edit it.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "../../engine/Stage";
import { useSceneState } from "../../engine/assets";
import { shotsA } from "./shotsA";
import { shotsB } from "./shotsB";
import { CUT, TOTAL, W } from "./timeline";
import { PAL, Slam, useTitleFont } from "../tenmil/titles";
import CAPS from "../../../../videos/10-faked-death/captions/captions.json";

export const WI_DEATH_FRAMES = TOTAL;
// every shot starts from a clean scene (What If 05 lesson)
const SceneReset: React.FC = () => {
  const scene = useThree((s) => s.scene);
  useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null }));
  return null;
};
const clean = (s: Shot): Shot => ({ ...s, xfade: undefined, scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> });
const MAIN: Shot[] = [...shotsA(), ...shotsB()].map(clean).sort((a, b) => a.from - b.from);
MAIN.forEach((s, i) => {
  const prev = i ? MAIN[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`WiDeath: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? MAIN[i - 1].id : "the start"} (${prev})`);
});
if (MAIN[MAIN.length - 1].to !== TOTAL) throw new Error(`WiDeath: last shot ends at ${MAIN[MAIN.length - 1].to}, not ${TOTAL}`);

// ---------------------------------------------------------------- captions (What If style: Montserrat Black 72)
const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
// the phone screen already shows these very words
const HIDE: [number, number][] = [[W.done - 1, CUT.s8a + 1], [W.fifty2 - 1, CUT.s11], [W.turn - 1, CUT.s15a]];
const CAP0 = 126;                                // the first line is the title
export const WiDeathCaptions: React.FC = () => {
  const f = useCurrentFrame();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => { loadFont().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  if (!ready || f < CAP0) return null;          // the first line is the title: no captions under it
  const g = (CAPS as Groups).groups.find((x) => f >= x.f0 && f < x.f1);
  if (!g || HIDE.some(([x, y]) => f >= x && f < y)) return null;
  const top = (f >= CUT.s5b && f < CUT.s6a ? 1625 : f >= CUT.s7b && f < CUT.s8a ? 1650 : 1470) - 72 * 0.62;      // s5b: below the second bubble
  const t = f - Math.max(g.f0, CAP0), pop = [0.9, 0.98, 1.04, 1.015][t] ?? 1, rise = [5, 2, 0, 0][t] ?? 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", left: 0, right: 0, top: top + rise, textAlign: "center", whiteSpace: "nowrap",
        transform: `scale(${pop})`, fontFamily: FAMILY, fontWeight: 900, fontSize: 72, lineHeight: 1.2, color: "#ffffff",
        WebkitTextStroke: "10px #000000", paintOrder: "stroke fill", textShadow: SHADOW,
      }}>{g.text}</div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- titles (channel style)
const Titles: React.FC = () => {
  const ready = useTitleFont();
  if (!ready) return null;
  return (
    <>
      <Slam at={-8} until={CUT.s2a - 8} y={250} size={84} pal={PAL.white} rot={-3} text="WHAT IF YOU HAD TO" />
      <Slam at={W.fake - 4} until={CUT.s2a - 8} y={355} size={104} pal={PAL.yellow} rot={-3} text="FAKE YOUR DEATH?" />
      <Slam at={W.forty} until={CUT.s3a - 9} y={290} size={124} pal={PAL.money} rot={-3} text="$40,000,000" />
      <Slam at={W.fifty} until={CUT.s5a - 9} y={290} size={140} pal={PAL.red} rot={-3} text="$50,000" />
      <Slam at={W.brother} until={CUT.s6c - 7} y={270} size={112} pal={PAL.yellow} rot={-3} text="BROTHER" />
      <Slam at={W.debt - 8} until={CUT.s6c - 7} y={390} size={70} pal={PAL.white} rot={-3} text="DEEP IN DEBT" />
      <Slam at={W.partner2} until={CUT.s6d - 7} y={270} size={112} pal={PAL.yellow} rot={-3} text="PARTNER" />
      <Slam at={W.sell} until={CUT.s6d - 7} y={390} size={70} pal={PAL.white} rot={-3} text="WANTS TO SELL" />
      <Slam at={W.fiancee2} until={CUT.s7a - 7} y={270} size={112} pal={PAL.yellow} rot={-3} text="FIANCÉE" />
      <Slam at={W.half} until={CUT.s7a - 7} y={390} size={70} pal={PAL.white} rot={-3} text="GETS YOUR HALF" />
      <Slam at={W.day2} until={CUT.s9b - 8} y={290} size={130} pal={PAL.yellow} rot={-3} text="DAY 2" />
      <Slam at={W.day5} until={CUT.s10a - 8} y={290} size={130} pal={PAL.yellow} rot={-3} text="DAY 5" />
      <Slam at={W.day9} until={CUT.s10b - 8} y={290} size={130} pal={PAL.red} rot={-3} text="DAY 9" />
    </>
  );
};
/** a security camera's frame: corner brackets, a red dot, the camera's name and clock (our own design) */
const Cctv: React.FC<{ from: number; to: number; name: string; clock: (f: number) => string }> = ({ from, to, name, clock }) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const L = "rgba(240,246,240,0.85)", c = (s: React.CSSProperties): React.ReactNode => <div style={{ position: "absolute", width: 90, height: 90, ...s }} />;
  const txt: React.CSSProperties = { position: "absolute", fontFamily: "Consolas, monospace", fontWeight: 700, fontSize: 46, color: "#f2f7f2", textShadow: "0 2px 6px rgba(0,0,0,0.9)", whiteSpace: "nowrap" };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ boxShadow: "inset 0 0 260px rgba(0,0,0,0.6)" }} />
      {c({ left: 50, top: 190, borderLeft: `6px solid ${L}`, borderTop: `6px solid ${L}` })}
      {c({ right: 50, top: 190, borderRight: `6px solid ${L}`, borderTop: `6px solid ${L}` })}
      {c({ left: 50, bottom: 330, borderLeft: `6px solid ${L}`, borderBottom: `6px solid ${L}` })}
      {c({ right: 50, bottom: 330, borderRight: `6px solid ${L}`, borderBottom: `6px solid ${L}` })}
      <div style={{ position: "absolute", left: 84, top: 226, width: 26, height: 26, borderRadius: 13, background: "#ff3b30" }} />
      <div style={{ ...txt, left: 124, top: 212 }}>{name}</div>
      <div style={{ ...txt, right: 84, top: 212 }}>{clock(f)}</div>
    </AbsoluteFill>
  );
};
const Fade: React.FC = () => { const f = useCurrentFrame(); return f < TOTAL - 9 ? null : <AbsoluteFill style={{ background: "#000", opacity: Math.min(1, (f - (TOTAL - 9)) / 7) }} />; };

export const WiDeath: React.FC<{ voice?: boolean; captions?: boolean; titles?: boolean }> = ({ voice = true, captions = true, titles = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={MAIN} />
    <Cctv from={CUT.s13a} to={CUT.s13b} name="OFFICE" clock={(f) => `8:00:${String(12 + Math.floor((f - CUT.s13a) / 30)).padStart(2, "0")} AM`} />
    {titles ? <Titles /> : null}
    {captions ? <WiDeathCaptions /> : null}
    <Fade />
    {voice ? <Audio src={staticFile("audio/death/voice.wav")} /> : null}
  </AbsoluteFill>
);
