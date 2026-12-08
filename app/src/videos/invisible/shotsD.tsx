// What If 02 "Invisible", segment 4 [SEG.area, SEG.finale): Area 51 (owner: agent D, this file + shotsD_plan.ts; the
// sets live in world/inv/area51*.tsx, the aliens in cast/aliens.tsx). Ten shots, each one slow continuous camera move:
//  D1 "Then the big one: Area 51": the desert gate at sunset, the glass hero walks in and ducks under the barrier.
//  D2 "You slip past guard after guard": tiptoeing past a line of guards; one sneezes right in his face; he freezes.
//  D3 "deeper and deeper underground": the cargo lift going down, the shaft lights rushing up; the white corridor.
//  D4 "The last door opens...": the heavy round door rolls aside, blue light spills on him; he gulps.
//  D5 "and inside, a room full of aliens": a lab; six stern aliens (armour, blasters, scanners) round a test rig
//     where a probe zaps a glowing green crystal in a glass tube; readout screens.
//  D6 "They all turn": every head snaps round at once (from the door, his point of view).
//  D7 "and look straight at you": his terrified face.
//  D8 "Turns out, they don't see light. They see heat.": their point of view; he waves "can you see me?", the picture
//     melts into the heat view, he glows orange-white.
//  D9 "And to them, you're glowing like a light bulb": over zed's shoulder: he looks at his glowing hands, a nervous
//     smile; they raise their blasters (charge-up) and come at him.
//  D10 "So you run again": the chase: he spins and sprints down the corridor toward the lens, bolts fly past and spark
//     on the walls, the alarm beacon spins, the round door rolls shut and SLAMS between him and them.
import React from "react";
import type { Shot } from "../../engine/Stage";
import { dolly, glide, orbit } from "../../engine/camera";
import { You } from "../../cast/You";
import { Alien } from "../../cast/aliens";
import { HeatGlow } from "../../world/thermal";
import { NightBase, BASE, jeepPath } from "../../world/inv/area51_base";
import { JEEP_SEAT } from "../../world/inv/area51_vehicles";
import { LabSet, LiftShaft, RIG } from "../../world/inv/area51_lab";
import { BoltsFX } from "../../world/inv/area51_fx";
import { JETFLY } from "../../world/inv/area51_base";
import { SEG } from "./timeline";
import { alienD, B, beaconAt, doorOpen, GUARDS, guardD, gateGuardD, GATE_GUARDS, DRIVER, driverPose, SQUAD, squadD, heatAt, heroChest, heroD, heroHand, heroHead, HOT, lerp, lerp3, liftDrop, S, STANDS, TABLE, V3, zapAt, bolts, alienPlace, AL, BOLT_PLAN, ADV } from "./shotsD_plan";
import type { Leg } from "./shotsD_plan";

