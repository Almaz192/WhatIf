// What If 16 "Everything You Said Came True", agent 4: shots 15 and 17-22: the call, "I could eat a horse", the horse, the fork, "No, no, no!", "up the wall" and the car trick.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { NOINK } from "../../engine/ink";
import { StageCtx, StageInfo, useStage } from "../../engine/context";
import { Horse } from "../../cast/say/horse";
import { Cat, PetDog } from "../../cast/say/cat";
import { CAR16, carToWorld, HOME, Home16, WALL_CAR, WallCarFrame } from "../../world/say/home";
import { Phone, PHONE } from "../../world/last/phone";
import { pinch } from "../../world/rewind/b-util";
import { canvasTex } from "../../world/ten/motelKit";
import { memo } from "../../world/util";
import { Act, clamp01, D2R, exprs, FH, HAND, handPose, Hero, hnd, lerp, lerp3, liveOn, mixPose, move, mtx, PoseDef, S, say, sh, SPLAY, ss, STAND, tt, u01, V3 } from "./act";
import { beats, CUT, W } from "./timeline";

const LOOK = "bank" as const;
const HP: V3 = [-1.0, 0, 1.0], HORSE_AT: V3 = [HOME.horse.x, 0, HOME.horse.chestZ];
const dirXZ = (deg: number, r: number): V3 => [r * S(deg * D2R), 0, r * Math.cos(deg * D2R)];
const plus = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ================================================================ the phone
const PK = 1.2;                                           // the phone is drawn as large as his cartoon hand
/** an incoming call without a name: a round grey silhouette, a green and a red button */
const callTex = () => canvasTex("v16call", 540, 1175, (g) => {
  const q = g.createLinearGradient(0, 0, 0, 1175); q.addColorStop(0, "#27566b"); q.addColorStop(0.6, "#3f8f94"); q.addColorStop(1, "#1f4a5a"); g.fillStyle = q; g.fillRect(0, 0, 540, 1175);
  g.fillStyle = "rgba(255,255,255,0.16)"; for (const r of [215, 175]) { g.beginPath(); g.arc(270, 400, r, 0, 7); g.fill(); }
  g.fillStyle = "#f7ead2"; g.beginPath(); g.arc(270, 400, 140, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(270, 400, 140, 0, 7); g.clip(); g.fillStyle = "#2f8a83"; g.beginPath(); g.arc(270, 365, 58, 0, 7); g.fill(); g.beginPath(); g.ellipse(270, 535, 108, 92, 0, 0, 7); g.fill(); g.restore();
  for (const [x, c, a] of [[140, "#e2483c", 2.35], [400, "#3fbf5e", 0]] as [number, string, number][]) { g.fillStyle = c; g.beginPath(); g.arc(x, 930, 84, 0, 7); g.fill(); g.save(); g.translate(x, 930); g.rotate(a - 0.5); g.strokeStyle = "#ffffff"; g.lineWidth = 22; g.lineCap = "round"; g.beginPath(); g.arc(0, -38, 52, 0.75, 2.4); g.stroke(); g.restore(); }
});
const callMat = () => memo("v16:callM", () => new THREE.MeshBasicMaterial({ map: callTex(), color: new THREE.Color(1.4, 1.4, 1.4) }));
const CallPhone: React.FC<{ m: THREE.Matrix4; f: number; call?: boolean }> = ({ m, f, call }) => (<>
  <Phone matrix={m} ui={{ bars: 4, noSvc: 0, bright: 0.9 }} frame={f} />
  {call ? <group matrixAutoUpdate={false} matrix={m}><mesh position={[0, 0, PHONE.d / 2 + 0.0016]} material={callMat()} layers={NOINK}><planeGeometry args={[PHONE.scrW, PHONE.scrH]} /></mesh></group> : null}
</>);
const basis = (y: V3, z: V3, p: V3, s = 1) => { const Y = new THREE.Vector3(...y).normalize(), Z = new THREE.Vector3(...z), X = new THREE.Vector3().crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y); return new THREE.Matrix4().makeBasis(X.multiplyScalar(s), Y.multiplyScalar(s), Z.multiplyScalar(s)).setPosition(...p); };

