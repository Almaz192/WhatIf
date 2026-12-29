// What If 18 "Talk to Animals": shared acting helpers, re-exported from the finished videos (read-only there).
// sh(id, from, to, look, cam, scene, opts) = one shot; move(from, to, posA, posB, lookA, lookB, fovA, fovB) = one smooth camera move; cu(actor, dist, y, fov) = a close-up;
// Hero / Man {s, a, hands?, ground?} = a person with real hands (hands: hnd(a, side, wrist, dir, palm, pose)) and contact shadows; say(f, rest, beats(a, b)) = he speaks; jaw(f, a, b) in timeline.ts = an animal speaks.
export { sh, D2R, HAND, handPose, mixPose, exprs, liveOn, lerp, lerp3, ss, clamp01, mtx, faceTo, u01, move, yawTo, toW, dirW, tt, scr, cu, hnd, FIST, POINT, SPLAY, STAND, runPose, hop, TAU, S, Man, say } from "../saytrue/act";
export type { Act, FH, V3, PoseDef, Ex } from "../saytrue/act";
export { Hero } from "../saytrue/act";
