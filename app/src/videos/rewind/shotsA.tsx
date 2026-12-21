// What If 14: shots of agent A: 1, 2, 16, 17, 23, 24, 27-34. Hard cuts; one smooth camera move per shot. The bus stop: world/rewind/a-stop.tsx (STOP = the one camera point).
import React from "react";
import * as THREE from "three";
import { Act, CUT, D2R, Ex, placed, rewT, still, FH, HAND, P, PoseDef, S, STAND, SPLAY, Shot, V3, W, clamp01, exprs, handPose, hnd, lerp, lerp3, liveOn, mixPose, move, mtx, runPose, says, sh, ss, toW, tt, u01 } from "./act";
import { DRIVER, FRIEND10, HERO, HERO10, HERO15, HERO5 } from "./cast";
import { markAt } from "./ui";
import { Cones, Kart, KartAt, Skid, Smoke, Track, TyreWall, WHEEL } from "../../world/rewind/a-race";
import { BabyHero } from "../../world/rewind/a-baby";
import { BENCH, BIN, BUS_X, ROAD_Y, STOP, StopTown, WALK_Y, gy } from "../../world/rewind/a-stop";
import { DOOR_Z, DRIVER_AT, FLOOR, HW, REAR, SEAT_Y, SchoolBus, seatAt } from "../../world/rewind/a-bus";
import { Bag, CapVisor, KS, NAVY, PINCH, Sandwich, TAN, footM, kidSit, kneel, pinchH } from "../../world/rewind/a-props";
import { BOW, Half, KNOT, NoShins, Sneakers, half, looseHalf, mixHalf } from "../../world/rewind/a-shoe";
import { RewButton } from "../../world/rewind/button";
import { YouSpec, youMats } from "../../cast/You";
const e = (f: number, k: [number, Ex][]) => exprs(f, k);
const K10 = 0.79, F10 = 0.8;
const DZ = (DOOR_Z[0] + DOOR_Z[1]) / 2, BUS_STOP = -2.35, DOOR: V3 = [BUS_X - HW, 0, BUS_STOP + DZ];
/** the STOP camera, moved `q` of the way toward the bench */
const stop = (q: number, fov = STOP.fov) => ({ pos: lerp3(STOP.pos, [-6.2, 0.85, 1.2], q), look: lerp3(STOP.look, [-6.4, 0.72, -0.6], q), fov });
const benchP = (x: number, z = 0): V3 => toW({ position: BENCH.position, rotationY: BENCH.rotationY }, [x, 0, z]);
/** a boy of ten; the hero wears his own sneakers with red laces (bow = the state of the right one) */
const Boy: React.FC<{ s: YouSpec; a: Act; hands?: FH[]; bag?: string; bow?: { L: Half; R: Half; knot: number }; ground?: number | null }> = ({ s, a, hands, bag, bow, ground = WALK_Y }) => {
  const own = s === HERO10, p = <P s={s} a={a} hands={hands} ground={ground} />; return <>{own ? <><NoShins key={a.t} handed={!!hands?.length}>{p}</NoShins><Sneakers s={s} a={a} right={bow} /></> : p}{bag ? <Bag s={s} a={a} color={bag} /> : null}</>; };

