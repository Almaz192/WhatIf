// What If 09 "Bitcoin USB", agent A: the hook on the night sidewalk (s1), the USB macro (s2), everything in his room (s3-s5,
// s8, s9, s10a, s11a) and the ending (s15 + s16, one shot). shotsA() tiles 0-583, 956-1196, 1371-1406, 1911-TOTAL. Hard cuts.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import type { V3 } from "../../engine/camera";
import type { ExprName } from "../../cast/face";
import type { IK, PoseDef, PoseInput } from "../../cast/rig";
import { DIM } from "../../cast/rig";
import { You, YouSpec, youHead, youMats } from "../../cast/You";
import { mixHex } from "../../cast/toon";
import { NOINK } from "../../engine/ink";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { useCamRange } from "../../world/util";
import { NightStreet, WinCtl, HouseRef } from "../../world/sleep/street";
import { starTex } from "../../world/luck/coinA";
import { Phone } from "../../world/ten/phone";
import { UsbStick, USB } from "../../world/usb/usbStick";
import { RoomA, ChairA, SIT, SEAT, DESK } from "../../world/usb/roomA";
import { LaptopA, LAP, PORT, PASS, NoodleCup, Fork, Steam } from "../../world/usb/laptopA";
import { GripFingers } from "../../world/usb/macroHandA";
import { HandC, handPose } from "../../world/usb/handC";
import { HERO_DAY1, HERO_MONTH6, HERO_SEED } from "./cast";
import { SEG, TOTAL, W } from "./timeline";

const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const bez = (a: V3, c: V3, b: V3, u: number): V3 => lerp3(lerp3(a, c, u), lerp3(c, b, u), u);
const Near: React.FC<{ n?: number; far?: number }> = ({ n = 0.04, far = 1200 }) => { useCamRange(n, far); return null; };
/** expressions change only on a closed blink of both eyes */
const exprs = (f: number, keys: [number, ExprName][]): { expr: ExprName; blink?: number } => {
  let e = keys[0][1], blink: number | undefined;
  for (let i = 1; i < keys.length; i++) { if (f >= keys[i][0]) e = keys[i][1]; const d = Math.abs(f - keys[i][0]); if (d < 3) blink = Math.max(blink ?? 0, d <= 1 ? 1 : 0.5); }
  return { expr: e, blink };
};
type Act = { pose: PoseInput; t: number; position: V3; rotationY: number; look?: [number, number, number?]; expr?: ExprName; blink?: number; reachL?: IK; reachR?: IK };
const placed = (s: YouSpec, a: Act) => ({ pose: a.pose, t: a.t, position: a.position, rotationY: a.rotationY, look: a.look, reachL: a.reachL, reachR: a.reachR, spec: s, scale: s.height ?? 1 });
const Hero: React.FC<{ s: YouSpec; a: Act; gain: number; tint: number }> = ({ s, a, gain, tint }) => <You {...placed(s, a)} expr={a.expr} blink={a.blink} seed={HERO_SEED} light={{ gain, tint }} />;
/** a world point -> the person space of an actor (IK goals) */
const toP = (w: V3, a: { position: V3; rotationY: number }): V3 => {
  const r = -a.rotationY * D2R, x = w[0] - a.position[0], z = w[2] - a.position[2];
  return [x * Math.cos(r) + z * Math.sin(r), w[1] - a.position[1], -x * Math.sin(r) + z * Math.cos(r)];
};
const compose = (p: V3 | THREE.Vector3, q: THREE.Quaternion, s = 1) => new THREE.Matrix4().compose(Array.isArray(p) ? new THREE.Vector3(...p) : p, q, new THREE.Vector3(s, s, s));
const quat = (rx: number, ry: number, rz: number, o: THREE.EulerOrder = "YXZ") => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, o));
const handPoint = (s: YouSpec, a: Act, side: 1 | -1, local: V3) => new THREE.Vector3(...local).applyMatrix4(youMats(placed(s, a))[side > 0 ? "haL" : "haR"]);

