// What If 08 "Infinite Luck" - the whole video: shotsA (coin, arena, the ending, the loop) + shotsB (test, garage sale,
// montage, photos, the turn), merged in time order; s17 = one shot of the two friends (draft 2: no split screen);
// + the voice (previews only; the final mix is done outside) + captions + the opening title + the WINS counter.
// Hard cuts only; no fade at the end (the last shot loops into frame 0). Coordinator file: agents do not edit it.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, Sequence, staticFile, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "../../engine/Stage";
import { useSceneState } from "../../engine/assets";
import { shotsA, friends17, extA } from "./shotsA";
import { shotsB, extB } from "./shotsB";
import { TOTAL, W, SEG, WINS_STEPS, EXT, TOTAL_NEW, locate } from "./timeline";
import { PAL, Slam, useTitleFont } from "../tenmil/titles";
import CAPS from "../../../../videos/08-infinite-luck/captions_v2/captions.json";   // draft 3: words_v2 (voice with the ext pauses)

export const WI_LUCK_FRAMES = TOTAL_NEW;   // draft 3: + the ext windows (timeline.ts EXT)
// every shot starts from a clean scene (What If 05 lesson)
const SceneReset: React.FC = () => {
  const scene = useThree((s) => s.scene);
  useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null }));
  return null;
};
const clean = (s: Shot): Shot => ({ ...s, xfade: undefined, scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> });
const MAIN: Shot[] = [...shotsA(), friends17, ...shotsB()].map(clean).sort((a, b) => a.from - b.from);
// coverage check: the shots tile [0, TOTAL) (draft 2: s17 is one full-frame shot, no split screen)
MAIN.forEach((s, i) => {
  const prev = i ? MAIN[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`WiLuck: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? MAIN[i - 1].id : "the start"} (${prev})`);
});
if (MAIN[MAIN.length - 1].to !== TOTAL) throw new Error(`WiLuck: last shot ends at ${MAIN[MAIN.length - 1].to}, not ${TOTAL}`);
// draft 3: ext windows (local frames 0..len-1), each must tile its window; a missing one holds the last MAIN frame
const EXT_SHOTS: Record<string, Shot[]> = Object.fromEntries(EXT.map((e) => {
  const list = ((extA as Record<string, Shot[]>)[e.id] ?? (extB as Record<string, Shot[]>)[e.id] ?? []).map(clean).sort((a, b) => a.from - b.from);
  list.forEach((s, i) => { const prev = i ? list[i - 1].to : 0; if (s.from !== prev || s.to <= s.from) throw new Error(`WiLuck ext ${e.id}: shot ${s.id} [${s.from}, ${s.to}) does not follow ${prev}`); });
  if (list.length && list[list.length - 1].to !== e.len) throw new Error(`WiLuck ext ${e.id}: ends at ${list[list.length - 1].to}, not ${e.len}`);
  return [e.id, list];
}));

