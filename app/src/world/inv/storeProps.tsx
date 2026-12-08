// What If 02 "Invisible", segment 3 (agent C): the moving props of the night store.
//  <Register>    the till: drawer housing + the drawer (pops toward the operator, -z, with bill stacks and coin cups),
//                a sloped keypad (one big green key can be pressed), the operator screen and a customer display.
//  <Bills>       any set of banknotes (made-up note, storeTex.ts) from world matrices; helpers for a messy handful,
//                the drawer stacks and bills fluttering through the air (closed-form drag + fall + sway + tumble).
//  <SlidingDoors> the automatic front doors (two glass leaves, `open` 0..1).
//  <SecCam>      a ceiling box camera (pan / tilt) or a dome; <Monitor> the wall monitor with 4 LIVE camera windows
//                (the store rendered from the security cameras into one render target, the hero hidden: the cameras
//                film only the floating money), CCTV look (grey-green, noise, scanlines, a blinking red dot).
//  <DeskFan>, <Fly>, <GumPack>, <LightPool>, <Clock>, <Boxes>, <TrashCan>: life and dressing.
// Render-safe: everything is created in useMemo and written during render; the CCTV views are drawn in useFrame
// (priority 0.3, before the engine's composer) on every frame the monitor exists.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { useGLB } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { UNTONE_GLSL } from "../../engine/tone";
import { memo, rng } from "../util";
import { STORE, V3 } from "./storeLayout";
import { billTexture } from "./storeTex";

