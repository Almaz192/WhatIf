// What If 03 "Last Human", agent C (infrastructure): segments s3, s3b, s4, s6b. Each shot is one slow continuous move.
//  C3-street  [198, 236) noon, the empty street: he holds his phone up, worried, and lifts it higher ("your phone").
//  C3-screen  [236, 271) his view of the screen: the signal bars go out one by one, "No service" (loses 239, signal 248).
//  C3b-site   [271, 349) the rooftop cell site: from the antennas down and in to the open battery cabinet; the monitor
//                         LED blinks green, turns amber and dies on "hours" (329-338).
//  C4-room    [349, 413) dusk, the empty control room: empty chairs, the panel board; alarm tiles cascade, beacons turn,
//                         breakers trip on the mimic, needles fall.
//  C4-hall    [413, 455) through the control-room glass into the turbine hall at dusk: the coupling winds down on
//                         "shut down" (436), the high-bay rows and the room lights die, the emergency lamps stay.
//  C6b-pumps  [662, 712) the pump hall the next morning: the three pump sets wind down and stop on "pumps" (691), the
//                         RUN lamps go out, the pressure gauge in the foreground falls to zero.
// Timing and machine states: shotsC_plan.tsx. Sets: world/last/{phone,tower,plant,pumps}.tsx.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { dolly, glide, ease, V3 } from "../../engine/camera";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { You, youHand, youHead } from "../../cast/You";
import type { PoseInput, IK } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { RoofSite, TOWER } from "../../world/last/tower";
import { PlantSet, COUPLING } from "../../world/last/plant";
import { PumpHall, PUMPS } from "../../world/last/pumps";
import { Phone } from "../../world/last/phone";
import { City } from "../../world/last/city";
import { AbandonedCars } from "../../world/last/cityCars";
import { Sky, SKY, skyFog } from "../../world/last/sky";
import { SKY_HDRI } from "../../world/lights";
import { heroAt } from "./hero";
import { C, EV, ledAt, phoneUiAt, plantAt, pumpsAt, ss } from "./shotsC_plan";
import { W } from "./timeline";

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// ================================================================ s3: noon, the phone
/** where he stands (the north-south street, south of the crossroad, facing south toward the camera) */
const HERO_POS: V3 = [0.6, 0, -34];
const HERO_ROT = 0;   // facing +z
type Hero = { pose: PoseInput; t: number; expr: ExprName | [ExprName, ExprName, number]; look: [number, number, number?]; reachR: IK; position: V3; rotationY: number };
/** his acting in s3: phone at chest height looking down at it, then lifted high (searching), head tilted up */
export function heroS3(f: number): Hero {
  const up = ss(EV.raise, EV.raise + 9, f);
  const sway = Math.sin(f / 30 * 2.2) * 0.012 * (1 - up) + Math.sin(f / 30 * 5.1) * 0.006 * up;
  // wrist (person space): at the chest in front of him, then up beside his head, arm nearly straight (reach 0.48 m)
  const hand: V3 = mix3([-0.11, 1.08, 0.34], [-0.3, 1.64, 0.3], up);
  hand[0] += sway; hand[1] += sway * 0.6;
  const worry = ss(W.noon + 6, W.phone, f);
  return {
    pose: "stand", t: f / 30, position: HERO_POS, rotationY: HERO_ROT,
    expr: ["curious", "ohno", worry],
    look: [mix(-3, -20, up), mix(-24, 16, up), mix(4, -4, up)],
    reachR: { hand, pole: [-0.7, 0.4, -0.4], rot: [mix(-70, -20, up), 0, mix(0, -20, up)] },
  };
}
/** a point just in front of his eyes (the screen turns to it; the POV camera sits between it and the phone) */
export const eyePoint = (h: Hero) => youHead(h).add(new THREE.Vector3(0, 0.03, 0.24).applyAxisAngle(new THREE.Vector3(0, 1, 0), h.rotationY * Math.PI / 180));
/** the phone in his right hand, its screen turned to his eyes (world matrix) */
export function phoneHeld(h: Hero) {
  const P = youHand(h, -1, [0.0, -0.075, 0.03]);
  const E = eyePoint(h);
  // held low at the chest: screen tilted 45 deg up toward him, top edge away from him (reads as a phone from the
  // front); raised: screen square to his eyes, top edge up
  const up = ss(EV.raise, EV.raise + 9, h.t * 30);
  const R = (v: V3) => new THREE.Vector3(...v).applyAxisAngle(new THREE.Vector3(0, 1, 0), h.rotationY * Math.PI / 180);
  const z = R([0, 0.7, -0.7]).normalize().lerp(E.clone().sub(P).normalize(), up).normalize();
  const top = R([0, 0.7, 0.7]).normalize().lerp(new THREE.Vector3(0, 1, 0), up);
  const y = top.addScaledVector(z, -top.dot(z)).normalize();
  const x = y.clone().cross(z).normalize();
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  m.multiply(new THREE.Matrix4().makeRotationZ(0.08));
  // his fist grips the lower back of the phone: the phone sits above and in front of the grip point
  const yy = new THREE.Vector3().setFromMatrixColumn(m, 1), zz = new THREE.Vector3().setFromMatrixColumn(m, 2);
  m.setPosition(P.clone().addScaledVector(yy, 0.062).addScaledVector(zz, 0.028));
  return m;
}