// ---------------------------------------------------------------- cast in the shots
/** the hero: glass (invisible) in the normal picture; in the aliens' heat view a hot print figure with a warm halo */
const Hero: React.FC<{ f: number; heat?: number; hands?: boolean; at?: Leg }> = ({ f, heat = 0, hands = false, at }) => {
  const h = heroD(f, at);
  const hot = heat > 0.001;
  return (
    <>
      <You spec={hot ? HOT : undefined} invisible={hot ? 1 - heat : 1} light={hot ? { gain: lerp(0.8, 1.3, heat), tint: lerp(0.4, 0, heat) } : undefined}
        pose={h.pose} t={h.t} expr={h.expr} look={h.look} position={h.pos} rotationY={h.rotY} seed={7} />
      {hot ? <HeatGlow at={heroChest(f)} size={2.2} amount={1.7 * heat} /> : null}
      {hot && hands ? <HeatGlow at={heroHand(f, 1)} size={0.45} amount={1.6 * heat} /> : null}
      {hot && hands ? <HeatGlow at={heroHand(f, -1)} size={0.45} amount={1.6 * heat} /> : null}
    </>
  );
};
const SOLDIER_LIGHT = { gain: 0.95, tint: 0.4 };
const Guards: React.FC<{ f: number }> = ({ f }) => (
  <>
    {GUARDS.map((g, i) => {
      const s = guardD(i, f);
      return <You key={i} spec={g} scale={g.height} seed={31 + i * 7} pose={s.pose} t={s.t} expr={s.expr} look={s.look} position={s.pos} rotationY={s.rotY} light={SOLDIER_LIGHT} />;
    })}
  </>
);
/** the two guards at the gate (D1): facing out to the desert; they glance up at the jet */
const GateGuards: React.FC<{ f: number }> = ({ f }) => (
  <>
    {GATE_GUARDS.map((g, i) => {
      const s = gateGuardD(i, f);
      return <You key={i} spec={g} scale={g.height} seed={71 + i * 7} pose={s.pose} t={s.t} expr={s.expr} look={s.look} position={s.pos} rotationY={s.rotY} light={SOLDIER_LIGHT} />;
    })}
  </>
);
/** the squad jogging across the apron (D1a) */
const Squad: React.FC<{ f: number }> = ({ f }) => (
  <>
    {SQUAD.map((g, k) => { const s = squadD(k, f); return <You key={k} spec={g} scale={g.height} seed={51 + k * 5} pose="jog" t={s.t} expr="determined" position={s.pos} rotationY={0} light={SOLDIER_LIGHT} />; })}
  </>
);
/** the patrol jeep's driver (seated, hands on the wheel), riding with the jeep */
const Driver: React.FC<{ f: number }> = ({ f }) => {
  const j = jeepPath(f), r = (j.yaw * Math.PI) / 180;
  const p: V3 = [j.position[0] + Math.cos(r) * JEEP_SEAT[0] + Math.sin(r) * JEEP_SEAT[2], 0.26, j.position[2] - Math.sin(r) * JEEP_SEAT[0] + Math.cos(r) * JEEP_SEAT[2]];
  return <You spec={DRIVER} seed={91} pose={driverPose} t={f / 30} expr="neutral" position={p} rotationY={j.yaw} light={SOLDIER_LIGHT} />;
};
const Aliens: React.FC<{ f: number; heat?: number; only?: number[] }> = ({ f, heat = 0, only }) => (
  <>
    {STANDS.map((_, i) => (only && !only.includes(i) ? null : <Alien key={i} {...alienD(i, f, heat)} seed={11 + i * 5} />))}
  </>
);

/** the lab (room + round door + corridor) with the aliens and the hero */
const Lab: React.FC<{ f: number; aliens?: boolean; hero?: boolean; fx?: boolean; key0?: Partial<{ az: number; el: number; keyI: number }> }> = ({ f, aliens = true, hero = true, fx = false, key0 }) => {
  const heat = heatAt(f);
  return (
    <>
      <LabSet f={f} door={doorOpen(f)} thermal={heat} beacon={beaconAt(f)} zap={zapAt(f)} rig={key0} />
      {aliens ? <Aliens f={f} heat={heat} /> : null}
      {hero ? <Hero f={f} heat={heat} hands={f >= S.hands} /> : null}
      {fx ? <BoltsFX f={f} bolts={bolts()} /> : null}
    </>
  );
};