// ================================================================ s1: the night sidewalk
const US = 1.35;                              // the stick's size in the wide shots
const U0: V3 = [6.28, 0.05 + (USB.d / 2) * US + 0.0004, 2.5];      // on the clean sidewalk, under lamp 0 (bulb at [3.3, 5.35, 4])
const LYING = quat(0, -0.62, 0).multiply(quat(Math.PI / 2, 0, 0));      // the blue front up, the plug toward the lens on the right
const nightWindows: WinCtl = (h: HouseRef, k: number) => {
  const v = Math.sin(h.x * 0.37 + h.z * 1.13 + k * 2.7) * 43758.5453, r = v - Math.floor(v);
  if (k === h.porchK) return r < 0.6 ? 0.9 : 0;
  return r < 0.34 ? [0.85, r < 0.06 ? "#9fb4ff" : "#ffd79a"] : 0;
};
const LAMP_DIR: V3 = [-2.6, 4.4, 2.6];
const Street: React.FC<{ target: V3; shadow?: number; keyI?: number; lit?: number[] }> = ({ target, shadow = 1.6, keyI = 1.5, lit = [0, 1] }) => (
  <>
    {/* the toon key = the streetlamp (the first directional light of the scene); it also throws the shadows near the hero */}
    <LookRig look="night" background={false} sunWorld={LAMP_DIR} target={target} shadowSize={shadow} keyColor="#ffc98c" keyI={keyI} fillI={0.15} />
    <NightStreet windows={nightWindows} litLamps={lit} target={target} shadows={false} cars />
    <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.12} />
  </>
);
/** the lamp's pool on the sidewalk round the stick: a warm cone with a soft edge (the rest of the pavement stays night blue) and a contact shadow */
const LampCone: React.FC = () => {
  const l = React.useMemo(() => {
    const k = new THREE.SpotLight("#ffd09a", 95, 12, 0.15, 0.9, 1.6);
    k.position.set(U0[0] + LAMP_DIR[0], U0[1] + LAMP_DIR[1], U0[2] + LAMP_DIR[2]); k.target.position.set(U0[0], U0[1], U0[2] + 0.02);
    k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.bias = -0.0002; k.shadow.normalBias = 0.002; k.shadow.camera.near = 2; k.shadow.camera.layers.enable(NOINK);
    return k;
  }, []);
  return <><primitive object={l} dispose={null} /><primitive object={l.target} dispose={null} /></>;
};
const GRAB = 11;
const FEET_Y = 0.05;
const H1: V3 = [U0[0] + 0.24, FEET_Y, U0[2] - 0.36];
const CROUCH: PoseDef = {
  root: [0, -0.47, -0.06], pelvis: [50, 0, 0], spine: [46, 0, 0], neck: [-16, 0, 0], head: [-18, 0, 0],
  ikFL: { ankle: [0.17, 0.08, 0.02], pole: [0.5, 0.6, 1.0], yaw: 16 }, ikFR: { ankle: [-0.12, 0.08, -0.12], pole: [-0.4, 0.6, 1.0], yaw: 10 },
  ikL: { hand: [0.24, 0.42, 0.3], pole: [0.7, 0.6, -0.1], rot: [-10, -20, 0] },
};
const CROUCH_UP: PoseDef = { ...CROUCH, pelvis: [10, 0, 0], spine: [8, 0, 0], neck: [2, 0, 0], head: [0, 0, 0], ikL: { hand: [0.22, 0.44, 0.3], pole: [0.7, 0.5, -0.2], rot: [-30, -20, 0] } };
const HOLD_R: V3 = [0.0, -0.125, 0.03];
let AT: V3 | null = null;      // the wrist goal that puts the grip point exactly on the stick (solved once)
const heroHook = (f: number): Act => {
  if (!AT) {
    AT = [U0[0], U0[1] + 0.125, U0[2] - 0.03];
    for (let i = 0; i < 8; i++) { const p: THREE.Vector3 = handPoint(HERO_DAY1, hookAt(GRAB, AT), -1, HOLD_R); AT = [AT[0] + U0[0] - p.x, AT[1] + U0[1] - p.y, AT[2] + U0[2] - p.z]; }
  }
  return hookAt(f, AT);
};
const hookAt = (f: number, grip: V3): Act => {
  const up = ss(GRAB + 2, 62, f);
  const a: Act = { pose: [{ pose: CROUCH }, { pose: CROUCH_UP, w: up }], t: f / 30, position: H1, rotationY: 0, look: [lerp(-4, -16, up), lerp(-6, -3, up)], ...exprs(f, [[0, "neutral"], [64, "curious"], [96, "wonder"]]) };
  const over = toP(add(grip, [0.03, 0.2, 0.0]), a), at = toP(grip, a), held: V3 = [-0.34, 0.84, 0.3];
  const down = ss(0, GRAB, f), lift = ss(GRAB + 2, 64, f);
  const hand = lift > 0 ? bez(at, [at[0] - 0.04, 0.5, at[2] + 0.06], held, lift) : lerp3(over, at, down);
  a.reachR = { hand, pole: [lerp(-0.5, -0.7, lift), 0.5, -0.3], rot: [lerp(-28, -12, lift), lerp(0, 25, lift), 0] };
  return a;
};
const usbHook = (f: number, cam: V3): THREE.Matrix4 => {
  if (f < GRAB) return compose(U0, LYING, US);
  const p = handPoint(HERO_DAY1, heroHook(f), -1, HOLD_R);
  const pos = new THREE.Vector3(...U0).lerp(p, ss(GRAB, GRAB + 5, f));
  // held up: the blue front toward the lens, the plug up, a little tilted
  const d = new THREE.Vector3(...cam).sub(p), yaw = Math.atan2(d.x, d.z);
  const held = quat(0, yaw + 0.25, 0).multiply(quat(0, 0, 1.15)).multiply(quat(Math.PI, 0, 0));
  return compose(pos, LYING.clone().slerp(held, ss(GRAB + 2, 56, f)), US);
};
/** the two gripping fingers ride down with the hand, then stay on the stick */
const gripHook = (f: number): THREE.Matrix4 => {
  const k = 1 - ss(0, GRAB, f);
  return new THREE.Matrix4().makeTranslation(0.03 * k, 0.2 * k, 0).multiply(usbHook(f, C1b.pos));
};
const HEAD1 = youHead(placed(HERO_DAY1, heroHook(90)));
const C1a = { pos: add(U0, [0.015, 0.1, 0.33]), look: add(U0, [0.012, 0.034, 0]) };
const C1b = { pos: [HEAD1.x - 0.18, HEAD1.y + 0.02, HEAD1.z + 1.3] as V3, look: [HEAD1.x - 0.075, HEAD1.y, HEAD1.z] as V3 };
const u1 = (f: number) => ss(GRAB - 1, 74, f);
const s1: Shot = {
  id: "A1-hook", from: 0, to: SEG.s2, look: "night", ink: false, bloom: 0.7,
  cam: [{
    f: 0, fov: (f) => lerp(32, 40, u1(f)),
    pos: (f) => add(bez(C1a.pos, [U0[0] - 0.05, 0.5, U0[2] + 1.0], C1b.pos, u1(f)), [0, 0, (-0.012 * Math.min(f, 12)) / 12 - 0.1 * ss(74, 130, f)]),
    look: (f) => bez(C1a.look, [U0[0] + 0.04, 0.62, U0[2]], C1b.look, u1(f)),
  }],
  dof: { blur: (f) => lerp(26, 20, u1(f)), focus: (f) => { const p = new THREE.Vector3().setFromMatrixPosition(usbHook(f, C1b.pos)); return lerp3([p.x, p.y, p.z], [HEAD1.x, HEAD1.y, HEAD1.z + 0.17], ss(40, 72, f)); } },
  scene: ({ f }) => {
    const g = Math.max(0, 1 - f / 9);
    return (
      <>
        <Near n={0.05} />
        <Street target={[U0[0], 0.5, U0[2] - 0.2]} keyI={0.3} lit={[1]} /><LampCone />
        <Hero s={HERO_DAY1} a={heroHook(f)} gain={0.98} tint={0.42} />
        <UsbStick matrix={usbHook(f, C1b.pos)} dust={0.5} />
        <GripFingers skin={HERO_DAY1.skin} matrix={gripHook(f)} />
        {g > 0 ? <sprite position={add(U0, [0.044, 0.012, 0.03])} scale={[0.045 + 0.03 * g, 0.045 + 0.03 * g, 1]} layers={NOINK} renderOrder={9}><spriteMaterial map={starTex()} color="#fff0d0" transparent opacity={0.95 * g} depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} /></sprite> : null}
      </>
    );
  },
};

