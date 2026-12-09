// FROZEN v1 TIME (2026-12-09, draft 2): every shot written for draft 1 runs in this time base; WiSleep.tsx maps it onto
// voice v2 (timeline2.ts) with frame offsets. Do not change the numbers here.
// What If 05 "No Sleep" timeline: every beat anchored to a word of voice v1 (videos/05-no-sleep/voice/words.json,
// Mike Mills, 61.4 s, 2026-12-09). Absolute frames at 30 fps. Coordinator file: agents do not edit it.
// Segment rows follow videos/05-no-sleep/shotlist.md. Each segment has ONE owner (agent A-E).
import WORDS from "../../../../videos/05-no-sleep/voice/words_v1.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

export const VOICE_END = at("more>");            // "...Follow for more."
export const TAIL = 45;                            // hold the last picture ~1.5 s; the coordinator fades to black
export const TOTAL = VOICE_END + TAIL;

/** segments (absolute start frames); a segment runs to the next one's start. Owner in brackets. */
export const SEG = {
  s1: 0,                        // [A] hook: "What if you never needed to sleep? Three AM. Everyone's asleep. A burglar climbs through the window...
                                //      and finds you on the couch, watching TV. You wave. He runs. Nobody even woke up."
  s2: at("every#1") - 4,        // [D] "Every night, you get eight free hours."                (street at night: windows go dark, his stays lit)
  s3: at("ripped") - 12,        // [B] "You get ripped. You learn guitar. You read every book, binge every show, and learn to cook every dish."
  s4: at("four") - 8,           // [B] "At four AM, in a diner, you meet a nurse coming off the night shift."
  s5: at("marry") - 6,          // [B] "You marry her."                                         (wedding)
  s6: at("daughter") - 4,       // [C] "You have a daughter. She cries at three AM, and you're already there. Your wife doesn't wake up once."
  s7: at("but") - 4,            // [C] "But every night at eleven, they say, 'See you tomorrow.'"
  s8: at("sit") - 8,            // [C] "And you sit by the window, waiting for morning."
  s9: at("except") - 4,         // [C] "Except for you, tomorrow never comes. Monday just turns into Tuesday."
  s10: at("talk") - 6,          // [D] "You talk to the streetlights. They're the only ones awake."
  s11: at("sleep#2") - 4,       // [C] "Sleep wasn't stealing your time. It was giving you tomorrow."
  s12: at("seventy#1") - 6,     // [E] "At seventy, your wife falls asleep holding your hand. 'See you tomorrow.'"
  s13: at("all") - 4,           // [E] "All those nights add up to twenty-three extra years... alone, waiting for morning."
  s14: at("for#4") - 4,         // [D] "For you, it was one long day... that lasted seventy years."
  s15: at("would") - 4,         // [A] "Would you give up sleep? Yes or no? Follow for more."   (back to the hook's couch: loop)
  end: 0,
};
SEG.end = TOTAL;

/** word beats (start frames unless marked ">") */
export const W = {
  // s1 hook
  sleep: at("sleep#1"), three: at("three#1"), am: at("am#1"), everyone: at("everyones"), asleep: at("asleep#1"),
  burglar: at("burglar"), climbs: at("climbs"), window: at("window#1"), finds: at("finds"), couch: at("couch"),
  watching: at("watching"), tv: at("tv"), wave: at("wave"), runs: at("runs"), nobody: at("nobody"), wokeUp: at("woke"), hookEnd: at("up#1>"),
  // s2 eight free hours
  everyNight: at("every#1"), eight: at("eight"), free: at("free"), hours: at("hours"),
  // s3 nights montage
  ripped: at("ripped"), guitar: at("guitar"), read: at("read"), book: at("book"), binge: at("binge"), show: at("show"),
  cook: at("cook"), dish: at("dish"), dishEnd: at("dish>"),
  // s4 diner
  four: at("four"), am4: at("am#2"), diner: at("diner"), meet: at("meet"), nurse: at("nurse"), shift: at("shift"),
  // s5 wedding
  marry: at("marry"),
  // s6 baby
  daughter: at("daughter"), cries: at("cries"), threeAm: at("three#2"), already: at("already"), there: at("there"),
  wife: at("wife#1"), wake: at("wake"), once: at("once"),
  // s7 goodnight
  but: at("but"), eleven: at("eleven"), say: at("say"), see: at("see#1"), tomorrow: at("tomorrow#1"),
  // s8 window
  sit: at("sit"), window2: at("window#2"), waiting: at("waiting#1"), morning: at("morning#1"),
  // s9 tomorrow never comes
  except: at("except"), tomorrow2: at("tomorrow#2"), never: at("never#2"), comes: at("comes"), monday: at("monday"), tuesday: at("tuesday"),
  // s10 streetlights
  talk: at("talk"), streetlights: at("streetlights"), theyre: at("theyre"), awake: at("awake"),
  // s11 sleep gave you tomorrow
  sleep2: at("sleep#2"), stealing: at("stealing"), time: at("time"), giving: at("giving"), tomorrow3: at("tomorrow#3"),
  // s12 seventy
  seventy: at("seventy#1"), wife2: at("wife#2"), falls: at("falls"), asleep2: at("asleep#2"), holding: at("holding"), hand: at("hand"),
  see2: at("see#2"), tomorrow4: at("tomorrow#4"),
  // s13 twenty-three years
  nights: at("nights"), twentyThree: at("twentythree"), years: at("years#1"), alone: at("alone"), waiting2: at("waiting#2"), morning2: at("morning#2"),
  // s14 one long day
  forYou: at("for#4"), long: at("long"), day: at("day"), lasted: at("lasted"), seventy2: at("seventy#2"), years2: at("years#2"),
  // s15 question
  would: at("would"), giveUp: at("give"), sleep3: at("sleep#3"), yes: at("yes"), no: at("no"), follow: at("follow"), more: at("more"),
};
