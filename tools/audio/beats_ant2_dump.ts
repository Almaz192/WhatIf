// Beat dump for the sound of What If video 01 "Ant" v2 (adapted from beats_ant_dump.ts): every frame the sound syncs to,
// read straight from the v2 edit (app/src/videos/ant2: timeline.ts SEG / TOTAL / words, shots1_plan B / hero / ant /
// ant column / walker / dog / camera, shots23_plan B / R / R_BEATS / DRUM / DB / dropState / ant, shots23_rain
// rainEvents (every drop impact), shots4_plan B / K2 / BOLT / CRAWL / centipede tracks / PUFFS / cameras, shots5_plan
// B5 / S5 / K5 / CRUMBS / ants / cameras), so a re-timed shot moves the sound with it. Bundled with the app's esbuild
// and run in node by beats_ant2.py -> videos/01-ant/audio_v2/beats.json. Read-only: imports, never edits.
// (private constants mirrored here: shots4 SPIN0/1 + WALK_IN0/1, shots23_dew ANT0/ANT1, shots1 GT_STOMP / GRATE.)
import { SEG, TOTAL, VOICE_END, FPS } from "../../app/src/videos/ant2/timeline";
import { B as B1, ARRIVE, KICKS, heroAt as hero1, antAt as ant1At, columnLead, COLUMN_V, dogAt, dogNoseAt, walkerPlaced, camAt as cam1, kAt, GIANT_ON } from "../../app/src/videos/ant2/shots1_plan";
import { B as B23, R, R_BEATS, DRUM, DB, CAM_R, CAM_D, heroRain, heroDew, antRain, dropState, bridgeAmt, dripAt, DC, FILMS } from "../../app/src/videos/ant2/shots23_plan";
import { rainEvents } from "../../app/src/videos/ant2/shots23_rain";
import {
  B as B4, A_END, BOLT0, BOLT1, K2, CRAWL0, CRAWL1, HIDE0, EXHALE, CAM_A_KEYS, CAM_B_KEYS, hero4, centiSA, centiS1, centiS2, p1On, p2On, revealA,
  PATH1, PATH2, trackAt, PUFFS, BEE_B, HA, HS,
} from "../../app/src/videos/ant2/shots4_plan";
import { B5, S5, K5, CRUMBS, CAM_A as CAM5A, CAM_C as CAM5C, CAM_D as CAM5D, CAM_F as CAM5F, hero5, ant1 as ant5, dawnAnts, frost } from "../../app/src/videos/ant2/shots5_plan";
import { cameraAt } from "../../app/src/engine/camera";
import { CENTI } from "../../app/src/cast/Centipede";
import { WALK, RUN } from "../../app/src/cast/rig";

type V3 = [number, number, number];
const r3 = (v: ArrayLike<number>): V3 => [0, 1, 2].map((i) => +(+v[i]).toFixed(3)) as V3;
const r4 = (x: number) => +(+x).toFixed(4);

// ---- the camera of each shot (the same keys the shots use)
const cam = (f: number) => {
  if (f < SEG.rain) return cam1(f);
  if (f < SEG.dew) return cameraAt(CAM_R.keys, f);
  if (f < SEG.monster) return cameraAt(CAM_D.keys, f);
  if (f < A_END) return cameraAt(CAM_A_KEYS, f);
  if (f < SEG.cold) return cameraAt(CAM_B_KEYS, f);
  if (f < S5.thermal) return cameraAt(CAM5A, f);
  if (f < S5.night) return cameraAt(CAM5C, f);
  if (f < S5.dawn) return cameraAt(CAM5D, f);
  return cameraAt(CAM5F, f);
};