// ================================================================ s2: the stick between his fingers, front (dust) and back (the marker)
const P2: V3 = [6.3, 1.2, 2.5];
const macroCam = (f0: number, f1: number, w0: number, w1: number, dy: number) => {
  // a 0.52 m working distance (the lens focuses from 0.3 m); w = the width of the picture at the stick, metres
  const D = 0.52, w = (f: number) => lerp(w0, w1, ss(f0 - 10, f1 + 10, f));
  return { f: f0, pos: add(P2, [0.012, dy + 0.03, D]), look: add(P2, [0.002, dy, 0]), fov: (f: number) => (2 * Math.atan((w(f) * (16 / 9)) / 2 / D)) / D2R };
};
// draft 2: the real hand (handC): his open left palm toward the lens, the stick resting across the fingers, the thumb on top of it
const HK = 0.92, HX = 0.112, HY = 0.034;       // the hand's scale; where the stick's middle lies in hand space (along the fingers, out of the palm)
const PALM = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, HK, 0), new THREE.Vector3(0, 0, HK), new THREE.Vector3(HK, 0, 0)).setPosition(P2[0] + 0.002, P2[1] - HX * HK, P2[2] - HY * HK);
const palmPose = (t: V3, curl: number) => handPose({
  index: [5, 15 + 3 * curl, 20], middle: [1, 13, 18 + 3 * curl], ring: [-3, 14, 20], pinky: [-8, 17, 24],
  thumb: [HX + t[1] / HK, HY + (t[2] + 0.0085) / HK, -t[0] / HK],
});
const MacroSet: React.FC<{ stick: THREE.Quaternion; pos: V3; thumb: V3; tilt: number; wipe: number }> = ({ stick, pos, thumb, tilt, wipe }) => (
  <>
    <Near n={0.1} />
    <Street target={P2} shadow={0.35} />
    {/* a soft lamp close to the lens side so the label / the dust read clearly */}
    <pointLight position={add(P2, [-0.35, 0.4, 0.55])} color="#fff0dc" intensity={1.15} distance={2} decay={1.6} />
    <UsbStick matrix={compose(add(P2, pos), stick)} wipe={wipe} />
    <HandC matrix={PALM} side={1} skin={HERO_DAY1.skin} gain={0.96} tint={0.4} res={0.0012} line={0.6} pose={palmPose(thumb, tilt)} />
  </>
);
const S2B = 208, WIPE: [number, number] = [134, 156], TURN = W.back;
const s2a: Shot = {
  id: "A2a-front", from: SEG.s2, to: S2B, look: "night", ink: false, bloom: 0.5,
  cam: [macroCam(SEG.s2, S2B, 0.088, 0.08, -0.004)],
  dof: { blur: 60, focus: P2 },
  scene: ({ f }) => {
    const w = ss(WIPE[0], WIPE[1], f), on = ss(WIPE[0] - 10, WIPE[0], f) * (1 - ss(WIPE[1] + 1, WIPE[1] + 12, f)), turn = ss(TURN, S2B + 6, f);
    const rest: V3 = [-0.024, -0.0085, 0.0052], wipe: V3 = [lerp(-0.021, 0.019, w), 0.001, 0.0055];
    // the front faces the lens (turned over about x), gently rocking in the light; at "back" it starts to roll over
    return <MacroSet stick={quat(0.1 * Math.sin((f - 113) / 11), 0.12 * Math.sin((f - 120) / 15), 0.03).multiply(quat(Math.PI - 2.2 * turn, 0, 0))} pos={[0, 0.006 * Math.sin(Math.PI * turn), 0.004 * turn]}
      thumb={add(lerp3(rest, wipe, on), [0, -0.016 * turn, 0.01 * turn])} tilt={lerp(-0.55, -0.35, on)} wipe={w} />;
  },
};
const s2b: Shot = {
  id: "A2b-back", from: S2B, to: SEG.s3, look: "night", ink: false, bloom: 0.4,
  cam: [macroCam(S2B, SEG.s3, 0.066, 0.057, -0.003)],
  dof: { blur: 60, focus: P2 },
  scene: ({ f }) => {
    const turn = 1 - ss(200, 221, f);
    return <MacroSet stick={quat(0.05 * Math.sin((f - 208) / 14), 0.07 * Math.sin((f - 215) / 17), 0.015).multiply(quat(1.15 * turn, 0, 0))} pos={[0, 0, 0]} thumb={[-0.0302, -0.0155 - 0.012 * turn, 0.0052 + 0.004 * turn]} tilt={-0.75} wipe={1} />;
  },
};

