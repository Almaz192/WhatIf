// What If 02 "Invisible", segment 3 [SEG.store, SEG.area): the night convenience store (owner: agent C, this file +
// shotsC_plan.ts; the set lives in world/inv/store*.tsx). Six shots, each one slow continuous camera move:
//  C1 "Next, a store. You open the cash register": down the main aisle to the till; the cashier stocks the gum wall
//     with his back turned, the glass hero glances at him, presses the big green key - ding, the drawer pops.
//  C2 "and grab a pile of money": close on the drawer, both hands scoop the notes and press them to his chest (glee).
//  C3 "But money isn't invisible": he turns to sneak off; the cashier turns round to a stack of money hanging in the
//     air, drops his gum pack; both freeze ("uh-oh").
//  C4 "Every camera in the store": the security monitor behind the till - 4 LIVE camera windows, each filming the
//     stack floating down the aisle by itself (the cameras do not see him).
//  C5 "films a stack of cash floating down the aisle by itself": a ceiling camera in the foreground whirrs round to
//     follow the money; he sees it and his face drops; a note flutters off.
//  C6 "So you run": outside on the sidewalk, the sliding doors part, the money bursts out with notes streaming behind
//     it; the cashier stands in the aisle with his mouth open. Runs on under the next segment's 12-frame dissolve.
import React, { useRef } from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { dolly } from "../../engine/camera";
import { useStage } from "../../engine/context";
import { You, YouSpec, YOU } from "../../cast/You";
import { StoreSet } from "../../world/inv/storeSet";
import { STORE, V3 } from "../../world/inv/storeLayout";
import { Bills, Boxes, Clock, DeskFan, DomeCam, Fly, flutterMatrix, GumPack, handful, LightPool, Monitor, Register, SecCam, SlidingDoors, TrashCan } from "../../world/inv/storeProps";
import { C, cashierAt, cctvViews, doorsAt, drawerAt, drawerCashAt, DROPS, EV, handfulFrames, heroAt, pressAt, sc2Aim, trackAim } from "./shotsC_plan";

/** the cashier: the hero model in a mustard store vest over a cream shirt, beard, a bit broader */
const CASHIER: YouSpec = {
  ...YOU, skin: "#c98c5d", hair: "#2b1d16", hairDots: "#1a100b", beard: "#2b1d16", top: "jacket", hoodie: "#c9862a", top2: "#f3ece0",
  jeans: "#3a3f4f", shoe: "#2b1e18", sole: "#3a2a22", accent: "#2f8a83", build: 1.12, height: 1.0,
};
const SC = STORE.secCams;
const GRADE_IN = { from: "interior" as const, to: "bank" as const, t: 0.5 };

type Light = "in" | "out";
const InteriorLights: React.FC<{ target: V3; shadow?: number }> = ({ target, shadow = 7 }) => (
  <>
    <LookRig look="interior" keyColor="#f4f7ff" keyI={2.2} sky="#f6f4ee" ground="#9a958c" fillI={1.05} bg="#0d1428" envI={0.55}
      sunWorld={[0.22, 1, 0.42]} target={target} shadowSize={shadow} />
    <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={0.55} rotation={40} />
    <pointLight position={[3.9, 1.3, 0.4]} color="#dceaff" intensity={4} distance={6} decay={2} />
    <pointLight position={[2.05, 1.7, -5.75]} color="#ff5a9a" intensity={0.9} distance={2.6} decay={2} />
  </>
);
const OutsideLights: React.FC<{ target: V3 }> = ({ target }) => (
  <>
    <LookRig look="night" keyColor="#fff1dc" keyI={2.4} sky="#28365e" ground="#141823" fillI={0.55} bg="#0a1124" envI={0.3}
      sunWorld={[0.12, 0.42, -1]} target={target} shadowSize={9} />
    <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={0.3} rotation={40} />
    <pointLight position={[-1.0, 2.4, 3.2]} color="#f4f7ff" intensity={6} distance={7} decay={2} />
    {/* the ceiling troffers inside: the back of the store reads lit behind his head as he comes out */}
    <pointLight position={[-1.0, 2.6, 0.2]} color="#f4f7ff" intensity={9} distance={9} decay={2} />
    <pointLight position={[-0.6, 2.6, -3.6]} color="#f4f7ff" intensity={9} distance={8} decay={2} />
    <pointLight position={[5.5, 4.6, 9.4]} color="#ffb060" intensity={14} distance={16} decay={2} />
  </>
);

