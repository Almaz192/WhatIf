// "You" faces in the Retro-modern manner (<ROOT>\Generations\saved\retro-modern\styles\retro.js face kit): ink-dot eyes
// under arched lids, big white eyes with small pupils for shock, thick tapered brows with sharp corners, mouths and
// whites PRINTED with the colour plate off-register, halftone blush. Painted with the same brush (brush.ts) into a
// transparent canvas that the head shader projects onto the front of the head (toon.ts HEAD); the wedge nose and the
// ears are 3D. Units are the retro sheet's pixels with the head half-width A = 42 <-> DIM.headR[0] m.
// Expressions switch (cartoon) or crossfade two textures; blinks are 0 / 0.5 / 1 drawings. Cached per drawing.
import * as THREE from "three";
import { canvasTexture } from "../engine/texcache";
import { arcPts, blob, clip, dab, fill, halftone, lerpP, movePts, outline, Pt, resample, roundPoly, stroke, wobble } from "./brush";
import { DIM } from "./rig";
import { INK } from "./toon";

export const EXPR_NAMES = ["neutral", "curious", "wonder", "scared", "shout", "relieved", "cold", "sad", "gasp", "ohno", "laugh", "determined",
  // What If 04 "Ten Million" (additive): serious / tense faces, a forced "all fine" smile, a tight satisfied half-smile
  "grim", "worried", "wary", "tense", "strain", "forced", "smirk",
  // What If 05 "No Sleep" (additive): sleeping, snoring, a baby's cry, deadpan, one raised eyebrow, warm smiles, tired /
  // wistful, talking (lip flap), a yawn
  "asleep", "snore", "cry", "deadpan", "eyebrow", "smile", "tender", "tired", "wistful", "talk", "yawn", "munch", "chew", "shock",
  // What If 06 "No Spacesuit" (additive): panic (wide eyes, lips clamped), holding the breath, blowing out, a scream, the
  // tongue out with crossed eyes, limp / unconscious, eyes squeezed shut bracing, one eye peeking, alarmed, groggy
  "panic", "holdBreath", "blowOut", "scream", "tongue", "limp", "braceShut", "peek", "alarm", "groggy", "holdPanic", "holdStrain", "embarrassed",
  // What If 06 v3 (additive): the cartoon "eyes pop out" gag: flat dark sockets, no eyes (pair with <SpringEyes>, world/space/fxMgags.tsx)
  "noEyes", "blowOpen",
  // What If 15 "Stop Time" (additive): the breath held with balloon cheeks (cheeks 1.6..2.6): sly, perfectly calm, wide-eyed, alarmed, hurting
  "holdSmug", "holdCalm", "holdBig", "holdWide", "holdHurt"] as const;
export type ExprName = (typeof EXPR_NAMES)[number];
/** identity variations for the people built from the hero model: eyelashes, freckles; (What If 05, all optional)
 *  age 0..1 = under-eye bags, smile lines, crow's feet, jowls (0.35 ~ 48 years, 1 ~ 70); kid = a child's face (bigger,
 *  lower eyes, a smaller mouth, rosier cheeks); mask = a domino eye mask in this colour */
export type FaceId = { lashes?: boolean; freckles?: boolean; age?: number; kid?: boolean; mask?: string; whites?: boolean };   // whites: What If 08 - white eyeballs behind the dot eyes, smaller pupils

const C = { white: "#fdf7ea", mouth: "#6b2020", tongue: "#e0705e", coral: "#e2704f" };
const A = 42;                                   // head half-width in sheet px == DIM.headR[0] m
export const FACE_R = DIM.headR[1];             // canvas half-size in metres (head half-height)
const U = (FACE_R / DIM.headR[0]) * A;          // canvas half-size in sheet px
const OFF: Pt = [2.8, 2.3];                     // print misregistration of every colour plate
const HEAVY = Math.PI * 0.7;                    // outlines heavier on the lower-left

type Eye = "arch" | "half" | "heavy" | "kid" | "shock" | "closed" | "sadlid" | "happy" | "squeeze" | "socket";
type Brow = "neutral" | "shock" | "worried" | "angry" | "curious" | "raise";
type Mouth = "line" | "o" | "small" | "scream" | "smile" | "chatter" | "down" | "hmm" | "gasp" | "grin" | "set" | "wobble" | "tight" | "forced" | "halfsmile" | "wail"
  | "press" | "blow" | "tongue" | "slack" | "puff" | "puffsly";
