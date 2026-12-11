// What If 07 "Black Hole" timeline: every beat anchored to a word of voice v3 (videos/07-black-hole/voice/words.json,
// Mike Mills, 70.3 s). Absolute frames at 30 fps. Coordinator file: agents do not edit it.
// Another word: T.at("word#n") in your own file ("hole#2", "edge>" = word end, "+6" / "-4" offsets).
import WORDS from "../../../../videos/07-black-hole/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;
export const VOICE_END = T.end;
export const TAIL = 42;                       // hold the last picture; the coordinator fades to black
export const TOTAL = VOICE_END + TAIL;

/** segment starts (absolute frames); a segment runs to the next one's start. Owner in brackets. */
export const SEG = {
  s1: 0,                    // [A] "What if you got sucked into a... black hole?"
  s2: at("you#2") - 4,      // [A] "You fire your jetpack at full power... and you still slide backward."
  s3: at("to#1") - 4,       // [A] "To escape a black hole, you'd have to fly faster than light, and nothing can do that, not even light itself. That's why it looks black."
  s4: at("and#3") - 4,      // [D] "And this one is a giant: four million suns squeezed into one dark ball, so heavy it bends the starlight behind it into a glowing ring."
  s5: at("if#2") - 4,       // [D] "If it were a small black hole, your feet, being closer, would get pulled much harder than your head, and you'd stretch out like a noodle. Scientists really call it spaghettification."
  s6: at("but#1") - 4,      // [D] "But this one is so huge that your head and feet are pulled almost the same. So you cross the edge... and feel nothing at all."
  s7: at("now#1") - 4,      // [B] "Now the center isn't just a place anymore. It's your future, and turning back is as impossible as going back to yesterday."
  s8: at("you#5") - 4,      // [B] "You have about thirty seconds left."
  fall: at("just#2") - 8,   // [E] "You just fall... until the last tenth of a second."
  s9: at("then") - 4,       // [E] "Then gravity pulls you apart into a stream of atoms, and the black hole gets one astronaut heavier."
  s10: at("cooper") - 25,   // [E] "So how did Cooper survive in Interstellar? His black hole had a gentler center. But that still wasn't enough: people from the future had to catch him."
  s11: at("real") - 6,      // [E] "In real life... nobody's there to catch you."
  end: TOTAL,
};

/** word beats (start frames) */
export const W = {
  sucked: at("sucked"), black1: at("black#1"), hole1: at("hole#1"),
  fire: at("fire"), jetpack: at("jetpack"), full: at("full"), power: at("power"), still: at("still"), slide: at("slide"), backward: at("backward"),
  escape: at("escape"), fly: at("fly"), faster: at("faster"), light1: at("light#1"), nothing1: at("nothing#1"), light2: at("light#2"), itself: at("itself"), looks: at("looks"), black3: at("black#3"),
  giant: at("giant"), four: at("four"), million: at("million"), suns: at("suns"), squeezed: at("squeezed"), ball: at("ball"), heavy: at("heavy"), bends: at("bends"), starlight: at("starlight"), behind: at("behind"), glowing: at("glowing"), ring: at("ring"),
  small: at("small"), feet1: at("feet#1"), closer: at("closer"), harder: at("harder"), head1: at("head#1"), stretch: at("stretch"), noodle: at("noodle"), scientists1: at("scientists#1"), spaghetti: at("spaghettification"),
  huge: at("huge"), head2: at("head#2"), feet2: at("feet#2"), same: at("same"), cross: at("cross"), edge1: at("edge#1"), feel: at("feel"), nothing2: at("nothing#2"), all: at("all"),
  center1: at("center#1"), place: at("place"), future: at("future"), turning: at("turning"), impossible: at("impossible"), yesterday: at("yesterday"),
  thirty: at("thirty"), seconds: at("seconds"), left: at("left"),
  fall: at("fall"), until: at("until"), last: at("last"), tenth: at("tenth"),
  gravity: at("gravity"), pulls: at("pulls"), apart: at("apart"), stream: at("stream"), atoms: at("atoms"), hole4: at("gets") - 8, gets: at("gets"), astronaut: at("astronaut"), heavier: at("heavier"),
  how: at("how"), cooper: at("cooper"), survive: at("survive"), interstellar: at("interstellar"), gentler: at("gentler"), center2: at("center#2"), enough: at("enough"),
  people: at("people"), future2: at("future#2"), catch1: at("catch#1"), him: at("him"), real: at("real"), life: at("life"), nobodys: at("nobody's"), catch2: at("catch#2"),
};
