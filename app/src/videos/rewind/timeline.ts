// What If 14 "Rewind Your Life" timeline: every beat is anchored to a word of the voice (videos/14-rewind-life/voice/words.json, Mike Mills, 71.8 s). 30 fps.
import WORDS from "../../../../videos/14-rewind-life/voice/words.json";
import { makeTimeline, norm } from "../../engine/words";
export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
/** start frame of word number i; the word is written next to it, so a wrong index fails at once */
export const w = (i: number, word: string) => { const x = T.words[i]; if (!x || x.key !== norm(word)) throw new Error(`rewind: word ${i} is "${x?.w}", not "${word}"`); return x.f0; };
/** end frame of word i */
export const we = (i: number, word: string) => { w(i, word); return T.words[i].f1; };
export const TOTAL = 2172;                        // 72.4 s: the voice ends at 71.32 s, the last chord rings out
const s = (i: number, word: string, lead = 4) => w(i, word) - lead;
/** the first frame of every shot; a shot runs to the next one */
export const CUT = {
  s1: 0, s2: s(11, "all"), s3: s(21, "you"), s4: s(28, "you"), s5: s(33, "you"), s6: s(41, "now"), s7: s(49, "and"), s8: s(59, "so"), s9: s(64, "a"),
  s10: s(68, "now"), s11: s(76, "and"), s12: s(80, "so"), s13: s(86, "but"), s14: s(92, "every"), s15: s(94, "every"), s16: s(97, "you"), s17: s(103, "missed", 1),
  s18: s(108, "at"), s19: s(114, "except"), s20: s(121, "so"), s21: s(126, "sorry"), s22: s(130, "then"), s23: s(134, "you"), s24: s(141, "the"), s25: s(147, "so"),
  s26: s(152, "the"), s27: s(157, "youre"), s28: s(164, "you"), s29: s(168, "you"), s30: s(171, "and"), s31: s(176, "then"), s32: s(184, "aw"), s33: s(190, "you"), s34: s(195, "so"), end: TOTAL,
};
/** beats inside the shots (frames) */
export const W = {
  rewind0: w(4, "rewind"), racing: w(9, "racing"), all: w(11, "all"), day: w(17, "day"), born: w(20, "born"), bornEnd: we(20, "born"),
  spill: w(22, "spill"), boss: w(26, "boss"), rw3: w(27, "rewind"), mom: w(31, "mom"), momEnd: we(31, "mom"), rw4: w(32, "rewind"),
  see: w(34, "see"), lottery: w(36, "lottery"), numbers: w(37, "numbers"), rw5: w(38, "rewind"), day5: w(40, "day"),
  friend6: w(46, "friend"), rich: w(48, "rich"), already: w(51, "already"), moment: w(54, "moment"), to7: w(58, "to"), hold: w(61, "hold"), button: w(63, "button"),
  little: w(65, "little"), long: w(67, "long"), baby: w(71, "baby"), brain: w(75, "brain"), noFF: w(78, "no"), ff: w(79, "fast-forward"), all12: w(84, "all"),
  fix: w(90, "fix"), everything: w(91, "everything"), test: w(93, "test"), haircut: w(96, "haircut"), bus16: w(101, "bus"), missed: w(103, "missed"), ten17: w(107, "ten"),
  thirty: w(109, "thirty"), perfect: w(113, "perfect"), friend19: w(117, "friend"), never: w(118, "never"), up: w(120, "up"), number: w(125, "number"),
  sorry: w(126, "sorry"), who: w(127, "who"), whoEnd: we(129, "this"), hits: w(132, "hits"), met: w(135, "met"), stop23: w(140, "stop"), missed24: w(144, "missed"), bus24: w(146, "bus"),
  rw25: w(149, "rewind"), twenty: w(150, "twenty"), years: w(151, "years"), house: w(153, "house"), money: w(155, "money"), gone: w(156, "gone"),
  again: w(159, "again"), door: w(162, "door"), opens: w(163, "opens"), getting: w(165, "getting"), kid: w(167, "kid"), kidEnd: we(167, "kid"), look: w(169, "look"), down: w(170, "down"),
  slowly: w(172, "slowly"), tie: w(173, "tie"), shoe: w(175, "shoe"), shoeEnd: we(175, "shoe"), boy: w(178, "boy"), runs: w(179, "runs"), breath: w(183, "breath"),
  aw: w(184, "aw"), man: w(185, "man"), did: w(186, "did"), it32: we(189, "it"), smile: w(191, "smile"), yeah: w(192, "yeah"), me: w(193, "me"), too: we(194, "too"),
  so34: w(195, "so"), which: w(196, "which"), mistake: w(197, "mistake"), would: w(198, "would"), keep: w(200, "keep"), end: T.end,
};
/** where the picture runs backwards (blue edge + the ◄◄ icon, the reversed sounds): [from, to) */
export const REWINDS: [number, number][] = [[W.racing, CUT.s3], [W.rw3, CUT.s4], [W.rw4, CUT.s5], [W.rw5, CUT.s6], [W.hold + 6, CUT.s10], [W.haircut - 4, CUT.s16], [W.rw25, CUT.s27]];
