// What If 20 "Copy Yourself" (agent R): the math class (c3), the police car with an honest cabin and an open rear door in an evening street (c4), the night ride (c5). Metres, y up, floor 0.
//   <MathRoom/> <MathLight target size?/>   desks SEATS20 (number one = SEATS20[0], everybody faces +z), the green board on the back wall z = -5.7, windows on the left wall
//   <WantedPhoto matrix/>                   the officer's big photo: the hero in a black domino mask, with the pillowcase (0.44 x 0.56 m, +z = the picture)
//   <PoliceCar20 f door? glow? front?/>     car space of world/say/home CAR16 (nose +z); the REAR RIGHT door (-x side) opens by `door` degrees; glow = the dome lamp, front={false} leaves the front seats out
//   <Dusk20/>                               the evening street round the car (the kerb side is +z)
//   <CityRide f/>                           lights and houses that drift past the windows, car space
//   <PeakedCap m/> <CopBits s a/>           the officer's cap in his hands; his badge and radio without the visor on the head
import React from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { LookRig } from "../../engine/rig";
import { YouSpec, youMats } from "../../cast/You";
import { faceTexture } from "../../cast/face";
import { facets, lathe, rbox as tbox } from "../../cast/toon";
import { memo, rng } from "../util";
import { add, box, canvasTex, cyl, glow, mergeAll, Parts, plane, rbox, std, V3, wallWithHoles } from "../ten/motelKit";
import { Backdrop, Inst, setInst, setInstColor } from "../usb/kitB";
import { Act, placed } from "../death/actB";
import { PartsB } from "../death/kitB";
import { StaticParts } from "../sleep/nightsKit";
import { CAR16, HOME_QA } from "../say/home";
import { FloorGlow, glowTex, Halo } from "../unrob/bank";
import { mtx, Toon } from "../vault/props";

const HP = Math.PI / 2, TAU = Math.PI * 2;
const M = <T extends THREE.Material>(k: string, make: () => T): T => memo(`cp20pm:${k}`, make);
const G = <T extends THREE.BufferGeometry>(k: string, make: () => T): T => memo(`cp20pg:${k}`, make);

