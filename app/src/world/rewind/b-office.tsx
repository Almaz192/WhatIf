// What If 14, agent B: the office (after world/death/officeA, re-dressed: sky-blue walls, a water cooler, a meeting table) and shots 3 (the coffee on
// the white jacket) and 4 ("Mom" in the meeting). Both run backwards: shot time goes through rewT, so drops fly back into the cup and the jacket
// is white again. Metres, y up; the window wall at z = -2.6.
import React from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { youMats } from "../../cast/You";
import { Parts, V3, box, rbox, cyl, wallWithHoles, std, canvasTex, StaticParts } from "../sleep/nightsKit";
import { CoffeeCup } from "../ten/street";
import { seatedK } from "../luck/kitB";
import { sh, W, CUT, P, Act, tt, liveOn, exprs, rewT, still, u01, lerp, lerp3, clamp01, mtx, toW, placed, says, Ex } from "../../videos/rewind/act";
import { HERO, BOSS, COLLEAGUES } from "../../videos/rewind/cast";
import { memo, rng } from "../util";
import { pinch } from "./b-util";

const e = (f: number, k: [number, Ex][]) => exprs(f, k);
const R = { x: 2.4, z0: -2.6, H: 3.0, win: { a: [-1.55, 1.55] as [number, number], y: [0.95, 2.55] as [number, number] } };

const skyline = () => canvasTex("rb:skyline", 1024, 576, (g) => {
  const s = g.createLinearGradient(0, 0, 0, 576); s.addColorStop(0, "#5fa9e8"); s.addColorStop(0.7, "#bfe0f6"); s.addColorStop(1, "#f4ead2");
  g.fillStyle = s; g.fillRect(0, 0, 1024, 576);
  g.fillStyle = "rgba(255,255,255,0.9)"; for (const [x, y, r] of [[160, 110, 42], [205, 96, 52], [255, 114, 40], [700, 160, 34], [740, 148, 44], [780, 164, 32]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  const r = rng(5), cols = ["#8aa6c0", "#c8a98c", "#7690ac", "#b07f68", "#9ab4a8"];
  for (let L = 0; L < 2; L++) for (let x = -20; x < 1024;) { const w = 60 + r() * 70, h = (L ? 90 : 170) + r() * (L ? 120 : 190); g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, 576 - h, w, h); g.fillStyle = "#e8f2f8"; for (let yy = 576 - h + 14; yy < 570; yy += 30) for (let xx = x + 8; xx < x + w - 14; xx += 22) g.fillRect(xx, yy, 11, 15); x += w + 6 + r() * 30; }
});
function parts(): Parts {
  const P: Parts = {}, [w0, w1] = R.win.a, [y0, y1] = R.win.y;
  box(P, "floor", [-R.x - 0.15, R.x + 0.15], [-0.06, 0], [R.z0 - 0.15, 3.4], 1);
  box(P, "ceil", [-R.x - 0.15, R.x + 0.15], [R.H, R.H + 0.05], [R.z0 - 0.15, 3.4], 1);
  wallWithHoles(P, "wall", "z", [R.z0 - 0.15, R.z0], [-R.x, R.x], R.H, [{ a: R.win.a, y: R.win.y }], 1);
  box(P, "wall", [-R.x - 0.15, -R.x], [0, R.H], [R.z0 - 0.15, 3.4], 1); box(P, "wall", [R.x, R.x + 0.15], [0, R.H], [R.z0 - 0.15, 3.4], 1);
  const zf: [number, number] = [R.z0 - 0.1, R.z0 + 0.03];
  box(P, "trim", [w0 - 0.07, w1 + 0.07], [y0 - 0.07, y0 + 0.006], zf); box(P, "trim", [w0 - 0.07, w1 + 0.07], [y1 - 0.006, y1 + 0.07], zf);
  box(P, "trim", [w0 - 0.066, w0 + 0.006], [y0 + 0.003, y1 - 0.003], zf); box(P, "trim", [w1 - 0.006, w1 + 0.066], [y0 + 0.003, y1 - 0.003], zf);
  for (const x of [w0 + (w1 - w0) / 3, w0 + (2 * (w1 - w0)) / 3]) box(P, "trim", [x - 0.025, x + 0.025], [y0 + 0.002, y1 - 0.002], [R.z0 - 0.07, R.z0 - 0.02]);
  box(P, "trim", [-R.x, R.x], [0, 0.1], [R.z0, R.z0 + 0.025]);
  // water cooler (left), a tall plant (right), a filing cabinet, a wall clock body, a framed chart
  rbox(P, "white", [-1.55, 0.5, -2.25], [0.34, 1.0, 0.32], 0.03); cyl(P, "water", [-1.55, 1.0, -2.25], 0.14, 0.14, 0.3, 24); cyl(P, "water", [-1.55, 1.3, -2.25], 0.14, 0.05, 0.08, 24);
  rbox(P, "red", [-1.6, 0.82, -2.08], [0.035, 0.05, 0.03], 0.008); rbox(P, "blue", [-1.5, 0.82, -2.08], [0.035, 0.05, 0.03], 0.008);
  cyl(P, "pot", [1.5, 0, -2.1], 0.16, 0.22, 0.34, 24); cyl(P, "woodD", [1.5, 0.34, -2.1], 0.025, 0.02, 0.6, 8);
  const r = rng(3); for (let i = 0; i < 46; i++) { const a = r() * 6.3, q = r() * 0.26; rbox(P, i % 3 ? "leaf" : "leafD", [1.5 + Math.cos(a) * q, 0.85 + r() * 0.65, -2.1 + Math.sin(a) * q * 0.7], [0.11, 0.17, 0.035], 0.03, a); }
  rbox(P, "metal", [2.1, 0.5, -2.3], [0.44, 1.0, 0.45], 0.02); for (let i = 0; i < 3; i++) rbox(P, "white", [2.1, 0.25 + i * 0.3, -2.065], [0.16, 0.03, 0.02], 0.008);
  return P;
}
const mats = () => memo("rb:office:m", () => ({
  floor: std("#8b93a8", 0.95), ceil: std("#f4f4ee", 0.95), wall: std("#bfdbe4", 0.9), trim: std("#fbf7ee", 0.55), white: std("#f1efe8", 0.5), water: std("#6fc0e8", 0.15, 0.2), red: std("#d8483a", 0.5), blue: std("#3a7ad8", 0.5),
  pot: std("#c4683e", 0.8), woodD: std("#6a4a30", 0.7), leaf: std("#3f8a46", 0.8), leafD: std("#2f6a3a", 0.8), metal: std("#9aa0ac", 0.45, 0.4),
} as Record<string, THREE.Material>));
export const OfficeSet: React.FC = () => (
  <group>
    <StaticParts id="rb:office" build={parts} mats={mats()} noCast={["floor", "ceil", "wall", "trim"]} />
    <mesh position={[0, 1.75, R.z0 - 0.125]} material={memo("rb:skylineM", () => new THREE.MeshBasicMaterial({ map: skyline(), toneMapped: false }))} layers={NOINK}><planeGeometry args={[3.3, 1.75]} /></mesh>
    <LookRig look="interior" background={false} sunWorld={[-0.4, 0.55, 0.75]} target={[0, 1.1, -0.6]} shadowSize={4} keyColor="#fff0d8" keyI={1.5} sky="#eef4ff" ground="#a89888" fillI={1.05} />
    <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.4} />
  </group>
);

