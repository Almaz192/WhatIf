// What If 09 "Bitcoin USB", agent C: the hook (s1, frames 0-113). Warm night street: the stick on the pavement, a real hand pinches it, he
// lifts it to his face, and on "wallet" gold bursts out of the plug: a fountain of "B" coins; then the gold is gone and the stick is old again.
// Everything is a pure function of the frame. hookC() tiles exactly 0-113. Key frames for the sound: HOOK.
import React from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { Shot } from "../../engine/Stage";
import type { GradeParams } from "../../engine/grade";
import type { V3 } from "../../engine/camera";
import { EXPRS, ExprName } from "../../cast/face";
import { DIM, IK, PoseDef, PoseInput } from "../../cast/rig";
import { You, youMats } from "../../cast/You";
import { NOINK } from "../../engine/ink";
import { untone } from "../../engine/tone";
import { LookRig } from "../../engine/rig";
import { HDRI, usePBR } from "../../engine/assets";
import { memo, rng, useCamRange } from "../../world/util";
import { NightStreet, WinCtl, HouseRef } from "../../world/sleep/street";
import { starTex } from "../../world/luck/coinA";
import { UsbStick, USB } from "../../world/usb/usbStick";
import { coinGeo, coinMats } from "../../world/usb/coinB";
import { Grip, gripStick, GRIP, HAND, HandC, HandPose, HideHands, mixPose } from "../../world/usb/handC";
import { HERO_DAY1, HERO_SEED } from "./cast";
import { SEG, T, W } from "./timeline";

const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const gl5 = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const bez = (a: V3, c: V3, b: V3, u: number): V3 => lerp3(lerp3(a, c, u), lerp3(c, b, u), u);
const v3 = (a: V3) => new THREE.Vector3(...a);
const a3 = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];

/** the moments of the shot (frames), also for the sound */
export const HOOK = { handIn: 0, touch: T.at("usb") - 4, lift: T.at("usb") - 1, face: 60, glow: W.wallet - 5, burst: W.wallet, coinsLand: 97, fade: 103, end: SEG.s2 };
const { touch: TOUCH, lift: LIFT, burst: BURST } = HOOK;

