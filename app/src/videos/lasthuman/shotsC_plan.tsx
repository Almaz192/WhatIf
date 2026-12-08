// What If 03 "Last Human", agent C: beats and the state of every machine as functions of the absolute frame (pure maths,
// no scene). Shots s3 (phone), s3b (cell site), s4 (power plant), s6b (pumps). Every beat is anchored to a word of
// timeline.ts W, so a retimed voice moves the events with it.
import type { LedState } from "../../world/last/tower";
import { BREAKERS, GAUGES, PlantState, TILES } from "../../world/last/plant";
import type { PumpState } from "../../world/last/pumps";
import type { PhoneUI } from "../../world/last/phone";
import { rng } from "../../world/util";
import { SEG, W } from "./timeline";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** shot boundaries (absolute frames) */
export const C = {
  s3: SEG.s3,                 // 198 street at noon: he holds the phone up
  s3screen: W.phone + 7,      // 236 POV insert: the bars drop, "No service"
  s3b: SEG.s3b,               // 271 the rooftop cell site, push in to the battery cabinet
  s4: SEG.s4,                 // 349 the control room: alarms, needles fall
  s4hall: W.power - 5,        // 413 through the glass: the turbine winds down, the lights die
  s4end: SEG.s4b,             // 455
  s6b: SEG.s6b,               // 662 the pump hall: the pumps wind down and stop
  s6bEnd: SEG.s7,             // 712
};

/** key sound events (absolute frames) */
export const EV = {
  // s3
  raise: W.phone - 2,               // 227 he lifts the phone higher
  bars: [240, 244, 249, 253],       // each signal bar goes out (a soft tick)
  noService: 255,                   // "No service" (error blip)
  // s3b
  ledAmber: 316,                    // the LED turns amber (relay click)
  ledOff: 333,                      // the LED dies (last flicker 333-336)
  // s4
  alarm: W.noOne,                   // 379 the annunciator cascade starts (alarm horn)
  beacon: W.noOne + 7,              // 386 red beacons start turning
  trips: W.run + 1,                 // 395.. breakers trip one by one (clacks) until ~413
  spinDown: 428,                    // the turbine starts to coast down (whine falling)
  hallOff: [437, 440, 443] as [number, number, number],   // high-bay rows clunk off (with a flicker)
  emHall: 438,                      // emergency lamps on (hall)
  roomOff: 446,                     // control-room panels die (flicker 445-447)
  emRoom: 447,
  // s6b
  pumpsStop: W.pumps - 2,           // 689 the motors lose power and wind down (stop ~710)
  runOff: W.pumps - 1,              // 690 RUN lamps off (relay)
  gaugeDrop: W.pumps + 2,           // 693 the needle falls (at 0 by ~707)
};

// ---------------------------------------------------------------- s3: the phone screen
export function phoneUiAt(f: number): PhoneUI {
  // the next bar blinks for 3 frames, then goes; 4 -> 0 over 240..253
  const B = EV.bars;
  let bars = 4;
  for (let i = 0; i < 4; i++) if (f >= B[i] - 3) bars = f >= B[i] ? 3 - i : 4 - i - 0.5;
  return { bars, noSvc: ss(EV.noService, EV.noService + 5, f), bright: 1.15 };
}

// ---------------------------------------------------------------- s3b: the battery monitor
export function ledAt(f: number): LedState {
  if (f < EV.ledAmber) {
    const on = (f - 271) % 20 < 14 ? 1 : 0.06;           // green, slow blink
    return { col: "#3cff6e", on, bars: f < 300 ? 2 : 1 };
  }
  if (f < EV.ledOff) {
    const on = (f - EV.ledAmber) % 10 < 6 ? 1 : 0.05;     // amber, faster blink
    return { col: "#ffad1f", on, bars: 1 };
  }
  const fl = [0.5, 0.0, 0.25, 0.0][f - EV.ledOff] ?? 0;   // last flicker, then dark
  return { col: "#ffad1f", on: fl, bars: f < EV.ledOff + 2 ? 1 : 0 };
}

