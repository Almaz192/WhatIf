// Beat dump for the sound of What If video 01 "Ant": every frame the sound syncs to, read straight from the edit (the same
// TS modules the render uses: timeline.ts word anchors, shots1_plan B / STOMPS / FEET / SH / TILT / DIVE, tags.tsx
// ANT_TAGS, shots23_plan B / BEAT3 / JAWS / drop3, shots45_beats B4, shots45_plan K4 / K5 / K_CENTI / K_ANT / centipede
// curves / cameras, shots45 TH / END_FROM), so a new voice take or a re-timed shot moves the sound with it. Bundled with
// the app's esbuild and run in node by beats_ant.py -> videos/01-ant/audio/beats.json. Read-only: imports, never edits.
// (shots45.tsx keeps PUFFS / cloud / night / FADE0 private: their formulas are mirrored here from B4, see PUFFS below.)
import { SEG, TOTAL, VOICE_END, FPS } from "../../app/src/videos/ant/timeline";
import { B as B1, STOMPS, FEET, ARRIVE, SH, TILT, DIVE_W, CAM as CAM1, heroAt as hero1 } from "../../app/src/videos/ant/shots1_plan";
import { ANT_TAGS } from "../../app/src/videos/ant/tags";
import { B as B23, BEAT3, JAWS, CAM2, CAM3, drop3, hero2, hero3 } from "../../app/src/videos/ant/shots23_plan";
import { B4 } from "../../app/src/videos/ant/shots45_beats";
import {
  K4, K5, K_CENTI, K_ANT, CAM4, CAM5, SHOT5_FROM, XFADE5, RISE0, RISE1, MOSS_AT, CENTI_PATH, centiS, centiSpeed, centiReveal, centiAntennae,
  centiHead, hero4, hero5, antAt, antOn, HIDE, SLOT_CAM,
} from "../../app/src/videos/ant/shots45_plan";
import { TH, END_FROM } from "../../app/src/videos/ant/shots45";
import { cameraAt } from "../../app/src/engine/camera";
import { CENTI } from "../../app/src/cast/Centipede";
import { WALK, RUN } from "../../app/src/cast/rig";

type V3 = [number, number, number];
const r3 = (v: ArrayLike<number>): V3 => [0, 1, 2].map((i) => +(+v[i]).toFixed(3)) as V3;
const r4 = (x: number) => +x.toFixed(4);

// ---- the camera of each segment
const cam = (f: number) => {
  if (f < SEG.crater) return cameraAt(CAM1, f);
  if (f < SEG.dew) return cameraAt(CAM2.keys, f);
  if (f < SEG.monster) return cameraAt(CAM3.keys, f);
  if (f < SHOT5_FROM) return cameraAt(CAM4, f);
  if (f < END_FROM) return cameraAt(CAM5, f);
  return null;
};

// ---- the hero: walk / run layer (cycle time + effective weight on the legs)
type Layer = { pose: unknown; w?: number; mask?: string; t?: number };
const LEG_MASKS = new Set(["all", "legs"]);
function gait(pose: unknown, t: number) {
  const L = (Array.isArray(pose) ? pose : [pose]).map((x) => (typeof x === "object" && x !== null && "pose" in (x as object) ? (x as Layer) : { pose: x } as Layer));
  const out: Record<string, { t: number; w: number } | null> = { walk: null, run: null };
  L.forEach((o, i) => {
    const w = Math.max(0, o.w ?? 1), mask = o.mask ?? "all";
    if (i > 0 && LEG_MASKS.has(mask)) for (const k of ["walk", "run"]) { const g = out[k]; if (g) g.w *= 1 - Math.min(1, w); }
    if (o.pose === "walk" || o.pose === "run") out[o.pose as string] = { t: r4(o.t ?? t), w: i === 0 ? Math.min(1, w) : Math.min(1, w) };
  });
  for (const k of ["walk", "run"]) { const g = out[k]; if (g) g.w = r4(g.w); }
  return out;
}
const hero = (f: number) => {
  if (f < SEG.crater) { const h = hero1(f); return { pos: h.pos, k: h.k, pose: h.pose, t: h.t, shiver: 0 }; }
  if (f < SEG.dew) { const h = hero2(f); return { pos: h.pos, k: 1, pose: h.pose, t: h.t, shiver: 0 }; }
  if (f < SEG.monster) { const h = hero3(f); return { pos: h.pos, k: 1, pose: h.pose, t: h.t, shiver: 0 }; }
  if (f < SHOT5_FROM) { const h = hero4(f); return { pos: h.pos, k: 1, pose: h.pose, t: h.t, shiver: h.shiver ?? 0 }; }
  if (f < END_FROM) { const h = hero5(f); return { pos: h.pos, k: 1, pose: h.pose, t: h.t, shiver: h.shiver ?? 0 }; }
  return null;
};

// ---- the centipede body: arc-length table of the path, nearest body point to the camera
const cum = [0];
for (let i = 1; i < CENTI_PATH.length; i++) cum.push(cum[i - 1] + Math.hypot(CENTI_PATH[i][0] - CENTI_PATH[i - 1][0], CENTI_PATH[i][1] - CENTI_PATH[i - 1][1], CENTI_PATH[i][2] - CENTI_PATH[i - 1][2]));
const pathAt = (s: number): V3 => {
  if (s <= 0) return CENTI_PATH[0];
  let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
  const u = Math.min(1, Math.max(0, (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1])));
  const a = CENTI_PATH[i - 1], b = CENTI_PATH[i];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + CENTI.bodyY, a[2] + (b[2] - a[2]) * u];
};

