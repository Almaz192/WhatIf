// Shots 4-5 plan: where everything is and how it moves (pure math, no React), all frames from B4 beats.
// World = the yard in ant units (world/scale.ts). Places:
//   G      the stone's dark gap (front edge, stone-local x = -6), the centipede comes out along E (out of the gap)
//   D      the hiding spot on the dirt crack HIDE_CRACK (its deepest part, ~7.5 AU), T = along the crack (ESE),
//          N = across it toward the stone (NNE). A wedged chockstone in the slot, 1.42 AU (CLIMB.ledgeY) under the
//          south rim, is where the hero crouches and climbs out from.
//   R      where the hero stands and watches (6.5 AU north of the crack, 41 AU in front of the gap)
//   S      where he sits at dusk (on the south rim, facing along the crack, the sunset 20 deg to his left)
// Shot 4 (B4.start .. dissolve): moss -> walk + stop at R -> camera glides to the gap (antennae) -> pull back as the
// centipede pours out (bus) -> push on the fangs -> it turns to him, he runs and dives into the crack -> camera drops
// into the slot, the legs rush over like a train. Shot 5: time-lapse dissolve to sunset in the slot -> he climbs out,
// sits and shivers (frosty breath) -> night -> thermal (ant cold, he glows and fades) -> slow rise to a tiny dot.
import type { CamKey } from "../../engine/camera";
import type { PoseInput, ExprName } from "../../cast";
import { CLIMB, RUN, WALK } from "../../cast";
import { HIDE_CRACK, yardHeight, stonePoint } from "../../world";
import { B4, V3, add3, clamp01, easeOut, lerp, mix3, ramp, ramp5, spline, track3, travel } from "./shots45_beats";

const D2R = Math.PI / 180;
const flat = (v: V3): V3 => { const l = Math.hypot(v[0], v[2]) || 1; return [v[0] / l, 0, v[2] / l]; };
const g = (x: number, z: number, up = 0): V3 => [x, yardHeight(x, z) + up, z];
/** You rotationY (deg) that faces direction d (person +z forward) */
export const yawTo = (d: V3) => Math.atan2(d[0], d[2]) / D2R;

// ---------------------------------------------------------------- the crack + chockstone
const CP = HIDE_CRACK.pts;
const CI = 40;                                           // crack polyline index of the hiding spot (deepest part)
const cpt = (i: number): V3 => [CP[i][0], 0, CP[i][1]];
export const T: V3 = flat([CP[CI + 2][0] - CP[CI - 2][0], 0, CP[CI + 2][1] - CP[CI - 2][1]]);   // along the crack (ESE)
export const N: V3 = [-T[2], 0, T[0]];                   // across, toward the stone (NNE)
export const D: V3 = cpt(CI);
const at = (d: number, t = 0, up?: number): V3 => { const p = add3(add3(D, N, d), T, t); return up === undefined ? [p[0], yardHeight(p[0], p[2]), p[2]] : [p[0], up, p[2]]; };
export const RIM_S = at(-1.9)[1];
export const RIM_N = at(1.9)[1];
export const RIM_D = 1.3;                                // half-width of the slot at the rim (AU)
export const YC = RIM_S - CLIMB.ledgeY;                  // chockstone top (the hero's feet when hiding / climbing)
/** chockstone: centre, scale (x across N, y, z along T), yaw */
export const CHOCK = { at: at(-0.1, 0.1, YC - 0.55), scale: [1.55, 0.62, 1.45] as V3, yaw: yawTo(T) };
export const HIDE: V3 = at(-0.25, -0.15, YC);            // crouch spot (facing -N, south)
export const CLIMB_AT: V3 = at(-(RIM_D - CLIMB.ledgeZ), -0.15, YC);

// ---------------------------------------------------------------- the stone gap
export const E: V3 = flat(add3(stonePoint(-6, 0, -15.5), stonePoint(-6, 0, 0), -1));          // out of the gap
export const GAP: V3 = (() => { const p = stonePoint(-6, 0, -15.5); return g(p[0], p[2]); })();  // front edge, on the ground
export const THROAT: V3 = (() => { const p = stonePoint(-6, 0, -11.9); return [p[0], 0, p[2]]; })();