// ================================================================ 1-2: the hook. He crashes into the tyre wall; everything runs backwards; he grows younger at the wheel
const HIT = 30;
const kart1 = (f: number): KartAt => { const u = f / HIT, a = Math.max(0, f - HIT), in1 = 1 - Math.exp(-a / 2.6), back = ss(4, 20, a); return f < HIT ? { pos: [lerp(-0.75, -0.18, u), 0.01, lerp(-8.4, -2.05, u)], yaw: lerp(0.78, 0.34, u * u), roll: 0.045 * S(f / 2.3), spin: 0.6 * f / 30, steer: -0.5 } : { pos: [-0.18 + 0.1 * in1 + 0.03 * back, 0.01 + 0.13 * S(Math.PI * clamp01(a / 13)), -2.05 + 0.62 * in1 - 0.22 * back], yaw: 0.34 + 0.24 * in1, pitch: 0.17 * S(Math.PI * clamp01(a / 13)), roll: 0.1 * Math.exp(-a / 6) * S(a / 1.8), spin: 0.6, steer: -0.5 - 0.2 * in1 }; };
/** the hero at the wheel, in the frame of the kart */
const WRAP = handPose({ index: [2, 62, 82], middle: [0, 66, 84], ring: [-2, 70, 84], pinky: [-5, 72, 84] });
const Pilot: React.FC<{ s: YouSpec; f: number; expr: Ex; look?: [number, number]; steer: number; shake?: number}> = ({ s, f, expr, look = [0, 0], steer, shake = 0}) => {
  const k = s.height ?? 1, small = 1 - k, pel = 0.38 + 0.42 * small, a: Act = { pose: liveOn({ root: [0, pel / k - 0.86, 0], pelvis: [-6, 0, 0], spine: [6 + 8 * shake, 0, 4 * shake], neck: [0, 0, 0], head: [-4, 0, 0], hipL: [-80, 0, 5], hipR: [-80, 0, -5], knL: 14 + 60 * small, knR: 14 + 60 * small, shL: [-40, 0, 10], elL: -50, shR: [-40, 0, -10], elR: -50 }, f, 1), t: tt(f), position: [0, 0, -0.06 + 0.42 * small], rotationY: 0, look, expr, blink: 0 }, hs = 1.12 * (0.55 + 0.45 * k);
  const rim = (sd: 1 | -1): FH => { const q = (sd > 0 ? 0.1 : Math.PI - 0.1) + steer * 1.6, c = Math.cos(WHEEL.tilt), n = Math.sin(WHEEL.tilt), x = Math.cos(q) * WHEEL.r, y = Math.sin(q) * WHEEL.r, p: V3 = [WHEEL.at[0] + x, WHEEL.at[1] + y * c, WHEEL.at[2] + y * n], dir: V3 = [-sd * 0.12, 0.3, 0.95]; return { side: sd, wrist: [p[0] + sd * 0.034 * hs, p[1] - dir[1] * 0.085 * hs, p[2] - dir[2] * 0.085 * hs], dir, palm: [-sd, -0.15, 0.05], pose: WRAP, pole: [sd * 1.0, 0.1, -0.1], s: hs }; };
  return <P s={s} a={a} hands={[rim(1), rim(-1)]} ground={null} />;
};
const bump = (f: number) => { const a = f - HIT; return a < 0 ? 0 : 0.05 * Math.exp(-a / 5) * S(a * 1.9); };
const s1 = sh("s1", "day", [{ f: 0, cut: true, pos: (f: number) => [0.0 + bump(f), 1.5 + bump(f + 2) * 0.8, 3.2], look: (f: number) => [0 + bump(f), 0.93 + bump(f + 1), -2], fov: () => 36 }],
  ({ f }) => {
    const r = rewT(f, 0, W.racing), k = kart1(r), hit = ss(HIT - 2, HIT + 3, r) * (1 - ss(HIT + 6, HIT + 22, r));
    return (<Track f={r} target={[0, 0.4, -2.5]}><Skid z={k.pos[2] - 0.5} x={k.pos[0]} z0={-11} x0={-0.98} /><Smoke f={r} path={kart1} from={-14} to={HIT + 9} /><Kart k={k}><Pilot s={HERO} f={f} steer={k.steer} shake={hit} look={[-(k.yaw * 57.3) * 0.85, 4]} {...e(f, [[0, "scream"], [W.racing + 5, "wonder"]])} /></Kart><TyreWall t={(r - HIT) / 30} hitX={0.4} /><Cones t={(r - HIT) / 30} /></Track>);
  }, { dof: { blur: 1.4, focus: (f: number) => { const k = kart1(rewT(f, 0, W.racing)); return [k.pos[0], 1, k.pos[2] + 0.2]; } } });
const firstAt = (years: number) => { for (let f = CUT.s2; f < W.born; f++) if (markAt(f) <= years) return f; return W.born; };
/** the frames where he changes: the marker is nearer to the next age than to the last one; the baby comes exactly on "born" */
export const AGES = [firstAt(20), firstAt(11.5), firstAt(6), W.born];
const s2 = sh("s2", "day", still(CUT.s2, [0.16, 1.3, -11.55], [0.0, 0.99, -14], 41),
  ({ f }) => {
    const n = AGES.filter((q) => f >= q).length, since = n ? f - AGES[n - 1] : 99, pop = since < 3 ? [1.09, 1.05, 1.02][since] : 1, k: KartAt = { pos: [0, 0.01, -14], yaw: 0.0, spin: 0, steer: 0.1 * S(f / 9) };
    const who = [HERO, HERO15, HERO10, HERO5][Math.min(n, 3)], ex: Ex = (["wonder", "gasp", "smile", "laugh"] as Ex[])[Math.min(n, 3)];
    return (<Track f={f} target={[0, 0.4, -14]}><Kart k={k}><group position={[0, 0.32 * (1 - pop), 0]} scale={pop}>{n < 4 ? <Pilot s={who} f={f} steer={k.steer} expr={ex} look={[0, 5]} /> : <BabyHero at={[0, 0.42, 0.0]} k={1.12} t={tt(f)} expr="wonder" look={[0, 4]} />}</group></Kart></Track>);
  }, { dof: { blur: 2.2, focus: [0, 1, -13.9] } });

// ================================================================ 16: he catches the bus
const s16 = sh("s16", "day", move(CUT.s16, CUT.s17, [-6.98, 1.16, 2.75], [-6.9, 1.16, 2.6], [-4.75, 1.0, -1.6], [-4.65, 1.02, -1.6], 50),
  ({ f }) => {
    const t = f - CUT.s16, run = clamp01(t / 15), up = ss(15, 22, t), turn = ss(20, 27, t), z = lerp(-3.9, DOOR[2] - 0.2, run), hopY = 0.16 * Math.sin(Math.PI * clamp01((t - 14) / 9)), y = lerp(0.1, ROAD_Y + 0.51, up) + hopY, x = lerp(lerp(-4.78, -4.72, run), -3.98, up);
    const a: Act = { pose: [{ pose: runPose, t: t / 30 + 0.2 }, { pose: { ...STAND, shL: [-12, 0, 118], elL: -30, shR: [-12, 0, -118], elR: -30, spine: [-5, 0, 0] }, w: turn }], t: tt(f), position: [x, y, z], rotationY: t < 14 ? 0 : lerp(lerp(0, 70, ss(13, 19, t)), -32, turn), ...e(f, [[0, "strain"], [CUT.s16 + 21, "laugh"]]) };
    return (<StopTown f={f}><SchoolBus p={[BUS_X, ROAD_Y, BUS_STOP]} door={1 - ss(25, 33, t)} lit={1.6} /><Boy s={HERO10} a={a} bag={NAVY} ground={null} /></StopTown>);
  });

