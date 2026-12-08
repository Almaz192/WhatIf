// What If 04 "Ten Million": dump of the edit for the sound (bundled by beats_ten.py with the app's esbuild, run in
// node). Prints the timeline (SEG / W / TOTAL / VOICE_END) and the merged shot table of WiTen (shotsA-D) + agent C's event table (shotsC_plan EV) as JSON.
// beats_ten.py fills the module list below (the MODS marker) with the shot modules that bundle.
import { SEG, W, TOTAL, VOICE_END, TAIL, FPS } from "../../app/src/videos/tenmil/timeline";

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
for (const [m, fn] of [["shotsA", "shotsA"], ["shotsB", "shotsB"], ["shotsC", "shotsC"], ["shotsD", "shotsD"]] as const) {
  const f = MODS[m]?.[fn];
  if (typeof f !== "function") { errors.push(`${m}.${fn} missing`); continue; }
  try { SHOTS.push(...(f as () => ShotT[])()); } catch (e) { errors.push(`${m}.${fn}(): ${String(e).slice(0, 200)}`); }
}
SHOTS.sort((a, b) => a.from - b.from);
const plan = MODS["shotsC_plan"] as { EV?: Record<string, number> } | null;
const EVC: Record<string, number> = plan?.EV ?? {};
console.log(JSON.stringify({
  FPS, SEG, W, TOTAL, VOICE_END, TAIL, errors, EVC,
  mods: Object.entries(MODS).filter(([, m]) => m).map(([k]) => k),
  shots: SHOTS.map((s) => [s.id, s.from, s.to, s.xfade ?? 0]),
}));