// ================================================================ s15: the phone buzzes on the dresser, he snatches it
const DT = 0.91, P15: V3 = [-3.345, DT + (PHONE.d / 2) * PK + 0.0006, -0.03], TAKE = CUT.s15 + 17;
const buzz = (f: number) => { const n = f - CUT.s15; return f >= TAKE - 2 ? 0 : n < 8 ? 1 : n < 11 ? 0 : 1; };
const s15 = sh("15-phone", CUT.s15, CUT.s16, LOOK, move(CUT.s15, CUT.s16, [-2.9, 1.5, -0.6], [-2.88, 1.52, -0.62], [-3.32, 0.945, -0.03], [-3.2, 1.05, -0.02], 35, 38),
  ({ f }) => {
    const n = f - CUT.s15, b = buzz(f), up = ss(TAKE + 1, CUT.s16 + 3, f), near = ss(CUT.s15 + 4, TAKE - 1, f), sg = n % 2 ? 1 : -1;
    const c = plus(lerp3(P15, [-3.16, 1.17, -0.05], up), [0.0016 * b * sg, 0, 0.004 * Math.min(n, 15) / 15 + 0.0012 * b * sg]);
    const m = basis([-1, 0.5 * up, 0.42 + 0.022 * b * sg], [0.55 * up, 1, -0.45 * up], c, PK), e = m.elements;
    // his right hand comes down over the near end, thumb and fingers on the two long edges
    const g = pinch({ side: -1, center: c, up: [e[0 + 4], e[5], e[6]], face: [e[8], e[9], e[10]], size: [PHONE.h * PK, PHONE.w * PK, PHONE.d * PK], along: -0.045, roll: 0, open: 1 - ss(TAKE - 5, TAKE, f), pole: [-0.9, 0.7, -0.3] });
    const off = 1 - near, hand: FH = { ...g, wrist: plus(g.wrist, [0.26 * off, 0.16 * off, 0.02 * off]) };
    const a: Act = { pose: { ...STAND, pelvis: [2, 0, 0], spine: [5 - 3 * up, -14, 0], head: [-8, 0, 0] }, t: 100, position: [-2.84, 0, 0.21], rotationY: -96, look: [0, 0], expr: "neutral", blink: 0 };
    return (<><Home16 f={f} target={[-3.2, 0.9, 0]} size={2.4} front /><Hero a={a} hands={[hand]} /><CallPhone m={m} f={f} call /><pointLight position={[c[0] + 0.05, c[1] + 0.2, c[2]]} color="#8fd6dc" intensity={0.22 + 0.1 * b * sg} distance={0.9} decay={1.6} /></>);
  }, { dof: { blur: 5, focus: (f: number) => lerp3(P15, [-3.05, 1.2, -0.08], ss(TAKE, CUT.s16, f)) } as Shot["dof"] });

// ================================================================ s17: "Yeah, I could eat a horse": the phone at his ear; behind him hooves and a fork
const CLOP = W.horse1 + 9, DING = W.horse1 + 16;
const s17 = sh("17-eat-a-horse", CUT.s17, CUT.s18, LOOK, move(CUT.s17, CUT.s18, [0.95, 1.5, 0.52], [0.74, 1.5, 0.6], [-1.0, 1.37, 1.02], [-1.0, 1.385, 1.0], 42, 40),
  ({ f }) => {
    const hear = ss(CLOP, CLOP + 7, f), lis = ss(DING, DING + 6, f), nod = f < CLOP ? 2.2 * S((f - CUT.s17) / 5.5) : 0, live = 1 - 0.85 * hear;
    const a: Act = { pose: liveOn({ ...STAND, spine: [1 - 2 * hear, 0, -2 * (1 - hear)], head: [nod, 0, 5 * (1 - hear)], neck: [0, 0, 0], shL: [-4, 0, 9 + 5 * hear], elL: -22 - 16 * hear }, f, 0.9 * live), t: hear > 0.5 ? tt(CLOP + 4) : tt(f), position: HP, rotationY: 118, look: [lerp(-9, 1, hear) + 9 * lis, -1 + 2 * hear],
      ...(f < CLOP - 1 ? { ...say(f, "smile", beats(W.yeah, W.horse1 + 10)), blink: 0 } : exprs(f, [[0, "smile"], [CLOP + 1, "shock"], [DING + 1, "wary"]])) };
    const q = { position: a.position, rotationY: a.rotationY, }, ear = hnd({ ...a, ...q }, -1, [-0.226, 1.465, 0.05], [0, 0, 1], [1, 0, 0], HAND.open).wrist, to = hnd({ ...a, ...q }, -1, [0.7, 1.465, -0.4], [0, 0, 1], [1, 0, 0], HAND.open).wrist;
    const n: V3 = [to[0] - ear[0], to[1] - ear[1], to[2] - ear[2]], fw = dirXZ(a.rotationY, 1), m = basis([-0.33 * fw[0], 1, -0.33 * fw[2]], n, ear, PK), e = m.elements;
    const hand = pinch({ side: -1, center: ear, up: [e[4], e[5], e[6]], face: [e[8], e[9], e[10]], size: [PHONE.h * PK, PHONE.w * PK, PHONE.d * PK], along: -0.04, roll: 1, pole: [-0.9, -0.5, -0.2] });
    return (<><Home16 f={f} target={[-1, 1, 1]} size={3} front /><Hero a={a} hands={[hand, hnd(a, 1, [0.262 + 0.02 * hear, 0.9 + 0.05 * hear, 0.07 + 0.07 * hear], [0.1, -1, 0.12], [-1, -0.1, 0.1], mixPose(HAND.relaxed, SPLAY, 0.6 * hear), { pole: [0.8, 1.0, -0.5] })]} /><CallPhone m={m} f={f} /></>);
  }, { dof: { blur: 3.4, focus: [-0.9, 1.45, 0.95] } });