// ---------------------------------------------------------------- the hero (shot 4)
export const R: V3 = at(6.5);                            // where he stands and watches
export const F: V3 = flat(add3(GAP, R, -1));             // facing the gap
const H0: V3 = add3(R, F, -1.15);
const RUN_V = 0.135;                                     // AU per frame (a scared sprint, ~4 m/s at ant size)
const RUN_P = RUN.period * (RUN.speed / 30) / RUN_V;     // run cycle period matching that speed
export const K4 = {
  stop: B4.then + 20,                                    // he stops walking (silence)
  backStep: B4.thirty + 4,                               // steps back as the legs come out
  turn: B4.hunts - 4,                                    // turns to run
  run: B4.hunts + 3,
  takeoff: 0, land: 0,                                   // computed below
};
const TAKEOFF: V3 = at(1.85, -0.1);
const runDist = Math.hypot(R[0] - TAKEOFF[0], R[2] - TAKEOFF[2]);
const runTravel = travel(K4.run, K4.run + 120, (f) => RUN_V * easeOut((f - K4.run) / 9));
K4.takeoff = (() => { let f = K4.run; while (runTravel(f) < runDist && f < K4.run + 120) f++; return f; })();
K4.land = K4.takeoff + 8;
const walkTravel = travel(B4.start - 60, K4.stop + 10, (f) => (WALK.speed / 30) * (1 - ramp(f, K4.stop - 14, K4.stop)));
const walkLen = walkTravel(K4.stop + 10) - walkTravel(B4.start - 60);

export type HeroState = {
  pos: V3; rotY: number; pose: PoseInput; t: number; expr: ExprName | [ExprName, ExprName, number];
  look?: [number, number]; shiver?: number; pitch?: number; blink?: number;
};
const angMix = (a: number, b: number, k: number) => { let d = ((b - a + 540) % 360) - 180; return a + d * k; };

export function hero4(f: number): HeroState {
  const t = f / 30;
  const rotF = yawTo(F), rotRun = yawTo([-N[0], 0, -N[2]]);
  if (f < K4.run) {
    // walk in, stop, watch; step back on the legs; turn to run
    const w = walkTravel(f) - walkTravel(B4.start - 60);
    const pos = add3(add3(H0, F, -(walkLen - 1.15)), F, w);
    const p = g(pos[0], pos[2]);
    const stopW = ramp(f, K4.stop - 12, K4.stop + 2);
    const back = ramp(f, K4.backStep, K4.backStep + 10);
    const turn = ramp(f, K4.turn, K4.run + 2);
    const pose: PoseInput = [{ pose: "walk", t }, { pose: "stand", w: stopW }, { pose: "stepBack", w: back * (1 - turn) }, { pose: "run", t: t * (RUN.period / RUN_P), w: turn * 0.6 }];
    const scared = ramp(f, B4.crawls + 16, B4.crawls + 26);
    // he follows the head with his eyes: a small yaw toward it while watching
    const look: [number, number] = [lerp(0, -8, ramp(f, B4.long, B4.fangs)) * (1 - turn), lerp(0, 6, ramp(f, B4.crawls, B4.has)) * (1 - turn)];
    return { pos: add3(p, F, -0.35 * back * (1 - turn)), rotY: angMix(rotF, rotRun, turn), pose, t, expr: ["curious", "scared", scared], look };
  }
  if (f < K4.takeoff) {
    const d = runTravel(f);
    const pos = add3(R, [-N[0], 0, -N[2]], d);
    return { pos: g(pos[0], pos[2]), rotY: rotRun, pose: { pose: "run", t: t * (RUN.period / RUN_P) }, t, expr: "scared" };
  }
  if (f < K4.land + 1) {
    // head-first dive: a short arc from the north rim down into the slot onto the chockstone
    const u = clamp01((f - K4.takeoff) / (K4.land - K4.takeoff));
    const a = TAKEOFF, b = HIDE;
    const pos: V3 = [lerp(a[0], b[0], u), lerp(a[1] + 0.05, b[1], u * u) + 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.4)), lerp(a[2], b[2], u)];
    return { pos: [pos[0], pos[1] + 0.3 * ramp(u, 0.5, 1), pos[2]], rotY: rotRun, pose: [{ pose: "run", t: t * (RUN.period / RUN_P) }, { pose: "dive", w: ramp(u, 0, 0.35) }], t, expr: "scared", pitch: lerp(6, 36, ramp(u, 0.1, 0.85)) };
  }
  return heroHide(f);
}
/** crouched on the chockstone in the slot: lands, ducks, looks up at the legs, relief */
function heroHide(f: number): HeroState {
  const t = f / 30, land = ramp(f, K4.land, K4.land + 6);
  const up = ramp(f, B4.hide - 6, B4.hide + 6) * (1 - ramp(f, B4.gone + 6, B4.gone + 22));
  const relief = ramp(f, B4.gone + 6, B4.gone + 20);
  return {
    pos: HIDE, rotY: yawTo([-N[0], 0, -N[2]]),
    pose: [{ pose: "dive" }, { pose: "crouch", w: land }],
    t, pitch: 36 * (1 - land), expr: ["scared", "relieved", relief],
    look: [lerp(-35, -20, relief), lerp(0, 32, up) + 10 * relief],
  };
}