// ================================================================ the stick and the hand
const US = 1.6, HS = 1.22, GROUND = 0.052;                      // the stick's and the hand's size
const PSI = 50 * D2R;                                            // the plug points toward the lens, to the right
const U0: V3 = [6.4, GROUND + (USB.d / 2) * US + 0.0004, 2.2];
const PDIR = new THREE.Vector3(Math.sin(PSI), 0, Math.cos(PSI));
const LYING = new THREE.Matrix4().makeBasis(PDIR, new THREE.Vector3(0, -1, 0).cross(PDIR), new THREE.Vector3(0, -1, 0)).setPosition(...U0);
const SIZE: V3 = [USB.w * US / HS, USB.h * US / HS, USB.d * US / HS], ALONG = -0.011;
const grip = (o: Omit<Grip, "size" | "along">) => gripStick({ ...o, size: SIZE, along: ALONG });
const scaleM = (s: number) => new THREE.Matrix4().makeScale(s, s, s);
/** the hand (without scale) that holds the lying stick: solved from the grip, so the fingertips really touch it */
const LEAN0 = 74, LEAN1 = 34, LEAN2 = 12;
const CONTACT = LYING.clone().multiply(scaleM(HS)).multiply(grip({ roll: 0, lean: LEAN0, open: 0 }).stick.clone().invert()).multiply(scaleM(1 / HS));
const Q0 = new THREE.Quaternion().setFromRotationMatrix(CONTACT), W0 = a3(new THREE.Vector3().setFromMatrixPosition(CONTACT));
/** hand rotation from the world directions of the stick's blue face (g) and "up along the fingers" (e) */
const handQ = (g: V3, e: V3, tau: number) => {
  const G = v3(g).normalize(), E = v3(e).addScaledVector(G, -v3(e).dot(G)).normalize(), v = new THREE.Vector3().crossVectors(E, G), c = Math.cos(tau * D2R), s = Math.sin(tau * D2R);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(E.clone().multiplyScalar(c).addScaledVector(G, -s), E.clone().multiplyScalar(s).addScaledVector(G, c), v));
};
const Q1 = handQ([0.6, -0.2, 0.8], [0.06, 1, 0.1], GRIP.tau1);
const STICK1: V3 = [U0[0] + 0.025, 0.94, U0[2] + 0.045];             // where he holds it
const stickInHand = (f: number) => grip({ roll: gl5(LIFT + 3, 52, f), lean: lerp(lerp(LEAN0, LEAN1, ss(LIFT + 3, 54, f)), LEAN2, ss(60, 80, f)), open: 0, ring: lerp3([-2, 34, 50], [-4, 28, 34], gl5(LIFT, 56, f)), pinky: lerp3([-7, 38, 54], [-12, 24, 32], gl5(LIFT, 56, f)) });
const W1 = (() => { const s = stickInHand(84).stick, p = new THREE.Vector3().setFromMatrixPosition(s).multiplyScalar(HS).applyQuaternion(Q1); return add(STICK1, [-p.x, -p.y, -p.z]); })();
const up = (f: number) => gl5(LIFT, HOOK.face + 2, f);
/** the wrist: hovers over the stick, comes down, pinches, lifts in one arc */
const handAt = (f: number): { m: THREE.Matrix4; p: V3; q: THREE.Quaternion } => {
  const d = gl5(-8, TOUCH, f), u = up(f);
  const bob = 0.006 * Math.sin((f - 60) / 9) * ss(56, 70, f) * (1 - ss(112, 122, f)), recoil = ss(BURST, BURST + 7, f) * (1 - 0.6 * ss(BURST + 7, 112, f));
  const p = f <= LIFT ? add(W0, [0.05 * (1 - d), 0.17 * (1 - d), -0.06 * (1 - d)]) : add(bez(W0, [W0[0] - 0.06, W0[1] + 0.42, W0[2] + 0.16], W1, u), [-0.012 * recoil, bob - 0.02 * recoil, 0.01 * recoil]);
  const wob = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05 * Math.sin((f - 58) / 10) * ss(56, 70, f), 0.16 * Math.sin((f - 58) / 11) * ss(56, 70, f) * (1 - ss(84, 96, f)), 0));
  const q = f <= LIFT ? Q0.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.32 * (1 - d)))) : wob.multiply(Q0.clone().slerp(Q1, u));
  return { m: new THREE.Matrix4().compose(v3(p), q, new THREE.Vector3(HS, HS, HS)), p, q };
};
const stickAt = (f: number) => (f < TOUCH ? LYING.clone().multiply(scaleM(US)) : handAt(f).m.clone().multiply(stickInHand(f).stick).multiply(scaleM(US / HS)));
const stickPos = (f: number) => a3(new THREE.Vector3(0.004, 0, 0).applyMatrix4(stickAt(f)));
const plugPos = (f: number) => a3(new THREE.Vector3(USB.x1, 0, 0).applyMatrix4(stickAt(f)));
const poseAt = (f: number): HandPose => {
  if (f >= TOUCH) return stickInHand(f).pose;
  const op = grip({ roll: 0, lean: LEAN0, open: 1 }).pose;
  if (f < 10) return mixPose(HAND.relaxed, op, ss(-2, 10, f));
  return grip({ roll: 0, lean: LEAN0, open: 1 - ss(11, TOUCH, f) }).pose;
};

