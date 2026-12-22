// What If 16 "Everything you said came true": every beat is anchored to a word of the voice (videos/16-words-come-true/voice/words.json, Mike Mills, 65.7 s). 30 fps.
// THE LOOP: the opening and the closing are ONE continuous scene at the window in "window time" tau = wt(f): the opening runs tau 0.., the closing runs tau -120..0,
// so frame TOTAL would be frame 0. Everything in that scene (camera, rain, his pose, the tiny umbrella) is a function of tau only.
import WORDS from "../../../../videos/16-words-come-true/voice/words.json";
import { makeTimeline } from "../../engine/words";
export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;
export const TOTAL = 1970;
export const W = {
  everything: at("everything"), said: at("said"), true1: at("true"), know: at("know"), look1: at("look#1"), window1: at("window#1"), wow1: at("wow#1"), its1: at("its#1"), raining1: at("raining#1"), cats1: at("cats#1"), dogs1: at("dogs#1"),
  cat: at("cat"), lands: at("lands"), car1: at("car#1"), dog: at("dog"), tiny: at("tiny"), umbrellas: at("umbrellas"), run: at("run"), room: at("room"), okay: at("okay"), want1: at("want#1"), million: at("million"), dollars: at("dollars"), boom: at("boom"), bed: at("bed"),
  six: at("six"), five: at("five"), are: at("are"), fly: at("fly"), can2: at("can#2"), homework: at("homework"), done: at("done"), once: at("once"), itis: at("is#2"), best: at("best"), life: at("life"), until: at("until"), mean: at("mean"),
  friend: at("friend"), calls: at("calls"), wanna: at("wanna"), lunch: at("lunch"), yeah: at("yeah"), could: at("could"), eat: at("eat"), horse1: at("horse#1"), theres: at("theres"), horse2: at("horse#2"), kitchen: at("kitchen"), holding: at("holding"), fork: at("fork"),
  no1: at("no#1"), no2: at("no#2"), no3: at("no#3"), this: at("this"), driving: at("driving"), wall1: at("wall#1"), now: at("now"), car2: at("car#2"), on2: at("wall#2"), cover: at("cover"), mouth: at("mouth"), talking: at("talking"), word: at("word"),
  mom: at("mom"), walks: at("walks"), sees: at("sees"), cats2: at("cats#2"), horse3: at("horse#3"), car3: at("car#3"), what2: at("what#2"), here: at("here"), want2: at("want#2"), explain: at("explain"), dont2: at("dont#3"), dont3: at("dont#4"),
  ugh: at("ugh"), forget: at("forget"), it: at("forget>"), everybody: at("everybody"), does: at("does"), even: at("even"), you2: at("even>"), look2: at("look#2"), window2: at("window#2"), wow2: at("wow#2"), its2: at("its#4"), raining2: at("raining#2"), cats3: at("cats#3"), dogs2: at("dogs#2"), end: T.end,
};
/** shot starts; a shot runs to the next start. No shot is shorter than 30 frames. */
export const CUT = {
  s1: 0, s2: 76, s3: 152, s4: 238, s5: 327, s6: 374, s7: 410, s8: 484, s9: 533, s10: 596, s11: 658, s12: 704, s13: 753, s14: 806, s15: 872, s16: 906, s17: 937, s18: 1004, s19: 1049, s20: 1082, s21: 1122,
  s22: 1184, s23: 1258, s24: 1317, s25: 1355, s26: 1402, s27: 1436, s28: 1466, s29: 1496, s30: 1541, s31: 1606, s32: 1678, s33: 1764, s34: 1811, s35: 1850, end: TOTAL,
};
/** the soft click of the world after "forget it" */
export const CLICK = 1742;
/** window time (see THE LOOP) */
export const wt = (f: number) => (f >= CUT.s35 ? f - TOTAL : f);
/** syllable-ish beats of a quoted line: [from, to) frames in which the speaker's mouth is open */
export const beats = (a: number, b: number): [number, number][] => T.words.filter((w) => w.f0 >= a - 1 && w.f0 < b).flatMap((w) => { const n = Math.max(1, Math.round((w.f1 - w.f0) / 8)), d = (w.f1 - w.f0) / n; return Array.from({ length: n }, (_, i) => [Math.round(w.f0 + i * d), Math.round(w.f0 + (i + 0.62) * d)] as [number, number]); });
