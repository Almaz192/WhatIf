// What If 04 "Ten Million", agent D: the airport (world/ten/airport.tsx).
// s9 [1332, 1478) "At the airport, a camera scans your face... and an officer asks you to step aside." (storyboard 9)
//  D9a [1332, 1362)  front-on over the counter: he strolls up to the booth in the summer shirt and sunglasses, tense;
//                    at the desk he takes the sunglasses off (so the camera sees his face) and hooks them on his shirt.
//                                                                                          airport 1344, camera 1364
//  D9b [1362, 1388)  past the face-scan camera on its post (green ring) to his tense face: a green scan line sweeps
//                    down his face.                                                                     scans 1374
//  D9c [1388, 1424)  over the officer's shoulder: the monitor shows the live feed of his face in a green bracket frame;
//                    on "face" it turns RED (1393), the side panel too; the officer leans in.            face 1391
//  D9d [1424, 1478)  over the officer's shoulder: he stands up and shows him aside with an open hand, to his right (the camera side) (aside 1463); his worried look
//                    drops (1437) - frozen fear.                                              officer 1424, step 1458
// s11b [1793, 1915) "...and you got caught over a one-dollar tip." (storyboard 11b)
//  D11 [1793, 1915)  side view beside the booth: the officer, calm, takes his wrists behind his back and closes the
//                    handcuffs (click 1812, 1817 "caught"); his face "oh no", he looks down at the cuffs (1840) and up
//                    again; travellers in the queue turn to stare; slow push in, hold to the fade. No force, no weapons.
// Sound: footsteps 1332-1360, the sunglasses folding ~1359, scanner beep (soft) 1374, alarm beep 1393 (x2),
// stool roll / officer stands 1426, cuffs click 1812 and 1817, a murmur in the hall.
import React, { useRef } from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { dolly } from "../../engine/camera";
import { You, youMats, youPoint } from "../../cast/You";
import { Person } from "../../cast/people";
import type { PoseDef, PoseInput } from "../../cast/rig";
import { WALK } from "../../cast/rig";
import { Sky, SKY } from "../../world/last/sky";
import { heroAt } from "./hero";
import { SEG, W } from "./timeline";
import { AirportHall, Booth, BOOTH, Cuffs, OFFICER, OFFICER_AT, ScanMonitor, SCAN_VIEW, Shades, TRAVELLER } from "../../world/ten/airport";
import { mix, mix3, ss, swapExpr, toP, fromP, useLiveView, V3 } from "../../world/ten/passportKit";

export const S9 = { a: SEG.s9, b: 1362, c: 1388, d: 1424, end: SEG.s10 };
const ALERT = W.face + 2;                       // 1393: the frame turns red
const DROP = 1437;                              // worry turns to fear (on a blink)

// ---------------------------------------------------------------- light: daylight through the east glass + ceiling strips
const SUN: V3 = [1, 0.75, -0.35];
const AirLight: React.FC<{ target: V3; shadow?: number }> = ({ target, shadow = 6 }) => (
  <>
    <LookRig look="bank" keyColor="#fff4e4" keyI={2.6} sunWorld={SUN} target={target} shadowSize={shadow}
      sky="#eef2f6" ground="#a09a90" fillI={1.15} bg="#cfe0ee" envI={0.6} />
    <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.6} rotation={90} />
    <Sky state={SKY.noon} />
  </>
);
/** travellers waiting in the queue (they turn to look when `stare` > 0). v5 (owner 2026-12-07: a queue belt ran through
 *  a woman): everyone stands in the MIDDLE of a lane. The belts run along z at x = 1.3 k + 0.65 (posts every 2.1 m from
 *  z -2.6 back), so the lane centres are x = 1.3 k; each person keeps >= 0.5 m from a belt line and from the hero's walk,
 *  and no belt lies between the D9a / D9d cameras and anyone (the woman in green waits at the mouth of her lane, in front
 *  of the first posts). */
