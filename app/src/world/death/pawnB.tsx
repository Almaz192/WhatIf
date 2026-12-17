// What If 10 "Faked Death" (agent B): THE PAWN SHOP (s9b): a long glass jewellery counter (x [-2.2, 1.8], z [-0.35, 0.35], top 0.98), the customer side at +z, the
// pawnbroker's side at -z; behind: guitars on the wall, a row of wall clocks, shelves of TVs / cameras / tools, an OPEN sign, a cash register, fluorescent
// tubes. Frame: metres, floor y = 0; the shop x [-3, 3], z [-1.8, 3.4], ceiling 2.8; the left wall x = -3 is the backdrop of the side-on camera (at +x).
//   <PawnShop f />   static shop    <GoldWatch matrix />   a gold wrist watch lying (face up) with its strap loop; origin at the middle of the case
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { usePBR, HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { memo, rng } from "../util";
import { SANS, useTownFonts } from "../ten/townKit";
import { Parts, V3, PartsB, box, cyl, rbox, plane, std, canvasTex } from "./kitB";

export const COUNTER = { x0: -2.2, x1: 1.8, z0: -0.35, z1: 0.35, top: 0.98 };
const clockTex = (key: string, h: number, m: number) => canvasTex(`deathB:clock:${key}`, 128, 128, (g) => {
  g.fillStyle = "#e8e2d0"; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = "#3a2a1a"; g.lineWidth = 6; g.stroke();
  g.strokeStyle = "#2a2018"; g.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50); g.lineTo(64 + Math.sin(a) * 56, 64 - Math.cos(a) * 56); g.stroke(); }
  g.lineCap = "round"; g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin((h / 12) * 6.283 + (m / 60) * 0.52) * 32, 64 - Math.cos((h / 12) * 6.283 + (m / 60) * 0.52) * 32); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin((m / 60) * 6.283) * 46, 64 - Math.cos((m / 60) * 6.283) * 46); g.stroke();
});
const signTex = (text: string, bg: string, fg: string, w: number, h: number) => canvasTex(`deathB:sign:${text}`, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
  g.fillStyle = fg; g.font = `900 ${Math.floor(h * 0.5)}px ${SANS}, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 4);
});
const velvetTex = () => canvasTex("deathB:velvet", 64, 64, (g) => { g.fillStyle = "#3a1a2c"; g.fillRect(0, 0, 64, 64); const r = rng(8); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${0.04 * r()})`; g.fillRect(r() * 64, r() * 64, 2, 2); } });
const guitar = (P: Parts, x: number, y: number, z: number, tilt: number, body: string) => {
  // a guitar hung on the left wall (the wall plane is x = const): two stacked discs (axis along x), a neck and a head; tilt = lean in the wall plane
  const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0)), new THREE.Vector3(1, 1, 1));
  const put = (k: string, geo: THREE.BufferGeometry, dy: number) => { geo.translate(0, dy, 0); geo.applyMatrix4(M); (P[k] ??= []).push(stripUV(geo)); };
  put(body, new THREE.CylinderGeometry(0.17, 0.17, 0.08, 20).rotateZ(Math.PI / 2), 0);
  put(body, new THREE.CylinderGeometry(0.13, 0.13, 0.08, 18).rotateZ(Math.PI / 2), 0.22);
  put("neckwood", new THREE.BoxGeometry(0.045, 0.36, 0.04), 0.42);
  put("neckwood", new THREE.BoxGeometry(0.05, 0.12, 0.06), 0.68);
};
const stripUV = (g: THREE.BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(a)) n.deleteAttribute(a); return n; };

