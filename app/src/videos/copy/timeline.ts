// What If 20 "Copy Yourself" timeline: every beat is anchored to a word of the voice (videos/20-copy-yourself/voice/words.json). 30 fps.
// Use only CUT.* and W.* (plus small offsets), never absolute frame numbers.
import WORDS from "../../../../videos/20-copy-yourself/voice/words.json";
import { makeTimeline } from "../../engine/words";
export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;
export const W = {
  what: at("what"), copy1: at("copy#1"), yourself: at("yourself"), hookEnd: at("yourself>"),
  one1: at("one#1"), copy2: at("copy#2"), copy2End: at("copy#2>"), he: at("he"), school: at("school"), schoolEnd: at("school>"), goBack: at("go#1"), bed: at("bed"), bedEnd: at("bed>"),
  so1: at("so#1"), five1: at("five#1"), more: at("more"), moreEnd: at("more>"), every: at("every"), number0: at("number#1"), arm1: at("arm#1"), arm1End: at("arm#1>"), nobody1: at("nobody#1"), confused: at("confused"), confusedEnd: at("confused>"),
  two1: at("two#1"), homework: at("homework"), homeworkEnd: at("homework>"), three: at("three"), dishes: at("dishes"), dishesEnd: at("dishes>"), four1: at("four#1"), visits: at("visits"), grandma: at("grandma"), grandmaEnd: at("grandma>"), she: at("she"), nicer: at("nicer"), nicerEnd: at("you#5>"),
  five2: at("five#2"), brushes: at("brushes"), teeth1: at("teeth#1"), forYou1End: at("you#6>"), thats: at("thats"), teeth2: at("teeth#2"), work: at("work"), workEnd: at("work>"), six1: at("six#1"), yelled: at("yelled"), yelledEnd: at("you#7>"),
  then: at("then"), rob: at("rob"), candy: at("candy"), store: at("store"), storeEnd: at("store>"), but: at("but"), thirty: at("thirty"), saw: at("saw"), math: at("math"), classEnd: at("class>"), police: at("police"), sorry: at("sorry"), sorryEnd: at("sorry>"), drive: at("drive"), home1: at("home#1"), home1End: at("home#1>"),
  home2: at("home#2"), dark: at("dark"), darkEnd: at("dark>"), postcard: at("postcard"), fridge: at("fridge"), hawaii1: at("hawaii#1"), hawaii1End: at("hawaii#1>"), dont: at("dont"), anybody: at("anybody"), hawaii2End: at("hawaii#2>"), turn: at("turn"), light: at("light"), lightEnd: at("light>"),
  all: at("all"), six2: at("six#2"), copies: at("copies"), sitting: at("sitting"), table: at("table"), tableEnd: at("table>"),
  we1: at("we#1"), meeting: at("meeting"), meetingEnd: at("meeting>"), says2: at("says#2"), four2End: at("four#2>"), somebody: at("somebody"), dentist: at("dentist"), dentistEnd: at("dentist>"), voted: at("voted"), votedEnd: at("voted>"), its2: at("its#2"), itsYouEnd: at("you#11>"),
  cant: at("cant"), send: at("send"), meEnd: at("me>"), say2End: at("say#2>"), im: at("im"), real: at("real"), realEnd: at("one#2>"),
  nobody2: at("nobody#2"), anythingEnd: at("anything>"), two2: at("two#2"), looks: at("looks"), floor: at("floor"), floorEnd: at("floor>"),
  buddy: at("buddy"), buddyEnd: at("buddy>"), four3End: at("four#3>"), look: at("look"), arm2: at("arm#2"), arm2End: at("arm#2>"), youve: at("youve"), never: at("never"), looked: at("looked"), arm3: at("arm#3"), arm3End: at("arm#3>"),
  pull: at("pull"), sleeve: at("sleeve"), sleeveEnd: at("sleeve>"), seven: at("seven"), sevenEnd: at("seven>"), end: T.end,
};
/** e1, the wordless last picture, then a hard cut */
export const TOTAL = W.sevenEnd + 12 + 50;
/** shot starts; a shot runs to the next start (videos/20-copy-yourself/shotlist.md) */
export const CUT = {
  h1: 0, h2: W.hookEnd + 6, h3: W.he - 6, h4: W.goBack - 9,
  n1: W.so1 - 4, n2: W.every - 6, n3: W.arm1End + 2,
  g2: W.two1 - 10, g3: W.three - 10, g4: W.four1 - 14, g4b: W.she - 6, g5: W.five2 - 8, g5b: W.thats - 5, g6: W.six1 - 9,
  c1: W.then - 6, c1b: W.but - 32, c3: W.but - 2, c4: W.police - 9, c5: W.drive - 9,
  k1: W.home2 - 9, k2: W.postcard - 12, k3: W.dont - 9, k4: W.turn - 9, k5: W.all - 8,
  t1: W.we1 - 9, t2: W.somebody - 6, t3: W.voted - 18, t4: W.its2 - 8, t5: W.cant - 6, t6: W.im - 10, t7: W.nobody2 - 14, t8: W.two2 - 14,
  t9: W.buddy - 12, t10: W.look - 7, t11: W.youve - 10, t12: W.pull - 12, t13: W.seven - 12, e1: W.sevenEnd + 12,
  end: TOTAL,
};
/** the spoken words (frames) between two frames: the mouth of whoever is quoted opens on each of them */
export const beats = (a: number, b: number): [number, number][] => T.words.filter((w) => w.f0 >= a - 2 && w.f0 < b).flatMap((w) => { const n = Math.max(1, Math.round((w.f1 - w.f0) / 6)), d = (w.f1 - w.f0) / n; return Array.from({ length: n }, (_, i) => [Math.round(w.f0 + i * d), Math.round(w.f0 + i * d + d * 0.62)] as [number, number]); });
