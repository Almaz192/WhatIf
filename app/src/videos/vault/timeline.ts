// What If 11 "Bank Vault" timeline: every beat anchored to a word of the voice (videos/11-bank-vault/voice/words.json, Mike Mills, 48.4 s). Frames at 30 fps.
import WORDS from "../../../../videos/11-bank-vault/voice/words.json";
import { makeTimeline } from "../../engine/words";
export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;
export const TOTAL = 1480;
export const W = {
  sixty: at("sixty#1"), bank: at("bank"), vaultEnd: at("vault>") + 2, out: at("out"), rule: at("rule"), yellow: at("yellow"), go: at("go"), jump: at("jump"), over1: at("over#1"), run: at("run"), gold: at("gold#1"),
  bar: at("bar"), weighs: at("weighs"), twenty7: at("weighs") + 9, million: at("million#1"), five: at("five"), cant: at("cant"), up: at("up#1"),
  forty: at("forty#1"), drop3: at("drop#1"), three: at("three#1"), then1: at("then#1"), cash: at("cash"), hoodie: at("hoodie#1"), pants: at("pants"), now: at("now"), penguin: at("penguin"),
  ten: at("ten"), hoodie2: at("hoodie#2"), rips: at("rips"), money: at("money"), c3: at("three#2"), c2: at("two"), drop2: at("drop#2"), every: at("everything"), dive: at("dive"),
  crosses: at("crosses"), line: at("line#2"), youre2: at("millionaire") - 9, then2: at("then#2"), picks: at("picks"), pouch2: at("pouch#2"), opens: at("opens"),
  diamonds: at("diamonds"), forty2: at("forty#2"), funny: at("funny"), every2: at("everybody"), end: T.end,
};
/** shot starts; a shot runs to the next start */
export const CUT = {
  s1: 0, s2: 66, s3a: 142, s3b: 188, s4: 250, s5: 322, s6a: 376, s6b: 440, s7: 503, s8: 592, s9: 652, s10: 702, s11: 770, s12a: 818, s12b: 852, s12c: 884, s13: 926,
  s14a: 974, s14b: 1012, s15a: 1062, s15b: 1096, s16a: 1142, s16b: 1211, s17a: 1254, s17b: 1298, s18a: 1352, s18b: 1402, end: TOTAL,
};
export const HOLD40 = W.forty + 33, HOLD10 = W.ten + 32;
/** the seconds on the clock */
export const clockAt = (f: number) => {
  const lin = (a: number, b: number, s0: number, s1: number) => Math.round(s0 + ((f - a) / (b - a)) * (s1 - s0));
  if (f < W.go) return 60;
  if (f < W.forty - 4) return lin(W.go, W.forty - 4, 60, 41);
  if (f < HOLD40) return 40;                                        // the number holds while it is said and written
  if (f < W.ten - 2) return Math.max(11, lin(HOLD40, W.ten - 2, 39.4, 10.6));
  if (f < HOLD10) return 10;
  if (f < W.c3 - 3) return Math.max(4, lin(HOLD10, W.c3 - 3, 9.4, 3.6));
  if (f < W.c2) return 3;
  if (f < W.dive - 6) return 2;
  if (f < W.line + 4) return 1;
  return f < CUT.s18b + 22 ? 0 : 60;
};