// ---------------------------------------------------------------- s4: the power plant
const R = rng(404);
const TILE_T = TILES.map(() => EV.alarm + Math.floor(R() * 26));
const TILE_PH = TILES.map(() => Math.floor(R() * 12));
const PRE_LIT = new Set([3, 17, 26]);
const NEEDLE = GAUGES.map((_, i) => ({ v0: i === 0 ? 0.66 : 0.45 + R() * 0.35, v1: i === 0 ? 0.03 : 0.03 + R() * 0.12, t0: i === 0 ? EV.spinDown : W.run - 6 + Math.floor(R() * 22), d: 18 + Math.floor(R() * 16) }));
const BREAK_T = Array.from({ length: BREAKERS }, (_, i) => EV.trips + Math.floor(i * 1.3 + R() * 3));
/** a light dying: on until t, a 3-frame flicker, then off */
const dies = (f: number, t: number) => (f < t - 2 ? 1 : f < t + 1 ? [0.25, 0.85, 0.15][f - (t - 2)] : 0);
const comesOn = (f: number, t: number) => ss(t, t + 3, f);
/** the turbine's angular speed (rad / frame) and angle: 3000 rpm, coasting down from EV.spinDown */
const W0 = (50 * 2 * Math.PI) / 30, TAU = 6.2;
export const turbineOmega = (f: number) => (f < EV.spinDown ? W0 : W0 * Math.exp(-(f - EV.spinDown) / TAU));
export const turbineAngle = (f: number) => (f < EV.spinDown ? W0 * (f - 300) : W0 * (EV.spinDown - 300) + W0 * TAU * (1 - Math.exp(-(f - EV.spinDown) / TAU)));

export function plantAt(f: number): PlantState {
  const tiles = TILES.map((_, i) => {
    if (PRE_LIT.has(i)) return 1;
    if (f < TILE_T[i]) return 0;
    return (f - TILE_T[i] + TILE_PH[i]) % 14 < 9 ? 1 : 0.08;
  });
  const beat = (f - EV.beacon) / 30 * 1.4;
  const beacon = f < EV.beacon ? 0 : Math.pow(0.5 + 0.5 * Math.sin(beat * Math.PI * 2), 3);
  const needles = NEEDLE.map((n, i) => {
    const v = mix(n.v0, n.v1, ss(n.t0, n.t0 + n.d, f));
    return v + (f < n.t0 ? 0.004 * Math.sin(f * 1.7 + i) : 0);
  });
  const breakers = BREAK_T.map((t) => (f < t ? 1 : 0));
  return {
    hall: [dies(f, EV.hallOff[1]), dies(f, EV.hallOff[2]), dies(f, EV.hallOff[0])],
    room: dies(f, EV.roomOff), screens: dies(f, EV.roomOff), alarmMode: f >= EV.alarm + 3 ? 1 : 0,
    emergency: [comesOn(f, EV.emHall), comesOn(f, EV.emRoom)],
    tiles, beacon, needles, breakers,
    omega: turbineOmega(f), angle: turbineAngle(f),
  };
}

// ---------------------------------------------------------------- s6b: the pumps
const P0 = (1500 / 60) * 2 * Math.PI / 30, PTAU = 5.2;
export function pumpsAt(f: number): PumpState {
  const t0 = EV.pumpsStop;
  const omega = f < t0 ? P0 : P0 * Math.exp(-(f - t0) / PTAU);
  const angle = f < t0 ? P0 * (f - 600) : P0 * (t0 - 600) + P0 * PTAU * (1 - Math.exp(-(f - t0) / PTAU));
  const gauge = mix(0.62, 0.0, ss(EV.gaugeDrop, EV.gaugeDrop + 14, f));
  const jitter = 0.008 * Math.sin(f * 2.9) * Math.min(1, omega / P0);
  return { omega, angle, run: f < EV.runOff ? 1 : 0, gauge, jitter };
}