const Queue: React.FC<{ t: number; stare?: number }> = ({ t, stare = 0 }) => (
  <>
    <Person who="dad" pose="stand" t={t} position={[1.3, 0, -3.3]} rotationY={-4} look={[mix(-8, -22, stare), mix(-6, 0, stare), 0]} />
    <Person who="teen" pose="stand" t={t + 1.1} position={[2.6, 0, -4.4]} rotationY={-12} look={[mix(10, -25, stare), 0, 0]} />
    <Person who="walker" pose="stand" t={t + 2.3} position={[-1.3, 0, -2.2]} rotationY={8} look={[mix(-12, 18, stare), -4, 0]} />
    <Person who="curly" pose="stand" t={t + 0.7} position={[-1.3, 0, -3.0]} rotationY={14} look={[mix(18, 30, stare), 0, 0]} />
  </>
);

// ---------------------------------------------------------------- the hero at the counter
const H2 = heroAt(2), H2_OFF = heroAt(2, { shades: false });
const GLASS_OFF = 1358;                         // the sunglasses leave his face
const heroS9 = (f: number) => {
  const t = f / 30;
  // walk up to the counter
  const z0 = -2.05, walkEnd = 1356, u = Math.min(1, Math.max(0, (f - (S9.a - 6)) / (walkEnd - S9.a + 6)));
  const z = mix(z0, TRAVELLER[2], 1 - (1 - u) ** 1.5);
  const walkW = 1 - ss(walkEnd - 8, walkEnd + 2, f);
  const pos: V3 = [TRAVELLER[0], 0, z];
  // sunglasses: LEFT hand (the D9a camera side) up to his left temple - beside the head, never into the face - off,
  // down and out past the jaw, then in to the shirt front
  const up = ss(1341, GLASS_OFF, f), down = ss(GLASS_OFF + 1, 1370, f);   // v5: the hand goes up slower (from 1341)
  const handFace: V3 = [0.235, 1.53, 0.12], handMid: V3 = [0.25, 1.3, 0.2], handChest: V3 = [0.03, 1.25, 0.22], handRest: V3 = [0.2, 0.9, 0.05];
  // the way up curves out in front of the shoulder (a straight line passed the shoulder and folded the arm shut)
  const bez = (p0: V3, c: V3, p1: V3, k: number): V3 => mix3(mix3(p0, c, k), mix3(c, p1, k), k);
  const hand = mix3(mix3(bez(handRest, [0.3, 1.2, 0.4], handFace, up), handMid, ss(0, 0.5, down)), handChest, ss(0.5, 1, down)), handW = up * (1 - ss(1370, 1382, f));
  // fear after the drop: shoulders up, a small step back
  const fear = ss(DROP - 2, DROP + 10, f);
  const pose: PoseInput = [{ pose: "stand" }, { pose: "walk", w: walkW, t }, { pose: { spine: [-3, 0, 0], neck: [-4, 0, 0], shL: [0, 0, 6], shR: [0, 0, -6], root: [0, 0, -0.04] } as PoseDef, w: fear }];
  const lookFace: [number, number, number] = f < S9.c ? [6, 2, 0] : f < S9.d ? [0, 3, 0] : [mix(0, 8, ss(1456, 1468, f)), mix(4, 2, fear), 0];
  // v5 (flicker pass): the reach starts and ends EXACTLY at the FK wrist of the walk / stand (it used to jump 20 cm onto
  // handRest), and the elbow's pole sits straight out to his side, low, so the elbow never flips while the hand passes the shoulder
  const fkArgs = { pose, t, position: [0, 0, 0] as V3, rotationY: 0, look: lookFace };
  const fkWrist = youPoint(fkArgs, "haL"), fkEl = youPoint(fkArgs, "elL");
  const wFK: V3 = [fkWrist.x, fkWrist.y, fkWrist.z];
  const poleL = mix3([fkEl.x, fkEl.y, fkEl.z], [1.0, 0.6, 0.0], ss(0, 0.3, handW));   // starts on the FK elbow: no jump
  const p = {
    pose, t, position: pos, rotationY: 0, look: lookFace,
    reachL: handW > 0.001 ? { hand: mix3(wFK, hand, handW), pole: poleL, rot: [-60 * up * handW, -20 * handW, 0] as V3 } : undefined,
  };
  // tense at the booth, worried on the red frame (blink 1398), then fear on the drop
  const se0 = f < DROP - 3 ? swapExpr(f, ALERT + 5, "tense", "worried") : swapExpr(f, DROP, "worried", "scared");
  // frozen after the drop: no automatic blinks
  const se = f > DROP + 3 ? { ...se0, blink: 0 } : se0;
  return { p, spec: f < GLASS_OFF ? H2 : H2_OFF, ...se, up, down };
};
/** the sunglasses once off his face: in the left hand, then hooked on the shirt front */
const shadesMatrix = (f: number, p: ReturnType<typeof heroS9>["p"]) => {
  if (f < GLASS_OFF) return null;
  const m = youMats(p);
  const inHand = new THREE.Matrix4().multiplyMatrices(m.haL, new THREE.Matrix4().compose(new THREE.Vector3(0.0, -0.09, 0.04), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, -0.2, 0)), new THREE.Vector3(1, 1, 1)));
  const onShirt = new THREE.Matrix4().multiplyMatrices(m.spine, new THREE.Matrix4().compose(new THREE.Vector3(0.02, 0.26, 0.135), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, 0, 0.05)), new THREE.Vector3(1, 1, 1)));
  return f < 1370 ? inHand : onShirt;
};
const OFF_SIT: PoseDef = {
  root: [0, -0.31, -0.2], pelvis: [-4, 0, 0], spine: [10, 0, 0], neck: [6, 0, 0],
  ikFL: { ankle: [0.12, 0.08, 0.2], yaw: 8 }, ikFR: { ankle: [-0.12, 0.08, 0.24], yaw: 8 },
  ikL: { hand: [0.2, 0.84, 0.42], pole: [0.8, 0.5, -0.3], rot: [-80, 0, 0] }, ikR: { hand: [-0.22, 0.84, 0.44], pole: [-0.8, 0.5, -0.3], rot: [-80, 0, 0] },
};
const officerS9 = (f: number) => {
  const t = f / 30, stand = ss(1426, 1444, f), point = ss(1452, 1464, f);
  const lean = ss(ALERT + 2, ALERT + 14, f) * (1 - stand);
  const pose: PoseInput = [{ pose: "stand" }, { pose: OFF_SIT, w: 1 - stand }, { pose: { spine: [14, -10, 0], neck: [6, 0, 0] } as PoseDef, w: lean }];
  // he looks at the monitor (his right), then up at the traveller
  const lookAt = f < 1422 ? [-34, -10, 0] : [mix(-34, 0, ss(1420, 1432, f)), mix(-10, -4, ss(1420, 1432, f)), 0];
  // he points aside with his right hand (world +x, toward the side room); the traveller then glances that way
  const reachR = point > 0.01 ? { hand: mix3([-0.2, 0.95, 0.15], [-0.64, 1.4, -0.22], point), pole: [-0.5, -0.7, 0.1] as V3, rot: [0, -90 * point, -10 * point] as V3 } : undefined;
  const { expr, blink } = swapExpr(f, ALERT + 4, "neutral", "determined");
  return { pose, t, look: lookAt as [number, number, number], reachR, expr, blink, position: [OFFICER_AT[0], 0, OFFICER_AT[2] - 0.12 * stand] as V3 };
};