// ================================================================ s3: the coffee
const cupM = (base: V3, fwd: V3, tilt: number) => {
  const up = new THREE.Vector3(fwd[0] * Math.sin(tilt), Math.cos(tilt), fwd[2] * Math.sin(tilt)).normalize();
  return new THREE.Matrix4().compose(new THREE.Vector3(...base), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up), new THREE.Vector3(1, 1, 1));
};
const heroAct3 = (t: number, f: number): Act => {
  const turn = u01(t, W.spill - 9, W.spill + 1), jolt = u01(t, W.spill - 3, W.spill + 3) * (1 - 0.3 * u01(t, W.spill + 14, W.spill + 26));
  return { pose: liveOn({ spine: [2 + 8 * jolt, 0, 0], head: [4 * jolt, 0, 0], shL: [3, 0, 10 + 16 * jolt], elL: -16 - 30 * jolt, hipL: [0, 0, 3], hipR: [0, 0, -3] }, t, 0.6), t: tt(t), position: [-0.34, 0, 0], rotationY: lerp(8, 68, turn), look: [lerp(-4, 4, turn), lerp(0, -10, u01(f, W.spill + 6, W.spill + 14))],
    ...e(f, [[0, "smile"], [W.spill + 1, "shock"], [W.boss + 2, "panic"], [W.rw3 + 18, "relieved"]]) };
};
/** the cup in his hand at scene time t: bottom centre, the way it faces, how far it tips */
const cupAt = (t: number, f: number) => {
  const a = heroAct3(t, f), jolt = u01(t, W.spill - 4, W.spill + 3), back = u01(t, W.spill + 12, W.spill + 24);
  const base = toW(a, lerp3(lerp3([-0.15, 1.08, 0.33], [-0.13, 1.19, 0.43], jolt), [-0.14, 1.12, 0.38], back));
  const fwd = toW({ position: [0, 0, 0], rotationY: a.rotationY }, [0, 0, 1]);
  return { a, base, fwd, tilt: lerp(lerp(0.05, 1.45, jolt), 0.55, back) };
};
const STAIN = { x: -0.07, y: 0.09 };              // over the white of the jacket on his side, lapping onto the shirt
/** the front of the jacket in the chest bone's space (the torso profile of cast/You) */
const PROFILE: [number, number][] = [[-0.15, 0], [-0.148, 0.12], [-0.136, 0.172], [-0.08, 0.176], [0, 0.172], [0.1, 0.172], [0.19, 0.174], [0.25, 0.166], [0.29, 0.142], [0.322, 0.105], [0.34, 0.068], [0.346, 0]];
const frontZ = (y: number, x: number, b: number) => {
  let r = 0; for (let i = 1; i < PROFILE.length; i++) if (y >= PROFILE[i - 1][0] && y <= PROFILE[i][0]) r = lerp(PROFILE[i - 1][1], PROFILE[i][1], (y - PROFILE[i - 1][0]) / (PROFILE[i][0] - PROFILE[i - 1][0]));
  const u = Math.min(0.96, Math.abs(x) / Math.max(0.01, r));
  return (r * 0.66 * Math.pow(1 - u * u * u, 1 / 3)) * b;
};
const onChest = (x: number, y: number, lift = 0): V3 => [x, y, frontZ(y, x, BOSS.build ?? 1) + 0.024 + lift];
/** a flat ragged blot lying on the jacket, growing with g (0..1), with two runs going down */
const Stain: React.FC<{ spine: THREE.Matrix4; g: number }> = ({ spine, g }) => {
  if (g <= 0.02) return null;
  const k = Math.round(g * 20) / 20;
  const geo = memo(`rb:stain${k}`, () => {
    const N = 40, rings = [0, 0.4, 0.72, 1], pos: number[] = [], idx: number[] = [], r = rng(71);
    const rad = Array.from({ length: N }, (_, i) => (0.03 + 0.084 * k) * (0.68 + 0.5 * r() + (i % 7 === 0 ? 0.3 : 0)));
    const run = (a: number) => { const d1 = Math.max(0, 1 - Math.abs(a - 4.55) / 0.28), d2 = Math.max(0, 1 - Math.abs(a - 5.1) / 0.22); return (d1 * 0.11 + d2 * 0.065) * k * k; };
    rings.forEach((q) => { for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, rr = rad[i] * q, x = STAIN.x + Math.cos(a) * rr, y = STAIN.y + Math.sin(a) * rr - run(a) * q * q; pos.push(...onChest(x, y)); } });
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N), c = a + N, d = b + N; idx.push(a, c, b, b, c, d); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals(); return bg;
  });
  const m = memo("rb:coffee", () => new THREE.MeshStandardMaterial({ color: "#5a2e14", roughness: 0.55, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  return (
    <group matrixAutoUpdate={false} matrix={spine}>
      <mesh geometry={geo} material={m} layers={NOINK} />
      {[[0.03, 0.18, 0.012], [-0.13, 0.15, 0.009], [0.055, 0.035, 0.008], [-0.12, 0.0, 0.011], [-0.04, 0.215, 0.007]].map(([x, y, s], i) => k > 0.3 + i * 0.1 ? <mesh key={i} position={onChest(x, y, 0.004)} scale={[s, s, 0.003]} material={m} layers={NOINK}><sphereGeometry args={[1, 10, 8]} /></mesh> : null)}
    </group>
  );
};
const NDROPS = 22, FLIGHT = 9;
const Drops: React.FC<{ t: number; f: number; target: (x: number, y: number) => V3 }> = ({ t, f, target }) => {
  const r = rng(88), m = memo("rb:coffeeD", () => std("#6a3818", 0.25)), geo = memo("rb:dropG", () => new THREE.SphereGeometry(1, 12, 10));
  return (
    <>
      {Array.from({ length: NDROPS }, (_, i) => {
        const L = W.spill - 1 + i * 0.6, jx = (r() - 0.5) * 0.09, jy = (r() - 0.45) * 0.1, arc = 0.04 + 0.11 * r(), side = (r() - 0.5) * 0.09, size = 0.012 + 0.012 * r(), u = (t - L) / FLIGHT;
        if (u <= 0 || u >= 1) return null;
        const c = cupAt(L, f), mouth = new THREE.Vector3(0, 0.14, 0).applyMatrix4(cupM(c.base, c.fwd, c.tilt)).toArray() as V3, to = target(STAIN.x + jx, STAIN.y + jy);
        const at = (q: number): V3 => [lerp(mouth[0], to[0], q), lerp(mouth[1], to[1], q) + arc * 4 * q * (1 - q), lerp(mouth[2], to[2], q) + side * Math.sin(q * Math.PI)];
        const p = at(u), d = new THREE.Vector3(...at(Math.min(1, u + 0.06))).sub(new THREE.Vector3(...at(Math.max(0, u - 0.06))));
        const stretch = 1.3 + Math.min(1.6, d.length() * 14) * (i < 12 ? 1.4 : 0.8);
        return <mesh key={i} geometry={geo} material={m} position={p} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())} scale={[size, size * stretch, size]} castShadow layers={NOINK} />;
      })}
    </>
  );
};
const s3 = sh("s3", "interior", still(CUT.s3, [0.05, 1.45, 3.05], [0.05, 1.25, 0], 37),
  ({ f }) => {
    const t = rewT(f, CUT.s3, W.rw3 + 1, 3.9, W.spill - 8), c = cupAt(t, f);
    const surprised = u01(t, W.spill + 7, W.spill + 13);
    const boss: Act = { pose: liveOn({ spine: [-5 * surprised, 0, 0], head: [10 * u01(f, W.spill + 12, W.spill + 20) * (1 - u01(f, W.boss, W.boss + 8)), 0, 0], shL: [-6 * surprised, 0, 9 + 30 * surprised], elL: -16 - 50 * surprised, shR: [-6 * surprised, 0, -9 - 30 * surprised], elR: -16 - 50 * surprised, hipL: [0, 0, 3], hipR: [0, 0, -3] }, f, 0.6), t: tt(f) + 2, position: [0.46, 0, 0], rotationY: -46, look: [lerp(0, 14, u01(f, W.boss, W.boss + 6) * (1 - u01(f, W.rw3, W.rw3 + 8))), 0],
      ...e(f, [[0, "smile"], [W.spill + 7, "gasp"], [W.boss - 1, "grim"], [W.rw3 + 16, "smile"]]) };
    const spine = youMats(placed(BOSS, boss)).spine;
    const target = (x: number, y: number) => new THREE.Vector3(...onChest(x, y)).applyMatrix4(spine).toArray() as V3;
    const cm = cupM(c.base, c.fwd, c.tilt);
    const mid = new THREE.Vector3(0, 0.066, 0).applyMatrix4(cm).toArray() as V3, up = new THREE.Vector3(0, 1, 0).transformDirection(cm).toArray() as V3;
    const hand = pinch({ side: -1, center: mid, up, face: [-c.fwd[0], 0, -c.fwd[2]], size: [0.135, 0.082, 0.078], along: -0.01, roll: 1, pole: [-0.5, -0.8, 0.4] });
    return (<>
      <OfficeSet />
      <P s={HERO} a={c.a} hands={[hand]} seed={8} />
      <P s={BOSS} a={boss} seed={14} />
      <CoffeeCup matrix={cm} />
      <Stain spine={spine} g={clamp01((t - (W.spill + FLIGHT - 2)) / 15)} />
      <Drops t={t} f={f} target={target} />
    </>);
  });