// ================================================================ 17: inside; the boy behind the glass
const V17 = 1.7, busZ17 = (f: number) => BUS_STOP + (V17 * (f - CUT.s17)) / 30 + 0.4;
const c17 = (f: number, p: V3): V3 => [BUS_X + p[0], ROAD_Y + p[1], busZ17(f) + p[2]];
const s17 = sh("s17", "day", [{ f: CUT.s17, cut: true, pos: (f: number) => c17(f, [0.1, 2.14, REAR + 2.3 + 0.12 * u01(f, CUT.s17, CUT.s18)]), look: (f: number) => c17(f, [-0.16, 1.6, REAR]), fov: () => 55 }],
  ({ f }) => {
    const t = f - CUT.s17, sit = seatAt(0, -1), plop = 0.16 * (1 - ss(0, 5, t)) + 0.03 * Math.exp(-Math.max(0, t - 5) / 4) * S((t - 5) / 1.8) * (t > 5 ? 1 : 0), z = busZ17(f);
    const a: Act = { pose: liveOn(kidSit(SEAT_Y, K10, 1.5, { spine: [-6, 0, 3 * S(f / 5)], head: [-4, 0, 0], shL: [-8, 0, 24], elL: -40, shR: [-10, 0, -40], elR: -30 }), f, 1), t: tt(f), position: c17(f, [sit[0] + 0.14, sit[1] + plop, sit[2] + 0.02]), rotationY: 9, look: [0, 4], ...e(f, [[0, "laugh"]]) };
    const run = 1 - ss(14, 22, t), zf = -9.2 + 2.3 * (1 - (1 - Math.min(1, t / 26)) ** 1.5), b: Act = { pose: [{ pose: runPose, t: t / 30 }, { pose: { ...STAND, spine: [8, 0, 0], head: [-10, 0, 0], shL: [-30, 0, 20], elL: -40, shR: [-20, 0, -148], elR: -16 }, w: 1 - run }, { pose: { shR: [-20, 0, -146 + 14 * S(t / 2.2)], elR: -18 }, mask: "armR", w: ss(3, 8, t) }], t: tt(f) + 1, position: [BUS_X + 0.1, ROAD_Y, zf], rotationY: -2, ...e(f, [[0, "gasp"], [CUT.s17 + 27, "ohno"]]) };
    return (<StopTown f={f} falling={0} target={[-3, 1, -7]} shadow={14}><SchoolBus p={[BUS_X, ROAD_Y, z]} roll={z} lit={1.5} sway={0.006 * S(f / 6)} aisle /><Boy s={HERO10} a={a} bag={NAVY} ground={null} /><Boy s={FRIEND10} a={b} bag={TAN} ground={ROAD_Y} /></StopTown>);
  }, { dof: { blur: 1.2, focus: (f: number) => c17(f, [-0.5, 1.7, REAR + 0.7]) } });

// ================================================================ on the bench (23, 33, 34)
const SEAT = BENCH.seat;
const sitAct = (x: number, k: number, sw: number, yaw: number, f: number, o: Partial<PoseDef> = {}, lift = 0): Act => ({ pose: liveOn(kidSit(SEAT, k, sw, o), f, 1), t: tt(f), position: [benchP(x, 0.02)[0], WALK_Y + lift, benchP(x, 0.02)[2]], rotationY: BENCH.rotationY + yaw });
/** half a sandwich in a hand: p, dir, palm in person space */
const food = (a: Act, side: 1 | -1, k: number, p: V3, tilt = 0): { h: FH; m: THREE.Matrix4 } => { const c = toW(a, p, k), r = a.rotationY * D2R, d = toW({ position: [0, 0, 0], rotationY: a.rotationY }, [-side * 0.35, 0.55, 0.75]), pl = toW({ position: [0, 0, 0], rotationY: a.rotationY }, [-side * 0.8, 0.1, -0.5]); return { h: pinchH(side, [c[0], c[1] - 0.012, c[2]], d, pl), m: mtx([c[0], c[1] + 0.022, c[2]], [0.1, r, tilt]) }; };
const s23 = sh("s23", "day", move(CUT.s23, CUT.s24, [-6.62, 1.02, 2.72], [-6.6, 1.0, 2.52], [-6.5, 0.72, -0.35], [-6.5, 0.74, -0.35], 48, 47),
  ({ f }) => {
    const t = f - CUT.s23, sw = f / 5.2, wide = 0.5 + 0.5 * S(t / 6.5), h = sitAct(-0.36, K10, sw, 12, f, { spine: [-4 + 5 * S(f / 4), 0, 0], head: [-12, 8, 4 * S(f / 5)] }), b = sitAct(0.36, F10, sw + 1.4, -16, f, { spine: [4, -8, 0], head: [-4, -14, 5 * S(f / 7)] });
    Object.assign(h, e(f, [[0, "laugh"]])); Object.assign(b, e(f, [[0, "gasp"], [CUT.s23 + 26, "laugh"]]), { look: [-10, 0] });
    const s1 = food(h, -1, K10, [-0.14, 0.92, 0.36], 0.15), hy = 1.0 + 0.06 * wide;
    const g = [1, -1].map((s) => hnd(b, s as 1 | -1, [s * lerp(0.16, 0.42, wide), hy, 0.3], [s * 0.25, 0.5, 0.8], [-s * 0.9, 0, 0.3], SPLAY, { k: F10, s: KS }));
    return (<StopTown f={f} warm={1}><Boy s={HERO10} a={h} hands={[s1.h, hnd(h, 1, [0.2, 0.62, 0.3], [-0.1, -0.2, 1], [0, -1, 0], HAND.rest, { k: K10, s: KS })]} ground={null} /><Boy s={FRIEND10} a={b} hands={g} ground={null} /><Sandwich matrix={s1.m} bite /><Sandwich matrix={mtx(benchP(0.02, 0.1).map((v, i) => (i === 1 ? WALK_Y + SEAT + 0.05 : v)) as V3, [0, 0.6, 0])} /></StopTown>);
  }, { dof: { blur: 2, focus: benchP(0, 0.1).map((v, i) => (i === 1 ? 0.9 : v)) as V3 } });

