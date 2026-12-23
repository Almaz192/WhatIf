// What If 17 "Un-rob a Bank" timeline: every beat anchored to a word of the voice (videos/17-unrob-bank/voice/words.json, Mike Mills, 65.8 s). Frames at 30 fps.
import WORDS from "../../../../videos/17-unrob-bank/voice/words.json";
import { makeTimeline } from "../../engine/words";
export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;
export const TOTAL = 2012;
export const W = {
  unrob: at("unrob"), bank1: at("bank#1"), did: at("did"), stole: at("stole"), ten: at("ten#1"), million: at("million"), dollars: at("dollars"), nobody1: at("nobody#1"), saw: at("saw"), nobody2: at("nobody#2"), knows: at("knows"),
  phone: at("phone"), rings: at("rings"), its: at("its#1"), grandma1: at("grandma"), shes1: at("shes#1"), crying1: at("crying#1"), somebody: at("somebody"), robbed: at("robbed"), bank2: at("bank#2"), all1: at("all#1"), money: at("moneys"), gone: at("gone"), goneEnd: at("gone>"),
  look1: at("look#1"), bag1: at("bag#1"), have: at("have"), put1: at("put#1"), back1: at("back#1"), before: at("before"), opens: at("opens"),
  so: at("so"), three1: at("three#1"), morning1: at("morning#1"), break1: at("break#1"), same1: at("same#1"), bank4: at("bank#4"), again1: at("again#1"), climb: at("climb"), same2: at("same#2"), window: at("window"), but1: at("but#1"), bag2: at("bag#2"), full1: at("full#1"), full1End: at("full#1>"),
  stuck: at("stuck"), stuckEnd: at("stuck>"), wiggle: at("wiggle"), fall: at("fall"), fallIn: at("in#2"), open: at("open"), vault1: at("vault#1"), put2: at("put#2"), all2: at("all#2"), back2: at("back#2"), one1: at("one#1"), stack: at("stack"), time: at("time#2"), sweep: at("sweep"), floor: at("floor"),
  almost: at("almost"), out: at("out"), hear: at("hear"), glass: at("glass"), break2: at("break#2"), three2: at("three#2"), masks: at("masks"), walk: at("walk"), look2: at("look#2"), vault2: at("vault#2"), itsFull: at("full#2") - 7, full2: at("full#2"), no: at("no"), noEnd: at("no>"), grab: at("grab"), mop: at("mop"),
  i: at("i"), just: at("just"), put3: at("put#3"), that: at("that"), back3: at("back#3"), backEnd: at("back#3>"), ten2: at("ten#2"), later: at("later"), tied: at("tied"), up: at("up"), police: at("police"), come: at("come"), hero: at("hero"),
  grandma2: at("grandmas"), crying2: at("crying#2"), happy: at("happy"), happyEnd: at("happy>"), cop: at("cop"), stops: at("stops"), writing: at("writing"), looks: at("looks"), question: at("question"), oneQ: at("one#3"), what2: at("what#2"), doing: at("doing"), bank5: at("bank#5"), three4: at("three#4"), morning2: at("morning#2"), end: T.end,
};
/** shot starts; a shot runs to the next start */
export const CUT = {
  s1: 0, s2: 76, s3: 161, s4: 232, s5a: 303, s5b: 388, s6a: 442, s6b: 478, s7a: 522, s7b: 566, s8a: 614, s8b: 700, s9a: 740, s9b: 789, s10: 868, s11a: 926, s11b: 957, s12a: 989, s12b: 1022, s13: 1058, s14: 1097, s15: 1135,
  s16a: 1184, s16b: 1214, s17: 1246, s18a: 1302, s18b: 1344, s19a: 1386, s19b: 1416, s20a: 1447, s20b: 1492, s21: 1530, s22: 1606, s23: 1636, s24: 1666, s25: 1752, s26: 1808, s27: 1856, s28: 1936, end: TOTAL,
};
/** the spoken words (frames) between two frames: the mouth opens on each of them */
export const beats = (a: number, b: number): [number, number][] => T.words.filter((w) => w.f0 >= a - 2 && w.f0 < b).flatMap((w) => { const n = Math.max(1, Math.round((w.f1 - w.f0) / 6)), d = (w.f1 - w.f0) / n; return Array.from({ length: n }, (_, i) => [Math.round(w.f0 + i * d), Math.round(w.f0 + i * d + d * 0.62)] as [number, number]); });