const D2R = Math.PI / 180;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
const M = {
  dark: () => memo("inv:p:dark", () => std({ color: "#2e3338", roughness: 0.45, metalness: 0.35 })),
  black: () => memo("inv:p:black", () => std({ color: "#121416", roughness: 0.3, metalness: 0.2 })),
  cream: () => memo("inv:p:cream", () => std({ color: "#e9e2d0", roughness: 0.55 })),
  white: () => memo("inv:p:white", () => std({ color: "#f1f0ea", roughness: 0.5 })),
  metal: () => memo("inv:p:metal", () => std({ color: "#b8bcc0", roughness: 0.3, metalness: 0.85 })),
  tray: () => memo("inv:p:tray", () => std({ color: "#1c1f22", roughness: 0.6, metalness: 0.2 })),
  green: () => memo("inv:p:green", () => std({ color: "#3fae5a", roughness: 0.4, emissive: new THREE.Color("#1f6a2e"), emissiveIntensity: 0.4 })),
  red: () => memo("inv:p:red", () => std({ color: "#d8343a", roughness: 0.4 })),
  coin: () => memo("inv:p:coin", () => std({ color: "#c9b27a", roughness: 0.35, metalness: 0.9 })),
  silver: () => memo("inv:p:silver", () => std({ color: "#c7c9cc", roughness: 0.3, metalness: 0.95 })),
  screen: () => memo("inv:p:screen", () => std({ color: "#0d1a22", roughness: 0.2, emissive: new THREE.Color("#3a9ad8"), emissiveIntensity: 0.9 })),
  disp: () => memo("inv:p:disp", () => std({ color: "#08120a", roughness: 0.2, emissive: new THREE.Color("#6dff8a"), emissiveIntensity: 1.2 })),
  led: () => memo("inv:p:led", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff2a2a").multiplyScalar(6) })),
  glass: () => memo("inv:p:glass", () => std({ color: "#cfe2ea", roughness: 0.04, transparent: true, opacity: 0.12, depthWrite: false, envMapIntensity: 1.4 })),
  frame: () => memo("inv:p:frame", () => std({ color: "#9aa1a8", roughness: 0.3, metalness: 0.85 })),
  band: () => memo("inv:p:band", () => std({ color: "#f4f6f8", roughness: 0.6, transparent: true, opacity: 0.55, depthWrite: false })),
  smoke: () => memo("inv:p:smoke", () => std({ color: "#1a1c20", roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.88 })),
};
const G = {
  box: () => memo("inv:p:gbox", () => new THREE.BoxGeometry(1, 1, 1)),
  cyl: () => memo("inv:p:gcyl", () => new THREE.CylinderGeometry(0.5, 0.5, 1, 20)),
  sph: () => memo("inv:p:gsph", () => new THREE.SphereGeometry(0.5, 20, 14)),
  dome: () => memo("inv:p:gdome", () => new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
};
type BoxProps = { p: V3; s: V3; m: THREE.Material; r?: V3; cast?: boolean };
const Bx: React.FC<BoxProps> = ({ p, s, m, r, cast = true }) => <mesh geometry={G.box()} material={m} position={p} scale={s} rotation={r} castShadow={cast} receiveShadow layers={NOINK} />;

// ---------------------------------------------------------------- bills
export const BILL = { w: 0.156, h: 0.067 };
/** a banknote: a plane with a gentle curl along its length (local x), lying in its local xz plane, face up */
const billGeo = () => memo("inv:p:bill", () => {
  const g = new THREE.PlaneGeometry(BILL.w, BILL.h, 8, 2); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (BILL.w / 2); p.setY(i, 0.006 * x * x); }
  g.computeVertexNormals();
  return g;
});
const billMat = () => memo("inv:p:billMat", () => std({ map: billTexture(), roughness: 0.85, side: THREE.DoubleSide }));

/** draw banknotes from world matrices (instanced; matrices written during render) */
export const Bills: React.FC<{ mats: THREE.Matrix4[]; max?: number; shadows?: boolean }> = ({ mats, max = 160, shadows = true }) => {
  const im = useMemo(() => {
    const m = new THREE.InstancedMesh(billGeo(), billMat(), max);
    m.frustumCulled = false; m.layers.set(NOINK); m.castShadow = shadows; m.receiveShadow = true;
    return m;
  }, [max, shadows]);
  const n = Math.min(max, mats.length);
  for (let i = 0; i < n; i++) im.setMatrixAt(i, mats[i]);
  im.count = n; im.instanceMatrix.needsUpdate = true;
  return <primitive object={im} dispose={null} />;
};

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
/** a messy handful of n notes in a frame (origin = centre, local +z = the face that shows, notes stacked along +z) */
export function handful(frame: THREE.Matrix4, n: number, seed: number, spread = 1): THREE.Matrix4[] {
  const r = rng(seed), out: THREE.Matrix4[] = [];
  for (let i = 0; i < n; i++) {
    const yaw = (r() - 0.5) * 0.9 * spread, tilt = (r() - 0.5) * 0.35 * spread, roll = (r() - 0.5) * 0.25 * spread;
    _e.set(Math.PI / 2 + tilt, roll, yaw, "XYZ");   // local bill (face +y) -> face +z
    const m = new THREE.Matrix4().compose(_v.set((r() - 0.5) * 0.05 * spread, (r() - 0.5) * 0.035 * spread, -0.02 + i * 0.0016), _q.setFromEuler(_e), _s);
    out.push(frame.clone().multiply(m));
  }
  return out;
}

export type FlutterBill = { f0: number; p: V3; v: V3; seed: number };
/** where a released note is at frame f: air drag on the throw, a slow fall with side-to-side sway, tumbling; lies on
 *  the floor (y = floorY) once it lands */
export function flutterMatrix(b: FlutterBill, f: number, floorY = 0.004): THREE.Matrix4 | null {
  const u = (f - b.f0) / 30;
  if (u < 0) return null;
  const r = rng(b.seed), k = 2.2 + r() * 1.2, vt = 0.55 + r() * 0.3, w = 5 + r() * 4, ph = r() * 6.28, A = 0.07 + r() * 0.08;
  const drag = (1 - Math.exp(-k * u)) / k;
  let x = b.p[0] + b.v[0] * drag + A * Math.sin(w * u + ph) * (1 - Math.exp(-3 * u));
  let z = b.p[2] + b.v[2] * drag + A * 0.6 * Math.cos(w * 0.8 * u + ph);
  let y = b.p[1] + b.v[1] * drag - vt * (u - drag) - 0.05 * Math.abs(Math.sin(w * u + ph));
  const landed = y <= floorY;
  if (landed) y = floorY;
  void x; void z;
  const spin = landed ? 0 : 1;
  const rx = spin * (0.9 * Math.sin(w * u + ph) + u * (r() - 0.5) * 6), rz = spin * (0.7 * Math.cos(w * 1.1 * u + ph)), ry = r() * 6.28 + u * (r() - 0.5) * 4;
  _e.set(landed ? 0 : rx, ry, landed ? 0 : rz, "YXZ");
  return new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e), _s);
}