// ---- the hero: walk / run / scramble layers (cycle time + effective weight on the legs)
type Layer = { pose: unknown; w?: number; mask?: string; t?: number };
const LEG_MASKS = new Set(["all", "legs"]);
const GAITS = ["walk", "run", "scramble"];
function gait(pose: unknown, t: number) {
  const L = (Array.isArray(pose) ? pose : [pose]).map((x) => (typeof x === "object" && x !== null && "pose" in (x as object) ? (x as Layer) : { pose: x } as Layer));
  const out: Record<string, { t: number; w: number } | null> = { walk: null, run: null, scramble: null };
  L.forEach((o, i) => {
    const w = Math.max(0, o.w ?? 1), mask = o.mask ?? "all";
    if (i > 0 && LEG_MASKS.has(mask) && !GAITS.includes(o.pose as string)) for (const k of GAITS) { const g = out[k]; if (g) g.w *= 1 - Math.min(1, w); }
    if (GAITS.includes(o.pose as string) && LEG_MASKS.has(mask)) out[o.pose as string] = { t: r4(o.t ?? t), w: Math.min(1, w) };
  });
  for (const k of GAITS) { const g = out[k]; if (g) g.w = r4(g.w); }
  return out;
}
const hero = (f: number): { pos: V3; k: number; pose: unknown; t: number; shiver: number } => {
  if (f < SEG.rain) { const h = hero1(f); return { pos: h.pos, k: h.k, pose: h.pose, t: h.t, shiver: 0 }; }
  if (f < SEG.dew) { const h = heroRain(f); return { pos: h.pos, k: 1, pose: h.pose, t: h.t, shiver: 0 }; }
  if (f < SEG.monster) { const h = heroDew(f); return { pos: h.pos, k: 1, pose: h.pose, t: h.t, shiver: 0 }; }
  if (f < SEG.cold) { const h = hero4(f); return { pos: h.pos, k: 1, pose: h.pose, t: h.t, shiver: h.shiver ?? 0 }; }
  const h = hero5(f); return { pos: h.pos, k: 1, pose: h.pose, t: h.t, shiver: h.shiver ?? 0 };
};

// ---- the centipede: head arc length / speed and the nearest body point to the camera, for each track
type Tr = Parameters<typeof trackAt>[0];
const near = (tr: Tr, s: number, rev: number, c: { pos: V3 } | null) => {
  let best = 1e9, bp: V3 = [0, 0, 0];
  const len = Math.min(CENTI.length, CENTI.headLen + Math.max(0, Math.min(CENTI.segs, rev)) * CENTI.segLen);
  for (let k = 0; k <= Math.ceil(len / 0.3); k++) {
    const p = trackAt(tr, s - Math.min(k * 0.3, len)).p, q: V3 = [p[0], p[1] + CENTI.bodyY, p[2]];
    if (c) { const d = Math.hypot(q[0] - c.pos[0], q[1] - c.pos[1], q[2] - c.pos[2]); if (d < best) { best = d; bp = q; } }
  }
  return [+best.toFixed(3), ...r3(bp)];
};
const spd = (s: (f: number) => number, f: number) => (s(f + 0.5) - s(f - 0.5)) * 30;

