// What If 17 "Un-rob a Bank": shared acting helpers, re-exported from the finished videos (read-only there).
// sh(id, from, to, look, cam, scene, opts) = one shot; move(from, to, posA, posB, lookA, lookB, fovA, fovB) = one smooth camera move; cu(actor, dist, y, fov) = a close-up;
// Man {s, a, hands?, ground?, gain?} = a person with real hands (hands: hnd(a, side, wrist, dir, palm, pose)) and contact shadows; STAND, runPose(t), exprs, says, liveOn.
export { D2R, HAND, handPose, mixPose, exprs, liveOn, lerp, lerp3, ss, clamp01, mtx, faceTo, u01, move, yawTo, toW, dirW, tt, scr, cu, hnd, FIST, POINT, SPLAY, STAND, runPose, says, TAU, S, sh } from "../midnight/act";
export type { Act, FH, V3, PoseDef, Ex } from "../midnight/act";
export { Man } from "../stoptime/act";
