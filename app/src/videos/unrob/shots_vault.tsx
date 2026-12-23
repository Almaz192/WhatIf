// What If 17: the vault: s1 the hook, s12a the round door opens, s12b "you put it all back", s13 one stack, perfectly straight, s14 he even sweeps the floor.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { NOINK } from "../../engine/ink";
import { std } from "../../world/ten/motelKit";
import { memo } from "../../world/util";
import { Bank, BankLight, Halo, leafM, Mt, SHELF_Y, slots, VAULT, VC, WHEEL_Z } from "../../world/unrob/bank";
import { Dust, Stack } from "../../world/unrob/props";
import { Street } from "../../world/unrob/street";
import { Bundles } from "../../world/vault/props";
import { BUN } from "../../world/vault/vaultSet";
import { Act, clamp01, D2R, exprs, FH, HAND, hnd, lerp, lerp3, liveOn, move, mtx, S, sh, ss, STAND, tt, toW, u01, V3 } from "./act";
import { BigBag, gripPole, Man, Mop, mopHands, mopM, stackHands, stackM } from "./bankact";
import { HERO_NIGHT } from "./cast";
import { CUT, W } from "./timeline";
const box = () => memo("w17:unit", () => new THREE.BoxGeometry(1, 1, 1));
const FY = VAULT.y;
/** the street seen through the glass from the inside */
export const Outside: React.FC = () => <Street skip={["side", "front"]} cars={false} sign={false} />;

