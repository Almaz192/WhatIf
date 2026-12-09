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
import { shotsA2 } from "./shotsA2";
import { shotsB2 } from "./shotsB2";
import { shotsC2 } from "./shotsC2";
import { TOTAL, W2, SEG2, MAP } from "./timeline2";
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
// Draft 2 (2026-12-09): voice v2 re-uses the v1 audio around three edits, so every kept draft-1 shot (written in v1
// time, timeline.ts) is moved by its MAP piece's offset and clipped to that piece; the first shot of a piece starts at
// the piece's start. Dropped: the old montage (B3a-e) and A15. New shots (v2 time):
// shotsB2 (montage), shotsC2 (rich and happy), shotsA2 (the sad final shot).
const DROP = new Set(["B3a-curls", "B3b-guitar", "B3c-read", "B3d-binge", "B3e-cook", "A15-eyebrow"]);
const sh = (v: unknown, d: number): unknown => (typeof v === "function" ? (f: number) => (v as (f: number) => unknown)(f - d) : v);
function shiftShot(s: Shot, d: number, from: number, to: number): Shot {
  if (d === 0) return { ...s, from, to };
  return {
    ...s, from, to,
    cam: s.cam.map((k) => ({ ...k, f: k.f + d, pos: sh(k.pos, d), look: sh(k.look, d), fov: sh(k.fov, d), roll: sh(k.roll, d) }) as typeof k),
    kicks: s.kicks?.map(([f, k]) => [f + d, k] as [number, number]),
    grade: sh(s.grade, d) as Shot["grade"], bloom: sh(s.bloom, d) as Shot["bloom"],
    dof: s.dof ? ({ ...s.dof, blur: sh(s.dof.blur, d), focus: sh(s.dof.focus, d) } as Shot["dof"]) : undefined,
    // a piece's first shot may start a frame or two before its own `from` (the piece boundary): hold its first frame
    scene: (c) => s.scene({ ...c, f: Math.max(c.f - d, s.from) }),
    overlay: s.overlay ? (c) => s.overlay!({ ...c, f: c.f - d }) : undefined,
  };
}
const OLD = [...shotsA(), ...shotsB(), ...shotsC(), ...shotsD(), ...shotsE()].filter((s) => !DROP.has(s.id)).sort((a, b) => a.from - b.from);
const MOVED: Shot[] = MAP.flatMap((m) => {
  const d = m.at - m.from;
  // shots inside the piece; a sliver of < 3 frames left over from a shot that belongs to the previous piece is dropped
  const inP = OLD.filter((s) => Math.min(s.to, m.to) - Math.max(s.from, m.from) >= 3);
  const nextAt = MAP[MAP.indexOf(m) + 1]?.at;
  return inP.map((s, i) => {
    const from = i === 0 ? m.at : s.from + d;
    let to = Math.min(s.to, m.to) + d;
    if (i === inP.length - 1 && nextAt === undefined) to = s.to + d;
    return shiftShot(s, d, from, to);
  });
}).filter((s) => s.to > s.from);
export const WI_SLEEP_SHOTS: Shot[] = [...MOVED, ...shotsA2(), ...shotsB2(), ...shotsC2()]
  .map((s) => ({ ...s, xfade: undefined, scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> }))
  .sort((a, b) => a.from - b.from);
for (let i = 0; i < WI_SLEEP_SHOTS.length - 1; i++) {
  const a = WI_SLEEP_SHOTS[i], b = WI_SLEEP_SHOTS[i + 1];
  if (a.to > b.from) WI_SLEEP_SHOTS[i] = { ...a, to: b.from };
}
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
  // no captions where the same words are already on screen at the top: the opening question (the header title) and
  // the final question + "Follow for more" (owner, draft 1 notes)
  if (f < W2.three - 2 || f >= W2.would - 2) return null;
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