// ================================================================ 24: both missed it; one of them disappears
const s24 = sh("s24", "day", move(CUT.s24, CUT.s25, stop(0.06).pos, stop(0.16).pos, STOP.look, stop(0.1).look, 48, 47),
  ({ f }) => {
    const t = f - CUT.s24, gone = f >= W.bus24, z = -1.6 + 0.17 * t + 0.005 * t * t, puff = S(t / 3.2), calm = ss(W.bus24 + 3, W.bus24 + 14, f);
    const h: Act = { pose: liveOn({ ...STAND, spine: [16 + 4 * puff, 0, 0], head: [-14, 16, 5 * S(f / 4)], shL: [-24, 0, 12], elL: -60, shR: [-24, 0, -30], elR: -70 }, f, 1), t: tt(f), position: [-5.98, WALK_Y, -0.1], rotationY: 10, look: [20, 0], ...e(f, [[0, "laugh"]]) };
    const b: Act = { pose: liveOn({ ...STAND, spine: [lerp(14 + 4 * S(t / 3.4 + 1), 4, calm), 0, 0], head: [lerp(-12, 14, calm), lerp(-16, -10, calm), 5 * S(f / 5) * (1 - calm)], shL: [lerp(-26, 2, calm), 0, 10], elL: lerp(-70, -14, calm), shR: [lerp(-20, 2, calm), 0, -10], elR: lerp(-54, -14, calm) }, f, 1), t: tt(f) + 0.7, position: [-5.28, 0.0, -0.1], rotationY: lerp(-26, -14, calm), look: [lerp(-20, -26, calm), 0], ...e(f, [[0, "laugh"], [W.bus24 + 6, "shock"], [W.bus24 + 15, "sad"]]) };
    return (<StopTown f={f} warm={1}><SchoolBus p={[BUS_X, ROAD_Y, z]} roll={z} />{gone ? null : <Boy s={HERO10} a={h} bag={NAVY} />}<Boy s={FRIEND10} a={b} bag={TAN} ground={0} /></StopTown>);
  });

// ================================================================ 27: ten again; the bus door opens
/** the paved pad at the kerb where the door opens */
const PAD = 0.06;
const HC: Pick<Act, "position" | "rotationY"> = { position: [-4.98, PAD, DOOR[2] + 0.02], rotationY: 90 };          // at the curb in front of the door
const busIn = (f: number) => { const u = clamp01((f - CUT.s27) / 36); return lerp(-13.5, BUS_STOP, 1 - (1 - u) ** 2.2); };
const palms = (a: Act, up: number, f: number): FH[] => [1, -1].map((s) => hnd(a, s as 1 | -1, lerp3([s * 0.24, 0.66, 0.06], [s * 0.115, 1.0, 0.27], up), lerp3([0, -1, 0.15], [-s * 0.12, 0.75, 0.6], up), lerp3([-s, 0, 0], [s * 0.1 * S(f / 7), 0.45, -0.9], up), mixPose(HAND.relaxed, HAND.open, up), { k: K10, s: KS }));
const s27 = sh("s27", "day", move(CUT.s27, CUT.s28, stop(0.04).pos, [-6.75, 1.12, 2.7], [-5.3, 1.0, -2], [-4.9, 1.0, -1.4], 48, 46),
  ({ f }) => {
    const see = ss(CUT.s27 + 30, W.door + 4, f), d = ss(W.opens - 4, W.opens + 9, f), z = busIn(f);
    const a: Act = { pose: liveOn({ ...STAND, spine: [lerp(4, 0, see), 0, 0], neck: [lerp(8, 0, see), 0, 0], head: [lerp(12, -4, see), 0, 0] }, f, 1), t: tt(f), position: HC.position, rotationY: lerp(-24, 38, see), look: [lerp(0, 24, see), lerp(-6, 4, see)], ...e(f, [[0, "wonder"], [W.opens - 2, "gasp"], [W.opens + 14, "tense"]]) };
    return (<StopTown f={f}><SchoolBus p={[BUS_X, ROAD_Y, z]} roll={z} door={d} lit={1 + d} /><pointLight position={[-4.35, 1.5, DOOR[2] + 0.15]} color="#ffd890" intensity={4 * d} distance={2.4} decay={1.6} /><Boy s={HERO10} a={a} hands={palms(a, 1 - ss(W.door - 8, W.opens, f), f)} ground={PAD} /></StopTown>);
  });

