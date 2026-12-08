// Beat dump for the sound of What If 02 "Invisible": every frame the sound syncs to, read straight from the edit (the
// same TS modules the render uses), so a re-timed shot or a new voice take moves the sound with it. Bundled with the
// app's esbuild and run in node by beats_inv.py -> videos/02-invisible/audio/beats.json. Read-only: imports, never edits.
// Pattern of beats_ant2_dump.ts (What If 01) + the robust module loading of GlitchHistory beats_yama_dump.ts:
// beats_inv.py fills the module list below (the MODS marker) with every module of app/src/videos/invisible that
// bundles on its own, so a file still being built only loses its own data.
//   static   SEG / W / TOTAL / VOICE_END (timeline.ts, must load), the shot table (shotsAHook + shotsBArena +
//            shotsCStore + shotsDArea + shotsAFinale, whatever loads), every exported beat table of the invisible
//            modules, keyed "<module>:<name>" (any exported object of numbers: shotsB_plan B / POP, shotsC_plan C / EV,
//            shotsD_plan S / B / LIFT, shotsD D_EVENTS ...) and the numeric scalars (SLAM, SLAP, REVEAL, LEANBACK ...)
//   frames   the camera of the shot on screen + its id; the hero (position, gait: walk / run / sneak cycle time and
//            weight) from the plan functions (shotsB_plan hero1-3, shotsC_plan heroAt, shotsD_plan heroD) and the
//            private paths of shotsA / shotsA_end mirrored below; the cashier (cashierAt), the star (starDunk /
//            starRun), the corridor steward (shotsA).
// Mirrored private constants (keep in step with the shot files): shotsA S1 / H4 / Steward, shotsA_end T0 / G0 / G1 /
// frozen / SNEAK_P, shotsD_plan gate walk (f0 = B.duck + 10, T = 18, z0 = 2.85) and guards (x0 = -2.27).
// Voice v2 (2026-12-04): the shot files stay in v1 frames; this dump stays in v1 frames too and adds the v2 mapping
// (HOOK_SHIFT, TOTAL_V2, WAKE_END, A1_END_V1, the new first line's beats H), the wake-up shot table + camera in v2
// frames [0, WAKE_END) and the location titles (titles.tsx, v2 frames). beats_inv.py converts everything to v2.
import { SEG, W, TOTAL, VOICE_END, FPS, HOOK_SHIFT, TOTAL_V2, WAKE_END, A1_END_V1, H } from "../../app/src/videos/invisible/timeline";

type Mod = Record<string, unknown>;
type V3 = [number, number, number];
const errors: string[] = [];
const load = (name: string, fn: () => Mod): Mod | null => {
  try { return fn(); } catch (e) { errors.push(`${name}: ${String((e as Error)?.message ?? e).slice(0, 160)}`); return null; }
};
/* eslint-disable @typescript-eslint/no-require-imports */
const MODS: Record<string, Mod | null> = {
  /*@MODS@*/
};
const RigMod = load("rig", () => require("../../app/src/cast/rig"));
const CamMod = load("camera", () => require("../../app/src/engine/camera"))!;
const WALK = (RigMod?.WALK as { period: number; speed: number }) ?? { period: 1.0, speed: 1.22 };
const RUN = (RigMod?.RUN as { period: number; speed: number }) ?? { period: 0.66, speed: 3.1 };

// ---------------------------------------------------------------- the shot table
type ShotT = { id: string; from: number; to: number; xfade?: number; fov?: number; cam: unknown[]; kicks?: unknown };
const PARTS: [string, string][] = [["shotsA", "shotsAHook"], ["shotsB", "shotsBArena"], ["shotsC", "shotsCStore"], ["shotsD", "shotsDArea"], ["shotsA_end", "shotsAFinale"]];
const SHOTS: ShotT[] = [];
for (const [m, fn] of PARTS) {
  const mod = MODS[m];
  if (!mod || typeof mod[fn] !== "function") { errors.push(`shot table ${m}.${fn} missing`); continue; }
  try { SHOTS.push(...(mod[fn] as () => ShotT[])()); } catch (e) { errors.push(`${m}.${fn}(): ${String((e as Error)?.message ?? e).slice(0, 160)}`); }
}
SHOTS.sort((a, b) => a.from - b.from);