// ================================================================ his room
const LAPPOS: V3 = [0.45, DESK.top, -0.75];
const FACE_KEY: V3 = [-0.5, 0.7, 1.0];        // the room light on him in the quiet evening shots
const seated = (lean: number, o: Partial<PoseDef> = {}): PoseDef => ({
  root: [0, SEAT + 0.13 - DIM.pelvisY, 0], pelvis: [-4, 0, 0], spine: [lean, 0, 0], neck: [4, 0, 0], head: [2, 0, 0],
  ikFL: { ankle: [0.14, 0.08, 0.36], pole: [0.2, 0.6, 1.2], yaw: 6 }, ikFR: { ankle: [-0.14, 0.08, 0.34], pole: [-0.2, 0.6, 1.2], yaw: 6 }, ...o,
});
/** draft 2: nobody sits like a statue: slow breathing, a sway of the trunk and the head (degrees; different periods, always smooth) */
const live = (p: PoseDef, f: number, k = 1): PoseDef => {
  const q = (v: V3 | undefined, d: V3): V3 => add(v ?? [0, 0, 0], [d[0] * k, d[1] * k, d[2] * k]);
  return { ...p, spine: q(p.spine as V3, [1.5 * Math.sin(f / 13), 2.2 * Math.sin(f / 23 + 1), 1.2 * Math.sin(f / 29)]), neck: q(p.neck as V3, [1.2 * Math.sin(f / 17 + 2), 1.5 * Math.sin(f / 21), 0]), head: q(p.head as V3, [1.2 * Math.sin(f / 19), 1.5 * Math.sin(f / 26 + 2), 2.2 * Math.sin(f / 24 + 0.5)]) };
};
const U3 = 1.6;                               // the stick in the port shots: a little bigger, so its label reads next to the password box
// plugged into the side at his left hand: the label up, readable from his seat
const PLUGGED = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)));
const stickAt = (out: number): V3 => [LAPPOS[0] + LAP.w / 2 + 0.004 + (USB.w / 2) * U3 + out, LAPPOS[1] + PORT.y, LAPPOS[2] - PORT.z];
const PLUG = { a: 316, b: 333, off: 337, boot: 338 };
const heroPlug = (f: number): Act => {
  const a: Act = { pose: seated(14), t: f / 30, position: SIT, rotationY: 0, look: [10, -20], expr: "curious" };
  const s = stickAt(0.05 * (1 - ss(PLUG.a, PLUG.b, f))), off = ss(PLUG.off, PLUG.off + 14, f);
  const w: V3 = [s[0] + 0.105 + 0.1 * off, s[1] + 0.062 + 0.1 * off, s[2] - 0.055 - 0.12 * off];
  a.reachL = { hand: toP(w, a), pole: [1.2, 0.5, 0.1], rot: [-20, 0, -58] };
  a.reachR = { hand: toP([0.3, DESK.top + 0.06, -0.93], a), pole: [-0.7, 0.4, -0.3], rot: [-70, 0, 0] };
  return a;
};
const NIGHT_IN = { look: "night" as const, ink: false, bloom: 0.5 };
const S3B = 361, S3C = 420;
const s3a: Shot = {
  id: "A3a-plug", from: SEG.s3, to: S3B, ...NIGHT_IN,
  cam: [{ f: SEG.s3, pos: (f) => lerp3([0.71, 1.12, -1.2], [0.73, 1.12, -1.22], ss(SEG.s3 - 6, S3B + 6, f)), look: (f) => lerp3([0.66, 0.79, -0.77], [0.61, 0.81, -0.74], ss(SEG.s3 + 12, S3B, f)), fov: 38 }],
  dof: { blur: 18, focus: stickAt(0) },
  scene: ({ f }) => (
    <>
      <Near />
      <RoomA front light={{ key: [0.5, 0.9, -0.5], keyColor: "#ffdcae", keyI: 0.7 }} target={[0.6, 0.8, -0.8]} shadowSize={1.2} lamp={0.8} fill={0.6} />
      <pointLight position={[0.9, 1.35, -0.95]} color="#ffdcae" intensity={0.9} distance={2.4} decay={1.5} />
      <LaptopA position={LAPPOS} screen={{ mode: f < PLUG.boot ? "off" : "wake", k: ss(PLUG.boot, PLUG.boot + 10, f) }} glowI={0.5 * ss(PLUG.boot, PLUG.boot + 10, f)} />
      <UsbStick matrix={compose(stickAt(0.05 * (1 - ss(PLUG.a, PLUG.b, f))), PLUGGED, U3)} dust={0.35} />
      <Hero s={HERO_DAY1} a={heroPlug(f)} gain={0.9} tint={0.3} />
      <ChairA />
    </>
  ),
};
const TYPE0 = 385, TYPE_D = 4;                // K 7 # W ? 9 X: one key every 4 frames
const typedAt = (f: number) => Math.min(PASS.length, Math.max(0, Math.floor((f - TYPE0) / TYPE_D) + 1));
const heroType = (f: number): Act => {
  const a: Act = { pose: seated(10), t: f / 30, position: SIT, rotationY: 0, look: [0, -18], expr: "tense" };
  const ph = (f - TYPE0) / TYPE_D, on = f >= TYPE0 - 3 && ph < PASS.length ? 1 : 0, i = Math.max(0, Math.min(6, Math.floor(ph + 0.5)));
  const tap = on ? 0.016 * Math.abs(Math.sin(Math.PI * ph)) : 0.012;
  const x = [0.36, 0.44, 0.33, 0.42, 0.37, 0.45, 0.36][i];
  a.reachR = { hand: toP([x, DESK.top + 0.085 + tap, -0.86], a), pole: [-0.8, 0.5, -0.4], rot: [-62, 0, 0] };
  a.reachL = { hand: [0.2, 0.62, 0.22], pole: [0.8, 0.3, -0.5], rot: [-60, 0, 0] };
  return a;
};
const s3b: Shot = {
  id: "A3b-password", from: S3B, to: S3C, ...NIGHT_IN,
  cam: [{ f: S3B, pos: (f) => lerp3([0.79, 1.13, -1.3], [0.77, 1.1, -1.24], ss(S3B - 6, S3C + 6, f)), look: [0.515, 0.83, -0.69], fov: 47 }],
  dof: { blur: 8, focus: [0.55, 0.8, -0.7] },
  scene: ({ f }) => (
    <>
      <Near />
      <RoomA front light={{ key: [0.3, 1.0, -0.6], keyColor: "#ffe2bc", keyI: 0.7 }} target={[0.6, 0.8, -0.8]} shadowSize={1.2} lamp={0.8} fill={0.6} />
      <pointLight position={[0.85, 1.3, -0.95]} color="#ffe2bc" intensity={0.9} distance={2.2} decay={1.5} />
      <LaptopA position={LAPPOS} screen={{ mode: "password", typed: typedAt(f), caret: true }} glowI={0.45} />
      <UsbStick matrix={compose(stickAt(0), PLUGGED, U3)} dust={0.2} />
      <Hero s={HERO_DAY1} a={heroType(f)} gain={0.9} tint={0.3} />
    </>
  ),
};
// the screen's middle and normal in the world (the lid leans back by open - 90 deg)
const TILT = (LAP.open - 90) * D2R;
const SCR: V3 = [LAPPOS[0], LAPPOS[1] + LAP.base + (LAP.d / 2 + 0.003) * Math.cos(TILT), LAPPOS[2] + LAP.d / 2 - 0.004 + (LAP.d / 2) * Math.sin(TILT)];
const scrCam = (d: number): V3 => [SCR[0] + 0.02, SCR[1] + d * Math.sin(TILT), SCR[2] - d * Math.cos(TILT)];
const s3c: Shot = {
  id: "A3c-coins", from: S3C, to: SEG.s4, look: "night", ink: false, bloom: 0.75,
  cam: [{ f: S3C, pos: (f) => scrCam(lerp(0.86, 0.72, ss(S3C - 14, SEG.s4 + 12, f))), look: add(SCR, [0, -0.02, 0]), fov: 43 }],
  dof: { blur: 14, focus: SCR },
  scene: ({ f }) => {
    const k = ss(S3C - 1, S3C + 10, f);
    return (
      <>
        <Near />
        <RoomA front light={{ key: [0.2, 1.0, -0.6], keyColor: "#ffd27a", keyI: 0.35 }} target={SCR} shadowSize={1.2} lamp={0.45} fill={0.35} env={0.08} />
        <pointLight position={[0.45, 0.98, -0.95]} color="#ffc24a" intensity={1.5 * k} distance={2.6} decay={1.4} />
        <LaptopA position={LAPPOS} screen={{ mode: "coin", k, spin: 0.55 * Math.sin((f - S3C) / 13) }} glow="#ffc24a" glowI={0.7 * k} />
        <UsbStick matrix={compose(stickAt(0), PLUGGED, U3)} dust={0.2} />
      </>
    );
  },
};

