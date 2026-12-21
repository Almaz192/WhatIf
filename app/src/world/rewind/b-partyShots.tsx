// What If 14, agent B: the birthday at thirty (18-19, one continuous ride to the empty chair), the call (20), it hits you (22), it all goes (26).
import React from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NOINK } from "../../engine/ink";
import { taper } from "../../cast/toon";
import type { YouSpec } from "../../cast/You";
import { sh, W, CUT, P, Act, tt, liveOn, exprs, still, move, u01, lerp, lerp3, ss, clamp01, mtx, toW, V3, Ex, HAND, hnd, says } from "../../videos/rewind/act";
import { HERO_PARTY, HERO15, HERO10, GUESTS, FRIEND_GREEN, FRIEND_SHIRT } from "../../videos/rewind/cast";
import { markAt } from "../../videos/rewind/ui";
import { seatedK } from "../luck/kitB";
import { Supercar } from "../ten/showroom";
import { DollarBill } from "../ten/money";
import { Toon } from "../vault/props";
import { rng } from "../usb/kitB";
import { canvasTex, std, memo, Pic, onHead, pinch } from "./b-util";
import { PartyYard, House, Strand, HZ } from "./b-party";
import { FriendKitchen, FriendKitchenLight } from "./b-kitchen";
import { RewButton } from "./button";
import { pressHand } from "../../videos/rewind/shotsM";

const e = (f: number, k: [number, Ex][]) => exprs(f, k);

