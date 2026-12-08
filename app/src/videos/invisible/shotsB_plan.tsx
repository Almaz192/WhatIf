// What If 02 "Invisible", segment 2 (agent B): the beats of the arena as pure functions of the frame - shot bounds,
// the hero's path / pose / expression per shot, the players, the guard and the fan, the courtside people, the crowd
// energy, the scoreboard. shotsB.tsx turns these into scenes and cameras.
import type { PoseInput } from "../../cast";
import type { IK } from "../../cast/rig";
import { RUN, WALK } from "../../cast";
import type { ExprName } from "../../cast/face";
import { tween } from "../../engine/camera";
import { ARENA_PEOPLE, ArenaWho, PLAYERS, dunkPose, duckWalk, seatPlace, sitCheer, sitClap, sitPose, sstep, stareHand, toPerson } from "../../world/inv/arenaCast";
import { seatX, V3 } from "../../world/inv/arenaBowl";
import type { Board } from "../../world/inv/arenaTex";
import { SEG, W } from "./timeline";

// ---------------------------------------------------------------- shot bounds (word anchored)
export const B = {
  s1: SEG.arena,                 // 141 the arena opens, he walks out of the tunnel (xfade 12)       "NBA Finals" 189
  s2: W.security - 26,           // 222 under the guard's arm                                       "security" 248
  s3: W.courtside - 14,          // 262 he drops into the courtside seat between two VIPs           "courtside" 276
  s4: W.highfive - 18,           // 304 the dunk (slam at s4 + 13)
  s5: W.highfive + 8,            // 330 the high five (slap at s5 + 8), the player stares at his hand  "high-five" 322, "stars" 343
  s6: W.seats + 4,               // 372 the VIP checks his phone, the hero peeks                    "two seats" 368
  s7: W.seats + 52,              // 420 insert: the ticket app over the VIP's hands, one big total (+ the hero's glass finger)
  s8: W.dollars - 10,            // 452 front: he turns to the viewer gasping ("dollars" 462), then "you paid nothing":
                                 //     leans back, hands behind his head, popcorn from the VIP's bucket flies to his mouth
  end: SEG.store,                // 538
};
export const SLAM = B.s4 + 13;   // 317
export const SLAP = B.s5 + 10;   // 340
export const REVEAL = B.s7 + 8;  // 428 the total pops in

// ---------------------------------------------------------------- seats
export const HERO_K = 26, VIP1_K = 25, VIP2_K = 27;
export const HERO_SEAT = seatPlace(seatX(HERO_K));
export const VIP1_SEAT = seatPlace(seatX(VIP1_K));
export const VIP2_SEAT = seatPlace(seatX(VIP2_K));
/** who sits where on the near side (rows A and B), by chair index; the hero's chair is 26 */
export const ROW_A: Record<number, ArenaWho> = { 22: "n8", 23: "n4", 24: "n1", 25: "vip1", 27: "vip2", 28: "n5", 29: "n3", 30: "n7", 33: "n6", 34: "n2" };
export const ROW_B: Record<number, ArenaWho> = { 22: "n1", 23: "n2", 24: "n6", 25: "n7", 26: "n8", 27: "n3", 28: "n4", 29: "n5", 30: "n2", 33: "n4", 34: "n5" };

// ---------------------------------------------------------------- crowd energy and the boards
export const exciteAt = (f: number) => 0.45 + 0.35 * sstep(SLAM - 4, SLAM + 2, f) * (1 - 0.6 * sstep(SLAM + 40, SLAM + 120, f)) + 0.15 * sstep(SLAP, SLAP + 6, f) * (1 - sstep(SLAP + 20, SLAP + 60, f));
export const cheerAt = (f: number) => sstep(SLAM - 1, SLAM + 4, f) * (1 - sstep(SLAM + 30, SLAM + 75, f));
export function boardAt(f: number): Board {
  const sec = 84 - Math.floor((f - B.s1) / 30);
  const clock = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  const shot = f < SLAM ? String(Math.max(1, 19 - Math.floor((f - B.s1) / 30))) : String(24 - Math.floor((f - SLAM) / 30));
  const flash = f >= SLAM && f < SLAM + 36 ? (Math.floor((f - SLAM) / 6) % 2 ? 0.4 : 1) : 0;
  return { home: f < SLAM + 2 ? 98 : 100, away: 101, clock, q: "4TH", shot, flash };
}

