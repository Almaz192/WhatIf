// What If 14 (agent A): the hero as a baby: his own face and cowlick, a coral blanket. Sits upright: origin under the bundle, faces +z. `m` = where he sits, inside the parent group.
import React from "react";
import * as THREE from "three";
import { You } from "../../cast/You";
import type { ExprName } from "../../cast/face";
import { ring, sblob, tubePath } from "../../cast/toon";
import { NOINK } from "../../engine";
import { HERO } from "../../videos/rewind/cast";
import { Toon, mtx } from "../vault/props";
import type { V3 } from "../usb/kitB";

const BABY = { ...HERO, kid: 1, height: 1 };
export const BabyHero: React.FC<{ at: V3; k?: number; t: number; expr: ExprName; look?: [number, number, number?]; belt?: boolean }> = ({ at, k = 1, t, expr, look = [0, 0], belt = true }) => {
  const m = (p: V3, r: V3 = [0, 0, 0], s = 1) => mtx(at, [0, 0, 0], k).multiply(mtx(p, r, s)), C = "#e2704f", H: V3 = [0, 0.47, 0.015], hk = 0.62;
  const T = (g: THREE.BufferGeometry, c: string, mm: THREE.Matrix4, hull = 1, seed = 3) => <Toon geo={g} color={c} matrix={mm} hull={hull} gain={1} tint={0.25} seed={seed} />;
  return (<>
    {T(sblob(0.155, 0.23, 0.125, 2.4, 0.04, 111, 30), C, m([0, 0.2, 0]), 1, 4)}
    {T(tubePath("rew:baby:f1", [[-0.12, 0.33, 0.07], [-0.02, 0.27, 0.125], [0.1, 0.13, 0.095]], 0.006, 16), "#8f3a24", m([0, 0, 0]), 0, 5)}{T(tubePath("rew:baby:f2", [[0.11, 0.33, 0.075], [0.05, 0.29, 0.115], [0.0, 0.25, 0.127]], 0.005, 12), "#8f3a24", m([0, 0, 0]), 0, 6)}
    {T(sblob(0.225, 0.25, 0.19, 2.4, 0.03, 113, 30), C, m([H[0], H[1] + 0.02, H[2] - 0.055], [0, 0, 0], hk), 1, 7)}{T(ring(0.205, 0.23, 0.06, 0.03, 0.04, 114, 2.4), "#fdf0dc", m([H[0], H[1] - 0.004, H[2] + 0.035], [Math.PI / 2, 0, 0], hk), 0.8, 8)}
    {belt ? <>{T(ring(0.163, 0.133, 0.042, 0.01, 0, 115, 2.4), "#2b2e38", m([0, 0.2, 0]), 0.7, 9)}{T(sblob(0.026, 0.024, 0.012, 4, 0, 116, 12), "#ffd23a", m([0, 0.2, 0.142]), 0.5, 10)}</> : null}
    <group position={m(H).elements.slice(12, 15) as unknown as V3}><You spec={BABY} headOnly position={[0, 0, 0]} rotationY={0} scale={hk * k} seed={8} look={look} expr={expr} t={t} layer={NOINK} shadows /></group>
  </>);
};