// ================================================================ props
const Chair: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => {
  const m = memo("rb:chairM", () => std("#f7f1e2", 0.55)), c = memo("rb:chairC", () => std("#c98a50", 0.8));
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      <mesh material={m} position={[0, 0.44, 0]} castShadow receiveShadow><boxGeometry args={[0.42, 0.045, 0.4]} /></mesh>
      <mesh material={c} position={[0, 0.472, 0.01]}><boxGeometry args={[0.36, 0.022, 0.33]} /></mesh>
      {[[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]].map(([x, z], i) => <mesh key={i} material={m} position={[x, 0.22, z]} castShadow><cylinderGeometry args={[0.022, 0.018, 0.44, 8]} /></mesh>)}
      {[-0.18, 0.18].map((x) => <mesh key={x} material={m} position={[x, 0.72, -0.18]} castShadow><cylinderGeometry args={[0.022, 0.022, 0.56, 8]} /></mesh>)}
      {[0.82, 0.97].map((y) => <mesh key={y} material={m} position={[0, y, -0.18]} castShadow><boxGeometry args={[0.4, 0.07, 0.03]} /></mesh>)}
    </group>
  );
};
/** a party cone with a pompom; origin at the middle of its base */
const Cap: React.FC<{ m: THREE.Matrix4; color: string; pom: string; r?: number; h?: number }> = ({ m, color, pom, r = 0.085, h = 0.19 }) => (
  <>
    <Toon geo={memo(`rb:cap${r}:${h}`, () => { const g = new THREE.ConeGeometry(r, h, 28); g.translate(0, h / 2, 0); return g; })} color={color} matrix={m} hull={0.8} seed={51} gain={1} tint={0.2} />
    <Toon geo={memo(`rb:pom${r}`, () => new THREE.IcosahedronGeometry(r * 0.36, 2))} color={pom} matrix={m.clone().multiply(mtx([0, h + r * 0.12, 0]))} hull={0.7} seed={52} gain={1} tint={0.2} />
  </>
);
const digit = (d: string) => () => canvasTex(`rb:digit${d}`, 128, 192, (g) => { g.clearRect(0, 0, 128, 192); g.font = "900 190px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 18; g.strokeStyle = "#7a1420"; g.strokeText(d, 64, 104); g.fillStyle = "#ff4a5a"; g.fillText(d, 64, 104); });
const Cake30: React.FC<{ p: V3; f: number }> = ({ p, f }) => (
  <group position={p}>
    {([["stand", "#e8e2d0", 0.17, 0.02, 0.01], ["sponge", "#f4d8a0", 0.15, 0.094, 0.063], ["jam", "#c8434a", 0.158, 0.018, 0.112], ["sponge2", "#f4d8a0", 0.15, 0.07, 0.152], ["frost", "#f6b6c8", 0.162, 0.022, 0.19]] as [string, string, number, number, number][]).map(([k, c, r, h, y]) => <mesh key={k} position={[0, y, 0]} material={memo(`rb:cake${k}`, () => std(c, 0.55))} castShadow><cylinderGeometry args={[r, r, h, 36]} /></mesh>)}
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <mesh key={i} position={[0.12 * Math.cos(i * 0.785), 0.22, 0.12 * Math.sin(i * 0.785)]} material={memo("rb:cherry", () => std("#c4202c", 0.3))}><sphereGeometry args={[0.022, 10, 8]} /></mesh>)}
    {["3", "0"].map((d, i) => <React.Fragment key={d}>
      <Pic id={`d${d}`} tex={digit(d)} w={0.11} h={0.165} alpha position={[-0.06 + i * 0.12, 0.3, 0.02 + i * 0.002]} rotation={[-0.12, 0, 0]} />
      <mesh position={[-0.06 + i * 0.12, 0.41 + 0.006 * Math.sin(f / 2.3 + i * 2), 0.01]} scale={[1, 1.7, 1]} material={memo("rb:flame", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffc34a").multiplyScalar(2.6) }))}><sphereGeometry args={[0.018, 10, 8]} /></mesh>
    </React.Fragment>)}
  </group>
);
const Table: React.FC = () => {
  const cloth = memo("rb:cloth", () => std("#fbf4e2", 0.85)), skirt = memo("rb:skirt", () => std("#f0d9b0", 0.9)), run = memo("rb:run", () => std("#e8b84a", 0.8)), leg = memo("rb:tleg", () => std("#8a5a34", 0.6));
  const plate = memo("rb:plate", () => std("#ffffff", 0.25)), food = ["#e0703a", "#d8433a", "#f2c230", "#c98a50"].map((c, i) => memo(`rb:food${i}`, () => std(c, 0.7)));
  const glass = memo("rb:fizz", () => std("#f6c650", 0.15, 0.2));
  return (
    <group>
      <mesh material={cloth} position={[-0.22, 0.735, 0]} castShadow receiveShadow><boxGeometry args={[3.55, 0.05, 0.82]} /></mesh>
      <mesh material={skirt} position={[-0.22, 0.6, 0]} castShadow receiveShadow><boxGeometry args={[3.5, 0.22, 0.79]} /></mesh>
      <mesh material={run} position={[-0.22, 0.766, -0.02]} receiveShadow><boxGeometry args={[3.56, 0.008, 0.24]} /></mesh>
      {[[-1.9, -0.3], [1.45, -0.3], [-1.9, 0.3], [1.45, 0.3]].map(([x, z], i) => <mesh key={i} material={leg} position={[x, 0.25, z]} castShadow><cylinderGeometry args={[0.035, 0.028, 0.5, 10]} /></mesh>)}
      {[[-1.45, -0.24], [-0.62, -0.24], [0.14, -0.24], [-1.1, 0.25], [-0.25, 0.25]].map(([x, z], i) => <group key={i} position={[x, 0.77, z]}>
        <mesh material={plate} position={[0, 0.006, 0]} receiveShadow><cylinderGeometry args={[0.11, 0.09, 0.012, 28]} /></mesh>
        {[0, 1, 2].map((k) => <mesh key={k} material={food[(i + k) % 4]} position={[-0.035 + k * 0.035, 0.03, (k % 2) * 0.03 - 0.015]} castShadow><sphereGeometry args={[0.028, 10, 8]} /></mesh>)}
        <mesh material={glass} position={[0.16, 0.06, 0.02]} castShadow><cylinderGeometry args={[0.032, 0.022, 0.11, 14]} /></mesh>
      </group>)}
      {[[-1.8, 0.02], [-0.3, -0.05]].map(([x, z], i) => <group key={i} position={[x, 0.77, z]}>
        <mesh material={memo("rb:bowl2", () => std("#c85a40", 0.5))} position={[0, 0.045, 0]} castShadow><cylinderGeometry args={[0.13, 0.08, 0.09, 24]} /></mesh>
        {[0, 1, 2, 3, 4, 5].map((k) => <mesh key={k} material={food[k % 4]} position={[0.07 * Math.cos(k), 0.1 + 0.012 * (k % 2), 0.07 * Math.sin(k)]}><sphereGeometry args={[0.042, 10, 8]} /></mesh>)}
      </group>)}
    </group>
  );
};

// ---------------------------------------------------------------- the party people
const HERO_AT: V3 = [1.03, 0, -0.68], CHAIR_AT: V3 = [1.02, 0, 0.74], PLATE: V3 = [1.02, 0.772, 0.2];
const SEATS: { at: V3; yaw: number; g: number; raise: number }[] = [
  { at: [-1.6, 0, -0.74], yaw: 14, g: 2, raise: 0 }, { at: [-0.9, 0, -0.74], yaw: 8, g: 0, raise: 1 }, { at: [-0.18, 0, -0.74], yaw: 18, g: 1, raise: 0 }, { at: [-2.3, 0, 0.0], yaw: 82, g: 3, raise: 1 },
];
const Guest: React.FC<{ i: number; f: number; hush: number }> = ({ i, f, hush }) => {
  const s = SEATS[i], g = GUESTS[s.g], k = g.height ?? 1, up = s.raise * (1 - hush), bob = 0.012 * Math.sin(f / 5 + i * 2);
  const a: Act = { pose: liveOn(seatedK(0.46, k, 6, { head: [-2, 0, 3 * Math.sin(f / 9 + i)] }), f + i * 30, 1), t: tt(f) + i, position: [s.at[0], bob * (1 - hush), s.at[2]], rotationY: s.yaw, look: [i === 3 ? -30 : 18, 0], ...e(f, i % 2 ? [[0, "laugh"], [CUT.s19 + 8 + i * 4, "smile"]] : [[0, "smile"], [CUT.s18 + 16 + i * 6, "laugh"], [CUT.s19 + 14 + i * 3, "smile"]]) };
  a.reachL = { hand: [0.17, 0.82 / k, 0.4], pole: [0.6, 0, -0.4], rot: [-60, 0, 0] };
  a.reachR = { hand: [-0.2, lerp(0.82 / k, 1.34, up), lerp(0.4, 0.28, up)], pole: [-0.7, -0.3, -0.3], rot: [-60 * (1 - up), 0, 0] };
  return (<>
    <P s={g} a={a} seed={11 + i} ground={0} />
    <Cap m={onHead(g, a, [0, g.hairStyle === "bun" ? 0.17 : 0.19, 0.03], [0.12, 0, i % 2 ? 0.2 : -0.2])} color="#fdfbf4" pom="#f6e6b8" />
    {up > 0.3 ? <mesh position={toW(a, [-0.2, 1.43 * k, 0.33])} material={memo("rb:fizz2", () => std("#f6c650", 0.15, 0.2))} castShadow><cylinderGeometry args={[0.034, 0.022, 0.11, 14]} /></mesh> : null}
    <Chair p={[s.at[0] - Math.sin((s.yaw * Math.PI) / 180) * 0.08, 0, s.at[2] - Math.cos((s.yaw * Math.PI) / 180) * 0.08]} yaw={(s.yaw * Math.PI) / 180} />
  </>);
};

// ================================================================ s18 + s19: one ride along the table
type K = { f: number; p: V3; l: V3 };
const KEYS: K[] = [
  { f: CUT.s18 - 22, p: [-0.62, 2.16, 3.68], l: [-0.36, 1.1, -0.8] },
  { f: CUT.s19 - 4, p: [0.62, 1.72, 3.2], l: [0.8, 1.2, -0.75] },
  { f: W.never + 2, p: [1.02, 2.02, 2.68], l: [1.04, 0.86, -0.1] },
];
/** a smooth path through the keys: the speed never breaks (monotone tangents, still at both ends) */
const path = (f: number, k: "p" | "l"): V3 => {
  const n = KEYS.length; if (f <= KEYS[0].f) return KEYS[0][k]; if (f >= KEYS[n - 1].f) return KEYS[n - 1][k];
  let i = 0; while (f > KEYS[i + 1].f) i++;
  const a = KEYS[i], b = KEYS[i + 1], h = b.f - a.f, u = (f - a.f) / h, u2 = u * u, u3 = u2 * u;
  const tan = (j: number, c: number) => { if (j <= 0 || j >= n - 1) return 0; const d0 = (KEYS[j][k][c] - KEYS[j - 1][k][c]) / (KEYS[j].f - KEYS[j - 1].f), d1 = (KEYS[j + 1][k][c] - KEYS[j][k][c]) / (KEYS[j + 1].f - KEYS[j].f); return d0 * d1 <= 0 ? 0 : (2 * d0 * d1) / (d0 + d1); };
  return [0, 1, 2].map((c) => (2 * u3 - 3 * u2 + 1) * a[k][c] + (u3 - 2 * u2 + u) * h * tan(i, c) + (-2 * u3 + 3 * u2) * b[k][c] + (u3 - u2) * h * tan(i + 1, c)) as V3;
};
const heroParty = (f: number): Act => {
  const down = u01(f, CUT.s19 + 4, W.never - 4), look = u01(f, W.never - 4, W.never + 10);
  return { pose: liveOn({ spine: [lerp(-5, 2, down), 0, 0], head: [lerp(-4, 2, down), 0, 4 * Math.sin(f / 7) * (1 - down)], shL: [lerp(-8, 3, down), 0, lerp(118, 10, down)], elL: lerp(-20, -14, down), shR: [lerp(-8, 3, down), 0, lerp(-118, -10, down)], elR: lerp(-20, -14, down), hipL: [0, 0, 3], hipR: [0, 0, -3] }, f, 0.8), t: tt(f), position: HERO_AT, rotationY: lerp(-6, 4, down), look: [36 * look, lerp(0, 1, look)], ...e(f, [[0, "laugh"], [W.friend19 - 6, "smile"], [W.never + 4, "worried"]]) };
};
const PartyScene: React.FC<{ f: number }> = ({ f }) => {
  const hush = u01(f, CUT.s19, W.never);
  const far: Act = { pose: liveOn({ spine: [-2, 0, 0], shL: [3, 0, 9], elL: -14, shR: [-50, 0, -20], elR: -60 }, f, 1), t: tt(f), position: [-1.55, 0, -2.75], rotationY: 28, ...e(f, [[0, "laugh"]]) };
  return (<>
    <PartyYard />
    <House />
    <Supercar position={[-2.5, 0, -4.4]} yaw={0.5} color="#c4151b" />
    <Table />
    <Cake30 p={[0.5, 0.77, -0.02]} f={f} />
    {SEATS.map((_, i) => <Guest key={i} i={i} f={f} hush={hush} />)}
    <P s={GUESTS[4]} a={far} seed={19} ground={0} />
    <Cap m={onHead(GUESTS[4], far, [0, 0.19, 0.03], [0.12, 0, 0.15])} color="#fdfbf4" pom="#f6e6b8" />
    <P s={HERO_PARTY} a={heroParty(f)} seed={8} ground={0} />
    {/* the one empty place: a chair, a plate, the green cap */}
    <Chair p={CHAIR_AT} yaw={Math.PI + 0.1} />
    <mesh position={PLATE} material={memo("rb:plate", () => std("#ffffff", 0.25))} receiveShadow castShadow><cylinderGeometry args={[0.15, 0.125, 0.016, 36]} /></mesh>
    <Cap m={mtx([PLATE[0], PLATE[1] + 0.009, PLATE[2]], [-0.08, 0, 0.1])} color={FRIEND_GREEN} pom="#a8e06a" r={0.095} h={0.23} />
  </>);
};
const ride = [{ f: CUT.s18, cut: true, pos: (f: number) => path(f, "p"), look: (f: number) => path(f, "l"), fov: () => 44 }];
const s18 = sh("s18", "golden", ride, ({ f }) => <PartyScene f={f} />);
const s19 = sh("s19", "golden", [{ ...ride[0], f: CUT.s19 }], ({ f }) => <PartyScene f={f} />, { dof: { blur: (f) => 1.5 * u01(f, CUT.s19 + 10, W.never), focus: [1.02, 1.2, -0.3] } });

// ================================================================ s20: he calls the number from memory, by a tree
/** the right hand on the phone: thumb on the screen side, gripping the lower half */
export const holdPhone = (m: THREE.Matrix4) => {
  const e_ = m.elements, c = new THREE.Vector3().setFromMatrixPosition(m), up = new THREE.Vector3(e_[4], e_[5], e_[6]), n = new THREE.Vector3(e_[8], e_[9], e_[10]);
  return pinch({ side: -1, center: [c.x, c.y, c.z], up: [up.x, up.y, up.z], face: [n.x, n.y, n.z], size: [PH.h, PH.w, PH.d], along: -0.055, roll: 1, pole: [-0.9, -0.5, -0.2] });
};
const H20: V3 = [-2.5, 0, 1.55], NUM = "5550142";
const padTex = (n: number, call: boolean) => () => canvasTex(`rb:pad${n}:${call}`, 400, 820, (g) => {
  g.fillStyle = "#fdf4e2"; g.fillRect(0, 0, 400, 820);
  g.fillStyle = "#1c1a22"; g.font = "800 64px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; const d = NUM.slice(0, n); g.fillText(d.length > 3 ? `${d.slice(0, 3)}-${d.slice(3)}` : d, 200, 110);
  if (call) { g.fillStyle = "#8a8490"; g.font = "600 34px Arial, sans-serif"; g.fillText("calling...", 200, 180); }
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"], last = n > 0 && !call ? NUM[n - 1] : "";
  keys.forEach((k, i) => { const x = 80 + (i % 3) * 120, y = 265 + Math.floor(i / 3) * 110; g.fillStyle = k === last ? "#e2704f" : "#e6dcc6"; g.beginPath(); g.arc(x, y, 50, 0, 7); g.fill(); g.fillStyle = k === last ? "#fff" : "#2a2630"; g.font = "700 56px Arial, sans-serif"; g.fillText(k, x, y + 3); });
  g.fillStyle = "#3cae5a"; g.beginPath(); g.arc(200, 730, 58, 0, 7); g.fill();
  g.strokeStyle = "#fff"; g.lineWidth = 16; g.lineCap = "round"; g.beginPath(); g.arc(200, 700, 46, 0.9, 2.25); g.stroke();
});
const PH = { w: 0.094, h: 0.19, d: 0.012 };
export const Phone: React.FC<{ m: THREE.Matrix4; n: number; call: boolean }> = ({ m, n, call }) => (
  <group matrixAutoUpdate={false} matrix={m}>
    <mesh position={[0.022, 0.064, -PH.d / 2]} rotation={[Math.PI / 2, 0, 0]} material={memo("rb:lens", () => std("#8a93a6", 0.25, 0.7))} layers={NOINK}><cylinderGeometry args={[0.012, 0.012, 0.011, 20]} /></mesh>
    <mesh geometry={memo("rb:phoneG", () => new RoundedBoxGeometry(PH.w, PH.h, PH.d, 3, 0.006))} material={memo("rb:phoneM", () => std("#2a2c34", 0.4, 0.3))} layers={NOINK} castShadow />
    <Pic id={`pad${n}${call}`} tex={padTex(n, call)} w={PH.w - 0.01} h={PH.h - 0.012} position={[0, 0, PH.d / 2 + 0.0006]} k={1.0} />
  </group>
);
export const lookM = (p: V3, to: V3, roll = 0) => { const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...to), new THREE.Vector3(...p), new THREE.Vector3(Math.sin(roll), Math.cos(roll), 0)); return m.setPosition(...p); };
const Tree: React.FC<{ p: V3 }> = ({ p }) => {
  const bark = "#7a5236";
  return (<>
    <Toon geo={taper(0.19, 0.24, 2.6, 0.08, 91, 0.3)} color={bark} matrix={mtx([p[0], 2.6, p[2]])} hull={0.8} seed={61} />
    <Toon geo={taper(0.09, 0.06, 0.9, 0.08, 92)} color={bark} matrix={mtx([p[0], 1.8, p[2]], [0, 0, 2.3])} hull={0.8} seed={62} />
    {(() => { const r = rng(17); return Array.from({ length: 22 }, (_, i) => <mesh key={i} position={[p[0] + (r() - 0.5) * 2.1, 2.35 + r() * 0.9, p[2] - 0.3 + (r() - 0.5) * 0.9]} material={memo(`rb:leaf${i % 3}`, () => std(["#4f8a46", "#6a9a3e", "#3f7a48"][i % 3], 0.9))} castShadow><dodecahedronGeometry args={[0.28 + r() * 0.16, 1]} /></mesh>); })()}
  </>);
};
const CAM20 = { pos: [-3.25, 1.52, 3.1] as V3, look: [-2.46, 1.24, 1.55] as V3 };
const s20 = sh("s20", "golden", move(CUT.s20, CUT.s21, CAM20.pos, [-3.16, 1.52, 2.93], CAM20.look, [-2.47, 1.27, 1.55], 42, 42),
  ({ f }) => {
    const up = u01(f, W.number - 3, W.number + 12), n = Math.max(0, Math.min(NUM.length, Math.floor((f - CUT.s20) / 2.7)));
    const a: Act = { pose: liveOn({ spine: [3, 0, 0], head: [lerp(12, 0, up), 0, lerp(0, 8, up)], neck: [lerp(6, 0, up), 0, 0], hipL: [0, 0, 3], hipR: [0, 0, -3] }, f, 0.7), t: tt(f), position: H20, rotationY: -8, look: [lerp(-8, -20, up), lerp(-20, 0, up)], ...e(f, [[0, "worried"], [W.number + 16, "tense"]]) };
    const low = toW(a, [-0.11, 1.22, 0.4]), ear = toW(a, [-0.225, 1.47, 0.04]), p = lerp3(low, ear, up);
    const faceLow = toW(a, [-0.5, 1.6, 1.4]), faceEar = toW(a, [0.7, 1.47, -0.45]);                   // dialing: the screen leans out to us; at the ear it faces the head
    const m = lookM(p, lerp3(faceLow, faceEar, up), lerp(0.1, -0.3, up));
    const tap = Math.abs(Math.sin(((f - CUT.s20) / 2.7) * Math.PI));
    if (up < 0.4) a.reachL = { hand: hand20(a, toW(a, [0.0 - 0.05 * ((n % 3) - 1), 1.17 + 0.025 * (n % 2), 0.45 - 0.025 * tap])), pole: [0.9, -0.5, -0.2], rot: [-30, 0, 30] };
    return (<>
      <PartyYard />
      <House />
      <Table />
      <Cake30 p={[0.5, 0.77, -0.02]} f={f} />
      {SEATS.map((_, i) => <Guest key={i} i={i} f={f} hush={1} />)}
      <Tree p={[-2.74, 0, 0.7]} />
      <P s={HERO_PARTY} a={a} hands={[holdPhone(m)]} seed={8} ground={0} />
      <Phone m={m} n={n} call={f >= W.number + 2} />
      <pointLight position={lerp3(toW(a, [-0.1, 1.25, 0.55]), toW(a, [-0.35, 1.45, 0.3]), up)} color="#ffe8c8" intensity={0.9} distance={1.6} decay={1.4} />
    </>);
  }, { dof: { blur: 4, focus: [-2.5, 1.35, 1.6] } });
