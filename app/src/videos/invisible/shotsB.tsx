// What If 02 "Invisible", segment 2 [SEG.arena, SEG.store): the NBA Finals (owned by agent B; beats in shotsB_plan.tsx).
// 1 the arena opens: a slow crane down from the rafters (end-wall board, banners, the light ring, a packed gold crowd)
//   to the glass hero walking out of the players' tunnel, looking up in wonder ("NBA Finals");
// 2 side 3/4: he duck-walks under the arm of a guard scanning a fan's wristband ("security");
// 3 front-on: he drops into the empty courtside seat between two VIPs, rubbing his hands ("courtside");
// 4 low under the rim: a FOXES star dunks, the rim bends, the net snaps, the arena erupts;
// 5 3/4: the star jogs past the courtside row with his hand out, the hero slaps it ("high-five"), the star stops and
//   stares at his palm and at the "empty" seat while the hero laughs;
// 6 front-on: the VIP checks his phone, the hero leans over to peek ("two seats like this");
// 7 over the VIP's shoulder: the ticket app, one big total; on "dollars" the hero turns to the viewer, gasping;
// 8 front-on: "you paid nothing" - he leans back, hands behind his head, then tosses the VIP's popcorn into his mouth.
import React from "react";
import type { Shot } from "../../engine/Stage";
import type { CamKey, V3 } from "../../engine/camera";
import { crane, dolly, glide, tween } from "../../engine/camera";
import { LookRig } from "../../engine/rig";
import type { GradeParams } from "../../engine/grade";
import { RUN, You } from "../../cast";
import { youMouth } from "../../cast/You";
import { Arena } from "../../world/inv/arena";
import { ArenaCrowd, floorKey, setCrowd } from "../../world/inv/arenaCrowd";
import { seatX } from "../../world/inv/arenaBowl";
import {
  ARENA_PEOPLE, ArenaWho, Ball, Kernel, PLAYERS, Phone, PopcornBucket, Scanner, Wristband, handMatrix, seatPlace, sitPose, sstep, toPerson,
} from "../../world/inv/arenaCast";
import * as THREE from "three";
import {
  B, FAN, GUARD, HERO_K, HERO_SEAT, REVEAL, ROW_A, ROW_B, SLAM, SLAP, STAR_Z, VIP1_K, VIP2_K, VIP1_SEAT, VIP2_SEAT, boardAt, cheerAt, exciteAt,
  hero1, hero2, hero3, hero5, hero6, hero7, hero8, POP, seatAct, seatPose, starDunk, starRun, HeroState,
} from "./shotsB_plan";
import { W } from "./timeline";

// ---------------------------------------------------------------- look: deep arena blacks, warm court, cool air
const ID = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];
const ARENA_GRADE: GradeParams = {
  ky: ID.map((v, i) => +(v + [0, -0.016, -0.026, 0.0, 0.024, 0.012, 0][i]).toFixed(4)),
  sat: [1.04, 1.14, 1.06], tintS: [0.03, -0.006], tintM: [-0.004, 0.006], tintH: [-0.014, 0.008], vig: [0.24, 0.38],
};

// ---------------------------------------------------------------- the set: light, arena, crowd
const ArenaSet: React.FC<{ f: number; target: V3; shadow?: number; skip?: string[]; beams?: boolean; az?: number; el?: number; keyI?: number }> = ({ f, target, shadow = 5, skip = [], beams = true, az = 150, el = 54, keyI = 2.5 }) => {
  setCrowd(f / 30, exciteAt(f), cheerAt(f));
  const net = sstep(SLAM, SLAM + 2, f) * (1 - sstep(SLAM + 4, SLAM + 12, f));
  const dip = sstep(SLAM + 1, SLAM + 3, f) * (1 - sstep(SLAM + 7, SLAM + 10, f));
  return (
    <>
      <LookRig look="interior" keyColor="#fff1de" keyI={keyI} az={az} el={el} sky="#5d6c92" ground="#80552e" fillI={0.9}
        bg="#06070b" fog={["#0e111a", 40, 170]} envI={0.6} target={target} shadowSize={shadow} />
      <Arena board={boardAt(f)} ribbon={f * 0.06} net={net} rimDip={dip} beams={beams} />
      <ArenaCrowd skip={skip} />
    </>
  );
};