// ---------------------------------------------------------------- beat tables: every exported object of numbers
const tables: Record<string, Record<string, number>> = {};
const scalars: Record<string, number> = {};
for (const [file, m] of Object.entries(MODS)) {
  if (!m) continue;
  for (const [k, v] of Object.entries(m)) {
    if (typeof v === "number" && Number.isFinite(v) && /^[A-Z][A-Z0-9_]*$/.test(k)) scalars[`${file}:${k}`] = v;
    else if (v && typeof v === "object" && !Array.isArray(v)) {
      const nums: Record<string, number> = {};
      for (const [kk, vv] of Object.entries(v as Record<string, unknown>)) {
        if (typeof vv === "number" && Number.isFinite(vv)) nums[kk] = vv;
        else if (Array.isArray(vv) && vv.length >= 2 && vv.length <= 4 && vv.every((x) => typeof x === "number")) vv.forEach((x, i) => { nums[`${kk}${i}`] = x as number; });
      }
      const nk = Object.keys(nums).length, all = Object.keys(v as object).length;
      if (nk >= 2 && nk >= 0.6 * all) tables[`${file}:${k}`] = nums;   // a beat table (not a spec / material / pose object)
    }
  }
}
const tab = (file: string, name: string) => tables[`${file}:${name}`] ?? {};