// ================================================================ him
const H1: V3 = [U0[0] + 0.27, GROUND - 0.002, U0[2] - 0.4];
const LEAN_IN: PoseDef = {
  root: [0, -0.49, -0.06], pelvis: [44, 0, 0], spine: [40, 0, 0], neck: [-14, 0, 0], head: [-14, 0, 0],
  ikFL: { ankle: [0.19, 0.08, 0.06], pole: [0.6, 0.6, 1.0], yaw: 18 }, ikFR: { ankle: [-0.15, 0.08, -0.24], pole: [-0.4, 0.5, 1.0], yaw: 12 },
  ikL: { hand: [0.25, 0.47, 0.26], pole: [0.8, 0.5, -0.1], rot: [-20, -20, 0] },
};
const SIT_UP: PoseDef = { ...LEAN_IN, pelvis: [9, 0, 0], spine: [7, 0, 0], neck: [2, 0, 0], head: [0, 0, 0], ikL: { hand: [0.25, 0.48, 0.28], pole: [0.8, 0.45, -0.2], rot: [-30, -20, 0] } };
type Act = { pose: PoseInput; t: number; look: [number, number, number]; reachR: IK };
const placed = (a: Act) => ({ ...a, position: H1, rotationY: 0, spec: HERO_DAY1, scale: 1 });
const headM = (a: Act) => youMats(placed(a)).head;
/** the stick seen from the middle of his face: [right -, left +; down -, up +] angles (deg) */
const aim = (a: Act, to: V3) => { const p = v3(to).applyMatrix4(headM(a).clone().multiply(new THREE.Matrix4().makeTranslation(0, DIM.headC, 0)).invert()); return [Math.atan2(p.x, p.z) / D2R, Math.atan2(p.y, Math.hypot(p.x, p.z)) / D2R]; };
const heroAt = (f: number): Act => {
  const sit = gl5(LIFT - 2, HOOK.face + 4, f), rec = ss(BURST, BURST + 8, f) * (1 - 0.5 * ss(BURST + 9, 113, f));
  const a: Act = {
    pose: [{ pose: LEAN_IN }, { pose: SIT_UP, w: sit }, { pose: { ...SIT_UP, pelvis: [8, 0, 0], spine: [4, 0, 0] }, w: rec }], t: f / 30, look: [0, 0, 0],
    reachR: { hand: [0, 0, 0], pole: [lerp(-0.45, -0.75, sit), lerp(0.75, 0.35, sit), lerp(-0.5, -0.1, sit)] },
  };
  a.reachR.hand = a3(v3(handAt(f).p).sub(v3(H1)));
  // the head follows the stick (most of the way), the pupils do the rest; a curious tilt while he studies it
  const tilt = 9 * ss(50, 64, f) * (1 - ss(BURST - 1, BURST + 6, f)) - 4 * ss(BURST, BURST + 10, f), k = lerp(0.55, 0.5, sit);
  for (let i = 0; i < 2; i++) { const [y, p] = aim({ ...a, look: [a.look[0], a.look[1], 0] }, stickPos(f)); a.look = [a.look[0] + y * (i ? 0.12 : k), a.look[1] + p * (i ? 0.12 : k), 0]; }
  a.look[2] = tilt;
  return a;
};
/** faces: own drawings with the pupils on the stick. Built by adding entries to the expression table (same drawing code, both eyes alike) */
type Face = { eye: "arch" | "kid" | "shock" | "half"; brow: "neutral" | "curious" | "shock"; mouth: "line" | "hmm" | "o" | "gasp" | "grin"; blush: number };
const FACES: [number, Face][] = [
  [0, { eye: "arch", brow: "neutral", mouth: "line", blush: 0.8 }], [49, { eye: "kid", brow: "curious", mouth: "hmm", blush: 0.8 }], [64, { eye: "kid", brow: "shock", mouth: "o", blush: 0.9 }],
  [BURST, { eye: "shock", brow: "shock", mouth: "gasp", blush: 1 }], [BURST + 8, { eye: "shock", brow: "shock", mouth: "grin", blush: 1.3 }],
];
const faceAt = (f: number, a: Act): { expr: ExprName; blink: number; look: [number, number] } => {
  let i = 0, blink = 0;
  for (let k = 1; k < FACES.length; k++) { if (f >= FACES[k][0]) i = k; const d = Math.abs(f - FACES[k][0]); if (k < FACES.length - 1 && d < 3) blink = Math.max(blink, d <= 1 ? 1 : k === 3 ? 0 : 0.5); }
  const F = FACES[i][1], [y, p] = aim(a, stickPos(f)), max = F.eye === "arch" ? 6.6 : F.eye === "shock" ? 7 : 5.2, g = F.eye === "arch" ? 0.4 : 0.32;
  let lx = y * g, ly = -p * g; const l = Math.hypot(lx, ly * 0.9); if (l > max) { lx *= max / l; ly *= max / l; }
  lx = Math.round(lx * 2) / 2; ly = Math.round(ly * 2) / 2;
  const name = `hookC:${i}:${lx}:${ly}`; (EXPRS as Record<string, unknown>)[name] ??= { ...F, look: [lx, ly] };
  return { expr: name as ExprName, blink, look: [lx, ly] };
};