// ---------------------------------------------------------------- the hero per shot
export type HeroState = { pose: PoseInput; t: number; expr: ExprName | [ExprName, ExprName, number]; look?: [number, number, number?]; position: V3; rotationY: number; reachL?: IK; reachR?: IK };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** shot 1: walks out of the tunnel (+x end) toward the court, stops, looks up and around in wonder */
export function hero1(f: number): HeroState {
  // out of the bright players' tunnel onto the floor while the camera comes down, stops and looks up in wonder
  const x = tween(f, [[B.s1, 20.6], [B.s1 + 60, 17.25], [B.s1 + 70, 17.0]], (u) => u);
  const s = 20.6 - x;
  const stop = sstep(B.s1 + 58, B.s1 + 72, f);
  const wonder = sstep(B.s1 + 60, B.s1 + 72, f);
  const scan = sstep(B.s1 + 68, B.s2, f);
  return {
    pose: [{ pose: "walk", t: s / WALK.speed }, { pose: "stand", w: stop }, { pose: "amazed", w: 0.8 * wonder, mask: "upper" }],
    t: f / 30, expr: wonder > 0.5 ? "wonder" : "curious",
    look: [lerp(-14, 18, scan), 4 + 12 * wonder, 0],
    position: [x, 0, 3.85], rotationY: -90,
  };
}
/** shot 2: walks along the courtside walkway and ducks under the guard's outstretched arm */
export const GUARD = { pos: [12.75, 0, 9.25] as V3, rotY: -90 };
export const FAN = { pos: [11.95, 0, 9.25] as V3, rotY: 90 };
export function hero2(f: number): HeroState {
  const x = tween(f, [[B.s2, 13.85], [W.security, 12.75], [B.s3, 11.85]], (u) => u);
  const k = sstep(13.4, 13.0, x) * (1 - sstep(12.4, 12.0, x));
  const grin = sstep(B.s2 + 30, B.s2 + 36, f);
  return {
    pose: duckWalk(k), t: (13.85 - x) / WALK.speed, expr: grin > 0.5 ? "laugh" : "determined",
    look: [0, 12 * k, 0], position: [x, 0, 8.5], rotationY: -90,
  };
}
/** shot 3: brisk walk in front of the VIP, turns, drops into the courtside seat, then a happy wiggle */
export function hero3(f: number): HeroState {
  const walk = tween(f, [[B.s3, 6.85], [B.s3 + 12, 6.18]], (u) => u);
  const turn = sstep(B.s3 + 8, B.s3 + 17, f);
  const sit = sstep(B.s3 + 15, B.s3 + 28, f);
  const [sx, , sz] = HERO_SEAT.position;
  const x = lerp(walk, sx, sstep(B.s3 + 12, B.s3 + 26, f)), z = lerp(8.22, sz, sstep(B.s3 + 13, B.s3 + 27, f));
  const glee = sstep(B.s3 + 24, B.s3 + 30, f);
  const wig = glee * Math.sin(((f - B.s3) / 30) * Math.PI * 2 * 2.2);
  const rub = glee * Math.sin(((f - B.s3) / 30) * Math.PI * 2 * 4);
  const seated = sitPose({ lean: 8 * glee, twist: 6 * wig, hands: "none" });
  seated.ikL = { hand: [0.05 + 0.02 * rub, 0.98, 0.3], pole: [0.6, 0.6, -0.2], rot: [-20, -60, 0] };
  seated.ikR = { hand: [-0.05 + 0.02 * rub, 0.97, 0.31], pole: [-0.6, 0.6, -0.2], rot: [-20, 60, 0] };
  return {
    pose: [{ pose: "walk", t: (6.85 - walk) / WALK.speed * 1.3 }, { pose: "stand", w: turn * (1 - sit) }, { pose: seated, w: sit }],
    t: f / 30, expr: glee > 0.5 ? "laugh" : "curious", look: [0, 4 * glee, 4 * wig],
    position: [x, 0, z], rotationY: lerp(-90, -180, turn),
  };
}
/** shot 5: seated, leans in and slaps the passing star's hand, then laughs */
export function hero5(f: number, starHand: V3): HeroState {
  const reach = sstep(B.s5, SLAP - 3, f) * (1 - sstep(SLAP + 3, SLAP + 12, f));
  const laugh = sstep(SLAP + 2, SLAP + 8, f);
  const bounce = laugh * Math.sin((f / 30) * Math.PI * 2 * 4.2);
  const base = sitPose({ lean: 22 * reach - 10 * laugh + 3 * bounce, side: -6 * reach, twist: -14 * reach + 6 * laugh });
  base.head = [-2 - 12 * laugh + 4 * bounce, 0, 4 * laugh];
  base.ikL = laugh > 0 ? { hand: [0.06, 0.82, 0.24], pole: [0.6, 0.4, -0.2], rot: [-40, -60, 0] } : { hand: [0.15, 0.66, 0.3], pole: [0.6, 0.6, -0.2], rot: [-70, 0, 10] };
  const placed = { position: HERO_SEAT.position, rotationY: HERO_SEAT.rotationY };
  const goal = toPerson(placed, starHand);
  const rest: V3 = [-0.15, 0.66, 0.3];
  const hand: V3 = [lerp(rest[0], goal[0], reach), lerp(rest[1], goal[1], reach), lerp(rest[2], goal[2], reach)];
  return {
    pose: base,
    t: f / 30, expr: laugh > 0.5 ? "laugh" : reach > 0.3 ? "determined" : "curious", look: [-10 * reach, 6 * reach, 0],
    position: HERO_SEAT.position, rotationY: HERO_SEAT.rotationY,
    reachR: { hand, pole: [-0.9, 0.4, 0.0], rot: [-80 * reach - 70 * (1 - reach), 0, -20 * reach] },
  };
}
/** shot 6: leans over to the VIP on his left to peek at the phone */
export function hero6(f: number): HeroState {
  const lean = sstep(B.s6 + 4, B.s6 + 24, f);
  const p = sitPose({ lean: 12 * lean, side: 12 * lean, twist: 14 * lean, hands: "thighs" });
  const brow = sstep(B.s6 + 30, B.s6 + 38, f);
  return {
    pose: p, t: f / 30, expr: lean > 0.5 ? (brow > 0.5 ? "wonder" : "curious") : "relieved", look: [30 * lean, -9 * lean, 4 * lean],
    position: HERO_SEAT.position, rotationY: HERO_SEAT.rotationY,
  };
}
/** shot 7 (insert): leaning in, his glass finger points at the total */
export function hero7(f: number, target: V3): HeroState {
  const p = sitPose({ lean: 22, side: 17, twist: 24, hands: "thighs" });
  const pt = 0 * sstep(REVEAL + 4, REVEAL + 14, f);   // (the glass finger did not read in the insert: he just leans in)
  const placed = { position: HERO_SEAT.position, rotationY: HERO_SEAT.rotationY };
  const rest: V3 = [0.15, 0.66, 0.3], goal = toPerson(placed, target);
  return {
    pose: p, t: f / 30, expr: pt > 0.5 ? "gasp" : "curious", look: [32, -18, 6],
    position: HERO_SEAT.position, rotationY: HERO_SEAT.rotationY,
    reachL: { hand: [lerp(rest[0], goal[0], pt), lerp(rest[1], goal[1], pt), lerp(rest[2], goal[2], pt)], pole: [0.8, 0.4, -0.3], rot: [-70 * (1 - pt), -20 * pt, 90 * pt] },
  };
}
/** shot 8: still leaning in to the phone; on "dollars" he turns his face to the viewer, gasping; "you paid nothing":
 *  leans back with his hands behind his head; grabs popcorn from the VIP's bucket and tosses it into his mouth */
