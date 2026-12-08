// What If 03 "Last Human" timeline: every beat anchored to a word of voice v5 (videos/03-last-human/voice/words.json,
// Mike Mills, 52.9 s, approved 2026-12-04). Absolute frames at 30 fps. Coordinator file: agents do not edit it.
// Segment rows follow videos/03-last-human/shotlist.md (storyboard v1). Each segment has ONE owner (agent A-D).
import WORDS from "../../../../videos/03-last-human/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

export const VOICE_END = at("it#3>");          // "...sees it."
export const TAIL = 56;                          // hold the last picture ~1.5 s, then the coordinator fades to black
export const TOTAL = VOICE_END + TAIL;

/** segments (absolute start frames); a segment runs to the next one's start. Owner in brackets. */
export const SEG = {
  s1: 0,                     // [A] 1   "What if you woke up... and everyone on Earth was gone?"   bedroom -> window
  s2: at("no#1") - 4,        // [B] 2   "No cars. No planes. Just birds."                          empty crossroad
  s3: at("by#1") - 4,        // [C] 3a  "By noon, your phone loses signal:"                       phone, No service
  s3b: at("cell") - 4,       // [C] 3b  "cell tower batteries only last a few hours."             tower battery cabinet
  s4: at("that") - 4,        // [C] 4a  "That night, with no one to run them, the power plants shut down,"   control room
  s4b: at("and#2") - 3,      // [B] 4b+5 "and the city goes dark. And for the first time, you see the Milky Way over it."
  s6: at("by#2") - 4,        // [A] 6a  "By the next day, the taps run dry:"                       kitchen tap
  s6b: at("water") - 4,      // [C] 6b  "water needs electric pumps."                              pumping station
  s7: at("in#1") - 4,        // [D] 7   "In a week, every fridge in town is rotting, so you live on canned food. It lasts for years."
  s8: at("you#4") - 2,       // [B] 8   "You hook up solar panels, and yours is the only lit window in the city."
  s9: at("in#4") - 4,        // [D] 9   "In a few months, the gas in every car goes bad, so you ride a bike."
  s10: at("deer") - 4,       // [D] 10  "Deer walk down the highway. Grass breaks through the roads."
  s11: at("but") - 4,        // [A] 11  "But the real danger isn't hunger. Scientists say loneliness ... fifteen cigarettes a day."
  s12: at("so#3") - 4,       // [B] 12  "So every night, you leave your light on... just in case someone out there sees it."
  end: 0,
};
SEG.end = TOTAL;

/** word beats (start frames unless marked ">") */
export const W = {
  // 1
  woke: at("woke"), up: at("up"), upEnd: at("up>"), everyone: at("everyone"), earth: at("earth"), gone: at("gone"), goneEnd: at("gone>"),
  // 2
  noCars: at("cars"), noPlanes: at("planes"), just: at("just#1"), birds: at("birds"),
  // 3
  noon: at("noon"), phone: at("phone"), loses: at("loses"), signal: at("signal"), cell: at("cell"), batteries: at("batteries"),
  hours: at("hours"), hoursEnd: at("hours>"),
  // 4
  night: at("night#1"), noOne: at("no#3"), run: at("run#1"), power: at("power"), plants: at("plants"), shut: at("shut"), down: at("down#1"),
  city: at("city#1"), goes: at("goes#1"), dark: at("dark"), first: at("first"), see: at("see"), milky: at("milky"), way: at("way"), overIt: at("over"),
  // 6
  nextDay: at("next"), taps: at("taps"), runDry: at("run#2"), dry: at("dry"), water: at("water"), electric: at("electric"), pumps: at("pumps"),
  // 7
  week: at("week"), fridge: at("fridge"), rotting: at("rotting"), live: at("live"), canned: at("canned"), food: at("food"),
  lasts: at("lasts"), years: at("years"), yearsEnd: at("years>"),
  // 8
  hook: at("hook"), solar: at("solar"), panels: at("panels"), yours: at("yours"), only: at("only#2"), lit: at("lit"), window: at("window"),
  city2: at("city#2"), city2End: at("city#2>"),
  // 9
  months: at("months"), gas: at("gas"), car: at("car"), bad: at("bad#1"), ride: at("ride"), bike: at("bike"),
  // 10
  deer: at("deer"), highway: at("highway"), grass: at("grass"), breaks: at("breaks"), roads: at("roads"),
  // 11
  but: at("but"), danger: at("danger"), hunger: at("hunger"), scientists: at("scientists"), loneliness: at("loneliness"),
  bad2: at("bad#2"), smoking: at("smoking"), fifteen: at("fifteen"), cigarettes: at("cigarettes"), aDay: at("day#2"),
  // 12
  every3: at("every#3"), leave: at("leave"), light: at("light"), on: at("on#3"), justIn: at("just#2"), case: at("case"),
  someone: at("someone"), outThere: at("out"), sees: at("sees"), seesEnd: VOICE_END,
};