// ---------------------------------------------------------------- people
const HERO: React.FC<{ h: HeroState }> = ({ h }) => (
  <You invisible={1} pose={h.pose} t={h.t} expr={h.expr} look={h.look} position={h.position} rotationY={h.rotationY} reachL={h.reachL} reachR={h.reachR} />
);
/** the courtside people of the near side for chairs ks (rows A and B) with their acts; the hero's chair is skipped */
const Courtside: React.FC<{ f: number; ks: number[]; rows?: ("A" | "B")[] }> = ({ f, ks, rows = ["A", "B"] }) => (
  <>
    {rows.flatMap((row) => ks.map((k) => {
      const who = (row === "A" ? ROW_A : ROW_B)[k];
      if (!who || (row === "B" && k === HERO_K)) return null; // the chair behind the hero stays empty (no face through his glass head)
      const sp = ARENA_PEOPLE[who], act = seatAct(who, k, row, f), pl = seatPlace(seatX(k), 1, row);
      const sway = Math.sin(f / 30 * 0.7 + k * 1.3) * 10;
      return <You key={`${row}${k}`} spec={sp} pose={seatPose(act, f, k + (row === "B" ? 11 : 0))} t={f / 30 + k} seed={k * 3 + (row === "B" ? 50 : 0)}
        expr={act === "cheer" ? "shout" : act === "clap" ? "laugh" : "neutral"} look={[sway, act === "cheer" ? 10 : 0, 0]}
        position={pl.position} rotationY={pl.rotationY} scale={sp.height ?? 1} />;
    }))}
  </>
);
/** crowd keys rendered as full people (so the lite crowd leaves those chairs out) */
const skipKeys = (ks: number[], rows: ("A" | "B")[] = ["A", "B"]) => [floorKey(1, "A", 26), ...rows.flatMap((r) => ks.map((k) => floorKey(1, r, k)))];

/** the two VIPs with their props: VIP1 (phone) on the hero's left, VIP2 (popcorn) on his right */
const vipPlaced = (who: "vip1" | "vip2", f: number) => {
  const k = who === "vip1" ? VIP1_K : VIP2_K, seat = who === "vip1" ? VIP1_SEAT : VIP2_SEAT, sp = ARENA_PEOPLE[who];
  return { pose: seatPose(seatAct(who, k, "A", f), f, k), t: f / 30, position: seat.position, rotationY: seat.rotationY, scale: sp.height ?? 1 };
};
/** where VIP2's bucket stands (on his left thigh, world) */
const bucketAt = (): V3 => { const p = VIP2_SEAT.position; return [p[0] - 0.13, 0.66, p[2] - 0.3]; };
/** VIP1's local frame (seated facing -z): local (x, y, z) -> world */
const vip1W = (l: V3): V3 => { const p = VIP1_SEAT.position; return [p[0] - l[0], l[1], p[2] - l[2]]; };
/** the phone in VIP1's hands: chest height, the screen tilted up toward his face (world matrix) */
const PHONE_C: V3 = [0, 0.99, 0.5], PHONE_S = 1.45;   // a big phone (cartoon hands are big): the screen shows above his thumbs
const phoneMatrix = () => {
  const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(PHONE_S, 0, 0), new THREE.Vector3(0, 0.85, -0.53).normalize().multiplyScalar(PHONE_S), new THREE.Vector3(0, 0.53, 0.85).normalize().multiplyScalar(PHONE_S));
  return m.setPosition(...vip1W(PHONE_C));
};
/** a world point on the phone screen: u right, v up in metres from the screen centre, lifted d off the glass */
const onScreen = (u: number, v: number, d = 0.012): V3 => {
  const p = new THREE.Vector3(u, v, d).applyMatrix4(phoneMatrix());
  return [p.x, p.y, p.z];
};
const Vips: React.FC<{ f: number; reveal?: number; watch?: number }> = ({ f, reveal = 0, watch = 0 }) => {
  const p1 = vipPlaced("vip1", f), p2 = vipPlaced("vip2", f);
  const phone = seatAct("vip1", VIP1_K, "A", f) === "phone";
  const follow = Math.sin(f / 30 * 0.8) * 16 + watch;
  const b = bucketAt();
  const bucketM = new THREE.Matrix4().makeTranslation(b[0], b[1], b[2]);
  return (
    <>
      <You spec={ARENA_PEOPLE.vip1} {...p1} seed={21} expr={phone ? "curious" : "neutral"} look={phone ? [0, -6, 0] : [follow, 0, 0]} />
      <You spec={ARENA_PEOPLE.vip2} {...p2} seed={33} expr="neutral" look={[follow * 0.8 - 4, 0, 0]} />
      {phone ? <Phone matrix={phoneMatrix()} app={{ total: 279804, reveal }} /> : null}
      <PopcornBucket matrix={bucketM} />
    </>
  );
};