// ================================================================ the math class
export const ROOM20 = { x0: -3.1, x1: 3.1, z0: -5.7, z1: 3.4, h: 3 };
const DT = 0.72, SH = 0.42;
export const DESK20 = { top: DT, seat: SH };
/** where the pupils sit [x, z]: 0 = number one; the officer stands in the aisle at COP_AT */
export const SEATS20: [number, number][] = [[-0.1, -0.2], [-0.78, -0.7], [0.64, -0.8], [-1.16, -1.85], [-0.44, -1.88], [0.26, -1.85], [1.5, -1.9], [-1.5, -2.85], [-0.8, -2.9], [-0.1, -2.85], [1.5, -2.9], [-1.85, -3.85], [-1.12, -3.9], [-0.4, -3.85], [0.34, -3.9], [1.08, -3.85], [1.8, -3.9], [-1.5, -4.75], [-0.76, -4.8], [0.0, -4.75], [0.74, -4.8], [1.46, -4.75]];
export const COP_AT: V3 = [0.84, 0, -2.5];
const put = (P: Parts, k: string, g: THREE.BufferGeometry, m: THREE.Matrix4) => { g.applyMatrix4(m); add(P, k, g); };
const tube = (P: Parts, k: string, r: number, a: V3, b: V3, m: THREE.Matrix4) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...(A.add(B).multiplyScalar(0.5).toArray() as V3)); put(P, k, g, m); };
const deskChair = (P: Parts, x: number, z: number, j: number, i: number) => {
  const m = mtx([x, 0, z + 0.46], [0, j, 0]), c = mtx([x, 0, z - 0.02], [0, -j, 0]), Q: Parts = {};
  rbox(Q, "deskTop", [0, DT - 0.015, 0], [0.62, 0.03, 0.44], 0.012); box(Q, "tray", [-0.27, 0.27], [DT - 0.14, DT - 0.127], [-0.17, 0.17]); box(Q, "tray", [-0.27, 0.27], [DT - 0.14, DT - 0.022], [0.16, 0.172]);
  for (const s of [-1, 1]) { for (const q of [-0.17, 0.17]) tube(Q, "steel", 0.0125, [s * 0.27, 0.004, q * 1.1], [s * 0.27, DT - 0.026, q], mtx([0, 0, 0])); tube(Q, "steel", 0.0125, [s * 0.27, 0.2, -0.18], [s * 0.27, 0.2, 0.18], mtx([0, 0, 0])); }
  if (i % 3 !== 1) { rbox(Q, `book${i % 4}`, [0.16 - (i % 2) * 0.34, DT + 0.014, 0.05], [0.17, 0.026, 0.23], 0.004, 0.2 * ((i % 5) - 2)); } rbox(Q, "paper", [i % 2 ? 0.1 : -0.06, DT + 0.004, -0.02], [0.2, 0.004, 0.27], 0.001, 0.12 * ((i % 3) - 1));
  for (const [k, gs] of Object.entries(Q)) for (const g of gs) put(P, k, g, m);
  const R: Parts = {}, ck = i % 2 ? "chairA" : "chairB"; rbox(R, ck, [0, SH - 0.01, 0], [0.4, 0.024, 0.38], 0.011); rbox(R, ck, [0, SH + 0.33, -0.215], [0.38, 0.22, 0.02], 0.009); for (const s of [-1, 1]) { tube(R, "steel", 0.0115, [s * 0.17, 0.004, 0.17], [s * 0.17, SH - 0.02, 0.15], mtx([0, 0, 0])); tube(R, "steel", 0.0115, [s * 0.17, 0.004, -0.2], [s * 0.17, SH + 0.4, -0.232], mtx([0, 0, 0])); }
  for (const [k, gs] of Object.entries(R)) for (const g of gs) put(P, k, g, c);
};
const CH = "'Comic Sans MS','Segoe Print','Patrick Hand',cursive";
const boardTex = () => canvasTex("cp20board", 2048, 800, (g) => {
  const r = rng(12); g.fillStyle = "#1f5a48"; g.fillRect(0, 0, 2048, 800); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(220,240,228,${0.015 + 0.025 * r()})`; g.beginPath(); g.ellipse(r() * 2048, r() * 800, 80 + r() * 260, 20 + r() * 70, r() * 0.6, 0, 7); g.fill(); }
  g.textBaseline = "middle"; const w = (t: string, x: number, y: number, s: number, c = "#fbfff6") => { g.font = `bold ${s}px ${CH}`; g.fillStyle = c; g.fillText(t, x, y); };
  w("2 + 2 = 4", 90, 175, 190); w("7 × 8 = 56", 90, 440, 180, "#ffe98a"); w("12 ÷ 3 = 4", 90, 680, 150); w("9 − 5 = 4", 1190, 175, 150); w("6 × 6 = 36", 1190, 400, 140, "#ffc0cf");
  g.strokeStyle = "#fbfff6"; g.lineWidth = 11; g.lineJoin = "round"; g.beginPath(); g.moveTo(1300, 740); g.lineTo(1500, 540); g.lineTo(1700, 740); g.closePath(); g.stroke(); g.beginPath(); g.arc(1850, 640, 92, 0, 7); g.stroke();
});
const roomWall = () => canvasTex("cp20cwall", 256, 1024, (g) => { const y = (m: number) => 1024 - (m / ROOM20.h) * 1024; g.fillStyle = "#9fc0d8"; g.fillRect(0, 0, 256, 1024); g.fillStyle = "#c98f5c"; g.fillRect(0, y(0.95), 256, 1024); g.fillStyle = "#a8703f"; for (let i = 0; i < 4; i++) g.fillRect(i * 64, y(0.95), 4, 1024); g.fillStyle = "#f6efdf"; g.fillRect(0, y(1.01), 256, y(0.95) - y(1.01)); }, [1, 1 / ROOM20.h]);
const roomFloor = () => canvasTex("cp20cfloor", 512, 512, (g) => { const r = rng(6); for (let i = 0; i < 8; i++) { const v = r() * 18; g.fillStyle = `rgb(${150 + v},${104 + v},${70 + v})`; g.fillRect(0, i * 64, 512, 64); g.fillStyle = "rgba(60,30,14,.55)"; g.fillRect(0, i * 64, 512, 3); g.fillRect(((i * 197) % 512), i * 64, 3, 64); for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(80,42,20,${0.05 + 0.07 * r()})`; g.fillRect(r() * 400, i * 64 + r() * 60, 60 + r() * 200, 1 + r() * 2); } } }, [1 / 1.3, 1 / 1.3]);
const poster = (k: string, bg: string, big: string, col: string) => canvasTex(`cp20post${k}`, 384, 512, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 384, 512); g.strokeStyle = "#fffaf0"; g.lineWidth = 16; g.strokeRect(8, 8, 368, 496); g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 250px Arial, sans-serif"; g.fillText(big, 192, 262); });
const roomParts = (): Parts => {
  const P: Parts = {}, { x0, x1, z0, z1, h } = ROOM20;
  box(P, "floor", [x0, x1], [-0.06, 0], [z0, z1]); box(P, "ceil", [x0, x1], [h, h + 0.05], [z0, z1]); box(P, "wall", [x0, x1], [0, h], [z0 - 0.12, z0]); box(P, "wall", [x1, x1 + 0.12], [0, h], [z0 - 0.12, z1]);
  const wins = [-4.6, -2.85, -1.1, 0.65, 2.4].map((z) => ({ a: [z - 0.6, z + 0.6] as [number, number], y: [0.95, 2.55] as [number, number] })); wallWithHoles(P, "wallS", "x", [x0 - 0.12, x0], [z0 - 0.12, z1], h, wins);
  for (const w of wins) { box(P, "frame", [x0 - 0.09, x0 - 0.04], [0.95, 2.55], [(w.a[0] + w.a[1]) / 2 - 0.03, (w.a[0] + w.a[1]) / 2 + 0.03]); box(P, "frame", [x0 - 0.092, x0 - 0.038], [1.95, 2.0], w.a); box(P, "frame", [x0 - 0.02, x0 + 0.12], [0.915, 0.945], [w.a[0] - 0.05, w.a[1] + 0.05]); }
  box(P, "frame", [x0, x1], [0, 0.1], [z0, z0 + 0.022]);
  // the board with a wooden frame, a chalk rail, chalks and an eraser; posters; the clock is separate
  const bx = -0.35, bw = 2.9, by = [1.22, 2.36]; for (const [a, b, c, d] of [[-bw / 2 - 0.05, bw / 2 + 0.05, by[0] - 0.05, by[0]], [-bw / 2 - 0.05, bw / 2 + 0.05, by[1], by[1] + 0.05], [-bw / 2 - 0.05, -bw / 2, by[0], by[1]], [bw / 2, bw / 2 + 0.05, by[0], by[1]]]) box(P, "oak", [bx + a, bx + b], [c, d], [z0 + 0.005, z0 + 0.05]);
  plane(P, "board", [bx, (by[0] + by[1]) / 2, z0 + 0.03], bw, by[1] - by[0]); box(P, "oak", [bx - 1.2, bx + 1.2], [by[0] - 0.075, by[0] - 0.052], [z0 + 0.04, z0 + 0.13]);
  plane(P, "postA", [1.62, 2.0, z0 + 0.012], 0.48, 0.64); plane(P, "postB", [2.25, 2.0, z0 + 0.012], 0.48, 0.64); plane(P, "postC", [-2.4, 2.0, z0 + 0.012], 0.48, 0.64);
  for (const x of [-1.5, 1.5]) for (const z of [-4.2, -1.8, 0.8]) { box(P, "frame", [x - 0.16, x + 0.16], [h - 0.09, h + 0.01], [z - 0.62, z + 0.62]); box(P, "tubeL", [x - 0.11, x + 0.11], [h - 0.097, h - 0.088], [z - 0.58, z + 0.58]); }
  SEATS20.forEach(([x, z], i) => deskChair(P, x, z, i ? (((i * 7) % 5) - 2) * 0.03 : 0, i));
  return P;
};
const roomMats = (): Record<string, THREE.Material> => memo("cp20:rmats", () => ({
  floor: std("#ffffff", 0.5, 0, { map: roomFloor() }), ceil: std("#e9e6dc", 0.95), wall: std("#ffffff", 0.92, 0, { map: roomWall() }), wallS: std("#9fc0d8", 0.92), frame: std("#f6efdf", 0.6), oak: std("#a8703f", 0.6), board: std("#ffffff", 0.85, 0, { map: boardTex() }), tubeL: glow("#fff6df", 2.6),
  postA: std("#ffffff", 0.8, 0, { map: poster("A", "#e0762f", "+", "#fffaf0") }), postB: std("#ffffff", 0.8, 0, { map: poster("B", "#7a4fa8", "×", "#ffe04a") }), postC: std("#ffffff", 0.8, 0, { map: poster("C", "#2f8a83", "π", "#fffaf0") }),
  deskTop: std("#e3bf8c", 0.5), tray: std("#6f7a88", 0.55, 0.3), steel: std("#8d97a3", 0.35, 0.6), chairA: std("#3f6fa8", 0.5), chairB: std("#3f8f6a", 0.5), paper: std("#fffdf4", 0.9), book0: std("#c8433a", 0.7), book1: std("#2f7f9a", 0.7), book2: std("#7a4fa8", 0.7), book3: std("#3f8f4a", 0.7),
}));
export const MathRoom: React.FC = () => <StaticParts id="cp20class" build={roomParts} mats={roomMats()} noCast={["floor", "ceil", "wall", "board", "tubeL", "postA", "postB", "postC"]} noRecv={["tubeL"]} />;
/** late morning: the sun comes through the left windows */
export const MathLight: React.FC<{ target: V3; size?: number }> = ({ target, size = 3.6 }) => (<>
  <LookRig look="interior" background={false} sunWorld={[-1, 0.78, 0.85]} target={target} shadowSize={size} keyColor="#ffe9c4" keyI={3.1} sky="#dfeaf6" ground="#a07a5c" fillI={0.72} /><Backdrop color="#cfe6f6" /><HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.38} />
  <pointLight position={[-2.5, 1.9, -1.4]} color="#e8f2ff" intensity={2.4} distance={5.5} decay={1.4} /><pointLight position={[0.6, 2.7, -3.6]} color="#fff2da" intensity={2.6} distance={6} decay={1.4} />