type Spec = { eye: Eye; brow: Brow; mouth: Mouth; blush: number; look?: Pt };
export const EXPRS: Record<ExprName, Spec> = {
  neutral: { eye: "arch", brow: "neutral", mouth: "line", blush: 0.6 },
  curious: { eye: "arch", brow: "curious", mouth: "hmm", blush: 0.6 },
  wonder: { eye: "kid", brow: "shock", mouth: "o", blush: 0.8, look: [1.2, -3.2] },
  scared: { eye: "shock", brow: "worried", mouth: "small", blush: 0 },
  shout: { eye: "shock", brow: "angry", mouth: "scream", blush: 0.7 },
  relieved: { eye: "closed", brow: "neutral", mouth: "smile", blush: 1 },
  cold: { eye: "heavy", brow: "worried", mouth: "chatter", blush: 1.6 },
  sad: { eye: "sadlid", brow: "worried", mouth: "down", blush: 0.4 },
  gasp: { eye: "shock", brow: "shock", mouth: "gasp", blush: 0.3, look: [1.2, 0.5] },
  ohno: { eye: "kid", brow: "worried", mouth: "wobble", blush: 0.9, look: [0.6, 2.2] },
  laugh: { eye: "happy", brow: "shock", mouth: "grin", blush: 1.2 },
  determined: { eye: "half", brow: "angry", mouth: "set", blush: 0.4 },
  grim: { eye: "half", brow: "angry", mouth: "down", blush: 0.3 },                     // a hard frown
  worried: { eye: "kid", brow: "worried", mouth: "tight", blush: 0.5, look: [0.8, 1.6] }, // open eyes, knitted brows, lips pressed
  wary: { eye: "kid", brow: "angry", mouth: "tight", blush: 0.3, look: [3.4, 0.6] },     // a suspicious side glance
  tense: { eye: "half", brow: "angry", mouth: "tight", blush: 0.4 },                    // focused, jaw set, no smile
  strain: { eye: "squeeze", brow: "angry", mouth: "chatter", blush: 1.3 },              // heavy effort: eyes squeezed, teeth clenched
  forced: { eye: "kid", brow: "worried", mouth: "forced", blush: 0.7, look: [2.8, 1.8] }, // "all fine!" - a thin strained smile under worried brows
  smirk: { eye: "half", brow: "neutral", mouth: "halfsmile", blush: 0.6 },              // a small tight satisfied half-smile
  // What If 05
  asleep: { eye: "closed", brow: "neutral", mouth: "line", blush: 0.7 },                // peacefully asleep
  snore: { eye: "closed", brow: "neutral", mouth: "small", blush: 0.8 },                  // asleep, mouth hanging open
  cry: { eye: "squeeze", brow: "worried", mouth: "wail", blush: 1.6 },                  // a baby's wail: eyes scrunched, mouth wide open
  deadpan: { eye: "half", brow: "neutral", mouth: "line", blush: 0.4 },                 // flat, unimpressed, calm
  eyebrow: { eye: "half", brow: "raise", mouth: "halfsmile", blush: 0.5, look: [0, 0.6] }, // one eyebrow up: "well?"
  smile: { eye: "arch", brow: "neutral", mouth: "smile", blush: 1.1 },                  // a warm open-eyed smile
  tender: { eye: "half", brow: "worried", mouth: "smile", blush: 1.1 },                 // soft, loving
  tired: { eye: "heavy", brow: "neutral", mouth: "line", blush: 0.3 },                  // heavy lids, flat
  wistful: { eye: "sadlid", brow: "worried", mouth: "halfsmile", blush: 0.4 },          // lonely, a faint smile
  talk: { eye: "arch", brow: "neutral", mouth: "o", blush: 0.7 },                       // mid-word (alternate with neutral / smile)
  yawn: { eye: "squeeze", brow: "worried", mouth: "wail", blush: 0.9 },                 // a big yawn
  munch: { eye: "arch", brow: "neutral", mouth: "o", blush: 0.6 },                      // awake, mouth open for the spoon
  chew: { eye: "arch", brow: "neutral", mouth: "halfsmile", blush: 0.6 },                // chewing (alternate with neutral: same eyes)
  shock: { eye: "shock", brow: "shock", mouth: "small", blush: 0.2 },                   // frozen, caught: wide eyes, tiny mouth
  // What If 06
  panic: { eye: "shock", brow: "worried", mouth: "tight", blush: 0.2 },                // wide eyes, knitted brows, lips clamped shut
  holdBreath: { eye: "kid", brow: "worried", mouth: "press", blush: 1.3, look: [0.8, 0.8] }, // cheeks puffed, lips pressed (pair with the cheeks prop)
  blowOut: { eye: "half", brow: "worried", mouth: "blow", blush: 0.6 },                  // lips rounded, blowing all the air out
  scream: { eye: "shock", brow: "worried", mouth: "scream", blush: 0.6 },                // a scream: wide eyes, mouth wide open
  tongue: { eye: "kid", brow: "shock", mouth: "tongue", blush: 0.6 },                    // mouth open, tongue tip out, eyes crossed down at it
  limp: { eye: "closed", brow: "neutral", mouth: "slack", blush: 0.2 },                  // unconscious: eyes closed, calm, lips parted
  braceShut: { eye: "squeeze", brow: "angry", mouth: "tight", blush: 0.9 },              // eyes squeezed shut, bracing
  peek: { eye: "kid", brow: "worried", mouth: "tight", blush: 0.7, look: [-1.2, 0.8] },   // one eye squeezed, the other opened a crack (peeking)
  alarm: { eye: "shock", brow: "shock", mouth: "gasp", blush: 0.2 },                    // sudden alarm: wide eyes, brows up, a gasp
  groggy: { eye: "heavy", brow: "worried", mouth: "slack", blush: 0.3 },                 // waking up: heavy lids, lips parted
  holdPanic: { eye: "shock", brow: "worried", mouth: "press", blush: 1.4 },             // still holding the breath, eyes wide in alarm
  embarrassed: { eye: "shock", brow: "worried", mouth: "small", blush: 1.8 },            // caught out: wide eyes, tiny mouth, red cheeks
  holdStrain: { eye: "squeeze", brow: "worried", mouth: "press", blush: 1.6 },               // straining: eyes squeezed shut, lips pressed (it hurts)
  blowOpen: { eye: "kid", brow: "worried", mouth: "blow", blush: 0.6, look: [0.8, 0.8] },   // v3: blowing the air out with the eyes open
  holdSmug: { eye: "arch", brow: "curious", mouth: "puffsly", blush: 1.2, look: [1.8, 0.2] },     // What If 15: holding the breath, sly, one eyebrow up
  holdCalm: { eye: "half", brow: "neutral", mouth: "puff", blush: 0.8 },                 // What If 15: holding the breath without any effort
  holdBig: { eye: "kid", brow: "curious", mouth: "puff", blush: 1.3, look: [0.4, 0.4] },    // What If 15: holding the breath, big eyes
  holdWide: { eye: "shock", brow: "worried", mouth: "puff", blush: 1.5 },                  // What If 15: holding it, alarmed
  holdHurt: { eye: "squeeze", brow: "worried", mouth: "puff", blush: 1.5 },                // What If 15: holding it, eyes squeezed shut
  noEyes: { eye: "socket", brow: "shock", mouth: "scream", blush: 0 },                  // v3: the eyes have sprung out on springs
};

