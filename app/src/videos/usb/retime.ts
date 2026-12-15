// What If 09 "Bitcoin USB" draft 2: the picture is authored in draft 1 frames (timeline.ts, voice v1); this file maps them to voice v2.
// N(old) = the new frame (a real number), O(new) = the draft 1 frame to draw. Piecewise linear between spoken words, so every beat stays on its word.
import WORDS2 from "../../../../videos/09-bitcoin-usb/voice/words_v2.json";
import { makeTimeline } from "../../engine/words";
import { FPS, SEG, T, TAIL, TOTAL, VOICE_END } from "./timeline";

export const T2 = makeTimeline(WORDS2, FPS);
export const TOTAL2 = T2.end + TAIL;
/** segment start -> [its word, the lead before the word] as in timeline.ts */
const CUTS: [number, string][] = [
  [SEG.s2, "its#1"], [SEG.s3, "plug"], [SEG.s4, "over"], [SEG.s5, "nobody#1"], [SEG.s6, "but"], [SEG.s7, "so"], [SEG.s8, "dont#1"], [SEG.s9, "six#1"],
  [SEG.s10, "then"], [SEG.s11, "check"], [SEG.s12, "because"], [SEG.s13, "those"], [SEG.s14, "for#3"], [SEG.s15, "now"],
];
const BEATS = ["usb", "wallet", "back", "2016", "symbols", "password", "symbols#2", "three", "million", "exchange", "id", "split", "swap", "move", "follow", "tell",
  "mom", "safe", "post", "asleep", "woke", "six#2", "posted", "first", "bots", "every#2", "public", "forever", "lost", "stolen", "biggest", "fbi", "them", "hacker#2"];
const raw: [number, number][] = [
  ...CUTS.map(([o, w]): [number, number] => [o, T2.at(w) + (o - T.at(w))]), ...BEATS.map((w): [number, number] => [T.at(w), T2.at(w)]),
  [VOICE_END, T2.end],
];
const cuts = new Set(CUTS.map((c) => c[0]));
// cuts always count; a word beat counts only when it is >= 14 frames away from every kept anchor
const kept: [number, number][] = [[0, 0], [TOTAL, TOTAL2], ...raw.filter((r) => cuts.has(r[0]) || r[0] === VOICE_END)];
for (const r of raw) if (!cuts.has(r[0]) && kept.every((k) => Math.abs(k[0] - r[0]) >= 14)) kept.push(r);
export const MAP = kept.sort((a, b) => a[0] - b[0]);
MAP.forEach((m, i) => { if (i && m[1] <= MAP[i - 1][1]) throw new Error(`retime: not monotone at ${m}`); });
const interp = (x: number, a: 0 | 1, b: 0 | 1) => {
  let i = 1; while (i < MAP.length - 1 && MAP[i][a] <= x) i++;
  const p = MAP[i - 1], q = MAP[i];
  return p[b] + ((x - p[a]) * (q[b] - p[b])) / (q[a] - p[a]);
};
export const N = (old: number) => Math.round(interp(old, 0, 1));
export const O = (f: number) => Math.min(TOTAL - 0.001, Math.max(0, interp(f, 1, 0)));
