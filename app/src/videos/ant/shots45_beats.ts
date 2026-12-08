// Shots 4-5 beats: every frame of the segment [SEG.monster, TOTAL) comes from a word of the voice (timeline.ts T.at),
// never raw seconds. Plus the small animation helpers shared by the shots45 files (ramps, monotone spline, V3 tracks).
import { SEG, T, TOTAL, VOICE_END } from "./timeline";

const at = T.at;
export const B4 = {
  start: SEG.monster,            // out of the moss into the stone area (shots23 ends inside the moss)
  then: at("then"),              // "Then something crawls out from under a rock" -> silence, the hero has stopped
  crawls: at("crawls"),          // the antennae slide out of the dark gap
  rock: at("rock"),
  has: at("it#2"),               // "It has thirty legs" -> head + legs pair by pair
  thirty: at("thirty"),
  legs: at("legs#1"),
  long: at("long"),              // "it's as long as a bus" -> pulled back: the whole bus-long body, you tiny in front
  bus: at("bus"),
  front: at("front"),            // "and its front legs have turned into venom fangs"
  venom: at("venom"),
  fangs: at("fangs>"),
  centi: at("centipede"),        // "It's a centipede" -> it turns toward you
  hunts: at("hunts"),            // "and it hunts things exactly your size" -> it charges, you run for the crack
  your: at("your#2"),
  size: at("size#3"),            // you dive in
  hide: at("you#9"),             // "You hide until it's gone" -> the legs rush overhead like a train
  gone: at("gone"),
  sun: at("sun"),                // "but when the sun goes down" -> time-lapse dissolve to sunset
  down: at("down"),
  real: at("real"),              // "the real danger starts" -> you climb out
  starts: at("starts>"),
  because: at("because#4"),      // "because tiny bodies lose heat super fast" -> sitting, shivering, frosty breath
  lose: at("lose"),
  heat: at("heat"),
  fast: at("fast>"),
  ants: at("ants"),              // "Ants are cold-blooded" -> thermal camera: the ant stays cold
  cold: at("coldblooded"),
  warm: at("warm"),
  butYou: at("but#4"),           // "but you do" -> you glow warm
  doo: at("do>"),
  smallest: at("smallest"),      // "The smallest mammal on Earth ..." -> the slow rise starts, the glow drains
  shrew: at("shrew"),
  dies: at("dies>"),
  thousand: at("thousand"),
  survived: at("survived"),      // "You survived the crater, the water and the monster"
  monster: at("monster"),
  coldWould: at("cold#1"),       // "but the cold would get you" -> a tiny fading dot
  getYou: at("you#12>"),
  subscribe: at("subscribe"),    // "Subscribe if you think you'd make it to sunrise" -> dark, sunrise glow, SUBSCRIBE
  sunrise: at("sunrise"),
  voiceEnd: VOICE_END,
  end: TOTAL,
};

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** smoothstep ramp 0 -> 1 between frames a and b */
export const ramp = (f: number, a: number, b: number) => { const x = clamp01((f - a) / Math.max(1e-6, b - a)); return x * x * (3 - 2 * x); };
/** smootherstep ramp */
export const ramp5 = (f: number, a: number, b: number) => { const x = clamp01((f - a) / Math.max(1e-6, b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeIn = (x: number) => Math.pow(clamp01(x), 3);

/** monotone cubic (Fritsch-Carlson) through [frame, value] keys: smooth velocity through every key, no overshoot;
 *  both end slopes are 0 (eases in and out) */
export function spline(f: number, keys: [number, number][]): number {
  const n = keys.length;
  if (n === 1 || f <= keys[0][0]) return keys[0][1];
  if (f >= keys[n - 1][0]) return keys[n - 1][1];
  const h: number[] = [], d: number[] = [];
  for (let i = 0; i < n - 1; i++) { h[i] = keys[i + 1][0] - keys[i][0]; d[i] = (keys[i + 1][1] - keys[i][1]) / h[i]; }
  const m: number[] = new Array(n);
  m[0] = 0; m[n - 1] = 0;
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
  }
  let i = 0;
  while (i < n - 2 && f >= keys[i + 1][0]) i++;
  const t = (f - keys[i][0]) / h[i], t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * keys[i][1] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * keys[i + 1][1] + (t3 - t2) * h[i] * m[i + 1];
}
export type V3 = [number, number, number];
/** a V3 through [frame, V3] keys, each component a monotone spline */
export const track3 = (keys: [number, V3][], f: number): V3 =>
  [0, 1, 2].map((i) => spline(f, keys.map(([k, p]) => [k, p[i]] as [number, number]))) as V3;
export const mix3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/** distance travelled by frame f for a speed profile (AU per frame), integrated per frame from f0 (table, built once) */
export function travel(f0: number, f1: number, speed: (f: number) => number) {
  const n = Math.max(1, f1 - f0 + 1), cum = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) cum[i] = cum[i - 1] + 0.5 * (speed(f0 + i - 1) + speed(f0 + i));
  return (f: number) => {
    if (f <= f0) return 0;
    const x = Math.min(n, f - f0), i = Math.floor(x), t = x - i;
    return cum[i] + (cum[Math.min(n, i + 1)] - cum[i]) * t;
  };
}