// ---------------------------------------------------------------- shot 1: the arena opens, he walks out of the tunnel
const S1: Shot = {
  id: "B1-arena", from: B.s1, to: B.s2, xfade: 12, look: "interior", grade: ARENA_GRADE, bloom: 0.7, ink: false,
  cam: [
    { f: B.s1, pos: crane([9.6, 10.8, 7.2], [11.2, 3.6, 2.6], [13.35, 1.08, 2.1], B.s1, B.s1 + 66), look: crane([34, 18.5, 1.5], [24, 6.5, 3.0], [17.0, 1.95, 3.85], B.s1, B.s1 + 66), fov: (f) => 46 + 4 * glide((f - B.s1) / 66) },
    { f: B.s1 + 66, dur: 1, pos: [13.35, 1.08, 2.1], look: [17.0, 1.95, 3.85], fov: 50, push: 0.3 },
  ],
  dof: { blur: (f) => tween(f, [[B.s1 + 30, 1.5], [B.s1 + 60, 7]]), focus: (f) => { const h = hero1(f); return [h.position[0], 1.55, h.position[2]]; } },
  scene: ({ f }) => {
    const h = hero1(f);
    return (
      <>
        <ArenaSet f={f} target={[17, 0, 3.9]} shadow={5} az={160} el={50} />
        <HERO h={h} />
      </>
    );
  },
};

// ---------------------------------------------------------------- shot 2: under the guard's arm
const S2: Shot = {
  id: "B2-security", from: B.s2, to: B.s3, look: "interior", grade: ARENA_GRADE, bloom: 0.55, ink: false,
  cam: [{ f: B.s2, pos: dolly([10.35, 1.14, 6.15], [9.85, 1.05, 6.5], B.s2, B.s3), look: dolly([13.0, 1.02, 8.7], [12.3, 0.98, 8.7], B.s2, B.s3), fov: 40 }],
  dof: { blur: 9, focus: (f) => { const h = hero2(f); return [h.position[0], 1.2, h.position[2]]; } },
  scene: ({ f }) => {
    const h = hero2(f);
    const gs = ARENA_PEOPLE.guard, fs = ARENA_PEOPLE.fan;
    const gK = gs.height ?? 1, fK = fs.height ?? 1;
    const fanW: V3 = [12.32, 1.14, 9.36];
    const guardBase = { position: GUARD.pos, rotationY: GUARD.rotY, scale: gK };
    const fanBase = { position: FAN.pos, rotationY: FAN.rotY, scale: fK };
    const look = [6 - 4 * Math.sin(f / 9), -20, 0] as [number, number, number];
    const guard = {
      ...guardBase, pose: "stand" as const, t: f / 30,
      reachR: { hand: toPerson(guardBase, [12.72, 1.4, 8.22]), pole: [-1.0, 0.2, -0.4] as V3, rot: [0, 0, 80] as V3 },
      reachL: { hand: toPerson(guardBase, [12.36, 1.2, 9.4]), pole: [0.8, 0.4, -0.4] as V3, rot: [-90, 0, 0] as V3 },
    };
    const fan = { ...fanBase, pose: "stand" as const, t: f / 30, reachR: { hand: toPerson(fanBase, fanW), pole: [-0.8, 0.4, -0.4] as V3, rot: [-90, 0, -90] as V3 } };
    const scanOn = 0.5 + 0.5 * Math.sin(f * 0.9);
    return (
      <>
        <ArenaSet f={f} target={[12.4, 0, 8.7]} shadow={4} skip={skipKeys([32, 33, 34])} az={145} el={52} />
        <HERO h={h} />
        <You spec={gs} {...guard} seed={61} expr="determined" look={look} />
        <You spec={fs} {...fan} seed={67} expr="neutral" look={[0, -12, 0]} />
        <Scanner matrix={handMatrix(guard, 1, [0, -0.06, 0.02])} on={scanOn} />
        <Wristband matrix={handMatrix(fan, -1, [0, 0.0, 0])} />
        <Courtside f={f} ks={[33, 34]} />
      </>
    );
  },
};

