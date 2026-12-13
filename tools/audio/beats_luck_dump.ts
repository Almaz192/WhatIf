// What If 08 "Infinite Luck": dump of the edit for the sound (bundled by beats_luck.py with the app's esbuild, run in node).
// Prints the timeline (timeline.ts: SEG / W / TOTAL / VOICE_END / TAIL) and the shot table of WiLuck (shotsA, shotsB) as JSON.
import { SEG, W, TOTAL, VOICE_END, TAIL, FPS, EXT, TOTAL_NEW } from "../../app/src/videos/luck/timeline";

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
const SHOTS: ShotT[] = [...call("shotsA"), ...call("shotsB")].sort((a, b) => a.from - b.from);
console.log(JSON.stringify({
  FPS, SEG, W, TOTAL, VOICE_END, TAIL, EXT, TOTAL_NEW, errors, EVC: {},
  mods: Object.entries(MODS).filter(([, m]) => m).map(([k]) => k),
  shots: SHOTS.map((s) => [s.id, s.from, s.to, s.xfade ?? 0]),
}));
