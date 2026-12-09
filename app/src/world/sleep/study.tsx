// What If 05 "No Sleep" (agent B, draft 2): "You study all night" - his study desk dropped into the bedroom of the guitar
// shot (nights.tsx Bedroom, its wall clock swapped for a racing one): a desk facing the camera with a lamp, a tower of
// textbooks, an open book, the sheet he writes on, a growing pile of finished homework, a digital alarm clock racing
// 11:00 PM -> 6:45 AM, the wall clock spinning, and the window going from night to dawn.
// Metres, y up, the bedroom's frame (BEDR_INFO). Render-safe: geometry / textures / materials built once per page (memo).
import React from "react";
import * as THREE from "three";
import { memo, rng } from "../util";
import { Parts, V3, box, rbox, cyl, std, canvasTex, StaticParts, clockFace } from "./nightsKit";
import { BEDR_INFO } from "./nights";

export const STUDY = {
  desk: { x0: -0.15, x1: 1.05, z0: -1.06, z1: -0.44, top: 0.74 },
  sit: [0.45, 0, -1.34] as V3,
  lamp: { base: [0.93, 0.74, -0.98] as V3, head: [0.78, 1.14, -0.86] as V3 },
  done: [0.04, 0.745, -0.6] as V3,
  sheet: [0.42, 0.745, -0.74] as V3,
  tower: [-0.02, 0.74, -0.86] as V3,
};

// ---------------------------------------------------------------- the desk, the chair, the lamp (static)
const mats = () => memo("sl:study:mats", () => ({
  wood: std("#a8743e", 0.55), woodD: std("#6a4426", 0.6), metal: std("#2f6f73", 0.45, 0.3), black: std("#1d1d22", 0.5), chair: std("#d8643c", 0.6),
  paper: std("#fbf8ef", 0.85), shadeIn: new THREE.MeshStandardMaterial({ color: "#fff2cf", emissive: new THREE.Color("#ffd890"), emissiveIntensity: 1.2, side: THREE.DoubleSide }),
} as Record<string, THREE.Material>));
function deskParts(): Parts {
  const P: Parts = {}, d = STUDY.desk, L = STUDY.lamp;
  box(P, "wood", [d.x0, d.x1], [d.top - 0.035, d.top], [d.z0, d.z1]);
  box(P, "woodD", [d.x0 + 0.02, d.x1 - 0.02], [0.12, d.top - 0.035], [d.z1 - 0.03, d.z1 - 0.01]);          // modesty panel (camera side)
  box(P, "woodD", [d.x0 + 0.02, d.x0 + 0.06], [0, d.top - 0.035], [d.z0 + 0.02, d.z1 - 0.02]);
  box(P, "woodD", [d.x1 - 0.42, d.x1 - 0.02], [0, d.top - 0.035], [d.z0 + 0.02, d.z1 - 0.02]);            // drawer pedestal
  for (const y of [0.24, 0.47]) box(P, "wood", [d.x1 - 0.4, d.x1 - 0.04], [y - 0.006, y + 0.006], [d.z1 - 0.012, d.z1 - 0.004]);
  // his chair behind him (a simple wooden chair, mostly hidden by him)
  const s = STUDY.sit;
  rbox(P, "chair", [s[0], 0.46, s[2] - 0.02], [0.44, 0.04, 0.42], 0.015);
  rbox(P, "chair", [s[0], 0.82, s[2] - 0.22], [0.42, 0.34, 0.04], 0.015);
  for (const [x, z] of [[-0.19, 0.17], [0.19, 0.17], [-0.19, -0.2], [0.19, -0.2]]) box(P, "woodD", [s[0] + x - 0.02, s[0] + x + 0.02], [0, 0.45], [s[2] + z - 0.02, s[2] + z + 0.02]);
  // the desk lamp: a round base, an angled arm, the cone shade aimed at the paper
  cyl(P, "metal", L.base, 0.08, 0.07, 0.025, 20);
  const a = new THREE.Vector3(L.base[0], L.base[1] + 0.02, L.base[2]), b = new THREE.Vector3(L.base[0] - 0.02, L.base[1] + 0.36, L.base[2] - 0.02), c = new THREE.Vector3(...L.head);
  for (const [p0, p1] of [[a, b], [b, c]] as [THREE.Vector3, THREE.Vector3][]) {
    const g = new THREE.CylinderGeometry(0.012, 0.012, p0.distanceTo(p1), 8);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize()));
    const m = p0.clone().add(p1).multiplyScalar(0.5); g.translate(m.x, m.y, m.z);
    (P.metal ??= []).push(g.toNonIndexed());
  }
  return P;
}
export const StudyDesk: React.FC<{ lamp?: number }> = ({ lamp = 1 }) => {
  const M = mats(), L = STUDY.lamp;
  // the shade: an open cone pointing down-forward toward the sheet
  const dir = new THREE.Vector3(STUDY.sheet[0] - L.head[0], STUDY.sheet[1] - L.head[1], STUDY.sheet[2] - L.head[2]).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  return (
    <group>
      <StaticParts id="studyDesk" build={deskParts} mats={M} noCast={[]} />
      <group position={L.head} quaternion={q}>
        <mesh material={M.metal} position={[0, -0.04, 0]}><cylinderGeometry args={[0.04, 0.1, 0.12, 20, 1, true]} /></mesh>
        <mesh material={M.shadeIn} position={[0, -0.039, 0]} scale={0.97}><cylinderGeometry args={[0.04, 0.1, 0.12, 20, 1, true]} /></mesh>
      </group>
      <pointLight position={[L.head[0] - 0.05, L.head[1] - 0.1, L.head[2] + 0.05]} color="#ffd9a0" intensity={2.0 * lamp} distance={3.2} decay={1.5} />
    </group>
  );
};

