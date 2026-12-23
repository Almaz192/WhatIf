// What If 17: test views of the sets (coordinator).
import React from "react";
import { Composition, registerRoot } from "remotion";
import type { Shot } from "./engine/Stage";
import { makeUnrob } from "./videos/unrob/makeUnrob";
import { sh, move, STAND, Man, V3, exprs } from "./videos/unrob/act";
import { COP, COP2, GRANDMA, HERO_NIGHT, ROBBERS } from "./videos/unrob/cast";
import { Bank, BankLight, BankProps } from "./world/unrob/bank";
import { Street, StreetLight } from "./world/unrob/street";
const who = [HERO_NIGHT, ...ROBBERS, COP, COP2, GRANDMA];
const st = (k: number, x: number, z: number, y = 0, ry = 0) => <Man key={k} s={who[k]} a={{ pose: STAND, t: 100, position: [x, y, z], rotationY: ry, ...exprs(0, [[0, "neutral"]]) }} />;
const V = (i: number, pos: V3, look: V3, fov: number, p: BankProps & { police?: number }, kids: React.ReactNode, target: V3 = look): Shot => sh(`t${i}`, i * 30, i * 30 + 30, "night", move(i * 30, i * 30 + 30, pos, pos, look, look, fov), ({ f }) => (<><BankLight f={8} target={target} vault={(p.open ?? 0) > 30 ? 1 : 0} lamps={p.lamps} police={p.police} /><Bank {...p} />{p.skip?.includes("STREET") ? null : <Street skip={["side", "front"]} cars={false} />}{kids}</>));
const O = (i: number, pos: V3, look: V3, fov: number, kids: React.ReactNode, target: V3 = look): Shot => sh(`o${i}`, i * 30, i * 30 + 30, "night", move(i * 30, i * 30 + 30, pos, pos, look, look, fov), () => (<><StreetLight target={target} /><Street /><Bank skip={["L", "F", "B", "V", "C", "K", "N", "D"]} near={0.05} far={160} sash={1} />{kids}</>));
const T = makeUnrob([
  V(0, [-0.4, 1.7, 4.3], [0.3, 1.5, -4.5], 58, { open: 100, full: 1 }, <>{st(1, -0.9, 0)}{st(2, 0.2, 0.4)}{st(3, 1, 0)}</>),
  V(1, [0.4, 1.6, -4.0], [-0.2, 1.4, 4.5], 62, { broken: null }, <>{st(1, -0.7, 1.5)}{st(2, 0.1, 1.2)}</>),
  V(2, [0.4, 1.45, -7.7], [0.3, 1.35, -4], 60, { open: 100, full: 0.96 }, st(0, 0.35, -6.5, 0.3, 180)),
  V(3, [1.4, 1.5, -0.4], [-3, 1.5, -2], 55, { sash: 1 }, st(0, -2.2, -1.5, 0, 90)),
  V(4, [-1.2, 1.55, 0.3], [0.5, 1.5, -4.5], 58, { open: 45, full: 0 }, st(0, 0.7, -2.6, 0, 180)),
  V(5, [-0.6, 1.6, -3.4], [0.5, 1.4, 4], 60, { lamps: 1, police: 1, broken: 9, rope: false }, <>{st(4, -0.4, 1.4, 0, 180)}{st(5, 0.6, 1.8, 0, 180)}{st(6, 1.1, 0.6, 0, 200)}</>),
  O(6, [-8.2, 1.7, 1.2], [-3.4, 1.6, -1.9], 50, st(0, -4.3, -0.6, 0, 180)),
  O(7, [0.6, 1.6, 13.5], [0, 2.7, 4.7], 50, st(0, 0.8, 7.2, 0, 180)),
]);
registerRoot(() => <Composition id="V" component={T} durationInFrames={2012} fps={30} width={1080} height={1920} defaultProps={{ voice: false, captions: false, titles: false }} />);