// ================================================================ s18: there is a horse in your kitchen
const RISE = CUT.s19 + 1;
const TheHorse: React.FC<{ f: number; look?: [number, number]; nod?: number; blink?: number; hoofUp?: number; ears?: number; jaw?: number }> = ({ f, look = [0, 0], nod = 0, blink = 0, hoofUp = 1, ears = 0.5, jaw = 0 }) => <Horse position={HORSE_AT} t={tt(f)} look={look} nod={nod} blink={blink} hoofUp={hoofUp} fork={1} ears={ears} jaw={jaw} />;
const s18 = sh("18-horse", CUT.s18, CUT.s19, LOOK, move(CUT.s18, CUT.s19, [0.0, 1.62, 1.86], [-0.02, 1.6, 1.66], [-2.0, 1.36, -1.1], [-2.02, 1.38, -1.1], 45, 45),
  ({ f }) => {
    const st = ss(CUT.s18, CUT.s18 + 5, f), a: Act = { pose: liveOn({ ...STAND, spine: [-3 * st, 0, 0], head: [-2, 0, 0], shR: [-6, 0, -9], elR: -20 }, f, 0.35), t: tt(f), position: HP, rotationY: -146, look: [0, 3], expr: "shock", blink: 0 };
    const up = ss(W.theres + 2, W.horse2 + 3, f), bl = Math.max(0, 1 - Math.abs(f - (W.kitchen + 4)) / 3);
    return (<><Home16 f={f} target={[-2, 1, -1.2]} size={3.4} front /><Hero a={a} /><TheHorse f={f} look={[lerp(-4, 17, up), lerp(-16, 2, up)]} hoofUp={0} blink={bl} ears={lerp(0.1, 0.9, up)} /></>);
  }, { dof: { blur: 1.4, focus: [-2.3, 1.6, -1.1] } });

// ================================================================ s19: it is holding a fork
const s19 = sh("19-fork", CUT.s19, CUT.s20, LOOK, move(CUT.s19, CUT.s20, [-1.12, 1.42, 1.02], [-1.2, 1.42, 0.86], [-2.36, 1.28, -1.15], [-2.38, 1.29, -1.15], 46, 46),
  ({ f }) => { const bl = Math.max(0, 1 - Math.abs(f - (W.fork + 1)) / 4.5), nod = 13 * Math.sin(Math.PI * clamp01((f - W.fork + 4) / 15)) ** 2;
    return (<><Home16 f={f} target={[-2.3, 1, -1.1]} size={2.6} front /><TheHorse f={f} look={[12, 0]} nod={nod} blink={bl} hoofUp={ss(RISE - 9, RISE + 9, f)} ears={0.7} /></>); }, { dof: { blur: 1.8, focus: [-2.35, 1.4, -1.05] } });