export function hand20(a: Act, w: V3): V3 { const r = (-a.rotationY * Math.PI) / 180, x = w[0] - a.position[0], z = w[2] - a.position[2]; return [x * Math.cos(r) + z * Math.sin(r), w[1] - a.position[1], -x * Math.sin(r) + z * Math.cos(r)]; }

// ================================================================ s21: he does not know who this is
const F21: V3 = [-0.08, 0, -0.85];
const s21 = sh("s21", "interior", move(CUT.s21, CUT.s22, [-0.1, 1.53, 0.86], [-0.1, 1.53, 0.76], [-0.09, 1.38, -0.85], [-0.09, 1.39, -0.85], 40),
  ({ f }) => {
    const a: Act = { pose: liveOn({ spine: [1, 0, 0], head: [0, 0, 6], shL: [2, 0, 8], elL: -16, hipL: [0, 0, 3], hipR: [0, 0, -3] }, f, 0.6), t: tt(f), position: F21, rotationY: 6, look: [-4, 0],
      ...says(f, f >= W.whoEnd + 4 ? "eyebrow" : "curious", [[W.sorry, W.sorry + 9], [W.who, W.whoEnd]]) };
    const p = toW(a, [-0.215, 1.5, 0.07], FRIEND_SHIRT.height ?? 1), m = lookM(p, toW(a, [0.7, 1.48, -0.45], FRIEND_SHIRT.height ?? 1), -0.3);
    return (<>
      <FriendKitchen />
      <FriendKitchenLight target={[-0.08, 1.3, -0.85]} />
      <P s={FRIEND_SHIRT} a={a} hands={[holdPhone(m)]} seed={5} />
      <Phone m={m} n={7} call={false} />
    </>);
  });