// layout (sheet px, origin = head centre, y down); the two eyes are never identical
const EYES = [{ side: -1, x: -15.5, y: -1, s: 1.0 }, { side: 1, x: 16.5, y: -2.2, s: 0.9 }];
const BROW_Y = -17, MX = 1.5, MY = 27;

const hp = (pts: Pt[], r: number | number[], seed: number, amp = 0.9) => wobble(roundPoly(pts, r, 1.5), amp * 1.35, seed, true, [3, 5, 8, 13]);
const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function roundOpen(pts: Pt[], r = 3): Pt[] {
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const p0 = pts[i - 1], p = pts[i], p1 = pts[i + 1], d0 = dist(p, p0), d1 = dist(p, p1), rr = Math.min(r, d0 / 2, d1 / 2);
    const a = lerpP(p, p0, rr / d0), b = lerpP(p, p1, rr / d1);
    for (let j = 0; j <= 6; j++) { const t = j / 6, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * p[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p[1] + t * t * b[1]]); }
  }
  out.push(pts[pts.length - 1]);
  return resample(out, false, 1.2);
}
/** ink line (open), tapered */
function line(g: CanvasRenderingContext2D, pts: Pt[], w: number, seed: number, taper: [number, number] = [0.25, 0.35], o: { sharp?: boolean; r?: number; wob?: number } = {}) {
  const P = o.sharp ? roundOpen(pts, o.r ?? 3) : pts;
  stroke(g, P, { w, seed, taper, color: INK, wob: o.wob ?? 0.45, smooth: !o.sharp, tip: 0.14, jit: 0.22 });
}
/** the print: colour + off-register colour plate, then one brush outline heavier on the lower-left */
function shape(g: CanvasRenderingContext2D, pts: Pt[], col: string, w: number, seed: number, ink = true) {
  fill(g, pts, col); fill(g, movePts(pts, OFF[0], OFF[1]), col);
  if (ink) outline(g, pts, { w, seed, heavy: HEAVY, k: 0.5, color: INK });
}