// ================================================================ s20: no, no, no! A step back on every word
const NO = [W.no1, W.no2, W.no3], AZ20 = 142, STEP = 0.18;
const back = (f: number) => NO.reduce((s, n) => s + STEP * ss(n - 1, n + 7, f), 0);
const hit = (f: number) => NO.reduce((s, n) => s + (f >= n - 1 ? Math.exp(-(f - n + 1) / 4) : 0), 0);
const at20 = (f: number): V3 => plus(HP, dirXZ(AZ20, -back(f)));
const s20 = sh("20-no", CUT.s20, CUT.s21, LOOK, [{ f: CUT.s20, cut: true, pos: (f) => plus([HP[0], 1.47, HP[2]], dirXZ(AZ20 + 9, 1.16 - 0.16 * u01(f, CUT.s20, CUT.s21))), look: (f) => { const p = lerp3(HP, plus(HP, dirXZ(AZ20, -3 * STEP)), u01(f, CUT.s20, CUT.s21)); return [p[0], 1.375, p[2]]; }, fov: 47 }],
  ({ f }) => {
    const h = Math.min(1, hit(f)), k = NO.filter((n) => f >= n - 1).length, leg = NO.reduce((s, n) => s + Math.sin(Math.PI * clamp01((f - n + 1) / 8)), 0), sd = k % 2 ? 1 : -1, sh20 = 7 * h * S(f * 1.9);
    const a: Act = { pose: { ...STAND, root: [0, -0.03 * leg, 0], pelvis: [-3 * leg, 0, 0], spine: [-6 - 5 * h, 3 * sd * h, 0], neck: [2, 0, 0], head: [5 * h, sh20, -3 * sd * h], hipL: [sd > 0 ? 20 * leg : -6 * leg, 0, 4], knL: 6 + 26 * leg * (sd > 0 ? 1 : 0.3), hipR: [sd > 0 ? -6 * leg : 20 * leg, 0, -4], knR: 6 + 26 * leg * (sd > 0 ? 0.3 : 1) }, t: tt(f), position: at20(f), rotationY: AZ20 + 5, look: [7, -1], ...say(f, "scared", beats(W.no1, W.no3 + 4), "alarm"), blink: 0 };
    const p = 0.06 * h, w = 0.02 * S(f * 0.9), up = ss(CUT.s20 - 5, CUT.s20 + 3, f);
    const H = [hnd(a, 1, [0.185, lerp(1.0, 1.1, up) + w, 0.27 + p], [0.12, 1, 0.12], [0, 0.05, 1], SPLAY), hnd(a, -1, [-0.185, lerp(0.98, 1.09, up) - w, 0.27 + p], [-0.12, 1, 0.12], [0, 0.05, 1], SPLAY)];
    return (<><Home16 f={f} target={[-0.8, 1, 1.3]} size={3} front /><Hero a={a} hands={H} gain={1.06} /></>);
  }, { dof: { blur: 3, focus: (f: number) => { const p = at20(f); return [p[0], 1.45, p[2]]; } } as Shot["dof"] });

