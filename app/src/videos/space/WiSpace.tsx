// What If 06 "No Spacesuit" - the whole video: shotsA (hook, the scale shot, the breath), shotsB (puff, spit, thermos,
// the window), shotsC (blackout, ninety seconds, the rescue), shotsD (the NASA 1960s chamber + the loop back to you),
// merged in time order, + the voice (for previews; the final mix is done outside) + captions (What If style, burned in
// with captions: true) + header (opening question, then the "0:00" clock) + motion titles + a fade to black at the end.
// Hard cuts only (What If rule since 04: no crossfades). Coordinator file: agents do not edit it.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "../../engine/Stage";
import { useSceneState } from "../../engine/assets";
import { shotsA } from "./shotsA";
import { shotsB } from "./shotsB";
import { shotsC } from "./shotsC";
import { shotsD } from "./shotsD";
import { TOTAL, W, SEG } from "./timeline";
import { PAL, Slam, useTitleFont } from "../tenmil/titles";
import CAPS from "../../../../videos/06-no-spacesuit/captions/captions.json";

export const WI_SPACE_FRAMES = TOTAL;
// every shot starts from a clean scene (What If 05 lesson: a shot without its own env / fog inherited the previous one's)
const SceneReset: React.FC = () => {
  const scene = useThree((s) => s.scene);
  useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null }));
  return null;
};
export const WI_SPACE_SHOTS: Shot[] = [...shotsA(), ...shotsB(), ...shotsC(), ...shotsD()]
  .map((s) => ({ ...s, xfade: undefined, scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> }))
  .sort((a, b) => a.from - b.from);
WI_SPACE_SHOTS.forEach((s, i) => {
  const prev = i ? WI_SPACE_SHOTS[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`WiSpace: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? WI_SPACE_SHOTS[i - 1].id : "the start"} (${prev})`);
});
if (WI_SPACE_SHOTS[WI_SPACE_SHOTS.length - 1].to !== TOTAL) throw new Error(`WiSpace: last shot ends at ${WI_SPACE_SHOTS[WI_SPACE_SHOTS.length - 1].to}, not ${TOTAL}`);

// ---------------------------------------------------------------- captions (What If style: Montserrat Black 72)
const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
// the loop (D11d, back at the porthole): the face sits low in frame, so the captions move up into the black sky
const LOOP_CAPS_UP = W.last - 4;
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
export const WiSpaceCaptions: React.FC = () => {
  const f = useCurrentFrame();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => { loadFont().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  if (!ready) return null;
  // no captions under the opening question (the same words are on screen at the top)
  if (f < SEG.s2) return null;
  const g = (CAPS as Groups).groups.find((x) => f >= x.f0 && f < x.f1);
  if (!g) return null;
  const t = f - g.f0, pop = [0.9, 0.98, 1.04, 1.015][t] ?? 1, rise = [5, 2, 0, 0][t] ?? 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", left: 0, right: 0, top: (f >= LOOP_CAPS_UP ? 560 : 1470) - 72 * 0.62 + rise, textAlign: "center", whiteSpace: "nowrap",
        transform: `scale(${pop})`, fontFamily: FAMILY, fontWeight: 900, fontSize: 72, lineHeight: 1.2, color: "#ffffff",
        WebkitTextStroke: "10px #000000", paintOrder: "stroke fill", textShadow: SHADOW,
      }}>{g.text}</div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- header: the clock (story beats only)