// ================================================================ 28: the driver
const DRIVER28: YouSpec = { ...DRIVER, capHigh: true };
const D28: Act["position"] = [BUS_X + DRIVER_AT[0], ROAD_Y + FLOOR + 0.02, BUS_STOP + DRIVER_AT[2]];
const s28 = sh("s28", "day", move(CUT.s28, CUT.s29, [-5.02, 1.18, DOOR[2] + 0.4], [-4.88, 1.2, DOOR[2] + 0.37], [-2.75, 1.74, DOOR[2] - 0.36], [-2.75, 1.76, DOOR[2] - 0.38], 42, 40),
  ({ f }) => {
    const nod = ss(W.kid - 4, W.kidEnd + 2, f) * (1 - ss(W.kidEnd + 6, W.kidEnd + 14, f)), a: Act = { pose: liveOn({ root: [0, -0.27, 0], pelvis: [-4, 0, 0], spine: [2, -26, 0], neck: [0, -14, 0], head: [4, -20 + 26 * nod, -4 + 8 * nod], hipL: [-84, 0, 8], hipR: [-84, 0, -8], knL: 62, knR: 62, shL: [-40, 0, 6], elL: -56 }, f, 1), t: tt(f), position: D28, rotationY: 0, look: [-18, -10], ...says(f, f > W.kidEnd ? "eyebrow" : "smile", [[W.getting - 3, W.getting + 3], [W.getting + 5, W.kid - 1], [W.kid + 1, W.kidEnd + 1]]) };
    const back = ss(W.kid - 6, W.kidEnd + 2, f), hs = [hnd(a, -1, lerp3([-0.3, 0.84, 0.36], [-0.26, 0.86, 0.24], back), lerp3([-0.75, 0.35, 0.5], [-0.1, 0.4, 0.8], back), [0.2, 0.75, -0.5], HAND.open, { s: 1.15 }), hnd(a, 1, [0.12, 0.96, 0.44], [0.0, 0.35, 1], [-0.2, -1, 0.3], handPose({ index: [0, 60, 80], middle: [0, 60, 80], ring: [0, 60, 80], pinky: [0, 60, 80] }), { s: 1.15 })];
    return (<StopTown f={f} falling={0}><SchoolBus p={[BUS_X, ROAD_Y, BUS_STOP]} door={1} lit={2.2} /><P s={DRIVER28} a={a} hands={hs} ground={null} /><CapVisor s={DRIVER28} a={a} /></StopTown>);
  }, { dof: { blur: 1.5, focus: [-2.6, 1.9, DOOR[2] - 0.45] } });

// ================================================================ 29: he looks down; the shoelace is tied
const Q29 = { position: HC.position, rotationY: 90 };
const G29 = (f: number) => clamp01((f - CUT.s29) / (CUT.s30 - CUT.s29));
const s29 = sh("s29", "day", [{ f: CUT.s29, cut: true, pos: (f: number) => lerp3(toW(Q29, [0.02, 1.32, 1.36]), toW(Q29, [0.02, 1.36, 1.55]), G29(f)), look: (f: number) => lerp3(toW(Q29, [0, 0.82, 0]), toW(Q29, [0, 0.62, 0.05]), G29(f)), fov: () => 62 }],
  ({ f }) => {
    const d = ss(W.look - 4, W.down + 8, f), a: Act = { pose: liveOn({ ...STAND, spine: [lerp(0, 6, d), 0, 0], neck: [lerp(-4, 6, d), 0, 0], head: [lerp(-8, 8, d), 0, 0], hipR: [-17, 0, -5], knR: 6, ftR: 11, shL: [4, 0, 10], elL: -18, shR: [4, 0, -10], elR: -18 }, f, 1), t: tt(f), ...Q29, look: [lerp(-10, -4, d), lerp(4, 0, d)], ...e(f, [[0, "worried"], [W.down + 4, "tender"]]) };
    return (<StopTown f={f}><SchoolBus p={[BUS_X, ROAD_Y, BUS_STOP]} door={1} lit={2} /><Boy s={HERO10} a={a} ground={PAD} /></StopTown>);
  }, { dof: { blur: 1.2, focus: [-4.8, 0.7, DOOR[2]] } });