// ================================================================ s4: "Mom."
const Table: React.FC = () => {
  const top = memo("rb:mtop", () => std("#b87a4a", 0.4)), leg = memo("rb:mleg", () => std("#3a3e4a", 0.4, 0.5)), paper = memo("rb:paper", () => std("#fbf8f0", 0.9)), mug = ["#d8483a", "#3a7ad8", "#e8b23a"].map((c, i) => memo(`rb:mug${i}`, () => std(c, 0.4)));
  return (
    <group>
      <mesh material={top} position={[0, 0.715, -0.25]} castShadow receiveShadow><boxGeometry args={[1.7, 0.05, 0.62]} /></mesh>
      {[[-0.75, -0.5], [0.75, -0.5], [-0.75, 0.0], [0.75, 0.0]].map(([x, z], i) => <mesh key={i} material={leg} position={[x, 0.345, z]} castShadow><boxGeometry args={[0.05, 0.69, 0.05]} /></mesh>)}
      {[[-0.38, -0.2, 0.2], [0.05, -0.34, -0.1], [0.4, -0.12, 0.3]].map(([x, z, a], i) => <mesh key={i} material={paper} position={[x, 0.7435, z]} rotation={[0, a, 0]} receiveShadow><boxGeometry args={[0.16, 0.004, 0.22]} /></mesh>)}
      {[[-0.6, -0.14], [0.26, -0.4], [0.58, -0.32]].map(([x, z], i) => <mesh key={i} material={mug[i]} position={[x, 0.795, z]} castShadow><cylinderGeometry args={[0.038, 0.035, 0.105, 18]} /></mesh>)}
    </group>
  );
};
const SeatBack: React.FC<{ p: V3; yaw: number }> = ({ p, yaw }) => {
  const m = memo("rb:seat", () => std("#3a4660", 0.8)), leg = memo("rb:mleg", () => std("#3a3e4a", 0.4, 0.5));
  return (
    <group position={p} rotation={[0, (yaw * Math.PI) / 180, 0]}>
      <mesh material={m} position={[0, 0.43, -0.02]} castShadow><boxGeometry args={[0.46, 0.07, 0.42]} /></mesh>
      <mesh material={m} position={[0, 0.76, -0.25]} castShadow><boxGeometry args={[0.44, 0.52, 0.07]} /></mesh>
      <mesh material={leg} position={[0, 0.2, -0.02]} castShadow><cylinderGeometry args={[0.035, 0.035, 0.4, 10]} /></mesh>
    </group>
  );
};
const s4 = sh("s4", "interior", still(CUT.s4, [0, 1.56, 2.3], [0, 1.15, -0.8], 44),
  ({ f }) => {
    const t = rewT(f, CUT.s4, W.rw4 + 1, 2.5, CUT.s4 + 3);
    const up = u01(t, CUT.s4 + 4, W.mom - 2), turn = u01(t, W.momEnd + 1, W.momEnd + 6);
    const h: Act = { pose: liveOn(seatedK(0.46, 1, 2, { head: [0, 0, 0], shL: [-20, 0, 10], elL: -60, shR: [lerp(-20, -14, up), 0, lerp(-10, -166, up)], elR: lerp(-60, -14, up) }), t, 0.5), t: tt(t), position: [0, 0, -0.82], rotationY: 0,
      ...(f < W.rw4 ? (f >= W.momEnd + 7 ? { expr: "embarrassed" as Ex } : says(f, "smile", [[W.mom, W.momEnd + 1]])) : e(f, [[0, "embarrassed"], [W.rw4 + 8, "relieved"]])) };
    const mate = (i: number, pos: V3, rot: number, turnYaw: number): Act => ({ pose: liveOn(seatedK(0.46, COLLEAGUES[i].height ?? 1, 3, { head: [0, 0, 0] }), t + i * 40, 0.8), t: tt(t) + i * 3, position: pos, rotationY: rot, look: [lerp(0, turnYaw, turn), 0], ...e(t, [[0, "neutral"], [W.momEnd + 3, "eyebrow"]]) });
    const A = mate(0, [-0.66, 0, -1.3], 4, 62), B = mate(1, [0.52, 0, -1.36], -4, -62);
    const boss: Act = { pose: liveOn(seatedK(0.46, 1, 4, { head: [0, 0, 0] }), t + 9, 0.8), t: tt(t) + 5, position: [0.6, 0, -0.3], rotationY: -38, look: [lerp(30, -66, turn), 0], ...e(t, [[0, "smile"], [W.momEnd + 4, "grim"]]) };
    return (<>
      <OfficeSet />
      <Table />
      <SeatBack p={[0, 0, -0.82]} yaw={0} /><SeatBack p={[-0.66, 0, -1.3]} yaw={4} /><SeatBack p={[0.52, 0, -1.36]} yaw={-4} /><SeatBack p={[0.6, 0, -0.3]} yaw={-38} />
      <P s={HERO} a={h} seed={8} />
      <P s={COLLEAGUES[0]} a={A} seed={21} />
      <P s={COLLEAGUES[1]} a={B} seed={22} />
      <P s={BOSS} a={boss} seed={14} />
    </>);
  });

export const officeShots = [s3, s4];
void mtx;
