// What If 01 "Ant" timeline: every beat anchored to a word of the voiceover (videos/01-ant/voice/words.json, take v3A,
// local faster-whisper timings). Absolute frames at 30 fps. Anchor syntax (engine/words.ts): "word", "word#2", "word>".
import WORDS from "../../../../videos/01-ant/voice/old_v3/words_v3A.json";   // v1 edit (frozen); v2 lives in ../ant2
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

export const VOICE_END = at("sunrise>");
export const TAIL = Math.round(1.6 * FPS);       // the sunrise glow + SUBSCRIBE settle after the last word
export const TOTAL = VOICE_END + TAIL;

/** segment boundaries (absolute frames) — each owned by one builder file */
export const SEG = {
  street: 0,                       // shot 1: "What if you were the size of an… ant? … dog whistle."   (shots1.tsx)
  crater: at("in#1") - 6,          // shot 2: "In the dirt you find a crater …"                         (shots23.tsx)
  dew: at("thirsty") - 4,          // shot 3: "Thirsty? One drop of dew …"                              (shots23.tsx)
  monster: at("then") - 6,         // shot 4: "Then something crawls out from under a rock …"            (shots45.tsx)
  cold: at("you#9") - 4,           // shot 5: "You hide until it's gone … sunrise."                      (shots45.tsx)
  end: 0,
};
SEG.end = TOTAL;
