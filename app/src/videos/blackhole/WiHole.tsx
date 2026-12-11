// What If 07 "Black Hole" - the whole video: shotsA (hook, jetpack, the light beam), shotsD (the giant, the noodle, across
// the edge), shotsB (inside, the door, the crew's window), shotsC (Earth, ten years ago), merged in time order, + the voice
// (previews only; the final mix is done outside) + captions + motion titles + a 0:30 countdown + a fade to black at the end.
// Hard cuts only. Coordinator file: agents do not edit it.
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
import CAPS from "../../../../videos/07-black-hole/captions/captions.json";

export const WI_HOLE_FRAMES = TOTAL;
// every shot starts from a clean scene (What If 05 lesson)
const SceneReset: React.FC = () => {
  const scene = useThree((s) => s.scene);
  useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null }));
  return null;
};
export const WI_HOLE_SHOTS: Shot[] = [...shotsA(), ...shotsB(), ...shotsC(), ...shotsD()]
  .map((s) => ({ ...s, xfade: undefined, scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> }))
  .sort((a, b) => a.from - b.from);
WI_HOLE_SHOTS.forEach((s, i) => {
  const prev = i ? WI_HOLE_SHOTS[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`WiHole: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? WI_HOLE_SHOTS[i - 1].id : "the start"} (${prev})`);
});
if (WI_HOLE_SHOTS[WI_HOLE_SHOTS.length - 1].to !== TOTAL) throw new Error(`WiHole: last shot ends at ${WI_HOLE_SHOTS[WI_HOLE_SHOTS.length - 1].to}, not ${TOTAL}`);

// ---------------------------------------------------------------- captions (What If style: Montserrat Black 72)
const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
/** no captions where a title shows the same words */
const HIDE: [number, number][] = [[W.four - 2, W.squeezed - 2], [W.spaghetti - 6, SEG.s6 + 2], [W.ten - 2, W.through - 3]];
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
export const WiHoleCaptions: React.FC = () => {
  const f = useCurrentFrame();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => { loadFont().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  if (!ready || f < SEG.s2 || HIDE.some(([a, b]) => f >= a && f < b)) return null;      // no captions under the opening question (the same words are the title)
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

// ---------------------------------------------------------------- the countdown: 0:30 at "thirty", one tick per real second
const TFONT = "WiTitle";   // loaded by useTitleFont (tenmil/titles.tsx)
const extrude = (c: string, n: number) => Array.from({ length: n }, (_, i) => `${i * 0.5 + 0.5}px ${i + 1}px 0 ${c}`).join(", ") + ", 4px 12px 14px rgba(0,0,0,0.55)";
const Countdown: React.FC = () => {
  const f = useCurrentFrame();
  const ready = useTitleFont();
  if (!ready || f < W.thirty || f >= SEG.s9) return null;
  const t0 = f - W.thirty, s = 30 - Math.floor(t0 / 30), k = t0 % 30;
  const big = t0 < 44;                                   // lands big, then shrinks up into the header place
  const u = interpolate(t0, [44, 58], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), e = u * u * (3 - 2 * u);
  const pop = t0 < 6 ? [1.7, 1.4, 1.12, 0.96, 1.02, 1][t0] : k < 4 && t0 >= 30 ? [1.07, 1.05, 1.03, 1.01][k] : 1;
  const size = 190 - 86 * e, P = PAL.red;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: (big ? 290 : 290 - 170 * e), left: 0, right: 0, display: "flex", justifyContent: "center", transform: `rotate(-2deg) scale(${pop})` }}>
        {`0:${String(s).padStart(2, "0")}`.split("").map((ch, i) => (
          <span key={i} style={{ fontFamily: TFONT, fontSize: size, lineHeight: 1, color: P.fill, WebkitTextStroke: `${Math.round(size / 19)}px ${P.stroke}`, paintOrder: "stroke fill",
            textShadow: extrude(P.ext, Math.round(size / 12.5)), display: "inline-block", width: ch === ":" ? size * 0.3 : size * 0.6, textAlign: "center" }}>{ch}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- motion titles (channel style, tenmil/titles.tsx)
const Titles: React.FC = () => {
  const ready = useTitleFont();
  if (!ready) return null;
  return (
    <>
      <Slam at={0} until={SEG.s2 - 2} y={235} size={104} pal={PAL.white} rot={-3} text="WHAT IF YOU" />
      <Slam at={W.sucked - 3} until={SEG.s2 - 2} y={350} size={100} pal={PAL.white} rot={-3} text="GOT SUCKED INTO" />
      <Slam at={W.black1} until={SEG.s2 - 2} y={465} size={134} pal={PAL.yellow} rot={-3} text="A BLACK HOLE?" />
      <Slam at={W.four} until={W.squeezed + 26} y={270} size={172} pal={PAL.yellow} rot={-3} text="4,000,000" />
      <Slam at={W.suns} until={W.squeezed + 26} y={445} size={172} pal={PAL.yellow} rot={-3} text="SUNS" />
      <Slam at={W.spaghetti} until={SEG.s6 - 2} y={238} size={112} pal={PAL.yellow} rot={-3} text="SPAGHETTIFICATION" />
      <Slam at={W.ten} until={W.through - 6} y={290} size={136} pal={PAL.yellow} rot={-3} text="10 YEARS AGO" />
      <Slam at={W.yourself + 22} until={TOTAL + 10} y={300} size={190} pal={PAL.red} rot={-3} text="PART 2" />
    </>
  );
};

// the picture fades to black at the end
const FadeOut: React.FC = () => {
  const f = useCurrentFrame();
  const a = interpolate(f, [TOTAL - 14, TOTAL - 2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return a > 0 ? <AbsoluteFill style={{ background: "#000", opacity: a }} /> : null;
};

export const WiHole: React.FC<{ voice?: boolean; captions?: boolean; titles?: boolean }> = ({ voice = true, captions = false, titles = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={WI_HOLE_SHOTS} />
    <FadeOut />
    {titles ? <><Countdown /><Titles /></> : null}
    {captions ? <WiHoleCaptions /> : null}
    {voice ? <Audio src={staticFile("audio/blackhole/voice.wav")} /> : null}
  </AbsoluteFill>
);