// ================================================================ 30: he pulls the lace undone himself, ties it slowly, the bus leaves
const Q30 = { position: [-4.95, PAD, -1.12] as V3, rotationY: -4 };
const A30 = (f: number): Act => { const up = ss(W.shoeEnd + 8, W.shoeEnd + 34, f); return { pose: liveOn(kneel(up), f, 0.4), t: tt(f), ...Q30, look: [lerp(0, -8, up), lerp(0, 4, up)], ...e(f, [[0, "tense"], [W.shoeEnd + 14, "smile"]]) }; };
/** beats: he pulls (1794), the bow falls open and lies open (to 1806), he picks the ends up (1811), makes two loops (1816-1824), pulls the new bow tight (1828-1835) */
const PULL = 1794, OPEN = 1806, PICK = 1811, LOOP = 1815, TIGHT = 1826, GO = 1812;
const VL: V3 = [0.12, KNOT[1] + 0.05, KNOT[2] + 0.085], VR: V3 = [-0.12, KNOT[1] + 0.05, KNOT[2] + 0.085], OUT: V3 = [-0.125, KNOT[1] - 0.012, KNOT[2] + 0.115];
/** the state of the bow and the points the hands hold (foot space) */
const lace30 = (f: number) => {
  const LO = looseHalf(1), LR = looseHalf(-1);
  if (f < LOOP) {
    const pr = ss(PULL, PULL + 8, f), pl = ss(PULL + 4, PULL + 11, f), drop = ss(PULL + 8, PULL + 12, f), pick = ss(OPEN, PICK, f);
    const eR = lerp3(lerp3(lerp3(half(-1).E, OUT, pr), LR.E, drop), VR, pick), eL = lerp3(mixHalf(half(1), LO, pl).E, VL, pick);
    return { R: { A: lerp3(half(-1).A, KNOT, pr), w: BOW.w * (1 - pr), E: eR, drape: f < PULL + 8 ? 1 - pr : drop * (1 - pick) } as Half, L: { A: lerp3(half(1).A, KNOT, pl), w: BOW.w * (1 - pl), E: eL, drape: 1 - pick } as Half, knot: 1 - 0.8 * pl, hR: eR, hL: eL };
  }
  const g = ss(LOOP, LOOP + 9, f), t = ss(TIGHT, TIGHT + 8, f), over = Math.sin(Math.PI * clamp01((f - TIGHT) / 11)) * 0.022;
  const mk = (s: 1 | -1, V0: V3): Half => { const h = half(s), mid: V3 = [s * 0.085, KNOT[1] + 0.045, KNOT[2] + 0.055]; return { A: lerp3(lerp3(V0, mid, g), [h.A[0] + s * over, h.A[1], h.A[2]], t), w: BOW.w * (0.04 + 0.96 * g), E: lerp3(KNOT, h.E, g), drape: g }; };
  const R = mk(-1, VR), L = mk(1, VL); return { R, L, knot: 0.2 + 0.3 * g + 0.5 * t, hR: R.A, hL: L.A };
};
const bus30 = (f: number) => BUS_STOP + 3.4 * (Math.max(0, f - GO) / 30) ** 2;
const CUT30 = W.shoeEnd + 4;                            // the bow is tied: a hard cut to his face over the empty road (the tilt ran 50-100 px a frame)
const up30 = (f: number) => (f >= CUT30 ? 1 : 0), G30 = (f: number) => clamp01((f - CUT30) / (CUT.s31 - CUT30));
/** the bus must not throw its striped window shadow over the shoe while it leaves: it blinked */
const noShade = (g: THREE.Group | null) => { g?.traverse((o) => { o.castShadow = false; }); };
const s30 = sh("s30", "day", [{ f: CUT.s30, cut: true, pos: () => [-5.44, 0.24, -0.53], look: () => [-5.0, 0.16, -0.87], fov: () => 54 },
  { f: CUT30, cut: true, pos: (f: number) => lerp3([-5.31, 0.8, 0.5], [-5.3, 0.82, 0.4], G30(f)), look: () => [-4.8, 0.66, -1.05], fov: () => 46 }],
  ({ f }) => {
    const a = A30(f), ft = footM(HERO10, a, "ftR"), l = lace30(f), wp = (p: V3): V3 => new THREE.Vector3(...p).applyMatrix4(ft).toArray() as V3, dw = (v: V3) => toW({ position: [0, 0, 0], rotationY: a.rotationY }, v);
    const knee = new THREE.Vector3().setFromMatrixPosition(youMats(placed(HERO10, a)).knR).toArray() as V3;
    // the right hand lets go once the bow is open, both hands come back for the ends
    const rest = ss(TIGHT + 9, TIGHT + 20, f), offR = Math.max(rest, ss(PULL + 8, PULL + 11, f) * (1 - ss(OPEN - 3, OPEN + 1, f))), offL = Math.max(rest, 1 - ss(OPEN - 6, OPEN + 1, f));
    const mk = (s: 1 | -1, p: V3, off: number): FH => { const h = pinchH(s, wp(p), dw([-s * 0.3, -0.5, 0.75]), dw([-s, -0.25, 0]), { pole: [s * 1.1, 0.5, 0.1], pose: mixPose(PINCH, HAND.relaxed, rest) }), away = toW(a, [s < 0 ? -0.24 : 0.1, 0.4, 0.24], K10), q = { ...h, wrist: lerp3(h.wrist, away, off * (1 - rest) * 0.75) };
      const lap: V3 = [knee[0] + (s < 0 ? -0.02 : 0.05), knee[1] + (s < 0 ? 0.085 : 0.115), knee[2] - 0.07]; return rest > 0 ? { ...q, wrist: lerp3(q.wrist, lap, rest), dir: lerp3(q.dir, dw([-s * 0.45, -0.25, 1]), rest), palm: lerp3(q.palm, [0, -1, 0], rest) } : q; };
    return (<StopTown f={f} bin={false} bench={false} target={[-4.9, 0.4, -1]} shadow={9}><group ref={(g) => noShade(g)}><SchoolBus p={[BUS_X, ROAD_Y, bus30(f)]} roll={bus30(f)} door={1 - ss(1799, 1810, f)} lit={1.8} /></group><Boy s={HERO10} a={a} hands={[mk(-1, l.hR, offR), mk(1, l.hL, offL)]} bow={{ L: l.L, R: l.R, knot: l.knot }} ground={PAD} /></StopTown>);
  }, { dof: { blur: (f: number) => 3 - 1.2 * up30(f), focus: (f: number) => lerp3([-5.04, 0.18, -0.85], [-4.95, 0.7, -0.95], up30(f)) } });