// ================================================================ s22: it hits you
const H22: V3 = [0.05, 0, 1.4];
const LIGHTS = [0, 1, 2, 3, 4].map((i) => CUT.s22 + 6 + i * 8);
const s22 = sh("s22", "golden", move(CUT.s22, CUT.s23, [0.08, 1.49, 2.8], [0.06, 1.51, 2.5], [0.02, 1.45, 1.4], [0.02, 1.47, 1.4], 42, 40),
  ({ f }) => {
    const sl = u01(f, W.hits - 6, W.hits + 20), hit = u01(f, W.hits, W.hits + 3);
    const a: Act = { pose: liveOn({ spine: [lerp(1, 6, sl), 0, 0], head: [lerp(0, 9, sl), 0, lerp(7, 0, sl)], hipL: [0, 0, 3], hipR: [0, 0, -3] }, f, 0.4 * (1 - hit)), t: tt(f), position: H22, rotationY: 4, look: [0, lerp(0, -5, sl)], ...e(f, [[0, "tense"], [W.hits - 2, "shock"], [W.hits + 14, "ohno"]]) };
    const p = lerp3(toW(a, [-0.2, 1.49, 0.07]), toW(a, [-0.14, 1.31, 0.34]), sl);
    const m = lookM(p, lerp3(toW(a, [0.7, 1.47, -0.45]), toW(a, [0.5, 1.6, 1.2]), sl), lerp(-0.3, 0.45, sl));
    const off = (q: V3) => f >= LIGHTS[Math.max(0, Math.min(4, Math.floor((q[0] + 1.9) / 0.76)))];
    return (<>
      <PartyYard off={off} dim={u01(f, CUT.s22 + 6, CUT.s23 - 8)} />
      <Strand a={[-1.6, 2.12, -0.6]} b={[1.6, 2.2, -0.6]} sag={0.22} off={off} />
      <Strand a={[-1.9, 1.62, -1.6]} b={[1.9, 1.55, -1.6]} sag={0.2} off={off} />
      <House />
      <P s={HERO_PARTY} a={a} hands={[holdPhone(m)]} seed={8} ground={0} />
      <Phone m={m} n={7} call />
    </>);
  }, { dof: { blur: 3.5, focus: [0.05, 1.5, 1.55] } });

