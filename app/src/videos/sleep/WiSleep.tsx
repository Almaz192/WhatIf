// What If 05 "No Sleep" - the whole video: shotsA (hook + final question), shotsB (nights montage, diner, wedding),
// shotsC (the family home), shotsD (the night street: windows, streetlights, the long day), shotsE (old age), merged in
// time order, + the voice (for previews; the final mix is done outside) + captions (What If style, burned in with
// captions: true) + motion titles + a fade to black at the end. Hard cuts only (What If rule since 04: no crossfades).
// Coordinator file: agents do not edit it.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "../../engine/Stage";
import { useSceneState } from "../../engine/assets";
import { shotsA } from "./shotsA";
import { shotsB } from "./shotsB";
import { shotsC } from "./shotsC";
import { shotsD } from "./shotsD";
import { shotsE } from "./shotsE";
import { TOTAL, W, SEG } from "./timeline";
import { PAL, Slam, useTitleFont } from "../tenmil/titles";
import CAPS from "../../../../videos/05-no-sleep/captions/captions.json";

export const WI_SLEEP_FRAMES = TOTAL;
// Draft 1 QA (2026-12-09): a shot that sets no environment / fog / background of its own inherited the previous shot's
// (an HDRI from the diner or the street), so in a full render C6a and E13a came out ~50% brighter than their stills and
// a render split into chunks jumped at the chunk start. Every shot now starts from the clean scene a still starts from;
// its own LookRig / HDRI (later in the tree) write over this.
const SceneReset: React.FC = () => {
  const scene = useThree((s) => s.scene);
  useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null }));
  return null;
};
export const WI_SLEEP_SHOTS: Shot[] = [...shotsA(), ...shotsB(), ...shotsC(), ...shotsD(), ...shotsE()]
  .map((s) => ({ ...s, xfade: undefined, scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> }))
  .sort((a, b) => a.from - b.from);
WI_SLEEP_SHOTS.forEach((s, i) => {
  const prev = i ? WI_SLEEP_SHOTS[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`WiSleep: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? WI_SLEEP_SHOTS[i - 1].id : "the start"} (${prev})`);
});
if (WI_SLEEP_SHOTS[WI_SLEEP_SHOTS.length - 1].to !== TOTAL) throw new Error(`WiSleep: last shot ends at ${WI_SLEEP_SHOTS[WI_SLEEP_SHOTS.length - 1].to}, not ${TOTAL}`);

// ---------------------------------------------------------------- captions (What If style: Montserrat Black 72)
const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
export const WiSleepCaptions: React.FC = () => {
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

// ---------------------------------------------------------------- motion titles (channel style, tenmil/titles.tsx)
// "3 AM" in the hook, "+8 HOURS", MONDAY -> TUESDAY, "+23 YEARS", the final question with YES / NO. Band y 200-560.
const Titles: React.FC = () => {
  const ready = useTitleFont();
  if (!ready) return null;
  return (
    <>
      <Slam at={W.three} until={W.burglar - 4} y={230} size={170} pal={PAL.yellow} rot={-4}
        words={[{ text: "3", at: W.three }, { text: "AM", at: W.am }]} />
      <Slam at={W.eight - 2} until={SEG.s3 - 6} y={230} size={160} pal={PAL.money} rot={-3} text="+8 HOURS" />
      <Slam at={W.monday} until={W.tuesday - 3} y={240} size={140} pal={PAL.white} rot={-3} text="MONDAY" />
      <Slam at={W.tuesday} until={SEG.s10 - 4} y={240} size={140} pal={PAL.yellow} rot={3} text="TUESDAY" />
      <Slam at={W.twentyThree} until={W.alone - 2} y={230} size={160} pal={PAL.yellow} rot={-3} text="+23 YEARS" />
      <Slam at={W.would} until={TOTAL} y={210} size={96} pal={PAL.white} rot={-2} slam={false}
        words={[{ text: "WOULD", at: W.would }, { text: "YOU", at: W.would + 4 }, { text: "GIVE", at: W.giveUp }, { text: "UP", at: W.giveUp + 5 }]} />
      <Slam at={W.sleep3} until={TOTAL} y={320} size={130} pal={PAL.yellow} rot={-2} text="SLEEP?" />
      <Slam at={W.yes} until={TOTAL} y={500} size={150} pal={PAL.money} rot={-6} slam={false}
        words={[{ text: "YES", at: W.yes }, { text: "/", at: W.no - 2 }]} />
      <Slam at={W.no} until={TOTAL} y={640} size={150} pal={PAL.red} rot={5} text="NO" />
    </>
  );
};

const FadeOut: React.FC = () => {
  const f = useCurrentFrame();
  const a = interpolate(f, [TOTAL - 26, TOTAL - 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return a > 0 ? <AbsoluteFill style={{ background: "#000", opacity: a }} /> : null;
};

export const WiSleep: React.FC<{ voice?: boolean; captions?: boolean; titles?: boolean }> = ({ voice = true, captions = false, titles = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={WI_SLEEP_SHOTS} />
    {titles ? <Titles /> : null}
    {captions ? <WiSleepCaptions /> : null}
    <FadeOut />
    {voice ? <Audio src={staticFile("audio/sleep/voice.wav")} /> : null}
  </AbsoluteFill>
);
