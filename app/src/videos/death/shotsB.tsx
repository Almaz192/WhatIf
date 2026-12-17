// What If 10 "Faked Death", agent B: the front of the house + the gate (s2a, s6a-d), the cop's phone (s5b, s7b, s10c), the motel (s8, s12), the brother (s9-s11).
// shotsB() tiles exactly s2a, s5b, s6a-d, s7b, s8a-b, s9a-b, s10a-c, s11, s12a-b. Hard cuts; one smooth camera move per shot.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import type { V3 } from "../../engine/camera";
import type { PoseDef } from "../../cast/rig";
import { NOINK } from "../../engine/ink";
import { LookRig } from "../../engine/rig";
import { useCamRange } from "../../world/util";
import { HandC, handPose, HideHands } from "../../world/usb/handC";
import { HERO_RICH, HERO_MOTEL, PARTNER, BROTHER, FIANCEE, COP, OFFICERS, PAWNBROKER, HERO_SEED } from "./cast";
import { CUT, W } from "./timeline";
import { Act, Actor, placed, toP, exprs, handPoint, bonePoint, compose, quat, BillFan, Watch, Folder, Ring } from "../../world/death/actB";
import { D2R, clamp01, ss, lerp, lerp3, add3, canvasTex } from "../../world/death/kitB";
import { youHead } from "../../cast/You";
import { liveOn } from "../../world/death/actB";
import { TextPhone, PH } from "../../world/death/textPhoneB";
import { CopHand } from "../../world/death/copHandB";
import { HouseFront, HouseRig, KeypadPost, KEYPOST, DOOR_X } from "../../world/death/houseB";
import { FeedLaptop, LAP } from "../../world/death/laptopB";
import type { FeedScreen } from "../../world/death/laptopB";
import { MotelSet, SEAT_P, LAP_P, SEAT_Y, TABLE } from "../../world/death/motelB";
import type { ExprName } from "../../cast/face";
import { StudyRoom, StudyLights, Torch } from "../../world/death/studyB";
import { PawnShop, GoldWatch, COUNTER } from "../../world/death/pawnB";
import { BrotherHouse, Sweep, BH } from "../../world/death/brotherB";
import { DollarBill } from "../../world/ten/money";
import { DIM } from "../../cast/rig";

const Near: React.FC<{ n?: number; far?: number }> = ({ n = 0.04, far = 1500 }) => { useCamRange(n, far); return null; };
const bez = (a: V3, c: V3, b: V3, u: number): V3 => lerp3(lerp3(a, c, u), lerp3(c, b, u), u);
const NIGHT_IN = { look: "night" as const, ink: false, bloom: 0.5 };

// ================================================================ s2a: the sunny morning at the house
const S2A = { from: CUT.s2a, to: CUT.s2b };
const stairY = (z: number) => {      // the porch landing 0.45, two steps 0.30 / 0.15, the lawn 0 (rounded riser edges)
  const e = (a: number) => ss(a - 0.06, a + 0.06, z);
  return 0.45 - 0.15 * e(0.0) - 0.15 * e(0.4) - 0.15 * e(0.8);
};
const WALKV = 1.22;
const heroA = (f: number): Act => {
  const lf = f - S2A.from, stop = 52, z0 = -0.35, z1 = 1.75;
  const walk = clamp01(lf / stop), z = lerp(z0, z1, ss(0, 1, walk) * 0.35 + walk * 0.65);
  const moving = lf < stop ? 1 - ss(stop - 10, stop, lf) : 0;
  const turn = ss(stop + 4, stop + 28, lf);
  const a: Act = {
    pose: [{ pose: "stand" }, { pose: "walk", w: moving }], t: (lf * WALKV * 0.82) / 30 + 0.2,
    position: [lerp(-0.45, -0.6, walk), stairY(z), z], rotationY: lerp(0, -72, turn), look: [lerp(0, -10, turn), -2],
    ...exprs(f, [[0, "neutral"], [S2A.from + 64, "smile"]]),
  };
  return a;
};
const fianA = (f: number): Act => {
  const lf = f - S2A.from, go = 6, stop = 62, z0 = -0.4, z1 = 1.75;
  const u = clamp01((lf - go) / (stop - go)), z = lerp(z0, z1, ss(0, 1, u) * 0.3 + u * 0.7);
  const moving = lf < go ? 0 : lf < stop ? 1 - ss(stop - 10, stop, lf) : 0;
  const turn = ss(stop - 6, stop + 8, lf);
  const a: Act = {
    pose: [{ pose: "stand" }, { pose: "walk", w: moving }], t: (lf * WALKV * 0.78) / 30,
    position: [lerp(-1.55, -1.12, u), stairY(z), z], rotationY: lerp(8, 82, turn), look: [lerp(0, 6, turn), 3],
    ...exprs(f, [[0, "smile"], [S2A.from + 92, "tender"]]),
  };
  // the collar: both hands to his collar from "fiancée" (191): a little tug and smoothing
  const h = heroA(f);
  const k = ss(W.fiancee - 6, W.fiancee + 6, f), tug = Math.sin((f - W.fiancee) / 5) * 0.012 * ss(W.fiancee + 4, W.fiancee + 14, f) * (1 - ss(W.fiancee + 30, W.fiancee + 38, f));
  const sc = FIANCEE.height ?? 1, hs = HERO_RICH.height ?? 1;
  const hp = (side: number, dy: number): V3 => {   // a collar point of the hero (person space of the hero), then to the world
    const r = h.rotationY * D2R, lx = side * 0.1, lz = 0.07 + 0.0 * dy, ly = 1.40 * hs + dy;
    return [h.position[0] + lx * Math.cos(r) + lz * Math.sin(r) * hs, h.position[1] + ly, h.position[2] - lx * Math.sin(r) + lz * Math.cos(r) * hs];
  };
  const rest = (s: number): V3 => [s * 0.2, 0.85, 0.12];
  if (k > 0) {
    a.reachL = { hand: lerp3(rest(1), toP(hp(-1, 0.0 + tug), a, sc), k), pole: [0.9, 0.2, -0.2], rot: [-50, 0, 20] };
    a.reachR = { hand: lerp3(rest(-1), toP(hp(1, 0.0 - tug), a, sc), k), pole: [-0.9, 0.2, -0.2], rot: [-50, 0, -20] };
  }
  return a;
};
const s2a: Shot = {
  id: "B2a-house", from: S2A.from, to: S2A.to, look: "day", ink: false, bloom: 0.35,
  cam: [{ f: S2A.from, pos: (f) => lerp3([0.7, 1.55, 4.5], [0.45, 1.55, 4.9], ss(S2A.from - 6, S2A.to + 6, f)), look: (f) => lerp3([-0.45, 1.55, 0.3], [-0.85, 1.45, 1.7], ss(S2A.from - 6, S2A.to + 6, f)), fov: (f) => lerp(46, 27, ss(S2A.from + 20, S2A.to, f)) }],
  dof: { blur: 5, focus: [-0.9, 1.4, 1.3] },
  scene: ({ f }) => (
    <>
      <Near n={0.1} />
      <HouseRig mode="day" target={[-1, 0.8, 1.5]} shadow={7} />
      <HouseFront evening={0} />
      <KeypadPost f={f} />
      <Actor s={HERO_RICH} a={heroA(f)} gain={1.0} tint={0.25} />
      <Actor s={FIANCEE} a={fianA(f)} gain={1.0} tint={0.25} seed={9} />
    </>
  ),
};