const ramp = (f: number, a: number, b: number) => { const x = Math.min(1, Math.max(0, (f - a) / Math.max(1e-6, b - a))); return x * x * (3 - 2 * x); };
// mirrored from shots45.tsx (private there): the cloud over the sun, nightfall, the breath puffs, the fade to dark
const cloud = (f: number) => 1 + (0.62 - 1) * ramp(f, B4.start + 4, B4.crawls + 6);
const night = (f: number) => ramp(f, B4.because + 20, B4.ants + 12);
const PUFFS = [B4.lose + 1, B4.fast - 10, B4.butYou + 4, B4.shrew + 2, B4.thousand - 6, B4.monster - 4];
const PUFF_AMT = [0.8, 1, 1.2, 0.9, 0.8, 0.7];
const FADE0 = B4.subscribe - 8;

const F: Record<string, unknown[]> = {
  camPos: [], camLook: [], camFov: [], heroPos: [], heroK: [], walk: [], run: [], shiver: [],
  shK: [], shU: [], tilt: [], dive: [], jawRise: [], jawOpen: [], sip: [], pull: [], wobble: [],
  cS: [], cSpeed: [], cReveal: [], cAnt: [], cHead: [], cNear: [], antSpeed: [], cloud: [], night: [],
};
for (let f = 0; f < TOTAL; f++) {
  const c = cam(f);
  F.camPos.push(c ? r3(c.pos) : null); F.camLook.push(c ? r3(c.look) : null); F.camFov.push(c ? +c.fov.toFixed(2) : null);
  const h = hero(f);
  F.heroPos.push(h ? r3(h.pos) : null); F.heroK.push(h ? r4(h.k) : 1);
  const g = h ? gait(h.pose, h.t) : { walk: null, run: null };
  F.walk.push(g.walk); F.run.push(g.run); F.shiver.push(h ? r4(h.shiver) : 0);
  F.shK.push(r4(SH.k(f))); F.shU.push(r4(SH.u(f))); F.tilt.push(r4(TILT.w(f))); F.dive.push(r4(DIVE_W(f)));
  const inS2 = f >= SEG.crater && f < SEG.dew, inS3 = f >= SEG.dew && f < SEG.monster;
  F.jawRise.push(inS2 ? r4(JAWS.rise(f)) : 0); F.jawOpen.push(inS2 ? r4(JAWS.open(f)) : 0);
  const d = inS3 ? drop3(f, [0, 0, 0], [0, 0, 0]) : null;
  F.sip.push(d ? r4(d.sip) : 0); F.pull.push(d ? r4(d.pull) : 0); F.wobble.push(d ? r4(d.wobble) : 0);
  const inS4 = f >= SEG.monster && f < K_CENTI.cross + 80;
  if (inS4) {
    const s = centiS(f), rev = centiReveal(f);
    F.cS.push(r4(s)); F.cSpeed.push(r4(centiSpeed(f))); F.cReveal.push(r4(rev)); F.cAnt.push(r4(centiAntennae(f))); F.cHead.push(r3(centiHead(f)));
    // nearest point of the revealed body (head .. last revealed segment) to the camera: [dist, x, y, z]
    let best = 1e9, bp: V3 = [0, 0, 0];
    const nseg = Math.max(0, Math.min(CENTI.segs, rev));
    for (let k = 0; k <= Math.ceil(nseg * 2); k++) {
      const p = pathAt(s - Math.min(k * 0.3, CENTI.headLen + nseg * CENTI.segLen));
      if (c) { const dd = Math.hypot(p[0] - c.pos[0], p[1] - c.pos[1], p[2] - c.pos[2]); if (dd < best) { best = dd; bp = p; } }
    }
    F.cNear.push([+best.toFixed(3), ...r3(bp)]);
  } else { F.cS.push(null); F.cSpeed.push(0); F.cReveal.push(0); F.cAnt.push(0); F.cHead.push(null); F.cNear.push(null); }
  F.antSpeed.push(f >= SHOT5_FROM && f < END_FROM && antOn(f) ? r4(antAt(f).speed) : 0);
  F.cloud.push(f >= SEG.monster && f < SHOT5_FROM ? r4(cloud(f)) : 1);
  F.night.push(f >= SHOT5_FROM ? r4(night(f)) : 0);
}

console.log(JSON.stringify({
  FPS, TOTAL, VOICE_END, SEG, B1, B23, BEAT3, B4,
  K4: { ...K4 }, K5, K_CENTI, K_ANT, SHOT5_FROM, XFADE5, RISE0, RISE1, MOSS_AT, TH, END_FROM, FADE0, ARRIVE,
  STOMPS, FEET: { near: FEET.near.map((s) => ({ f0: s.f0, f1: s.f1, to: r3(s.to) })), far: FEET.far.map((s) => ({ f0: s.f0, f1: s.f1, to: r3(s.to) })) },
  TAGS: ANT_TAGS.map((t) => ({ id: t.id, f0: t.f0, hold: t.hold ?? 60, text: t.lines.join(" ") })),
  PUFFS: PUFFS.map((f0, i) => ({ f0, amount: PUFF_AMT[i] })),
  WALK, RUN, CENTI, HIDE: r3(HIDE), SLOT_CAM: r3(SLOT_CAM), JAW: r3(JAWS.pos),
  frames: F,
}));
