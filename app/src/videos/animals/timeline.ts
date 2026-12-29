// What If 18 "Talk to Animals" timeline: every beat anchored to a word of the voice (videos/18-talk-to-animals/voice/words.json, Mike Mills, 63 s). Frames at 30 fps.
import WORDS from "../../../../videos/18-talk-to-animals/voice/words.json";
import { makeTimeline } from "../../engine/words";
export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;
export const TOTAL = 1912;
/** word starts (frames); `...End` = the end of the word */
export const W = {
  animals1: at("animals#1"), animals1End: at("animals#1>"), somebody: at("somebody"), stole: at("stole"), diamond: at("diamond"), necklace: at("necklace"), necklaceEnd: at("necklace>"), only: at("only"), witnesses: at("witnesses"), four: at("four"), animals2: at("animals#2"), animals2End: at("animals#2>"), so: at("so"), police: at("police"), call: at("call"),
  start: at("start"), dog1: at("dog#1"), it1: at("it#1"), mailman1: at("mailman#1"), mailman1End: at("mailman#1>"), he1: at("he#1"), says1: at("says#1"), did1: at("did#1"), him1End: at("him#1>"), its: at("its"), always: at("always"), mailman2: at("mailman#2"), mailman2End: at("mailman#2>"),
  dog2: at("dog#2"), wants1: at("wants#1"), help: at("help"), now: at("now"), partner: at("partner"), check: at("check"), mailman3: at("mailman#3"), dentist: at("dentist"), all: at("all"), day: at("day"), dayEnd: at("day>"),
  goldfish: at("goldfish"), i1: at("i#1"), saw: at("saw"), everything: at("everything"), everythingEnd: at("everything>"), itWasA: at("it#2"), aEnd: at("swims") - 13, swims: at("swims"), around1: at("around#1"), once: at("once"), onceEnd: at("once>"), hi: at("hi"), who1: at("who#1"), youQ: at("pigeon") - 33,
  pigeon: at("pigeon"), bread1: at("bread#1"), give1: at("give#1"), bread2: at("bread#2"), more: at("more"), bread3: at("bread#3"), give2: at("give#2"), whole: at("whole"), bag: at("bag"), bagEnd: at("bag>"), i2: at("i#2"), there: at("there"), thereEnd: at("there>"),
  told1: at("told#1"), told1End: at("told#1>"), says3: at("says#3"), mailman4: at("mailman#4"), mailman4End: at("mailman#4>"), that: at("that"), cat: at("cat"), sitting: at("sitting"), window: at("window"), doesnt: at("doesnt"), look1: at("look#1"),
  know: at("know") - 4, did2End: at("who#3") - 11, whoQ: at("who#3"), whoQEnd: at("who#3>"), looks1: at("looks#1"), bowl: at("bowl"), fill: at("fill"), up: at("up"), looks2: at("looks#2"), again: at("again"), good: at("good"), stuff: at("stuff"), stuffEnd: at("stuff>"), takes1: at("takes#1"), bite: at("bite"), takes2: at("takes#2"), time: at("time"), timeEnd: at("time>"),
  then: at("then"), looks3: at("looks#3"), who4: at("who#4"), told2: at("told#2"), mailman5: at("mailman#5"), mailman5End: at("mailman#5>"), turn: at("turn"), around2: at("around#2"), around2End: at("around#2>"), the: at("dog#4") - 4, dog4: at("dog#4"), gone: at("gone"), end: T.end,
};
/** shot starts; a shot runs to the next start */
export const CUT = {
  s1: 0, s2: 72, s3: 137, s4: 207, s5: 257, s6: 298, s7: 356, s8: 408, s9: 468, s10: 512, s11: 554, s12: 590, s13: 657, s14: 697, s15: 765, s16: 825, s17: 868, s18: 906, s19: 936, s20: 966, s21: 1006, s22: 1062, s23: 1129, s24: 1177, s25: 1210, s26: 1252, s27: 1291, s28: 1341, s29: 1373, s30: 1405, s31: 1443, s32: 1474, s33: 1522, s34: 1565, s35: 1609, s36: 1653, s37: 1710, s38: 1786, s39: 1838, end: TOTAL,
};
/** the spoken words (frames) between two frames: the mouth opens on each syllable */
export const beats = (a: number, b: number): [number, number][] => T.words.filter((w) => w.f0 >= a - 2 && w.f0 < b).flatMap((w) => { const n = Math.max(1, Math.round((w.f1 - w.f0) / 6)), d = (w.f1 - w.f0) / n; return Array.from({ length: n }, (_, i) => [Math.round(w.f0 + i * d), Math.round(w.f0 + i * d + d * 0.62)] as [number, number]); });
/** a talking animal: its `mouth` 0..1 at frame f for the words said between frames a and b */
export const jaw = (f: number, a: number, b: number): number => { let m = 0; for (const [x, y] of beats(a, b)) { const u = (f - x + 1) / (y - x + 3); if (u > 0 && u < 1) m = Math.max(m, Math.sin(Math.PI * u)); } return m; };