// ================================================================ s6: the gate keypad, golden evening
const SUPPORT_EVE = (f: number, pressed: number[], lamp: "red" | "green", gate: number, target: V3, pulse = 1, sun?: V3) => (
  <>
    <Near n={0.05} />
    <HouseRig mode="eve" target={target} shadow={5} sun={sun} />
    <HouseFront evening={1} gate={gate} />
    <KeypadPost f={f} pressed={pressed} lamp={lamp} pulse={pulse} />
    {/* the warm lamps on the pillars */}
    <pointLight position={[1.3, 2.1, 5.0]} color="#ffcf8a" intensity={4} distance={7} decay={1.6} />
    <pointLight position={[7.1, 2.1, 5.0]} color="#ffcf8a" intensity={4} distance={7} decay={1.6} />
  </>
);
// s6a: the finger types 4-4-1-7 (all in the left column of the keypad), the lamp goes green, the gate slides
const KEYPRESS = [756, 763, 770, 777];            // 4 4 1 7
const DIGIT = [4, 4, 1, 7];
const keyPos = (d: number): V3 => {
  const row = d === 1 ? 0 : d === 4 ? 1 : 2;
  return [KEYPOST[0] - 0.0369, 1.18 + (0.5 - (143 + 74 * row) / 420) * 0.2214, KEYPOST[2] + 0.021];
};
const typing = (f: number) => {
  let i = KEYPRESS.findIndex((k) => f < k + 7);
  if (i < 0) i = 3;
  const prev = i === 0 ? null : keyPos(DIGIT[i - 1]), cur = keyPos(DIGIT[i]);
  const k0 = KEYPRESS[i];
  const hover = 0.07;
  // approach: from the previous key (or from below-left) to the hover point over this key, then press
  const from: V3 = prev ? [prev[0], prev[1], prev[2] + hover] : [cur[0] + 0.2, cur[1] - 0.18, cur[2] + 0.2];
  const start = i === 0 ? CUT.s6a : KEYPRESS[i - 1] + 3;
  const u = ss(start, k0 - 3, f);
  const press = f >= k0 - 3 ? Math.abs(f - k0) / 3 : 1;      // 1 at hover, 0 at the key
  const hv = f >= k0 - 3 ? lerp(0, hover, clamp01(press)) : hover;
  const base = lerp3(from, [cur[0], cur[1], cur[2] + hv], u);
  const lit = DIGIT.filter((_, j) => f >= KEYPRESS[j] && f < KEYPRESS[j] + 5);
  const p = f >= k0 - 3 ? 1 - clamp01(Math.abs(f - k0) / 3) : 0;
  return { tip: base, lit: [...new Set(lit)], pulse: p };
};
const FingerSet: React.FC<{ tip: V3 }> = ({ tip }) => {
  const R = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0), new THREE.Vector3(-1, 0, 0));
  const tipH = new THREE.Vector3(0.172, 0.004, 0.022).applyMatrix4(R);
  const M = R.clone().setPosition(tip[0] - tipH.x, tip[1] - tipH.y, tip[2] - tipH.z);
  const pose = React.useMemo(() => handPose({ index: [0, 2, 4], middle: [1, 78, 84], ring: [-3, 82, 86], pinky: [-7, 86, 88], thumb: [0.05, 0.016, 0.03] }), []);
  const sg = React.useMemo(() => new THREE.CylinderGeometry(0.044, 0.049, 0.42, 20, 1, true).rotateZ(Math.PI / 2).translate(-0.24, 0, 0), []);
  return (
    <>
      <HandC matrix={M} pose={pose} skin="#dca67c" side={-1} gain={1} tint={0.4} res={0.0013} />
      <group matrixAutoUpdate={false} matrix={M}><mesh geometry={sg} layers={NOINK} castShadow><meshStandardMaterial color="#3a3f4a" roughness={0.85} side={THREE.DoubleSide} /></mesh></group>
    </>
  );
};
const LAMP_GREEN = 775;
const s6a: Shot = {
  id: "B6a-keypad", from: CUT.s6a, to: CUT.s6b, look: "golden", ink: false, bloom: 0.6,
  cam: [{ f: CUT.s6a, pos: (f) => lerp3([3.62, 1.33, 7.4], [3.7, 1.32, 7.3], ss(CUT.s6a - 6, CUT.s6b + 6, f)), look: [KEYPOST[0] - 0.01, 1.2, KEYPOST[2]], fov: 30 }],
  dof: { blur: 14, focus: [KEYPOST[0] - 0.01, 1.2, KEYPOST[2]] },
  scene: ({ f }) => {
    const t = typing(f), green = f >= LAMP_GREEN;
    const gate = 0.011 * ss(LAMP_GREEN + 2, LAMP_GREEN + 16, f) * Math.max(0, f - LAMP_GREEN - 2);
    return (
      <>
        {SUPPORT_EVE(f, t.lit, green ? "green" : "red", gate, [KEYPOST[0], 1.2, KEYPOST[2]], 1, [0.6, 0.4, 0.8])}
        <FingerSet tip={t.tip} />
      </>
    );
  },
};