// ================================================================ s26: the house, the money... gone
const H26: V3 = [0, 0, -0.6];
const BILLS = Array.from({ length: 90 }, (_, i) => { const r = rng(400 + i); return { x: (r() - 0.5) * 5.6, z: -6.2 + r() * 4.6, t0: r() * 16, v: 0.6 + r() * 0.8, spin: r() * 6.28, s: 1.8 + r() * 0.8 }; });
/** frame each part of the house starts to leave, and how many frames it takes */
const START: Record<string, [number, number]> = { roof: [W.house - 2, 12], upwin: [W.house + 4, 10], upL: [W.house + 9, 12], upR: [W.house + 13, 12], porch: [W.house + 19, 10], door: [W.house + 23, 9], win: [W.house + 27, 9], garage: [W.house + 31, 10], ground: [W.gone - 14, 14], shrub: [W.gone - 10, 10] };
const s26 = sh("s26", "golden", still(CUT.s26, [0, 1.6, 2.7], [0, 1.56, -3.3], 50),
  ({ f }) => {
    const kindAt = (q: number) => { const x = markAt(q); return x >= 19 ? 0 : x >= 12.5 ? 1 : 2; };
    const s: YouSpec = [HERO_PARTY, HERO15, HERO10][kindAt(f)];
    // the pop: three frames after each change of age
    let since = 99;
    for (let q = f; q > f - 3 && q > CUT.s26; q--) if (kindAt(q) !== kindAt(q - 1)) { since = f - q; break; }
    const pop = since < 3 ? [1.12, 0.95, 1.02][since] : 1;
    const a: Act = { pose: liveOn({ spine: [-1, 0, 0], head: [-2, 0, 0], shL: [3, 0, 9], elL: -10, shR: [3, 0, -9], elR: -10, hipL: [0, 0, 3], hipR: [0, 0, -3] }, f, 0.5), t: tt(f), position: H26, rotationY: 0, ...e(f, [[0, "determined"]]) };
    const sc: YouSpec = { ...s, height: (s.height ?? 1) * pop };
    // the button stays in his hand, the thumb down, where shot 25 left it (it shrinks its place with him)
    const k = sc.height ?? 1, B: V3 = [-0.1 * k, 1.24 * k, H26[2] + 0.42 * k], want = mtx(B, [-0.12, 0.05, 0.12]);
    const back = Math.max(0, f - (CUT.s26 + 4)) / 30;
    return (<>
      <PartyYard strands={false} fenceDrop={u01(f, W.gone - 12, W.gone)} />
      <House gone={(id, i) => { const [t0, d] = START[id]; return (f - t0 - (id === "shrub" ? i * 3 : 0)) / d; }} />
      {back < 1.6 ? <Supercar position={[-2.5 - 0.48 * 6.5 * back * back, 0, -4.4 - 0.88 * 6.5 * back * back]} yaw={0.5} color="#c4151b" /> : null}
      {BILLS.map((b, i) => {
        const u = Math.max(0, f - (W.money - 14) - b.t0) / 30, y = 0.05 + b.v * u * 2 + 5 * u * u, rise = Math.min(1, u * 5);
        return y > 7 ? null : <DollarBill key={i} seed={1 + (i % 4)} denom={100} crumple={0.25} scale={b.s} shadows={false} position={[b.x + 0.15 * Math.sin(b.spin + u * 7) * rise, y + 0.004 * (i % 5), b.z]} rotation={[rise * (1.2 + Math.sin(b.spin + u * 9) * 0.6), b.spin + u * 5, rise * Math.sin(u * 8 + b.spin) * 0.7]} />;
      })}
      <P s={sc} a={a} hands={[pressHand(want, { press: 1, s: 1.2 * (0.4 + 0.6 * k) })]} seed={8} ground={0} />
      <RewButton matrix={want} press={1} ring={1} glow={1.3} />
    </>);
  });

export const partyShots = [s18, s19, s20, s21, s22, s26];
void HZ; void ss; void clamp01; void HAND; void hnd;