function eye(g: CanvasRenderingContext2D, x: number, y: number, s: number, kind: Eye, side: number, blink: number, skin: string, sd: () => number, look: Pt = [1.2, 1.5], whites = false) {
  if (whites && (kind === "arch" || kind === "half" || kind === "heavy" || kind === "sadlid")) {   // What If 08: an eyeball behind the dot
    const lidded = !(kind === "arch" && blink < 0.25), k2 = kind === "arch" ? "heavy" : kind;
    const ly = y + (k2 === "half" ? -3.2 : -1.0) * s, tilt = k2 === "sadlid" ? 0.18 * side : 0.02 * -side;
    const Wb = blob(x, y + 0.6 * s, 8.6 * s, 8.2 * s, { nTop: 1.9, nBot: 2.2, wob: 0.06, seed: sd(), n: 50 });
    const below: Pt[] = [[x - 14 * s, ly - tilt * 12], [x + 14 * s, ly + tilt * 12], [x + 14 * s, y + 16 * s], [x - 14 * s, y + 16 * s]];
    const px = x + look[0] * 0.55 * s, py = y + 1.2 * s + look[1] * 0.45 * s;
    const body = () => { shape(g, Wb, C.white, 2.4, sd()); clip(g, Wb, () => dab(g, px, py, 3.7 * s, 4.4 * s, INK, sd())); };
    if (lidded) {
      clip(g, below, body);
      line(g, [[x - 9.5 * s, ly - tilt * 9.5 + 0.8], [x, ly - 0.6], [x + 9.5 * s, ly + tilt * 9.5 + 0.6]], 3.0, sd(), [0.2, 0.3]);
    } else {
      body();
      line(g, arcPts(x, y + 4.2 * s, 10 * s, 11.5 * s, Math.PI * 1.14, Math.PI * 1.86, 16), 2.8, sd(), [0.3, 0.35]);
    }
    return;
  }
  if (kind === "socket") { // v3: a flat dark oval (the spring starts here)
    fill(g, blob(x, y - 5 * s, 12 * s, 15 * s, { nTop: 1.8, nBot: 2.2, wob: 0.05, seed: sd(), n: 60 }), INK);
    return;
  }
  if (blink >= 0.75 && kind !== "closed") kind = "closed";
  if (kind === "happy") { // laughing: squeezed into upturned arcs
    line(g, arcPts(x, y + 3 * s, 8.5 * s, 7 * s, Math.PI * 1.12, Math.PI * 1.88, 14), 3.2, sd(), [0.3, 0.3]);
    return;
  }
  if (kind === "squeeze") { // squeezed shut with effort: a ">" / "<" pointing at the nose
    const o = -side; // toward the nose
    line(g, [[x - o * 7 * s, y - 4.5 * s], [x + o * 5 * s, y - 0.5 * s], [x - o * 7 * s, y + 3.5 * s]], 3.2, sd(), [0.3, 0.3], { sharp: true, r: 2 });
    return;
  }
  if (kind === "closed") {
    line(g, arcPts(x, y - 2.5 * s, 8.5 * s, 7.5 * s, Math.PI * 0.18, Math.PI * 0.82, 14), 3.0, sd(), [0.3, 0.3]);
    return;
  }
  if (kind === "shock" || kind === "kid") {
    const big = kind === "shock";
    const cx = x, cy = big ? y - 5 * s : y;
    const W = big ? blob(cx, cy, 13 * s, 16.5 * s, { nTop: 1.7, nBot: 2.3, wob: 0.06, seed: sd(), n: 60 }) : blob(cx, cy, 10.5 * s, 12 * s, { nTop: 1.8, nBot: 2.2, wob: 0.06, seed: sd(), n: 60 });
    shape(g, W, C.white, big ? 3.4 : 2.8, sd());
    if (big) dab(g, cx + look[0] * s, cy + 1 + look[1], 3.1 * s, 3.5 * s, INK, sd());
    else if (whites) dab(g, cx + look[0] * s, cy + look[1] * s, 4.0 * s, 4.7 * s, INK, sd());   // What If 08: smaller pupils, the whites show
    else dab(g, cx + look[0] * s, cy + look[1] * s, 5.4 * s, 6.3 * s, INK, sd());
    if (blink > 0.2) { // a skin lid over the top half
      const ly = cy - (big ? 16.5 : 12) * s * 0.05;
      clip(g, W, () => fill(g, [[cx - 20, cy - 30], [cx + 20, cy - 30], [cx + 20, ly], [cx - 20, ly]], skin));
      line(g, [[cx - 12 * s, ly + 0.5], [cx, ly - 0.8], [cx + 12 * s, ly + 0.5]], 3.0, sd(), [0.2, 0.3]);
    }
    return;
  }
  if (kind === "arch" && blink < 0.25) {
    dab(g, x, y, 3.9 * s, 4.8 * s, INK, sd());
    line(g, arcPts(x, y + 3 * s, 8.5 * s, 9.5 * s, Math.PI * 1.14, Math.PI * 1.86, 16), 2.8, sd(), [0.3, 0.35]);
    return;
  }
  // lidded dot: "half" (lid just over the top), "heavy" (lid low), "sadlid" (heavy, outer corner down); blink 0.5 = heavy
  const k2 = kind === "arch" ? "heavy" : kind;
  const ly = y + (k2 === "half" ? -1.2 : 0.8) * s, tilt = k2 === "sadlid" ? 0.18 * side : 0.02 * -side;
  clip(g, [[x - 12 * s, ly - tilt * 10], [x + 12 * s, ly + tilt * 10], [x + 12 * s, y + 14 * s], [x - 12 * s, y + 14 * s]], () => dab(g, x, y, 4.4 * s, 5.3 * s, INK, sd()));
  line(g, [[x - 8.5 * s, ly - tilt * 8.5 + 0.8], [x, ly - 0.6], [x + 8.5 * s, ly + tilt * 8.5 + 0.6]], 3.0, sd(), [0.2, 0.3]);
}
/** brows: x, y = middle; inward = direction toward the nose (+1 / -1) */
function brow(g: CanvasRenderingContext2D, x: number, y: number, s: number, inward: number, kind: Brow, sd: () => number, lift = 0, w = 4.6) {
  let P: Pt[];
  switch (kind) {
    case "shock": P = [[x - inward * 13 * s, y - 6 * s], [x - inward * 2 * s, y - 18 * s], [x + inward * 11 * s, y - 12 * s]]; break;
    case "worried": P = [[x - inward * 11 * s, y + 2 * s], [x - inward * 1 * s, y - 2 * s], [x + inward * 9 * s, y - 9 * s]]; break;
    case "angry": P = [[x - inward * 11 * s, y - 6 * s], [x - inward * 1 * s, y - 2 * s], [x + inward * 10 * s, y + 4 * s]]; break;
    default: P = [[x - inward * 10 * s, y + 1.5 * s], [x - inward * 1 * s, y - 2.5 * s - lift], [x + inward * 9 * s, y + 0.5 * s - lift * 0.4]];
  }
  line(g, P, w, sd(), inward > 0 ? [0.55, 0.15] : [0.15, 0.55], { sharp: true, r: 5 });
}
/** open mouth with tongue (+ top teeth): retro shockMouth */
function scream(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, sd: () => number, teeth = true) {
  const P = hp([[x - w * 0.5, y - h * 0.38], [x + w * 0.48, y - h * 0.46], [x + w * 0.36, y + h * 0.36], [x - w * 0.02, y + h * 0.56], [x - w * 0.42, y + h * 0.38]], [6, 6, 9, 9, 9], sd(), 0.6);
  fill(g, P, C.mouth); fill(g, movePts(P, OFF[0], OFF[1]), C.mouth);
  clip(g, P, () => {
    fill(g, blob(x + 2, y + h * 0.55, w * 0.36, h * 0.3, { seed: sd(), wob: 0.05, n: 40 }), C.tongue);
    if (teeth) { const top = y - h * 0.7, bot = (k: number) => y - h * 0.24 + k; fill(g, hp([[x - w * 0.6, top], [x + w * 0.6, top], [x + w * 0.6, bot(-1)], [x - w * 0.6, bot(1)]], 2, sd(), 0.5), C.white); }
  });
  outline(g, P, { w: 3.8, seed: sd(), heavy: HEAVY, k: 0.5, color: INK });
}
function blush(g: CanvasRenderingContext2D, x: number, y: number, r: number, amt: number, sd: () => number) {
  halftone(g, blob(x, y, r, r * 0.8, { seed: sd(), wob: 0.08, n: 40 }), { step: 3.6, rMax: 1.25 * Math.min(1.5, amt), t0: -4, t1: 1, color: C.coral });
}