// ---------------------------------------------------------------- s4: "Over a hundred million dollars" - his face in the gold light
const GOLD_L = { key: [-0.12, -0.18, 1] as V3, keyColor: "#ffc65a", keyI: 0.5 };
const headHold = (s: 1 | -1): IK => ({ hand: [s * 0.262, 1.235, 0.04], pole: [s * 0.95, 0.9, 0.1], rot: [0, 0, s * 10] });
const restHand = (s: 1 | -1, a: { position: V3; rotationY: number }): IK => ({ hand: toP([SIT[0] + s * 0.19, DESK.top + 0.035, -0.98], a), pole: [s * 0.7, 0.4, -0.4], rot: [-80, 0, s * 14] });
const mixIK = (a: IK, b: IK, u: number): IK => ({ hand: lerp3(a.hand, b.hand, u), pole: lerp3(a.pole!, b.pole!, u), rot: lerp3(a.rot!, b.rot!, u) });
const ROLL = (f: number) => ss(W.million - 4, W.million + 28, f);
const heroRich = (f: number): Act => {
  const up = ss(SEG.s4 + 10, SEG.s4 + 24, f), r = ROLL(f);
  const a: Act = { pose: live(seated(lerp(12, -4, Math.max(up * 0.5, r))), f, 1.2), t: f / 30, position: [SIT[0], 0, SIT[2] - 0.36 * r], rotationY: 0, look: [0, lerp(-8, 1, r)], ...exprs(f, [[0, "shock"], [SEG.s4 + 7, "gasp"]]) };
  a.reachL = mixIK(restHand(1, a), headHold(1), up); a.reachR = mixIK(restHand(-1, a), headHold(-1), up);
  const out = 0.1 * Math.sin(Math.PI * up);      // the hands travel outside the face and the ears
  a.reachL.hand = add(a.reachL.hand, [out, 0, 0]); a.reachR.hand = add(a.reachR.hand, [-out, 0, 0]);
  return a;
};
const s4: Shot = {
  id: "A4-rich", from: SEG.s4, to: SEG.s5, look: "night", ink: false, bloom: 0.6,
  cam: [{ f: SEG.s4, pos: (f) => lerp3([0.12, 1.2, 0.5], [0.16, 1.22, 0.3], ss(SEG.s4 - 6, SEG.s5 + 6, f)), look: (f) => lerp3([0.44, 1.2, -1.2], [0.44, 1.21, -1.5], ss(SEG.s4, SEG.s5, f)), fov: 34 }],
  dof: { blur: 12, focus: (f) => [SIT[0], 1.25, heroRich(f).position[2] + 0.15] },
  scene: ({ f }) => (
    <>
      <Near />
      <RoomA light={GOLD_L} lamp={0.4} fill={0.3} env={0.07} />
      <pointLight position={[0.45, 1.0, -0.95]} color="#ffbe46" intensity={2.6} distance={3.2} decay={1.3} />
      <LaptopA position={LAPPOS} screen={{ mode: "coin", spin: 0 }} glow="#ffc24a" glowI={0.5} />
      <Hero s={HERO_DAY1} a={heroRich(f)} gain={1.18} tint={0.6} />
      <ChairA z={heroRich(f).position[2]} recline={0.08 + 0.1 * ROLL(f)} />
    </>
  ),
};

// ---------------------------------------------------------------- s5: the stick in his hand, a glance at the dark window, a sly smile
const S5 = { turn: SEG.s5 + 14, back: SEG.s5 + 31, smile: SEG.s5 + 37 };
const USB_HOLD: V3 = [0.0, -0.125, 0.032];
const heroSly = (f: number): Act => {
  const g = ss(S5.turn, S5.turn + 9, f) * (1 - ss(S5.back, S5.back + 9, f));
  const a: Act = { pose: live(seated(lerp(9, 2, ss(S5.back, S5.back + 14, f))), f, 1.1), t: f / 30, position: [SIT[0], 0, SIT[2] - 0.2], rotationY: -8, look: [lerp(lerp(-10, 14, ss(S5.back, S5.back + 10, f)), -62, g), lerp(-14, 4, g)], ...exprs(f, [[0, "worried"], [S5.turn + 4, "wary"], [S5.smile, "smile"]]) };
  const lift = ss(SEG.s5 - 4, SEG.s5 + 14, f), wag = ss(S5.smile, S5.smile + 6, f) * Math.sin((f - S5.smile) / 3.2);   // brings it up to his eyes; a pleased little wag
  a.reachR = { hand: [-0.2 + 0.018 * wag, lerp(0.88, 1.0, lift) + 0.012 * wag, lerp(0.32, 0.36, lift)], pole: [-0.8, 0.4, -0.2], rot: [-30, 20 + 5 * wag, 0] };
  a.reachL = { hand: [0.25, 0.7, 0.34], pole: [0.95, 0.75, -0.1], rot: [-78, 0, 0] };
  return a;
};
/** the stick between the thumb and the palm of a hand, its wide side toward the point `cam` */
const heldStick = (s: YouSpec, a: Act, cam: V3, roll: number, back = false, k = US, side: 1 | -1 = -1, hold: V3 = USB_HOLD) => {
  const p = handPoint(s, a, side, hold), d = new THREE.Vector3(...cam).sub(p), yaw = Math.atan2(d.x, d.z), pitch = -Math.atan2(d.y, Math.hypot(d.x, d.z));
  const q = quat(pitch, yaw, 0).multiply(quat(0, 0, roll)); if (!back) q.multiply(quat(Math.PI, 0, 0));
  return compose(p, q, k);
};
const s5: Shot = {
  id: "A5-sly", from: SEG.s5, to: SEG.s6, ...NIGHT_IN,
  cam: [{ f: SEG.s5, pos: (f) => lerp3([0.62, 1.3, 0.12], [0.58, 1.3, -0.04], ss(SEG.s5 - 8, SEG.s6 + 8, f)), look: [0.38, 1.17, -1.5], fov: 40 }],
  dof: { blur: 9, focus: [0.43, 1.25, -1.4] },
  scene: ({ f, cam }) => {
    const a = heroSly(f);
    return (
      <>
        <Near />
        <RoomA light={{ key: [0.35, 0.25, 1], keyColor: "#ffd9a0", keyI: 0.5 }} lamp={0.7} fill={0.45} />
        <pointLight position={[0.5, 1.1, -0.8]} color="#ffce7a" intensity={1.3} distance={3} decay={1.4} />
        <LaptopA position={LAPPOS} screen={{ mode: "coin", spin: 0 }} glow="#ffc24a" glowI={0.35} />
        <Hero s={HERO_DAY1} a={a} gain={0.95} tint={0.42} />
        <ChairA z={a.position[2]} recline={0.05} />
        <UsbStick matrix={heldStick(HERO_DAY1, a, cam.pos, 1.2)} dust={0.2} />
      </>
    );
  },
};

