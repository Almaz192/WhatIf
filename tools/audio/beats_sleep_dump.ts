// What If 05 "No Sleep" draft 2: dump of the edit for the sound (bundled by beats_sleep.py with the app's esbuild, run in node).
// Prints the v1 timeline (timeline.ts: SEG / W of the draft-1 audio, in which most cues are authored), the v2 timeline (timeline2.ts:
// SEG2 / W2 / TOTAL / VOICE_END / MAP) and the merged shot table in v2 time (the draft-1 shots moved with MAP like WiSleep.tsx does,
// + shotsA2 / shotsB2 / shotsC2) as JSON.
import { SEG, W } from "../../app/src/videos/sleep/timeline";
import { SEG2, W2, TOTAL, VOICE_END, TAIL, FPS, MAP } from "../../app/src/videos/sleep/timeline2";

type Mod = Record<string, unknown>;
type ShotT = { id: string; from: number; to: number; xfade?: number };
const errors: string[] = [];
const load = (name: string, fn: () => Mod): Mod | null => {
  try { return fn(); } catch (e) { errors.push(`${name}: ${String(e).slice(0, 200)}`); return null; }
};
const MODS: Record<string, Mod | null> = {
  /*@MODS@*/
};
const call = (m: string): ShotT[] => {
  const f = MODS[m]?.[m];
  if (typeof f !== "function") { errors.push(`${m}.${m} missing`); return []; }
  try { return (f as () => ShotT[])(); } catch (e) { errors.push(`${m}.${m}(): ${String(e).slice(0, 200)}`); return []; }
};
const DROP = new Set(["B3a-curls", "B3b-guitar", "B3c-read", "B3d-binge", "B3e-cook", "A15-eyebrow"]);
const OLD = [...call("shotsA"), ...call("shotsB"), ...call("shotsC"), ...call("shotsD"), ...call("shotsE")].filter((s) => !DROP.has(s.id)).sort((a, b) => a.from - b.from);
const MOVED: ShotT[] = MAP.flatMap((m) => {
  const d = m.at - m.from;
  const inP = OLD.filter((s) => s.to > m.from && s.from < m.to);
  const nextAt = MAP[MAP.indexOf(m) + 1]?.at;
  return inP.map((s, i) => {
    const from = i === 0 ? m.at : s.from + d;
    let to = Math.min(s.to, m.to) + d;
    if (i === inP.length - 1 && nextAt === undefined) to = s.to + d;
    return { id: s.id, from, to };
  });
}).filter((s) => s.to > s.from);
const SHOTS: ShotT[] = [...MOVED, ...call("shotsA2"), ...call("shotsB2"), ...call("shotsC2")].sort((a, b) => a.from - b.from);
console.log(JSON.stringify({
  FPS, SEG, W, SEG2, W2, MAP, TOTAL, VOICE_END, TAIL, errors, EVC: {},
  mods: Object.entries(MODS).filter(([, m]) => m).map(([k]) => k),
  shots: SHOTS.map((s) => [s.id, s.from, s.to, s.xfade ?? 0]),
}));