// ---------------------------------------------------------------- gaits
type G = { t: number; w: number } | null;
type Gait = { walk: G; run: G; sneak: G; sneakP?: number };
const GAITS = ["walk", "run"];
const LEG_MASKS = new Set(["all", "legs", undefined]);
const r4 = (x: number) => +(+x).toFixed(4);
const r3 = (v: ArrayLike<number>): V3 => [0, 1, 2].map((i) => +(+v[i]).toFixed(3)) as V3;
/** walk / run layers of a PoseInput (string, layer object or array of layers) with their effective leg weight */
function gait(pose: unknown, t: number): Gait {
  const L = (Array.isArray(pose) ? pose : [pose]).map((x) => (typeof x === "object" && x !== null && "pose" in (x as object) ? (x as { pose: unknown; w?: number; t?: number; mask?: string }) : { pose: x } as { pose: unknown; w?: number; t?: number; mask?: string }));
  const out: Gait = { walk: null, run: null, sneak: null };
  L.forEach((o, i) => {
    const w = Math.max(0, Math.min(1, o.w ?? 1)), legs = LEG_MASKS.has(o.mask) || /leg|lower/i.test(o.mask ?? "");
    if (i > 0 && legs && !GAITS.includes(o.pose as string)) for (const k of GAITS) { const g = out[k as "walk" | "run"]; if (g) g.w *= 1 - w; }
    if (GAITS.includes(o.pose as string) && legs) out[o.pose as "walk" | "run"] = { t: r4(o.t ?? t), w: w };
  });
  for (const k of GAITS) { const g = out[k as "walk" | "run"]; if (g) g.w = r4(g.w); }
  return out;
}
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const u = clamp01((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const none: Gait = { walk: null, run: null, sneak: null };
const call = <T,>(m: string, fn: string, ...a: unknown[]): T | null => {
  const f = MODS[m]?.[fn];
  if (typeof f !== "function") return null;
  try { return (f as (...x: unknown[]) => T)(...a); } catch (e) { if (errors.length < 60) errors.push(`${m}.${fn}(${a[0]}): ${String((e as Error)?.message ?? e).slice(0, 120)}`); return null; }
};

// ---------------------------------------------------------------- per-segment people
type HS = { pose: unknown; t: number; position?: V3; pos?: V3 };
const S1 = { a2: 50, a3: 75, a4: 97 };                 // shotsA (private)
const Bb = tab("shotsB_plan", "B"), Dd = tab("shotsD_plan", "B"), DS = tab("shotsD_plan", "S"), Cc = tab("shotsC_plan", "C");
const SNEAK_D = (MODS.shotsD_plan?.SNEAK_PERIOD as number) ?? 0.84;
const SNEAK_P = 1.5;                                      // shotsA_end (private)
const FIN_SPEED = (MODS.shotsA_end?.SNEAK_SPEED as number) ?? 0.62;
// shotsA_end hero tiptoe time (frozen while she glances at the door)
const G0 = W.phone - 7, G1 = G0 + 20, T0 = 1494;
const frozen = (f: number) => ss(G0 - 2, G0 + 4, f) * (1 - ss(G1 - 4, G1 + 2, f));
const finT: number[] = [];
{ let tt = 0; for (let k = 0; k <= TOTAL + 2; k++) { finT.push(tt); if (k >= T0) tt += (1 - frozen(k)) / 30; } }

function hero(f: number): { pos: V3 | null; g: Gait } {
  if (f < SEG.arena) {
    if (f >= S1.a4) {                                     // A4: down the corridor
      const pos: V3 = [9.45, 0, -12.6 - ((f - S1.a4) / 30) * WALK.speed * 0.95];
      return { pos, g: { ...none, walk: { t: r4((f / 30) * 0.95), w: 1 } } };
    }
    if (f >= S1.a3) {                                     // A3: the step through the door
      const step = ss(W.locks + 8, S1.a4 + 4, f);
      return { pos: [9.25, 0, -11.15 - 0.55 * step], g: { ...none, walk: step > 0.01 ? { t: r4(f / 30), w: r4(step * 0.6) } : null } };
    }
    return { pos: f < S1.a2 ? [-0.9, 0, -4.0] : [2.78, 0, -9.38], g: none };
  }
  if (f < SEG.store) {
    const fn = f < Bb.s2 ? "hero1" : f < Bb.s3 ? "hero2" : f < Bb.s4 ? "hero3" : null;
    if (!fn) { const p = MODS.shotsB_plan?.HERO_SEAT as { position?: V3 } | undefined; return { pos: p?.position ?? null, g: none }; }
    const h = call<HS>("shotsB_plan", fn, f);
    if (!h) return { pos: null, g: none };
    const g = fn === "hero2" ? { ...none, walk: { t: r4(h.t), w: 1 } } : gait(h.pose, h.t);
    return { pos: (h.position ?? null) as V3 | null, g };
  }
  if (f < SEG.area) {
    const h = call<HS>("shotsC_plan", "heroAt", f);
    return h ? { pos: h.pos as V3, g: gait(h.pose, h.t) } : { pos: null, g: none };
  }
  if (f < SEG.finale) {
    const h = call<HS>("shotsD_plan", "heroD", f);
    if (!h) return { pos: null, g: none };
    const pos = h.pos as V3;
    if (f < DS.guards) {                                  // the gate: walk cycle follows the distance (duckWalk(tw, w))
      const tw = (2.85 - pos[2]) / 1.22;
      return { pos, g: { ...none, walk: { t: r4(tw), w: r4(1 - ss(Dd.duck + 12, Dd.duck + 28, f)) } } };
    }
    if (f < DS.lift) {                                    // the guards: tiptoe sneak (sneak(tt)), frozen after the sneeze
      const tt = (-2.27 - pos[0]) / 1.0;
      return { pos, g: { ...none, sneak: { t: r4(tt), w: 1 }, sneakP: SNEAK_D } };
    }
    return { pos, g: gait(h.pose, h.t) };
  }
  // finale: tiptoe sneak (shotsA_end sneak(t), period SNEAK_P), from T0
  if (f >= T0 && f < (W.hell ?? TOTAL)) return { pos: null, g: { ...none, sneak: { t: r4(finT[f]), w: 1 }, sneakP: SNEAK_P } };
  return { pos: null, g: none };
}
void FIN_SPEED;

function others(f: number) {
  const o: Record<string, { pos: V3 | null; g: Gait } | null> = { cashier: null, star: null, steward: null };
  if (f >= S1.a4 && f < SEG.arena) {                      // the steward walking up the corridor (shotsA Steward)
    const t = (f - S1.a4) / 30;
    o.steward = { pos: [10.45, 0, -14.2 + t * WALK.speed * 0.9], g: { ...none, walk: { t: r4(t * 0.9 + 0.3), w: 1 } } };
  }
  if (f >= SEG.arena && f < SEG.store && Bb.s4 !== undefined) {
    const fn = f >= Bb.s4 && f < Bb.s5 ? "starDunk" : f >= Bb.s5 && f < Bb.s6 ? "starRun" : null;
    if (fn) { const h = call<HS>("shotsB_plan", fn, f); if (h) o.star = { pos: (h.position ?? null) as V3 | null, g: gait(h.pose, h.t) }; }
  }
  if (f >= SEG.store - 2 && f < SEG.area + 12) {
    const h = call<HS>("shotsC_plan", "cashierAt", f);
    if (h) o.cashier = { pos: h.pos as V3, g: gait(h.pose, h.t) };
  }
  return o;
}

// ---------------------------------------------------------------- per frame
type Cam = { pos: ArrayLike<number>; look: ArrayLike<number>; fov: number };
const camOf = (s: ShotT, f: number): Cam => {
  const c = (CamMod.cameraAt as (...a: unknown[]) => Cam)(s.cam, f, s.kicks);
  if (s.fov && !(s.cam as { fov?: number }[]).some((k) => k.fov !== undefined)) c.fov = s.fov;
  return c;
};
const layers = (f: number): { shot: ShotT; alpha: number }[] => {
  const i = SHOTS.findIndex((s) => f >= s.from && f < s.to);
  if (i < 0) return [];
  const s = SHOTS[i];
  if (i > 0 && s.xfade && f < s.from + s.xfade && SHOTS[i - 1].to === s.from) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.from + 1) / (s.xfade + 1) }];
  return [{ shot: s, alpha: 1 }];
};
const F: Record<string, unknown[]> = { cam: [], shot: [], hero: [], cashier: [], star: [], steward: [] };
for (let f = 0; f < TOTAL; f++) {
  const L = layers(f);
  if (!L.length) { F.cam.push(null); F.shot.push([null, 0]); }
  else {
    const top = L[L.length - 1];
    try { const c = camOf(top.shot, f); F.cam.push([r3(c.pos), r3(c.look), +(+c.fov).toFixed(2)]); } catch { F.cam.push(null); }
    F.shot.push([top.shot.id, +top.alpha.toFixed(3)]);
  }
  const h = hero(f);
  F.hero.push({ pos: h.pos ? r3(h.pos) : null, ...h.g });
  const o = others(f);
  for (const k of ["cashier", "star", "steward"]) { const x = o[k]; F[k].push(x ? { pos: x.pos ? r3(x.pos) : null, ...x.g } : null); }
}
// ---------------------------------------------------------------- voice v2: the wake-up shot(s) [0, WAKE_END) in v2 frames
const WAKE: ShotT[] = [];
{
  const m = MODS.shotsA_wake;
  if (m && typeof m.shotsAWake === "function") { try { WAKE.push(...(m.shotsAWake as () => ShotT[])()); } catch (e) { errors.push(`shotsAWake(): ${String((e as Error)?.message ?? e).slice(0, 160)}`); } }
  else errors.push("wake shot table shotsA_wake.shotsAWake missing");
}
const WF: Record<string, unknown[]> = { cam: [], shot: [] };
for (let f = 0; f < WAKE_END; f++) {
  const i = WAKE.findIndex((s) => f >= s.from && f < s.to);
  if (i < 0) { WF.cam.push(null); WF.shot.push([null, 0]); continue; }
  const s = WAKE[i];
  try { const c = camOf(s, f); WF.cam.push([r3(c.pos), r3(c.look), +(+c.fov).toFixed(2)]); } catch { WF.cam.push(null); }
  WF.shot.push([s.id, 1]);
}
const TITLES = ((MODS.titles?.TITLES as { lines: string[]; f0: number; f1: number }[]) ?? []).map((t) => ({ text: t.lines.join(" "), f0: t.f0, f1: t.f1 }));
console.log(JSON.stringify({
  FPS, SEG, W, TOTAL, VOICE_END, WALK, RUN, SNEAK: { D: SNEAK_D, A: SNEAK_P }, errors,
  HOOK_SHIFT, TOTAL_V2, WAKE_END, A1_END_V1, H, titles: TITLES,
  wake: { shots: WAKE.map((s) => [s.id, s.from, s.to, s.xfade ?? 0]), frames: WF },
  mods: Object.entries(MODS).filter(([, m]) => m).map(([k]) => k),
  shots: SHOTS.map((s) => [s.id, s.from, s.to, s.xfade ?? 0]),
  tables, scalars,
  frames: F,
}));
