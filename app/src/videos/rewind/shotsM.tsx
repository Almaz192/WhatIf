// What If 14: shots of the video chat: 8 (the thumb goes down on the button and stays), 25 (he presses it on purpose).
import React from "react";
import * as THREE from "three";
import { HandC } from "../../world/usb/handC";
import { LivingSet } from "../../world/rewind/b-living";
import { ring as ringG, taper } from "../../cast/toon";
import { Toon } from "../../world/vault/props";
import { RewButton } from "../../world/rewind/button";
import { holdPuck } from "../../world/rewind/m-press";
import { House, PartyYard } from "../../world/rewind/b-party";
import { Supercar } from "../../world/ten/showroom";
import { Act, CUT, FH, P, STAND, Shot, V3, W, exprs, lerp, liveOn, move, mtx, sh, ss, tt } from "./act";
import { HERO, HERO_PARTY } from "./cast";

/** a hand with the button, both placed by the BUTTON: its centre at `pos`, its face turned by yaw / pitch / roll from +z */
export const HandButton: React.FC<{ pos: V3; yaw?: number; pitch?: number; roll?: number; lift?: number; press?: number; ring?: number; glow?: number; skin?: string; sleeve?: string; s?: number }> = ({ pos, yaw = 0, pitch = 0, roll = 0, lift = 0, press = 0, ring = 0, glow = 1, skin = HERO.skin, sleeve = HERO.hoodie, s = 1.2 }) => {
  const { puck, pose } = holdPuck({ s, lift, press }), want = mtx(pos, [pitch, yaw, roll]), m = want.clone().multiply(puck.clone().invert());
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), w = new THREE.Vector3().setFromMatrixPosition(m); m.extractBasis(X, Y, Z); X.normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), X), arm = (d: number) => new THREE.Matrix4().compose(w.clone().addScaledVector(X, -d), q, new THREE.Vector3(1, 1, 1));
  return (<><HandC matrix={m} pose={pose} skin={skin} side={-1} res={0.0012} gain={1} tint={0.28} /><RewButton matrix={want} press={press} ring={ring} glow={glow} />
    <Toon geo={taper(0.05, 0.066, 0.5, 0.04, 3)} color={sleeve} matrix={arm(0.055)} seed={12} /><Toon geo={ringG(0.052, 0.048, 0.034, 0.012, 0.03, 5)} color={sleeve} matrix={arm(0.03)} seed={13} /></>);
};

// ================================================================ s8: the thumb goes down and does not let go; the light runs round the rim
const B8: V3 = [-0.15, 1.31, 0.72];
const s8 = sh("s8", "interior", move(CUT.s8, CUT.s9, [B8[0] - 0.03, B8[1] + 0.02, B8[2] + 0.42], [B8[0] - 0.02, B8[1] + 0.015, B8[2] + 0.37], [B8[0] + 0.012, B8[1] - 0.012, B8[2]], [B8[0] + 0.012, B8[1] - 0.012, B8[2]], 38),
  ({ f }) => { const dn = ss(W.hold - 3, W.hold + 5, f), press = ss(W.hold + 2, W.hold + 6, f), run = ss(W.hold + 5, CUT.s9 + 6, f), shake = press * 0.0012 * Math.sin(f * 1.9);
    return (<><LivingSet /><HandButton pos={[B8[0] + shake, B8[1], B8[2]]} yaw={-0.12} pitch={-0.1} roll={0.1} lift={1 - dn} press={press} ring={lerp(0, 1, run)} glow={lerp(0.85, 1.35, press)} /></>); }, { dof: { blur: 13, focus: B8 }, bloom: 0.6 });

/** the same grip as an FH for a whole person (P hands={[...]}) */
export const pressHand = (want: THREE.Matrix4, o: { s?: number; lift?: number; press?: number; pole?: V3 } = {}): FH => {
  const { puck, pose } = holdPuck(o), m = want.clone().multiply(puck.clone().invert()), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), w = new THREE.Vector3().setFromMatrixPosition(m); m.extractBasis(X, Y, Z); X.normalize(); Y.normalize();
  return { side: -1, wrist: w.toArray() as V3, dir: X.toArray() as V3, palm: Y.toArray() as V3, pose, s: o.s ?? 1.2, pole: o.pole ?? [-0.9, -0.5, -0.2] };
};
// ================================================================ s25: he decides: the thumb goes down on purpose
const A25: V3 = [0, 0, -0.6];
const s25 = sh("s25", "golden", move(CUT.s25, CUT.s26, [0, 1.44, 1.06], [0, 1.44, 0.9], [0, 1.33, -0.6], [0, 1.33, -0.6], 44),
  ({ f }) => { const up = ss(CUT.s25 - 4, CUT.s25 + 9, f), dn = ss(W.rw25 - 5, W.rw25 + 1, f), press = ss(W.rw25, W.rw25 + 4, f), run = ss(W.rw25 + 4, CUT.s26 + 6, f), B: V3 = [-0.1, lerp(1.1, 1.24, up), A25[2] + 0.42], want = mtx(B, [-0.12, 0.05, 0.12], 1);
    const e = exprs(f, [[0, "sad"], [CUT.s25 + 12, "grim"], [W.rw25 - 4, "determined"]]), lookUp = ss(W.rw25 + 6, W.rw25 + 16, f);
    const a: Act = { pose: liveOn({ ...STAND, spine: [2 + 3 * press, 0, 0], head: [lerp(12, 0, lookUp), 0, 0] }, f, 0.5), t: tt(f), position: A25, rotationY: 0, look: [0, lerp(-10, 0, lookUp)], ...e };
    return (<><PartyYard strands={false} /><House /><Supercar position={[-2.5, 0, -4.4]} yaw={0.5} color="#c4151b" /><P s={HERO_PARTY} a={a} hands={[pressHand(want, { lift: 1 - dn, press, s: 1.2 })]} /><RewButton matrix={want} press={press} ring={run} glow={lerp(0.9, 1.35, press)} /></>); }, { dof: { blur: 5, focus: [0, 1.4, -0.45] }, bloom: 0.5 });

export const shotsM = (): Shot[] => [s8, s25];
