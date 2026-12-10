// What If 06 "No Spacesuit" timeline: every beat anchored to a word of voice v2 (videos/06-no-spacesuit/voice/words.json,
// Mike Mills, 82.8 s, 2026-12-10; script v2 with more body facts). Absolute frames at 30 fps. Coordinator file: agents do not edit it.
// Segment rows follow videos/06-no-spacesuit/BUILD_BRIEF.md. Each segment has ONE owner (agent A-D).
// Need another word? T.at("word#n") in your own file ("air#5", "seconds#3"; ">" = word end, "+6"/"-4" offsets).
import WORDS from "../../../../videos/06-no-spacesuit/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

export const VOICE_END = at("bubble>");          // "...was his spit starting to bubble."
export const TAIL = 45;                            // hold the last picture ~1.5 s; the coordinator fades to black
export const TOTAL = VOICE_END + TAIL;

/** segments (absolute start frames); a segment runs to the next one's start. Owner in brackets. ORDER = time order. */
export const SEG = {
  s1: 0,                        // [A] "What if you were in space without a spacesuit... for ninety seconds?"
  s2: at("no#1") - 4,           // [A] "No helmet, no air, and about fifteen seconds before you pass out."   (THE scale shot)
  s3: at("dont#1") - 6,         // [A] "Don't hold your breath, because the air in your lungs would expand and tear them. So you breathe out everything."
  sE: at("your#3") - 6,         // [A] NEW "Your ears pop, and the gas in your belly forces its way out... both ways."
  sL: at("then#1") - 4,         // [A] NEW "Then your lungs start working backwards: instead of taking oxygen in, they pull it out of your blood."
  s4: at("you#4") - 4,          // [B] "You don't explode like in the movies, but your skin puffs up like a balloon. It's strong enough to hold you together."
  s5: at("your#8") - 4,         // [B] "Your spit starts bubbling, like it's boiling,"
  sT: at("and#4") - 2,          // [B] NEW "and so do the tears on your eyes,"
  s5b: at("because#2") - 4,     // [B] "because with no air pressing on them, water boils even at body temperature."  (water ball + forehead)
  sB: at("but#2") - 4,          // [C] NEW "But your blood doesn't boil, because your heart keeps it squeezed."
  s6: at("you#6") - 4,          // [B] "You don't freeze, because space works like a thermos."
  sS: at("but#3") - 4,          // [B] NEW "But in the sun, with no air to block it, you'd get a nasty sunburn."
  s7: at("you#7") - 4,          // [B] "You shout for help, but nobody hears a thing. Sound can't travel without air."
  s8: at("after") - 4,          // [C] "After about ten seconds, your brain runs out of oxygen. Everything goes grey... and then dark."
  s9: at("heart#2") - 8,        // [C] "But your heart keeps beating, and if someone pulls you in before those ninety seconds are up, you'll most likely wake up."
  s10: at("friend") - 6,        // [C] "Your friend reels you in by your safety cord, shuts the hatch, and the air rushes back."
  s11: at("really") - 10,       // [D] "And this really happened to a NASA volunteer in the sixties, when his test suit lost its air. He woke up as soon as
                                //      the air came back, and the last thing he remembered... was his spit starting to bubble."
  end: 0,
};
SEG.end = TOTAL;

/** word beats (start frames unless marked ">"). v2: words that left the script keep their key as an alias (marked "alias"). */
export const W = {
  // s1 hook
  space: at("space#1"), without: at("without#1"), spacesuit: at("spacesuit"), ninety: at("ninety#1"), seconds: at("seconds#1"),
  hatchOpen: at("spacesuit") + 10,                 // the outer hatch slides open, the air throws you out
  // s2 scale shot
  helmet: at("helmet"), noAir: at("air#1"), fifteen: at("fifteen"), pass: at("pass"), out: at("out#1>"),
  // s3 breath
  hold: at("hold#1"), breath: at("breath"), lungs: at("lungs#1"), expand: at("expand"), tear: at("tear"), breatheOut: at("breathe"), everything: at("everything#1"),
  // sE ears + gas (NEW)
  ears: at("ears"), pop: at("pop"), gas: at("gas"), belly: at("belly"), forces: at("forces"), wayOut: at("out#3"), both: at("both"), ways: at("ways"),
  // sL lungs backwards (NEW)
  lungs2: at("lungs#2"), working: at("working"), backwards: at("backwards"), instead: at("instead"), oxygenIn: at("oxygen#1"), pull: at("pull"), blood: at("blood#1"),
  // s4 explode / puff / skin holds
  explode: at("explode"), movies: at("movies"), skin: at("skin"), puff: at("puffs"), balloon: at("balloon"), strong: at("strong"), together: at("together"),
  // s5 spit · sT tears · s5b water
  spit: at("spit#1"), bubbling: at("bubbling"), boiling: at("boiling"), tears: at("tears"), eyes: at("eyes"),
  pressing: at("pressing"), water: at("water"), boils: at("boils"), body: at("body"), temperature: at("temperature"),
  // sB blood doesn't boil (NEW)
  blood2: at("blood#2"), doesnt: at("doesnt"), boil: at("boil"), heart1: at("heart#1"), keeps1: at("keeps#1"), squeezed: at("squeezed"),
  // s6 thermos
  freeze: at("freeze"), thermos: at("thermos"), works: at("works"),
  empty: at("space#2"), heat: at("works"),         // alias (v1 words "empty", "heat" are gone)
  // sS sunburn (NEW)
  sun: at("sun"), block: at("block"), nasty: at("nasty"), sunburn: at("sunburn"),
  // s7 shout / sound
  shout: at("shout"), help: at("help"), nobody: at("nobody"), hears: at("hears"), sound: at("sound"), travel: at("travel"),
  wave: at("shout") - 6, window: at("help"),        // alias (v1 "You wave at the window" is gone)
  // s8 blackout
  after: at("after"), ten: at("ten"), brain: at("brain"), oxygen: at("oxygen#2"), grey: at("grey"), then2: at("then#2"), dark: at("dark"),
  // s9 heart, ninety seconds
  heart: at("heart#2"), beating: at("beating"), someone: at("someone"), pullsIn: at("pulls"), ninety2: at("ninety#2"), wakeUp: at("wake"),
  // s10 rescue
  friend: at("friend"), reels: at("reels"), pullsBack: at("reels"), cord: at("cord"), shuts: at("shuts"), hatch: at("hatch"),
  airIn: at("air#6"), rushes: at("rushes"), backIn: at("back#1>"),
  // s11 NASA 1960s + the loop
  really: at("really"), nasa: at("nasa"), volunteer: at("volunteer"), sixties: at("sixties"), testSuit: at("test"), lost: at("lost"), itsAir: at("air#7"),
  woke: at("woke"), cameBack: at("came"), last: at("last"), remembered: at("remembered"), spit2: at("spit#2"), bubble: at("bubble"),
};