// ---------------------------------------------------------------- the shots
export function shotsDArea(): Shot[] {
  const tc: V3 = [TABLE[0], 1.02, TABLE[2]];
  const heroAt = (dy: number, at?: Leg) => (f: number): V3 => { const p = heroD(f, at).pos; return [p[0], dy, p[2]]; };
  return [
    {
      // D1a "Then the big one": the base at night - a slow truck across the apron: a tank in the foreground, a squad
      // jogging past, a jet parked in front of the floodlit hangar (another inside), searchlights sweeping the sky
      id: "D1a-base", from: S.base, to: S.gate, xfade: 12, look: "night", ink: false, bloom: 0.7,
      cam: [{ f: S.base, pos: dolly([-5.6, 7.2, -3.2], [-4.0, 6.5, -4.9], S.base, S.gate + 10), look: dolly([13.5, 1.4, -26.0], [14.2, 1.1, -26.6], S.base, S.gate + 10), fov: 46 }],
      dof: { blur: 2, focus: [9, 1.5, -19] },
      scene: ({ f }) => (
        <>
          <NightBase f={f} target={[10, 1, -20]} shadowSize={22} />
          <Squad f={f} />
        </>
      ),
    },
    {
      // D1b "Area 51": the gate from inside, a slow pull-back as he walks in under the barrier between the two guards;
      // a jet makes a low pass across the desert beyond the fence, the patrol jeep drives along it (the sign stays
      // below the title band)
      id: "D1b-gate", from: S.gate, to: S.guards, xfade: 10, look: "night", ink: false, bloom: 0.7,
      cam: [{ f: S.gate, pos: dolly([-0.55, 1.75, -8.0], [-0.75, 1.85, -9.8], S.gate, S.guards + 10), look: dolly([0.1, 2.3, 0.0], [0.05, 2.1, -1.0], S.gate, S.guards + 10), fov: 44 }],
      dof: { blur: 3, focus: heroAt(1.3, "gate") },
      scene: ({ f }) => (
        <>
          <NightBase f={f} target={[0, 1, 0]} shadowSize={14} jetFly jeep />
          <GateGuards f={f} />
          <Driver f={f} />
          <Hero f={f} at="gate" />
        </>
      ),
    },
    {
      // D2 the guards: in line with the formation, trucking back as he tiptoes toward the lens past rank after rank;
      // the hangar, the jets and a tank floodlit behind them, the patrol jeep crossing; the sneeze
      id: "D2-guards", from: S.guards, to: S.lift, xfade: 12, look: "night", ink: false, bloom: 0.65,
      cam: [{ f: S.guards, pos: dolly([-9.6, 1.55, -25.2], [-10.4, 1.5, -25.25], S.guards, S.lift + 10), look: dolly([-2.6, 1.3, -26.6], [-3.4, 1.26, -26.6], S.guards, S.lift + 10), fov: 34 }],
      dof: { blur: 3.5, focus: heroAt(1.3, "guards") },
      scene: ({ f }) => (
        <>
          <NightBase f={f} target={[-2, 1, -26]} shadowSize={12} />
          <Guards f={f} />
          <Hero f={f} at="guards" />
        </>
      ),
    },
    {
      // D3 the cargo lift: riding down with him, the shaft lamps rush up past him, the white corridor rises behind
      id: "D3-lift", from: S.lift, to: S.door, xfade: 10, look: "night", ink: false, bloom: 0.6,
      cam: [{ f: S.lift, pos: dolly([0.15, 1.62, 3.7], [-0.05, 1.55, 3.3], S.lift, S.door), look: dolly([-1.0, 1.3, -0.6], [-1.0, 1.25, -0.6], S.lift, S.door), fov: 42 }],
      dof: { blur: 8, focus: [-1.25, 1.45, -0.35] },
      scene: ({ f }) => (
        <>
          <LiftShaft f={f} drop={liftDrop(f)} />
          <Hero f={f} at="lift" />
        </>
      ),
    },
    {
      // D4 the round door: from inside the room it rolls aside and the blue light falls on him in the white corridor
      id: "D4-door", from: S.door, to: S.room, look: "night", ink: false, bloom: 0.6,
      cam: [{ f: S.door, pos: dolly([0.25, 1.42, 0.55], [0.15, 1.4, 1.2], S.door, S.room), look: dolly([0, 1.3, 5.0], [0.02, 1.35, 5.2], S.door, S.room), fov: 54 }],
      dof: { blur: 5, focus: (f) => (f < B.door0 + 6 ? [0, 1.3, 4.0] : [0.05, 1.45, 6.1]) as V3 },
      scene: ({ f }) => <Lab f={f} key0={{ az: 180, el: 30 }} />,
    },
    {
      // D5 the lab: a slow high orbit round the test rig: the aliens watch the probe zap the specimen (two pulses)
      id: "D5-room", from: S.room, to: S.turn, look: "night", ink: false, bloom: 0.6,
      cam: [{ f: S.room, pos: orbit([TABLE[0], 0, TABLE[2]], 3.3, 2.6, 56, 74, S.room, S.turn), look: dolly([-0.25, 0.85, -0.75], [-0.3, 0.87, -0.8], S.room, S.turn), fov: 50 }],
      dof: { blur: 4, focus: tc },
      scene: ({ f }) => <Lab f={f} hero={false} />,
    },
    {
      // D6 they all turn: from the door (his eyes), every head snaps round at once; the readout screens behind
      id: "D6-turn", from: S.turn, to: S.terror, look: "night", ink: false, bloom: 0.6,
      cam: [{ f: S.turn, pos: dolly([0.12, 1.62, 3.4], [0.1, 1.58, 3.05], S.turn, S.terror), look: dolly([0, 1.15, -0.7], [0, 1.17, -0.6], S.turn, S.terror), fov: 46 }],
      dof: { blur: 4, focus: tc },
      scene: ({ f }) => <Lab f={f} hero={false} />,
    },
    {
      // D7 his face: terror, a step back
      id: "D7-terror", from: S.terror, to: S.ots, look: "night", ink: false, bloom: 0.55,
      cam: [{ f: S.terror, pos: dolly([0.28, 1.5, 1.55], [0.2, 1.5, 1.95], S.terror, S.ots), look: dolly([0.0, 1.52, 3.6], [0.0, 1.54, 3.6], S.terror, S.ots), fov: 34 }],
      dof: { blur: 10, focus: () => heroHead(S.terror + 20) },
      scene: ({ f }) => <Lab f={f} key0={{ az: 200, el: 28 }} />,
    },
    {
      // D8 their point of view from the rig: he waves "can you see me?"; the picture melts into the heat view
      id: "D8-heat", from: S.ots, to: S.hands, look: "night", ink: false, bloom: (f) => 0.55 + 0.25 * heatAt(f),
      cam: [{ f: S.ots, pos: dolly([0.05, 1.36, 0.5], [0.04, 1.38, 0.95], S.ots, S.hands), look: dolly([0.02, 1.25, 3.4], [0.02, 1.3, 3.4], S.ots, S.hands), fov: 42 }],
      dof: { blur: 5, focus: [0, 1.3, 3.6] },
      scene: ({ f }) => <Lab f={f} key0={{ az: 195, el: 30 }} />,
    },
    {
      // D9 the light bulb, from behind the two guards (heat view): he looks at his glowing hands, a nervous smile; they
      // raise their blasters (hot) and come at him - a slow push forward with them
      id: "D9-bulb", from: S.hands, to: S.run, look: "night", ink: false, bloom: 0.8,
      cam: [{ f: S.hands, pos: dolly([0.06, 1.45, -0.02], [0.04, 1.42, 0.5], S.hands, S.run + 6), look: (f) => { const h = heroHead(Math.min(f, S.run - 1)); return [h[0], h[1] - 0.28, h[2]] as V3; }, fov: 50 }],
      dof: { blur: 5, focus: [0, 1.4, 3.65] },
      scene: ({ f }) => <Lab f={f} key0={{ az: 195, el: 30 }} />,
    },
    {
      // D10 the chase: down the white corridor toward the lens; bolts from the room fly past him and spark on the walls;
      // the round door rolls shut and slams between him and them (runs on under the finale's dissolve)
      id: "D10-run", from: S.run, to: SEG.finale, look: "night", ink: false, bloom: 0.7,
      cam: [{ f: S.run, pos: dolly([-0.42, 1.5, 8.4], [-0.32, 1.42, 12.9], S.run, S.end + 12), look: (f) => { const z = heroD(Math.min(f, S.end + 12)).pos[2]; return [0.0, 1.22, z - 0.4] as V3; }, fov: 42 }],
      dof: { blur: 4, focus: heroAt(1.3) },
      scene: ({ f }) => <Lab f={f} fx key0={{ az: 15, el: 35 }} />,
    },
  ];
}
// keep the frame tags the sound pass needs next to the shots
export const D_EVENTS = {
  tankTurret: [880, 990], jetFlyover: JETFLY.over, duck: B.duck, sneeze: B.sneeze, liftStop: B.liftStop, doorRoll: B.door0, gulp: B.gulp,
  zap: [B.zap1, B.zap2], turn: B.turn, heat: B.heat0, raise: B.raise, alarm: B.alarm, advance: ADV.f0, run: S.run,
  bolts: BOLT_PLAN.map((b) => b.f0), doorClose: B.close0, doorSlam: B.close1,
};
