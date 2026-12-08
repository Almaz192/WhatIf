// What If 04 "Ten Million" - the whole video: shotsA (hook + hero + two years later), shotsB (motel + diner), shotsC (town: bank, car wash), shotsD
// (passport + airport), merged in time order, + the voice (for previews; the final mix is done outside) + captions (What If
// style, burned in with captions: true) + a fade to black at the end. No titles, no CTA.
// Coordinator file: agents do not edit it.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Shots, Shot } from "../../engine/Stage";
import { shotsA } from "./shotsA";
import { shotsB } from "./shotsB";
import { shotsC } from "./shotsC";
import { shotsD } from "./shotsD";
import { TOTAL, W, SEG } from "./timeline";
import { BillRain, PAL, PoliceGlow, Slam, Stamp, TenToTen, useTitleFont } from "./titles";
import CAPS from "../../../../videos/04-ten-million/captions/captions.json";

export const WI_TEN_FRAMES = TOTAL;
// Draft 3 (2026-12-07): hard cuts only. A crossfade lays two 3D shots over each other, so the hero's face from both
// shots shows at once ("four eyes" at 5 s) and every background doubles; owner: no ghosting, no flicker.
export const WI_TEN_SHOTS: Shot[] = [...shotsA(), ...shotsB(), ...shotsC(), ...shotsD()]
  .map((s) => ({ ...s, xfade: undefined }))
  .sort((a, b) => a.from - b.from);
WI_TEN_SHOTS.forEach((s, i) => {
  const prev = i ? WI_TEN_SHOTS[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`WiTen: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? WI_TEN_SHOTS[i - 1].id : "the start"} (${prev})`);
});
if (WI_TEN_SHOTS[WI_TEN_SHOTS.length - 1].to !== TOTAL) throw new Error(`WiTen: last shot ends at ${WI_TEN_SHOTS[WI_TEN_SHOTS.length - 1].to}, not ${TOTAL}`);

// ---------------------------------------------------------------- captions (What If style: Montserrat Black 72)
const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
export const WiTenCaptions: React.FC = () => {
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

// ---------------------------------------------------------------- motion titles (owner 2026-12-07, draft 2 notes; titles.tsx)
// hook "$10 MILLION" (lower than draft 2) + bills raining; s5 "DEPOSITS OVER $10,000" + stamp REPORTED; s8 "TWO YEARS
// LATER"; finale "$10,000,000" whose zeros fall off on "ten" -> red "$10", stamp CAUGHT, police glow at the arrest.
const Titles: React.FC = () => {
  const ready = useTitleFont();
  if (!ready) return null;
  return (
    <>
      <BillRain at={W.million} until={SEG.s2 - 4} count={24} seed={3} />
      <Slam at={W.million - 14} until={SEG.s2 - 12} y={250} size={150} pal={PAL.money} slam={false}
        words={[{ text: "$10", at: W.million - 14 }, { text: "MILLION", at: W.million }]} />
      <Slam at={W.deposits} until={W.reported + 30} y={240} size={112} pal={PAL.white} slam={false}
        words={[{ text: "DEPOSITS", at: W.deposits }, { text: "OVER", at: W.deposits + 8 }]} />
      <Slam at={W.tenThousand} until={W.reported + 30} y={372} size={150} pal={PAL.money} rot={-3} text="$10,000" />
      <Stamp at={W.reported} until={W.reported + 30} text="REPORTED" y={640} rot={-8} size={118} />
      <Slam at={W.twoYears} until={W.clean - 2} y={215} size={104} pal={PAL.yellow} slam={false}
        words={[{ text: "TWO", at: W.twoYears }, { text: "YEARS", at: W.twoYears + 6 }, { text: "LATER", at: W.twoYears + 12 }]} />
      <TenToTen at={W.tenMillion} drop={W.overTen} until={TOTAL} y={260} />
      <Stamp at={W.caught} until={TOTAL} text="CAUGHT" y={1080} rot={-10} size={130} />
      <PoliceGlow at={SEG.s11b} until={TOTAL} />
    </>
  );
};

const FadeOut: React.FC = () => {
  const f = useCurrentFrame();
  const a = interpolate(f, [TOTAL - 26, TOTAL - 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return a > 0 ? <AbsoluteFill style={{ background: "#000", opacity: a }} /> : null;
};

export const WiTen: React.FC<{ voice?: boolean; captions?: boolean }> = ({ voice = true, captions = false }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={WI_TEN_SHOTS} />
    <Titles />
    {captions ? <WiTenCaptions /> : null}
    <FadeOut />
    {voice ? <Audio src={staticFile("audio/tenmil/voice.wav")} /> : null}
  </AbsoluteFill>
);
