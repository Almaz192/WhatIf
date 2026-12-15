// What If 09 "Bitcoin USB" - the whole video: shotsA (street, his room, the ending) + shotsB (coin, maze, phone, vault, office), merged in
// time order + the voice (previews only) + captions + titles + the DAY 1 / MONTH 6 tag. Hard cuts. Coordinator file: agents do not edit it.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "../../engine/Stage";
import { useSceneState } from "../../engine/assets";
import { shotsA } from "./shotsA";
import { shotsB } from "./shotsB";
import { SEG as S1, TOTAL as TOTAL1, W as W1 } from "./timeline";
import { MAP, N, O, TOTAL2 } from "./retime";
import { hookC } from "./hookC";
import { vaultShotsD } from "./vaultShotsD";
import { PAL, Slam, useTitleFont } from "../tenmil/titles";
import CAPS from "../../../../videos/09-bitcoin-usb/captions_v2/captions.json";

// titles / captions / fade run in the real (voice v2) frames; the shots are drawn at their draft 1 frame O(f)
const TOTAL = TOTAL2;
const remap = <K extends string>(o: Record<K, number>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, N(v as number)])) as Record<K, number>;
const SEG = remap(S1), W = remap(W1);
export const WI_USB_FRAMES = TOTAL2;
// every shot starts from a clean scene (What If 05 lesson)
const SceneReset: React.FC = () => {
  const scene = useThree((s) => s.scene);
  useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null }));
  return null;
};
const clean = (s: Shot): Shot => ({ ...s, xfade: undefined, scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> });
const MAIN: Shot[] = [...shotsA().filter((s) => s.from >= S1.s2), ...hookC(), ...shotsB().filter((s) => s.from < S1.s13 || s.from >= S1.s14), ...vaultShotsD()].map(clean).sort((a, b) => a.from - b.from);
MAIN.forEach((s, i) => {
  const prev = i ? MAIN[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`WiUsb: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? MAIN[i - 1].id : "the start"} (${prev})`);
});
if (MAIN[MAIN.length - 1].to !== TOTAL1) throw new Error(`WiUsb: last shot ends at ${MAIN[MAIN.length - 1].to}, not ${TOTAL1}`);
if (Math.min(...MAP.slice(1).map((m, i) => (m[1] - MAP[i][1]) / (m[0] - MAP[i][0]))) < 0.6) console.warn("WiUsb: a beat is squeezed below 60 %");
const Retimed: React.FC = () => { const f = useCurrentFrame(); return <Sequence from={f - O(f)} layout="none"><Shots shots={MAIN} /></Sequence>; };

// ---------------------------------------------------------------- captions (What If style: Montserrat Black 72)
const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
const CAP0 = 115;                                // the first caption after the title line ("wallet on it?" ends here, 2-3 frames after the cut)
export const WiUsbCaptions: React.FC = () => {
  const f = useCurrentFrame();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => { loadFont().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  if (!ready || f < CAP0) return null;          // the first line is the title: no captions under it
  const g = (CAPS as Groups).groups.find((x) => f >= x.f0 && f < x.f1);
  if (!g || g.text.startsWith("Six months later")) return null;   // the title says it
  const t = f - Math.max(g.f0, SEG.s2), pop = [0.9, 0.98, 1.04, 1.015][t] ?? 1, rise = [5, 2, 0, 0][t] ?? 0;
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

// ---------------------------------------------------------------- titles (channel style) + the time tag (changes once, on "six months later")
const Tag: React.FC = () => {
  const f = useCurrentFrame();
  const ready = useTitleFont();
  const a0 = SEG.s3, a1 = SEG.s10, off = SEG.s13;   // the 2016 flashback and the end have no tag
  if (!ready || f < a0 || f >= off || (f >= SEG.s9 && f < a1) || (f >= N(1196) && f < SEG.s11)) return null;   // hidden under "6 MONTHS LATER" and over the post
  const m6 = f >= a1, t = f - (m6 ? a1 : a0), k = [0.35, 0.8, 1.14, 1.08, 0.98, 1][t] ?? 1, p = m6 ? PAL.yellow : PAL.white, S = 64;
  const ext = Array.from({ length: 5 }, (_, i) => `${i * 0.5 + 0.5}px ${i + 1}px 0 ${p.ext}`).join(", ") + ", 4px 12px 14px rgba(0,0,0,0.55)";
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 120, right: 60, transformOrigin: "right center", transform: `rotate(2deg) scale(${k})`, fontFamily: "WiTitle", fontSize: S, lineHeight: 1,
        color: p.fill, WebkitTextStroke: `4px ${p.stroke}`, paintOrder: "stroke fill", textShadow: ext, letterSpacing: 2, whiteSpace: "nowrap" }}>{m6 ? "MONTH 6" : "DAY 1"}</div>
    </AbsoluteFill>
  );
};
const Titles: React.FC = () => {
  const ready = useTitleFont();
  if (!ready) return null;
  return (
    <>
      <Slam at={-8} until={SEG.s2 - 8} y={250} size={92} pal={PAL.white} rot={-3} text="WHAT IF YOU FOUND" />
      <Slam at={W.usb - 4} until={SEG.s2 - 8} y={360} size={100} pal={PAL.yellow} rot={-3} text="A BITCOIN USB?" />
      <Slam at={W.million - 2} until={SEG.s5 - 6} y={300} size={120} pal={PAL.money} rot={-3} text="$100,000,000+" />
      <Slam at={W.six} until={W.safe - 6} y={300} size={108} pal={PAL.yellow} rot={-3} text="6 MONTHS LATER" />
      <Tag />
    </>
  );
};
const Fade: React.FC = () => { const f = useCurrentFrame(); return f < TOTAL - 9 ? null : <AbsoluteFill style={{ background: "#000", opacity: Math.min(1, (f - (TOTAL - 9)) / 7) }} />; };

export const WiUsb: React.FC<{ voice?: boolean; captions?: boolean; titles?: boolean }> = ({ voice = true, captions = true, titles = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Retimed />
    {titles ? <Titles /> : null}
    {captions ? <WiUsbCaptions /> : null}
    <Fade />
    {voice ? <Audio src={staticFile("audio/usb/voice_v2.wav")} /> : null}
  </AbsoluteFill>
);