const AirportS9: React.FC<{ f: number; feed?: boolean; queue?: boolean }> = ({ f, feed = false, queue = true }) => {
  const h = heroS9(f), o = officerS9(f), sm = shadesMatrix(f, h.p);
  const screenRef = useRef<THREE.Mesh>(null);
  const tex = useLiveView([320, 240], SCAN_VIEW, [screenRef], feed);
  const alert = f >= ALERT ? 1 : 0, scanning = f >= 1360 ? 1 : 0;
  // the scan line on his face (D9b): a thin green light sheet sweeping from the forehead to the chin
  const sweep = ss(1372, 1386, f), showLine = f >= 1371 && f < 1387;
  return (
    <>
      <AirLight target={[0, 1.2, 0]} />
      <AirportHall />
      <Booth x={0} scan={scanning} alert={alert} />
      <ScanMonitor tex={tex} alert={alert} scan={f < ALERT ? (f - 1360) / 26 : 0} frame={f} screenRef={screenRef} />
      {/* the monitor's glow on the officer's face */}
      <pointLight position={[0.3, 1.25, 0.6]} color={alert ? "#ff5a48" : "#9fe8ff"} intensity={alert ? 1.6 : 0.8} distance={1.4} decay={2} />
      <You spec={h.spec} {...h.p} expr={h.expr} blink={h.blink} seed={3} />
      {sm ? <Shades m={sm} /> : null}
      <Person spec={OFFICER} {...o} rotationY={180} seed={11} />
      {queue ? <Queue t={f / 30} /> : null}
      {showLine ? (
        <mesh position={[TRAVELLER[0] + 0.01, mix(1.66, 1.36, sweep), TRAVELLER[2] + 0.2]}>
          <planeGeometry args={[0.36, 0.006]} />
          <meshBasicMaterial color={new THREE.Color("#5dff8a").multiplyScalar(2.2)} transparent opacity={0.85} depthWrite={false} />
        </mesh>
      ) : null}
      {showLine ? <pointLight position={[TRAVELLER[0], mix(1.66, 1.36, sweep), TRAVELLER[2] + 0.3]} color="#5dff8a" intensity={0.35} distance={0.5} decay={2} /> : null}
    </>
  );
};