// ================================================================ the camera: low behind the stick -> up with it to his face -> a soft pull-back into the gold
const HEAD1 = a3(new THREE.Vector3(0, DIM.headC, 0).applyMatrix4(headM(heroAt(76))));
const C0 = { pos: add(U0, [0.012, 0.092, 0.3]), look: add(U0, [0.026, -0.093, -0.7]), fov: 60 };
const C1 = { pos: [HEAD1[0] - 0.12, HEAD1[1] + 0.0, HEAD1[2] + 1.52] as V3, look: [HEAD1[0] - 0.072, HEAD1[1] + 0.0, HEAD1[2]] as V3, fov: 43 };
const C2 = { pos: [HEAD1[0] - 0.16, HEAD1[1] + 0.08, HEAD1[2] + 1.86] as V3, look: [HEAD1[0] - 0.055, HEAD1[1] + 0.02, HEAD1[2]] as V3, fov: 46 };
const cu = (f: number) => gl5(TOUCH - 4, 66, f), cb = (f: number) => gl5(BURST - 6, 116, f);
export const camAt = (f: number) => {
  const u = cu(f), b = cb(f), creep = 0.0006 * Math.min(f, 24);
  return {
    pos: add(lerp3(bez(C0.pos, [U0[0] - 0.02, 0.5, U0[2] + 1.45], C1.pos, u), C2.pos, b), [0, 0, -creep * (1 - u)]),
    look: lerp3(bez(C0.look, [U0[0] + 0.1, 0.62, U0[2] - 0.1], C1.look, u), C2.look, b), fov: lerp(lerp(C0.fov, C1.fov, u), C2.fov, b),
  };
};

