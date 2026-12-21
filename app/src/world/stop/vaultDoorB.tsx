// What If 15 "Stop Time" (agent B): the vault he imagines in shot 8: a wall of steel plates with one gigantic closed round door (the look of world/usb/vaultD.tsx: stepped rims, bolts,
// a spoked wheel, warm brass), 6 m across, standing on the floor. Metres, y up; the door's face looks to +z; its middle DOOR.c.
import React from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { rng, V3 } from "../usb/kitB";
import { Parts, PartsB, box, canvasTex, cyl, glow, rbox, std } from "../death/kitB";
export const DOOR = { c: [0, 3.25, 0] as V3, R: 3.0, wheel: [0.62, 1.36, 0.62] as V3, wr: 0.5 };
const TAU = Math.PI * 2;
const turned = (pts: [number, number][], seg = 96) => { const gs: THREE.BufferGeometry[] = []; for (let i = 0; i < pts.length - 1; i++) { const g = new THREE.LatheGeometry([new THREE.Vector2(Math.max(1e-4, pts[i][0]), pts[i][1]), new THREE.Vector2(Math.max(1e-4, pts[i + 1][0]), pts[i + 1][1])], seg); g.rotateX(Math.PI / 2); gs.push(g.toNonIndexed()); } return gs; };
const steelT = () => canvasTex("v15steel", 1024, 1024, (g) => { g.fillStyle = "#c2ccd6"; g.fillRect(0, 0, 1024, 1024); const r = rng(6); for (let i = 0; i < 1400; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,.07)" : "rgba(50,70,96,.07)"; g.fillRect(0, r() * 1024, 1024, 1 + r() * 3); } }, [0.5, 0.5]);
const build = (): Parts => {
  const P: Parts = {}, [cx, cy] = DOOR.c, R = DOOR.R, put = (k: string, gs: THREE.BufferGeometry[]) => gs.forEach((g) => { g.translate(cx, cy, 0); (P[k] ??= []).push(g); });
  box(P, "floor", [-12, 12], [-0.1, 0], [-1, 14]);
  // the wall around: big plates with gaps and rivets
  box(P, "kick", [-10, 10], [0, 10], [-0.75, -0.55]);
  for (let i = -5; i < 5; i++) for (let j = 0; j < 5; j++) { const x = i * 2 + 1, y = j * 2 + 1; rbox(P, (i + j) % 2 ? "plate" : "plate2", [x, y, -0.5], [1.96, 1.96, 0.3], 0.05); for (const a of [-0.84, 0.84]) for (const b of [-0.84, 0.84]) cyl(P, "bolt", [x + a, y + b, -0.36], 0.05, 0.04, 0.05, 14, [Math.PI / 2, 0, 0]); }
  put("frame", turned([[R + 0.62, -0.4], [R + 0.62, -0.05], [R + 0.5, 0.06], [R + 0.12, 0.06], [R + 0.06, -0.02], [R + 0.06, -0.4]]));
  put("steel", turned([[R, -0.3], [R, 0.1], [R - 0.12, 0.2], [R - 0.5, 0.2]])); put("dark", turned([[R - 0.5, 0.2], [R - 0.54, 0.13], [R - 0.66, 0.13], [R - 0.7, 0.24]])); put("steel2", turned([[R - 0.7, 0.24], [R - 1.45, 0.24]])); put("brass", turned([[R - 1.45, 0.24], [R - 1.47, 0.31], [R - 1.6, 0.31], [R - 1.62, 0.24]])); put("steel", turned([[R - 1.62, 0.24], [0.62, 0.24], [0.6, 0.38], [0.001, 0.38]]));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + 0.13; cyl(P, "bolt", [cx + Math.cos(a) * (R - 0.3), cy + Math.sin(a) * (R - 0.3), 0.19], 0.085, 0.07, 0.07, 18, [Math.PI / 2, 0, 0]); }
  for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; cyl(P, "brass", [cx + Math.cos(a) * (R + 0.32), cy + Math.sin(a) * (R + 0.32), 0.05], 0.1, 0.085, 0.06, 18, [Math.PI / 2, 0, 0]); }
  // eight locking bars that run from the hub to the rim
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU, g = new THREE.BoxGeometry(1.5, 0.17, 0.09), h = new THREE.BoxGeometry(0.3, 0.3, 0.13); for (const [q, d, k] of [[g, 1.45, "steel2"], [h, 2.05, "brass"]] as [THREE.BufferGeometry, number, string][]) { q.translate(d, 0, 0.285); q.rotateZ(a); q.translate(cx, cy, 0); (P[k] ??= []).push(q.toNonIndexed()); } }
  // hinges on the left, the seat of the wheel
  for (const y of [1.8, 4.7]) { rbox(P, "steel2", [cx - R - 0.35, y, 0.22], [1.5, 0.55, 0.3], 0.06); cyl(P, "brass", [cx - R - 1.0, y - 0.45, 0.24], 0.17, 0.17, 0.9, 24); }
  const [wx, wy] = DOOR.wheel; cyl(P, "dark", [wx, wy, 0.2], 0.3, 0.26, 0.12, 40, [Math.PI / 2, 0, 0]); cyl(P, "steel2", [wx, wy, 0.3], 0.085, 0.085, 0.34, 24, [Math.PI / 2, 0, 0]);
  // lamps left and right, a striped safety line on the floor
  for (const x of [-4.6, 4.6]) { cyl(P, "kick", [x, 3.2, -0.3], 0.12, 0.12, 0.25, 18, [Math.PI / 2, 0, 0]); cyl(P, "lamp", [x, 3.02, 0.0], 0.13, 0.17, 0.36, 20); }
  for (let i = 0; i < 18; i++) box(P, i % 2 ? "yellow" : "kick", [-9 + i, -8 + i], [-0.02, 0.006], [2.6, 2.75]);
  return P;
};
const mats = (): Record<string, THREE.Material> => memo("v15vaultM", () => ({ floor: std("#8b93a2", 0.35, 0.15), plate: std("#6f8098", 0.55, 0.3), plate2: std("#64748c", 0.55, 0.3), bolt: std("#aeb9c6", 0.35, 0.6), frame: std("#4c5a70", 0.4, 0.5), steel: new THREE.MeshStandardMaterial({ map: steelT(), color: "#dfe6ee", roughness: 0.32, metalness: 0.55 }), steel2: std("#a9b6c6", 0.3, 0.6), dark: std("#3a4456", 0.5, 0.5), brass: std("#e8b23c", 0.3, 0.6, { emissive: new THREE.Color("#6a4204"), emissiveIntensity: 0.35 }), kick: std("#272c36", 0.6, 0.3), lamp: glow("#fff0cc", 2), yellow: std("#f2bf32", 0.6) }));
/** the wheel: turn in radians */
export const Wheel: React.FC<{ turn: number }> = ({ turn }) => { const m = mats(), r = DOOR.wr; return (
  <group position={DOOR.wheel} rotation={[0, 0, turn]}>
    <mesh material={m.brass} layers={NOINK} castShadow geometry={memo("v15wheelR", () => new THREE.TorusGeometry(r, 0.036, 18, 72))} />
    {[0, 1, 2, 3, 4].map((i) => <group key={i} rotation={[0, 0, (i / 5) * TAU]}><mesh position={[r / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={m.steel2} layers={NOINK} castShadow><cylinderGeometry args={[0.022, 0.028, r, 16]} /></mesh><mesh position={[r + 0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={m.brass} layers={NOINK} castShadow><cylinderGeometry args={[0.03, 0.024, 0.14, 16]} /></mesh></group>)}
    <mesh rotation={[Math.PI / 2, 0, 0]} material={m.brass} layers={NOINK} castShadow><cylinderGeometry args={[0.1, 0.12, 0.11, 32]} /></mesh>
  </group>); };
export const VaultDoor: React.FC<{ turn: number; target: V3; size?: number }> = ({ turn, target, size = 5 }) => (<>
  <LookRig look="bank" sunWorld={[-0.45, 0.75, 0.85]} target={target} shadowSize={size} keyColor="#fff2dc" keyI={2.2} sky="#dbe6f4" ground="#6f7686" fillI={1.05} bg="#7b8aa0" fog={["#7b8aa0", 14, 40]} envI={0.6} />
  <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={0.7} rotation={40} />
  <PartsB id="v15vaultDoor" build={build} mats={mats()} noCast={["floor", "lamp", "plate", "plate2"]} noShadow={["lamp"]} /><Wheel turn={turn} />
  {[-4.6, 4.6].map((x) => <pointLight key={x} position={[x * 0.94, 3.2, 0.7]} color="#ffdf9e" intensity={9} distance={7} decay={1.8} />)}
</>);