export const LEANBACK = W.dollars + 14;   // 476
export const POP = { grab: LEANBACK + 30, lift: LEANBACK + 38, toss: [LEANBACK + 41, LEANBACK + 47, LEANBACK + 53] };
export function hero8(f: number, bucket: V3): HeroState {
  const turn = sstep(W.dollars - 9, W.dollars - 2, f);
  const back = sstep(LEANBACK, LEANBACK + 14, f);
  const reach = sstep(POP.grab - 9, POP.grab, f) * (1 - sstep(POP.lift - 4, POP.lift + 4, f));
  const up = sstep(POP.lift - 4, POP.lift + 4, f) * (1 - sstep(POP.toss[2] + 8, POP.toss[2] + 18, f));
  const peek = sitPose({ lean: 18, side: 15, twist: 20 - 8 * turn, hands: "thighs" });
  const p = sitPose({ lean: -14 * back + 10 * reach, side: -4 * reach, twist: -10 * reach, hands: "none" });
  const behindL: V3 = [0.1, 1.2, -0.24], behindR: V3 = [-0.1, 1.2, -0.24];
  p.ikL = { hand: behindL, pole: [1.0, 1.4, -0.4], rot: [0, 0, 0] };
  const placed = { position: HERO_SEAT.position, rotationY: HERO_SEAT.rotationY };
  const inBucket = toPerson(placed, [bucket[0], bucket[1] + 0.2, bucket[2]]);
  const atMouth: V3 = [-0.1, 1.08, 0.3];
  const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  let hand = mix3(behindR, inBucket, reach);
  hand = mix3(hand, atMouth, up);
  const mouth = POP.toss.some((tf) => f >= tf - 2 && f < tf + 5);
  const chew = f >= POP.toss[0] + 5;
  const expr: ExprName = back < 0.3 ? (turn > 0.5 ? "gasp" : "curious") : mouth ? "wonder" : chew ? "laugh" : reach > 0.3 ? "determined" : "laugh";
  return {
    pose: [{ pose: peek }, { pose: p, w: back }], t: f / 30, expr,
    look: back < 1 ? [lerp(lerp(30, 2, turn), -10 * reach, back), lerp(lerp(-14, 6, turn), -12 * reach + 10 * up, back), lerp(lerp(5, -2, turn), 0, back)] : [-10 * reach, -12 * reach + 10 * up, 0],
    position: HERO_SEAT.position, rotationY: HERO_SEAT.rotationY,
    reachR: back > 0.01 ? { hand: mix3([-0.15, 0.66, 0.3], hand, back), pole: [-0.9, 0.5, -0.3], rot: [mix(-70 * (1 - back), -60, reach + up), 0, 0] } : undefined,
  };
}
const mix = (a: number, b: number, t: number) => lerp(a, b, Math.min(1, t));

