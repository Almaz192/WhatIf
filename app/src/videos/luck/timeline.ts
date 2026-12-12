// What If 08 "Infinite Luck" timeline: every beat anchored to a word of voice v1 (videos/08-infinite-luck/voice/words.json,
// Mike Mills, 71.6 s). Absolute frames at 30 fps. Coordinator file: agents do not edit it.
// Another word: T.at("word#n") in your own file ("coin#2", "swish>" = word end, "+6" / "-4" offsets).
import WORDS from "../../../../videos/08-infinite-luck/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;
export const VOICE_END = T.end;
export const TAIL = 20;                       // the loop shot holds a little after the last word (no fade: the video loops)
export const TOTAL = VOICE_END + TAIL;

/** segment starts (absolute frames); a segment runs to the next one's start. Owner in brackets. Script: SCRIPT_v4_user.md */
export const SEG = {
  s1: 0,                      // [A] "What if you had infinite luck? Like, you could never lose. Ever."            night street after rain, the coin
  s2: at("it#1") - 4,         // [A] "It starts with an old coin on the sidewalk. Heads up. You pick it up."      the hand picks it up, WINS: 0
  s3: at("the#2") - 4,        // [B] "The next morning, there's a big test. You didn't study at all."            classroom, sweat
  s4: at("so#1") - 4,         // [B] "So instead of answering, you fill in the bubbles to draw a smiley face."    top view, the smiley
  s5: at("one#1") - 4,        // [B] "One hundred out of one hundred. Every single answer was right."            A+, teacher shocked, WINS: 1
  s6: at("that#1") - 4,       // [A] "That weekend, at a basketball game, they pick one fan to shoot from half court. Make it, win a car."
  s7: at("they#2") - 4,       // [A] "They pick you. Your hands are shaking. You just throw it."
  s8: at("swish") - 14,       // [A] "Swish."  slow motion, no sound but the net
  s9: at("brand") - 4,        // [A] "Brand new car. You can't even drive yet."   confetti, WINS: 2
  s10: at("then#1") - 4,      // [B] "Then, at a garage sale, you buy an old painting for five bucks. It's worth two million dollars."  WINS: 3
  s11: at("every#2") - 4,     // [B] "Every guess is right. Every shot goes in. Every bus waits for you."   montage, WINS spins to 1,000
  s12: at("life") - 4,        // [B] "Life is perfect. Until you look at the photos."   bedroom, phone
  s13: at("in#3") - 4,        // [B] "In every single one, in the background... is your best friend."   the same shots again, the friend in focus
  s14: at("your#3") - 4,      // [B] "Your luck isn't free. Someone pays for it. And it's always the person closest to you."  WINS turns red
  s15: at("so#2") - 4,        // [A] "So you put the coin back on the street, heads up... and walk away."   the counter goes out
  s16: at("it#6") - 4,        // [A] "It starts pouring. A bird lands on your head. And you laugh."   the friend covers him with his hoodie
  s17: at("infinite#2") - 6,  // [A] "Infinite luck... or your best friend? Tell me in the comments what you'd pick."   split screen
  s18: at("and#4") - 4,       // [A] "And subscribe. Maybe some of the luck rubs off on you."   the loop: someone else's sneakers stop by the coin
  end: TOTAL,
};

/** word beats (start frames) */
export const W = {
  infinite: at("infinite"), luck: at("luck"), never: at("never"), lose: at("lose"), ever: at("ever"),
  coin: at("coin"), sidewalk: at("sidewalk"), heads: at("heads"), pick: at("pick"), up2: at("up#2"),
  morning: at("morning"), test: at("test"), study: at("study"),
  instead: at("instead"), fill: at("fill"), bubbles: at("bubbles"), draw: at("draw"), smiley: at("smiley"), face: at("face"),
  hundred: at("hundred"), hundred2: at("hundred#2"), every1: at("every"), right1: at("right"),
  weekend: at("weekend"), basketball: at("basketball"), fan: at("fan"), shoot: at("shoot"), half: at("half"), court: at("court"), make: at("make"), car1: at("car"),
  pickYou: at("pick#3"), hands: at("hands"), shaking: at("shaking"), throw: at("throw"), swish: at("swish"),
  brand: at("brand"), car2: at("car#2"), drive: at("drive"),
  garage: at("garage"), painting: at("painting"), five: at("five"), bucks: at("bucks"), worth: at("worth"), million: at("million"), dollars: at("dollars"),
  guess: at("guess"), shot: at("shot"), bus: at("bus"), waits: at("waits"),
  life: at("life"), perfect: at("perfect"), until: at("until"), photos: at("photos"),
  single2: at("single#2"), background: at("background"), best: at("best"), friend: at("friend"),
  free: at("free"), someone: at("someone"), pays: at("pays"), always: at("always"), closest: at("closest"),
  put: at("put"), coin2: at("coin#2"), street: at("street"), heads2: at("heads#2"), walk: at("walk"), away: at("away"),
  pouring: at("pouring"), bird: at("bird"), head: at("head"), laugh: at("laugh"),
  infinite2: at("infinite#2"), or: at("or"), friend2: at("friend#2"), comments: at("comments"), pick4: at("pick#4"),
  subscribe: at("subscribe"), rubs: at("rubs"), off: at("off"),
};

/** the WINS counter (drawn by WiLuck.tsx, top corner): value per frame, changes only on beats */
export const WINS_STEPS: [number, number][] = [
  [SEG.s2 + 20, 0], [W.hundred + 6, 1], [W.brand, 2], [W.million, 3], [W.guess, 1000],
];