/** What If 05: the age lines (soft brown, thin): under-eye bags, smile lines, crow's feet, jowls; drawn under the eyes */
function ageLines(g: CanvasRenderingContext2D, age: number, eyeKind: Eye, sd: () => number) {
  const col = "#7a4a36", w = 1.5 + 0.9 * age;
  const ln = (pts: Pt[], k = 1) => stroke(g, pts, { w: w * k, seed: sd(), taper: [0.35, 0.45], color: col, wob: 0.35, smooth: true, tip: 0.2, jit: 0.2 });
  for (const E of EYES) {
    const x = E.x, y = E.y, s = E.s;
    if (age >= 0.15) ln(arcPts(x + E.side * 0.5, y + 6.5 * s, 8.5 * s, 4.5 * s, Math.PI * 0.18, Math.PI * 0.82, 14), 0.9);    // bag
    if (age >= 0.6) ln(arcPts(x + E.side * 0.5, y + 9.5 * s, 7.5 * s, 4 * s, Math.PI * 0.25, Math.PI * 0.75, 12), 0.7);      // a second fold
    if (age >= 0.45 && eyeKind !== "shock") for (const k of [-1, 0, 1]) {                                                      // crow's feet
      const ox = x + E.side * 12.5 * s, oy = y + k * 3.5 * s;
      ln([[ox, oy], [ox + E.side * 6 * s, oy + k * 2.2 * s]], 0.75);
    }
  }
  if (age >= 0.3) for (const sx of [-1, 1]) {                                                                                  // smile lines
    const k = Math.min(1, (age - 0.2) / 0.5);
    ln([[MX + sx * 11, 12], [MX + sx * (15 + 2 * k), 20], [MX + sx * (16.5 + 2 * k), 22 + 8 * k]], 0.55 + 0.45 * k);
  }
  if (age >= 0.7) for (const sx of [-1, 1]) ln([[MX + sx * 15, MY + 8], [MX + sx * 13.5, MY + 14]], 0.7);                     // jowls
}
/** What If 05: a domino mask across the eyes, with skin-coloured holes for the eyes */
function domino(g: CanvasRenderingContext2D, col: string, skin: string, sd: () => number) {
  const P = hp([[-33, -9], [-10, -11], [1.5, -6], [13, -11], [35, -10], [33, 8], [14, 9.5], [1.5, 4], [-11, 10], [-31, 8]], [6, 4, 3, 4, 6, 7, 5, 3, 5, 7], sd(), 0.5);
  shape(g, P, col, 3.4, sd());
  for (const E of EYES) dab(g, E.x + 0.5, E.y - 0.5, 9.5 * E.s, 8 * E.s, skin, sd());
}