// ---------------------------------------------------------------- players
export type PlayerState = { pose: PoseInput; t: number; position: V3; rotationY: number; expr: ExprName; look?: [number, number, number?]; reachL?: IK; reachR?: IK };
/** the dunk (shot 4): run-up, take-off, flight, slam, hang on the rim, drop */
export function starDunk(f: number): PlayerState {
  const x = tween(f, [[B.s4, 8.55], [B.s4 + 6, 9.85], [B.s4 + 12, 12.1], [B.s4 + 19, 12.28], [B.s4 + 26, 12.18]], (u) => u);
  const y = tween(f, [[B.s4 + 6, 0], [B.s4 + 10, 0.74], [B.s4 + 13, 0.66], [B.s4 + 19, 0.5], [B.s4 + 24, 0]]);
  const z = tween(f, [[B.s4, -1.35], [B.s4 + 6, -0.95], [B.s4 + 12, -0.18], [B.s4 + 26, -0.05]], (u) => u);
  const u = (f - (B.s4 + 2)) / 24;
  const fly = sstep(B.s4 + 3, B.s4 + 6, f);
  return {
    pose: [{ pose: "run", t: (x - 8.55) / RUN.speed }, { pose: dunkPose(Math.max(0, u)), w: fly }],
    t: f / 30, position: [x, y, z], rotationY: 90 - 12 * sstep(B.s4 + 12, B.s4 + 22, f), expr: f < SLAM + 4 ? "determined" : "shout",
  };
}
/** the star's jog along the courtside row (shot 5): toward -x, left hand out low to the fans, slaps the hero's hand,
 *  stops just past him, turns to the court and stares at his palm, then looks up and around: who was that? */