// ---------------------------------------------------------------- shot 3: courtside
const NEAR3 = [24, 25, 27, 28];
const S3: Shot = {
  id: "B3-courtside", from: B.s3, to: B.s4, look: "interior", grade: ARENA_GRADE, bloom: 0.55, ink: false,
  cam: [{ f: B.s3, pos: dolly([6.05, 1.2, 5.05], [5.92, 1.12, 5.55], B.s3, B.s4), look: dolly([6.15, 0.98, 8.9], [5.9, 0.96, 8.9], B.s3, B.s4), fov: 38 }],
  dof: { blur: 10, focus: (f) => { const h = hero3(f); return [h.position[0], 1.0, h.position[2]]; } },
  scene: ({ f }) => (
    <>
      <ArenaSet f={f} target={[5.9, 0, 8.9]} shadow={4} skip={skipKeys([23, 24, 25, 26, 27, 28, 29])} />
      <HERO h={hero3(f)} />
      <Vips f={f} />
      <Courtside f={f} ks={NEAR3.filter((k) => k !== VIP1_K && k !== VIP2_K)} rows={["A"]} />
      <Courtside f={f} ks={[23, 24, 25, 26, 27, 28, 29]} rows={["B"]} />
    </>
  ),
};

// ---------------------------------------------------------------- shot 4: the dunk
const S4: Shot = {
  id: "B4-dunk", from: B.s4, to: B.s5, look: "interior", grade: ARENA_GRADE, bloom: 0.7, ink: false, kicks: [[SLAM, 2.4], [SLAM + 2, 1.2]],
  cam: [{ f: B.s4, pos: dolly([14.62, 0.6, 1.08], [14.38, 0.74, 0.9], B.s4, B.s5), look: dolly([11.4, 1.6, -0.6], [12.35, 2.4, -0.15], B.s4, B.s5), fov: 46 }],
  dof: { blur: 4, focus: (f) => { const s = starDunk(f); return [s.position[0] + 0.3, s.position[1] + 1.8, s.position[2]]; } },
  scene: ({ f }) => {
    const s = starDunk(f), sp = PLAYERS.star, K = sp.height ?? 1;
    const placed = { ...s, scale: K };
    // in the hand until SLAM - 1, slammed into the rim over 2 frames, then down through the net
    const inHand = (g: number): V3 => { const v = new THREE.Vector3().setFromMatrixPosition(handMatrix({ ...starDunk(g), scale: K }, -1, [0, -0.17, 0.06])); return [v.x, v.y, v.z]; };
    let ball: V3;
    if (f < SLAM - 1) ball = inHand(f);
    else if (f < SLAM + 1) { const a = inHand(SLAM - 1), u = (f - (SLAM - 1)) / 2; ball = [lerp(a[0], 12.75, u), lerp(a[1], 3.0, u), lerp(a[2], 0.02, u)]; }
    else { const dt = (f - (SLAM + 1)) / 30; ball = [12.75, Math.max(0.12, 3.0 - 4.2 * dt - 4.9 * dt * dt), 0.02]; }
    // a defender jumping late, a teammate celebrating, the other defender watching
    const jump = Math.max(0, Math.sin(Math.min(1, Math.max(0, (f - (B.s4 + 9)) / 14)) * Math.PI)) * 0.5;
    const d1 = PLAYERS.def1, d2 = PLAYERS.def2, mt = PLAYERS.mate;
    const cele = sstep(SLAM, SLAM + 6, f);
    return (
      <>
        <ArenaSet f={f} target={[12, 0, 0]} shadow={6} az={130} el={60} beams={false} />
        <You spec={sp} {...placed} look={[0, -16 * sstep(B.s4 + 6, B.s4 + 11, f) * (1 - sstep(SLAM + 3, SLAM + 8, f)), 0]} seed={71} />
        <Ball at={ball} spin={f * 0.3} />
        <You spec={d1} pose={[{ pose: "run", t: 0.17 * Math.min(f - B.s4, 16) / RUN.speed }, { pose: "stand", w: Math.min(1, jump * 4) }, { pose: "waveShout", w: Math.min(1, jump * 3), mask: "arms" }]} t={f / 30}
          position={[7.3 + 0.17 * Math.min(f - B.s4, 16), jump, -1.95]} rotationY={78} scale={d1.height ?? 1} expr={cele > 0.5 ? "ohno" : "shout"} seed={73} />
        <You spec={d2} pose="stand" t={f / 30} position={[8.4, 0, 1.5]} rotationY={100} scale={d2.height ?? 1} expr="ohno" look={[-10, 16, 0]} seed={79} />
        <You spec={mt} pose={[{ pose: "jog", t: f / 30 }, { pose: "waveShout", w: cele, mask: "arms" }]} t={f / 30} position={[7.2 + 0.06 * (f - B.s4), 0, -2.9]} rotationY={70} scale={mt.height ?? 1} expr={cele > 0.5 ? "shout" : "determined"} seed={83} />
      </>
    );
  },
};