// ================================================================ 31-33: the boy who missed it too
const F31: V3 = [-5.42, 0, -0.35];
const s31 = sh("s31", "day", move(CUT.s31, CUT.s32, [-6.75, 1.12, 3.4], [-6.7, 1.1, 3.2], [-5.72, 0.84, -1.4], [-5.72, 0.82, -1.4], 50, 49),
  ({ f }) => {
    const t = (f - CUT.s31) / 30, arr = clamp01(t / 1.45), z = lerp(-8.6, F31[2], 1 - (1 - arr) ** 1.25), st = ss(0.86, 1, arr), puff = S(f / 3.1), x = lerp(-6.0, F31[0], ss(0.2, 0.95, arr));
    const b: Act = { pose: [{ pose: runPose, t: t * 1.05 }, { pose: { root: [0, -0.05, -0.05], pelvis: [14, 0, 0], spine: [42 + 5 * puff, 0, 0], neck: [-14, 0, 0], head: [-26 - 3 * puff, 0, 0], hipL: [-32, 0, 7], knL: 24, ftL: -4, hipR: [-32, 0, -7], knR: 24, ftR: -4, shL: [-34, 0, 8], elL: -24, shR: [-34, 0, -8], elR: -24 }, w: st }], t: tt(f), position: [x, gy(x) * 0.5, z], rotationY: lerp(6, -48, st), look: [12 * st, 6 * st], ...e(f, [[0, "strain"]]) };
    const h = { ...sitAct(-0.1, K10, 1.2 + f / 22, lerp(-6, 14, ss(CUT.s31 + 14, CUT.s31 + 30, f)), f), look: [lerp(-8, 34, ss(CUT.s31 + 16, CUT.s31 + 30, f)), lerp(-14, 4, ss(CUT.s31 + 10, CUT.s31 + 24, f))] as [number, number], ...e(f, [[0, "smile"], [CUT.s31 + 24, "gasp"]]) };
    return (<StopTown f={f}><Boy s={HERO10} a={h} ground={null} /><Boy s={FRIEND10} a={b} bag={TAN} ground={0} /></StopTown>);
  });
const B32 = { position: F31, rotationY: -8 };
const s32 = sh("s32", "day", move(CUT.s32, CUT.s33, toW(B32, [-0.02, 1.04, 1.45]), toW(B32, [-0.02, 1.05, 1.32]), toW(B32, [0, 1.02, 0]), toW(B32, [0, 1.03, 0]), 44),
  ({ f }) => {
    const sp = { ...FRIEND10, specsDrop: 0.024 }, home = ss(W.did - 6, W.did + 4, f), puff = S(f / 3.4) * (1 - 0.6 * home), a: Act = { pose: liveOn({ ...STAND, spine: [10 + 3 * puff, 0, 0], neck: [0, 0, 0], head: [-6, 0, 5], shL: [-6, 0, 12], elL: -30, shR: [-6, 0, -12], elR: -30 }, f, 1), t: tt(f), ...B32, look: [lerp(20, -18, home), lerp(3, -3, home)], ...says(f, "ohno", [[W.aw, W.aw + 6], [W.man + 1, W.man + 6], [W.did, W.did + 5], [W.did + 8, W.did + 13], [W.it32 - 8, W.it32 - 1]]) };
    return (<StopTown f={f}><Boy s={sp} a={a} bag={TAN} ground={0} /></StopTown>);
  }, { dof: { blur: 2.5, focus: [F31[0], 1.05, F31[2] + 0.1] } });
