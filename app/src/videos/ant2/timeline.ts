// What If 01 "Ant" v2 timeline (owner's feedback 2026-11-30): voice v4 (videos/01-ant/voice/words.json, 61.5 s).
// Every beat anchored to a word (engine/words.ts syntax). Absolute frames at 30 fps.
import WORDS from "../../../../videos/01-ant/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

export const VOICE_END = at("sun#2>");
export const TAIL = 30;                          // a beat after the last word (no CTA)
export const TOTAL = VOICE_END + TAIL;

/** segments (absolute frames), each owned by one builder file */
export const SEG = {
  street: 0,                       // "What if you were the size of an… ant? … dog whistle."           (shots1.tsx)
  rain: at("then#1") - 4,          // "Then it starts to rain … falling from the sky."                  (shots23.tsx)
  dew: at("thirsty") - 4,          // "Thirsty? One drop of dew … can't get out."                       (shots23.tsx)
  monster: at("then#2") - 4,       // "Then something crawls out … until it's gone."                     (shots4.tsx)
  cold: at("but#2") - 4,           // "But when the sun goes down … wait for the sun."                   (shots5.tsx)
  end: 0,
};
SEG.end = TOTAL;