/** the whole store at frame f: set, props, cashier, hero (glass), money, life */
const StoreScene: React.FC<{ f: number; light: Light; target: V3; monitorRes?: number; shadow?: number }> = ({ f, light, target, monitorRes = 120, shadow }) => {
  const st = useStage();
  const heroRef = useRef<THREE.Group>(null);
  const t = f / 30;
  const h = heroAt(f), c = cashierAt(f);
  const fr = handfulFrames(h);
  const sp = 1 + 0.35 * h.hug;
  const notes = [...handful(fr[0], h.notes[0], 5, sp), ...handful(fr[1], h.notes[1], 9, sp)];
  const flutter = DROPS.map((d) => flutterMatrix(d, f)).filter((m): m is THREE.Matrix4 => m !== null);
  const [pan, tilt] = sc2Aim(f);
  const a1 = trackAim(SC.sc1, f), a3 = trackAim(SC.sc3, f);
  const res = Math.max(48, Math.round(monitorRes * (st.pxH / 1920)));
  return (
    <>
      {light === "in" ? <InteriorLights target={target} shadow={shadow} /> : <OutsideLights target={target} />}
      <StoreSet />
      <Register drawer={drawerAt(f)} press={pressAt(f)} cash={drawerCashAt(f)} />
      <SlidingDoors open={doorsAt(f)} />
      <SecCam pos={SC.sc1.pos as V3} pan={a1[0]} tilt={a1[1]} />
      <SecCam pos={[SC.sc2.pos[0], SC.sc2.pos[1], SC.sc2.pos[2]]} pan={pan} tilt={tilt} />
      <SecCam pos={SC.sc3.pos as V3} pan={a3[0]} tilt={a3[1]} />
      <DomeCam pos={SC.sc4.pos as V3} />
      <Monitor views={cctvViews(f)} hide={heroRef} res={res} frame={f} />
      <Clock />
      <Boxes items={[{ p: [-3.2, 0, -5.72], yaw: 12 }, { p: [-3.15, 0.37, -5.7], yaw: -8, s: 0.8 }, { p: [2.25, 0, -5.6], yaw: 30 }]} />
      <TrashCan p={[1.6, -0.04, 5.75]} yaw={-20} />
      <DeskFan pos={[2.75, 0.95, -5.3]} yaw={-140} t={t} />
      <Fly center={[-1.6, 2.2, -2.6]} t={t} r={0.25} seed={2} />
      <Fly center={[0.3, 1.9, 5.3]} t={t} r={0.12} seed={5} />
      {/* the cashier and his gum pack */}
      <You spec={CASHIER} scale={CASHIER.height} seed={13} pose={c.pose} t={c.t} expr={c.expr} look={c.look} blink={c.blink} position={c.pos} rotationY={c.rotY} reachL={c.reachL} reachR={c.reachR} />
      {c.gum ? <GumPack m={c.gum} /> : null}
      {/* the hero (glass: the people in the shot cannot see him; the security cameras never film him) */}
      <group ref={heroRef}>
        <You invisible={1} pose={h.pose} t={h.t} expr={h.expr} look={h.look} position={h.pos} rotationY={h.rotY} reachL={h.reachL} reachR={h.reachR} />
      </group>
      <Bills mats={[...notes, ...flutter]} max={120} />
      {light === "out" ? <LightPool /> : null}
    </>
  );
};