const SLIDE = (f: number) => lerp(-0.1, -0.54, ss(W.smile + 8, W.me, f));
const s33 = sh("s33", "day", [{ f: CUT.s33, cut: true, pos: (f: number) => lerp3([-6.35, 1.03, 1.35], [-6.72, 1.1, 3.0], clamp01((f - CUT.s33) / 62)), look: (f: number) => lerp3([-6.6, 0.92, -0.3], [-6.68, 0.7, -0.3], clamp01((f - CUT.s33) / 62)), fov: () => 48 }],
  ({ f }) => {
    const x = SLIDE(f), sl = ss(W.smile + 8, W.me, f), pat = ss(W.yeah - 6, W.yeah + 2, f) * (1 - ss(W.too + 3, W.too + 9, f)), pb = pat * Math.abs(S((f - W.yeah) / 3.4)), yaw = lerp(10, 16, sl);
    const h: Act = { ...sitAct(x, K10, 1.0 + f / 14, yaw, f, { spine: [4, 0, 6 * S(Math.PI * sl)] }), look: [lerp(2, 12, sl), lerp(5, 6, sl)], ...says(f, "smile", [[W.yeah - 1, W.yeah + 5], [W.me, W.me + 3], [W.me + 5, W.too]]) };
    const s0 = ss(W.yeah + 6, W.yeah + 26, f), sit = ss(W.yeah + 24, W.too + 9, f), bp = benchP(0.12, 0.02), from: V3 = F31, mid: V3 = [bp[0] + 0.2, WALK_Y, bp[2] + 0.42], p0 = lerp3(from, mid, s0), pp = lerp3(p0, [bp[0], WALK_Y, bp[2]], sit), step = S((f - W.yeah) / 2.6) * S(Math.PI * s0);
    const st: PoseDef = { ...STAND, hipL: [-16 * step, 0, 3], knL: 10 + 10 * Math.abs(step), hipR: [16 * step, 0, -3], knR: 10 + 10 * Math.abs(step) };
    const b: Act = { pose: [{ pose: liveOn(st, f, 1) }, { pose: kidSit(SEAT, F10, 1 + f / 12), w: sit }], t: tt(f) + 0.6, position: pp, rotationY: lerp(lerp(-30, 6, s0), BENCH.rotationY - 14, sit), look: [lerp(-34, -26, sit), -4 * (1 - sit)], ...e(f, [[0, "ohno"], [W.me, "smile"]]) };
    const ph = hnd(h, 1, [lerp(0.2, 0.44, pat), lerp(0.66, 0.66 + 0.07 * pb, pat), lerp(0.24, 0.12, pat)], [0.55 * pat, -0.1, 1 - 0.4 * pat], [0, -1, 0], HAND.rest, { k: K10, s: KS });
    return (<StopTown f={f}><Boy s={HERO10} a={h} hands={[ph, hnd(h, -1, [-0.19, 0.62, 0.28], [0.1, -0.2, 1], [0, -1, 0], HAND.rest, { k: K10, s: KS })]} ground={null} /><Boy s={FRIEND10} a={b} ground={null} /></StopTown>);
  }, { dof: { blur: 2, focus: [-6.7, 0.95, -0.15] } });

// ================================================================ 34: two boys, one bench; the button goes into the bin
const DROP = CUT.s34 + 17;
const s34 = sh("s34", "day", move(CUT.s34, CUT.end, [-6.98, 1.08, 3.15], [-7.0, 1.12, 3.5], [-6.9, 0.58, -0.3], [-6.9, 0.6, -0.3], 48, 49),
  ({ f }) => {
    const sw = f / 6, away = ss(DROP + 6, DROP + 18, f), lau = S(f / 5);
    const h: Act = { ...sitAct(-0.54, K10, sw, 10, f, { spine: [2 + 2 * lau, 0, 0], head: [-3, 0, 3 * S(f / 9)] }), look: [12, 2], ...e(f, [[0, "laugh"], [W.keep - 20, "smile"]]) }, b: Act = { ...sitAct(0.12, F10, sw + 1.7, -16, f, { spine: [3 - 2 * lau, 0, 0], head: [-3, 0, -3 * S(f / 8)] }), look: [-12, 2], ...e(f, [[0, "smile"], [CUT.s34 + 14, "laugh"]]) };
    const fall = Math.max(0, f - DROP) / 30, over: V3 = [BIN[0] + 0.03, 0.8, BIN[2] + 0.02], by = over[1] - 0.02 - 4.9 * fall * fall, bm = mtx([over[0], by, over[2]], [-0.35 - 5 * fall, 0.18, 0.2 + 2 * fall], 1.45);
    const dh = pinchH(-1, [over[0], over[1] + 0.03, over[2]], toW({ position: [0, 0, 0], rotationY: h.rotationY }, [-0.8, -0.5, 0.1]), toW({ position: [0, 0, 0], rotationY: h.rotationY }, [0.5, -0.8, 0.3]), { pose: mixPose(PINCH, HAND.open, ss(DROP - 1, DROP + 2, f)) }), lapR = toW(h, [-0.19, 0.64, 0.28], K10);
    const s1 = food(h, 1, K10, [0.12, 0.93 + 0.01 * lau, 0.36], -0.15), s2 = food(b, -1, F10, [-0.12, 0.93, 0.36], 0.15);
    const hr: FH = { ...dh, wrist: lerp3(dh.wrist, lapR, away), dir: lerp3(dh.dir, toW({ position: [0, 0, 0], rotationY: h.rotationY }, [0.1, -0.2, 1]), away), palm: lerp3(dh.palm, [0, -1, 0], away) };
    return (<StopTown f={f} falling={26}><Boy s={HERO10} a={h} hands={[hr, s1.h]} ground={null} /><Boy s={FRIEND10} a={b} hands={[s2.h, hnd(b, 1, [0.19, 0.64, 0.28], [-0.1, -0.2, 1], [0, -1, 0], HAND.rest, { k: F10, s: KS })]} ground={null} /><Sandwich matrix={s1.m} bite /><Sandwich matrix={s2.m} />{by > 0.3 ? <RewButton matrix={bm} glow={1 - ss(DROP + 1, DROP + 7, f)} ring={0} /> : null}</StopTown>);
  }, { dof: { blur: 1.5, focus: [-6.7, 0.9, -0.1] } });

export const shotsA = (): Shot[] => [s1, s2, s16, s17, s23, s24, s27, s28, s29, s30, s31, s32, s33, s34];