// s6b-d: three mug shots from the keypad: the same camera, the same place
const CAM6 = { pos: [4.75, 1.55, 5.1] as V3, look: [4.2, 1.5, 7.2] as V3, fov: 40 };
const P6: V3 = [4.2, 0, 7.15];
const mug = (id: string, from: number, to: number, who: React.FC<{ f: number }>): Shot => ({
  id, from, to, look: "golden", ink: false, bloom: 0.45,
  cam: [{ f: from, pos: (f) => lerp3(CAM6.pos, add3(CAM6.pos, [-0.1, 0, -0.07]), ss(from - 6, to + 6, f)), look: CAM6.look, fov: CAM6.fov }],
  dof: { blur: 11, focus: [P6[0], 1.55, P6[2]] },
  scene: ({ f }) => (
    <>
      {SUPPORT_EVE(f, [], "green", 0.5, [P6[0], 1.2, P6[2]])}
      <pointLight position={[4.6, 1.9, 5.6]} color="#ffe2b8" intensity={1.8} distance={6} decay={1.5} />
      {React.createElement(who, { f })}
    </>
  ),
});
const stand6 = (f: number, extra: Partial<Act> = {}): Act => ({ pose: "stand", t: f / 30, position: P6, rotationY: 165, ...extra });
const BrotherAt: React.FC<{ f: number }> = ({ f }) => {
  const g = ss(CUT.s6b + 12, CUT.s6b + 22, f) * (1 - ss(CUT.s6b + 30, CUT.s6b + 40, f));      // the nervous glance toward the street
  const a = stand6(f, { look: [lerp(0, 52, g), lerp(-2, 3, g)], ...exprs(f, [[0, "worried"], [CUT.s6b + 12, "wary"], [CUT.s6b + 38, "worried"]]) });
  a.reachR = { hand: [-0.3, 1.2, 0.24], pole: [-0.8, 0.2, -0.3], rot: [-70, 0, -10] };
  a.reachL = { hand: [0.2, 0.95, 0.2], pole: [0.8, 0.3, -0.3], rot: [-40, 0, 0] };
  const hand = handPoint(BROTHER, a, -1, [0, -0.05, 0.02]);
  return (
    <>
      <Actor s={BROTHER} a={a} gain={1.0} tint={0.3} seed={12} />
      <BillFan matrix={compose(hand, quat(0, 165 * D2R, 0).multiply(quat(0, 0, 0.35)), 1.25)} />
    </>
  );
};
const PartnerAt: React.FC<{ f: number }> = ({ f }) => {
  const up = ss(CUT.s6c + 8, CUT.s6c + 24, f) * (1 - ss(CUT.s6c + 40, CUT.s6c + 54, f));
  const a = stand6(f, { look: [lerp(8, 24, up), lerp(0, -18, up)], ...exprs(f, [[0, "neutral"], [CUT.s6c + 46, "smile"]]) });
  a.reachL = { hand: lerp3([0.2, 0.9, 0.12], [0.08, 1.2, 0.3], up), pole: [0.9, 0.0, -0.3], rot: [-100 * up - 20, 0, 40 * up] };
  a.reachR = { hand: [-0.2, 0.95, 0.04], pole: [-0.8, 0.3, -0.5], rot: [-20, 0, 0] };
  const wrist = handPoint(PARTNER, a, 1, [0, -0.0, 0]);
  const m = bonePoint(PARTNER, a, "spine", [-0.19, 0.1, 0.12]);
  return (
    <>
      <Actor s={PARTNER} a={a} gain={1.0} tint={0.3} seed={13} />
      <Folder matrix={compose(m, quat(0, 165 * D2R, 0).multiply(quat(0, 0.25, 0.12)), 1)} />
      <Watch matrix={compose(wrist, quat(0, 0, 0), 1)} />
    </>
  );
};
/** her raised right hand (HandC): the back of the hand to the lens, the fingers up, a ring with a bright stone on the ring finger */
const RingHand: React.FC<{ s: typeof FIANCEE; a: Act }> = ({ s, a }) => {
  const wrist = handPoint(s, a, -1, [0, 0, 0]);
  const r = a.rotationY * D2R, fwd = new THREE.Vector3(Math.sin(r), 0, Math.cos(r)), left = new THREE.Vector3(Math.cos(r), 0, -Math.sin(r)), up = new THREE.Vector3(0, 1, 0);
  const xh = up.clone().multiplyScalar(0.28).addScaledVector(left, 0.95).addScaledVector(fwd, 0.05).normalize();
  const yh = fwd.clone().negate().addScaledVector(xh, fwd.dot(xh)).normalize();
  const zh = new THREE.Vector3().crossVectors(xh, yh);
  const M = new THREE.Matrix4().makeBasis(xh, yh, zh).setPosition(wrist);
  const pose = React.useMemo(() => handPose({ index: [4, 14, 22], middle: [1, 16, 24], ring: [-3, 18, 26], pinky: [-8, 20, 28], thumb: [0.07, 0.03, 0.06] }), []);
  const ring = new THREE.Matrix4().makeTranslation(0.118, -0.002, -0.0125).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
  return (
    <>
      <HandC matrix={M} pose={pose} skin={s.skin} side={-1} gain={1} tint={0.35} res={0.0013} />
      <Ring matrix={M.clone().multiply(ring)} />
    </>
  );
};
const FianceeAt: React.FC<{ f: number }> = ({ f }) => {
  const away = ss(W.die - 2, W.die + 12, f);
  const a = stand6(f, { rotationY: lerp(165, 205, away), look: [lerp(0, 0, away), 1], ...exprs(f, [[0, "smile"], [W.die + 6, "relieved"]]) });
  a.reachR = { hand: [-0.2, 1.14, 0.2], pole: [-0.9, 0.0, -0.1], rot: [-80, 0, -20] };
  a.reachL = { hand: [0.2, 0.9, 0.1], pole: [0.8, 0.3, -0.3], rot: [-20, 0, 0] };
  return (
    <>
      <HideHands right><Actor s={FIANCEE} a={a} gain={1.0} tint={0.3} seed={14} /></HideHands>
      <RingHand s={FIANCEE} a={a} />
    </>
  );
};
const s6b = mug("B6b-brother", CUT.s6b, CUT.s6c, BrotherAt);
const s6c = mug("B6c-partner", CUT.s6c, CUT.s6d, PartnerAt);
const s6d = mug("B6d-fiancee", CUT.s6d, CUT.s7a, FianceeAt);