// ---------------------------------------------------------------- the hero (shot 5)
export const SIT_DIR: V3 = T;                                     // he faces along the crack, the sunset to his left
const S_SHIFT = 0.25;                                             // a little step away from the edge while turning
const CLIMB_END: V3 = add3(CLIMB_AT, [-N[0], 0, -N[2]], CLIMB.ledgeZ + 0.12);
/** where he sits (on the south rim after the climb) */
export const S: V3 = (() => { const p = add3(CLIMB_END, [-N[0], 0, -N[2]], S_SHIFT); return g(p[0], p[2]); })();
export const K5 = {
  shuffle: B4.real - 10,         // steps to the wall
  climb0: B4.real,               // climb u 0 -> 1
  climb1: B4.starts + 2,
  stand1: B4.starts + 14,        // up on his feet
  turn0: B4.starts + 6,          // turns along the crack
  turn1: B4.because + 14,
  sit0: B4.because + 10,         // sits down hugging his knees
  sit1: B4.because + 28,
  shiver: B4.lose,
};
export function hero5(f: number): HeroState {
  const t = f / 30;
  if (f < K5.climb0) {
    const h = heroHide(f), k = ramp(f, K5.shuffle, K5.climb0);
    return { ...h, pos: mix3(HIDE, CLIMB_AT, k), pose: [{ pose: "dive" }, { pose: "crouch", w: 1 - k }, { pose: "climb", t: 0, w: k }], look: [lerp(-20, 0, k), lerp(10, 12, k)], expr: "relieved" };
  }
  if (f < K5.climb1 + 1) {
    const u = ramp(f, K5.climb0, K5.climb1);
    return { pos: CLIMB_AT, rotY: yawTo([-N[0], 0, -N[2]]), pose: { pose: "climb", t: u }, t, expr: ["relieved", "neutral", u] };
  }
  // on the rim: crouch -> stand + turn along the crack -> sit hugging the knees -> shiver
  const stand = ramp(f, K5.climb1, K5.stand1), turn = ramp(f, K5.turn0, K5.turn1), sit = ramp(f, K5.sit0, K5.sit1);
  const shift = add3(CLIMB_END, [-N[0], 0, -N[2]], S_SHIFT * turn);
  const pos = g(shift[0], shift[2]);
  const cold = ramp(f, K5.sit1 - 4, K5.shiver + 6);
  return {
    pos, rotY: angMix(yawTo([-N[0], 0, -N[2]]), yawTo(SIT_DIR), turn),
    pose: [{ pose: "crouch" }, { pose: "stand", w: stand }, { pose: "sitHug", w: sit }],
    t, expr: ["neutral", "cold", cold], shiver: ramp(f, K5.shiver, K5.shiver + 24) * (1 - 0.35 * ramp(f, B4.smallest, B4.coldWould)),
    look: [lerp(0, -12, ramp(f, B4.ants - 20, B4.ants)) * (1 - ramp(f, B4.smallest, B4.smallest + 30)), lerp(-4, -14, ramp(f, B4.smallest, B4.getYou))],
  };
}
export const heroAt = (f: number) => (f < SHOT5_FROM ? hero4(f) : hero5(f));

