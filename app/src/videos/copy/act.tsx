// What If 20 "Copy Yourself": shared acting helpers, re-exported from the finished videos (read-only there).
// sh(id, from, to, look, cam, scene, opts) = one shot; move(from, to, posA, posB, lookA, lookB, fovA, fovB) = one smooth camera move; cu(actor, dist, y, fov) = a close-up;
// Man {s, a, hands?, ground?} = a person with real hands (hands: hnd(a, side, wrist, dir, palm, pose)) and contact shadows; STAND, exprs, says, liveOn.
export { D2R, HAND, handPose, mixPose, exprs, liveOn, lerp, lerp3, ss, clamp01, mtx, faceTo, u01, move, yawTo, toW, dirW, tt, scr, cu, hnd, FIST, POINT, SPLAY, STAND, TAU, S, sh } from "../midnight/act";
export type { Act, FH, V3, PoseDef, Ex } from "../midnight/act";
export { Man, inP, gripPole, v3 } from "../unrob/bankact";
export { pinchPose, gripStick } from "../../world/usb/handC";
export { handM, withHands, Grounded } from "../../world/vault/extras";
export { placed } from "../../world/death/actB";
export { youMats, youPoint, youHand } from "../../cast/You";
/** an honest walk (planted soles) along a path of floor points: walkAct(spec, path, metresWalked, f, {step, pose, act, arms}); pathLen(path) */
export { walkAct, pathLen, pathAt } from "../touch/seat";
