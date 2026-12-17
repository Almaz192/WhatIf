// What If 10 "Faked Death" timeline: voice v2 (videos/10-faked-death/voice/words.json, Mike Mills, 71.5 s). Absolute frames at 30 fps.
// Coordinator file: agents do not edit it. The cut frames are fixed numbers (BUILD_BRIEF.md table); words: T.at("word#n"), "word>" = its end, "+6" / "-4".
import WORDS from "../../../../videos/10-faked-death/voice/words.json";
import { makeTimeline } from "../../engine/words";
export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
export const VOICE_END = 2143;
export const TOTAL = 2196;                    // the silent last look, then black (last 8 frames)
/** the first frame of every shot (a shot runs to the next one's start) */
export const CUT = {
  s1a: 0, s1b: 57, s2a: 123, s2b: 217, s3a: 296, s3b: 392, s4a: 441, s4b: 519, s5a: 612, s5b: 690,
  s6a: 750, s6b: 794, s6c: 838, s6d: 912, s7a: 993, s7b: 1076, s8a: 1134, s8b: 1180, s9a: 1222, s9b: 1292,
  s10a: 1351, s10b: 1413, s10c: 1455, s11: 1531, s12a: 1567, s12b: 1623, s13a: 1676, s13b: 1768, s14a: 1861, s14b: 1952,
  s15a: 2036, s15b: 2100, end: TOTAL,
} as const;
/** word beats (start frames) */
export const W = {
  fake: 22, death: 44, find: 70, dead: 107, thirty: 130, fiancee: 191, forty: 225, camera: 263, morning: 304, partner: 321, brings: 354, two: 366, coffees: 373, him: 406, you: 429,
  night: 454, gets: 482, someone: 523, fifty: 541, accident: 593, cop: 629, never: 652, message: 700, gate: 724, code: 731, three: 761, brother: 800, debt: 835, partner2: 853, sell: 884,
  fiancee2: 920, half: 957, die: 980, empty: 1024, river: 1062, texts: 1088, done: 1122, motel: 1141, watch: 1166, cameras: 1199, day2: 1226, breaks: 1255, safe: 1276, day5: 1296, sells: 1321, watch2: 1334,
  day9: 1355, police: 1378, door: 1401, client: 1421, again: 1438, fifty2: 1459, brother3: 1484, questions: 1504, not: 1542, himEnd: 1556, replay: 1582, eight: 1627, knows: 1658, dead2: 1673,
  walks: 1699, two2: 1720, coffees2: 1726, always: 1753, hands: 1780, yours: 1789, to: 1799, fiancee3: 1826, night2: 1876, signing: 1914, sale: 1939, hidden: 1957, lights: 1973, turn: 2006, around: 2009,
  there: 2042, with: 2065, coffees3: 2079, one1: 2105, him2: 2113, one2: 2128, her: 2138,
} as const;
