// What If 04 "Ten Million", agent C: shot boundaries, beats and the hero's look for s5 (bank), s6 (no flash) and s7 (car
// wash), as functions of the absolute frame (pure maths, no scene). Every beat hangs on a word of timeline.ts W.
import { heroAt } from "./hero";
import { SEG, T, W } from "./timeline";

/** the hero, stage 1 (new life: shaved, short new haircut under a cap, a plain work shirt) - agent A's hero.ts */
export const HERO1 = heroAt(1);

/** shot boundaries (absolute frames) */
export const C = {
  s5: SEG.s5,                 // 741 the main street: he walks past the bank without going in (camera trails at 0.4x his pace)
  s5teller: W.because - 3,    // 793 through the bank window: the teller counts a thick stack, the monitor flags it
  s6: SEG.s6,                 // 874 from inside the showroom over the red coupe: he looks in, turns away, walks off
  s6phone: W.post - 17,       // 932 his phone (steady, fills the frame): a new post of the coupe, thumb over POST ... trash,
                              //     "POST DELETED"; then MOM calls and he answers
  s6him: W.tell + 6,          // 1000 on the sidewalk, phone at his ear: worried, saying nothing
  s6mom: W.notEven,           // 1030 mom in her warm kitchen, phone at her ear, laughing - she is happy he called
  s7: SEG.s7,                 // 1060 his car wash: foam, brushes, customers' cars
  s7till: W.cash3 - 6,        // 1121 the till: customers' cash, he slips a stack in
  end: SEG.s8,                // 1215
};

/** key events (absolute frames) - sound cues for the coordinator */
export const EV = {
  // s5
  glanceBank: W.bank - 10,          // 778 he glances at the bank door (no stop)
  billFirst: C.s5teller + 4,        // 797 the teller's first bill flicks (bill riffle every 9 frames)
  tellerGlance: W.reported - 12,    // 854 she looks at the monitor
  icon: W.reported,                 // 866 the red warning pops on the monitor (alert blip)
  // s6
  carLook: W.sportsCar - 22,        // 888 he leans toward the glass, eyes on the coupe
  turnAway: W.sportsCar + 9,        // 919 he shakes it off, head turns away
  walkOff: W.sportsCar + 14,        // 924 he walks on
  hover: W.post - 6,                // 943 his thumb is over POST, the pill lights up (soft UI tick)
  pull: W.online - 1,               // 954 the thumb pulls back off POST
  trashTap: W.online + 5,           // 960 he taps DELETE (tap)
  deleted: W.online + 6,            // 961 "POST DELETED" card grows in (whoosh / crumple), held to 981
  ring: W.tell - 13,                // 981 MOM calls: the call screen, the phone vibrates (vibrate buzz + ring, 981-993)
  answer: W.tell - 1,               // 993 he taps the green button (tap; the ring stops)
  // him: 1000-1030 phone at the ear (no sound but a faint "mm-hm" murmur of mom through the phone, optional)
  momRoom: C.s6mom,                 // 1030 mom's kitchen ambience (clock tick, birds outside, a kettle simmer)
  momLaugh: W.mom - 8,              // 1038 she laughs on the phone (a warm chuckle, quiet)
  smile: W.notEven - 4,             // (legacy)
  // s7
  brushes: C.s7,                    // brushes spinning, water hiss from the start of the shot
  foamBlast: W.carWash + 4,         // 1040 foam cannon hits the car
  drawer: C.s7till + 2,             // 1063 the till drawer is open (bell ding)
  stack1: W.slowly - 2,             // 1081 he slips the first stack under the bills
  customer: T.at("real") - 4,            // 1112 a customer hands cash over the counter
  stack2: W.money - 8,              // 1136 a second stack in with the customer's bills
  close: W.money + 4,               // 1148 he closes the drawer (ka-ching)
};
