// What If 06 "No Spacesuit" timeline: every beat anchored to a word of voice v1 (videos/06-no-spacesuit/voice/words.json,
// Mike Mills, 64.5 s, 2026-12-10). Absolute frames at 30 fps. Coordinator file: agents do not edit it.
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

/** segments (absolute start frames); a segment runs to the next one's start. Owner in brackets. */
export const SEG = {
  s1: 0,                        // [A] "What if you were in space without a spacesuit... for ninety seconds?"
  s2: at("no#1") - 4,           // [A] "No helmet, no air, and about fifteen seconds before you pass out."   (THE scale shot)
  s3: at("dont#1") - 6,         // [A] "Don't hold your breath, because the air in your lungs would expand and tear them, so you breathe out everything."
  s4: at("dont#2") - 6,         // [B] "You don't explode like in the movies, but your skin starts to puff up like a balloon."
  s5: at("then#1") - 4,         // [B] "Then your spit starts bubbling, like it's boiling, because with no air pressing on it, water boils even at body temperature."
  s6: at("freeze") - 14,        // [B] "And you don't freeze, because empty space can't pull the heat out of you. It works like a thermos."
  s7: at("wave") - 6,           // [B] "You wave at the window and shout for help, but nobody hears a thing, because sound can't travel without air."
  s8: at("after") - 4,          // [C] "After about ten seconds, your brain runs out of oxygen. Everything goes grey... and then dark."
  s9: at("heart") - 8,          // [C] "But your heart keeps beating, and if someone pulls you in before those ninety seconds are up, you'll most likely wake up."
  s10: at("friend") - 6,        // [C] "Your friend pulls you back by your safety cord, shuts the hatch, and the air rushes back in."
  s11: at("really") - 10,       // [D] "And this really happened to a NASA volunteer in the sixties, when his test suit lost its air. He woke up as soon as
                                //      the air came back, and the last thing he remembered... was his spit starting to bubble."
  end: 0,
};
SEG.end = TOTAL;

/** word beats (start frames unless marked ">") */
export const W = {
  // s1 hook
  space: at("space#1"), without: at("without#1"), spacesuit: at("spacesuit"), ninety: at("ninety#1"), seconds: at("seconds#1"),
  hatchOpen: at("spacesuit") + 10,                 // the outer hatch slides open, the air throws you out
  // s2 scale shot
  helmet: at("helmet"), noAir: at("air#1"), fifteen: at("fifteen"), pass: at("pass"), out: at("out#1>"),
  // s3 breath
  hold: at("hold"), breath: at("breath"), lungs: at("lungs"), expand: at("expand"), tear: at("tear"), breatheOut: at("breathe"), everything: at("everything#1"),
  // s4 explode / puff
  explode: at("explode"), movies: at("movies"), skin: at("skin"), puff: at("puff"), balloon: at("balloon"),
  // s5 spit
  spit: at("spit#1"), bubbling: at("bubbling"), boiling: at("boiling"), pressing: at("pressing"), water: at("water"), boils: at("boils"), body: at("body"), temperature: at("temperature"),
  // s6 thermos
  freeze: at("freeze"), empty: at("empty"), heat: at("heat"), thermos: at("thermos"),
  // s7 window
  wave: at("wave"), window: at("window"), shout: at("shout"), help: at("help"), nobody: at("nobody"), hears: at("hears"), sound: at("sound"), travel: at("travel"),
  // s8 blackout
  after: at("after"), ten: at("ten"), brain: at("brain"), oxygen: at("oxygen"), grey: at("grey"), then2: at("then#2"), dark: at("dark"),
  // s9 heart, ninety seconds
  heart: at("heart"), beating: at("beating"), someone: at("someone"), pullsIn: at("pulls#1"), ninety2: at("ninety#2"), wakeUp: at("wake"),
  // s10 rescue
  friend: at("friend"), pullsBack: at("pulls#2"), cord: at("cord"), shuts: at("shuts"), hatch: at("hatch"), airIn: at("air#5"), rushes: at("rushes"), backIn: at("in#5>"),
  // s11 NASA 1960s + the loop
  really: at("really"), nasa: at("nasa"), volunteer: at("volunteer"), sixties: at("sixties"), testSuit: at("test"), lost: at("lost"), itsAir: at("air#6"),
  woke: at("woke"), cameBack: at("came"), last: at("last"), remembered: at("remembered"), spit2: at("spit#2"), bubble: at("bubble"),
};