// ================================================================ s21: "This is driving me up the wall!" - and the room begins to do it
const P21: V3 = [-0.72, 0, 1.28], YANK = W.wall1 + 11;
const quake = (f: number) => { const k = ss(W.driving + 2, W.wall1, f) * (1 + 0.5 * ss(W.wall1, CUT.s22, f)); return { k, s: k * (0.75 * S(f * 0.42) + 0.25 * S(f * 1.05 + 1)), j: k * S(f * 2.9) }; };
const s21 = sh("21-up-the-wall", CUT.s21, CUT.s22, LOOK, move(CUT.s21, CUT.s22, [-0.38, 1.3, 3.5], [-0.42, 1.32, 3.24], [-1.05, 1.36, 1.0], [-1.04, 1.39, 1.0], 52, 52),
  ({ f }) => {
    const { k, s, j } = quake(f), y = clamp01((f - YANK) / 11), yy = y * y, inh = ss(CUT.s21 - 2, W.this - 1, f) * (1 - ss(W.this, W.this + 5, f)), sway = 5 * S((f - W.this) / 5.2) * ss(W.this, W.driving, f);
    const pos: V3 = [P21[0] + 0.85 * yy, 0.0125 * Math.abs(j) * (y > 0 ? 0 : 1) + 0.95 * yy, P21[2] - 2.3 * yy];
    const pose: PoseDef = { ...STAND, pelvis: [-34 * yy, 0, 0], spine: [-8 * inh + 6 * (1 - inh) - 14 * yy, 0.4 * sway, sway * 0.5 + 0.8 * j], neck: [0, 0, 0], head: [-10 * inh - 6 * ss(W.wall1 - 3, W.wall1 + 4, f), 0, sway * 0.6 + 1.6 * j], hipL: [-46 * yy, 0, 6], knL: 6 + 30 * yy, hipR: [-60 * yy, 0, -6], knR: 6 + 14 * yy };
    const a: Act = { pose, t: tt(f), position: pos, rotationY: 6, look: [2, 3], ...say(f, "strain", beats(W.this, W.wall1 + 4), "scream"), blink: 0 };
    // both palms on the sides of the head, fingers in the hair; when he is pulled away the arms fly forward
    const G = (sd: 1 | -1): FH => { const h = 1.475 + 0.006 * j, on = hnd(a, sd, [sd * 0.235, h, 0.02], [-sd * 0.18, 1, -0.12], [-sd, -0.1, 0.05], HAND.open, { pole: [sd * 0.85, 0.7, 0.55] }), fly = hnd(a, sd, [sd * 0.3, 1.36, 0.4], [sd * 0.2, 0.25, 1], [0, -1, 0.2], SPLAY, { pole: [sd * 1.2, 0.9, 0.1] }), q = ss(YANK - 1, YANK + 5, f); return { ...on, wrist: lerp3(on.wrist, fly.wrist, q), dir: lerp3(on.dir, fly.dir, q), palm: lerp3(on.palm, fly.palm, q), pose: mixPose(HAND.open, SPLAY, q) }; };
    return (<><Home16 f={f} target={[-1, 1, 0.4]} size={3.4} front shake={s * 2.2} /><Hero a={a} hands={[G(1), G(-1)]} ground={y > 0.3 ? -50 : 0} /><TheHorse f={f} look={[14, 4]} hoofUp={1} ears={lerp(0.7, -0.6, k)} blink={0} /></>);
  }, { dof: { blur: 1, focus: [-0.72, 1.45, 1.28] } });

