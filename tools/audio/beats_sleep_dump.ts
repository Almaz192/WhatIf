// What If 05 "No Sleep": dump of the edit for the sound (bundled by beats_sleep.py with the app's esbuild, run in node).
// Prints the timeline (SEG / W / TOTAL / VOICE_END) and the merged shot table of WiSleep (shotsA-E) as JSON.
import { SEG, W, TOTAL, VOICE_END, TAIL, FPS } from "../../app/src/videos/sleep/timeline";

type Mod = Record<string, unknown>;
type ShotT = { id: string; from: number; to: number; xfade?: number };
const errors: string[] = [];
const load = (name: string, fn: () => Mod): Mod | null => {
  try { return fn(); } catch (e) { errors.push(`${name}: ${String(e).slice(0, 200)}`); return null; }
};
const MODS: Record<string, Mod | null> = {
  /*@MODS@*/
};
const SHOTS: ShotT[] = [];
for (const m of ["shotsA", "shotsB", "shotsC", "shotsD", "shotsE"] as const) {
  const f = MODS[m]?.[m];
  if (typeof f !== "function") { errors.push(`${m}.${m} missing`); continue; }
  try { SHOTS.push(...(f as () => ShotT[])()); } catch (e) { errors.push(`${m}.${m}(): ${String(e).slice(0, 200)}`); }
}
SHOTS.sort((a, b) => a.from - b.from);
console.log(JSON.stringify({
  FPS, SEG, W, TOTAL, VOICE_END, TAIL, errors, EVC: {},
  mods: Object.entries(MODS).filter(([, m]) => m).map(([k]) => k),
  shots: SHOTS.map((s) => [s.id, s.from, s.to, s.xfade ?? 0]),
}));