</>);

// ---------------------------------------------------------------- the photo
export const PHOTO = { w: 0.44, h: 0.56 };
const photoTex = (skin: string, hair: string, top: string) => canvasTex("cp20photo", 704, 896, (g) => {
  g.fillStyle = "#fffdf6"; g.fillRect(0, 0, 704, 896); g.save(); g.beginPath(); g.rect(34, 34, 636, 828); g.clip(); g.fillStyle = "#4b9aa0"; g.fillRect(0, 0, 704, 896); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#58a9ae" : "#4b9aa0"; g.fillRect(i * 80, 0, 80, 896); }
  const ink = "#2b1a14"; g.lineJoin = "round"; g.strokeStyle = ink; g.lineWidth = 13;
  // shoulders, neck, ears, the head block
  g.fillStyle = top; g.beginPath(); g.moveTo(60, 930); g.bezierCurveTo(76, 720, 190, 686, 280, 676); g.lineTo(424, 676); g.bezierCurveTo(516, 686, 628, 720, 644, 930); g.closePath(); g.fill(); g.stroke(); g.fillStyle = skin; g.beginPath(); g.roundRect(290, 600, 124, 98, 26); g.fill(); g.stroke();
  for (const x of [116, 588]) { g.beginPath(); g.ellipse(x, 420, 38, 56, 0, 0, 7); g.fill(); g.stroke(); }
  g.beginPath(); g.roundRect(122, 130, 460, 506, 150); g.fill(); g.stroke(); g.save(); g.clip(); const f = faceTexture("laugh", 0, skin, 1024, 0, { whites: true, mask: "#17151a" }).image as HTMLCanvasElement; g.drawImage(f, 352 - 279, 383 - 279, 558, 558);
  g.restore(); g.fillStyle = hair; g.beginPath(); g.moveTo(112, 330); g.bezierCurveTo(86, 150, 200, 92, 352, 92); g.bezierCurveTo(510, 92, 620, 150, 592, 330); g.lineTo(560, 252); g.lineTo(500, 296); g.lineTo(438, 240); g.lineTo(372, 292); g.lineTo(306, 238); g.lineTo(240, 292); g.lineTo(160, 250); g.closePath(); g.fill(); g.stroke(); g.restore();
});
export const WantedPhoto: React.FC<{ matrix: THREE.Matrix4; s: YouSpec }> = ({ matrix, s }) => (<group matrixAutoUpdate={false} matrix={matrix}>
  <mesh position={[0, 0, -0.006]} geometry={G("phB", () => new THREE.BoxGeometry(PHOTO.w + 0.012, PHOTO.h + 0.012, 0.01))} material={M("phB", () => std("#3a2a22", 0.8))} castShadow layers={NOINK} />
  <mesh position={[0, 0, 0.003]} geometry={G("phF", () => new THREE.PlaneGeometry(PHOTO.w, PHOTO.h))} material={M("phF", () => new THREE.MeshStandardMaterial({ map: photoTex(s.skin, s.hair, s.hoodie), roughness: 0.6, emissive: new THREE.Color("#ffffff"), emissiveMap: photoTex(s.skin, s.hair, s.hoodie), emissiveIntensity: 0.28 }))} layers={NOINK} />
</group>);

