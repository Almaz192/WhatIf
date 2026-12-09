// What If 05 "No Sleep" - DRAFT 2 time base: voice v2 (videos/05-no-sleep/voice/words.json, 66.0 s, 2026-12-09).
// Voice v2 = voice v1 with three edits (owner, draft 1 notes):
//   - the nights montage is new: "You learn guitar. You study all night and ace every exam. You binge every show,
//     learn to cook every dish... and you get ripped." (ripped LAST; reading replaced by the exam / sleepy class)
//   - a new beat after "Your wife doesn't wake up once.": "Every goal, checked. You're rich. You're happy."
//   - cut: "Yes or no?" (the streetlights line stays: owner chose 67 s over cutting it)
// Everything else is the SAME audio as v1, so every draft-1 shot is reused unchanged and only moved in time
// (MAP below; WiSleep.tsx applies it). New shots are written directly in this time base.
// Coordinator file: agents do not edit it.
import WORDS from "../../../../videos/05-no-sleep/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T2 = makeTimeline(WORDS, FPS);
const at = T2.at;

// Draft 4 (owner on draft 3): no final question and no "Follow for more" - the video ends on "...that lasted seventy
// years." (voice v4 = v2 cut there, with the 0.55 s splice gap inside "year|s" closed). The sad couch shot holds as a
// silent tail with his sigh, then the fade.
export const VOICE_END = at("years#2>");         // "...that lasted seventy years."
export const TAIL = 70;
export const TOTAL = VOICE_END + TAIL;

/** draft-1 audio kept in v2: [v1 from, v1 to) -> starts at v2 frame `to2` (offset = to2 - from) */
export const MAP: { from: number; to: number; at: number }[] = [
  { from: 0, to: 408, at: 0 },          // hook + "eight free hours" (A1-A5, D2)
  { from: 598, to: 899, at: 658 },      // diner, wedding, baby (B4a-C6c)            +60
  { from: 899, to: 1782, at: 1064 },    // goodnight .. "give up sleep?" (C7a-D14)   +165
];

/** v2 segments. Owner in brackets. */
export const SEG2 = {
  hook: 0,                       // [A] unchanged frames 0-338 (A3/A4 re-staged as one wide frame: couch + burglar)
  eight: 338,                    // [D] D2-street, unchanged (ends 408)
  montage: 408,                  // [B] NEW: guitar -> exam (sleepy class, he's the only one awake) -> binge -> cook -> ripped
  diner: 658,                    // draft-1 shots +60
  rich: 959,                    // [C] NEW: "Every goal, checked. You're rich. You're happy."
  night: 1064,                   // draft-1 shots +165 ("But every night at eleven" ..)
  late: 1433,                    // draft-1 shots +165 ("Sleep wasn't stealing your time" .. D14)
  question: 1900,                // [A] NEW sad final shot (was A15-eyebrow at v1 1735 -> 1900); draft 4: a silent tail, no question
  end: 0,
};
SEG2.end = TOTAL;

/** v2 word beats used by the new shots and the overlays */
export const W2 = {
  sleep: at("sleep#1"), three: at("three#1"), am: at("am#1"), burglar: at("burglar"), eight: at("eight"), hours: at("hours"),
  // montage
  learn: at("learn#1"), guitar: at("guitar"), study: at("study"), allNight: at("all#1"), ace: at("ace"), exam: at("exam"),
  binge: at("binge"), show: at("show"), learn2: at("learn#2"), cook: at("cook"), dish: at("dish"), and: at("and#3"),
  get: at("get#2"), ripped: at("ripped"), rippedEnd: at("ripped>"),
  four: at("four"), marry: at("marry"), daughter: at("daughter"), once: at("once"), onceEnd: at("once>"),
  // rich
  goal: at("goal"), checked: at("checked"), rich: at("rich"), happy: at("happy"), happyEnd: at("happy>"),
  but: at("but"), monday: at("monday"), tuesday: at("tuesday"), tuesdayEnd: at("tuesday>"),
  sleep2: at("sleep#2"), seventy: at("seventy#1"), twentyThree: at("twentythree"), alone: at("alone"),
  forYou: at("for#4"), long: at("long"), day: at("day"), years2: at("years#2"), years2End: at("years#2>"),
};