export const STAR_Z = 7.85;
export function starRun(f: number): PlayerState & { hand: V3 } {
  const x = tween(f, [[B.s5, 7.75], [SLAP, 6.62], [SLAP + 7, 6.42], [SLAP + 12, 6.4]], (u) => (u < 1 ? u * (2 - u) * 0.5 + u * 0.5 : 1));
  const s = 7.75 - x;
  const stop = sstep(SLAP + 3, SLAP + 10, f);
  const stare = sstep(SLAP + 6, SLAP + 14, f);
  const toSeat = sstep(SLAP + 21, SLAP + 28, f);
  const out = sstep(B.s5, SLAP - 4, f) * (1 - sstep(SLAP + 2, SLAP + 8, f));
  const H = PLAYERS.star.height ?? 1;
  const handOut: V3 = [0.55, 0.99, 0.26];
  return {
    pose: [{ pose: "run", t: s / RUN.speed * 1.1 }, { pose: "stand", w: stop }, { pose: stareHand(stare), w: stare }],
    t: f / 30, position: [x, 0, STAR_Z], rotationY: -90 - 60 * sstep(SLAP + 3, SLAP + 12, f),
    expr: stare > 0.5 ? (toSeat > 0.5 ? "gasp" : "curious") : "determined",
    // stares at the palm, then looks up and around: who was that?
    look: [lerp(14, -18, toSeat) * stare, lerp(-2, 8, toSeat) * stare, 0],
    reachL: out > 0.01 ? { hand: handOut, pole: [1.0, 0.8, -0.4], rot: [0, 0, -30] } : undefined,
    // world point of the slap: the left hand out (facing -x: local +x = world +z, local forward = world -x)
    hand: [6.62 - handOut[2] * H, handOut[1] * H, STAR_Z + handOut[0] * H],
  };
}

// ---------------------------------------------------------------- the courtside people
export type SeatAct = "calm" | "clap" | "cheer" | "phone" | "popcorn" | "watch";
/** the pose of a courtside person at frame f: calm / clapping / cheering by the crowd energy */
export function seatPose(act: SeatAct, f: number, seed: number): PoseInput {
  const t = f / 30 + seed * 0.37;
  if (act === "clap") return sitClap(t);
  if (act === "cheer") return sitCheer(t);
  if (act === "phone") return { ...sitPose({ lean: 8, hands: "none" }), neck: [10, 0, 0], head: [12, 0, 0],
    ikL: { hand: [0.058, 0.885, 0.425], pole: [0.6, -0.6, -0.3], rot: [-50, -40, 0] }, ikR: { hand: [-0.058, 0.885, 0.43], pole: [-0.6, -0.6, -0.3], rot: [-50, 40, 0] } };
  if (act === "popcorn") return { ...sitPose({ lean: 4, hands: "none" }), ikL: { hand: [0.2, 0.74, 0.24], pole: [0.8, 0.6, -0.2], rot: [-60, 0, 30] }, ikR: { hand: [-0.15, 0.66, 0.3], pole: [-0.6, 0.6, -0.2], rot: [-70, 0, -10] } };
  return sitPose({ lean: act === "watch" ? 8 : 2 });
}
/** the act of a courtside person at frame f (crowd energy: they clap / cheer after the dunk) */
export function seatAct(who: ArenaWho, k: number, row: "A" | "B", f: number): SeatAct {
  if (who === "vip1" && row === "A" && k === VIP1_K) return f >= B.s6 ? "phone" : "watch";
  if (who === "vip2" && row === "A" && k === VIP2_K) return "popcorn";
  const h = (k * 7 + (row === "A" ? 3 : 5)) % 10;
  const c = cheerAt(f), e = exciteAt(f);
  if (c > 0.3 && h < 7) return "cheer";
  if (e > 0.55 && h < 5) return "clap";
  return h < 3 ? "clap" : "calm";
}
export const whoSpec = (w: ArenaWho) => ARENA_PEOPLE[w];