// ================================================================ s8: no shopping: instant noodles; the phone: MOM
const S8B = 1003;
const CUP: V3 = [0.56, DESK.top, -0.9];
const FORK_LOCAL: V3 = [0.0, -0.075, 0.035];
const BITE = { dip: 956, lift: [962, 979] as [number, number], mouth: 986, down: [990, 1002] as [number, number] };
const biteU = (f: number) => ss(BITE.lift[0], BITE.lift[1], f) * (1 - ss(BITE.down[0], BITE.down[1], f));
const heroNoodles = (f: number): Act => {
  const u = biteU(f);
  const a: Act = { pose: live(seated(17 + 3 * biteU(f)), f, 0.8), t: f / 30, position: SIT, rotationY: 0, look: [0, lerp(-13, -6, u)], ...exprs(f, [[0, "tired"], [BITE.lift[1] + 1, "munch"], [BITE.down[0] + 1, "deadpan"]]) };
  a.reachL = { hand: toP(add(CUP, [0.085, 0.105, -0.055]), a), pole: [0.8, 0.5, -0.4], rot: [-55, 0, -60] };
  const dip = toP(add(CUP, [-0.09, 0.2, -0.06]), a), mouth: V3 = [-0.215, 1.03, 0.36];
  a.reachR = { hand: bez(dip, [dip[0] - 0.22, (dip[1] + mouth[1]) / 2, dip[2] + 0.02], mouth, u), pole: [-0.9, 0.5, -0.2], rot: [-50, 0, 0] };
  return a;
};
/** the fork: from the hand toward a point (the cup, then the mouth) */
const forkM = (f: number, a: Act) => {
  const p = handPoint(HERO_DAY1, a, -1, FORK_LOCAL);
  const mouth = new THREE.Vector3(0, DIM.headC - 0.12, 0.2).applyMatrix4(youMats(placed(HERO_DAY1, a)).head);
  const to = new THREE.Vector3(CUP[0], CUP[1] + 0.1, CUP[2]).lerp(mouth, biteU(f)).sub(p).normalize();
  const x = new THREE.Vector3(0, 0, 1).cross(to).normalize(), z = new THREE.Vector3().crossVectors(x, to);
  return new THREE.Matrix4().makeBasis(x, to, z).setPosition(p);
};
const EVENING = { key: FACE_KEY, keyColor: "#ffd3a0", keyI: 0.6 };
const s8a: Shot = {
  id: "A8a-noodles", from: SEG.s8, to: S8B, ...NIGHT_IN,
  cam: [{ f: SEG.s8, pos: (f) => lerp3([0.26, 1.3, 0.42], [0.3, 1.29, 0.28], ss(SEG.s8 - 8, S8B + 8, f)), look: [0.47, 1.04, -1.15], fov: 38 }],
  dof: { blur: 9, focus: [0.46, 1.1, -1.05] },
  scene: ({ f }) => {
    const a = heroNoodles(f);
    return (
      <>
        <Near />
        <RoomA light={EVENING} lamp={1} clockH={9} clockM={5} />
        <pointLight position={[0.1, 1.5, -0.3]} color="#ffdcae" intensity={1.3} distance={3} decay={1.4} />
        <Hero s={HERO_DAY1} a={a} gain={0.92} tint={0.3} />
        <ChairA />
        <NoodleCup p={CUP} s={1.3} /><Steam p={add(CUP, [0, 0.16, 0])} t={f / 30} />
        <Fork matrix={forkM(f, a)} load={f < BITE.mouth ? 1 : 1 - ss(BITE.mouth, BITE.mouth + 3, f)} />
      </>
    );
  },
};
const PH: V3 = [0.38, DESK.top, -0.83];
const FLIP: [number, number] = [W.mom - 5, W.mom + 8];
const phoneM = (f: number) => {
  const u = ss(FLIP[0], FLIP[1], f), y = 0.006 + 0.075 * Math.sin(Math.PI * u);
  const buzz = u <= 0 ? 0.005 * Math.sin(f * 1.1) * (((f - SEG.s8) % 24) < 12 ? 1 : 0) : 0;
  return compose(add(PH, [0, y, 0]), quat(0, 0.08 + buzz, 0).multiply(quat(-Math.PI / 2, 0, 0)).multiply(quat(0, Math.PI * u, 0)), 1.12);
};
const heroMom = (f: number): Act => {
  const go = ss(FLIP[0] - 12, FLIP[0] - 1, f), u = ss(FLIP[0], FLIP[1], f), away = ss(FLIP[1] - 2, FLIP[1] + 8, f);
  const a: Act = { pose: live(seated(15), f, 0.8), t: f / 30, position: SIT, rotationY: 0, look: [lerp(-2, 12, away), lerp(-16, -4, away)], ...exprs(f, [[0, "shock"], [1022, "worried"], [FLIP[1] + 2, "forced"]]) };
  const rest = toP([0.2, DESK.top + 0.04, -0.98], a), on = toP(add(PH, [-0.045, 0.048 + 0.075 * Math.sin(Math.PI * u), -0.075]), a);
  a.reachR = { hand: lerp3(rest, on, go), pole: [-0.9, 0.6, -0.2], rot: [-72, 0, -20 * go] };
  a.reachL = { hand: toP(add(CUP, [0.145, 0.105, -0.055]), a), pole: [0.8, 0.5, -0.4], rot: [-55, 0, -60] };
  return a;
};
const s8b: Shot = {
  id: "A8b-mom", from: S8B, to: SEG.s9, ...NIGHT_IN,
  cam: [{ f: S8B, pos: (f) => bez([0.39, 1.15, -0.54], [0.35, 1.42, -0.1], [0.3, 1.5, 0.34], ss(S8B + 13, S8B + 40, f)), look: (f) => bez([0.385, 0.745, -0.845], [0.4, 0.86, -0.9], [0.43, 0.98, -1.0], ss(S8B + 13, S8B + 40, f)), fov: 40 }],
  dof: { blur: 8, focus: (f) => lerp3([0.4, 0.75, -0.83], [0.45, 1.15, -1.1], ss(S8B + 16, S8B + 38, f)) },
  scene: ({ f }) => (
    <>
      <Near />
      <RoomA light={EVENING} lamp={1} clockH={9} clockM={12} />
      <pointLight position={[0.1, 1.5, -0.3]} color="#ffdcae" intensity={1.2} distance={3} decay={1.4} />
      <Hero s={HERO_DAY1} a={heroMom(f)} gain={0.92} tint={0.3} />
      <ChairA />
      <NoodleCup p={add(CUP, [0.06, 0, 0])} s={1.3} /><Steam p={add(CUP, [0.06, 0.16, 0])} t={f / 30} />
      <Phone matrix={phoneM(f)} ui={{ screen: "call", pulse: ((f - S8B) % 30) / 30, bright: 1.1 }} frame={f} />
    </>
  ),
};