function drawFace(g: CanvasRenderingContext2D, e: ExprName, blink: number, skin: string, id: FaceId = {}) {
  const S = EXPRS[e];
  let n = 1;
  const sd = () => (n += 1.37) * 7.1;
  if (id.kid) { g.translate(0, 3); }                                   // a child's features sit lower on the head
  if (S.mouth === "puff" || S.mouth === "puffsly") { blush(g, -29, 17, 10, S.blush, sd); blush(g, 31, 16, 9.4, S.blush, sd); }
  else if (S.blush > 0) { blush(g, -25, 13, 7.5, S.blush * (id.kid ? 1.5 : 1), sd); blush(g, 26, 12, 6.8, S.blush * (id.kid ? 1.5 : 1), sd); }
  if (id.freckles) for (const sx of [-1, 1]) for (const [fx, fy] of [[20, 6], [26, 9], [31, 5], [23, 13], [29, 14]]) dab(g, sx * fx + 1, fy, 0.9, 0.8, "#a0603e", sd());
  if (id.age && id.age > 0) ageLines(g, id.age, S.eye, sd);
  if (id.mask) domino(g, id.mask, skin, sd);
  const eyeK = id.kid ? 1.22 : 1;
  for (const E of EYES) {
    const kind: Eye = e === "eyebrow" && E.side > 0 ? "arch" : e === "peek" && E.side > 0 ? "squeeze" : S.eye;
    const lk: Pt | undefined = e === "eyebrow" ? [0.6, 0.8] : e === "tongue" ? [-E.side * 3.4, 3.6] : S.look;
    eye(g, E.x, E.y, E.s * eyeK, kind, E.side, blink, skin, sd, lk, !!id.whites);
  }
  if (id.lashes && S.eye !== "happy" && blink < 0.75) for (const E of EYES) {
    const big = S.eye === "shock" || S.eye === "kid", ox = E.x + E.side * (big ? 11 : 7.5) * E.s, oy = E.y - (big ? 9 : 3) * E.s;
    line(g, [[ox, oy], [ox + E.side * 4.5, oy - 3.5]], 2.2, sd(), [0.1, 0.7]);
    line(g, [[ox - E.side * 1.5, oy - 3], [ox + E.side * 2.5, oy - 7]], 2.0, sd(), [0.1, 0.7]);
  }
  for (const E of EYES) {
    const inward = -E.side;
    if (S.brow === "raise") {   // one brow arched up over a wide eye, the other low and flat over a lidded eye (kept under the fringe)
      if (E.side > 0) line(g, [[E.x - 11, E.y + BROW_Y + 3], [E.x - 1, E.y + BROW_Y - 3.5], [E.x + 10, E.y + BROW_Y + 1]], 4.6, sd(), [0.15, 0.55], { sharp: true, r: 6 });
      else brow(g, E.x, E.y + BROW_Y + 5, E.s, inward, "angry", sd);
    }
    else if (S.brow === "curious") brow(g, E.x, E.y + BROW_Y + (E.side > 0 ? -5 : 1.5), E.s, inward, "neutral", sd, E.side > 0 ? 5 : -1.5);
    else brow(g, E.x, E.y + BROW_Y, E.s, inward, S.brow, sd);
  }
  const x = MX, y = MY;
  if (id.kid) { g.translate(x, y - 4); g.scale(0.8, 0.8); g.translate(-x, -y); }   // a smaller mouth, closer to the eyes
  switch (S.mouth) {
    case "line":
      line(g, [[x - 12, y], [x + 2, y + 1], [x + 16, y - 4]], 3.2, sd(), [0.25, 0.4], { sharp: true });
      line(g, [[x - 3, y + 7], [x + 6, y + 7]], 2.2, sd(), [0.3, 0.3]);
      break;
    case "hmm": // pursed to one side, a tuck in that cheek
      line(g, [[x - 6, y + 1], [x + 6, y], [x + 13, y - 3]], 3.1, sd(), [0.25, 0.3], { sharp: true });
      line(g, [[x + 16, y - 6], [x + 17, y + 0.5]], 2.0, sd(), [0.4, 0.4]);
      line(g, [[x + 0, y + 6.5], [x + 6, y + 6.5]], 2.0, sd(), [0.3, 0.3]);
      break;
    case "o": {
      const P = hp([[x - 6, y - 4], [x + 5, y - 5], [x + 8, y + 4], [x + 1, y + 10], [x - 6, y + 5]], [4, 4, 5, 5, 4], sd(), 0.4);
      fill(g, P, C.mouth); fill(g, movePts(P, OFF[0], OFF[1]), C.mouth);
      clip(g, P, () => fill(g, blob(x + 1, y + 8, 5, 3.5, { seed: sd(), n: 30 }), C.tongue));
      outline(g, P, { w: 3.2, seed: sd(), heavy: HEAVY, color: INK });
      break;
    }
    case "small": scream(g, x, y + 3, 20, 18, sd); break;
    case "scream": scream(g, x, y + 6, 32, 34, sd); break;
    case "smile":
      line(g, [[x - 14, y - 4], [x - 5, y + 3], [x + 6, y + 3], [x + 16, y - 5]], 3.2, sd(), [0.25, 0.3], { sharp: true, r: 6 });
      line(g, [[x + 17, y - 8], [x + 19, y - 3]], 2.0, sd(), [0.4, 0.4]);
      break;
    case "chatter": { // clenched, chattering teeth
      const P = hp([[x - 13, y - 3], [x + 14, y - 4.5], [x + 15, y + 6], [x - 12, y + 7]], 3, sd(), 0.4);
      shape(g, P, C.white, 3.2, sd());
      const Z: Pt[] = [];
      for (let i = 0; i <= 8; i++) Z.push([x - 11 + i * 3.1, y + 1.2 + (i % 2 ? 1.4 : -1.4)]);
      stroke(g, Z, { w: 1.6, taper: [0.2, 0.2], tip: 0.3, jit: 0.2, seed: sd(), color: INK, smooth: false });
      break;
    }
    case "down":
      line(g, [[x - 11, y + 4], [x + 1, y - 1.5], [x + 13, y + 4.5]], 3.2, sd(), [0.3, 0.35], { sharp: true, r: 5 });
      break;
    case "gasp": { // a small dropped-open oval: the sharp intake of breath
      const P = hp([[x - 5, y - 3], [x + 5, y - 4], [x + 7, y + 7], [x + 1, y + 13], [x - 5, y + 8]], [4, 4, 5, 5, 4], sd(), 0.4);
      fill(g, P, C.mouth); fill(g, movePts(P, OFF[0], OFF[1]), C.mouth);
      clip(g, P, () => fill(g, blob(x + 1, y + 11, 4.5, 3, { seed: sd(), n: 30 }), C.tongue));
      outline(g, P, { w: 3.2, seed: sd(), heavy: HEAVY, color: INK });
      break;
    }
    case "grin": { // laughing: a wide open D with top teeth and tongue
      const P = hp([[x - 17, y - 5], [x + 18, y - 6], [x + 12, y + 9], [x + 1, y + 15], [x - 11, y + 9]], [5, 5, 8, 8, 8], sd(), 0.6);
      fill(g, P, C.mouth); fill(g, movePts(P, OFF[0], OFF[1]), C.mouth);
      clip(g, P, () => {
        fill(g, blob(x + 1, y + 12, 9, 5, { seed: sd(), wob: 0.05, n: 40 }), C.tongue);
        fill(g, hp([[x - 20, y - 9], [x + 21, y - 9], [x + 20, y - 0.5], [x - 19, y + 0.5]], 2, sd(), 0.5), C.white);
      });
      outline(g, P, { w: 3.6, seed: sd(), heavy: HEAVY, k: 0.5, color: INK });
      for (const sx of [-1, 1]) line(g, [[x + sx * 20, y - 9], [x + sx * 22, y - 3]], 2.0, sd(), [0.4, 0.4]);
      break;
    }
    case "set": // determined: a short straight line, one corner pulled in
      line(g, [[x - 9, y + 1], [x + 3, y + 1.5], [x + 11, y]], 3.4, sd(), [0.15, 0.2], { sharp: true });
      line(g, [[x + 13, y - 2.5], [x + 13.5, y + 2.5]], 2.0, sd(), [0.4, 0.4]);
      break;
    case "tight": // lips pressed together: a short flat line, the corners pulled down, a crease under the lip
      line(g, [[x - 10, y + 3], [x - 4, y + 0.5], [x + 6, y + 0.5], [x + 12, y + 3.5]], 3.4, sd(), [0.2, 0.2], { sharp: true, r: 4 });
      line(g, [[x - 2, y + 8], [x + 4, y + 8]], 2.0, sd(), [0.4, 0.4]);
      break;
    case "forced": // a thin, too-wide closed smile with strained corners
      line(g, [[x - 11, y - 0.5], [x - 4, y + 2], [x + 6, y + 2], [x + 12, y - 1]], 3.0, sd(), [0.2, 0.2], { sharp: true, r: 5 });
      for (const sx of [-1, 1]) line(g, [[x + 1 + sx * 13.5, y - 3.5], [x + 1 + sx * 13, y + 1.5]], 1.9, sd(), [0.4, 0.4]);
      line(g, [[x - 2, y + 8], [x + 4, y + 8]], 2.0, sd(), [0.4, 0.4]);
      break;
    case "halfsmile": // one corner tucked up, the rest flat
      line(g, [[x - 9, y + 1.5], [x + 3, y + 1.5], [x + 11, y - 2.5]], 3.2, sd(), [0.2, 0.3], { sharp: true, r: 4 });
      line(g, [[x + 13.5, y - 5], [x + 14, y - 0.5]], 2.0, sd(), [0.4, 0.4]);
      break;
    case "wail": scream(g, x, y + 5, 26, 28, sd, false); break;   // wide open, no teeth (baby cry / yawn)
    case "press": { // What If 06: lips pressed into a small pucker, the puffed cheeks outlined
      line(g, [[x - 7, y + 1.5], [x - 2, y - 0.5], [x + 4, y - 0.5], [x + 9, y + 1.5]], 3.4, sd(), [0.2, 0.2], { sharp: true, r: 3 });
      line(g, [[x - 1, y + 6], [x + 4, y + 6]], 2.0, sd(), [0.4, 0.4]);
      for (const sx of [-1, 1]) line(g, arcPts(x + sx * 24, y - 6, 9, 13, sx > 0 ? -Math.PI * 0.05 : Math.PI * 0.62, sx > 0 ? Math.PI * 0.38 : Math.PI * 1.05, 12), 2.4, sd(), [0.4, 0.4]);
      break;
    }
    case "puff": case "puffsly": // What If 15: a tiny tight mouth squeezed between two balloon cheeks (sly: its corners tucked up), the inner edge of each cheek drawn
      if (S.mouth === "puffsly") { line(g, [[x - 8, y - 5], [x - 4, y - 1.4], [x + 1, y - 0.6], [x + 6, y - 2], [x + 10, y - 7]], 3.6, sd(), [0.15, 0.2], { sharp: true, r: 4 }); line(g, [[x + 7.5, y - 8.5], [x + 12, y - 6.5]], 2.0, sd(), [0.4, 0.4]); }
      else line(g, [[x - 6.5, y - 3], [x - 2.5, y - 1.6], [x + 1, y - 3], [x + 4.5, y - 1.6], [x + 8, y - 3]], 3.6, sd(), [0.15, 0.15], { sharp: true, r: 2.5 });
      for (const sx of [-1, 1]) line(g, arcPts(x + sx * 28, y - 8, 15.5, 16.5, sx > 0 ? Math.PI * 0.72 : -Math.PI * 0.26, sx > 0 ? Math.PI * 1.26 : Math.PI * 0.28, 16), 2.7, sd(), [0.45, 0.45]);
      break;
    case "blow": { // What If 06: lips rounded forward, a small dark O
      const P = hp([[x - 4, y - 3], [x + 4, y - 4], [x + 6, y + 3], [x + 1, y + 7], [x - 4, y + 4]], [3, 3, 4, 4, 3], sd(), 0.3);
      fill(g, P, C.mouth); fill(g, movePts(P, OFF[0], OFF[1]), C.mouth);
      outline(g, P, { w: 3.6, seed: sd(), heavy: HEAVY, color: INK });
      for (const sx of [-1, 1]) line(g, [[x + sx * 9, y - 4], [x + sx * 10.5, y + 3]], 1.8, sd(), [0.4, 0.4]);
      break;
    }
    case "tongue": { // What If 06: mouth open, the tongue tip out over the lower lip
      const P = hp([[x - 10, y - 4], [x + 10, y - 5], [x + 12, y + 5], [x + 1, y + 10], [x - 10, y + 5]], [5, 5, 6, 6, 5], sd(), 0.4);
      fill(g, P, C.mouth); fill(g, movePts(P, OFF[0], OFF[1]), C.mouth);
      outline(g, P, { w: 3.4, seed: sd(), heavy: HEAVY, k: 0.5, color: INK });
      const T = blob(x + 1.5, y + 9.5, 7.5, 8, { nTop: 2, nBot: 2.2, wob: 0.04, seed: sd(), n: 40 });
      shape(g, T, C.tongue, 3.0, sd());
      line(g, [[x + 1.5, y + 5.5], [x + 1.5, y + 11]], 1.6, sd(), [0.4, 0.4]);
      break;
    }
    case "slack": { // What If 06: lips parted, a thin dark sliver
      const P = hp([[x - 7, y + 0.5], [x + 7, y - 0.5], [x + 6, y + 3.5], [x - 6, y + 3.5]], [2, 2, 2, 2], sd(), 0.3);
      fill(g, P, C.mouth);
      outline(g, P, { w: 2.6, seed: sd(), heavy: HEAVY, color: INK });
      break;
    }
    case "wobble": { // oh no: a wavy, slightly open grimace
      const P: Pt[] = [];
      for (let i = 0; i <= 8; i++) { const u = -1 + i / 4; P.push([x + u * 12, y + 2 - 2.5 * u * u + 1.8 * Math.sin(u * Math.PI * 2.4)]); }
      line(g, P, 3.0, sd(), [0.25, 0.25]);
      line(g, [[x - 3, y + 9], [x + 4, y + 9.5]], 2.0, sd(), [0.4, 0.4]);
      break;
    }
  }
}