// ---------------------------------------------------------------- the homework sheets
const sheetTex = (i: number) => canvasTex(`sl:study:sheet:${i % 4}`, 128, 168, (g) => {
  const r = rng(i * 5 + 1);
  g.fillStyle = "#fbf8ef"; g.fillRect(0, 0, 128, 168);
  g.fillStyle = "rgba(120,160,200,0.5)"; for (let y = 20; y < 160; y += 11) g.fillRect(6, y, 116, 1);
  g.fillStyle = "rgba(210,80,80,0.5)"; g.fillRect(18, 0, 1.5, 168);
  g.fillStyle = "rgba(40,50,110,0.75)";
  for (let y = 18; y < 156; y += 11) { let x = 22; while (x < 118) { const w = 6 + r() * 18; g.fillRect(x, y - 3, Math.min(w, 120 - x), 2.5); x += w + 4; } }
}, [1, 1]);
const sheetMat = (i: number) => memo(`sl:study:sheetM:${i % 4}`, () => new THREE.MeshStandardMaterial({ map: sheetTex(i), roughness: 0.85, side: THREE.DoubleSide }));
/** the sheet he writes on (written 0..1 is ignored: always written lines), flat on the desk at p */
export const Sheet: React.FC<{ p: V3; yaw?: number; i?: number }> = ({ p, yaw = 0, i = 0 }) => (
  <mesh material={sheetMat(i)} position={p} rotation={[-Math.PI / 2, 0, yaw]}><planeGeometry args={[0.2, 0.26]} /></mesh>
);
/** the pile of finished homework: n sheets (a fractional part = the next one flying in from the left) */
export const SheetPile: React.FC<{ p: V3; n: number; from: V3 }> = ({ p, n, from }) => {
  const kids: React.ReactNode[] = [];
  const full = Math.floor(n), u = n - full;
  for (let i = 0; i < full; i++) {
    const r = rng(i * 3 + 7);
    kids.push(<mesh key={i} material={sheetMat(i)} position={[p[0] + (r() - 0.5) * 0.02, p[1] + i * 0.0035, p[2] + (r() - 0.5) * 0.02]} rotation={[-Math.PI / 2, 0, (r() - 0.5) * 0.3]}><planeGeometry args={[0.2, 0.26]} /></mesh>);
  }
  if (u > 0) {
    const y = p[1] + full * 0.0035 + 0.12 * 4 * u * (1 - u);
    kids.push(<mesh key="fly" material={sheetMat(full)} position={[from[0] + (p[0] - from[0]) * u, y, from[2] + (p[2] - from[2]) * u]} rotation={[-Math.PI / 2 + 0.5 * Math.sin(Math.PI * u), 0, 0.6 * u]}><planeGeometry args={[0.2, 0.26]} /></mesh>);
  }
  return <group>{kids}</group>;
};

