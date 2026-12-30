// What If 19 "Read by Touch" timeline: every beat is anchored to a word of the voice (videos/19-read-by-touch/voice/words.json). 30 fps.
// The words are the real voice (voice/build_voice.sh): use only CUT.* and W.* (plus small offsets), never absolute frame numbers, and let a shot stretch or shrink by ~20 %.
import WORDS from "../../../../videos/19-read-by-touch/voice/words.json";
import { makeTimeline } from "../../engine/words";
export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;
export const W = {
  what: at("what"), read1: at("read#1"), anyBook: at("any"), touching: at("touching"), hookEnd: at("it#1>"),
  touch1: at("touch#1"), math1: at("math#1"), open1: at("open#1"), now1: at("now#1"), know1: at("know#1"), math2: at("math#2"), math2End: at("math#2>"),
  touch2: at("touch#2"), karate: at("karate"), break1: at("break"), desk: at("desk"), deskEnd: at("desk>"),
  touch3: at("touch#3"), sister: at("sisters"), diary: at("diary"), diaryEnd: at("diary>"), wish: at("wish"), hadnt: at("hadnt"), hadntEnd: at("hadnt>"),
  touch4: at("touch#4"), italian1: at("italian#1"), dictionary: at("dictionary"), dictEnd: at("dictionary>"), little1: at("little#1"), restaurant: at("restaurant"), order: at("order"), pizza: at("pizza"), italian2: at("italian#2"), chef: at("chef"), cries: at("cries"), criesEnd: at("cries>"),
  eat: at("eat"), every1: at("every#1"), night1: at("night#1"), night1End: at("night#1>"), oneNight: at("one"), man1: at("man#1"), leaves: at("leaves"), little2: at("little#2"), notebook1: at("notebook#1"), falls: at("falls"), coat: at("coat"), coatEnd: at("coat>"),
  pick: at("pick"), up: at("up"), give: at("give"), back1: at("back#1"), back1End: at("back#1>"),
  touched: at("touched"), touchedEnd: at("it#5>"), italian3: at("italian#3"), italian3End: at("italian#3>"),
  now2: at("now#2"), everything: at("everything"), everythingEnd: at("everything>"), name: at("name"), nameEnd: at("name>"), bank: at("bank"), robbed: at("robbed"), robbedEnd: at("robbed>"), hid1: at("hid#1"), money: at("money"), moneyEnd: at("money>"), hid2: at("hid#2"), tony: at("tony"), tonyEnd: at("tony>"),
  man2: at("man#2"), comes: at("comes"), back2: at("back#2"), back2End: at("back#2>"), did: at("did"), read2: at("read#2"), read2End: at("it#6>"), i: at("i"), open2: at("open#2"), open2End: at("it#7>"), truth: at("truth"), truthEnd: at("truth>"),
  do: at("do"), speak: at("speak"), italian4: at("italian#4"), italian4End: at("italian#4>"), no: at("no"), noEnd: at("no>"), lie: at("lie"), lieEnd: at("lie>"),
  smiles: at("smiles"), smilesEnd: at("smiles>"), takes: at("takes"), notebook2: at("notebook#2"), notebook2End: at("notebook#2>"), walks: at("walks"), door: at("door"), doorEnd: at("door>"), breathe: at("breathe"), again: at("again"), againEnd: at("again>"),
  then: at("then"), stops: at("stops"), stopsEnd: at("stops>"), turn: at("turn"), aroundEnd: at("around>"), just2: at("just#2"), something: at("something"), italian5: at("italian#5"), italian5End: at("italian#5>"), really: at("really"), quietly: at("quietly"), quietlyEnd: at("quietly>"),
  hai: at("hai"), scarpa: at("scarpa"), slacciata: at("slacciata"), slacciataEnd: at("slacciata>"), look: at("look"), shoe: at("shoe"), shoeEnd: at("shoe>"), end: T.end,
};
/** the end of the film: a short hold on the last picture, then a hard cut */
export const TOTAL = W.shoeEnd + 26;
/** s3 "He just says" | s3b "something in Italian" | s4 "Really quietly" + the Italian line: on these words, but no shot is shorter than one second */
const S3 = Math.min(W.just2 - 7, W.aroundEnd + 3), S3B = Math.max(W.something - 6, S3 + 30), S4 = Math.max(W.really - 5, S3B + 30);
/** shot starts; a shot runs to the next start (videos/19-read-by-touch/shotlist.md) */
export const CUT = {
  h1: 0, h2: W.touching - 8,
  m1: W.hookEnd + 6, m2: W.now1 - 5,
  k1: W.touch2 - 7, k2: W.break1 - 8,
  d1: W.touch3 - 7, d2: W.diaryEnd + 5,
  i1: W.touch4 - 7,
  r1: W.dictEnd + 4, r2: W.chef - 4,
  n1: W.eat - 6, n2: W.oneNight - 6, n3: W.falls - 12,
  p1: W.pick - 7,
  b1: W.touched - 9, b2: W.italian3 - 12,
  e1: W.now2 - 6, e2: W.name - 12, e3: W.bank - 7, e4: W.hid1 - 12, e5: W.hid2 - 12, e6: W.tonyEnd + 4,
  c1: W.man2 - 6, c2: W.did - 9, c3: W.i - 9, c4: W.truth - 12, c5: W.do - 9, c6: W.no - 12, c7: W.lie - 14,
  g1: W.smiles - 10, g2: W.takes - 7, g3: W.walks - 7, g4: W.doorEnd + 5,
  s1: W.then - 6, s2: W.turn - 14, s3: S3, s3b: S3B, s4: S4, s5: W.slacciataEnd + 9, s6: W.look + 4,
  end: TOTAL,
};
/** the spoken words (frames) between two frames: the mouth of whoever is quoted opens on each of them */
export const beats = (a: number, b: number): [number, number][] => T.words.filter((w) => w.f0 >= a - 2 && w.f0 < b).flatMap((w) => { const n = Math.max(1, Math.round((w.f1 - w.f0) / 6)), d = (w.f1 - w.f0) / n; return Array.from({ length: n }, (_, i) => [Math.round(w.f0 + i * d), Math.round(w.f0 + i * d + d * 0.62)] as [number, number]); });