function buildPawn(): Parts {
  const P: Parts = {};
  const C = COUNTER;
  box(P, "floor", [-3, 3], [-0.1, 0], [-1.8, 3.4], 1);
  box(P, "ceil", [-3, 3], [2.8, 2.9], [-1.8, 3.4], 1);
  box(P, "wall", [-3.15, -3], [0, 2.8], [-1.8, 3.4], 1); box(P, "wall", [3, 3.15], [0, 2.8], [-1.8, 3.4], 1); box(P, "wall", [-3, 3], [0, 2.8], [-1.95, -1.8], 1); box(P, "wall", [-3, 3], [0, 2.8], [3.4, 3.55], 1);
  // the counter: a wooden base, a glass top and glass front / back / end panels, a lit shelf of velvet with watches and rings, a cash register at the far end
  box(P, "wood", [C.x0, C.x1], [0, 0.34], [C.z0, C.z1], 1);
  for (const z of [C.z0 - 0.03, C.z1]) box(P, "wood", [C.x0 - 0.03, C.x1 + 0.03], [C.top - 0.03, C.top], [z, z + 0.03], 1);
  for (const x of [C.x0 - 0.03, C.x1]) box(P, "wood", [x, x + 0.03], [C.top - 0.03, C.top], [C.z0, C.z1], 1);
  for (const x of [C.x0, C.x1 - 0.04]) box(P, "chrome", [x, x + 0.04], [0.34, C.top - 0.03], [C.z0, C.z1], 1);
  for (const z of [C.z0, C.z1 - 0.025]) box(P, "chrome", [C.x0, C.x1], [0.34, 0.37], [z, z + 0.025], 1);
  box(P, "velvet", [C.x0 + 0.04, C.x1 - 0.04], [0.37, 0.4], [C.z0 + 0.03, C.z1 - 0.03], 1);
  const r = rng(3);
  for (let i = 0; i < 26; i++) {
    const x = C.x0 + 0.2 + i * 0.145, z = i % 2 ? -0.1 : 0.12;
    if (i % 3) { cyl(P, "gold", [x, 0.4, z], 0.034, 0.034, 0.012, 16); cyl(P, "dial", [x, 0.412, z], 0.026, 0.026, 0.004, 16); rbox(P, "strap", [x, 0.4 + 0.004, z + 0.05], [0.022, 0.006, 0.07], 0.002); rbox(P, "strap", [x, 0.4 + 0.004, z - 0.05], [0.022, 0.006, 0.07], 0.002); }
    else { cyl(P, "gold", [x, 0.4, z], 0.02, 0.02, 0.006, 14); cyl(P, "gem", [x, 0.406, z], 0.008, 0.001, 0.012, 8); }
  }
  // the register and a note-pad on the counter, a small sign stand
  rbox(P, "register", [-1.7, C.top + 0.12, 0.0], [0.42, 0.24, 0.4], 0.02); box(P, "regkeys", [-1.85, -1.55], [C.top + 0.2, C.top + 0.22], [-0.1, 0.12], 1);
  
  // the shop behind: shelves on the left wall and the back wall with TVs, cameras, tools, boxes
  for (const wall of ["L", "B"] as const) {
    for (let k = 0; k < 3; k++) {
      const y = 0.5 + k * 0.65;
      if (wall === "L") { if (k < 2) box(P, "shelf", [-3, -2.62], [y, y + 0.04], [-1.8, 2.2], 1); }
      else { box(P, "shelf", [-3, 3], [y, y + 0.04], [-1.8, -1.45], 1); }
    }
  }
  const items = ["tv", "cam", "tool", "box1", "box2", "radio", "box3"];
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < (k < 2 ? 10 : 0); i++) {
      const z = -1.6 + i * 0.37, w = 0.2 + r() * 0.12, h = 0.16 + r() * 0.2, key = items[Math.floor(r() * items.length)];
      rbox(P, key, [-2.8, 0.54 + k * 0.65 + h / 2, z], [0.26, h, w], 0.01, r() * 0.3);
    }
    for (let i = 0; i < 14; i++) { const x = -2.7 + i * 0.4, w = 0.2 + r() * 0.12, h = 0.16 + r() * 0.2, key = items[Math.floor(r() * items.length)]; rbox(P, key, [x, 0.54 + k * 0.65 + h / 2, -1.62], [w, h, 0.22], 0.01, r() * 0.3); }
  }
  // guitars hung on the left wall above the shelves (x = -3)
  guitar(P, -2.94, 1.9, 0.5, 0.08, "gtr1"); guitar(P, -2.94, 1.9, 1.2, -0.06, "gtr2"); guitar(P, -2.94, 1.9, 1.9, 0.1, "gtr3");
  return P;
}
export const PawnShop: React.FC<{ f: number }> = ({ f }) => {
  useTownFonts();
  const floor = usePBR({ albedo: "world/tex/concrete_floor_02/diff.jpg", normal: "world/tex/concrete_floor_02/nor.jpg", repeat: [0.35, 0.35], roughnessValue: 0.8, color: "#9a9072" });
  const wall = usePBR({ albedo: "last/home/tex/painted_plaster_wall/color.jpg", normal: "last/home/tex/painted_plaster_wall/normal_gl.jpg", repeat: [0.4, 0.4], roughnessValue: 0.95, normalScale: 0.5, color: "#b8a888" });
  const M = useMemo(() => memo("deathB:pawn:mats", () => ({
    ceil: std("#a8a090", 1), wood: std("#4a2e1c", 0.55), chrome: std("#c8ccd2", 0.2, 1), velvet: new THREE.MeshStandardMaterial({ map: velvetTex(), roughness: 1 }),
    gold: std("#e8c05a", 0.2, 0.95), dial: std("#1c1a18", 0.4), strap: std("#5a3a20", 0.7), gem: std("#cfe8ff", 0.1, 0.3), register: std("#6a6e72", 0.5, 0.4), regkeys: std("#d0d4d8", 0.5), bell: std("#c8a040", 0.3, 0.9), pad: std("#f0ead8", 0.9),
    shelf: std("#5a4a38", 0.8), tv: std("#26282c", 0.4), cam: std("#44484c", 0.4, 0.4), tool: std("#c8541e", 0.6), box1: std("#b89a6a", 0.9), box2: std("#7a6a50", 0.9), radio: std("#8a3a2a", 0.7), box3: std("#6a7a8a", 0.8),
    gtr1: std("#b8742a", 0.4), gtr2: std("#8a1c1c", 0.4), gtr3: std("#d8c898", 0.4), neckwood: std("#3a2616", 0.6),
    glass: new THREE.MeshStandardMaterial({ color: "#cfe8f0", roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.1, depthWrite: false }),
    clockA: new THREE.MeshBasicMaterial({ map: clockTex("a", 10, 10) }), clockB: new THREE.MeshBasicMaterial({ map: clockTex("b", 3, 40) }), clockC: new THREE.MeshBasicMaterial({ map: clockTex("c", 7, 25) }), clockD: new THREE.MeshBasicMaterial({ map: clockTex("d", 12, 5) }),
    open: new THREE.MeshBasicMaterial({ map: signTex("OPEN", "#14080c", "#ff4a6a", 256, 128), color: new THREE.Color(1.6, 1.6, 1.6) }),
    gold2: new THREE.MeshBasicMaterial({ map: signTex("WE BUY GOLD", "#2a1a08", "#ffd24a", 512, 128), color: new THREE.Color(1.5, 1.5, 1.5) }),
    tube: new THREE.MeshBasicMaterial({ color: new THREE.Color("#e8f4d8").multiplyScalar(2.2) }),
  }) as Record<string, THREE.Material>), []);
  if (!floor || !wall) return null;
  const mats: Record<string, THREE.Material> = { ...M, floor, wall, default: M.shelf };
  const C = COUNTER;
  return (
    <group>
      <PartsB id="pawn" build={buildPawn} mats={mats} noShadow={["gem"]} />
      {/* glass: top, front, back, end */}
      <mesh material={M.glass} position={[(C.x0 + C.x1) / 2, (0.4 + C.top) / 2, C.z1 - 0.012]} layers={NOINK}><boxGeometry args={[C.x1 - C.x0, C.top - 0.4, 0.012]} /></mesh>
      <mesh material={M.glass} position={[(C.x0 + C.x1) / 2, (0.4 + C.top) / 2, C.z0 + 0.012]} layers={NOINK}><boxGeometry args={[C.x1 - C.x0, C.top - 0.4, 0.012]} /></mesh>
      <mesh material={M.glass} position={[C.x1 - 0.012, (0.4 + C.top) / 2, 0]} layers={NOINK}><boxGeometry args={[0.012, C.top - 0.4, C.z1 - C.z0]} /></mesh>
      <mesh material={M.glass} position={[(C.x0 + C.x1) / 2, C.top - 0.036, 0]} layers={NOINK}><boxGeometry args={[C.x1 - C.x0, 0.012, C.z1 - C.z0]} /></mesh>
      {/* wall clocks (left wall, above the shelves) and signs */}
      {([["clockA", -2.98, 2.55, -1.5], ["clockB", -2.98, 2.5, -0.8], ["clockC", -2.98, 2.55, -0.1], ["clockD", -2.98, 2.5, 2.6]] as [string, number, number, number][]).map(([k, x, y, z]) => (
        <mesh key={k} material={M[k]} position={[x + 0.003, y, z]} rotation={[0, Math.PI / 2, 0]} layers={NOINK}><circleGeometry args={[0.2, 24]} /></mesh>
      ))}
      <mesh material={M.open} position={[-1.6, 2.35, -1.78]} layers={NOINK}><planeGeometry args={[0.7, 0.35]} /></mesh>
      <mesh material={M.gold2} position={[0.4, 2.3, -1.78]} layers={NOINK}><planeGeometry args={[1.5, 0.375]} /></mesh>
      {/* fluorescent tubes and their light */}
      {[-1.4, 0.4, 2.0].map((x, i) => <React.Fragment key={i}>
        <mesh material={M.tube} position={[x, 2.76, 0.5]} layers={NOINK}><boxGeometry args={[0.1, 0.04, 2.4]} /></mesh>
        <pointLight position={[x, 2.5, 0.5]} color="#f4ffd8" intensity={5.5} distance={6} decay={1.4} />
      </React.Fragment>)}
      <pointLight position={[0, 0.55, 0]} color="#ffe2a8" intensity={2.2} distance={3} decay={1.5} />
      {/* a ceiling dome camera */}
      <mesh position={[1.9, 2.72, 1.6]} layers={NOINK}><sphereGeometry args={[0.1, 12, 8, 0, 6.283, 0, 1.6]} /><meshStandardMaterial color="#14161a" roughness={0.3} /></mesh>
      <LookRig look="interior" background={false} sunWorld={[0.9, 0.35, 0.3]} target={[0, 1.2, 0]} shadowSize={4} keyColor="#ffe6bc" keyI={0.9} sky="#6a6a58" ground="#3a3024" fillI={0.7} />
      <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.25} />
    </group>
  );
};
export const GoldWatch: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => (
  <group matrixAutoUpdate={false} matrix={matrix}>
    <mesh castShadow layers={NOINK}><cylinderGeometry args={[0.032, 0.032, 0.012, 24]} /><meshStandardMaterial color="#e8c05a" roughness={0.2} metalness={0.95} emissive="#6a4a10" emissiveIntensity={0.35} /></mesh>
    <mesh position={[0, 0.0066, 0]} layers={NOINK}><cylinderGeometry args={[0.025, 0.025, 0.002, 24]} /><meshStandardMaterial color="#f4e8c0" roughness={0.4} /></mesh>
    {[[0, -0.008, 0.0034, 0.018, 0], [0.0055, -0.003, 0.0034, 0.014, -1.1]].map(([x, z, w, l, r], i) => <mesh key={i} position={[x, 0.0082, z]} rotation={[0, r, 0]} layers={NOINK}><boxGeometry args={[w, 0.0006, l]} /><meshBasicMaterial color="#1a1a22" /></mesh>)}
    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => <mesh key={`t${i}`} position={[0.0208 * Math.sin(i * Math.PI / 6), 0.008, -0.0208 * Math.cos(i * Math.PI / 6)]} rotation={[0, -i * Math.PI / 6, 0]} layers={NOINK}><boxGeometry args={[0.0022, 0.0005, i % 3 ? 0.004 : 0.007]} /><meshBasicMaterial color="#5a3a10" /></mesh>)}
    {[-1, 1].map((sd) => [0.036, 0.052, 0.068, 0.084].map((z) => <mesh key={`${sd}${z}`} position={[0, 0.0044, sd * z]} layers={NOINK}><boxGeometry args={[0.0245, 0.0006, 0.0018]} /><meshBasicMaterial color="#7a5414" /></mesh>))}
    <mesh position={[0, 0, 0.06]} layers={NOINK}><boxGeometry args={[0.024, 0.008, 0.07]} /><meshStandardMaterial color="#e0b850" roughness={0.25} metalness={0.9} /></mesh>
    <mesh position={[0, 0, -0.06]} layers={NOINK}><boxGeometry args={[0.024, 0.008, 0.07]} /><meshStandardMaterial color="#e0b850" roughness={0.25} metalness={0.9} /></mesh>
  </group>
);
void plane;