// ---------------------------------------------------------------- the digital alarm clock (7-segment, red)
const SEG: Record<string, string> = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
const digit = (g: CanvasRenderingContext2D, ch: string, x: number, y: number, w: number, h: number, on: string, off: string) => {
  const t = w * 0.2, hh = h / 2;
  const segs: Record<string, [number, number, number, number]> = {
    a: [x + t, y, w - 2 * t, t], g: [x + t, y + hh - t / 2, w - 2 * t, t], d: [x + t, y + h - t, w - 2 * t, t],
    f: [x, y + t * 0.6, t, hh - t * 0.8], b: [x + w - t, y + t * 0.6, t, hh - t * 0.8],
    e: [x, y + hh + t * 0.2, t, hh - t * 0.8], c: [x + w - t, y + hh + t * 0.2, t, hh - t * 0.8],
  };
  for (const k of "abcdefg") { g.fillStyle = (SEG[ch] ?? "").includes(k) ? on : off; const s = segs[k]; g.fillRect(s[0], s[1], s[2], s[3]); }
};
const alarmTex = (min: number) => canvasTex(`sl:study:alarm:${min}`, 256, 112, (g) => {
  g.fillStyle = "#120c0c"; g.fillRect(0, 0, 256, 112);
  const h24 = Math.floor(min / 60) % 24, mm = min % 60, h12 = h24 % 12 === 0 ? 12 : h24 % 12, pm = h24 >= 12;
  const s = `${h12 < 10 ? " " : ""}${h12}${mm < 10 ? "0" : ""}${mm}`;
  const on = "#ff3a2a", off = "rgba(255,58,42,0.08)";
  const xs = [14, 62, 126, 174];
  for (let i = 0; i < 4; i++) digit(g, s[i] === " " ? "" : s[i], xs[i], 16, 38, 72, on, off);
  g.fillStyle = on; g.fillRect(108, 36, 9, 9); g.fillRect(108, 66, 9, 9);
  g.font = "bold 18px Arial, Helvetica, sans-serif"; g.fillStyle = pm ? on : off; g.fillText("PM", 222, 40); g.fillStyle = pm ? off : on; g.fillText("AM", 222, 86);
}, [1, 1]);
/** a small alarm clock on the desk facing +z (turned yaw), showing `min` minutes after midnight (wraps) */
export const AlarmClock: React.FC<{ p: V3; yaw?: number; min: number }> = ({ p, yaw = 0, min }) => {
  const body = memo("sl:study:alarmBody", () => std("#2a2c33", 0.5));
  const m = Math.round(min) % 1440;
  const face = memo(`sl:study:alarmM:${m}`, () => new THREE.MeshBasicMaterial({ map: alarmTex(m), toneMapped: false }));
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      <mesh material={body} position={[0, 0.045, 0]} rotation={[-0.15, 0, 0]}><boxGeometry args={[0.2, 0.09, 0.08]} /></mesh>
      <mesh material={face} position={[0, 0.047, 0.041]} rotation={[-0.15, 0, 0]}><planeGeometry args={[0.18, 0.075]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the racing wall clock
/** like nightsKit WallClock, but the minute hand becomes a blurred disc when it spins faster than ~25 deg a frame */
export const RacingClock: React.FC<{ p: V3; min: number; speed: number; r?: number; rim?: string }> = ({ p, min, speed, r = 0.2, rim = "#f1ead8" }) => {
  const G = memo("sl:study:rc:g", () => ({ rim: new THREE.TorusGeometry(1, 0.055, 8, 40), disc: new THREE.CylinderGeometry(1, 1, 1, 40), face: new THREE.CircleGeometry(1, 40), box: new THREE.BoxGeometry(1, 1, 1), ring: new THREE.RingGeometry(0.12, 0.74, 40) }));
  const faceM = memo("sl:study:rc:face", () => new THREE.MeshStandardMaterial({ map: clockFace(), roughness: 0.6 }));
  const rimM = memo(`sl:study:rc:rim:${rim}`, () => std(rim, 0.45));
  const hand = memo("sl:study:rc:hand", () => std("#16120f", 0.5));
  const blurM = memo("sl:study:rc:blur", () => new THREE.MeshBasicMaterial({ color: "#16120f", transparent: true, opacity: 0.45, depthWrite: false }));
  const h = (min / 60) % 12, a = (h / 12) * Math.PI * 2, b = ((min % 60) / 60) * Math.PI * 2;
  const fast = speed * 6 > 25;
  return (
    <group position={p} scale={r}>
      <mesh geometry={G.disc} material={rimM} rotation={[Math.PI / 2, 0, 0]} scale={[1.02, 0.1, 1.02]} />
      <mesh geometry={G.face} material={faceM} position={[0, 0, 0.056]} />
      <mesh geometry={G.rim} material={rimM} position={[0, 0, 0.05]} />
      <mesh geometry={G.box} material={hand} position={[Math.sin(a) * 0.23, Math.cos(a) * 0.23, 0.075]} rotation={[0, 0, -a]} scale={[0.075, 0.5, 0.025]} />
      {fast
        ? <mesh geometry={G.ring} material={blurM} position={[0, 0, 0.09]} />
        : <mesh geometry={G.box} material={hand} position={[Math.sin(b) * 0.36, Math.cos(b) * 0.36, 0.1]} rotation={[0, 0, -b]} scale={[0.05, 0.76, 0.025]} />}
      <mesh geometry={G.disc} material={hand} position={[0, 0, 0.11]} rotation={[Math.PI / 2, 0, 0]} scale={[0.07, 0.05, 0.07]} />
    </group>
  );
};

// ---------------------------------------------------------------- dawn in the bedroom window
const dawnTex = () => canvasTex("sl:study:dawn", 256, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#7fa6d8"); gr.addColorStop(0.5, "#f2b8a0"); gr.addColorStop(0.78, "#ffd08a"); gr.addColorStop(1, "#ffe9b8");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const s = g.createRadialGradient(150, 236, 4, 150, 236, 90); s.addColorStop(0, "rgba(255,248,220,1)"); s.addColorStop(1, "rgba(255,230,170,0)");
  g.fillStyle = s; g.fillRect(0, 120, 256, 136);
  g.fillStyle = "#4a3a4a"; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(20 + i * 46, 250, 30 + (i % 3) * 8, 0, Math.PI * 2); g.fill(); }
}, [1, 1]);
/** a dawn sky filling the bedroom window (k 0..1 = night -> dawn) */
export const DawnWindow: React.FC<{ k: number }> = ({ k }) => {
  const m = memo("sl:study:dawnM", () => new THREE.MeshBasicMaterial({ map: dawnTex(), transparent: true, fog: false, depthWrite: false }));
  if (k <= 0) return null;
  m.opacity = Math.min(1, k);
  const W = BEDR_INFO.win;
  return <mesh material={m} position={[(W.a[0] + W.a[1]) / 2, (W.y[0] + W.y[1]) / 2, BEDR_INFO.z0 - 0.12]}><planeGeometry args={[W.a[1] - W.a[0] - 0.04, W.y[1] - W.y[0] - 0.04]} /></mesh>;
};