/** the empty street at noon: B's city (day, nobody home, amber signals), the abandoned cars of the crossroad behind
 *  the camera (seen past the phone in the POV insert), the high sun from the south on his face */
const NoonStreet: React.FC<{ f: number; target: V3 }> = ({ f, target }) => (
  <>
    <LookRig look="day" background={false} sunWorld={SKY.noon.sunDir} target={target} shadowSize={12} keyColor="#fff8ec" keyI={3.2}
      sky="#c4d8f0" ground="#9a958c" fillI={0.7} fog={[skyFog(SKY.noon), 160, 1800]} envI={0.5} />
    <HDRI path={SKY_HDRI} intensity={0.45} rotation={30} />
    <Sky state={SKY.noon} />
    <City day={1} f={f} near={0.03} />
    <AbandonedCars />
  </>
);

const S3Scene: React.FC<{ f: number; target: V3 }> = ({ f, target }) => {
  const h = heroS3(f);
  return (
    <>
      <NoonStreet f={f} target={target} />
      <You spec={heroAt(0)} {...h} seed={7} />
      <Phone matrix={phoneHeld(h)} ui={phoneUiAt(f)} frame={f} />
    </>
  );
};

/** his eyes on the screen: the camera sits on the line from his eyes to the phone (outside his head), looking at the
 *  screen; `k` = how far along that line (0 = at the eyes, 1 = at the phone) */
const povCam = (k: number) => (f: number): { pos: V3; look: V3; dist: number } => {
  const h = heroS3(f), m = phoneHeld(h);
  const c = new THREE.Vector3(0, 0.008, 0).applyMatrix4(m);
  const pos = eyePoint(h).lerp(c, k);
  return { pos: pos.toArray() as V3, look: c.toArray() as V3, dist: pos.distanceTo(c) };
};
const povK = (f: number) => mix(0.22, 0.36, glide((f - C.s3screen) / (C.s3b + 12 - C.s3screen)));