// ---------------------------------------------------------------- the centipede
/** dense ground polyline (bridging the crack: the feet land on its rims) from Catmull-Rom control points */
function densePath(ctrl: [number, number][], step = 0.8): V3[] {
  const out: V3[] = [];
  const P = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]];
  for (let i = 1; i < P.length - 2; i++) {
    const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
    const L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), n = Math.max(1, Math.ceil(L / step));
    for (let k = 0; k < n; k++) {
      const u = k / n, u2 = u * u, u3 = u2 * u;
      const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
      out.push([cr(p0[0], p1[0], p2[0], p3[0]), 0, cr(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  const last = ctrl[ctrl.length - 1];
  out.push([last[0], 0, last[1]]);
  // ground height: bridge narrow cracks (take the higher of here and the average of two points 1.9 AU across)
  return out.map((p, i) => {
    const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)];
    const d = flat([b[0] - a[0], 0, b[2] - a[2]]), side: V3 = [-d[2], 0, d[0]];
    const h0 = yardHeight(p[0], p[2]);
    const hb = 0.5 * (yardHeight(p[0] + d[0] * 1.9, p[2] + d[2] * 1.9) + yardHeight(p[0] - d[0] * 1.9, p[2] - d[2] * 1.9));
    const hs = 0.5 * (yardHeight(p[0] + side[0] * 0.6, p[2] + side[2] * 0.6) + yardHeight(p[0] - side[0] * 0.6, p[2] - side[2] * 0.6));
    return [p[0], Math.max(h0, Math.min(hb, hs + 3)), p[2]] as V3;
  });
}
const xz = (p: V3): [number, number] => [p[0], p[2]];
const Q = {
  inside: add3(THROAT, E, -14), throat: THROAT, out: add3(GAP, E, 3),
};
const PAUSE_HEAD: [number, number] = [611.6, 222.6];       // it stops broadside (heading west), 16 AU in front of him
export const CENTI_PATH: V3[] = densePath([
  xz(Q.inside), xz(Q.throat), xz(Q.out), [625.7, 238.4], [623.6, 232.4], [620.6, 227.4], [616.5, 224.2], PAUSE_HEAD,
  // "it turns toward you": a hard left round to the south, then straight over the hiding spot (across the crack)
  [608.9, 219.8], [609.2, 215.4], [612.2, 211.4], [615.4, 208.4], xz(at(4)), xz(at(1.4)), xz(D), xz(at(-3)),
  xz(at(-14, -1.5)), xz(at(-40, -6)), xz(at(-80, -10)),
]);
const cum = [0];
for (let i = 1; i < CENTI_PATH.length; i++) cum.push(cum[i - 1] + Math.hypot(CENTI_PATH[i][0] - CENTI_PATH[i - 1][0], CENTI_PATH[i][1] - CENTI_PATH[i - 1][1], CENTI_PATH[i][2] - CENTI_PATH[i - 1][2]));
/** arc length of the dense path point nearest to (x, z) */
const sNear = (p: V3) => { let b = 0, bd = 1e9; CENTI_PATH.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[2] - p[2]); if (d < bd) { bd = d; b = i; } }); return cum[b]; };
export const S_THROAT = sNear(THROAT), S_PAUSE = sNear([PAUSE_HEAD[0], 0, PAUSE_HEAD[1]]), S_D = sNear(D);
export const K_CENTI = { cross: B4.size + 14 };          // head over the hiding spot
const S_KEYS: [number, number][] = [
  [B4.crawls - 6, S_THROAT - 7.4], [B4.rock + 6, S_THROAT - 2.0], [B4.has, S_THROAT - 0.3], [B4.legs + 4, S_THROAT + 6.5], [B4.bus - 6, S_PAUSE - 0.8],
  [B4.front, S_PAUSE], [B4.centi - 2, S_PAUSE + 0.25], [B4.hunts + 2, S_PAUSE + 2.4], [K_CENTI.cross, S_D], [K_CENTI.cross + 36, S_D + 26], [K_CENTI.cross + 80, S_D + 60],
];
export const centiS = (f: number) => spline(f, S_KEYS);
/** gait speed (AU/s) passed to <Centipede> (capped so the leg wave never strobes at 30 fps) */
export const centiSpeed = (f: number) => Math.min(10, Math.max(0, (centiS(f + 0.5) - centiS(f - 0.5)) * 30));
/** body segments out of the throat (the rest hides behind the stone's black throat card) */
export const centiReveal = (f: number) => Math.min(15, Math.max(0.001, (centiS(f) - S_THROAT - 0.62) / 0.6 + 0.4));
export const centiAntennae = (f: number) => lerp(1.45, 0.9, ramp(f, B4.has, B4.bus)) + 0.5 * ramp(f, B4.front, B4.venom) * (1 - ramp(f, B4.hunts, B4.hunts + 10));
/** a world point near the head (focus / look target) */
export const centiHead = (f: number, up = 0.75): V3 => {
  const s = centiS(f) - 0.3;
  let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
  const u = clamp01((s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]));
  const p = mix3(CENTI_PATH[i - 1], CENTI_PATH[i], u);
  return [p[0], p[1] + up, p[2]];
};
/** the centipede is drawn until its tail is well past the crack */
export const centiOn = (f: number) => f < K_CENTI.cross + 80;