// ================================================================ the cop's phone (s5b, s7b, s10c)
const MSG_CODE = "GATE CODE 4417", MSG_ACC = "MAKE IT LOOK LIKE AN ACCIDENT";
const sway = (f: number, k = 1) => quat(-0.1 + 0.012 * k * Math.sin(f / 31), 0.12 + 0.015 * k * Math.sin(f / 43 + 1), 0.02 + 0.01 * k * Math.sin(f / 37));
const BokehBack: React.FC<{ z: number; n?: number; colors: string[]; spread?: number; size?: number; seed?: number; y?: number }> = ({ z, n = 14, colors, spread = 0.7, size = 0.05, seed = 3, y = 0 }) => {
  const mats = React.useMemo(() => colors.map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6), transparent: true, opacity: 0.8, depthWrite: false })), [colors.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const items = React.useMemo(() => { let s = seed * 9301 + 49297; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; return Array.from({ length: n }, (_, i) => ({ x: (r() - 0.5) * spread * 2, y: y + (r() - 0.5) * spread * 1.5, s: size * (0.5 + r()), c: i % colors.length })); }, [n, spread, size, seed, y, colors.length]);
  return <group>{items.map((b, i) => <mesh key={i} position={[b.x, b.y, z]} material={mats[b.c]} layers={NOINK}><circleGeometry args={[b.s, 20]} /></mesh>)}</group>;
};
const PhoneLight: React.FC<{ key2?: string; color?: string; i?: number }> = ({ color = "#7f9cff", i = 0.35 }) => (
  <LookRig look="night" background={false} sunWorld={[-0.4, 0.6, 1]} target={[0, 0, 0]} shadowSize={0.5} keyColor={color} keyI={i} sky="#1a2236" ground="#0a0c12" fillI={0.35} />
);
const s5b: Shot = {
  id: "B5b-code", from: CUT.s5b, to: CUT.s6a, ...NIGHT_IN, bloom: 0.55,
  cam: [{ f: CUT.s5b, pos: (f) => lerp3([0.0, 0.002, 0.43], [0.0, 0.0, 0.34], ss(CUT.s5b - 6, CUT.s6a + 6, f)), look: [0.0, 0.002, 0], fov: 26 }],
  dof: { blur: 10, focus: [0, 0, 0.0] },
  scene: ({ f }) => (
    <>
      <Near n={0.02} far={40} />
      <PhoneLight />
      <BokehBack z={-0.5} colors={["#2f6a4a", "#3a5a9a", "#a8743a", "#2a3a5a"]} spread={0.45} size={0.04} seed={5} />
      <mesh position={[0, 0, -0.9]} layers={NOINK}><planeGeometry args={[3, 3]} /><meshBasicMaterial color="#05070b" /></mesh>
      <CopHand phone={compose([0, 0, 0], sway(f))} skin={COP.skin} sleeve="#1d1f24" lines={[{ text: MSG_CODE, side: "in", at: 0, lit: W.code }, { text: MSG_ACC, side: "in", at: 0 }]} f={f} />
    </>
  ),
};
const DONE = 1122, TAP = 1119;
const s7b: Shot = {
  id: "B7b-done", from: CUT.s7b, to: CUT.s8a, ...NIGHT_IN, bloom: 0.55,
  cam: [{ f: CUT.s7b, pos: (f) => lerp3([0.0, 0.0, 0.42], [0.0, -0.002, 0.34], ss(CUT.s7b - 6, CUT.s8a + 6, f)), look: [0.0, 0.0, 0], fov: 26 }],
  dof: { blur: 10, focus: [0, 0, 0.0] },
  scene: ({ f }) => {
    const send: V3 = [0.0236, PH.scrY + (0.5 - (1175 - 76) / 1175 * 1.0) * PH.scrH * 0 - 0.042, 0.0105];
    const u = ss(TAP - 16, TAP - 2, f) * (1 - ss(TAP + 1, TAP + 5, f));
    const press = Math.max(0, 1 - Math.abs(f - TAP) / 2);
    const thumb: V3 = lerp3([0.07, -0.09, 0.02], [send[0], send[1], send[2] + 0.02 * (1 - press)], u);
    return (
      <>
        <Near n={0.02} far={60} />
        <PhoneLight color="#ffd9a0" i={0.5} />
        <BokehBack z={-0.9} n={22} colors={["#ffcf8a", "#f0b060", "#7aa0d8", "#4a6a9a"]} spread={0.7} size={0.06} seed={7} />
        <mesh position={[0, 0, -1.4]} layers={NOINK}><planeGeometry args={[4, 4]} /><meshBasicMaterial color="#070a10" /></mesh>
        <CopHand phone={compose([0, 0, 0], sway(f, 0.6))} skin={COP.skin} sleeve="#1d1f24" thumb={thumb} f={f}
          lines={[{ text: MSG_CODE, side: "in", at: 0 }, { text: "Done.", side: "out", at: DONE }]} draft={{ text: "Done.", until: DONE }} />
      </>
    );
  },
};
const s10c: Shot = {
  id: "B10c-fifty", from: CUT.s10c, to: CUT.s11, ...NIGHT_IN, bloom: 0.6,
  cam: [{ f: CUT.s10c, pos: (f) => lerp3([0.0, 0.0, 0.42], [0.0, -0.004, 0.33], ss(CUT.s10c - 6, CUT.s11 + 6, f)), look: [0.0, 0.0, 0], fov: 26 }],
  dof: { blur: 10, focus: [0, 0, 0.0] },
  scene: ({ f }) => {
    const p = (Math.sin((2 * Math.PI * (f - CUT.s10c)) / 25) + 1) / 2;
    return (
      <>
        <Near n={0.02} far={60} />
        <PhoneLight color={p > 0.5 ? "#ff5a4a" : "#4a7aff"} i={0.35} />
        <pointLight position={[-0.4, 0.2, 0.5]} color="#ff3a2c" intensity={2.0 * p} distance={3} decay={1.5} />
        <pointLight position={[0.4, 0.2, 0.5]} color="#2a5cff" intensity={2.0 * (1 - p)} distance={3} decay={1.5} />
        <BokehBack z={-0.9} n={16} colors={["#ff4a3a", "#3a6aff", "#ffcf8a"]} spread={0.7} size={0.07} seed={9} />
        <mesh position={[0, 0, -1.4]} layers={NOINK}><planeGeometry args={[4, 4]} /><meshBasicMaterial color="#070a10" /></mesh>
        <CopHand phone={compose([0, 0, 0], sway(f, 0.6))} skin={COP.skin} sleeve="#1d1f24" f={f}
          lines={[{ text: "Fifty more.", side: "in", at: W.fifty2 }, { text: "The brother is asking questions.", side: "in", at: W.brother3 }]} />
      </>
    );
  },
};