export function shotsD9(): Shot[] {
  const { a, b, c, d, end } = S9;
  const face: V3 = [TRAVELLER[0], 1.53, TRAVELLER[2] + 0.1];
  return [
    {
      id: "D9a-arrive", from: a, to: b, xfade: 12, look: "bank", ink: false, bloom: 0.5, fov: 44,
      // v5 (flicker pass): a step further back and a gentler drift (he walks up toward the lens)
      cam: [{ f: a, pos: dolly([1.42, 1.76, 1.32], [1.3, 1.74, 1.16], a, b), look: dolly([0.0, 1.24, -1.6], [0.0, 1.3, -1.3], a, b), fov: 46 }],
      dof: { blur: 5, focus: (f) => [TRAVELLER[0], 1.45, mix(-1.9, TRAVELLER[2], ss(a, 1360, f))] },
      scene: ({ f }) => <AirportS9 f={f} />,
    },
    {
      id: "D9b-scan", from: b, to: c, look: "bank", ink: false, bloom: 0.6, fov: 30,
      cam: [{ f: b, pos: dolly([-1.02, 1.62, 0.62], [-0.94, 1.6, 0.5], b - 4, c + 6), look: dolly([-0.08, 1.5, -0.55], [-0.06, 1.5, -0.55], b - 4, c + 6), fov: 27 }],
      dof: { blur: 10, focus: face },
      scene: ({ f }) => <AirportS9 f={f} queue={false} />,
    },
    {
      id: "D9c-monitor", from: c, to: d, look: "bank", ink: false, bloom: 0.55, fov: 34,
      cam: [{ f: c, pos: dolly([0.74, 1.4, 1.4], [0.68, 1.38, 1.26], c - 4, d + 6), look: [0.32, 1.23, 0.3], fov: 40 }],
      dof: { blur: 7, focus: [0.42, 1.16, 0.45] },
      scene: ({ f }) => <AirportS9 f={f} feed queue={false} />,
    },
    {
      id: "D9d-aside", from: d, to: end, look: "bank", ink: false, bloom: 0.5, fov: 52,
      cam: [{ f: d, pos: dolly([1.75, 1.66, 2.75], [1.55, 1.64, 2.45], d, end + 6), look: dolly([-0.04, 1.38, 0.15], [-0.06, 1.4, 0.1], d, end + 6), fov: 52 }],
      dof: { blur: 5, focus: [TRAVELLER[0], 1.5, TRAVELLER[2]] },
      scene: ({ f }) => <AirportS9 f={f} feed />,
    },
  ];
}