/** blink drawings: 0 open, 0.5 half, 1 shut */
export const quantBlink = (b: number) => (b < 0.25 ? 0 : b < 0.75 ? 0.5 : 1);
/** the face texture of an expression at a blink step, `res` px square (512 / 1024 / 2048) */
export function faceTexture(e: ExprName, blink: number, skin: string, res: number, frame: number, id: FaceId = {}): THREE.Texture {
  const b = quantBlink(blink), k = res / (2 * U);
  const extra = (id.age ? `|a${id.age.toFixed(2)}` : "") + (id.kid ? "|kid" : "") + (id.mask ? `|m${id.mask}` : "") + (id.whites ? "|w" : "");
  const tex = canvasTexture(`wiFaceRetro|${e}|${b}|${skin}|${id.lashes ? 1 : 0}${id.freckles ? 1 : 0}${extra}`, res, res, k, frame, (g) => { g.translate(U, U); drawFace(g, e, b, skin, id); });
  if (!tex.premultiplyAlpha) { tex.premultiplyAlpha = true; tex.needsUpdate = true; }
  return tex;
}
/** automatic blinks: one every ~3-5 s, sometimes double, deterministic per seed */
export function autoBlink(t: number, seed: number) {
  const T = 3.3 + (seed % 7) * 0.23, d = 0.16;
  const ph = (((t + (seed % 11) * 0.41) % T) + T) % T;
  if (ph < d) return Math.sin((Math.PI * ph) / d);
  if (seed % 3 === 0 && ph > 0.27 && ph < 0.27 + d) return Math.sin((Math.PI * (ph - 0.27)) / d);
  return 0;
}