const F: Record<string, unknown[]> = {
  camPos: [], camLook: [], camFov: [], heroPos: [], heroK: [], walk: [], run: [], scramble: [], shiver: [],
  shK: [], ant1: [], ant1Pos: [], colLead: [], dog: [], dogNose: [], walker: [], walkerPos: [],
  antRain: [], drop: [], bridge: [], drip: [],
  cA: [], cB1: [], cB2: [], ant5: [], dawn: [], frost: [],
};
for (let f = 0; f < TOTAL; f++) {
  const c = cam(f);
  F.camPos.push(c ? r3(c.pos) : null); F.camLook.push(c ? r3(c.look) : null); F.camFov.push(c ? +c.fov.toFixed(2) : null);
  const h = hero(f);
  F.heroPos.push(r3(h.pos)); F.heroK.push(r4(h.k));
  const g = gait(h.pose, h.t);
  F.walk.push(g.walk); F.run.push(g.run); F.scramble.push(g.scramble); F.shiver.push(r4(h.shiver));
  F.shK.push(f < SEG.rain ? r4(kAt(f)) : 1);
  if (f < SEG.rain) {
    const a = ant1At(f);
    F.ant1.push(a.visible ? r4(a.speed) : 0); F.ant1Pos.push(a.visible ? r3(a.pos) : null); F.colLead.push(r4(columnLead(f)));
    if (f >= GIANT_ON) {
      const d = dogAt(f) as unknown as Record<string, number> & { pos: V3 };
      F.dog.push({ ears: r4(d.ears), taut: r4(d.taut), speed: r4(d.speed), body: r4(d.bodyPitch ?? 0), neck: r4(d.neckPitch ?? 0), yaw: r4(d.neckYaw ?? 0), roll: r4(d.headRoll ?? 0), pos: r3(d.pos) });
      F.dogNose.push(r3(dogNoseAt(f)));
      const w = walkerPlaced(f) as unknown as { position: V3; pose: unknown; t: number };
      F.walker.push(gait(w.pose, w.t).walk); F.walkerPos.push(r3(w.position));
    } else { F.dog.push(null); F.dogNose.push(null); F.walker.push(null); F.walkerPos.push(null); }
  } else { F.ant1.push(0); F.ant1Pos.push(null); F.colLead.push(null); F.dog.push(null); F.dogNose.push(null); F.walker.push(null); F.walkerPos.push(null); }
  if (f >= SEG.rain && f < SEG.dew) { const a = antRain(f); F.antRain.push(r4(a.speed)); F.drip.push(r4(dripAt(f).r)); } else { F.antRain.push(0); F.drip.push(0); }
  if (f >= SEG.dew && f < SEG.monster) { const d = dropState(f, DC, DC); F.drop.push({ pull: r4(d.pull), wobble: r4(d.wobble), foot: r4(d.footIn) }); F.bridge.push(r4(bridgeAmt(f))); } else { F.drop.push(null); F.bridge.push(0); }
  if (f >= SEG.monster && f < A_END) { const s = centiSA(f), rv = revealA(f); F.cA.push({ s: r4(s), v: r4(spd(centiSA, f)), rev: r4(rv), near: near(PATH1, s, rv, c) }); } else F.cA.push(null);
  if (f >= A_END && f < SEG.cold && p1On(f)) { const s = centiS1(f); F.cB1.push({ s: r4(s), v: r4(spd(centiS1, f)), near: near(PATH1, s, 15, c), head: r3(trackAt(PATH1, s).p) }); } else F.cB1.push(null);
  if (f >= A_END && f < SEG.cold && p2On(f)) { const s = centiS2(f); F.cB2.push({ s: r4(s), v: r4(spd(centiS2, f)), near: near(PATH2, s, 15, c), head: r3(trackAt(PATH2, s).p) }); } else F.cB2.push(null);
  if (f >= SEG.cold) {
    const a = ant5(f); F.ant5.push({ v: r4(a.speed), ant: r4(a.antennae), pos: r3(a.pos) });
    F.dawn.push(f >= S5.night ? dawnAnts(f).map((x) => ({ v: r4(x.speed), ant: r4(x.antennae), sniff: x.sniff ? 1 : 0, pos: r3(x.pos) })) : null);
    F.frost.push(r4(frost(f)));
  } else { F.ant5.push(null); F.dawn.push(null); F.frost.push(0); }
}

// ---- every rain drop impact (deduplicated over the rain shot): frame, position, size, on the leaf / glass / scripted
const seen = new Map<string, Record<string, unknown>>();
for (let f = SEG.rain; f < SEG.dew + 80; f += 40) {
  for (const e of rainEvents(f)) {
    const fi = e.n + e.tF, key = e.key || `${e.n}|${e.x.toFixed(3)}|${e.z.toFixed(3)}`;
    if (!seen.has(key)) seen.set(key, { f: +fi.toFixed(2), x: +e.x.toFixed(3), y: +e.g.toFixed(3), z: +e.z.toFixed(3), r: +e.r.toFixed(3), big: e.big, leaf: e.leaf, glass: e.glass, puddle: e.puddle, key: e.key });
  }
}
const IMPACTS = [...seen.values()].filter((e) => (e.f as number) >= SEG.rain - 2 && (e.f as number) < SEG.dew + 4).sort((a, b) => (a.f as number) - (b.f as number));

console.log(JSON.stringify({
  FPS, TOTAL, VOICE_END, SEG, B1, ARRIVE, KICKS, GIANT_ON, COLUMN_V,
  B23, R: { D1: R.D1.n, D2: R.D2.n, D3: R.D3.n, D1at: r3(R.D1.at), D2at: r3(R.D2.at), D3at: r3(R.D3.at) }, R_BEATS, DRUM, DB, FILMS: FILMS.map((x) => ({ f0: x.f0, f1: x.f1 })),
  B4, A_END, BOLT0, BOLT1, K2, CRAWL0, CRAWL1, HIDE0, EXHALE, SPIN0: B4.car - 2, SPIN1: B4.hour + 6, WALK_IN0: B4.hunts + 12, WALK_IN1: B4.size + 2,
  HA: r3(HA), HS: r3(HS), PUFFS: PUFFS.map((p) => ({ f0: p.f0, p: r3(p.p), a: p.a, s1: p.s1 })), BEE_B: BEE_B.map(r3),
  B5, S5, K5, CRUMBS: CRUMBS.map((c) => ({ eat: c.eat, s: c.s, p: r3(c.p) })), DEW_ANT: { a0: B23.water3 - 6, a1: B23.glue + 2 },
  WALK, RUN, CENTI, IMPACTS,
  frames: F,
}));