// ---------------------------------------------------------------- the ant (shot 5): walks in along the rim, stops
const ANT_FROM: V3 = add3(add3(S, T, 3.5), N, -7.5), ANT_TO: V3 = add3(add3(S, T, 2.3), N, -0.95);
export const K_ANT = { f0: B4.fast - 40, f1: B4.cold - 4 };
export const antOn = (f: number) => f >= K_ANT.f0 - 2;
export function antAt(f: number) {
  const u = ramp5(f, K_ANT.f0, K_ANT.f1);
  const p = mix3(ANT_FROM, ANT_TO, u);
  const walk = yawTo(flat(add3(ANT_TO, ANT_FROM, -1))), face = yawTo(flat(add3(S, ANT_TO, -1)));
  const v = (Math.hypot(ANT_TO[0] - ANT_FROM[0], ANT_TO[2] - ANT_FROM[2]) * (ramp5(f + 0.5, K_ANT.f0, K_ANT.f1) - ramp5(f - 0.5, K_ANT.f0, K_ANT.f1))) * 30;
  const turn = ramp(f, K_ANT.f1 - 8, K_ANT.f1 + 14);
  return { pos: g(p[0], p[2]), rotY: angMix(walk, face, turn), speed: Math.max(v, 0.9 * turn * (1 - ramp(f, K_ANT.f1 + 6, K_ANT.f1 + 16))), headTurn: 10 * Math.sin(f * 0.05) * ramp(f, K_ANT.f1, K_ANT.f1 + 20) };
}
/** grit keep-out circles [x, z, r]: his marks, his run, the slot round the hiding spot, the ant, the low camera spots */
export const GRIT_KEEP: [number, number, number][] = (() => {
  const c = (p: V3, r: number): [number, number, number] => [p[0], p[2], r];
  const out: [number, number, number][] = [c(R, 2.4), c(at(4.4), 1.9), c(at(2.4), 1.8), c(D, 3.2), c(at(0, -2.2), 2.4), c(at(0, 2.2), 2.2), c(S, 2.4)];
  // the rims of the slot round the hiding spot (seen against the sky from the slot camera)
  for (let k = -6; k <= 4; k += 1.5) out.push(c(at(0, k), 2.7));
  for (let k = 0; k <= 6; k++) out.push(c(mix3(ANT_FROM, ANT_TO, k / 6), 1.7));
  for (const [t, n] of [[-3.8, -0.4], [-0.6, -3.3], [2.0, -2.0], [4.45, -2.6], [4.25, -2.45], [3.4, -1.9], [1.3, -0.9], [0.6, -1.6]]) out.push(c(add3(add3(S, T, t), N, n), 1.7));
  for (const p of [at(-2.7, -1.5), at(-2.2, -1.7), at(-1.9, -2.4)]) out.push(c(p, 1.6));
  const tele = add3(add3(add3(R, F, -3.8), [F[2], 0, -F[0]], 1.25), [0, 0, 0], 0);
  for (let k = 0; k <= 8; k++) out.push(c(mix3(tele, GAP, k / 8), k ? 1.3 : 2.0));
  return out;
})();