// ---------------------------------------------------------------- captions (What If style: Montserrat Black 72)
const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
const CAP_FROM = W.never - 12;    // "What if you had infinite luck?" is the title: no captions under it
export const WiLuckCaptions: React.FC = () => {
  const f = useCurrentFrame();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => { loadFont().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  if (!ready || f < CAP_FROM) return null;
  const g = (CAPS as Groups).groups.find((x) => f >= x.f0 && f < x.f1 && x.f1 > CAP_FROM);
  if (!g) return null;
  const t = f - Math.max(g.f0, CAP_FROM), pop = [0.9, 0.98, 1.04, 1.015][t] ?? 1, rise = [5, 2, 0, 0][t] ?? 0;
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

// ---------------------------------------------------------------- the WINS counter (top-left, title style; changes only on beats)
const TFONT = "WiTitle";   // loaded by useTitleFont (tenmil/titles.tsx)
type Pal = { fill: string; stroke: string; ext: string };
const tExtrude = (c: string, n: number) => Array.from({ length: n }, (_, i) => `${i * 0.5 + 0.5}px ${i + 1}px 0 ${c}`).join(", ") + ", 4px 12px 14px rgba(0,0,0,0.55)";
const tLetters = (p: Pal, size: number): React.CSSProperties => ({
  fontFamily: TFONT, fontSize: size, lineHeight: 1, color: p.fill, WebkitTextStroke: `${Math.round(size / 19)}px ${p.stroke}`,
  paintOrder: "stroke fill", textShadow: tExtrude(p.ext, Math.round(size / 12.5)), letterSpacing: 2, whiteSpace: "nowrap",
});
const Digits: React.FC<{ text: string; size: number; pal: Pal }> = ({ text, size, pal }) => (
  <>{text.split("").map((ch, i) => (
    <span key={i} style={{ ...tLetters(pal, size), display: "inline-block", width: /[0-9]/.test(ch) ? size * 0.6 : ch === "," ? size * 0.28 : undefined, textAlign: "center", letterSpacing: 0 }}>{ch}</span>
  ))}</>
);
const rollOf = (from: number, to: number) => (to - from > 10 ? 26 : 6);    // 3 -> 1,000 spins longer
export const winsAt = (f: number) => {
  let v = WINS_STEPS[0][1];
  for (let i = 1; i < WINS_STEPS.length; i++) {
    const [k, a] = WINS_STEPS[i], b = WINS_STEPS[i - 1][1], R = rollOf(b, a);
    if (f >= k) { const u = Math.min(1, (f - k + 1) / R); v = f >= k + R ? a : Math.round(b + (a - b) * u * u); }
  }
  return v;
};
const WinsCounter: React.FC = () => {
  const f = useCurrentFrame();
  const ready = useTitleFont();
  const f0 = WINS_STEPS[0][0], OFF0 = W.away, OFF1 = W.away + 14;       // "the counter goes out" as he walks away
  if (!ready || f < f0 || f >= OFF1) return null;
  const v = winsAt(f);
  const t0 = f - f0, pop = [0.35, 0.8, 1.14, 1.08, 0.98, 1.0][t0] ?? 1;
  const bump = (() => {
    for (let i = 1; i < WINS_STEPS.length; i++) {
      const [k, a] = WINS_STEPS[i], R = rollOf(WINS_STEPS[i - 1][1], a), t = f - k;
      if (t >= 0 && t < R + 6) return t < R ? 1.06 : [1.22, 1.12, 1.06, 1.03, 1.01, 1][t - R];
    }
    return 1;
  })();
  const red = f >= W.free, pal = red ? PAL.red : PAL.yellow, lab = red ? PAL.red : PAL.white;
  const off = f >= OFF0 ? Math.max(0, 1 - (f - OFF0) / 14) : 1;
  const S = 70;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 118, left: 56, transformOrigin: "left center", transform: `rotate(-2deg) scale(${pop * bump})`, opacity: off, filter: off < 1 ? `brightness(${0.4 + 0.6 * off})` : undefined }}>
        <span style={tLetters(lab, S)}>WINS </span><Digits text={v.toLocaleString("en-US")} size={S} pal={pal} />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- titles (channel style)
/** draft 3: the old (v1-frame) picture + overlays, with the ext windows spliced in (timeline.ts locate) */
const Retimed: React.FC<{ titles: boolean }> = ({ titles }) => {
  const F = useCurrentFrame();
  const L = locate(F);
  const ext = L.ext && EXT_SHOTS[L.ext.id].length ? EXT_SHOTS[L.ext.id] : null;
  return (
    <>
      <Sequence from={ext ? F - L.g : F - L.old} layout="none"><Shots shots={ext ?? MAIN} /></Sequence>
      {titles ? <Sequence from={F - L.old} layout="none"><WinsCounter /><Titles /></Sequence> : null}
    </>
  );
};

const Titles: React.FC = () => {
  const ready = useTitleFont();
  if (!ready) return null;
  return (
    <>
      <Slam at={-8} until={SEG.s2 - 8} y={235} size={92} pal={PAL.white} rot={-3} text="WHAT IF YOU HAD" />
      <Slam at={W.infinite - 3} until={SEG.s2 - 8} y={345} size={100} pal={PAL.yellow} rot={-3} text="INFINITE LUCK?" />
      <Slam at={W.or - 4} until={SEG.s18 - 4} y={1640} size={96} pal={PAL.yellow} rot={-3} text="COIN or FRIEND?" />
    </>
  );
};

export const WiLuck: React.FC<{ voice?: boolean; captions?: boolean; titles?: boolean }> = ({ voice = true, captions = false, titles = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Retimed titles={titles} />
    {captions ? <WiLuckCaptions /> : null}
    {voice ? <Audio src={staticFile("audio/luck/voice.wav")} /> : null}
  </AbsoluteFill>
);
