// READY (agent A) - What If 16: the animals that come down on tiny umbrellas.
//   <Floater kind="cat" position={[x, y, z]} t={t} umbrella="#e2503c" seed={3} />   one animal under its umbrella. position = the point just under its dangling hind paws: when position.y = the floor
//                                                                                    or car roof height it has landed (then cut to <Cat pose="stand">). It rocks like a pendulum about a point under the dome
//   sway 0..1 = the size of the rocking (1 = 8 deg)
//   <FloaterSky t={t} items={[...]} y0={-2} y1={14} />   up to ~40 of them coming down at v m/s, looping from y1 to y0; p = the place at t = 0. Any t, also negative. Items further than FAR_M from the
//                                                        first camera of the shot use the merged copy (no plate, no whiskers, no shadows), so nothing changes in the middle of a shot
//   skyItems(n, seed, box, keep?)  makes such a list;  PET_COLORS = { cats, dogs, umbrellas }
import React, { useContext } from "react";
import * as THREE from "three";
import { StageCtx } from "../../engine/context";
import { rng } from "../../world/util";
import { GRIP, Pet, PetKind, place, T, Rx, Rz, mul, V3 } from "./cat";
import { PetUmbrella } from "./petUmbrella";

export { Cat, PetDog, EYES, GRIP } from "./cat";
export { PetUmbrella, umbOnFloor } from "./petUmbrella";
export const PET_COLORS = {
  cats: [{ color: "#e2a052", patch: "#a85f2c" }, { color: "#a3a5a8", patch: "#5d6068" }, { color: "#f3e7d2", patch: "#d98f4a" }, { color: "#5a5560", patch: "#37323c" }, { color: "#c9a27c", patch: "#6e4a34" }, { color: "#8a6a50", patch: "#4a3226" }],
  dogs: [{ color: "#c9a06a", patch: "#6e4430" }, { color: "#f2ece0", patch: "#8a4f30" }, { color: "#e9c48c", patch: "#b5703a" }, { color: "#8a5a3c", patch: "#4a2c1e" }, { color: "#b9b4ac", patch: "#5f5a58" }, { color: "#d98b4e", patch: "#7c3f22" }],
  umbrellas: ["#e2503c", "#f0b42e", "#2f9c93", "#3f74c4", "#e87aa0", "#7fae3f", "#f07f33", "#8a5fb8"],
};
const PIVOT = 0.36;                                                  // above the grip, just under the dome
/** animal space -> world for a floater at time t (use it to find its eyes: EYES[kind].hang) */
export const floaterMatrix = (kind: PetKind, position: V3, rotationY: number, scale: number, t: number, seed = 0, sway = 1) => {
  const a = 8 * sway * Math.sin(t * 1.7 + seed * 2.1), b = 4 * sway * Math.sin(t * 1.27 + seed * 1.3 + 0.8), h = GRIP[kind][1] + PIVOT;
  return mul(place(position, rotationY, scale), T(0, h, 0), Rz(a), Rx(b), T(0, -h, 0));
};
export type FloaterProps = { kind: PetKind; position: V3; rotationY?: number; scale?: number; t: number; color?: string; patch?: string; umbrella?: string; seed?: number; sway?: number; look?: [number, number]; blink?: number; mouth?: number; shadows?: boolean; far?: boolean };
export const Floater: React.FC<FloaterProps> = ({ kind, position, rotationY = 0, scale = 1, t, color, patch, umbrella, seed = 0, sway = 1, look = [0, 0], blink, mouth = 0, shadows = true, far }) => {
  const m = floaterMatrix(kind, position, rotationY, scale, t, seed, sway), S = PET_COLORS, i = Math.abs(Math.round(seed)), c = color ? { color, patch } : (kind === "cat" ? S.cats : S.dogs)[i % 6];
  return (<>
    <Pet kind={kind} matrix={m} pose="hang" t={t} color={c.color} patch={patch ?? c.patch} look={look} blink={blink} mouth={mouth} seed={seed} shadows={shadows} far={far} />
    <PetUmbrella matrix={m.clone().multiply(T(...GRIP[kind]))} color={umbrella ?? S.umbrellas[(i * 3) % 8]} shadows={shadows} far={far} />
  </>);
};
export type SkyItem = { kind: PetKind; p: V3; v: number; scale?: number; color?: string; umbrella?: string; seed: number };
/** nearer than this (m, from the shot's first camera) = the full model */
export const FAR_M = 7;
export const skyPos = (it: SkyItem, t: number, y0: number, y1: number): V3 => {
  const H = y1 - y0, q = it.p[1] - y0 - it.v * t, y = y0 + (q - Math.floor(q / H) * H);
  return [it.p[0] + 0.12 * Math.sin(t * 0.6 + it.seed * 1.9), y, it.p[2]];
};
export const FloaterSky: React.FC<{ t: number; items: SkyItem[]; y0: number; y1: number; sway?: number }> = ({ t, items, y0, y1, sway = 1 }) => {
  const st = useContext(StageCtx), c = st?.cam0.pos ?? [0, 0, 0];
  return (<>{items.slice(0, 40).map((it, i) => {
    const p = skyPos(it, t, y0, y1), far = Math.hypot(it.p[0] - c[0], it.p[2] - c[2]) > FAR_M * (it.scale ?? 1);
    return <Floater key={i} kind={it.kind} position={p} scale={it.scale} rotationY={(it.seed * 67) % 90 - 45 + 14 * Math.sin(t * 0.5 + it.seed)} t={t} color={it.color} umbrella={it.umbrella} seed={it.seed} sway={sway} shadows={!far} far={far} look={[0, -14]} />;
  })}</>);
};
/** n animals spread evenly over a box, at least ~1 m apart in plan; keep(p) = false leaves a place empty (a clear lane for the camera) */
export const skyItems = (n: number, seed: number, box: { x: [number, number]; y: [number, number]; z: [number, number] }, keep: (p: V3) => boolean = () => true): SkyItem[] => {
  const r = rng(seed), out: SkyItem[] = [], L = (a: [number, number], u: number) => a[0] + (a[1] - a[0]) * u;
  for (let k = 0; k < 4000 && out.length < n; k++) {
    const p: V3 = [L(box.x, r()), L(box.y, r()), L(box.z, r())], near = k < 2500 ? 1.0 : 0.6;
    if (!keep(p) || out.some((o) => Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) < near)) continue;
    const i = out.length; out.push({ kind: r() < 0.55 ? "cat" : "dog", p, v: 0.5 + 0.4 * r(), seed: i + 1, umbrella: PET_COLORS.umbrellas[(i * 3 + (i >> 3)) % 8] });
  }
  return out;
};
