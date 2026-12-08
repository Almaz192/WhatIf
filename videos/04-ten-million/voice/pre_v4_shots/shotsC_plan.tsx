// What If 04 "Ten Million", agent C: shot boundaries, beats and the hero's look for s5 (bank), s6 (no flash) and s7 (car
// wash), as functions of the absolute frame (pure maths, no scene). Every beat hangs on a word of timeline.ts W.
import { heroAt } from "./hero";
import { SEG, T, W } from "./timeline";

/** the hero, stage 1 (new life: shaved, short new haircut under a cap, a plain work shirt) - agent A's hero.ts */
export const HERO1 = heroAt(1);

/** shot boundaries (absolute frames) */
export const C = {
  s5: SEG.s5,                 // 681 the main street: he walks past the bank without going in
  s5teller: W.because - 3,    // 745 through the bank window: the teller counts a thick stack, the monitor flags it
  s6: SEG.s6,                 // 814 the showroom: the red coupe, he looks, turns away
  s6phone: W.post - 17,       // 872 POV: the cash photo, his finger over POST, the phone goes to the pocket, MOM calls
  s6mom: 950,                 // 950 he takes the call: worried, pretending all is good
  s7: SEG.s7,                 // 1000 his car wash: foam, brushes, customers' cars
  s7till: W.cash3 - 6,        // 1061 the till: customers' cash, he slips a stack in
  end: SEG.s8,                // 1155
};

/** key events (absolute frames) - sound cues for the coordinator */
export const EV = {
  // s5
  glanceBank: W.bank - 10,          // 718 he glances at the bank door (no stop)
  billFirst: C.s5teller + 4,        // 749 the teller's first bill flicks (bill riffle every 9 frames)
  tellerGlance: W.reported - 12,    // 794 she looks at the monitor
  icon: W.reported,                 // 806 the red warning pops on the monitor (alert blip)
  // s6
  carLook: W.sportsCar - 22,        // 828 he leans toward the glass, eyes on the coupe
  turnAway: W.sportsCar + 9,        // 859 he shakes it off, head turns away
  walkOff: W.sportsCar + 14,        // 864 he walks on
  hover: W.post - 6,                // 883 his finger comes over POST
  pull: W.post + 12,                // 901 the finger pulls back
  pocket: W.post + 18,              // 907 the phone goes down to the pocket
  ring: W.tell - 3,                 // 931 the phone buzzes (vibrate) - up comes "MOM"
  answer: W.anyone + 1,             // 944 he taps the green button
  smile: W.notEven - 4,             // 966 forced "all good" smile (mouth moving, never a big mouth)
  // s7
  brushes: C.s7,                    // brushes spinning, water hiss from the start of the shot
  foamBlast: W.carWash + 4,         // 1040 foam cannon hits the car
  drawer: C.s7till + 2,             // 1063 the till drawer is open (bell ding)
  stack1: W.slowly - 2,             // 1081 he slips the first stack under the bills
  customer: T.at("real") - 4,            // 1112 a customer hands cash over the counter
  stack2: W.money - 8,              // 1136 a second stack in with the customer's bills
  close: W.money + 4,               // 1148 he closes the drawer (ka-ching)
};