// ================================================================ the motel (s8, s12)
const HEROM: V3 = [SEAT_P[0], SEAT_P[1], SEAT_P[2]];
const seatedPose = (lean: number): PoseDef => ({
  root: [0, SEAT_Y + 0.13 - DIM.pelvisY, 0], pelvis: [-4, 0, 0], spine: [lean, 0, 0], neck: [4, 0, 0], head: [2, 0, 0],
  ikFL: { ankle: [0.14, 0.08, 0.3], pole: [0.2, 0.6, 1.2], yaw: 6 }, ikFR: { ankle: [-0.14, 0.08, 0.28], pole: [-0.2, 0.6, 1.2], yaw: 6 },
});
const KEYS_Z = LAP_P[2] - 0.1;                           // the keyboard's z on the table (the user side)
const heroMotel = (f: number, o: { lean: number; look: [number, number]; press?: number; ex: [number, ExprName][] }): Act => {
  const hs = HERO_MOTEL.height ?? 1;
  const a: Act = { pose: seatedPose(o.lean), t: f / 30, position: HEROM, rotationY: 0, look: o.look, ...exprs(f, o.ex) };
  const tap = 0.004 * Math.sin(f / 2.7);
  const pr = o.press ?? 0;
  a.reachL = { hand: toP([LAP_P[0] + 0.09, TABLE.top + 0.05 + tap, KEYS_Z], a, hs), pole: [0.9, 0.3, -0.4], rot: [-70, 0, 0] };
  a.reachR = { hand: toP([LAP_P[0] - 0.08, TABLE.top + 0.05 + 0.014 * (1 - pr), KEYS_Z + 0.01], a, hs), pole: [-0.9, 0.3, -0.4], rot: [-70, 0, 0] };
  return a;
};
const MotelShot: React.FC<{ f: number; hero: Act; screen: FeedScreen; glowI?: number; glow?: string; cups?: boolean; keyCol?: string; keyI?: number }> = ({ f, hero, screen, glowI = 1.1, glow = "#bfe0ff", cups = true, keyCol, keyI }) => (
  <>
    <Near n={0.05} far={60} />
    <MotelSet f={f} hero={[HEROM[0], 1.1, HEROM[2]]} cups={cups} keyCol={keyCol} keyI={keyI} />
    <FeedLaptop position={LAP_P} rotY={Math.PI} screen={screen} glow={glow} glowI={glowI} frame={f} />
    <Actor s={HERO_MOTEL} a={hero} gain={0.9} tint={0.5} />
  </>
);
const SCR_C: V3 = [LAP_P[0], TABLE.top + LAP.base + 0.1175 * Math.cos(14 * D2R), LAP_P[2] + LAP.d / 2 + 0.1175 * Math.sin(14 * D2R)];
const s8a: Shot = {
  id: "B8a-motel", from: CUT.s8a, to: CUT.s8b, ...NIGHT_IN, bloom: 0.6,
  cam: [{ f: CUT.s8a, pos: (f) => lerp3([0.2, 1.3, 2.05], [0.32, 1.26, 1.75], ss(CUT.s8a - 6, CUT.s8b + 6, f)), look: [0.95, 1.02, -0.2], fov: 38 }],
  dof: { blur: 9, focus: [0.95, 1.1, -0.2] },
  scene: ({ f }) => (
    <MotelShot f={f} screen={{ mode: "grid", f }} hero={heroMotel(f, { lean: 12, look: [7 * Math.sin(f / 19), -14], ex: [[0, "tense"], [W.watch, "wary"]] })} />
  ),
};
const s8b: Shot = {
  id: "B8b-screen", from: CUT.s8b, to: CUT.s9a, ...NIGHT_IN, bloom: 0.55,
  cam: [{ f: CUT.s8b, pos: (f) => lerp3([1.95, 0.99, -0.5], [1.88, 0.98, -0.45], ss(CUT.s8b - 6, CUT.s9a + 6, f)), look: [SCR_C[0] - 0.03, SCR_C[1] + 0.0, SCR_C[2]], fov: 24 }],
  dof: { blur: 8, focus: SCR_C },
  scene: ({ f }) => (
    <MotelShot f={f} screen={{ mode: "grid", f }} hero={heroMotel(f, { lean: 14, look: [-6 + 10 * Math.sin(f / 17), -16], ex: [[0, "wary"], [CUT.s8b + 30, "grim"]] })} />
  ),
};
const rewind = (f: number) => 1 - ss(CUT.s12b + 10, 1642, f);
const clockAt = (f: number) => {
  const u = ss(CUT.s12a + 8, 1640, f), mins = Math.round(((1 - u) * (14 * 60 + 42)) / 2) * 2;      // 10:42 PM running back to 8:00 AM
  const t = (8 * 60 + mins) % (24 * 60), h = Math.floor(t / 60), m = t % 60;
  return { clock: `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`, day: `DAY ${1 + Math.round(8 * (1 - u))}` };
};
const PRESS = 1592;
const s12a: Shot = {
  id: "B12a-replay", from: CUT.s12a, to: CUT.s12b, ...NIGHT_IN, bloom: 0.6,
  cam: [{ f: CUT.s12a, pos: (f) => lerp3([0.55, 1.24, 1.85], [0.66, 1.22, 1.6], ss(CUT.s12a - 6, CUT.s12b + 6, f)), look: [0.97, 1.1, -0.2], fov: 32 }],
  dof: { blur: 9, focus: [0.95, 1.15, -0.2] },
  scene: ({ f }) => {
    const press = Math.max(0, 1 - Math.abs(f - PRESS) / 3), k = clockAt(f);
    const lean = 12 + 10 * ss(W.replay - 12, PRESS - 4, f);
    const flick = 0.5 + 0.5 * Math.sin(f / 7);          // the rewinding light: a smooth cool pulse
    return <MotelShot f={f} keyCol={flick > 0.5 ? "#7fd0ff" : "#bcd0ff"} keyI={0.55 + 0.4 * flick * ss(PRESS, PRESS + 6, f)} cups={true} glow={flick > 0.5 ? "#9fd8ff" : "#bfe0ff"} glowI={1.0 + 0.5 * flick * ss(PRESS, PRESS + 6, f)} hero={heroMotel(f, { lean, look: [0, -14], press, ex: [[0, "determined"]] })}
      screen={{ mode: "single", f, clock: f < PRESS ? "9:41 PM" : k.clock, day: f < PRESS ? "DAY 9" : k.day, rewind: f < PRESS ? 0 : 1 }} />;
  },
};
const s12b: Shot = {
  id: "B12b-clock", from: CUT.s12b, to: CUT.s13a, ...NIGHT_IN, bloom: 0.55,
  cam: [{ f: CUT.s12b, pos: (f) => lerp3([1.95, 1.0, -0.45], [1.85, 0.99, -0.38], ss(CUT.s12b - 6, CUT.s13a + 6, f)), look: [SCR_C[0] - 0.01, SCR_C[1] - 0.005, SCR_C[2]], fov: 22 }],
  dof: { blur: 7, focus: SCR_C },
  scene: ({ f }) => {
    const k = clockAt(f);
    return <MotelShot f={f} cups={true} glow={"#bfe0ff"} glowI={1.1} hero={heroMotel(f, { lean: 16, look: [-4, -15], ex: [[0, "determined"]] })}
      screen={{ mode: "single", f, clock: k.clock, day: k.day, rewind: rewind(f) }} />;
  },
};