// ================================================================ the police car
const Rq: [number, number][] = (() => { const o: [number, number][] = [[-1.16, 0.9], [-1.16, 0.754]]; for (let i = 0; i <= 10; i++) { const a0 = Math.atan2(0.454, 0.12), a1 = Math.atan2(0.06, 0.466), a = a0 + ((a1 - a0) * i) / 10; o.push([-1.28 + 0.47 * Math.cos(a), 0.3 + 0.47 * Math.sin(a)]); } o.push([-0.13, 0.36], [-0.13, 0.9]); return o; })();
const slab = (pts: [number, number][], w: number, xc: number, bt = 0.004) => { const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * bt, bevelEnabled: true, bevelSize: 0, bevelThickness: bt, bevelSegments: 1, curveSegments: 12 }); g.translate(0, 0, -(w - 2 * bt) / 2); g.rotateY(-HP); g.translate(xc, 0, 0); return g; };
const bar3 = (P: Parts, k: string, a: V3, b: V3, w: number, h: number) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), z = B.clone().sub(A), L = z.length(); z.normalize(); const x = new THREE.Vector3(1, 0, 0).addScaledVector(z, -z.x).normalize(), y = z.clone().cross(x), g = new THREE.BoxGeometry(w, h, L); g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(A.add(B).multiplyScalar(0.5))); add(P, k, g); };
const HX = -CAR16.W / 2 + 0.03, HZ = -0.135;
const bodyParts = (front: boolean) => (): Parts => {
  const P = HOME_QA.carParts(), hw = CAR16.W / 2, [ar, af] = CAR16.axles, s = -1;
  const low: [number, number][] = [[-2.06, 0.3], [-2.1, 0.46], [-2.1, 0.76], [-2.02, 0.87], [-1.42, 0.9], ...Rq, [1.1, 0.9], [1.86, 0.82], [2.06, 0.72], [2.1, 0.5], [2.05, 0.3]], sh = new THREE.Shape(); low.forEach(([z, y], i) => (i ? sh.lineTo(z, y) : sh.moveTo(z, y))); for (const a of [af, ar]) { sh.lineTo(a + 0.42, 0.3); sh.absarc(a, 0.3, 0.42, 0, Math.PI, false); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 14 }); g.translate(0, 0, -0.04); g.rotateY(-HP); g.translate(s * (hw - 0.07), 0, 0);
  const keep = (k: string, drop: number[]) => { P[k] = P[k].filter((_, i) => !drop.includes(i)); };
  P.paint[0] = g.toNonIndexed(); for (const a of Object.keys(P.paint[0].attributes)) if (!["position", "normal", "uv"].includes(a)) P.paint[0].deleteAttribute(a);
  // the right side comes first in every list: its inner panel, belt line, handle and rear pane make room for the doorway
  keep("card", [0]); box(P, "card", [-0.745, -0.715], [0.24, 0.93], [-0.12, 0.98]); keep("tan", [1]); keep("trimC", [0]); rbox(P, "trimC", [-0.785, 0.958, 0.47], [0.12, 0.03, 1.16], 0.012); keep("dark", [3]); keep("chrome", [1]); keep("glass", [1]);
  if (!front) { const far = (q: THREE.BufferGeometry) => { q.computeBoundingBox(); const b = q.boundingBox!; return !(b.min.z > -0.5 && b.max.z < 0.32 && b.min.y > 0.28 && b.max.x - b.min.x < 0.56 && Math.abs(b.min.x + b.max.x) / 2 < 0.45 && Math.abs(b.min.x + b.max.x) / 2 > 0.3); }; for (const k of ["tan", "tanD", "chrome"]) P[k] = P[k].filter(far); }
  // white doors with a gold star, a light bar, the seat belts of the back seat
  const door = (q: number) => { add(P, "white2", slab([[-0.085, 0.36], [-0.085, 0.885], [1.0, 0.885], [0.98, 0.72], [0.82, 0.55], [0.81, 0.36]], 0.012, q * (hw + 0.006))); if (q > 0) add(P, "white2", slab(Rq.map(([z, y]) => [z * 0.985 - 0.012, y === 0.9 ? 0.885 : y] as [number, number]), 0.012, q * (hw + 0.006))); }; door(1); door(-1);
  for (const q of [-1, 1]) { const st = new THREE.PlaneGeometry(0.44, 0.44); st.rotateY(q * HP); st.translate(q * (hw + 0.018), 0.645, 0.19); add(P, "star", st); }
  rbox(P, "dark", [0, 1.585, -0.22], [1.12, 0.05, 0.24], 0.015); rbox(P, "chrome", [0, 1.655, -0.22], [0.1, 0.1, 0.2], 0.015);
  return P;
};
const starTex = () => canvasTex("cp20star", 512, 512, (g) => { g.clearRect(0, 0, 512, 512); g.fillStyle = "#22345c"; g.beginPath(); g.arc(256, 190, 170, 0, 7); g.fill(); g.fillStyle = "#f2c63c"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - HP, r = i % 2 ? 62 : 148; g.lineTo(256 + r * Math.cos(a), 194 + r * Math.sin(a)); } g.fill(); g.fillStyle = "#17233f"; g.font = "900 122px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("POLICE", 256, 440, 490); });
const lens = (c: string, k: number) => { const q = Math.round(k * 10); return M(`lens${c}${q}`, () => std(c, 0.25, 0, { emissive: new THREE.Color(c), emissiveIntensity: 0.25 + 0.34 * q })); };
const carM = (): Record<string, THREE.Material> => memo("cp20:carM", () => ({
  paint: std("#24386a", 0.34, 0.15, { envMapIntensity: 1.6 }), white2: std("#eceae2", 0.35, 0.05, { envMapIntensity: 1.3 }), star: std("#ffffff", 0.45, 0, { map: starTex(), transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), dark: std("#17181b", 0.75), trimC: std("#2b2c33", 0.7), card: std("#4d5566", 0.75), tan: std("#5a6478", 0.62), tanD: std("#485164", 0.7), lining: std("#c9ccd2", 0.95), chrome: std("#cdd2d4", 0.25, 0.55, { envMapIntensity: 2 }),
  glass: std("#a9c0cb", 0.05, 0, { transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.3 }), lens: std("#f2efe2", 0.15, 0, { emissive: new THREE.Color("#ffeec6"), emissiveIntensity: 3 }), tail: std("#8e1a16", 0.25, 0, { emissive: new THREE.Color("#ff2418"), emissiveIntensity: 2.4 }), amber: std("#c8801e", 0.25), mirror: std("#7f95a6", 0.08, 0.5), dial: std("#f1ead6", 0.5, 0, { emissive: new THREE.Color("#ffe6b0"), emissiveIntensity: 0.8 }), needle: std("#d8432c", 0.5), woodC: std("#2b2c33", 0.5), plate: std("#e4e2d6", 0.55), tyre: std("#222224", 0.9, 0, { side: THREE.DoubleSide }), rim: std("#9aa2ac", 0.35, 0.5), white: std("#d8dade", 0.6), dome: glow("#ffe9bd", 3.2),
}));
/** the same car with tinted panes (seen from outside) */
const carT = () => memo("cp20:carT", () => ({ ...carM(), glass: std("#38507e", 0.08, 0, { transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2 }) }));
const leafParts = (): Parts => {
  // hinge space: the origin = the hinge at the front edge of the doorway, z runs back along the shut door
  const P: Parts = {}, S = Rq.map(([z, y]) => [(z - HZ) * 0.985 - 0.006, y] as [number, number]), hw = CAR16.W / 2, o = -hw - HX;
  add(P, "white2", slab(S, 0.05, o + 0.026, 0.006)); add(P, "card", slab(S.map(([z, y]) => [z * 0.95 - 0.02, 0.4 + (y - 0.36) * 0.92] as [number, number]), 0.02, o + 0.062)); rbox(P, "tan", [o + 0.1, 0.68, -0.52], [0.06, 0.06, 0.5], 0.025); rbox(P, "chrome", [o + 0.082, 0.79, -0.25], [0.03, 0.025, 0.12], 0.01); rbox(P, "chrome", [o - 0.012, 0.8, -0.86], [0.035, 0.03, 0.17], 0.012);
  // the window frame leans in like the side of the car
  const B = (z: number): V3 => [o + 0.075, 0.91, z], R = (z: number): V3 => [o + 0.2, 1.46, z]; bar3(P, "paint", B(-0.03), R(-0.04), 0.035, 0.05); bar3(P, "paint", B(-1.0), R(-0.74), 0.035, 0.05); bar3(P, "paint", R(-0.02), R(-0.76), 0.035, 0.045); bar3(P, "trimC", B(-0.01), B(-1.03), 0.075, 0.03);
  const g = new THREE.BufferGeometry(), a = B(-0.05), b = B(-0.99), c = R(-0.74), d = R(-0.05); g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); g.computeVertexNormals(); add(P, "glass", g); return P;
};
/** soft sweeps of the roof lamps, 0..1 (red, blue): a slow sine, never a strobe */
export const sweep20 = (f: number): [number, number] => { const s = Math.sin((TAU * f) / 40); return [0.5 + 0.5 * s, 0.5 - 0.5 * s]; };
export const PoliceCar20: React.FC<{ f: number; door?: number; glow?: number; front?: boolean; bar?: boolean; tint?: boolean; lightI?: number }> = ({ f, door = 0, glow: gl = 0, front = true, bar = true, tint = false, lightI = 1 }) => {
  const mats = tint ? carT() : carM();
  const [rd, bl] = sweep20(f), L = G("lensG", () => tbox(0.46, 0.13, 0.22, 0.02));
  return (<>
    <PartsB id={`cp20car${front ? 1 : 0}`} build={bodyParts(front)} mats={mats} noCast={["glass", "amber", "lens", "tail", "mirror", "needle", "dial", "star"]} noShadow={["glass"]} />
    <group position={[HX, 0, HZ]} rotation={[0, (door * Math.PI) / 180, 0]}><PartsB id="cp20leaf" build={leafParts} mats={mats} noCast={["glass"]} noShadow={["glass"]} /></group>
    {bar ? <><mesh position={[0.29, 1.655, -0.22]} geometry={L} material={lens("#ff2c30", rd)} layers={NOINK} /><mesh position={[-0.29, 1.655, -0.22]} geometry={L} material={lens("#2f62ff", bl)} layers={NOINK} /><pointLight position={[0.4, 1.95, -0.22]} color="#ff3434" intensity={6 * rd * lightI} distance={9} decay={1.4} /><pointLight position={[-0.4, 1.95, -0.22]} color="#3a68ff" intensity={8 * bl * lightI} distance={9} decay={1.4} /></> : null}
    {gl > 0 ? <><mesh position={[0, 1.468, -0.55]} geometry={G("domeG", () => new THREE.BoxGeometry(0.2, 0.016, 0.1))} material={carM().dome} layers={NOINK} /><pointLight position={[0, 1.32, -0.6]} color="#ffdca0" intensity={1.5 * gl} distance={2.6} decay={1.2} /></> : null}
  </>);
};

// ================================================================ the evening street
const facade = (k: number) => canvasTex(`cp20fac${k}`, 512, 768, (g) => { const r = rng(k * 31 + 7), base = ["#6a4a52", "#4d566e", "#7a6250", "#5a4a68"][k % 4]; g.fillStyle = base; g.fillRect(0, 0, 512, 768); g.fillStyle = "rgba(0,0,0,.14)"; for (let y = 0; y < 768; y += 16) g.fillRect(0, y, 512, 2); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = 38 + i * 120, y = 44 + j * 180, on = r() < 0.55; g.fillStyle = "#e6dccb"; g.fillRect(x - 8, y - 8, 92, 126); g.fillStyle = on ? ["#ffd58a", "#ffc766", "#ffe5b0"][Math.floor(r() * 3)] : "#1f2a4a"; g.fillRect(x, y, 76, 110); g.fillStyle = "#e6dccb"; g.fillRect(x + 35, y, 6, 110); g.fillRect(x, y + 50, 76, 6); if (on && r() < 0.5) { g.fillStyle = "rgba(190,80,60,.5)"; g.fillRect(x, y, 22, 110); g.fillRect(x + 54, y, 22, 110); } } });
const asphalt = () => canvasTex("cp20asph", 512, 512, (g) => { const r = rng(4); g.fillStyle = "#4a4c58"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 6000; i++) { const v = r() * 60; g.fillStyle = `rgba(${60 + v},${62 + v},${76 + v},.35)`; g.fillRect(r() * 512, r() * 512, 3, 3); } }, [0.5, 0.5]);
const paving = () => canvasTex("cp20pave", 512, 512, (g) => { const r = rng(9); g.fillStyle = "#4e4a52"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 4; i++) { const v = r() * 18; g.fillStyle = `rgb(${134 + v},${126 + v},${124 + v})`; g.fillRect((i % 2) * 256 + 4, Math.floor(i / 2) * 256 + 4, 248, 248); } for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(60,50,60,${0.1 * r()})`; g.fillRect(r() * 512, r() * 512, 4, 4); } }, [1 / 1.3, 1 / 1.3]);
/** world of c4: the car stands askew at the kerb (nose to +x and a little to the camera), its right side to the pavement; the pavement top is y = 0, the road y = -0.13 */
export const CAR20 = { at: [0.24, -0.13, -1.5] as V3, yaw: Math.PI / 3 };
const duskParts = (): Parts => {
  const P: Parts = {}; box(P, "pave", [-9, 9], [-0.2, 0], [-0.62, 6]); rbox(P, "kerb", [0, -0.07, -0.68], [18, 0.16, 0.16], 0.02); box(P, "road", [-16, 16], [-0.2, -0.13], [-8.2, -0.7]); rbox(P, "kerb", [0, -0.07, -8.2], [32, 0.16, 0.16], 0.02); box(P, "pave", [-16, 16], [-0.2, -0.002], [-12, -8.2]);
  for (let i = 0; i < 6; i++) box(P, "line", [-7.4 + i * 2.7, -6.1 + i * 2.7], [-0.13, -0.126], [-5.05, -4.93]);
  for (let i = 0; i < 5; i++) { const x = -9.6 + i * 4.8; box(P, `f${i % 4}`, [x - 2.36, x + 2.36], [0, 6.8 + (i % 3) * 0.7], [-16, -11.6]); box(P, "kerb", [x - 2.39, x + 2.39], [6.8 + (i % 3) * 0.7, 7.05 + (i % 3) * 0.7], [-16, -11.45]); for (let q = 0; q < 3; q++) box(P, "kerb", [x + 1.05, x + 2.35], [0, 0.03 + 0.0 * q], [-11.6, -11.3 + q * 0.28]); rbox(P, "door", [x + 1.75, 1.0, -11.58], [0.95, 2.0, 0.08], 0.02); }
  for (const x of [-3.1, 2.2, 7]) { cyl(P, "post", [x, 0, -8.7], 0.09, 0.05, 3.9, 14); cyl(P, "post", [x, 3.9, -8.7], 0.16, 0.05, 0.12, 16); const b = new THREE.SphereGeometry(0.2, 20, 14); b.translate(x, 4.18, -8.7); add(P, "lamp", b); }
  return P;
};
const duskM = (): Record<string, THREE.Material> => memo("cp20:dusk", () => ({ pave: std("#ffffff", 0.85, 0, { map: paving() }), road: std("#ffffff", 0.7, 0, { map: asphalt() }), kerb: std("#a39a98", 0.85), line: std("#d8cfae", 0.8), door: std("#2f4a52", 0.6), post: std("#1d2430", 0.5, 0.4), lamp: glow("#ffd793", 3.6), ...Object.fromEntries([0, 1, 2, 3].map((k) => { const t = facade(k).clone(); t.repeat.set(1 / 4.72, 1 / 7.2); t.needsUpdate = true; return [`f${k}`, std("#ffffff", 0.9, 0, { map: t, emissive: new THREE.Color("#ffffff"), emissiveMap: t, emissiveIntensity: 0.5 })]; })) }));
const skyTex = () => canvasTex("cp20sky", 64, 512, (g) => { const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, "#1f2c62"); q.addColorStop(0.45, "#5a5a9c"); q.addColorStop(0.75, "#d98a86"); q.addColorStop(1, "#ffc188"); g.fillStyle = q; g.fillRect(0, 0, 64, 512); });
export const Dusk20: React.FC<{ target: V3; size?: number }> = ({ target, size = 2.2 }) => (<>
  <StaticParts id="cp20dusk" build={duskParts} mats={duskM()} noCast={["pave", "road", "lamp", "line"]} noRecv={["lamp"]} />
  <mesh position={[0, 8, -24]} material={M("sky", () => new THREE.MeshBasicMaterial({ map: skyTex(), fog: false }))}><planeGeometry args={[60, 22]} /></mesh>
  {[-3.1, 2.2, 7].map((x) => <React.Fragment key={x}><Halo p={[x, 4.18, -8.6]} s={2.2} c="#ffc477" k={0.55} /><FloorGlow p={[x, 0.01, -8.9]} sx={4.5} sz={3.4} c="#ffb765" k={0.35} /></React.Fragment>)}
  <LookRig look="sunset" background={false} sunWorld={[-0.75, 0.72, 0.85]} target={target} shadowSize={size} keyColor="#ffc892" keyI={2.35} sky="#8f9ad8" ground="#5d4a58" fillI={0.62} /><Backdrop color="#3a3f74" fog={["#6d6293", 16, 60]} /><HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.3} />
  <pointLight position={[1.5, 2.3, -3.4]} color="#ff9e6a" intensity={5} distance={6} decay={1.4} />
</>);

// ================================================================ the night ride: what passes outside, car space (the car drives to +z, the world runs to -z)
export const CityRide: React.FC<{ f: number; v?: number }> = ({ f, v = 0.075 }) => {
  const L = 48, wrap = (z: number) => ((((z - v * f) % L) + L) % L) - L + 10, disc = M("bokeh", () => new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  const H = memo("cp20:ride", () => { const r = rng(77); return Array.from({ length: 26 }, (_, i) => ({ s: i % 2 ? 1 : -1, z: Math.floor(i / 2) * 3.7, x: 9.5 + r() * 3, h: 4 + r() * 6, k: Math.floor(r() * 4) })); });
  const B = memo("cp20:rideB", () => { const r = rng(5); return Array.from({ length: 190 }, (_, i) => ({ s: i % 2 ? 1 : -1, z: r() * 48, x: 3.6 + r() * 5, y: 0.7 + r() * 2.6, k: 0.2 + r() * 0.4, c: ["#ffb14a", "#ffd58a", "#ff5a4a", "#53d0ff", "#ff6fae", "#7de08a"][Math.floor(r() * 6)] })); });
  return (<>
    {H.map((o, i) => <mesh key={i} position={[o.s * (o.x + 2), o.h / 2 - 0.4, wrap(o.z)]} rotation={[0, -o.s * HP, 0]} scale={[3.5, o.h, 1]} geometry={G("unit", () => new THREE.PlaneGeometry(1, 1))} material={M(`rideF${o.k}`, () => new THREE.MeshBasicMaterial({ map: facade(o.k), color: "#9aa0d8", fog: false }))} layers={NOINK} />)}
    <Inst geo={G("unit", () => new THREE.PlaneGeometry(1, 1))} mat={disc} count={190} fill={(im) => B.forEach((o, i) => { setInst(im, i, [o.s * o.x, o.y, wrap(o.z)], [0, Math.atan2(-o.s * o.x, -wrap(o.z)), 0], o.k * 2); setInstColor(im, i, o.c, 2.6); })} />
    <mesh position={[0, -0.3, 0]} rotation={[-HP, 0, 0]} material={M("rideR", () => new THREE.MeshBasicMaterial({ color: "#141a30" }))}><planeGeometry args={[30, 60]} /></mesh>
    <mesh position={[0, 7, -40]} rotation={[0, 0, 0]} material={M("rideS", () => new THREE.MeshBasicMaterial({ color: "#182350", fog: false }))}><planeGeometry args={[90, 30]} /></mesh>
  </>);
};

/** the cage behind the front seats, car space, z = -0.3: a steel mesh over x < 0.0, an open hatch over the right seat, a beam with POLICE on top (letters to +z) */
const cageParts = (): Parts => {
  const P: Parts = {}, z = -0.3, x0 = -0.7, x1 = -0.125, y0 = 0.62, y1 = 1.33, st = 0.05;
  for (let c = x0 - (y1 - y0); c < x1; c += st) for (const d of [1, -1]) { const at = (u: number): V3 => [d > 0 ? c + u : c + (y1 - y0) - u, y0 + u, z + d * 0.0035]; const a = d > 0 ? Math.max(0, x0 - c) : Math.max(0, c + (y1 - y0) - x1), b = d > 0 ? Math.min(y1 - y0, x1 - c) : Math.min(y1 - y0, c + (y1 - y0) - x0); if (b - a > 0.03) bar3(P, "wire", at(a), at(b), 0.0055, 0.0055); }
  rbox(P, "post", [x1 + 0.012, 0.965, z], [0.026, 0.8, 0.03], 0.008); rbox(P, "post", [0, 1.35, z], [1.36, 0.08, 0.03], 0.01); rbox(P, "post", [0, 0.6, z], [1.42, 0.05, 0.03], 0.01); plane(P, "sign", [-0.015, 1.35, z + 0.0185], 0.29, 0.048); return P;
};
const signTex = () => canvasTex("cp20sign", 1024, 168, (g) => { g.fillStyle = "#1c2c56"; g.fillRect(0, 0, 1024, 168); g.fillStyle = "#fdf7ea"; g.font = "900 138px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("P O L I C E", 512, 92); });
export const Cage20: React.FC = () => <PartsB id="cp20cage" build={cageParts} mats={memo("cp20:cageM", () => ({ wire: std("#aab4c6", 0.4, 0.3), post: std("#2c3a62", 0.45, 0.2), sign: std("#ffffff", 0.6, 0, { map: signTex(), emissive: new THREE.Color("#ffffff"), emissiveMap: signTex(), emissiveIntensity: 0.35 }) }))} noCast={["wire", "sign", "post"]} />;
/** a sweet half out of its paper: origin = the twisted end the fingers hold, the sweet looks along +y */
export const HalfSweet: React.FC<{ matrix: THREE.Matrix4; c?: string; paper?: string }> = ({ matrix, c = "#ff3f5f", paper = "#ffd23a" }) => {
  const cone = G("hsC", () => { const n = 14, v: number[] = [], P = (i: number, k: number): V3 => { const a = (i / n) * TAU, r = [0.005, 0.021, 0.036 + (i % 2) * 0.006][k]; return [Math.cos(a) * r, [0.004, 0.026, 0.044 - (i % 2) * 0.012][k], Math.sin(a) * r]; }; for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) v.push(...P(i, k), ...P(i + 1, k), ...P(i + 1, k + 1), ...P(i, k), ...P(i + 1, k + 1), ...P(i, k + 1)); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; });
  return (<group matrixAutoUpdate={false} matrix={matrix}><mesh geometry={cone} material={M(`hsp${paper}`, () => std(paper, 0.4, 0, { side: THREE.DoubleSide, emissive: new THREE.Color(paper), emissiveIntensity: 0.4 }))} castShadow /><mesh position={[0, 0.036, 0]} geometry={G("hsB", () => new THREE.SphereGeometry(0.0235, 28, 20))} material={M(`hsb${c}`, () => std(c, 0.15, 0, { envMapIntensity: 1.6 }))} castShadow /></group>);
};

// ================================================================ the officer's things
/** a peaked cap: origin = the middle of the band's bottom, y up through the crown, +z = the visor */
export const PeakedCap: React.FC<{ m: THREE.Matrix4 }> = ({ m }) => {
  const at = (p: V3, r: V3 = [0, 0, 0]) => m.clone().multiply(mtx(p, r)), star = facets("cp20:capStar", Array.from({ length: 20 }, (_, i) => { const a = (Math.floor(i / 2) / 10) * TAU, r = Math.floor(i / 2) % 2 ? 0.02 : 0.039; return [Math.sin(a) * r, Math.cos(a) * r, i % 2 ? 0.007 : 0] as V3; }));
  return (<><Toon geo={lathe("cp20:capC", [[0, 0.052], [0.1, 0.05], [0.128, 0.05], [0.163, 0.082], [0.162, 0.1], [0.12, 0.118], [0, 0.124]], 1, 1.05, 40, 0.01, 81, 2)} color="#27375e" matrix={m} seed={81} /><Toon geo={lathe("cp20:capB", [[0.126, 0], [0.133, 0.002], [0.134, 0.055], [0.126, 0.058]], 1, 1.05, 40, 0, 82, 2)} color="#131c36" matrix={m} hull={0.6} seed={82} /><Toon geo={tbox(0.235, 0.014, 0.12, 0.007, 0.04, 35)} color="#0f1526" matrix={at([0, 0.006, 0.17], [0.32, 0, 0])} seed={83} /><Toon geo={star} color="#f2c63c" matrix={at([0, 0.066, 0.158], [-0.35, 0, 0])} hull={0.55} seed={84} /></>);
};
export const CopBits: React.FC<{ s: YouSpec; a: Act }> = ({ s, a }) => {
  const m = youMats(placed(s, a)).spine, on = (p: V3, r: V3 = [0, 0, 0]) => m.clone().multiply(mtx(p, r)), star = facets("cp20:badge", Array.from({ length: 20 }, (_, i) => { const a1 = (Math.floor(i / 2) / 10) * TAU, r = Math.floor(i / 2) % 2 ? 0.017 : 0.034; return [Math.sin(a1) * r, Math.cos(a1) * r, i % 2 ? 0.007 : 0] as V3; }));
  return (<><Toon geo={star} color="#f2c63c" matrix={on([0.1, 0.2, 0.138], [-0.08, 0.3, 0])} hull={0.5} seed={85} /><Toon geo={tbox(0.05, 0.09, 0.034, 0.008)} color="#1a1f2e" matrix={on([-0.14, 0.24, 0.115], [0, -0.35, 0.1])} hull={0.7} seed={86} /></>);
};
void mergeAll;