// ---------------------------------------------------------------- shot 5: the high five
const NEAR5 = [23, 24, 25, 27, 28, 29];
const S5: Shot = {
  id: "B5-highfive", from: B.s5, to: B.s6, look: "interior", grade: ARENA_GRADE, bloom: 0.55, ink: false,
  cam: [{ f: B.s5, pos: dolly([5.35, 1.2, 3.5], [5.5, 1.18, 3.85], B.s5, B.s6), look: dolly([6.25, 1.45, 8.3], [5.9, 1.42, 8.3], B.s5, B.s6), fov: 44 }],
  dof: { blur: 7, focus: (f) => [lerp(6.6, 6.1, sstep(B.s5, SLAP + 10, f)), 1.3, lerp(8.0, 8.4, sstep(SLAP, SLAP + 10, f))] },
  scene: ({ f }) => {
    const s = starRun(f), sp = PLAYERS.star;
    const h = hero5(f, s.hand);
    return (
      <>
        <ArenaSet f={f} target={[5.4, 0, 8.2]} shadow={5} skip={skipKeys(NEAR5)} az={140} />
        <HERO h={h} />
        <You spec={sp} pose={s.pose} t={s.t} position={s.position} rotationY={s.rotationY} scale={sp.height ?? 1} reachL={s.reachL} expr={s.expr} look={s.look} seed={71} />
        <Vips f={f} watch={-20} />
        <Courtside f={f} ks={NEAR5.filter((k) => k !== VIP1_K && k !== VIP2_K)} rows={["A"]} />
        <Courtside f={f} ks={[23, 24, 25, 26, 27, 28, 29]} rows={["B"]} />
      </>
    );
  },
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------------------------------------------------------- shot 6: the VIP's phone, the hero peeks
const S6: Shot = {
  id: "B6-phone", from: B.s6, to: B.s7, look: "interior", grade: ARENA_GRADE, bloom: 0.55, ink: false,
  cam: [{ f: B.s6, pos: dolly([5.45, 1.22, 5.75], [5.5, 1.17, 6.2], B.s6, B.s7), look: dolly([5.45, 1.02, 8.9], [5.5, 1.0, 8.9], B.s6, B.s7), fov: 40 }],
  dof: { blur: 9, focus: [5.5, 1.05, 8.85] },
  scene: ({ f }) => (
    <>
      <ArenaSet f={f} target={[5.5, 0, 8.9]} shadow={4} skip={skipKeys([23, 24, 25, 26, 27, 28])} />
      <HERO h={hero6(f)} />
      <Vips f={f} />
      <Courtside f={f} ks={[23, 24, 28]} rows={["A"]} />
      <Courtside f={f} ks={[23, 24, 25, 26, 27, 28]} rows={["B"]} />
    </>
  ),
};

// ---------------------------------------------------------------- shot 7: insert - the ticket app in the VIP's hands, the glass finger
const CAM7 = vip1W([0.24, 1.36, 0.3]);   // beside the VIP's left cheek, looking down at the screen (rolled upright)
const S7: Shot = {
  id: "B7-total", from: B.s7, to: B.s8, look: "interior", grade: ARENA_GRADE, bloom: 0.4, ink: false,
  cam: [{ f: B.s7, pos: dolly(CAM7, vip1W([0.22, 1.33, 0.32]), B.s7, B.s8), look: dolly(vip1W([0.01, 0.985, 0.5]), vip1W([0, 0.975, 0.49]), B.s7, B.s8), fov: 36, roll: 44 }],
  dof: { blur: 5, focus: vip1W(PHONE_C) },
  scene: ({ f }) => (
    <>
      <ArenaSet f={f} target={[5.4, 0, 8.8]} shadow={3} skip={skipKeys([24, 25, 26, 27])} az={155} el={60} />
      <HERO h={hero7(f, onScreen(0.034, -0.01, 0.03))} />
      <Vips f={f} reveal={sstep(REVEAL - 2, REVEAL + 6, f)} />
      <Courtside f={f} ks={[24]} rows={["A"]} />
    </>
  ),
};

// ---------------------------------------------------------------- shot 8: "dollars" to the viewer, "you paid nothing" (popcorn)
const S8: Shot = {
  id: "B8-popcorn", from: B.s8, to: B.end, look: "interior", grade: ARENA_GRADE, bloom: 0.55, ink: false,
  cam: [{ f: B.s8, pos: dolly([5.75, 1.2, 5.6], [5.85, 1.15, 6.15], B.s8, B.end), look: dolly([5.75, 1.04, 8.9], [5.85, 1.02, 8.9], B.s8, B.end), fov: 40 }],
  dof: { blur: 9, focus: [5.85, 1.1, 8.9] },
  scene: ({ f }) => {
    const bucket = bucketAt();
    const h = hero8(f, bucket);
    const placed = { pose: h.pose, t: h.t, position: h.position, rotationY: h.rotationY, reachR: h.reachR, look: h.look };
    const hand = new THREE.Vector3().setFromMatrixPosition(handMatrix(placed, -1, [0, -0.1, 0.04]));
    const mouth = youMouth(placed).pos;
    const kernels: React.ReactNode[] = [];
    // in the hand from the grab until each one is tossed; each flies in a small arc into the open mouth
    if (f >= POP.grab) POP.toss.forEach((tf, i) => {
      const u = (f - tf) / 5;
      if (u >= 1) return;
      const off = new THREE.Vector3(0.015 * (i - 1), 0.012 * i, 0.01 * ((i * 7) % 3));
      if (u < 0) { kernels.push(<Kernel key={i} at={hand.clone().add(off).toArray() as V3} rot={i} />); return; }
      const p = hand.clone().add(off).lerp(mouth, u); p.y += 0.14 * Math.sin(Math.PI * u);
      kernels.push(<Kernel key={i} at={p.toArray() as V3} rot={i + u * 6} />);
    });
    return (
      <>
        <ArenaSet f={f} target={[6.0, 0, 8.9]} shadow={4} skip={skipKeys([24, 25, 26, 27, 28, 29])} />
        <HERO h={h} />
        <Vips f={f} />
        <Courtside f={f} ks={[24, 28, 29]} rows={["A"]} />
        <Courtside f={f} ks={[24, 25, 26, 27, 28, 29]} rows={["B"]} />
        {kernels}
      </>
    );
  },
};

/** segment 2 table: tiles [SEG.arena, SEG.store) exactly */
export function shotsBArena(): Shot[] {
  return [S1, S2, S3, S4, S5, S6, S7, S8];
}
void sitPose; void W; void ([] as CamKey[]);