// ---------------------------------------------------------------- header: title + the awake counter (owner, draft 1)
// Every video now opens with a header at the top. Here: the title "WHAT IF YOU NEVER SLEPT?" and a counter of his age
// and the hours he has been awake (never asleep: age x 8760 h), counting from 20 to 70 as the story ages him, to the
// end. At the final question the title line gives way to the question; the counter stays (AGE 70 . 613,200 h).
const AGE_KEYS: [number, number][] = [
  [0, 20], [SEG2.montage, 20.4], [SEG2.diner, 24], [W2.marry, 27], [W2.daughter, 30], [SEG2.rich, 33], [W2.happyEnd, 40],
  [W2.monday, 48], [SEG2.late, 52], [W2.seventy, 70],
];
export const ageAt = (f: number) => {
  for (let i = 1; i < AGE_KEYS.length; i++) {
    const [f0, a0] = AGE_KEYS[i - 1], [f1, a1] = AGE_KEYS[i];
    if (f < f1) return a0 + (a1 - a0) * Math.max(0, (f - f0) / (f1 - f0));
  }
  return AGE_KEYS[AGE_KEYS.length - 1][1];
};
// Owner on draft 2: the header must look like the final titles (the channel's 3D title style), and the title line
// shows only at the start. So: the opening "WHAT IF YOU NEVER SLEPT?" slams in the title band over the first line
// (no captions there), and the counter stays on top for the whole video in the same title style.
const TFONT = "WiTitle";   // loaded by useTitleFont (tenmil/titles.tsx)
const tExtrude = (c: string, n: number) => Array.from({ length: n }, (_, i) => `${i * 0.5 + 0.5}px ${i + 1}px 0 ${c}`).join(", ") + ", 4px 12px 14px rgba(0,0,0,0.55)";
const tLetters = (p: { fill: string; stroke: string; ext: string }, size: number): React.CSSProperties => ({
  fontFamily: TFONT, fontSize: size, lineHeight: 1, color: p.fill, WebkitTextStroke: `${Math.round(size / 19)}px ${p.stroke}`,
  paintOrder: "stroke fill", textShadow: tExtrude(p.ext, Math.round(size / 12.5)), letterSpacing: 2, whiteSpace: "nowrap",
});
/** digits in fixed-width cells so the ticking number does not wobble */
const Digits: React.FC<{ text: string; size: number; pal: { fill: string; stroke: string; ext: string } }> = ({ text, size, pal }) => (
  <>{text.split("").map((ch, i) => (
    <span key={i} style={{ ...tLetters(pal, size), display: "inline-block", width: /[0-9]/.test(ch) ? size * 0.6 : ch === "," ? size * 0.28 : undefined, textAlign: "center", letterSpacing: 0 }}>{ch}</span>
  ))}</>
);
const Header: React.FC = () => {
  const f = useCurrentFrame();
  const ready = useTitleFont();
  if (!ready) return null;
  const age = ageAt(f), hours = Math.round(age * 8760);
  const pop = [0.35, 0.8, 1.14, 1.08, 0.98, 1.0][f] ?? 1;
  const ageBump = (() => { const i = AGE_KEYS.findIndex(([k]) => f >= k && f < k + 5); return i > 0 ? [1.14, 1.09, 1.05, 1.02, 1][f - AGE_KEYS[i][0]] : 1; })();
  const S = 66;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 118, left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "baseline", gap: 30, transform: `rotate(-2deg) scale(${pop})` }}>
        <span style={{ display: "inline-block", transform: `scale(${ageBump})` }}>
          <span style={tLetters(PAL.white, S)}>AGE </span><Digits text={String(Math.floor(age))} size={S} pal={PAL.yellow} />
        </span>
        <span>
          <span style={tLetters(PAL.white, S)}>AWAKE </span><Digits text={hours.toLocaleString("en-US")} size={S} pal={PAL.money} /><span style={tLetters(PAL.money, S)}> H</span>
        </span>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- motion titles (channel style, tenmil/titles.tsx)