// ================================================================ s9, s10a, s11a: month 6, a sunny day
const DAY = { look: "interior" as const, ink: false, bloom: 0.45 };
const SUN_L = { key: [-0.75, 0.75, 0.75] as V3, keyColor: "#fff0d2", keyI: 1.1 };
const SITB: V3 = [SIT[0], 0, SIT[2] - 0.16];
/** leaned back in the chair, the feet on the floor under the desk */
const RELAX: PoseDef = {
  root: [0, SEAT + 0.13 - DIM.pelvisY, 0], pelvis: [-20, 0, 0], spine: [-6, 0, 0], neck: [8, 0, 0], head: [7, 0, 0],
  ikFL: { ankle: [0.13, 0.08, 0.5], pole: [0.25, 0.7, 1.4], yaw: 8 }, ikFR: { ankle: [-0.13, 0.08, 0.46], pole: [-0.25, 0.7, 1.4], yaw: 8 },
};
const ROCK = (f: number) => 2.6 * Math.sin((f - SEG.s9) / 11);      // he rocks on the back legs of the chair (degrees)
const behind = (s: 1 | -1): IK => ({ space: "chest", hand: [s * 0.215, 0.535, -0.185], pole: [s * 0.95, 0.5, 0.05], rot: [0, 0, s * 35] });
const PHONE_AT: V3 = [-0.15, 0.98, 0.22];
const heroRelax = (f: number): Act => {
  const take = ss(SEG.s10, SEG.s10 + 16, f), breath = Math.sin((f - SEG.s9) / 17);
  const a: Act = { pose: live({ ...RELAX, pelvis: add(RELAX.pelvis as V3, [-ROCK(f), 0, 0]) }, f, 0.9), t: f / 30, position: SITB, rotationY: 0, look: [lerp(-4, -10, take), lerp(2 + 1.5 * breath, -12, take)], ...exprs(f, [[0, "smile"], [SEG.s9 + 14, "relieved"], [SEG.s9 + 58, "smile"], [SEG.s10 + 22, "neutral"], [SEG.s10 + 42, "smile"]]) };
  a.reachL = behind(1);
  if (f < SEG.s10) a.reachR = behind(-1);
  else a.reachR = { hand: add(lerp3([-0.2, 0.86, 0.22], PHONE_AT, take), [0, 0.008 * Math.sin(f / 5) * take, 0]), pole: [-0.9, 0.5, -0.1], rot: [-35, 25, 0] };
  return a;
};
/** the phone in the right hand, the screen toward his face */
const phoneHeld = (a: Act) => {
  const s = HERO_MONTH6, p = handPoint(s, a, -1, [0.0, -0.1, 0.04]), h = youHead(placed(s, a));
  const z = h.clone().sub(p).normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(p.addScaledVector(z, 0.012).addScaledVector(y, 0.02));
};
const DayRoom: React.FC = () => (
  <>
    <Near />
    <RoomA day={1} light={SUN_L} lamp={0} fill={1.15} env={0.5} clockH={11} clockM={15} />
  </>
);
const s9: Shot = {
  id: "A9-safe", from: SEG.s9, to: SEG.s10, ...DAY,
  cam: [{ f: SEG.s9, pos: (f) => lerp3([0.12, 1.5, 0.75], [0.18, 1.46, 0.5], ss(SEG.s9 - 8, SEG.s10 + 8, f)), look: [0.42, 1.2, -1.5], fov: 42 }],
  dof: { blur: 5, focus: [0.45, 1.25, -1.5] },
  scene: ({ f }) => <><DayRoom /><Hero s={HERO_MONTH6} a={heroRelax(f)} gain={1.0} tint={0.22} /><ChairA z={SITB[2]} recline={0.42 + ROCK(f) * D2R} /></>,
};
const S10B = 1196;
const s10a: Shot = {
  id: "A10a-scroll", from: SEG.s10, to: S10B, ...DAY,
  cam: [{ f: SEG.s10, pos: (f) => lerp3([1.0, 1.42, -0.05], [0.94, 1.4, -0.2], ss(SEG.s10 - 8, S10B + 8, f)), look: [0.44, 1.18, -1.5], fov: 39 }],
  dof: { blur: 6, focus: [0.45, 1.25, -1.5] },
  scene: ({ f }) => { const a = heroRelax(f); return <><DayRoom /><Hero s={HERO_MONTH6} a={a} gain={1.0} tint={0.22} /><ChairA z={SITB[2]} recline={0.42 + ROCK(f) * D2R} /><Phone matrix={phoneHeld(a)} ui={{ screen: "dark" }} frame={f} /></>; },
};
const DIE = 1385;
const heroDread = (f: number): Act => {
  const a: Act = { pose: live(seated(2 - 9 * ss(DIE, DIE + 5, f) + 19 * ss(DIE + 6, DIE + 19, f), { pelvis: [-8, 0, 0] }), f, 0.8), t: f / 30, position: SIT, rotationY: 0, look: [0, -8], ...exprs(f, [[0, "smile"], [DIE, "panic"]]) };
  a.reachR = { hand: [-0.12, 0.93, 0.32], pole: [-0.8, 0.4, -0.2], rot: [-35, 20, 0] };
  const grab = ss(DIE + 4, DIE + 17, f);       // the free hand flies to his head
  a.reachL = mixIK({ hand: [0.2, 0.64, 0.24], pole: [0.8, 0.3, -0.5], rot: [-60, 0, 0] }, headHold(1), grab); a.reachL.hand = add(a.reachL.hand, [0.1 * Math.sin(Math.PI * grab), 0, 0]);
  return a;
};
const s11a: Shot = {
  id: "A11a-dies", from: 1371, to: 1406, look: "interior", ink: false, bloom: 0.45,
  cam: [{ f: 1371, pos: (f) => lerp3([0.3, 1.2, -0.12], [0.32, 1.21, -0.2], ss(1366, 1412, f)), look: [0.44, 1.2, -1.3], fov: 33 }],
  dof: { blur: 12, focus: [0.45, 1.25, -1.15] },
  scene: ({ f }) => {
    const a = heroDread(f);
    return (
      <>
        <Near />
        <RoomA day={1} light={{ key: [0.0, -0.45, 0.9], keyColor: "#cfe4ff", keyI: 0.8 }} lamp={0} fill={lerp(0.9, 0.55, ss(DIE, DIE + 14, f))} env={0.3} clockH={11} clockM={18} />
        <Hero s={HERO_MONTH6} a={a} gain={0.98} tint={0.45} /><ChairA recline={0.05} /><Phone matrix={phoneHeld(a)} ui={{ screen: "dark" }} frame={f} />
      </>
    );
  },
};