// ---------------------------------------------------------------- the shots
const fovOf = (fov: number) => fov;
export function shotsCStore(): Shot[] {
  const till = STORE.heroAtTill;
  const shots: Shot[] = [];
  // C1: down the main aisle to the till (gondolas either side), easing in on the hero at the register
  shots.push({
    id: "C1-aisle", from: C.s1, to: C.s2, xfade: 12, look: "interior", grade: GRADE_IN, ink: false, bloom: 0.55,
    cam: [{ f: C.s1, pos: dolly([-0.08, 1.32, 0.35], [-0.5, 1.82, -1.25], C.s1, C.s2 + 4), look: dolly([-0.86, 1.18, -4.6], [-0.78, 1.24, -4.5], C.s1, C.s2 + 4), fov: fovOf(44) }],
    dof: { blur: (f) => 4 + 6 * Math.min(1, (f - C.s1) / 70), focus: [till[0], 1.3, till[2]] },
    scene: ({ f }) => <StoreScene f={f} light="in" target={[-0.6, 1, -4.2]} monitorRes={120} />,
  });
  // C2: the drawer and his hands from his left front (his head against the plain wall left of the back shelf)
  shots.push({
    id: "C2-grab", from: C.s2, to: C.s3, look: "interior", grade: GRADE_IN, ink: false, bloom: 0.5,
    cam: [{ f: C.s2, pos: dolly([1.22, 1.76, -2.86], [1.06, 1.72, -3.04], C.s2, C.s3), look: dolly([-0.8, 1.32, -4.4], [-0.82, 1.34, -4.45], C.s2, C.s3), fov: 40 }],
    dof: { blur: 12, focus: [-0.82, 1.15, -4.35] },
    scene: ({ f }) => <StoreScene f={f} light="in" target={[-0.8, 1, -4.4]} shadow={5} />,
  });
  // C3: the two-shot: he turns to sneak off, the cashier turns round to the floating money behind him
  shots.push({
    id: "C3-turn", from: C.s3, to: C.s4, look: "interior", grade: GRADE_IN, ink: false, bloom: 0.5,
    cam: [{ f: C.s3, pos: dolly([-2.75, 1.5, -3.0], [-2.55, 1.47, -3.22], C.s3, C.s4), look: dolly([0.02, 1.26, -5.02], [0.06, 1.26, -5.02], C.s3, C.s4), fov: 42 }],
    dof: { blur: 8, focus: [-0.6, 1.3, -4.7] },
    scene: ({ f }) => <StoreScene f={f} light="in" target={[0, 1, -4.8]} shadow={5} />,
  });
  // C4: the security monitor behind the till: 4 live windows, the money floating down the aisle
  const mo = STORE.monitor.pos;
  shots.push({
    id: "C4-monitor", from: C.s4, to: C.s5, look: "interior", grade: GRADE_IN, ink: false, bloom: 0.45,
    cam: [{ f: C.s4, pos: dolly([mo[0] - 0.22, 1.74, mo[2] + 2.36], [mo[0] - 0.1, 1.86, mo[2] + 2.0], C.s4, C.s5), look: dolly([mo[0] - 0.02, mo[1] - 0.04, mo[2]], [mo[0], mo[1] - 0.03, mo[2]], C.s4, C.s5), fov: 36 }],
    dof: { blur: 7, focus: [mo[0], mo[1], mo[2]] },
    scene: ({ f }) => <StoreScene f={f} light="in" target={[0.3, 1.6, -5.6]} monitorRes={360} shadow={5} />,
  });
  // C5: under the front ceiling camera: it turns to follow the money coming down the aisle toward us
  shots.push({
    id: "C5-ceilingcam", from: C.s5, to: C.s6, look: "interior", grade: GRADE_IN, ink: false, bloom: 0.5,
    cam: [{ f: C.s5, pos: dolly([-0.3, 1.92, 4.45], [-0.38, 1.88, 4.2], C.s5, C.s6), look: dolly([-0.92, 1.62, -0.4], [-0.95, 1.7, 1.6], C.s5, C.s6), fov: 50 }],
    dof: { blur: 7, focus: (f) => { const p = heroAt(f).pos; return [p[0], 1.3, p[2]] as V3; } },
    scene: ({ f }) => <StoreScene f={f} light="in" target={[-1, 1, 1.5]} shadow={8} />,
  });
  // C6: outside on the sidewalk, the doors part and the money bursts out, notes streaming behind
  shots.push({
    id: "C6-doors", from: C.s6, to: C.end, look: "night", ink: false, bloom: 0.6,
    cam: [{ f: C.s6, pos: dolly([-0.05, 1.12, 9.6], [0.2, 1.05, 9.25], C.s6, C.end + 12), look: dolly([-1.05, 1.35, 4.6], [-1.5, 1.25, 5.6], C.s6, C.end + 12), fov: 50 }],
    dof: { blur: 6, focus: (f) => { const p = heroAt(f).pos; return [p[0], 1.2, Math.max(p[2], 4.6)] as V3; } },
    scene: ({ f }) => <StoreScene f={f} light="out" target={[-1, 0.8, 5.5]} />,
  });
  void EV;
  return shots;
}