// ================================================================ s22: now you're in a car. On the wall
// Everything about him is posed in CAR SPACE (WallCarFrame). The camera starts inside the car with a 90 degree roll, so the car stands level; then it leaves through the passenger's window,
// swings round to the front of the wall and turns upright.
const V = (a: V3) => new THREE.Vector3(...a);
const T0 = 1205, T1 = 1246;
const g01 = (a: number, b: number, f: number) => { const x = clamp01((f - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
const EYE_A: V3 = carToWorld([-0.6, 1.2, 0.56]), LOOK_A: V3 = carToWorld([0.4, 1.09, 0.1]), LOOK_B: V3 = [0.42, 2.5, -2.9], AX: V3 = [0.2, 0, -2.42], AZ_B = 62, RB = 2.95, YB = 5, FB = 78;
const camPos = (f: number): V3 => { const k = g01(T0, T1, f), q = g01(T0 + 4, T1, f), drift = 0.05 * u01(f, CUT.s22, T0), r0 = EYE_A[0] - AX[0], r = lerp(r0 - drift, RB, k) + 0.12 * u01(f, T1 - 8, CUT.s23 + 8), az = lerp(90, AZ_B, q) * D2R; return [AX[0] + r * S(az), lerp(EYE_A[1], YB, q), AX[2] + r * Math.cos(az) + (EYE_A[2] - AX[2]) * (1 - q)]; };
const camLook = (f: number): V3 => lerp3(LOOK_A, LOOK_B, g01(T0 + 6, T1, f));
/** the roll that makes world +z (the car's roof) point up on the screen */
const roofRoll = (p: V3, l: V3) => { const m = new THREE.Matrix4().lookAt(V(p), V(l), new THREE.Vector3(0, 1, 0)), x = new THREE.Vector3(), y = new THREE.Vector3(); m.extractBasis(x, y, new THREE.Vector3()); return Math.atan2(-x.z, y.z) / D2R; };
const ROLL_A = roofRoll(EYE_A, LOOK_A);
const camRoll = (f: number) => (f <= T0 ? roofRoll(camPos(f), camLook(f)) : lerp(ROLL_A, 0, g01(T0, T1 - 3, f)));
/** what the parts inside the car take for the camera: the same camera, told in car space (the print dots and the face size are measured with it) */
const INV = WALL_CAR.clone().invert();
const CarStage: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const st = useStage(), p = V(st.cam.pos).applyMatrix4(INV), l = V(st.cam.look).applyMatrix4(INV), up = new THREE.Vector3(0, 1, 0), z = V(st.cam.look).sub(V(st.cam.pos)).normalize();
  const m = new THREE.Matrix4().lookAt(V(st.cam.pos), V(st.cam.look), up), y = new THREE.Vector3().setFromMatrixColumn(m, 1).applyAxisAngle(z.clone().negate(), st.cam.roll * D2R).transformDirection(INV);
  const c = new THREE.Matrix4().lookAt(p, l, up), cx = new THREE.Vector3().setFromMatrixColumn(c, 0), cy = new THREE.Vector3().setFromMatrixColumn(c, 1);
  const info: StageInfo = { ...st, cam: { ...st.cam, pos: p.toArray() as V3, look: l.toArray() as V3, roll: Math.atan2(-y.dot(cx), y.dot(cy)) / D2R } };
  return <StageCtx.Provider value={info}><WallCarFrame>{children}</WallCarFrame></StageCtx.Provider>;
};
/** misted windows: soft grey daylight with drops on the inside of the glass; they clear while the camera leaves the car */
const mistTex = () => canvasTex("v16mist", 512, 256, (g) => {
  const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, "#d3dee5"); q.addColorStop(0.55, "#b9c8d1"); q.addColorStop(0.8, "#98aab2"); q.addColorStop(1, "#8b9ca2"); g.fillStyle = q; g.fillRect(0, 0, 512, 256);
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 9; i++) { const x = r() * 512, w = 60 + r() * 90; const b = g.createRadialGradient(x, 200, 4, x, 200, w); b.addColorStop(0, "rgba(104,128,112,0.4)"); b.addColorStop(1, "rgba(104,128,112,0)"); g.fillStyle = b; g.fillRect(0, 90, 512, 166); }
  for (let i = 0; i < 150; i++) { const x = r() * 512, y = r() * 256, w = 1.2 + 2.6 * r() * r(); g.fillStyle = "rgba(84,104,116,0.5)"; g.beginPath(); g.ellipse(x, y, w, w * 1.25, 0, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,0.8)"; g.beginPath(); g.arc(x - w * 0.25, y + w * 0.35, w * 0.45, 0, 7); g.fill(); }
  for (let i = 0; i < 12; i++) { const x = r() * 512, y = r() * 120; g.strokeStyle = "rgba(236,243,247,0.6)"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 50 + 70 * r()); g.stroke(); }
});
const pane = (k: string, a: V3, b: V3, c: V3, d: V3) => memo(`v16:mist:${k}`, () => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([...a, ...b, ...c, ...d]), 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return g; });
const Mist: React.FC<{ o: number }> = ({ o }) => {
  const m = memo("v16:mistM", () => new THREE.MeshBasicMaterial({ map: mistTex(), transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })); m.opacity = o; if (o < 0.004) return null;
  const x0 = 0.776, x1 = 0.66;
  return (<>{[pane("dF", [x0, 0.955, 1.06], [x0, 0.955, -0.08], [x1, 1.485, -0.1], [x1, 1.485, 0.26]), pane("dR", [x0, 0.955, -0.12], [x0, 0.955, -1.37], [x1, 1.485, -0.9], [x1, 1.485, -0.13]), pane("w", [-0.75, 0.97, 1.1], [0.75, 0.97, 1.1], [0.635, 1.485, 0.31], [-0.635, 1.485, 0.31]), pane("b", [0.75, 0.965, -1.4], [-0.75, 0.965, -1.4], [-0.635, 1.485, -0.935], [0.635, 1.485, -0.935])].map((g, i) => <mesh key={i} geometry={g} material={m} layers={NOINK} renderOrder={4} />)}</>);
};
/** a fist round the rim of the steering wheel: the rim (r 0.0155) runs along the hand's z through [0.072, 0.0275] */
const RIMFIST = handPose({ index: [2, 55, 72], middle: [0, 57, 73], ring: [-2, 59, 74], pinky: [-5, 62, 76], thumb: [0.05, 0.036, 0.09] }), HS = 1.15;
const rimHand = (side: 1 | -1, ang: number, turn = 0): FH => {
  const [wx, wy, wz] = CAR16.wheel, R = CAR16.wheelR, t = CAR16.wheelTilt, a = (side > 0 ? ang : 180 - ang) * D2R + turn, L = (x: number, y: number, z: number) => new THREE.Vector3(x, y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t));
  const p = L(R * Math.cos(a), R * S(a), 0).add(new THREE.Vector3(wx, wy, wz)), tan = L(-S(a) * side, Math.cos(a) * side, 0).normalize(), out = L(Math.cos(a), S(a), 0).normalize(), fwd = L(0, 0, 1);
  // fingers go forward past the outside of the rim and close round it; the thumb lies along the rim
  const Y = out.clone().multiplyScalar(-1).addScaledVector(fwd, 0.55); Y.addScaledVector(tan, -Y.dot(tan)).normalize(); const X = new THREE.Vector3().crossVectors(Y, tan).multiplyScalar(side > 0 ? -1 : 1).normalize(); if (X.dot(fwd) < 0) X.negate();
  const w = p.addScaledVector(X, -0.072 * HS).addScaledVector(Y, -0.0275 * HS); return { side, wrist: w.toArray() as V3, dir: X.toArray() as V3, palm: Y.toArray() as V3, pose: RIMFIST, pole: [side * 0.75, 0.35, -0.1], s: HS };
};
const Driver: React.FC<{ f: number }> = ({ f }) => {
  const n = f - CUT.s22, land = Math.exp(-n / 4.5) * Math.cos(n / 2.1), real = ss(W.on2 - 14, W.on2 - 2, f), wob = 0.05 * S(f / 7) * (1 - real);
  const yaw = lerp(lerp(-20, -36, ss(CUT.s22 + 5, CUT.s22 + 15, f)), -22, ss(W.now + 6, W.car2 - 6, f)) - 8 * real, pose: PoseDef = { root: [0, CAR16.seat[1] + 0.08 - 0.86 + 0.02 * land, 0], pelvis: [-10, 0, 0], spine: [4 + 7 * land + 32 * real, 0, 0], neck: [4, 0, 0], head: [3 + 5 * land, 0, 3 * S(f / 11)], ikFL: { ankle: [0.1, 0.335, 0.6], pole: [0.16, 0.95, 0.7], toe: -14 }, ikFR: { ankle: [-0.1, 0.335, 0.62], pole: [-0.16, 0.95, 0.7], toe: -10 } };
  const a: Act = { pose, t: tt(f), position: [CAR16.seat[0], 0, CAR16.seat[2]], rotationY: 0, look: [yaw, lerp(0, 24, real)], ...exprs(f, [[0, "scared"], [CUT.s22 + 12, "curious"], [W.car2 - 5, "worried"], [W.on2 - 6, "scared"]]) };
  return <CarStage><Hero a={a} hands={[rimHand(1, 14, wob), rimHand(-1, 14, wob)]} shadow={false} gain={1.03} /><Mist o={1 - ss(T0 + 3, T0 + 19, f)} /></CarStage>;
};
const s22 = sh("22-car-on-the-wall", CUT.s22, CUT.s23, LOOK, [{ f: CUT.s22, cut: true, pos: camPos, look: camLook, fov: (f) => lerp(61, FB, g01(T0, T1, f)), roll: camRoll }],
  ({ f }) => (<><Home16 f={f} target={[0.3, 2.4, -2]} size={3.8} car={1} fall={clamp01((f - 1211) / 48)} shake={0.5 * Math.exp(-Math.max(0, f - CUT.s22) / 30) * S(f * 0.42)} /><Driver f={f} /><TheHorse f={f} look={[30, 14]} hoofUp={1} ears={0.8} />
    <Cat t={tt(f)} pose="sit" position={[-0.35, HOME.couch.seatY, HOME.couch.seatZ]} rotationY={16} look={[10, 24]} /><PetDog t={tt(f)} pose="sit" position={[0.62, HOME.couch.seatY, HOME.couch.seatZ]} rotationY={-8} look={[-8, 26]} />
    <pointLight position={carToWorld([-0.45, 1.36, 0.45])} color="#dbe7ef" intensity={0.5 * (1 - ss(T0, T0 + 20, f))} distance={2} decay={1.4} /></>),
  { dof: { blur: (f: number) => lerp(1.6, 0, ss(T0, T0 + 14, f)), focus: carToWorld([0.38, 1.18, 0.18]) } as Shot["dof"] });

export const shotsHorse = (): Shot[] => [s15, s17, s18, s19, s20, s21, s22];