// Under the header now (band y 330-760). "3 AM", "+8 HOURS", MONDAY -> TUESDAY, "+23 YEARS", the final question.
const Titles: React.FC = () => {
  const ready = useTitleFont();
  if (!ready) return null;
  return (
    <>
      <Slam at={0} until={W2.three - 6} y={330} size={120} pal={PAL.white} rot={-3} slam={false}
        words={[{ text: "WHAT", at: 0 }, { text: "IF", at: 4 }, { text: "YOU", at: 8 }]} />
      <Slam at={14} until={W2.three - 6} y={470} size={135} pal={PAL.yellow} rot={-3} text="NEVER SLEPT?" />
      <Slam at={W2.three} until={W2.burglar - 4} y={330} size={150} pal={PAL.yellow} rot={-4}
        words={[{ text: "3", at: W2.three }, { text: "AM", at: W2.am }]} />
      <Slam at={W2.eight - 2} until={SEG2.montage - 6} y={330} size={140} pal={PAL.money} rot={-3} text="+8 HOURS" />
      <Slam at={W2.monday} until={W2.tuesday - 3} y={340} size={130} pal={PAL.white} rot={-3} text="MONDAY" />
      <Slam at={W2.tuesday} until={W2.tuesdayEnd + 4} y={340} size={130} pal={PAL.yellow} rot={3} text="TUESDAY" />
      <Slam at={W2.twentyThree} until={W2.alone - 2} y={330} size={150} pal={PAL.yellow} rot={-3} text="+23 YEARS" />
      <Slam at={W2.would} until={TOTAL} y={300} size={96} pal={PAL.white} rot={-2} slam={false}
        words={[{ text: "WOULD", at: W2.would }, { text: "YOU", at: W2.would + 4 }, { text: "GIVE", at: W2.giveUp }, { text: "UP", at: W2.giveUp + 5 }]} />
      <Slam at={W2.sleep3} until={TOTAL} y={410} size={130} pal={PAL.yellow} rot={-2} text="SLEEP?" />
      <Slam at={W2.sleep3End + 2} until={TOTAL} y={580} size={130} pal={PAL.money} rot={-6} slam={false}
        words={[{ text: "YES", at: W2.sleep3End + 2 }, { text: "/", at: W2.sleep3End + 7 }]} />
      <Slam at={W2.sleep3End + 9} until={TOTAL} y={700} size={130} pal={PAL.red} rot={5} text="NO" />
    </>
  );
};

// ---------------------------------------------------------------- "Follow for more" sign (owner, draft 1 notes)
const Follow: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - W2.follow;
  if (t < 0) return null;
  const k = [0.3, 0.75, 1.12, 1.06, 0.97, 1.0][t] ?? 1 + 0.035 * Math.sin((t - 6) * 0.35);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 1420, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{
          transform: `scale(${k})`, display: "flex", alignItems: "center", gap: 22, padding: "22px 48px 24px 34px", borderRadius: 999,
          background: "#ff3b30", border: "7px solid #fff", boxShadow: "0 12px 30px rgba(0,0,0,0.6)",
          fontFamily: FAMILY, fontWeight: 900, fontSize: 64, color: "#fff", letterSpacing: 1,
        }}>
          <span style={{ display: "inline-flex", width: 70, height: 70, borderRadius: 999, background: "#fff", color: "#ff3b30", alignItems: "center", justifyContent: "center", fontSize: 70, lineHeight: 1, paddingBottom: 6 }}>+</span>
          FOLLOW FOR MORE
        </div>
      </div>
    </AbsoluteFill>
  );
};

// the picture fades to black at the end; the header, the question and the Follow sign stay on top of the black
const FadeOut: React.FC = () => {
  const f = useCurrentFrame();
  const a = interpolate(f, [TOTAL - 26, TOTAL - 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return a > 0 ? <AbsoluteFill style={{ background: "#000", opacity: a }} /> : null;
};

export const WiSleep: React.FC<{ voice?: boolean; captions?: boolean; titles?: boolean }> = ({ voice = true, captions = false, titles = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={WI_SLEEP_SHOTS} />
    <FadeOut />
    {titles ? <><Header /><Titles /><Follow /></> : null}
    {captions ? <WiSleepCaptions /> : null}
    {voice ? <Audio src={staticFile("audio/sleep/voice.wav")} /> : null}
  </AbsoluteFill>
);
