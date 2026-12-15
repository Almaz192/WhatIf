// What If 09 "Bitcoin USB" timeline: every beat anchored to a word of voice v1 (videos/09-bitcoin-usb/voice/words.json,
// Mike Mills, 66.0 s). Absolute frames at 30 fps. Coordinator file: agents do not edit it.
// Another word: T.at("word#n") in your own file ("wallet#2", "move>" = word end, "+6" / "-4" offsets).
import WORDS from "../../../../videos/09-bitcoin-usb/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;
export const VOICE_END = T.end;
export const TAIL = 78;                       // the silent ending: red / blue light on his face, then black (last 8 frames)
export const TOTAL = VOICE_END + TAIL;

/** segment starts (absolute frames); a segment runs to the next one's start. Owner in brackets. */
export const SEG = {
  s1: 0,                       // [A] "What if you found a USB stick... with a Bitcoin wallet on it?"
  s2: at("its#1") - 4,         // [A] "It's dusty and scratched. On the back, in marker, someone wrote 2016... and some random symbols."
  s3: at("plug") - 6,          // [A] "You plug it in. It asks for a password. You type the symbols. Three thousand Bitcoin."
  s4: at("over") - 4,          // [A] "Over a hundred million dollars."
  s5: at("nobody#1") - 4,      // [A] "Nobody knows who it belongs to."
  s6: at("but") - 4,           // [B] "But you can't just cash it out. Every exchange asks for your ID."
  s7: at("so") - 4,            // [B] "So you get careful. You split it ... until nobody could ever follow it."
  s8: at("dont#1") - 6,        // [A] "You don't buy anything. You don't tell anyone. Not even your mom."
  s9: at("six#1") - 4,         // [A] "Six months later, you finally feel safe."
  s10: at("then") - 4,         // [A+B] "Then you see a post online: Bitcoin wallet asleep since 2016 just woke up."
  s11: at("check") - 6,        // [A+B] "You check the date. It's six months old. Posted the day you made your first move."
  s12: at("because") - 4,      // [B] "Because bots watch old wallets, 24/7. And every move you made is still there. Public. Forever."
  s13: at("those") - 10,       // [B] "And those coins weren't lost. They were stolen, in one of the biggest hacks ever."
  s14: at("for#3") - 4,        // [B] "For ten years, the FBI has been waiting for the hacker to move them."
  s15: at("now") - 4,          // [A] "And now... the hacker is you."
  s16: VOICE_END + 4,          // [A] no words: red / blue light on his face
  end: TOTAL,
};

/** word beats (start frames) */
export const W = {
  found: at("found"), usb: at("usb"), wallet: at("wallet"), dusty: at("dusty"), scratched: at("scratched"), back: at("back"), marker: at("marker"),
  y2016: at("2016"), symbols: at("symbols"), plug: at("plug"), in: at("in#2"), password: at("password"), type: at("type"), symbols2: at("symbols#2"),
  three: at("three"), bitcoin2: at("bitcoin#2"), over: at("over"), million: at("million"), nobody: at("nobody"), belongs: at("belongs"),
  cash: at("cash"), out: at("out"), exchange: at("exchange"), id: at("id"),
  careful: at("careful"), split: at("split"), hundreds: at("hundreds"), swap: at("swap"), move: at("move"), again: at("again"), again2: at("again#2"), nobody2: at("nobody#2"), follow: at("follow"),
  buy: at("buy"), tell: at("tell"), mom: at("mom"), six: at("six"), later: at("later"), safe: at("safe"),
  post: at("post"), asleep: at("asleep"), woke: at("woke"), check: at("check"), date: at("date"), six2: at("six#2"), old: at("old"), posted: at("posted"), first: at("first"), move2: at("move#2"),
  bots: at("bots"), watch: at("watch"), wallets2: at("wallets#2"), h247: at("24/7"), every2: at("every#2"), still: at("still"), public: at("public"), forever: at("forever"),
  lost: at("lost"), stolen: at("stolen"), biggest: at("biggest"), ten: at("ten"), fbi: at("fbi"), waiting: at("waiting"), move4: at("them"),
  now: at("now"), hacker2: at("hacker#2"), you: T.words[T.words.length - 1].f0,
};