// ---------------------------------------------------------------- cameras
/** the opening: the camera starts 1.7 AU further back, inside a moss tuft, and eases out of it behind the hero */
const EMERGE = (f: number) => 1.7 * (1 - ramp5(f, B4.start, B4.start + 16));
const followPos = (f: number): V3 => { const h = hero4(f).pos, right: V3 = [-F[2], 0, F[0]]; return add3(add3(add3(h, F, -3.4 - EMERGE(f)), right, -0.75), [0, 1, 0], 2.25 - 0.35 * EMERGE(f) / 1.7); };
/** the moss tuft the camera comes out of (drawn only for the first frames; it is behind the camera afterwards) */
export const MOSS_START = (() => { const p = followPos(B4.start); return { center: g(p[0] + F[0] * 0.55, p[2] + F[2] * 0.55), radius: 1.5 }; })();
const followLook = (f: number): V3 => add3(add3(hero4(f).pos, F, 7), [0, 1, 0], 0.8);
/** telephoto spot: behind the hero, 1.25 AU to his left so the line to the gap clears him (documentary long lens) */
const TELE: V3 = add3(add3(add3(R, F, -3.8), [F[2], 0, -F[0]], 1.25), [0, 1, 0], 2.5);
/** the "bus" wide: 10 AU behind him, 7 AU up: the whole body below the tag zone, you small in front */
const WIDE: V3 = add3(add3(R, [0.15, 0, -1], 8.6), [0, 1, 0], 6.2);
const WIDE_LOOK: V3 = g(615.4, 219.0, 0.4);
const HEAD_P = (): V3 => centiHead(B4.venom, 0.5);
// in the slot: 2 AU west of him along the crack, 2.6 AU under the rim, looking steeply up and east past him, so the
// strip of sky runs up the vertical frame between the two walls (in shot 5 the same strip is the sunset side)
export const SLOT_CAM: V3 = [CP[CI - 3][0], RIM_S - 2.6, CP[CI - 3][1]];
const SLOT_LOOK: V3 = at(-0.3, -0.1, RIM_N + 0.45);
const C4: { f: number; pos: V3; look: V3; fov: number }[] = [
  { f: B4.crawls - 2, pos: followPos(B4.crawls - 2), look: followLook(B4.crawls - 2), fov: 42 },
  { f: B4.rock - 4, pos: TELE, look: add3(GAP, [0, 1, 0], 1.1), fov: 10.5 },
  { f: B4.has + 8, pos: add3(TELE, F, -0.15), look: add3(add3(GAP, E, 2.5), [0, 1, 0], 1.0), fov: 11.5 },
  { f: B4.bus + 4, pos: WIDE, look: WIDE_LOOK, fov: 56 },
  { f: B4.front + 4, pos: add3(WIDE, F, 0.3), look: WIDE_LOOK, fov: 54 },
  { f: B4.fangs - 2, pos: add3(WIDE, F, 0.4), look: HEAD_P(), fov: 12 },
  { f: B4.hunts, pos: at(-2.7, -1.5, RIM_S + 1.7), look: add3(R, [0, 1, 0], 1.4), fov: 40 },
  { f: K4.takeoff - 2, pos: at(-2.2, -1.7, RIM_S + 1.15), look: add3(TAKEOFF, [0, 1, 0], 0.6), fov: 44 },
  { f: K4.land + 2, pos: at(-1.9, -2.4, RIM_S + 1.3), look: add3(HIDE, [0, 1, 0], 0.7), fov: 50 },
  { f: K4.land + 11, pos: SLOT_CAM, look: SLOT_LOOK, fov: 74 },
  { f: B4.gone + 12, pos: add3(SLOT_CAM, [0, 1, 0], 0.08), look: add3(SLOT_LOOK, [0, 1, 0], -0.25), fov: 72 },
];
const C4_START = C4[0].f;
const pos4 = (f: number): V3 => {
  if (f <= C4_START) return followPos(f);
  return track3(C4.map((k) => [k.f, k.pos] as [number, V3]), f);
};
const look4 = (f: number): V3 => {
  if (f <= C4_START) return followLook(f);
  return track3(C4.map((k) => [k.f, k.look] as [number, V3]), f);
};
const fov4 = (f: number) => spline(f, C4.map((k) => [k.f, k.fov] as [number, number]));
export const CAM4: CamKey[] = [{ f: B4.start, pos: pos4, look: look4, fov: fov4 }];
/** lens focus (world point) and blur per frame, shot 4: hero -> the gap / head (telephoto) -> between him and the body
 *  (wide) -> the head (fangs) -> him (the run, the slot) */