// ================================================================ s15 + s16: "And now... the hacker is you." One shot.
const E = { red: "#ff2a22", blue: "#2a5cff", calm: "#93a6dc" };
/** red / blue light: one smooth sine at ~1.2 Hz (a full red + blue turn every 25 frames), fading in over the first second */
const police = (f: number) => { const s = Math.sin((2 * Math.PI * (f - SEG.s16)) / 25); return { on: ss(SEG.s16, SEG.s16 + 22, f), red: 0.5 + 0.5 * s, k: 0.62 + 0.38 * s * s }; };
const SIT15: V3 = [SIT[0], 0, SIT[2] + 0.05];
const heroEnd = (f: number): Act => {
  const up = ss(SEG.s15 + 12, W.you, f), sw = Math.sin(Math.PI * clamp01((f - 2004) / 13));
  const a: Act = {
    pose: live(seated(lerp(14, 4, up) - 1.2 * sw), f, lerp(1, 0.35, ss(SEG.s16, SEG.s16 + 20, f))), t: f < SEG.s16 ? f / 30 : SEG.s16 / 30 + (f - SEG.s16) / 90, position: SIT15, rotationY: 22,
    look: [lerp(-4, 9, up), lerp(-17, 0, up) - 3.5 * sw], ...exprs(f, [[0, "worried"], [SEG.s16 + 8, "panic"]]),
  };
  if (a.blink === undefined) a.blink = Math.abs(f - 2010) <= 1 ? 1 : Math.abs(f - 2010) === 2 ? 0.5 : 0;
  const bring = ss(SEG.s15 - 2, SEG.s15 + 20, f), shake = 0.0035 * Math.sin(f / 2.6) * ss(SEG.s16 + 4, SEG.s16 + 24, f);   // brings the stick up; a faint tremble at the end
  a.reachR = { hand: [-0.19 + shake, lerp(0.83, 0.915, bring), 0.34], pole: [-0.8, 0.4, -0.2], rot: [-30, 20, 0] };
  a.reachL = { hand: [0.17, 0.83, 0.33], pole: [0.8, 0.4, -0.3], rot: [-60, 0, 0] };
  return a;
};
const s15: Shot = {
  id: "A15-you", from: SEG.s15, to: TOTAL, look: "night", ink: false, bloom: 0.5,
  cam: [{ f: SEG.s15, pos: (f) => lerp3([1.28, 1.36, 0.12], [1.08, 1.3, -0.2], ss(SEG.s15 - 20, TOTAL + 10, f)), look: (f) => lerp3([0.31, 1.14, -1.4], [0.35, 1.12, -1.4], ss(SEG.s15, TOTAL, f)), fov: 38 }],
  dof: { blur: 5, focus: [0.48, 1.25, -1.2] },
  scene: ({ f, cam }) => {
    const a = heroEnd(f), p = police(f), col = mixHex(E.blue, E.red, p.red), key = mixHex(E.calm, col, p.on * 0.92);
    const men = [lerp(-0.35, 1.3, ss(1984, 2052, f)), lerp(-0.75, 0.95, ss(1984, 2056, f))];
    return (
      <>
        <Near />
        <RoomA light={{ key: [-0.95, 0.35, 0.75], keyColor: key, keyI: lerp(0.35, 0.75 * p.k, p.on) }} lamp={0.16} fill={0.2} env={0.04} amb={mixHex("#51608c", col, 0.6 * p.on)} clockH={3} clockM={7}
          drawn={mixHex("#22304f", col, 0.9 * p.on)} men={men} />
        <pointLight position={[-1.0, 1.7, -2.3]} color={E.red} intensity={9 * p.on * p.red * p.k} distance={6} decay={1.2} />
        <pointLight position={[-0.9, 1.7, -2.2]} color={E.blue} intensity={14 * p.on * (1 - p.red) * p.k} distance={6} decay={1.2} />
        <pointLight position={[-0.9, 1.5, -0.2]} color={col} intensity={2.2 * p.on * p.k} distance={4} decay={1.2} />
        <Hero s={HERO_MONTH6} a={a} gain={lerp(0.75, 0.55 + 0.35 * p.k, p.on)} tint={lerp(0.5, 0.8, p.on)} />
        <ChairA z={SIT15[2]} recline={0.05} />
        <UsbStick matrix={heldStick(HERO_MONTH6, a, cam.pos, 0.25, true)} dust={0} />
      </>
    );
  },
};

export const shotsA = (): Shot[] => [s1, s2a, s2b, s3a, s3b, s3c, s4, s5, s8a, s8b, s9, s10a, s11a, s15];