// ================================================================ s1: the hook. We look through a shelf of the vault: he puts a stack BACK into its gap, with his fingertips; behind him the round door and the blue hall
const S1Z = -7.6, S1Y = 1.24, GAP: V3 = [VC[0] + 0.02, S1Y + 0.002, S1Z];
const row = (y: number, z: number, xs: number[], n: number) => xs.flatMap((x) => Array.from({ length: n }, (_, i) => mtx([x, y + 0.002 + i * (BUN.h + 0.001), z])));
const FRONT = [-4, -3, -2, -1, 1, 2, 3, 4].map((i) => GAP[0] + i * 0.29), ALL = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => GAP[0] + i * 0.29);
const Shelf1: React.FC = () => (<>
  {[S1Y, S1Y - 0.42, S1Y - 0.84].map((y, i) => <React.Fragment key={i}><mesh geometry={box()} position={[VC[0], y - 0.018, S1Z]} scale={[3.5, 0.036, 0.34]} material={Mt("s1shelf", () => std("#8d96ac", 0.62, 0.3))} castShadow receiveShadow layers={NOINK} />{i ? <mesh geometry={box()} position={[VC[0], y + 0.42 - 0.044, S1Z - 0.13]} scale={[3.4, 0.012, 0.02]} material={Mt("s1led", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd58a").multiplyScalar(3) }))} layers={NOINK} /> : null}</React.Fragment>)}
  <Bundles list={[...row(S1Y, S1Z, FRONT, 5), ...row(S1Y - 0.42, S1Z, ALL, 7), ...row(S1Y - 0.84, S1Z, ALL, 7)]} />
</>);
const s1 = sh("01-hook", CUT.s1, CUT.s2, "night", move(CUT.s1, CUT.s2, [VC[0] - 0.02, 1.62, -10.35], [VC[0] + 0.01, 1.62, -9.75], [VC[0], 1.66, -6], [VC[0], 1.67, -6], 40, 40),
  ({ f }) => {
    const put = ss(4, 30, f), let0 = ss(34, 46, f), glance = ss(47, 55, f), nudge = 0.006 * S((f - 24) / 2.4) * ss(20, 24, f) * (1 - ss(34, 38, f));
    const c = lerp3([GAP[0], GAP[1] + 0.13, GAP[2] + 0.2], [GAP[0], GAP[1] + 0.001, GAP[2]], put);
    const a: Act = { pose: liveOn({ ...STAND, pelvis: [4, 0, 0], spine: [13 - 5 * glance, 0, 0], neck: [6 - 6 * glance, 0, 0], head: [9 - 12 * glance, 24 * glance, 3 * glance], shL: [-40, 0, 10], elL: -60, shR: [-40, 0, -10], elR: -60 }, f, 0.5), t: tt(f), position: [GAP[0], FY, -7.02], rotationY: 180, look: [0, -4 + 5 * glance], ...exprs(f, [[0, "determined"], [48, "wary"]]) };
    // his hands: with the stack, then they come away slowly, fingers spread
    const cw = [c[0] + nudge, c[1], c[2]] as V3, loc: V3 = [-(cw[0] - a.position[0]), cw[1] - a.position[1], -(cw[2] - a.position[2])];
    const hands = stackHands(a, [loc[0], loc[1] + 0.02 * let0, loc[2] - 0.05 * let0], 0.14, { spread: 0.055 * let0 });
    return (<>
      <BankLight f={f} target={[GAP[0], 1.5, -7]} size={3} vault={1} keyDir={[0.5, 0.75, -0.9]} keyColor="#ffdca6" keyI={2.5} fillI={0.95} />
      <pointLight position={[-0.9, 2.3, -3.9]} color="#6f92ff" intensity={16} distance={6} decay={1.4} />
      <Bank open={104} full={1} empty={BACK} skip={["VB", "VC"]} near={0.1} vaultLight={0.6} /><Outside /><Shelf1 />
      <Man s={HERO_NIGHT} a={a} hands={hands} ground={FY} /><Stack matrix={mtx(cw)} n={5} />
      {f > 24 && f < 44 ? <Halo p={[GAP[0] + 0.13, GAP[1] + 0.2, GAP[2] - 0.1]} s={0.3 * S(((f - 24) / 20) * Math.PI)} c="#fff2c0" k={0.8} /> : null}
    </>);
  }, { dof: { blur: 1.3, focus: [GAP[0], 1.6, -7.2] } });
const BACK = Array.from({ length: 120 }, (_, i) => i);

// ================================================================ s12a: he pulls the round door open; the warm light runs over him
const DEG = (f: number) => 7 + 45 * ss(CUT.s12a - 4, CUT.s12b + 4, f);
const s12a = sh("12a-door", CUT.s12a, CUT.s12b, "night", move(CUT.s12a, CUT.s12b, [-1.95, 1.5, -1.35], [-1.9, 1.48, -1.5], [0.3, 1.24, -4.0], [0.22, 1.24, -4.0], 58, 57),
  ({ f }) => {
    const d = DEG(f), L = leafM(d), spin = -1.9 * ss(CUT.s12a - 10, CUT.s12a + 12, f), y = -d * D2R;
    const wp = new THREE.Vector3(0.03, -0.05, 0.8).applyMatrix4(L), yaw = 180 - d, stepL = S((f - CUT.s12a) / 5);
    const a: Act = { pose: liveOn({ ...STAND, root: [0, -0.045, -0.05], pelvis: [3, 0, 0], spine: [15, 0, 0], head: [-8, 8, 0], hipL: [-24 + 8 * stepL, 0, 7], knL: 24, ftL: -4, hipR: [10 - 8 * stepL, 0, -7], knR: 26, ftR: -6, ground: true }, f, 0.4), t: tt(f), position: [wp.x, 0, wp.z], rotationY: yaw, look: [lerp(24, 54, ss(CUT.s12a + 8, CUT.s12a + 22, f)), 0], ...exprs(f, [[0, "determined"], [CUT.s12a + 15, "wonder"]]) };
    const hold = ([1, -1] as const).map((s): FH => { const p = new THREE.Vector3(-s * 0.3, -0.16, WHEEL_Z).applyMatrix4(L), ax = new THREE.Vector3(s * 0.35, 1, 0).transformDirection(L), pm = new THREE.Vector3(0, 0, -1).transformDirection(L); return gripPole(s, [p.x, p.y, p.z], [ax.x, ax.y, ax.z], [pm.x, pm.y, pm.z], { pole: [s * 0.8, -0.3, -0.3] }); });
    return (<><BankLight f={f} target={[0.6, 1, -3.6]} size={3.6} vault={0.35 + 0.65 * ss(8, 40, d)} moonK={0.95} /><Bank open={d} spin={spin} full={0} near={0.08} vaultLight={0.3 + 0.7 * ss(8, 40, d)} skip={["F"]} /><Man s={HERO_NIGHT} a={a} hands={hold} /><BigBag matrix={mtx([-0.95, 0.002, -3.15], [0, 0.5, 0])} open={0} />{void y}</>);
  }, { dof: { blur: 1.2, focus: [0.7, 1.4, -3.4] } });

// ================================================================ s12b: the shelves fill up, stack after stack
const FULL = (f: number) => 0.1 + 0.8 * clamp01(Math.floor((f - CUT.s12b + 3) / 2) * 2 / (CUT.s13 - CUT.s12b));
const s12b = sh("12b-back", CUT.s12b, CUT.s13, "night", move(CUT.s12b, CUT.s13, [-0.98, 1.8, -6.28], [-1.02, 1.78, -6.34], [0.6, 1.4, -7.12], [0.58, 1.4, -7.12], 60, 59),
  ({ f }) => {
    const u = (f - CUT.s12b) / 9, k = Math.floor(u), q = u - k, tx = [0.35, 0.95, 0.12, 0.7, 1.1][((k % 5) + 5) % 5], ty = [SHELF_Y[2], SHELF_Y[1], SHELF_Y[2], SHELF_Y[2], SHELF_Y[1]][((k % 5) + 5) % 5];
    const reach = ss(0.0, 0.5, q) * (1 - ss(0.72, 1, q)), x = lerp([1.1, 0.35, 0.95, 0.12, 0.7][((k % 5) + 5) % 5], tx, ss(0, 0.45, q)) * 0.42 + 0.36;
    const a: Act = { pose: { ...STAND, pelvis: [2 + 8 * reach, 0, 0], spine: [6 + 8 * reach, 8 * S(k * 2.1), 0], head: [2, 6, 0], hipL: [-6, 0, 5], knL: 8, hipR: [4, 0, -5], knR: 8, ground: true }, t: tt(f), position: [x, FY, -6.95], rotationY: 194, look: [36, -4], ...exprs(f, [[0, "determined"]]) };
    const goal: V3 = [tx, ty + 0.02, -7.38], rest = toW(a, [0, 1.0, 0.3]), c = lerp3(rest, goal, reach), rel: V3 = [c[0] - a.position[0], c[1] - FY, c[2] - a.position[2]], r = -a.rotationY * D2R, loc: V3 = [rel[0] * Math.cos(r) + rel[2] * Math.sin(r), rel[1], -rel[0] * Math.sin(r) + rel[2] * Math.cos(r)];
    return (<><BankLight f={f} target={[0.5, 1.2, -6.9]} size={2.6} vault={1} keyDir={[-0.55, 1, 0.75]} keyColor="#ffe0ac" keyI={2.1} fillI={1.0} /><Bank open={104} full={FULL(f)} skip={["VF", "VL", "B", "F", "L", "R", "K", "N", "D", "W"]} near={0.08} />
      <Man s={HERO_NIGHT} a={a} hands={stackHands(a, loc, 0.14)} ground={FY} />{q < 0.6 ? <Stack matrix={stackM(a, loc)} n={4} /> : null}<BigBag matrix={mtx([1.5, FY + 0.002, -6.25], [0, 1.1, 0])} fill={0.9} open={1} /></>);
  }, { dof: { blur: 1.0, focus: [0.5, 1.6, -7] } });

// ================================================================ s13: one stack is crooked; two fingertips turn it until it is perfectly straight
const S13Y = SHELF_Y[2];
const s13 = sh("13-straight", CUT.s13, CUT.s14, "night", move(CUT.s13, CUT.s14, [VC[0] - 0.1, S13Y + 0.2, -8.62], [VC[0] - 0.03, S13Y + 0.185, -8.5], [VC[0] + 0.0, S13Y + 0.17, -7], [VC[0], S13Y + 0.165, -7], 38, 38),
  ({ f }) => {
    const tw = (1 - ss(W.stack - 4, W.time - 4, f)) * 0.36 * (1 - 0.3 * S(f / 2.6) * ss(W.stack, W.stack + 6, f) * (1 - ss(W.time - 10, W.time - 4, f))), ok = ss(W.time - 3, W.time + 3, f), zc = -7.62, cx = VC[0] + 0.0;
    const a: Act = { pose: { ...STAND, root: [0, -0.115, -0.02], pelvis: [10, 0, 0], spine: [12, 0, 0], neck: [-6, 0, 0], head: [-9, 0, 5 - 9 * ok], hipL: [-66, 0, 14], knL: 74, ftL: -18, hipR: [-62, 0, -14], knR: 74, ftR: -22, ground: true }, t: tt(f), position: [cx, FY, -6.92], rotationY: 180, look: [0, -7], ...exprs(f, [[0, "determined"], [W.time - 2, "relieved"]]) };
    const M = mtx([cx, S13Y + 0.002, zc], [0, tw, 0]), pinch = HAND.open;
    const hands = ([1, -1] as const).map((s): FH => { const p = new THREE.Vector3(-s * (BUN.w / 2 + 0.004 + 0.05 * ok), 0.085 + 0.01 * ok, s * 0.02).applyMatrix4(M), dir: V3 = [s * 0.42, -0.12, -0.9], k = 0.185; return { side: s, wrist: [p.x - s * 0.042 - dir[0] * k, p.y + 0.012 - dir[1] * k, p.z - dir[2] * k], dir, palm: [s * 0.95, -0.05, 0.4], pose: pinch, pole: [s * 0.9, -0.5, -0.2], s: 1.12 }; });
    const others = [-3, -2, -1, 1, 2, 3].map((i) => cx + i * 0.29);
    return (<><BankLight f={f} target={[cx, S13Y, -7.4]} size={1.8} vault={1} keyDir={[0.45, 0.85, -0.85]} keyColor="#ffdfae" keyI={2.5} fillI={0.9} /><pointLight position={[-0.7, 2.3, -4.2]} color="#6f92ff" intensity={12} distance={5} decay={1.4} />
      <Bank open={104} full={1} empty={BACK} skip={["VB", "VC"]} near={0.06} vaultLight={0.6} /><Outside />
      <mesh geometry={box()} position={[VC[0], S13Y - 0.02, zc]} scale={[3.5, 0.04, 0.34]} material={Mt("s1shelf", () => std("#8d96ac", 0.62, 0.3))} castShadow receiveShadow layers={NOINK} />
      <Bundles list={row(S13Y, zc, others, 5)} /><Bundles list={row(S13Y - 0.42, zc, [cx, ...others], 7)} /><Stack matrix={M} n={5} />
      <Man s={HERO_NIGHT} a={a} hands={hands} ground={FY} />
      {ok > 0 ? <Halo p={[cx + 0.12, S13Y + 0.18, zc - 0.1]} s={0.24 * S(clamp01((f - W.time + 3) / 16) * Math.PI)} c="#fff2c0" k={0.6} /> : null}</>);
  }, { dof: { blur: 1.2, focus: [VC[0], S13Y + 0.1, -7.55] } });

// ================================================================ s14: he sweeps the hall, very carefully, with the wide mop; behind him the vault shines, full
const s14 = sh("14-sweep", CUT.s14, CUT.s15, "night", move(CUT.s14, CUT.s15, [-0.75, 1.15, 2.35], [-0.68, 1.15, 2.15], [0.12, 0.78, -1.4], [0.12, 0.8, -1.4], 50, 50),
  ({ f }) => {
    const p = ((f - CUT.s14) / 26) * Math.PI * 2, s = S(p), adv = 0.3 * u01(f, CUT.s14, CUT.s15), hx = -0.12 + 0.34 * s, a: Act = { pose: liveOn({ ...STAND, pelvis: [8, 9 * s, 0], spine: [15, 9 * s, -3 * s], neck: [4, 0, 0], head: [6, -6 * s, 0], hipL: [-12 - 6 * s, 0, 7], knL: 16, hipR: [4 + 6 * s, 0, -7], knR: 14, ground: true }, f, 0.4), t: tt(f), position: [0.12, 0, -1.05 + adv], rotationY: -6, look: [6 * s, -9], ...exprs(f, [[0, "determined"], [CUT.s14 + 20, "relieved"]]) };
    const head: V3 = [hx, 0.004, -0.33 + adv], top = toW(a, [0.1 - 0.05 * s, 1.18, 0.27]), up: V3 = [top[0] - head[0], top[1] - head[1], top[2] - head[2]];
    return (<><BankLight f={f} target={[0, 0.8, -0.8]} size={3.6} vault={1} /><Bank open={104} full={1} skip={["F"]} near={0.06} /><Man s={HERO_NIGHT} a={a} hands={mopHands(a, head, up, 0.92, 1.22, 1)} /><Mop matrix={mopM(head, up, [1, 0, 0.1])} tilt={-0.2} flop={-0.3 * Math.cos(p) * 0.3} />
      <Dust t={(((f - CUT.s14) % 13) + 13) % 13 / 30} at={[hx + 0.3 * Math.sign(Math.cos(p)), 0, -0.3 + adv]} k={0.42} n={6} /></>);
  }, { dof: { blur: 1.2, focus: [0.1, 1.2, -0.9] } });
export const shots_vault = (): Shot[] => [s1, s12a, s12b, s13, s14];
void slots; void hnd;