// ================================================================ the light
const gold = (f: number) => (0.22 * ss(HOOK.glow - 4, BURST, f) + 0.78 * ss(BURST - 1, BURST + 8, f)) * (1 - ss(HOOK.fade - 2, 112, f));
const mixC = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const nightWindows: WinCtl = (h: HouseRef, k: number) => {
  const v = Math.sin(h.x * 0.37 + h.z * 1.13 + k * 2.7) * 43758.5453, r = v - Math.floor(v);
  if (k === h.porchK) return 1;
  return r < 0.72 ? [1, r < 0.1 ? "#8fb6ff" : r < 0.2 ? "#ff9f7a" : r < 0.45 ? "#ffc46a" : "#ffdf9a"] : 0;
};
const LAMP_DIR: V3 = [0.7, 3.3, 3.6];
const GRADE: GradeParams = { ky: [0, 0.095, 0.24, 0.5, 0.765, 0.91, 1], sat: [1.25, 1.22, 1.12], tintS: [0.03, 0.004], tintM: [0.002, 0.004], tintH: [-0.012, 0.008], vig: [0.16, 0.42] };
/** a fine concrete slab over the coarse street texture near the lens (its joints follow the sidewalk's 1.5 m grid) */
const Pavement: React.FC = () => {
  const m = usePBR({ albedo: "world/tex/granular_concrete/diff.jpg", normal: "world/tex/granular_concrete/nor.jpg", arm: "world/tex/granular_concrete/arm.jpg", repeat: [2, 2], color: "#e2d3c2", metalness: 0, normalScale: 0.5 });
  if (!m) return null;
  const g = memo("usbC:slab", () => {
    const out: THREE.BufferGeometry = new THREE.BoxGeometry(1.376, 0.02, 1.488); return out;
  });
  return <>{[-1, 0, 1].map((k) => <mesh key={k} geometry={g} material={m} position={[6.4, GROUND - 0.01, 2.25 + 1.5 * k]} receiveShadow layers={NOINK} />)}</>;
};
/** hides NightStreet's own pool quads just before the frame is drawn */
const NoPools: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const g = React.useRef<THREE.Group>(null);
  useFrame(() => { g.current?.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.renderOrder === 3) o.visible = false; }); });
  return <group ref={g}>{children}</group>;
};
const FlatPools: React.FC<{ k?: number }> = ({ k = 1 }) => {
  const g = memo("usbC:poolG", () => new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2)), m = memo("usbC:poolM", () => new THREE.MeshBasicMaterial({ map: glowTex(), color: untone("#ffb060").multiplyScalar(0.42 * k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  return <>{[[-3.3, -4], [3.3, -32], [-3.3, -40], [3.3, -68], [-3.3, -76]].map(([x, z], i) => <mesh key={i} geometry={g} material={m} position={[x, 0.125, z]} layers={NOINK} renderOrder={3} />)}</>;
};
const LampPool: React.FC = () => {
  const l = React.useMemo(() => {
    const k = new THREE.SpotLight("#ffc27c", 120, 14, 0.2, 0.95, 1.6);
    k.position.set(U0[0] + LAMP_DIR[0], U0[1] + LAMP_DIR[1], U0[2] + LAMP_DIR[2]); k.target.position.set(U0[0] + 0.05, U0[1], U0[2] - 0.1);
    k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.bias = -0.0002; k.shadow.normalBias = 0.002; k.shadow.camera.near = 2; k.shadow.camera.layers.enable(NOINK);
    return k;
  }, []);
  return <><primitive object={l} dispose={null} /><primitive object={l.target} dispose={null} /></>;
};

// ================================================================ the gold
const rayTex = () => memo("usbC:rays", () => {
  const S = 1024, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!, r = rng(21), C = S / 2;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + (r() - 0.5) * 0.14, w = 0.018 + 0.045 * r(), L = C * (0.62 + 0.36 * r()), k = 0.3 + 0.5 * r();
    const gr = g.createRadialGradient(C, C, 0, C, C, L); gr.addColorStop(0, `rgba(255,255,255,${k})`); gr.addColorStop(0.45, `rgba(255,255,255,${k * 0.4})`); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(C, C); g.lineTo(C + Math.cos(a - w) * L, C + Math.sin(a - w) * L); g.lineTo(C + Math.cos(a + w) * L, C + Math.sin(a + w) * L); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
const glowTex = () => memo("usbC:glow", () => {
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,255,255,0.62)"); gr.addColorStop(0.45, "rgba(255,255,255,0.2)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, S, S); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
const Glow: React.FC<{ at: V3; size: number; k: number; map: THREE.Texture; color: string; rot?: number; pull?: number; cam: V3; depth?: boolean; order?: number }> = ({ at, size, k, map, color, rot = 0, pull = 0, cam, depth = true, order = 8 }) => {
  if (k <= 0.003) return null;
  const d = v3(cam).sub(v3(at)), D = d.length(), p = add(at, a3(d.multiplyScalar(pull / D))), s = (size * (D - pull)) / D;
  return <sprite position={p} scale={[s, s, 1]} layers={NOINK} renderOrder={order}><spriteMaterial map={map} color={color} transparent opacity={Math.min(1, k)} rotation={rot} depthWrite={false} depthTest={depth} blending={THREE.AdditiveBlending} fog={false} /></sprite>;
};
/** does this coin cross his face or the stick in front of them? (projected with the shot's own camera) */
const covers = (c: Coin): boolean => {
  for (let f = Math.ceil(c.t0) + 3; f < 112; f += 1) {
    const m = coinMatrix(c, f, 0, true); if (!m) continue;
    const k = camAt(f), cam = memo("usbC:testcam", () => new THREE.PerspectiveCamera(40, 9 / 16, 0.01, 100)); cam.fov = k.fov; cam.position.set(...k.pos); cam.lookAt(...k.look); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const p = new THREE.Vector3().setFromMatrixPosition(m), depth = k.pos[2] - p.z; if (p.z < HEAD1[2] - 0.12) continue;
    const r = (c.d * 0.5 * 960) / Math.tan((k.fov * D2R) / 2) / Math.max(0.1, depth), q = p.clone().project(cam), x = (q.x * 0.5 + 0.5) * 1080, y = (0.5 - q.y * 0.5) * 1920;
    const h = v3(HEAD1).project(cam), s = v3(stickPos(f)).project(cam), hx = (h.x * 0.5 + 0.5) * 1080, hy = (0.5 - h.y * 0.5) * 1920, sx = (s.x * 0.5 + 0.5) * 1080, sy = (0.5 - s.y * 0.5) * 1920;
    if (Math.hypot((x - hx) / (225 + r), (y - hy - 40) / (235 + r)) < 1 || (p.z > stickPos(f)[2] - 0.03 && f > c.t0 + 6 && Math.hypot((x - sx) / (75 + r), (y - sy) / (170 + r)) < 1)) return true;
    if (depth < 0.16) return true;
  }
  return false;
};
// the coins: closed-form arcs with two bounces; a little faster than real time so the rain lands inside the shot
type Coin = { t0: number; p: V3; v: V3; d: number; ax: V3; w: number; ph: number };
const G_ = 9.8, RATE = 1.3 / 30;
const coins = () => memo("usbC:coins", () => {
  const r = rng(909), out: Coin[] = [], src = plugPos(BURST + 4);
  const axis = (): V3 => a3(new THREE.Vector3(r() - 0.5, r() * 0.6 - 0.3, r() - 0.5).normalize());
  // 1) the fountain
  for (let i = 0; i < 160; i++) for (let tries = 0; tries < 12; tries++) {
    const a = r() * Math.PI * 2, q = Math.sqrt(r()), tilt = 0.06 + 0.5 * q, s = 2.0 + 2.6 * r();
    let vx = Math.cos(a) * Math.sin(tilt) * s, vz = Math.sin(a) * Math.sin(tilt) * s * 0.9 + 0.35; const vy = Math.cos(tilt) * s;
    if (vx > 0.15 && vz < 0.5) vz = 0.5 + 0.5 * r();                  // never through his head: the ones that go his way pass in front
    if (vx > 0) vx *= 0.8;
    const c: Coin = { t0: BURST - 1 + (i / 160) * 15, p: src, v: [vx, vy, vz], d: 0.04 + 0.022 * r(), ax: axis(), w: 7 + 9 * r(), ph: r() * 6 };
    if (covers(c)) continue;
    out.push(c); break;
  }
  // 2) the rain over the street behind and beside him
  for (let i = 0; i < 230; i++) {
    const z = U0[2] - 0.9 - 4.2 * r() * r(), w = 0.75 + (U0[2] + 1 - z) * 0.5, x = HEAD1[0] - 0.1 + (r() * 2 - 1) * w;
    out.push({ t0: BURST + 1 + 15 * r(), p: [x, HEAD1[1] + 0.75 + (U0[2] - z) * 0.36 + 0.3 * r(), z], v: [(r() - 0.5) * 0.5, -0.6 - 1.2 * r(), (r() - 0.5) * 0.4], d: 0.05 + 0.03 * r(), ax: axis(), w: 6 + 8 * r(), ph: r() * 6 });
  }
  // 3) a few big ones past the lens: thrown so that at `hit` they cross near the edge of the picture
  ([[90, -0.16, 0.2, 0.55], [92, 0.2, 0.3, 0.6], [94, -0.2, -0.18, 0.5], [96, 0.19, -0.25, 0.52], [98, 0.05, 0.36, 0.6], [100, -0.1, -0.33, 0.55], [99, 0.22, 0.08, 0.62]] as [number, number, number, number][]).forEach(([hit, x, y, dz]) => {
    const c = camAt(hit), t0 = BURST + (hit - 90) * 0.7, t = (hit - t0) * RATE, at = add(c.pos, [x, y, -dz]);
    const big: Coin = { t0, p: src, v: [(at[0] - src[0]) / t, (at[1] - src[1]) / t + 0.5 * G_ * t, (at[2] - src[2]) / t], d: 0.062, ax: axis(), w: 5 + 3 * r(), ph: r() * 6 };
    if (!covers(big)) out.push(big);
  });
  // 4) a close rain between him and the lens
  for (let i = 0, n = 0; i < 400 && n < 46; i++) {
    const z = HEAD1[2] + 0.3 + 0.75 * r(), far = C2.pos[2] - z, x = HEAD1[0] - 0.1 + (r() * 2 - 1) * 0.27 * far;
    const big: Coin = { t0: BURST + 2 + 15 * r(), p: [x, HEAD1[1] + 0.52 * far + 0.1 * r(), z], v: [(r() - 0.5) * 0.4, -0.5 - 1.4 * r(), 0], d: 0.05 + 0.015 * r(), ax: axis(), w: 5 + 6 * r(), ph: r() * 6 };
    if (!covers(big)) { out.push(big); n++; }
  }
  return out;
});
const _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _a = new THREE.Vector3(), _m = new THREE.Matrix4(), FLAT = new THREE.Quaternion();
const coinMatrix = (c: Coin, f: number, i: number, raw = false): THREE.Matrix4 | null => {
  let t = (f - c.t0) * RATE; if (t <= 0) return null;
  const floor = c.p[0] > 0 && Math.abs(c.p[0] + c.v[0] * 0.4 - 6.4) < 0.7 ? GROUND : 0.03, hy = floor + c.d * 0.3;
  let [x, y, z] = c.p, [vx, vy, vz] = c.v, spin = c.ph + c.w * t, rest = 0;
  for (let b = 0; b < 3; b++) {
    const th = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * G_ * (y - hy)))) / G_;
    if (t < th) break;
    x += vx * th; z += vz * th; y = hy; vy = (G_ * th - vy) * 0.42; vx *= 0.55; vz *= 0.55; t -= th; rest = b + 1;
    if (b === 2) { vx = vy = vz = 0; t = 0; }
  }
  const lie = rest === 3 ? 1 : rest === 2 ? 0.6 : 0;
  _p.set(x + vx * t, Math.max(hy, y + vy * t - 0.5 * G_ * t * t) - (rest === 3 ? c.d * 0.24 : 0), z + vz * t);
  _q.setFromAxisAngle(_a.set(...c.ax), spin).slerp(FLAT, lie);
  // born small at the plug, at the end each melts away (staggered by index)
  const out = HOOK.fade + ((i * 37) % 10) * 0.45, k = ss(0, 3.5, f - c.t0) * (1 - ss(out - 1, out + 5, f));
  if (k < 0.02 && !raw) return null;
  return _m.compose(_p, _q, _s.setScalar(c.d * k));
};
const Coins: React.FC<{ f: number }> = ({ f }) => {
  const im = React.useMemo(() => {
    const b = coinMats(), map = b.face.map;
    const face = new THREE.MeshStandardMaterial({ map, color: "#453418", metalness: 0.1, roughness: 0.42, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.8 });
    const rim = new THREE.MeshStandardMaterial({ color: "#3c2808", metalness: 0.2, roughness: 0.42, emissive: "#e0930f", emissiveIntensity: 0.8 });
    const m = new THREE.InstancedMesh(coinGeo(), [rim, face, face], 480); m.frustumCulled = false; m.layers.set(NOINK); return m;
  }, []);
  let n = 0;
  if (f >= BURST - 1) coins().forEach((c, i) => { const m = coinMatrix(c, f, i); if (m) im.setMatrixAt(n++, m); });
  im.count = n; im.instanceMatrix.needsUpdate = true; im.visible = n > 0;
  return <primitive object={im} dispose={null} />;
};
/** gold dust: small stars on their own arcs */
const Sparks: React.FC<{ f: number; cam: V3 }> = ({ f, cam }) => {
  if (f < HOOK.glow) return null;
  const r = rng(77), src = plugPos(f), out: React.ReactNode[] = [];
  for (let i = 0; i < 34; i++) {
    const t0 = HOOK.glow + r() * 22, life = 10 + 8 * r(), a = r() * 6.283, s = 0.4 + 1.3 * r(), sz = 0.03 + 0.05 * r(), u = (f - t0) / life;
    if (u <= 0 || u >= 1) continue;
    const t = u * life * RATE;
    out.push(<Glow key={i} at={add(src, [Math.cos(a) * s * t * 0.7, s * 1.5 * t - 1.6 * t * t, Math.sin(a) * s * t * 0.5 + 0.02])} size={sz * (1 - 0.5 * u)} k={Math.sin(Math.PI * Math.sqrt(u)) * (1 - ss(HOOK.fade, 111, f))} map={starTex()} color="#ffd768" rot={a + u} cam={cam} order={9} />);
  }
  return <>{out}</>;
};
/** the gold in his eyes: the same small glint on both pupils */
const EyeGold: React.FC<{ a: Act; k: number; look: [number, number] }> = ({ a, k, look }) => {
  if (k <= 0.02) return null;
  const px = DIM.headR[0] / 42, m = headM(a).clone().multiply(new THREE.Matrix4().makeTranslation(0, DIM.headC, 0)), g = memo("usbC:eyeQuad", () => new THREE.PlaneGeometry(1, 1));
  return <group matrixAutoUpdate={false} matrix={m}>{([[-15.5, -1, 1], [16.5, -2.2, 0.9]] as V3[]).map(([x, y, s], i) => (
    <mesh key={i} geometry={g} position={[(x + look[0] * s - 1.2) * px, -(y - 5 * s + 1 + look[1] - 1.4) * px, DIM.headR[2] + 0.004]} scale={[0.026, 0.026, 1]} layers={NOINK} renderOrder={6}>
      <meshBasicMaterial map={starTex()} color="#ffcf4a" transparent opacity={k} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
    </mesh>))}</group>;
};
const Near: React.FC = () => { useCamRange(0.04, 1200); return null; };

const s1: Shot = {
  id: "C1-hook", from: 0, to: SEG.s2, look: "night", ink: false, grade: GRADE, bloom: (f) => lerp(0.6, 0.85, gold(f)),
  cam: [{ f: 0, pos: (f) => camAt(f).pos, look: (f) => camAt(f).look, fov: (f) => camAt(f).fov }],
  dof: { blur: (f) => lerp(11, 15, cu(f)), focus: (f) => lerp3(stickPos(f), add(HEAD1, [0, 0, 0.2]), 0.55 * ss(36, 64, f)) },
  scene: ({ f, cam }) => {
    const g = gold(f), a = heroAt(f), fc = faceAt(f, a), h = handAt(f), plug = plugPos(f), st = stickPos(f), glint = 0.75 * (1 - ss(5, 15, f)) + 0.5 * Math.exp(-(((f - 68) / 4) ** 2));
    // the key of the print (the first directional light): the lamp; in the burst it swings to the stick and turns gold
    const toStick = v3(plug).sub(v3(HEAD1)).add(new THREE.Vector3(0, 0.1, 0.35)).normalize(), key = v3(LAMP_DIR).normalize().lerp(toStick, 0.8 * g).normalize();
    const gain = lerp(1.02, 1.12, g), tint = lerp(0.36, 0.86, g), keyC = mixC("#ffd2a0", "#ffb52e", g);
    const M = youMats(placed(a)), foreOf = (m: THREE.Matrix4, el: THREE.Matrix4): V3 => a3(new THREE.Vector3().setFromMatrixPosition(el).applyMatrix4(m.clone().invert()).normalize());
    const lh = new THREE.Vector3().setFromMatrixPosition(M.haL), lm = new THREE.Matrix4().compose(lh, handQL, new THREE.Vector3(HS, HS, HS));
    return (
      <>
        <Near />
        <LookRig look="night" background={false} sunWorld={a3(key)} target={[U0[0], 0.6, U0[2] - 0.2]} shadowSize={1.3} keyColor={keyC} keyI={0.45} fillI={0.3} />
        <NoPools><NightStreet sky={0.44} windows={nightWindows} litLamps={[0, 1]} target={[U0[0], 0.5, U0[2]]} shadows={false} cars /></NoPools>
        <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.25} />
        <FlatPools /><LampPool /><Pavement />
        <HideHands left right><You {...placed(a)} expr={fc.expr} blink={fc.blink} seed={HERO_SEED} light={{ gain, tint }} /></HideHands>
        <HandC matrix={h.m} pose={poseAt(f)} skin={HERO_DAY1.skin} res={f < 40 ? 0.0015 : 0.0018} fore={foreOf(h.m, M.elR)} gain={gain} tint={tint} />
        {f > 34 ? <HandC matrix={lm} pose={HAND.rest} side={1} skin={HERO_DAY1.skin} res={0.0024} fore={FORE_L} gain={gain} tint={tint} /> : null}
        <UsbStick matrix={stickAt(f)} dust={0.5} label={false} />
        <EyeGold a={a} k={0.95 * g} look={fc.look} />
        <pointLight position={add(plug, [-0.05, 0.16, 0.26])} color="#ffb84a" intensity={1.8 * g} distance={9} decay={1.5} />
        <pointLight position={[HEAD1[0] - 0.75, 1.0, HEAD1[2] - 1.1]} color="#ffa92c" intensity={11 * g} distance={12} decay={1.4} />
        <Glow at={plug} size={2.1 + 0.25 * g} k={0.8 * g} map={rayTex()} color="#ffb32e" rot={0.006 * (f - BURST)} pull={-0.75} cam={cam.pos} />
        <Glow at={plug} size={1.1} k={0.22 * g} map={rayTex()} color="#ffc558" rot={1 - 0.006 * (f - BURST)} pull={0.04} cam={cam.pos} />
        <Glow at={plug} size={1.0} k={0.5 * g} map={glowTex()} color="#ff9d1c" pull={-0.06} cam={cam.pos} />
        <Glow at={plug} size={0.24} k={0.42 * g} map={glowTex()} color="#ffd871" pull={0.05} cam={cam.pos} order={9} />
        <Coins f={f} />
        <Sparks f={f} cam={cam.pos} />
        <Glow at={f < TOUCH ? add(st, [0.03, 0.012, 0.03]) : plug} size={0.03 + 0.016 * glint} k={glint} map={starTex()} color={untone("#fff0d0").getStyle()} pull={0.03} cam={cam.pos} depth={false} order={9} />
      </>
    );
  },
};
/** the left hand rests on his left knee: fingers forward and down, palm on the knee */
const handQL = handQ([0.1, -0.9, -0.3], [-0.12, -0.35, 1], 0);
const FORE_L: V3 = (() => {   // from the wrist back to the elbow in the (mirrored) space of the left hand, at rest
  const M = youMats(placed(heroAt(100))), w = new THREE.Vector3().setFromMatrixPosition(M.haL), e = new THREE.Vector3().setFromMatrixPosition(M.elL).sub(w).applyQuaternion(handQL.clone().invert()).normalize();
  return [e.x, e.y, -e.z];
})();
export const hookC = (): Shot[] => [s1];
export const _dbg = { stickAt, coins, heroAt, handAt, stickPos, plugPos, HEAD1, placed, aim, faceAt, W0, W1, H1, U0 };