// ================================================================ s9a: the study safe (a camera high in the corner)
const SAFE_DIAL: V3 = [0.6, 1.3, -2.2];
const BRO_STUDY: V3 = [0.12, 0, -1.5];
const dialAngle = (f: number) => {
  const k: [number, number][] = [[1222, 0], [1232, -75], [1240, -75], [1250, 40], [1258, 40], [1268, -30], [1274, -30]];
  let a = 0; for (let i = 0; i < k.length - 1; i++) if (f >= k[i][0]) a = lerp(k[i][1], k[i + 1][1], ss(k[i][0], k[i + 1][0], f));
  return f < 1222 ? 0 : f > 1274 ? -30 : a;
};
const SAFE_OPEN = 1276;
const safeK = (f: number) => ss(SAFE_OPEN - 2, SAFE_OPEN + 9, f);
const boxHand: V3 = [0.58, 1.33, -2.3];
const briefBrother = (f: number): Act => {
  const glance = ss(1246, 1254, f) * (1 - ss(1264, 1272, f));
  const reach = ss(SAFE_OPEN + 6, SAFE_OPEN + 11, f), out = ss(SAFE_OPEN + 13, SAFE_OPEN + 20, f);
  const a: Act = {
    pose: liveOn({ pelvis: [6, 0, 0], spine: [8, 0, 0], neck: [2, 0, 0], head: [0, 0, 0], hipL: [-2, 0, 3], hipR: [-2, 0, -3], knL: 4, knR: 4 }, f, 0.8), t: f / 30, position: BRO_STUDY, rotationY: 168,
    look: [lerp(-34, -62, glance) - 14 * ss(1280, 1286, f) * (1 - ss(1286, 1292, f)), lerp(-8, 2, glance)],
    ...exprs(f, [[0, "tense"], [1246, "scared"], [1266, "tense"], [SAFE_OPEN + 4, "wonder"]]),
  };
  const dial = toP([SAFE_DIAL[0], SAFE_DIAL[1], SAFE_DIAL[2] + 0.08], a, BROTHER.height ?? 1);
  const away: V3 = toP([0.35, 1.15, -1.8], a, 1), inside = toP(boxHand, a, 1), pull = toP([0.62, 1.25, -1.8], a, 1);
  const rh = f < SAFE_OPEN - 5 ? dial : lerp3(lerp3(dial, away, ss(SAFE_OPEN - 5, SAFE_OPEN + 4, f)), lerp3(inside, pull, out), reach);
  a.reachR = { hand: rh, pole: [-0.9, 0.2, -0.2], rot: [-80, 0, 0] };
  a.reachL = { hand: toP([-0.08, 1.2, -1.85], a, 1), pole: [0.9, 0.2, -0.2], rot: [-90, 0, 0] };
  return a;
};
const s9a: Shot = {
  id: "B9a-safe", from: CUT.s9a, to: CUT.s9b, look: "night", ink: false, bloom: 0.5,
  cam: [{ f: CUT.s9a, pos: (f) => lerp3([2.4, 2.3, -0.5], [2.3, 2.2, -0.35], ss(CUT.s9a - 6, CUT.s9b + 6, f)), look: [0.3, 1.25, -1.7], fov: 42 }],
  dof: { blur: 5, focus: [0.5, 1.3, -1.8] },
  scene: ({ f }) => {
    const a = briefBrother(f), lh = handPoint(BROTHER, a, 1, [0, -0.08, 0.03]);
    const from: V3 = [lh.x, lh.y, lh.z], onBox = f >= SAFE_OPEN + 12, rh = handPoint(BROTHER, a, -1, [0, -0.07, 0.03]);
    return (
      <>
        <Near n={0.1} far={60} />
        <StudyLights target={[0.4, 1.2, -1.5]} />
        <StudyRoom pic={1} safe={safeK(f)} dial={dialAngle(f)} box={!onBox} />
        <Torch from={from} to={[0.6, 1.3, -2.2]} />
        <pointLight position={[0.25, 1.55, -1.75]} color="#ffe8c0" intensity={2.4} distance={2.2} decay={1.4} />
        <Actor s={BROTHER} a={a} gain={0.9} tint={0.5} seed={12} />
        {onBox ? <group position={[rh.x, rh.y - 0.02, rh.z]} rotation={[0, 0.3, 0]}><mesh castShadow layers={NOINK}><boxGeometry args={[0.18, 0.08, 0.12]} /><meshStandardMaterial color="#5a2a20" roughness={0.5} /></mesh></group> : null}
        <mesh position={[from[0], from[1], from[2]]} layers={NOINK}><sphereGeometry args={[0.018, 10, 8]} /><meshBasicMaterial color="#fff6e0" /></mesh>
      </>
    );
  },
};