// Owner rule (What If 05): a header on top in the channel title style; the counter changes only on story beats with a
// quick roll + bump. Here a stopwatch of your time in space: 0:00 when the hatch opens, 0:05 at "hold your breath",
// 0:10 at "after about ten seconds", 0:15 at "dark" (turns red), rolls to 0:45 at "ninety seconds" (you're out cold,
// time keeps going), stops at 1:20 when the hatch shuts (turns green). Gone in the NASA 1960s part.
const CLOCK: [number, number][] = [[W.hatchOpen, 0], [W.hold, 2], [W.lungs2, 4], [W.spit, 6], [W.freeze, 8], [W.after, 10], [W.dark, 15], [W.ninety2, 45], [W.shuts, 80]];
const ROLL = 8;
const ROLL_LONG = 22;                 // 0:15 -> 0:45 and 0:45 -> 1:20 tick through the seconds
const rollLen = (i: number) => (CLOCK[i][1] - CLOCK[i - 1][1] > 10 ? ROLL_LONG : ROLL);
export const clockAt = (f: number) => {
  let s = CLOCK[0][1];
  for (let i = 1; i < CLOCK.length; i++) {
    const [k, v] = CLOCK[i], n = rollLen(i);
    if (f >= k) s = f >= k + n ? v : Math.round(CLOCK[i - 1][1] + (v - CLOCK[i - 1][1]) * ((f - k + 1) / n));
  }
  return s;
};
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const TFONT = "WiTitle";   // loaded by useTitleFont (tenmil/titles.tsx)
const tExtrude = (c: string, n: number) => Array.from({ length: n }, (_, i) => `${i * 0.5 + 0.5}px ${i + 1}px 0 ${c}`).join(", ") + ", 4px 12px 14px rgba(0,0,0,0.55)";
const tLetters = (p: { fill: string; stroke: string; ext: string }, size: number): React.CSSProperties => ({
  fontFamily: TFONT, fontSize: size, lineHeight: 1, color: p.fill, WebkitTextStroke: `${Math.round(size / 19)}px ${p.stroke}`,
  paintOrder: "stroke fill", textShadow: tExtrude(p.ext, Math.round(size / 12.5)), letterSpacing: 2, whiteSpace: "nowrap",
});
const Digits: React.FC<{ text: string; size: number; pal: { fill: string; stroke: string; ext: string } }> = ({ text, size, pal }) => (
  <>{text.split("").map((ch, i) => (
    <span key={i} style={{ ...tLetters(pal, size), display: "inline-block", width: /[0-9]/.test(ch) ? size * 0.6 : ch === ":" ? size * 0.3 : undefined, textAlign: "center", letterSpacing: 0 }}>{ch}</span>
  ))}</>
);
const Header: React.FC = () => {
  const f = useCurrentFrame();
  const ready = useTitleFont();
  if (!ready || f < W.hatchOpen || f >= SEG.s11) return null;
  const s = clockAt(f), t0 = f - W.hatchOpen;
  const pop = [0.35, 0.8, 1.14, 1.08, 0.98, 1.0][t0] ?? 1;
  const bump = (() => {
    const i = CLOCK.findIndex(([k], j) => j > 0 && f >= k && f < k + rollLen(j) + 6);
    if (i < 0) return 1;
    const t = f - CLOCK[i][0], n = rollLen(i);
    return t < n ? 1.06 : [1.2, 1.12, 1.06, 1.03, 1.01, 1][t - n];
  })();
  const pal = f >= W.shuts ? PAL.money : f >= W.dark ? PAL.red : PAL.white;
  const S = 96;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 112, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `rotate(-2deg) scale(${pop})` }}>
        <span style={{ display: "inline-block", transform: `scale(${bump})` }}><Digits text={mmss(s)} size={S} pal={pal} /></span>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- motion titles (channel style, tenmil/titles.tsx)
// The opening question (no captions under it), "15 SECONDS" on the scale shot, "1960s" at the NASA part.
const Titles: React.FC = () => {
  const ready = useTitleFont();
  if (!ready) return null;
  return (
    <>
      <Slam at={0} until={SEG.s2 - 2} y={250} size={104} pal={PAL.white} rot={-3} slam={false}
        words={[{ text: "WHAT", at: 0 }, { text: "IF", at: W.space - 16 }, { text: "YOU", at: W.space - 10 }]} />
      <Slam at={W.space} until={SEG.s2 - 2} y={370} size={100} pal={PAL.yellow} rot={-3} text="WERE IN SPACE" />
      <Slam at={W.without} until={SEG.s2 - 2} y={488} size={92} pal={PAL.white} rot={-3} text="WITHOUT A SPACESUIT" />
      <Slam at={W.ninety} until={SEG.s2 - 2} y={600} size={112} pal={PAL.red} rot={-3} text="FOR 90 SECONDS?" />
      <Slam at={W.fifteen} until={W.pass + 4} y={300} size={128} pal={PAL.red} rot={-3} text="15 SECONDS" />
      <Slam at={W.sixties} until={W.testSuit + 18} y={300} size={150} pal={PAL.yellow} rot={-3} text="1960s" />
    </>
  );
};

// the picture fades to black at the end
const FadeOut: React.FC = () => {
  const f = useCurrentFrame();
  const a = interpolate(f, [TOTAL - 26, TOTAL - 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return a > 0 ? <AbsoluteFill style={{ background: "#000", opacity: a }} /> : null;
};

export const WiSpace: React.FC<{ voice?: boolean; captions?: boolean; titles?: boolean }> = ({ voice = true, captions = false, titles = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={WI_SPACE_SHOTS} />
    <FadeOut />
    {titles ? <><Header /><Titles /></> : null}
    {captions ? <WiSpaceCaptions /> : null}
    {voice ? <Audio src={staticFile("audio/space/voice.wav")} /> : null}
  </AbsoluteFill>
);
