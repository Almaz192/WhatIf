// What If 15: acting tests (cheeks, faces, the cast). Not in the video.
import React from "react";
import { AbsoluteFill } from "remotion";
import { Shots } from "../../engine/Stage";
import type { ExprName } from "../../cast/face";
import { DayTown } from "../../world/midnight/places";
import { SceneReset } from "./WiStop";
import { sh, Man, STAND, move, V3 } from "./act";
import { BARISTA, BOY, flushed, FRIEND, HERO, MEN, SCIENTISTS, TEEN, vivid, WOMAN } from "./cast";
const face = (y: number, d: number, x = 0): V3 => [x, y, -7.1 + d];
const T1: { s: typeof HERO; e: ExprName; c: number; r?: number; d?: number }[] = [
  { s: vivid(HERO, 1), e: "holdSmug", c: 2.3 }, { s: flushed(vivid(HERO, 1), 0.5), e: "holdWide", c: 2.3, r: 40 }, { s: vivid(HERO, 1), e: "holdBig", c: 2.3, d: 4.4, r: -25 }, { s: flushed(vivid(HERO, 1), 1), e: "holdHurt", c: 2.3 }, { s: WOMAN, e: "holdCalm", c: 2.3 }, { s: HERO, e: "smile", c: 0 }, { s: WOMAN, e: "neutral", c: 0 },
];
export const STOP_TESTS = T1.length + 1;
export const StopTest: React.FC = () => (<AbsoluteFill><Shots shots={[
  ...T1.map((t, i) => sh("t" + i, i, i + 1, "day", move(i, i + 1, face(1.5, t.d ?? 2.1, 2.5), face(1.5, t.d ?? 2.1, 2.5), [2.5, 1.35, -7.1], [2.5, 1.35, -7.1], 40), () => <><SceneReset /><DayTown target={[0, 1, -7]} t={0} /><Man s={t.s} a={{ pose: STAND, position: [2.5, 0, -7.1], rotationY: t.r ?? 0, t: 100, look: [0, 0, 0], expr: t.e, blink: 0 }} cheeks={t.c} chest={t.c ? 0.8 : 0} /></>, { grade: undefined })),
  sh("cast", T1.length, T1.length + 1, "day", move(T1.length, T1.length + 1, [0, 1.5, 0.2], [0, 1.5, 0.2], [0, 0.95, -7.1], [0, 0.95, -7.1], 50), () => <><SceneReset /><DayTown target={[0, 1, -7]} t={0} />{[BOY, TEEN, FRIEND, HERO, WOMAN, BARISTA, SCIENTISTS[0], SCIENTISTS[1], ...MEN].map((s, i) => <Man key={i} s={s} a={{ pose: STAND, position: [-1.5 + (i % 6) * 0.62, 0, -6.2 - Math.floor(i / 6) * 1.3], rotationY: 0, t: 100, look: [0, 0, 0], expr: "neutral", blink: 0 }} />)}</>, { grade: undefined }),
]} /></AbsoluteFill>);