// ================================================================ s9b: the pawn shop (counter height, from the pawnbroker's end, slightly low)
const PB: V3 = [-0.1, 0, 0.62], PP: V3 = [-0.05, 0, -0.56];
const WATCH_FROM = 1298, SLID = 1312, TAKE = 1316, BILLS = 1329, GRAB = 1343;
/** the watch shows its dial to the lens: hanging in a hand, leaning back on the glass */
const watchQ = (p: V3, lean: number) => {
  const y = new THREE.Vector3(1.8 - p[0], 0, -1.22 - p[2]).normalize().multiplyScalar(Math.cos(lean)).add(new THREE.Vector3(0, Math.sin(lean), 0)).normalize();
  const x = new THREE.Vector3(0, 1, 0).cross(y).normalize(), z = new THREE.Vector3().crossVectors(x, y);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
};
const WS = 2.1, WLEAN = 0.75, WTOP = COUNTER.top + 0.095 * WS * Math.cos(WLEAN) + 0.01;
const watchPos = (f: number, hand: THREE.Vector3): V3 => {
  const top = WTOP;
  if (f < WATCH_FROM + 3) return [hand.x + 0.08, hand.y - 0.08, hand.z - 0.05];
  const down = ss(WATCH_FROM + 3, WATCH_FROM + 9, f), slide = ss(WATCH_FROM + 9, SLID, f);
  if (f < SLID + 2) return [lerp(hand.x + 0.08, PB[0] + 0.08 * (1 - slide), down), lerp(hand.y - 0.08, top, down), lerp(lerp(hand.z - 0.05, 0.3, down), -0.12, slide)];
  return [PB[0], top, -0.12];
};
const pawnBrother = (f: number): Act => {
  const push = ss(WATCH_FROM + 3, SLID, f), grab = ss(BILLS + 6, GRAB, f), up = ss(GRAB - 4, GRAB + 6, f);
  const a: Act = {
    pose: liveOn({ pelvis: [6, 0, 0], spine: [8, 0, 0], neck: [4, 0, 0], head: [2, 0, 0], hipL: [-2, 0, 3], hipR: [-2, 0, -3], knL: 3, knR: 3 }, f, 0.7), t: f / 30, position: PB, rotationY: 155,
    look: [-14, lerp(-20, 6, up)], ...exprs(f, [[0, "sad"], [SLID + 4, "embarrassed"], [GRAB + 2, "worried"]]),
  };
  const held: V3 = [PB[0] + 0.12, 1.14, 0.36], onTop: V3 = [PB[0] + 0.06, COUNTER.top + 0.07, 0.42 - 0.54 * push], bills: V3 = [PB[0] + 0.06, COUNTER.top + 0.06, 0.14];
  const h0 = f < WATCH_FROM + 3 ? held : lerp3(held, onTop, ss(WATCH_FROM + 3, WATCH_FROM + 9, f));
  const hp = f < SLID + 2 ? h0 : lerp3(lerp3(onTop, [PB[0] + 0.12, 1.1, 0.4], ss(SLID + 2, SLID + 12, f)), bills, grab);
  a.reachR = { hand: toP(hp, a, 1), pole: [-0.8, 0.3, -0.2], rot: [-80, 0, 0] };
  a.reachL = { hand: toP([PB[0] - 0.2, COUNTER.top + 0.1, 0.38], a, 1), pole: [0.8, 0.3, -0.2], rot: [-70, 0, 0] };
  return a;
};
const pawnBroker = (f: number): Act => {
  const take = ss(SLID, TAKE, f), up = ss(TAKE, TAKE + 8, f) * (1 - ss(BILLS - 4, BILLS + 4, f)), give = ss(BILLS - 4, BILLS + 4, f) * (1 - ss(BILLS + 10, BILLS + 16, f));
  const a: Act = {
    pose: liveOn({ pelvis: [2, 0, 0], spine: [4, 0, 0], neck: [4, 0, 0], head: [0, 0, 0], hipL: [-1, 0, 3], hipR: [-1, 0, -3] }, f, 0.6), t: f / 30 + 1, position: PP, rotationY: 62,
    look: [30, -6 - 12 * up], ...exprs(f, [[0, "neutral"], [TAKE + 2, "eyebrow"], [BILLS + 6, "neutral"]]),
  };
  const on: V3 = [PB[0], COUNTER.top + 0.07, -0.16], loupe: V3 = [PB[0] + 0.12, 1.3, -0.2], billsAt: V3 = [PB[0] + 0.02, COUNTER.top + 0.07, -0.05], rest: V3 = [PB[0] + 0.2, 1.1, -0.42];
  const hp = lerp3(lerp3(lerp3(rest, on, take), loupe, up), billsAt, give);
  a.reachR = { hand: toP(hp, a, 1), pole: [-0.9, 0.3, 0.3], rot: [-70, 0, 0] };
  a.reachL = { hand: toP([PB[0] + 0.3, 1.0, -0.8], a, 1), pole: [0.8, 0.3, -0.3], rot: [-60, 0, 0] };
  return a;
};
const s9b: Shot = {
  id: "B9b-pawn", from: CUT.s9b, to: CUT.s10a, look: "interior", ink: false, bloom: 0.4,
  cam: [{ f: CUT.s9b, pos: (f) => lerp3([1.9, 1.12, -1.35], [1.7, 1.14, -1.1], ss(CUT.s9b - 6, CUT.s10a + 6, f)), look: [0.12, 1.28, -0.12], fov: 44 }],
  dof: { blur: 6, focus: [-0.1, 1.2, 0.1] },
  scene: ({ f }) => {
    const b = pawnBrother(f), p = pawnBroker(f);
    const rh = handPoint(BROTHER, b, -1, [0, -0.07, 0.03]), lh = handPoint(PAWNBROKER, p, -1, [0, -0.07, 0.03]);
    const wp: V3 = f < SLID + 2 ? watchPos(f, rh) : f < BILLS - 2 ? [lh.x + 0.07, lh.y - 0.06, lh.z - 0.04] : [PB[0], WTOP, -0.12];
    const lean = f < SLID + 2 ? lerp(0.1, WLEAN, ss(WATCH_FROM + 3, WATCH_FROM + 9, f)) : f < BILLS - 2 ? 0.1 : WLEAN;
    const slide = ss(BILLS + 2, BILLS + 12, f), grabbed = f >= GRAB + 2;
    return (
      <>
        <Near n={0.1} far={60} />
        <PawnShop f={f} />
        <Actor s={BROTHER} a={b} gain={0.95} tint={0.3} seed={12} />
        <Actor s={PAWNBROKER} a={p} gain={0.95} tint={0.3} seed={15} />
        <GoldWatch matrix={compose(wp, watchQ(wp, lean), WS)} />
        {f >= BILLS - 4 && !grabbed ? [0, 1, 2].map((i) => <DollarBill key={i} position={[PB[0] + 0.03 * i, COUNTER.top + 0.006 + 0.004 * i, lerp(-0.05, 0.36, slide) + 0.015 * i]} rotation={[0, 1.5 + 0.25 * i, 0]} scale={2.2} crumple={0.1} />) : null}
        {grabbed ? [0, 1, 2].map((i) => <DollarBill key={i} position={[rh.x + 0.01 * i, rh.y - 0.01, rh.z]} rotation={[0, 1.5, 0.3]} scale={2.0} crumple={0.1} />) : null}
      </>
    );
  },
};