export function shotsC(): Shot[] {
  const shots: Shot[] = [];
  const HP = HERO_POS;
  // ---------------------------------------------------------------- s3
  shots.push({
    id: "C3-street", from: C.s3, to: C.s3screen, xfade: 12, look: "day", ink: false, bloom: 0.4,
    cam: [{ f: C.s3, pos: dolly([HP[0] + 0.55, 1.18, HP[2] + 2.95], [HP[0] + 0.32, 1.3, HP[2] + 2.2], C.s3, C.s3screen + 10), look: dolly([HP[0] - 0.05, 1.42, HP[2]], [HP[0] - 0.08, 1.52, HP[2]], C.s3, C.s3screen + 10), fov: 38 }],
    dof: { blur: 9, focus: [HP[0], 1.5, HP[2] + 0.1] },
    scene: ({ f }) => <S3Scene f={f} target={[HP[0], 1, HP[2]]} />,
  });
  shots.push({
    id: "C3-screen", from: C.s3screen, to: C.s3b, look: "day", ink: false, bloom: 0.3,
    cam: [{ f: C.s3screen, pos: (f) => povCam(povK(f))(f).pos, look: (f) => povCam(povK(f))(f).look, fov: 40 }],
    dof: { blur: 14, focus: (f) => povCam(povK(f))(f).dist },
    scene: ({ f }) => <S3Scene f={f} target={[HP[0], 1, HP[2]]} />,
  });
  // ---------------------------------------------------------------- s3b: the cell site
  const L = TOWER.led;
  const s3bLook = (f: number): V3 => mix3([0.15, 6.4, -1.4], [L[0] + 0.06, L[1] - 0.12, L[2] - 0.25], ease.inOut((f - C.s3b) / 34));
  shots.push({
    id: "C3b-site", from: C.s3b, to: C.s4, xfade: 12, look: "day", ink: false, bloom: 0.55,
    cam: [{ f: C.s3b, pos: dolly([2.85, 0.75, 4.0], [L[0] + 0.24, L[1] + 0.06, L[2] + 0.72], C.s3b, C.s4 + 8), look: s3bLook, fov: 50 }],
    dof: { blur: (f) => mix(2, 10, ss(C.s3b + 10, C.s3b + 50, f)), focus: (f) => mix3([0.2, 5.5, -1.4], L, ss(C.s3b + 4, C.s3b + 36, f)) },
    scene: ({ f }) => <RoofSite f={f} led={ledAt(f)} target={[0.8, 1.6, -0.2]} />,
  });
  // ---------------------------------------------------------------- s4: the power plant
  shots.push({
    id: "C4-room", from: C.s4, to: C.s4hall, xfade: 12, look: "sunset", grade: "interior", ink: false, bloom: 0.6,
    cam: [{ f: C.s4, pos: dolly([0.45, 1.4, 1.75], [0.2, 1.36, 0.75], C.s4, C.s4hall + 10), look: dolly([-4.7, 1.78, 1.0], [-4.7, 1.8, 0.2], C.s4, C.s4hall + 10), fov: 50 }],
    dof: { blur: 6, focus: [-4.6, 1.8, 0.6] },
    scene: ({ f }) => <PlantSet f={f} s={plantAt(f)} target={[-3, 1.2, 0]} />,
  });
  const CP = COUPLING;
  shots.push({
    id: "C4-hall", from: C.s4hall, to: C.s4end, look: "sunset", grade: (f) => ({ from: "interior", to: "night", t: ss(EV.hallOff[0], EV.roomOff + 3, f) }), ink: false, bloom: 0.65,
    cam: [{ f: C.s4hall, pos: dolly([2.5, 1.8, -2.3], [2.35, 1.75, -2.75], C.s4hall, C.s4end + 8), look: dolly([0, -1.5, -20], [-0.1, -1.6, -20.5], C.s4hall, C.s4end + 8), fov: 48 }],
    dof: { blur: 5, focus: [CP[0], CP[1], CP[2]] },
    scene: ({ f }) => <PlantSet f={f} s={plantAt(f)} target={[0, 0, -14]} />,
  });
  // ---------------------------------------------------------------- s6b: the pumps
  const G = PUMPS.gauge;
  shots.push({
    id: "C6b-pumps", from: C.s6b, to: C.s6bEnd, xfade: 12, look: "day", ink: false, bloom: 0.5,
    cam: [{ f: C.s6b, pos: dolly([-8.75, 1.6, 6.3], [-8.3, 1.52, 5.6], C.s6b, C.s6bEnd + 10), look: dolly([-2.0, 1.1, -0.2], [-2.5, 1.3, 0.6], C.s6b, C.s6bEnd + 10), fov: 46 }],
    dof: { blur: 9, focus: (f) => mix3([PUMPS.xs[1], PUMPS.shaftY, 1.2], G, ss(EV.gaugeDrop - 6, EV.gaugeDrop + 4, f)) },
    scene: ({ f }) => <PumpHall f={f} s={pumpsAt(f)} target={[-1.5, 1, 0]} />,
  });
  return shots;
}