// ---------------------------------------------------------------- s11b: the handcuffs
const H11: V3 = [1.15, 0, -1.05], H11_ROT = 15;
const CUFFED: PoseDef = {
  pelvis: [2, 0, 0], spine: [4, 0, 0], neck: [6, 0, 0], head: [4, 0, 6], hipL: [-2, 0, 3], hipR: [-2, 0, -3], knL: 6, knR: 6,
  ikL: { hand: [0.06, 0.93, -0.19], pole: [0.5, 1.0, -0.3], rot: [30, 0, 20] },
  ikR: { hand: [-0.06, 0.93, -0.19], pole: [-0.5, 1.0, -0.3], rot: [30, 0, -20] },
};
const OFF11: V3 = fromP([-0.06, 0, -0.58], H11, H11_ROT);   // far enough behind that his head never meets the hero's
const AirportS11: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30, lf = f - SEG.s11b;
  const back = ss(SEG.s11b - 6, 1808, f);
  const lookDown = ss(1838, 1846, f) * (1 - ss(1862, 1872, f));
  const p = {
    pose: [{ pose: "stand" }, { pose: CUFFED, w: back }] as PoseInput, t, position: H11, rotationY: H11_ROT,
    look: [mix(22, 30, ss(1850, 1870, f)), mix(2, -18, lookDown), 0] as [number, number, number],
  };
  const m = youMats(p);
  const wrist = (side: 1 | -1) => new THREE.Matrix4().multiplyMatrices(side > 0 ? m.haL : m.haR, new THREE.Matrix4().compose(new THREE.Vector3(0, -0.015, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), new THREE.Vector3(1, 1, 1)));
  const wl = wrist(1), wr = wrist(-1);
  const pl = new THREE.Vector3().setFromMatrixPosition(wl), pr = new THREE.Vector3().setFromMatrixPosition(wr);
  // the officer, close behind him at his side: both hands stay low on his wrists (closing the cuffs, then holding them)
  const grip = ss(1796, 1806, f), lookUp = ss(1840, 1854, f);
  const oL = new THREE.Vector3(pl.x, pl.y + 0.005, pl.z), oR = new THREE.Vector3(pr.x, pr.y - 0.01, pr.z);
  const off = {
    pose: [{ pose: "stand" }, { pose: { spine: [10, 0, 0], neck: [2, 0, 0] } as PoseDef }] as PoseInput, t, position: OFF11, rotationY: H11_ROT,
    reachL: { hand: mix3([0.2, 0.9, 0.1], toP([oL.x, oL.y, oL.z], OFF11, H11_ROT), grip), pole: [0.6, -0.4, -0.5] as V3, rot: [20, 0, 0] as V3 },
    reachR: { hand: mix3([-0.2, 0.9, 0.1], toP([oR.x, oR.y, oR.z], OFF11, H11_ROT), grip), pole: [-0.6, -0.4, -0.5] as V3, rot: [20, 0, 0] as V3 },
    look: [-6, mix(-16, -4, lookUp), 0] as [number, number, number],
  };
  const { expr, blink } = swapExpr(f, 1798, "scared", "ohno");
  const blink2 = Math.abs(f - 1850) < 3 ? 1 - Math.abs(f - 1850) / 3 : blink;
  return (
    <>
      <AirLight target={[H11[0], 1.2, H11[2]]} />
      <AirportHall />
      <Booth x={0} scan={0.4} alert={1} />
      <You spec={H2_OFF} {...p} expr={expr} blink={blink2} seed={3} />
      <Shades m={new THREE.Matrix4().multiplyMatrices(m.spine, new THREE.Matrix4().compose(new THREE.Vector3(0.02, 0.26, 0.135), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, 0, 0.05)), new THREE.Vector3(1, 1, 1)))} />
      <Cuffs l={wl} r={wr} closed={[f >= 1812, f >= 1817]} />
      <Person spec={OFFICER} {...off} expr="neutral" seed={11} />
      <Queue t={t} stare={ss(1818, 1840, f)} />
      {void lf}
    </>
  );
};
export function shotsD11(): Shot[] {
  const a = SEG.s11b, end = SEG.end;
  return [{
    id: "D11-cuffs", from: a, to: end, xfade: 12, look: "bank", ink: false, bloom: 0.5, fov: 40,
    cam: [{ f: a, pos: dolly([3.85, 1.48, -0.75], [3.15, 1.52, -0.85], a - 12, end), look: dolly([1.05, 1.22, -1.15], [1.08, 1.36, -1.0], a - 12, end), fov: 40 }],
    dof: { blur: (f) => mix(5, 8, ss(a, end, f)), focus: [H11[0], 1.4, H11[2]] },
    scene: ({ f }) => <AirportS11 f={f} />,
  }];
}
void WALK; void BOOTH;
