// What If 02 "Invisible" timeline: every beat anchored to a word of the voiceover
// of voice v1 (videos/02-invisible/voice/words_v1.json, Mike Mills, 56.8 s). All shot files work in this "v1 time".
// Voice v2 (2026-12-04, owner: new first line "What if you woke up invisible... for one day?") is v1 with a longer
// first line: every word from "No tickets" on comes HOOK_SHIFT frames later. WiInv plays the new wake-up shot
// (v2 time, [0, WAKE_END)) and then the v1 shot table from A2 on, delayed by HOOK_SHIFT. Absolute frames at 30 fps. Do not edit (coordinator).
// Segment and shot rows follow videos/02-invisible/shotlist.md.
import WORDS from "../../../../videos/02-invisible/voice/words_v1.json";
import WORDS2 from "../../../../videos/02-invisible/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

export const VOICE_END = at("out#2>");      // "out#1" is "Turns out"
export const TAIL = 24;                          // black after the last word (hard cut to black on "out")
export const TOTAL = VOICE_END + TAIL;

/** segments (absolute frames), each owned by one builder */
export const SEG = {
  hook: 0,                         // 1  "What if you were invisible? No tickets, no locks, and nobody can stop you."  (agent A)
  arena: at("so#1") - 4,           // 2  "So first, you go to the NBA Finals ... You paid nothing."                     (agent B)
  store: at("next") - 4,           // 3  "Next, a store ... So you run."                                                (agent C)
  area: at("then") - 4,            // 4  "Then the big one: Area 51 ... So you run again."                              (agent D)
  finale: at("finally") - 4,       // 5  "Finally, you sneak into your girlfriend's apartment ... he'll never find out." (agent A)
  end: 0,
};
SEG.end = TOTAL;

/** word beats inside the segments (start frames unless marked ">") */
export const W = {
  // 1 hook
  invisible: at("invisible"), tickets: at("tickets"), locks: at("locks"), nobody: at("nobody"), stopYou: at("stop"),
  // 2 arena
  finals: at("finals"), security: at("security"), courtside: at("courtside"), highfive: at("highfive"), stars: at("stars"),
  seats: at("two#1"), dollars: at("dollars"), paid: at("paid"), nothing: at("nothing"),
  // 3 store
  storeW: at("store#1"), open: at("open"), register: at("register"), grab: at("grab"), pile: at("pile"),
  isnt: at("isnt"), every: at("every"), films: at("films"), floating: at("floating"), aisle: at("aisle"), run1: at("run#1"),
  // 4 Area 51
  bigOne: at("big"), area: at("area"), slip: at("slip"), guard: at("guard#1"), guard2: at("guard#2"), deeper: at("deeper#1"),
  underground: at("underground"), lastDoor: at("last"), opens: at("opens"), inside: at("inside"), aliens: at("aliens"),
  turn: at("turn"), look: at("look"), turns: at("turns"), light: at("light#1"), heat: at("heat"), glowing: at("glowing"),
  bulb: at("bulb"), run2: at("run#2"),
  // 5 finale
  sneak: at("sneak"), apartment: at("apartment"), surprise: at("surprise"), phone: at("phone"), whispering: at("whispering"),
  dont: at("dont#2"), hell: at("hell"), never: at("never"), out: at("out#2"), outEnd: VOICE_END,
};

// ---------------------------------------------------------------- voice v2 (new first line), see the header
export const T2 = makeTimeline(WORDS2, FPS);
/** v2 frame = v1 frame + HOOK_SHIFT for everything from "No tickets" on */
export const HOOK_SHIFT = T2.at("tickets") - T.at("tickets");
export const TOTAL_V2 = TOTAL + HOOK_SHIFT;
/** the v1 hook shot A1 ([0, A1_END_V1)) is replaced by the wake-up shot [0, WAKE_END) in v2 time */
export const A1_END_V1 = 50;
export const WAKE_END = A1_END_V1 + HOOK_SHIFT;
/** word beats of the new first line (v2 frames) */
export const H = {
  what: T2.at("what"), woke: T2.at("woke"), up: T2.at("up#1"), invisible: T2.at("invisible#1"),
  invisibleEnd: T2.at("invisible#1>"), day: T2.at("day"), dayEnd: T2.at("day>"), tickets: T2.at("tickets"),
};