// ---------------------------------------------------------------- the register
export type RegisterProps = { position?: V3; drawer?: number; press?: number; cash?: number; seed?: number };
/** the drawer's world travel toward -z at `drawer` = 1 */
export const DRAWER_TRAVEL = 0.3;
/** world centre of the drawer's bill area at an opening (for hand IK) */
export const drawerBillsAt = (drawer: number): V3 => {
  const [x, y, z] = STORE.register;
  return [x, y + 0.09, z - 0.07 - DRAWER_TRAVEL * drawer];
};
/** world position of the big green "open" key */
export const REGISTER_KEY: V3 = [STORE.register[0] - 0.09, STORE.register[1] + 0.2, STORE.register[2] - 0.11];
const RB = (w: number, h: number, d: number, r = 0.012) => memo(`inv:p:rb:${w}:${h}:${d}:${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2)));
const Rb: React.FC<{ p: V3; s: V3; m: THREE.Material; r?: V3; rad?: number; cast?: boolean }> = ({ p, s, m, r, rad = 0.012, cast = true }) =>
  <mesh geometry={RB(s[0], s[1], s[2], rad)} material={m} position={p} rotation={r} castShadow={cast} receiveShadow layers={NOINK} />;
const MR = {
  shell: () => memo("inv:p:regShell", () => std({ color: "#575d63", roughness: 0.42, metalness: 0.25 })),
  body: () => memo("inv:p:regBody", () => std({ color: "#e9e2cf", roughness: 0.5 })),
  pad: () => memo("inv:p:regPad", () => std({ color: "#33383d", roughness: 0.5 })),
  trayIn: () => memo("inv:p:regTray", () => std({ color: "#2a2e33", roughness: 0.55, metalness: 0.3 })),
  teal: () => memo("inv:p:regTeal", () => std({ color: "#2f8a83", roughness: 0.45 })),
};
export const Register: React.FC<RegisterProps> = ({ position = STORE.register as unknown as V3, drawer = 0, press = 0, cash = 1, seed = 3 }) => {
  const dz = -DRAWER_TRAVEL * drawer;
  // drawer contents: 5 bill compartments (back) + 5 coin cups (front)
  const bills = useMemo(() => {
    const r = rng(seed), list: { x: number; z: number; i: number; yaw: number; dx: number }[] = [];
    for (let c = 0; c < 5; c++) for (let i = 0; i < 14; i++) list.push({ x: -0.152 + c * 0.076, z: 0.0, i, yaw: (r() - 0.5) * 0.06, dx: (r() - 0.5) * 0.004 });
    return list;
  }, [seed]);
  const per = Math.round(14 * Math.max(0, Math.min(1, cash)));
  const billM: THREE.Matrix4[] = [];
  const base = new THREE.Matrix4().makeTranslation(position[0], position[1], position[2] + dz);
  for (const b of bills) if (b.i < per) {
    _e.set(0, Math.PI / 2 + b.yaw, 0, "YXZ");
    const m = new THREE.Matrix4().compose(_v.set(b.x + b.dx, 0.03 + b.i * 0.0018, b.z - 0.07), _q.setFromEuler(_e), new THREE.Vector3(0.43, 1, 0.9));
    billM.push(base.clone().multiply(m));
  }
  const keys: React.ReactNode[] = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
    if (i === 3 && j === 0) continue;
    keys.push(<Rb key={`k${i}${j}`} p={[0.05 - j * 0.032 + 0.07, 0.01, -0.04 + i * 0.03]} s={[0.024, 0.012, 0.022]} m={j === 4 && i === 0 ? M.red() : M.cream()} rad={0.004} cast={false} />);
  }
  return (
    <group position={position}>
      {/* housing (open toward -z, the operator) */}
      <Rb p={[0, 0.006, 0.0]} s={[0.44, 0.014, 0.44]} m={MR.shell()} rad={0.005} />
      <Rb p={[0, 0.12, 0.0]} s={[0.44, 0.016, 0.44]} m={MR.shell()} rad={0.006} />
      <Rb p={[-0.213, 0.063, 0]} s={[0.014, 0.114, 0.44]} m={MR.shell()} rad={0.005} />
      <Rb p={[0.213, 0.063, 0]} s={[0.014, 0.114, 0.44]} m={MR.shell()} rad={0.005} />
      <Rb p={[0, 0.063, 0.213]} s={[0.44, 0.114, 0.014]} m={MR.shell()} rad={0.005} />
      {/* the drawer */}
      <group position={[0, 0, dz]}>
        <Bx p={[0, 0.016, -0.005]} s={[0.4, 0.008, 0.4]} m={MR.trayIn()} cast={false} />
        <Rb p={[0, 0.06, -0.205]} s={[0.412, 0.098, 0.018]} m={MR.shell()} rad={0.006} />
        <Rb p={[0, 0.062, -0.216]} s={[0.13, 0.018, 0.012]} m={M.metal()} rad={0.005} cast={false} />
        <Bx p={[-0.196, 0.05, -0.005]} s={[0.008, 0.07, 0.4]} m={MR.trayIn()} cast={false} />
        <Bx p={[0.196, 0.05, -0.005]} s={[0.008, 0.07, 0.4]} m={MR.trayIn()} cast={false} />
        {[-0.114, -0.038, 0.038, 0.114].map((x) => <Bx key={x} p={[x, 0.045, 0.01]} s={[0.006, 0.05, 0.25]} m={MR.trayIn()} cast={false} />)}
        {[-0.152, -0.076, 0, 0.076, 0.152].map((x) => <React.Fragment key={x}>
          <mesh geometry={G.cyl()} material={MR.trayIn()} position={[x, 0.03, -0.165]} scale={[0.06, 0.03, 0.05]} layers={NOINK} />
          {cash > 0.05 ? <mesh geometry={G.cyl()} material={x > 0 ? M.silver() : M.coin()} position={[x, 0.034, -0.165]} scale={[0.05, 0.026, 0.042]} layers={NOINK} /> : null}
          <Bx p={[x, 0.024, 0.07]} s={[0.05, 0.012, 0.02]} m={M.metal()} cast={false} />
        </React.Fragment>)}
      </group>
      {/* body + sloped keypad facing the operator (-z), a teal stripe */}
      <Rb p={[0, 0.17, 0.04]} s={[0.36, 0.09, 0.3]} m={MR.body()} rad={0.02} />
      <Rb p={[0, 0.15, 0.19]} s={[0.362, 0.016, 0.012]} m={MR.teal()} rad={0.004} cast={false} />
      <group position={[0, 0.215, -0.045]} rotation={[-0.32, 0, 0]}>
        <Rb p={[0, 0.0, 0.0]} s={[0.34, 0.014, 0.2]} m={MR.pad()} rad={0.006} cast={false} />
        {keys}
        {/* the big green OPEN key */}
        <Rb p={[-0.09, 0.013 - 0.008 * press, -0.07]} s={[0.07, 0.016, 0.034]} m={M.green()} rad={0.005} cast={false} />
      </group>
      {/* operator screen + customer display: on a short stand at the back right (out of the operator's face line) */}
      <Rb p={[0.15, 0.25, 0.12]} s={[0.035, 0.08, 0.035]} m={MR.shell()} rad={0.008} />
      <group position={[0.15, 0.33, 0.12]} rotation={[0.2, -0.25, 0]}>
        <Rb p={[0, 0, 0]} s={[0.2, 0.13, 0.03]} m={MR.shell()} rad={0.008} />
        <Bx p={[0, 0, -0.0155]} s={[0.17, 0.1, 0.002]} m={M.screen()} cast={false} />
        <Bx p={[0, 0.02, 0.0155]} s={[0.14, 0.04, 0.002]} m={M.disp()} cast={false} />
      </group>
      {/* receipt printer */}
      <Rb p={[-0.165, 0.17, 0.14]} s={[0.1, 0.09, 0.12]} m={MR.shell()} rad={0.015} />
      <Bills mats={billM} max={80} shadows={false} />
    </group>
  );
};

// ---------------------------------------------------------------- the sliding doors
export const SlidingDoors: React.FC<{ open: number }> = ({ open }) => {
  const D = STORE.doors, hw = D.w / 2, z = D.z, o = Math.min(1, Math.max(0, open)) * (hw - 0.04);
  const leaf = (s: 1 | -1) => {
    const cx = D.x + s * (hw / 2 + o);
    return (
      <group key={s} position={[cx, 0, z - 0.03]}>
        <Bx p={[0, D.h / 2, 0]} s={[hw, 0.05, 0.04]} m={M.frame()} r={[0, 0, 0]} />
        <Bx p={[0, 0.04, 0]} s={[hw, 0.08, 0.045]} m={M.frame()} />
        <Bx p={[0, D.h - 0.03, 0]} s={[hw, 0.06, 0.045]} m={M.frame()} />
        <Bx p={[-hw / 2 + 0.025, D.h / 2, 0]} s={[0.05, D.h, 0.045]} m={M.frame()} />
        <Bx p={[hw / 2 - 0.025, D.h / 2, 0]} s={[0.05, D.h, 0.045]} m={M.frame()} />
        <mesh geometry={G.box()} material={M.glass()} position={[0, D.h / 2, 0]} scale={[hw - 0.05, D.h - 0.12, 0.01]} layers={NOINK} renderOrder={5} />
        <mesh geometry={G.box()} material={M.band()} position={[0, 1.05, 0]} scale={[hw - 0.06, 0.1, 0.014]} layers={NOINK} renderOrder={6} />
        <Bx p={[s * (-hw / 2 + 0.06), 1.0, -0.035]} s={[0.025, 0.5, 0.025]} m={M.metal()} />
      </group>
    );
  };
  return <group>{leaf(-1)}{leaf(1)}<Bx p={[D.x, D.h + 0.16, z - 0.09]} s={[0.22, 0.06, 0.05]} m={M.black()} /></group>;
};

// ---------------------------------------------------------------- security cameras
export type CamPose = { pos: V3; look: V3; fov: number };
/** pan / tilt (deg) that point a camera at a world point from its mount */
export const aimAt = (from: V3, to: V3): [number, number] => {
  const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
  return [Math.atan2(dx, dz) / D2R, Math.atan2(dy, Math.hypot(dx, dz)) / D2R];
};
/** a ceiling box camera hanging from a short arm; it looks along its local +z after pan (yaw) and tilt (pitch) */
export const SecCam: React.FC<{ pos: V3; pan: number; tilt: number; led?: boolean; scale?: number }> = ({ pos, pan, tilt, led = true, scale = 1 }) => {
  const pole = Math.max(0.08, (STORE.h - pos[1]) / scale - 0.01);
  return (
  <group position={pos} scale={scale}>
    <Bx p={[0, pole, 0]} s={[0.1, 0.02, 0.1]} m={M.white()} />
    <mesh geometry={G.cyl()} material={M.white()} position={[0, pole / 2, 0]} scale={[0.025, pole, 0.025]} layers={NOINK} castShadow />
    <group rotation={[0, pan * D2R, 0]}>
      <mesh geometry={G.sph()} material={M.white()} scale={0.05} layers={NOINK} />
      <group rotation={[-tilt * D2R, 0, 0]}>
        <Bx p={[0, 0, 0.04]} s={[0.085, 0.075, 0.2]} m={M.white()} />
        <Bx p={[0, 0.045, 0.06]} s={[0.1, 0.012, 0.26]} m={M.white()} />
        <mesh geometry={G.cyl()} material={M.black()} position={[0, -0.004, 0.15]} rotation={[Math.PI / 2, 0, 0]} scale={[0.05, 0.03, 0.05]} layers={NOINK} />
        <mesh geometry={G.cyl()} material={M.smoke()} position={[0, -0.004, 0.166]} rotation={[Math.PI / 2, 0, 0]} scale={[0.038, 0.004, 0.038]} layers={NOINK} />
        {led ? <mesh geometry={G.sph()} material={M.led()} position={[0.03, 0.02, 0.141]} scale={0.008} layers={NOINK} /> : null}
      </group>
    </group>
  </group>
  );
};
/** where a box camera's lens looks from (just in front of the glass) for a pan / tilt */
export const lensAt = (pos: V3, pan: number, tilt: number, ahead = 0.2): V3 => {
  const a = pan * D2R, b = tilt * D2R;
  return [pos[0] + Math.sin(a) * Math.cos(b) * ahead, pos[1] - 0.004 + Math.sin(b) * ahead, pos[2] + Math.cos(a) * Math.cos(b) * ahead];
};
export const DomeCam: React.FC<{ pos: V3 }> = ({ pos }) => (
  <group position={[pos[0], STORE.h, pos[2]]}>
    <mesh geometry={G.cyl()} material={M.white()} position={[0, -0.01, 0]} scale={[0.17, 0.02, 0.17]} layers={NOINK} />
    <mesh geometry={G.dome()} material={M.smoke()} position={[0, -0.02, 0]} rotation={[Math.PI, 0, 0]} scale={0.13} layers={NOINK} />
  </group>
);

// ---------------------------------------------------------------- the CCTV monitor (live)
const CCTV_FRAG = /* glsl */ `
uniform sampler2D uT0;
uniform sampler2D uT1;
uniform sampler2D uT2;
uniform sampler2D uT3;
uniform float uFrame;
uniform float uOn;
varying vec2 vUv;
${UNTONE_GLSL}
float h21(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 cell = floor(vUv * 2.0), q = fract(vUv * 2.0);
  // per window: a thin black border, a light barrel bend
  float border = step(0.012, q.x) * step(q.x, 0.988) * step(0.016, q.y) * step(q.y, 0.984);
  vec2 c = q - 0.5; c *= 1.0 + 0.06 * dot(c, c);
  vec2 qq = clamp(c + 0.5, 0.002, 0.998);
  vec3 col = cell.y > 0.5 ? (cell.x < 0.5 ? texture2D(uT0, qq).rgb : texture2D(uT1, qq).rgb) : (cell.x < 0.5 ? texture2D(uT2, qq).rgb : texture2D(uT3, qq).rgb);
  col = col / (1.0 + col);                                     // soft tone map of the raw HDR render
  float l = dot(col, vec3(0.3, 0.59, 0.11));
  vec3 g = mix(vec3(l), col, 0.85) * vec3(0.93, 1.0, 0.95);     // a little washed-out, slightly green
  float n = h21(vUv * vec2(640.0, 480.0) + uFrame * 1.7);
  g += (n - 0.5) * 0.06;
  g *= 0.9 + 0.1 * sin(vUv.y * 960.0 + uFrame * 0.7);            // scanlines
  g *= 1.0 - 0.45 * dot(c, c) * 2.2;                               // vignette per window
  // a blinking red recording dot in each window's corner (no text)
  float dotm = 1.0 - smoothstep(0.012, 0.018, length((q - vec2(0.06, 0.92)) * vec2(1.33, 1.0)));
  g = mix(g, vec3(1.0, 0.12, 0.1), dotm * step(0.5, fract(uFrame / 30.0)));
  g = mix(vec3(0.0), g, border);
  gl_FragColor = vec4(untoneNeutral(g * 0.82 * uOn), 1.0);
}`;
const CCTV_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export type MonitorProps = {
  views: CamPose[];                       // 4 security-camera views (top-left, top-right, bottom-left, bottom-right)
  hide: React.RefObject<THREE.Object3D | null>;   // the hero: never on the CCTV
  res?: number;                           // height of one window in px (4:3)
  frame: number;
  live?: boolean;
};
export const Monitor: React.FC<MonitorProps> = ({ views, hide, res = 240, frame, live = true }) => {
  const { gl, scene } = useThree();
  const W = Math.round(res * 4 / 3), Hh = res;
  const kit = useMemo(() => {
    const rts = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(W, Hh, { type: THREE.HalfFloatType, samples: 4, colorSpace: THREE.NoColorSpace }));
    const mat = new THREE.ShaderMaterial({ uniforms: { uT0: { value: rts[0].texture }, uT1: { value: rts[1].texture }, uT2: { value: rts[2].texture }, uT3: { value: rts[3].texture }, uFrame: { value: 0 }, uOn: { value: 1 } }, vertexShader: CCTV_VERT, fragmentShader: CCTV_FRAG, toneMapped: false });
    const cams = [0, 1, 2, 3].map(() => { const c = new THREE.PerspectiveCamera(60, 4 / 3, 0.05, 60); c.layers.enable(NOINK); return c; });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(STORE.monitor.w, STORE.monitor.h), mat);
    screen.layers.set(NOINK);
    return { rts, mat, cams, screen };
  }, [W, Hh]);
  useEffect(() => () => { kit.rts.forEach((r) => r.dispose()); kit.mat.dispose(); kit.screen.geometry.dispose(); }, [kit]);
  kit.mat.uniforms.uFrame.value = frame;
  views.forEach((v, i) => {
    const c = kit.cams[i];
    c.position.set(...v.pos);
    if (Math.abs(v.look[0] - v.pos[0]) + Math.abs(v.look[2] - v.pos[2]) < 0.05) c.up.set(0, 0, -1); else c.up.set(0, 1, 0);
    c.lookAt(...v.look);
    if (c.fov !== v.fov) { c.fov = v.fov; c.updateProjectionMatrix(); }
    c.updateMatrixWorld();
  });
  useFrame(() => {
    if (!live) return;
    const prevT = gl.getRenderTarget();
    const h = hide.current, hv = h ? h.visible : false;
    if (h) h.visible = false;
    kit.screen.visible = false;
    views.forEach((_, i) => { gl.setRenderTarget(kit.rts[i]); gl.render(scene, kit.cams[i]); });
    gl.setRenderTarget(prevT);
    kit.screen.visible = true;
    if (h) h.visible = hv;
  }, 0.3);
  const mo = STORE.monitor, b = 0.03;
  return (
    <group position={mo.pos} rotation={[mo.tilt * D2R, 0, 0]}>
      <Bx p={[0, 0, -0.03]} s={[mo.w + b * 2, mo.h + b * 2, 0.05]} m={M.black()} />
      <primitive object={kit.screen} position={[0, 0, -0.004]} dispose={null} />
      <Bx p={[0, -0.02, -0.08]} s={[0.08, 0.08, 0.1]} m={M.dark()} />
      <mesh geometry={G.sph()} material={M.led()} position={[mo.w / 2 - 0.02, -mo.h / 2 - 0.016, -0.004]} scale={0.006} layers={NOINK} />
    </group>
  );
};

// ---------------------------------------------------------------- life + dressing
/** a small oscillating desk fan (blades spin, the head sweeps) */
export const DeskFan: React.FC<{ pos: V3; yaw: number; t: number }> = ({ pos, yaw, t }) => {
  const sweep = 32 * Math.sin(t * 0.9), spin = t * 40;
  return (
    <group position={pos} rotation={[0, yaw * D2R, 0]}>
      <mesh geometry={G.cyl()} material={M.white()} scale={[0.14, 0.03, 0.14]} position={[0, 0.015, 0]} layers={NOINK} castShadow />
      <mesh geometry={G.cyl()} material={M.white()} scale={[0.02, 0.2, 0.02]} position={[0, 0.12, 0]} layers={NOINK} castShadow />
      <group position={[0, 0.24, 0]} rotation={[0, sweep * D2R, 0]}>
        <mesh geometry={G.sph()} material={M.white()} scale={[0.07, 0.07, 0.09]} position={[0, 0, -0.03]} layers={NOINK} />
        <group position={[0, 0, 0.04]} rotation={[0, 0, spin]}>
          {[0, 1, 2].map((i) => <Bx key={i} p={[0, 0.05, 0]} r={[0.25, 0, 0]} s={[0.05, 0.1, 0.004]} m={M.cream()} cast={false} />).map((el, i) => <group key={i} rotation={[0, 0, (i * 2 * Math.PI) / 3]}>{el}</group>)}
        </group>
      </group>
    </group>
  );
};
/** a house fly looping round a point (a dark body, two blurred wings) */
export const Fly: React.FC<{ center: V3; t: number; r?: number; seed?: number }> = ({ center, t, r = 0.18, seed = 1 }) => {
  const a = t * (2.4 + seed * 0.3) + seed, b = t * 3.7 + seed * 2;
  const p: V3 = [center[0] + r * Math.cos(a) + 0.04 * Math.sin(b * 2.3), center[1] + 0.06 * Math.sin(b), center[2] + r * 0.6 * Math.sin(a)];
  const yaw = -a;
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      <mesh geometry={G.sph()} material={M.black()} scale={[0.007, 0.006, 0.012]} layers={NOINK} />
      {[-1, 1].map((s) => <mesh key={s} geometry={G.sph()} material={M.glass()} position={[s * 0.007, 0.004, -0.002]} rotation={[0, 0, s * (0.4 + 0.3 * Math.sin(t * 200))]} scale={[0.012, 0.001, 0.006]} layers={NOINK} />)}
    </group>
  );
};
/** a gum pack (the cashier drops it): a small box with the atlas look approximated by a colour */
export const GumPack: React.FC<{ m: THREE.Matrix4 }> = ({ m }) => (
  <group matrixAutoUpdate={false} matrix={m}>
    <Bx p={[0, 0, 0]} s={[0.075, 0.03, 0.1]} m={memo("inv:p:gum", () => std({ color: "#2fa04a", roughness: 0.5 }))} />
    <Bx p={[0, 0.0155, 0.0]} s={[0.06, 0.002, 0.04]} m={M.cream()} cast={false} />
  </group>
);
/** the window light spilling onto the sidewalk (outside shot): a soft additive pool */
export const LightPool: React.FC = () => {
  const mat = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 256; c.height = 128;
    const g = c.getContext("2d")!;
    const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(255,248,232,0.75)"); gr.addColorStop(1, "rgba(255,248,232,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 });
  }, []);
  return <mesh material={mat} position={[0.1, -0.015, STORE.z1 + 1.9]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK} renderOrder={4}><planeGeometry args={[STORE.x1 - STORE.x0, 3.4]} /></mesh>;
};
export const Clock: React.FC = () => {
  const g = useGLB("inv/store/models/wall_clock.glb", { shadows: false });
  if (!g) return null;
  g.traverse((o) => o.layers.set(NOINK));
  const hand = g.getObjectByName("wall_clock_minute_hand");
  if (hand) hand.rotation.z = -0.8;
  return <primitive object={g} position={STORE.clock} scale={1.0} dispose={null} />;
};
export const Boxes: React.FC<{ items: { p: V3; yaw: number; s?: number }[] }> = ({ items }) => {
  const g = useGLB("inv/store/models/cardboard_box_01.glb");
  const list = useMemo(() => (g ? items.map(() => g.clone(true)) : []), [g, items]);
  if (!g) return null;
  return <>{list.map((o, i) => { o.traverse((c) => c.layers.set(NOINK)); const it = items[i]; return <primitive key={i} object={o} position={[it.p[0], it.p[1] + 0.183 * (it.s ?? 1), it.p[2]]} rotation={[0, it.yaw * D2R, 0]} scale={it.s ?? 1} dispose={null} />; })}</>;
};
export const TrashCan: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => {
  const g = useGLB("inv/store/models/trash_can.glb");
  if (!g) return null;
  g.traverse((o) => o.layers.set(NOINK));
  return <primitive object={g} position={p} rotation={[0, yaw * D2R, 0]} scale={0.85} dispose={null} />;
};
export { ss };