// ================================================================ s10a-b, s11: the brother's porch at night
const PorchLights: React.FC<{ f: number; target: V3; key2?: V3 }> = ({ f, target }) => (
  <>
    <Near n={0.05} far={900} />
    <LookRig look="night" background={false} sunWorld={[-0.7, 0.35, 0.65]} target={target} shadowSize={5} keyColor="#ffd2a0" keyI={1.1} sky="#2a3258" ground="#1a1c26" fillI={0.7} />
    <pointLight position={[-0.8, 2.1, 1.2]} color="#ffc888" intensity={10} distance={7} decay={1.4} />
    <Sweep f={f} k={0.45} />
    <Sweep f={f} k={0.3} at={[1.6, 2.4, 3.2]} />
  </>
);
const COP_P: V3 = [0.4, 0, 0.62];
const OFF_P: [V3, number][] = [[[1.25, 0, 0.95], 215], [[1.95, 0, 1.2], 208]];
const KNOCK = 1401;
const copPorch = (f: number): Act => {
  const toDoor = ss(1396, 1402, f) * (1 - ss(1412, 1420, f));
  const up = ss(1386, KNOCK, f), swing = ss(KNOCK, KNOCK + 5, f);
  const a: Act = {
    pose: liveOn({ pelvis: [2, 0, 0], spine: [3, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], hipL: [-1, 0, 3], hipR: [-1, 0, -3] }, f, 0.6), t: f / 30, position: COP_P, rotationY: 225,
    look: [lerp(42, -18, toDoor), lerp(-2, 0, toDoor)], ...exprs(f, [[0, "grim"], [1376, "wary"], [1396, "determined"], [1423, "tense"]]),
  };
  const fistUp: V3 = [0.6, 1.72, 0.34], fistKnock: V3 = [0.82, 1.52, 0.1], rest: V3 = [0.7, 0.95, 0.5];
  const hp = f < 1386 ? rest : lerp3(lerp3(rest, fistUp, up), fistKnock, swing * 0.85);
  a.reachR = { hand: toP(hp, a, COP.height ?? 1), pole: [-0.9, 0.2, -0.3], rot: [-80, 0, 0] };
  return a;
};
const officer = (f: number, i: number): Act => {
  const [p, rot] = OFF_P[i];
  const scan = 38 + 18 * Math.sin(f / 31 + i * 2);
  return { pose: liveOn({ pelvis: [1, 0, 0], spine: [2, 0, 0], hipL: [-1, 0, 4], hipR: [-1, 0, -4] }, f + i * 9, 0.5), t: f / 30 + i, position: p, rotationY: rot, look: [scan, 0], ...exprs(f, [[0, "grim"]]) };
};
const porchCast = (f: number, a: Act) => (
  <>
    <Actor s={COP} a={a} gain={1.0} tint={0.35} seed={16} />
    {OFFICERS.map((s, i) => <Actor key={i} s={s} a={officer(f, i)} gain={0.95} tint={0.4} seed={17 + i} />)}
  </>
);
const s10a: Shot = {
  id: "B10a-door", from: CUT.s10a, to: CUT.s10b, ...NIGHT_IN, bloom: 0.55,
  cam: [{ f: CUT.s10a, pos: (f) => lerp3([-1.75, 1.5, 1.45], [-1.55, 1.48, 1.35], ss(CUT.s10a - 6, CUT.s10b + 6, f)), look: [0.85, 1.4, 0.65], fov: 50 }],
  dof: { blur: 4, focus: [0.4, 1.5, 0.62] },
  scene: ({ f }) => (
    <>
      <PorchLights f={f} target={[0.5, 1.2, 0.8]} />
      <BrotherHouse door={0} f={f} room={1} />
      {porchCast(f, copPorch(f))}
    </>
  ),
};
const POCKET = 1421;
const glowTex = () => canvasTex("deathB:glow", 128, 128, (g) => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(190,215,255,0.7)"); r.addColorStop(1, "rgba(150,190,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const s10b: Shot = {
  id: "B10b-pocket", from: CUT.s10b, to: CUT.s10c, ...NIGHT_IN, bloom: 0.6,
  cam: [{ f: CUT.s10b, pos: (f) => lerp3([-1.6, 1.3, 1.35], [-1.45, 1.28, 1.25], ss(CUT.s10b - 6, CUT.s10c + 6, f)), look: [0.5, 1.12, 0.6], fov: 36 }],
  dof: { blur: 6, focus: [0.4, 1.3, 0.62] },
  scene: ({ f }) => {
    const buzz = 0.75 + 0.25 * Math.sin((f - POCKET) / 2.2), glow = ss(POCKET, POCKET + 4, f) * buzz, pull = ss(1430, 1442, f), down = ss(1432, 1442, f), eyes = f >= 1446;
    const a = copPorch(f);
    a.look = [lerp(lerp(42, -18, 1), 14, ss(1426, 1436, f)), lerp(0, -22, down)];
    a.reachR = { hand: toP([0.82, 1.46, 0.1], a, COP.height ?? 1), pole: [-0.9, 0.2, -0.3], rot: [-80, 0, 0] };
    const pk: V3 = [0.2, 0.9, 0.1], chest: V3 = [0.08, 1.2, 0.3];
    a.reachL = { hand: lerp3(pk, chest, pull), pole: [0.9, 0.2, -0.2], rot: [-60, 0, 0] };
    a.expr = eyes ? "alarm" : "tense"; a.blink = Math.abs(f - 1446) <= 1 ? 1 : Math.abs(f - 1446) === 2 ? 0.5 : undefined;
    const lp = bonePoint(COP, a, "pelvis", [0.19, -0.14, 0.07]), lh = handPoint(COP, a, 1, [0, -0.06, 0.03]), hd = youHead(placed(COP, a));
    const zz = hd.clone().sub(lh).normalize(), xx = new THREE.Vector3(0, 1, 0).cross(zz).normalize(), yy = new THREE.Vector3().crossVectors(zz, xx);
    const phoneM = new THREE.Matrix4().makeBasis(xx, yy, zz).setPosition(lh.clone().addScaledVector(zz, 0.03));
    const gs = glowTex();
    return (
      <>
        <PorchLights f={f} target={[0.4, 1.2, 0.8]} />
        <BrotherHouse door={0} f={f} room={1} />
        {porchCast(f, a)}
        <pointLight position={[lp.x - 0.08, lp.y + 0.03, lp.z + 0.08]} color="#cfe0ff" intensity={4 * glow * (1 - pull)} distance={1.4} decay={1.5} />
        <sprite position={[lp.x - 0.03, lp.y + 0.1, lp.z + 0.03]} scale={[0.15 * (1 - pull * 0.6), 0.2 * (1 - pull * 0.6), 1]} layers={NOINK} renderOrder={9}>
          <spriteMaterial map={gs} color="#ffffff" transparent opacity={0.45 * glow * (1 - pull)} depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} />
        </sprite>
        {pull > 0 ? <><TextPhone matrix={phoneM} lines={[]} f={f} glow={1.6} /><pointLight position={[lh.x, lh.y + 0.1, lh.z]} color="#bcd4ff" intensity={5 * pull} distance={1.6} decay={1.4} /></> : null}
      </>
    );
  },
};
const s11: Shot = {
  id: "B11-door", from: CUT.s11, to: CUT.s12a, ...NIGHT_IN, bloom: 0.6,
  cam: [{ f: CUT.s11, pos: (f) => lerp3([0.52, 1.55, 2.05], [0.47, 1.55, 1.9], ss(CUT.s11 - 6, CUT.s12a + 6, f)), look: [0.45, 1.65, -2.0], fov: 44 }],
  dof: { blur: 6, focus: [0.5, 1.5, -0.4] },
  scene: ({ f }) => {
    const bro: Act = {
      pose: liveOn({ pelvis: [0, 0, 0], spine: [-2, 0, 0], head: [0, 0, 0], hipL: [-1, 0, 3], hipR: [-1, 0, -3], shL: [4, 0, 12], shR: [4, 0, -12], elL: -14, elR: -14 }, f, 0.8), t: f / 30, position: [0.3, 0, -0.45], rotationY: 0,
      look: [0, 0, 0], ...exprs(f, [[0, "scared"], [CUT.s11 + 24, "worried"]]),
    };
    const cop: Act = { pose: liveOn({ pelvis: [1, 0, 0], spine: [2, 0, 0], hipL: [-1, 0, 3], hipR: [-1, 0, -3] }, f, 0.6), t: f / 30, position: [0.1, 0, 1.0], rotationY: 188, look: [10, 0], ...exprs(f, [[0, "grim"]]) };
    cop.reachR = { hand: toP([0.2, 1.1, 0.75], cop, COP.height ?? 1), pole: [-0.8, 0.2, -0.3], rot: [-40, 0, 0] };
    return (
      <>
        <PorchLights f={f} target={[0.5, 1.2, 0.5]} />
        <BrotherHouse door={1} f={f} room={1} />
        <Actor s={BROTHER} a={bro} gain={1.0} tint={0.4} seed={12} />
        <Actor s={COP} a={cop} gain={0.9} tint={0.4} seed={16} />
      </>
    );
  },
};

// ---------------------------------------------------------------- placeholders for the shots not built yet (dark)
const blank = (id: string, from: number, to: number): Shot => ({ id, from, to, look: "night", ink: false, cam: [{ f: from, pos: [0, 1.5, 3], look: [0, 1.5, 0], fov: 40 }], scene: () => null });

export const shotsB = (): Shot[] => [
  s2a, s5b, s6a, s6b, s6c, s6d, s7b,
  s8a, s8b, s9a, s9b,
  s10a, s10b, s10c, s11, s12a, s12b,
];
void HERO_MOTEL; void OFFICERS; void PAWNBROKER; void COP; void DOOR_X; void HERO_SEED; void NOINK;
export type { PoseDef };