export const focus4 = (f: number): V3 => {
  const hero = add3(hero4(f).pos, [0, 1, 0], 1.05);
  const head = centiHead(f, 0.55);
  const gap = add3(GAP, [0, 1, 0], 1.0);
  const tele = centiS(f) < S_THROAT ? gap : head;
  const wide = mix3(hero, add3(WIDE_LOOK, [0, 1, 0], 0.3), 0.42);
  const wTele = ramp(f, B4.crawls, B4.rock - 4) * (1 - ramp(f, B4.legs, B4.bus));
  const wWide = ramp(f, B4.legs, B4.bus) * (1 - ramp(f, B4.front + 6, B4.venom));
  const wHead = ramp(f, B4.front + 6, B4.venom) * (1 - ramp(f, B4.centi + 4, B4.hunts + 4));
  let p = hero;
  p = mix3(p, tele, wTele);
  p = mix3(p, wide, wWide);
  p = mix3(p, head, wHead);
  return p;
};
export const blur4 = (f: number) => spline(f, [[B4.start, 15], [B4.crawls, 14], [B4.rock, 12], [B4.has + 8, 11], [B4.bus, 4.5], [B4.front + 4, 4.5], [B4.venom, 12], [B4.centi + 6, 10], [B4.hunts + 6, 10], [K4.land, 11], [B4.gone, 11]]);

/** the shot-5 camera: in the slot (same framing as the end of shot 4), up out of it with the climb, behind him
 *  facing the sunset, round to his front (shiver, breath, ant), then the slow rise until he is a dot */
export const SHOT5_FROM = B4.sun - 8;
export const XFADE5 = 26;
const up = (p: V3, h: number): V3 => [p[0], p[1] + h, p[2]];
const sTN = (t: number, n: number, h: number): V3 => up(add3(add3(S, T, t), N, n), h);
const C5: { f: number; pos: V3; look: V3; fov: number }[] = [
  { f: B4.gone + 12, pos: add3(SLOT_CAM, [0, 1, 0], 0.08), look: add3(SLOT_LOOK, [0, 1, 0], -0.25), fov: 72 },
  { f: B4.sun - 8 + 26, pos: add3(SLOT_CAM, [0, 1, 0], 0.08), look: add3(SLOT_LOOK, [0, 1, 0], -0.25), fov: 72 },   // still through the dissolve
  { f: K5.shuffle, pos: add3(SLOT_CAM, [0, 1, 0], 0.1), look: up(CLIMB_AT, 1.5), fov: 66 },
  { f: K5.climb0 + 16, pos: at(0.1, -1.6, RIM_S + 0.2), look: add3(up(CLIMB_AT, 2.1), N, -0.3), fov: 56 },
  { f: K5.climb1 + 4, pos: at(-0.9, -3.2, RIM_S + 1.0), look: up(add3(S, T, 3), 0.9), fov: 46 },
  // behind him, the sunset ahead; then round by the south to his front-right (the cold face), then the two-shot with the ant
  { f: K5.sit1 - 6, pos: sTN(-3.8, -0.4, 1.25), look: sTN(2.6, 0.1, 0.75), fov: 44 },
  { f: K5.sit1 + 20, pos: sTN(-0.6, -3.3, 1.0), look: sTN(0.3, 0, 0.6), fov: 42 },
  { f: B4.fast - 8, pos: sTN(2.0, -2.0, 0.85), look: sTN(0.15, 0, 0.62), fov: 40 },
  // over the ant's shoulder: the cold ant big in front, you behind it (thermal)
  { f: B4.cold, pos: sTN(4.45, -2.6, 1.45), look: sTN(0.45, -0.3, 0.5), fov: 44 },
  { f: B4.butYou, pos: sTN(4.25, -2.45, 1.4), look: sTN(0.2, -0.15, 0.52), fov: 40 },
];
const C5_END = C5[C5.length - 1].f;
export const RISE0 = B4.smallest - 2, RISE1 = B4.getYou + 4;
const RISE_H = 230;
const pos5ground = (f: number): V3 => track3(C5.map((k) => [k.f, k.pos] as [number, V3]), f);
const look5ground = (f: number): V3 => track3(C5.map((k) => [k.f, k.look] as [number, V3]), f);
/** the rise: height grows exponentially (constant zoom-out speed), the camera swings over him to look straight down */
const riseU = (f: number) => ramp5(f, RISE0, RISE1 + 40);
const pos5 = (f: number): V3 => {
  if (f <= RISE0) return pos5ground(f);
  const p0 = pos5ground(RISE0), u = riseU(f);
  const h = Math.exp(lerp(Math.log(p0[1] - S[1]), Math.log(RISE_H), u));
  const off0: V3 = [p0[0] - S[0], 0, p0[2] - S[2]];
  const k = lerp(1, 0.012 * RISE_H / Math.hypot(off0[0], off0[2]) * (h / RISE_H) + (1 - u) * 0.0, ramp(u, 0, 0.6));
  return [S[0] + off0[0] * k, S[1] + h, S[2] + off0[2] * k];
};
const look5 = (f: number): V3 => {
  if (f <= RISE0) return look5ground(f);
  const l0 = look5ground(RISE0), u = ramp(riseU(f), 0, 0.5);
  return mix3(l0, add3(S, [0, 1, 0], 0.5), u);
};
const fov5 = (f: number) => (f <= C5_END ? spline(f, C5.map((k) => [k.f, k.fov] as [number, number])) : lerp(C5[C5.length - 1].fov, 38, riseU(f)));
export const CAM5: CamKey[] = [{ f: SHOT5_FROM, pos: pos5, look: look5, fov: fov5 }];
export const camDist5 = (f: number) => { const p = pos5(f), h = add3(hero5(f).pos, [0, 1, 0], 0.6); return Math.hypot(p[0] - h[0], p[1] - h[1], p[2] - h[2]); };
export const focus5 = (f: number): V3 => {
  const h = add3(hero5(f).pos, [0, 1, 0], f < K5.climb1 ? 1.2 : 0.6);
  return h;
};
export const blur5 = (f: number) => spline(f, [[SHOT5_FROM, 12], [K5.climb1, 12], [K5.sit1, 13], [B4.ants, 12], [RISE0, 10], [RISE0 + 120, 7], [RISE1, 5]]);

/** the moss pass-through at the start (the end of shots23 is inside the moss) */
export const MOSS_AT = B4.start + 7;
