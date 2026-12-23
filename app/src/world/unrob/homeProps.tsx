// What If 17 "Un-rob a Bank" (home shots): the things of the story. The table layout is ONE constant (TABLE), the same in every shot.
//   <LootBag matrix carry? closed? envelope?/>  the canvas bag stuffed with fat bundles, the "GRANDMA ♥" envelope among them (its front toward the couch)
//   <TableMoney/>    the bundles and loose notes round the bag          <MoneyFan matrix/>  a hand of notes, pivot = origin, front +z
//   <HomePhone matrix ui={{ mode: "dark" | "ring", pulse }} f/>  our own phone and calling screen    <CallFrame .../> the phone round the lens (s5a)
//   <Tears m f/> tears on a head bone, <Hankie matrix/>
import React from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NOINK } from "../../engine/ink";
import { canvasTexture } from "../../engine/texcache";
import { lumpy, sblob, tubePath } from "../../cast/toon";
import { memo } from "../util";
import { rng, V3 } from "../usb/kitB";
import { canvasTex, std } from "../death/kitB";
import { SANS, useTownFonts } from "../ten/townKit";
import { BAG } from "../ten/money";
import { LootBag as Loot } from "./props";
import { BUN, cashMats } from "../vault/vaultSet";
import { Bundles, mtx, Toon } from "../vault/props";
import { faceTo } from "../midnight/kit";
import { HR } from "./homeRoom";
const HANDW = "Patrick Hand";
const M = <T extends THREE.Material>(k: string, f: () => T): T => memo(`v17hp:${k}`, f);

// ================================================================ one layout for every shot (world)
const TY = HR.table.y, DZ = 0.11;
export const TABLE = {
  bag: { p: [0.32, TY + 0.005, 0.955] as V3, yaw: -0.16 },
  phone: { p: [-0.17, TY + 0.0065, 0.855] as V3, yaw: 0.1 },
};
/** `rotY` such that the top of the thing points away from the couch (+z) and its text reads from there */
export const phoneFlat = (p: V3 = TABLE.phone.p, yaw = TABLE.phone.yaw, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI, "YXZ"))), new THREE.Vector3(s, s, s));
export const bagM = () => mtx(TABLE.bag.p, [0, TABLE.bag.yaw, 0]);

// ================================================================ the money
const S8 = 0.8, h8 = BUN.h * S8 + 0.0012;
const bun = (x: number, y: number, z: number, yaw = 0, rx = 0, rz = 0) => mtx([x, y, z], [rx, yaw, rz], S8);
/** the heap in the mouth of the open bag (bag space) */
const heap = () => memo("v17:heap", () => {
  const a: THREE.Matrix4[] = [], y = BAG.H - 0.018, r = rng(5), j = (k: number) => (r() - 0.5) * k;
  a.push(bun(0.15, y + 2 * h8 - 0.006, 0.004, 0.34, 0.05, -0.1), bun(-0.16, y + 2 * h8 - 0.004, 0.012, -0.42, -0.04, 0.12), bun(0.02, y + h8 + 0.012, 0.03, 1.2, 0.18, 0.1));
  // three stand on end, squeezed in
  a.push(bun(-0.225, y + 0.045, -0.005, 0.1, 0, 0.95), bun(0.228, y + 0.04, 0.02, -0.1, 0, -0.98));
  return a;
});
const table = () => memo("v17:table", () => {
  const a: THREE.Matrix4[] = [], pile = (x: number, z: number, n: number, yaw: number, seed: number) => { const r = rng(seed); for (let i = 0; i < n; i++) a.push(bun(x + (r() - 0.5) * 0.012, TY + 0.001 + i * h8, z + DZ + (r() - 0.5) * 0.01, yaw + (seed % 2 ? Math.PI : 0) + (r() - 0.5) * 0.22)); };
  pile(-0.3, 0.92, 5, 0.12, 1); pile(-0.1, 0.99, 4, -0.18, 2); pile(-0.33, 1.06, 3, 0.4, 3); pile(-0.36, 0.72, 3, -0.12, 4); pile(0.02, 0.645, 2, 0.25, 6); pile(0.68, 0.66, 3, -0.4, 5); pile(0.05, 1.075, 2, 0.08, 7);
  a.push(mtx([-0.62, TY + 0.0505, 1.06], [0, 0.5, 0], S8), mtx([-0.6, TY + 0.0505 + h8, 1.05], [0, 0.18, 0], S8));
  return a;
});
const NOTES: [V3, number][] = [[[0.03, TY + 0.004, 0.81], 3.6], [[-0.26, TY + 0.004, 0.575], -0.3], [[0.2, TY + 0.004, 0.6], 3.3], [[-0.19, TY + 0.0045, 1.09], 1.1], [[0.52, TY + 0.004, 0.61], 0.9]];
const NOTE = { w: 0.2, h: 0.085 };
const noteG = (seed: number, bend: number) => memo(`v17:note${seed}:${bend}`, () => { const g = new THREE.PlaneGeometry(NOTE.w, NOTE.h, 18, 6); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (NOTE.w / 2), z = p.getZ(i); p.setY(i, bend * (0.011 * x * x + 0.003 * Math.sin(x * 2.4 + z * 26 + seed))); } g.computeVertexNormals(); return g; });
const brightMats = () => memo("v17:brightNotes", () => { const C = cashMats(), t = (m: THREE.Material) => { const n = (m as THREE.MeshStandardMaterial).clone(); n.color.set("#d8ffc4"); n.emissive.set("#3f6a34"); n.emissiveIntensity = 0.28; return n; }; return { bill: t(C.bill), billBack: t(C.billBack) }; });
/** one loose note lying flat (front up, long side along x) */
export const Note: React.FC<{ position?: V3; rotation?: V3; matrix?: THREE.Matrix4; seed?: number; bend?: number; bright?: boolean }> = ({ position, rotation, matrix, seed = 1, bend = 1, bright }) => { const C = bright ? brightMats() : cashMats(), g = noteG(seed, bend), k = <><mesh geometry={g} material={C.bill} castShadow receiveShadow layers={NOINK} /><mesh geometry={g} material={C.billBack} receiveShadow layers={NOINK} /></>; return matrix ? <group matrixAutoUpdate={false} matrix={matrix}>{k}</group> : <group position={position} rotation={rotation}>{k}</group>; };
export const TableMoney: React.FC = () => (<><Bundles list={table()} />{NOTES.map(([p, y], i) => <Note key={i} position={[p[0], p[1], p[2] + DZ]} rotation={[0, y, 0]} seed={i} />)}</>);
/** a hand of notes, pivot at the origin, rising along +y, front +z; n notes over `arc` radians */
export const MoneyFan: React.FC<{ matrix: THREE.Matrix4; n?: number; arc?: number; s?: number }> = ({ matrix, n = 7, arc = 1.25, s = 1.12 }) => (
  <group matrixAutoUpdate={false} matrix={matrix}>{Array.from({ length: n }, (_, i) => { const a = (0.5 - i / (n - 1)) * arc, B = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)).scale(new THREE.Vector3(s, s, s)); return <Note key={i} matrix={new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(0, (NOTE.w / 2) * s - 0.028, i * 0.0052)).multiply(B)} seed={i % 3} bend={0.25} bright />; })}</group>
);
/** a brick of bundles to hug: origin = its middle, the long side along x */
export const Brick: React.FC<{ matrix: THREE.Matrix4; n?: number }> = ({ matrix, n = 5 }) => <Bundles list={Array.from({ length: n }, (_, i) => matrix.clone().multiply(mtx([(i % 2 ? 1 : -1) * 0.004, (i - n / 2) * (BUN.h + 0.001), 0], [0, (i % 2 ? 1 : -1) * 0.03, 0])))} />;

// ================================================================ the envelope with her savings
export const ENV = { w: 0.205, h: 0.132 };
const heart = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => { g.beginPath(); g.moveTo(x, y + s * 0.95); g.bezierCurveTo(x - s * 1.35, y + s * 0.05, x - s * 0.75, y - s * 0.95, x, y - s * 0.25); g.bezierCurveTo(x + s * 0.75, y - s * 0.95, x + s * 1.35, y + s * 0.05, x, y + s * 0.95); g.fill(); };
const envT = (back: boolean) => canvasTex(`v17env${back ? "B" : "F"}`, 1024, 660, (g) => {
  g.fillStyle = "#f8e9cf"; g.fillRect(0, 0, 1024, 660); const r = rng(3); for (let i = 0; i < 5000; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,.12)" : "rgba(150,110,60,.07)"; g.fillRect(r() * 1024, r() * 660, 3 + r() * 6, 2); }
  g.strokeStyle = "#c98aa8"; g.lineWidth = 12; g.strokeRect(20, 20, 984, 620);
  if (back) { g.fillStyle = "#efd9b6"; g.beginPath(); g.moveTo(0, 0); g.lineTo(512, 390); g.lineTo(1024, 0); g.fill(); g.strokeStyle = "rgba(140,96,50,.75)"; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(512, 390); g.lineTo(1024, 0); g.moveTo(0, 660); g.lineTo(400, 306); g.moveTo(1024, 660); g.lineTo(624, 306); g.stroke(); g.fillStyle = "#d8456a"; heart(g, 512, 372, 40); return; }
  g.save(); g.translate(500, 330); g.rotate(-0.045); g.fillStyle = "#23408f"; g.strokeStyle = "#23408f"; g.lineWidth = 9; g.lineJoin = "round"; g.font = `250px '${HANDW}', cursive`; g.textAlign = "center"; g.textBaseline = "middle"; const w = g.measureText("GRANDMA").width; g.scale(Math.min(1, 860 / w), 1); g.fillText("GRANDMA", 0, -70); g.strokeText("GRANDMA", 0, -70); g.restore();
  g.fillStyle = "#e0325c"; heart(g, 512, 478, 88); g.strokeStyle = "#23408f"; g.lineWidth = 8; g.beginPath(); g.moveTo(190, 500); g.quadraticCurveTo(290, 470, 380, 505); g.moveTo(646, 505); g.quadraticCurveTo(740, 470, 834, 492); g.stroke();
});
/** origin = the middle, the written side +z */
export const Envelope: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => (
  <group matrixAutoUpdate={false} matrix={matrix}>
    <mesh layers={NOINK} castShadow receiveShadow geometry={memo("v17:envB", () => new RoundedBoxGeometry(ENV.w, ENV.h, 0.008, 3, 0.0035))} material={M("envS", () => std("#ecd6b0", 0.9))} />
    {[1, -1].map((s) => <mesh key={s} position={[0, 0, s * 0.0086]} rotation={[0, s > 0 ? 0 : Math.PI, 0]} layers={NOINK} receiveShadow material={M(`env${s}`, () => new THREE.MeshStandardMaterial({ map: envT(s < 0), roughness: 0.92 }))}><planeGeometry args={[ENV.w - 0.006, ENV.h - 0.006]} /></mesh>)}
  </group>);
/** where the envelope stands (world): in the middle of the heap, leaning back, its front toward his eyes on the couch */
export const envM = () => { const p = new THREE.Vector3(-0.035, BAG.H + 0.082, -0.028).applyMatrix4(bagM()); return faceTo([p.x, p.y, p.z], [-0.05, 1.12, 0.26], 0.07); };
/** the bag of the robbery: the shared LootBag (world/unrob/props) with a loose top of the heap and the envelope. Open on the table (default) or zipped (`closed`, carry 1 = the handles up together) */
export const LootBag: React.FC<{ matrix?: THREE.Matrix4; closed?: boolean; carry?: number; envelope?: boolean }> = ({ matrix = bagM(), closed, carry = 0, envelope = true }) => {
  const font = useTownFonts(); if (!font) return null;
  return (<><Loot matrix={matrix} open={closed ? 0 : 1} fill={1} carry={carry} />
    {closed ? null : <><Bundles list={heap().map((m) => matrix.clone().multiply(m))} />{envelope ? <Envelope matrix={envM()} /> : null}</>}</>);
};

// ================================================================ our own phone and calling screen
export const HP = { w: 0.092, h: 0.19, d: 0.012, sw: 0.083, sh: 0.177 };
const PX = 640, PY = Math.round((PX * HP.sh) / HP.sw);
/** her little painted portrait in a circle of radius R */
const portrait = (g: CanvasRenderingContext2D, x: number, y: number, R: number) => {
  g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); g.translate(x, y); g.scale(R / 100, R / 100); g.fillStyle = "#ffd98f"; g.fillRect(-100, -100, 200, 200); g.lineJoin = g.lineCap = "round"; g.strokeStyle = "#2b1e18"; g.lineWidth = 5;
  const f = (c: string) => { g.fillStyle = c; g.fill(); g.stroke(); };
  g.beginPath(); g.ellipse(0, 128, 92, 62, 0, 0, 7); f("#b493d8"); g.beginPath(); g.moveTo(-22, 74); g.lineTo(0, 102); g.lineTo(22, 74); f("#fff3e2");
  g.beginPath(); g.ellipse(0, -74, 27, 22, 0, 0, 7); f("#efeae2"); g.beginPath(); g.ellipse(0, -10, 62, 66, 0, 0, 7); f("#efeae2"); g.beginPath(); g.ellipse(0, 10, 50, 55, 0, 0, 7); f("#f3cdb0");
  g.beginPath(); g.moveTo(-50, 0); g.quadraticCurveTo(-20, -52, 2, -34); g.quadraticCurveTo(24, -52, 50, 0); g.quadraticCurveTo(28, -62, 0, -58); g.quadraticCurveTo(-30, -62, -50, 0); f("#efeae2");
  g.strokeStyle = "#8d5aa8"; g.lineWidth = 6; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 21, 8, 16, 0, 7); g.fillStyle = "#fffaf0"; g.fill(); g.stroke(); } g.fillStyle = "#2b1e18"; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 21, 9, 5.5, 0, 7); g.fill(); }
  g.strokeStyle = "#2b1e18"; g.lineWidth = 5; g.beginPath(); g.moveTo(-3, 16); g.lineTo(5, 28); g.lineTo(-4, 29); g.stroke(); g.beginPath(); g.arc(0, 32, 19, 0.35, 2.8); g.stroke(); g.fillStyle = "rgba(226,112,79,.5)"; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 36, 32, 8, 0, 7); g.fill(); }
  g.restore();
};
const cross = (g: CanvasRenderingContext2D, x: number, y: number, s: number, w: number) => { g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(x - s, y - s); g.lineTo(x + s, y + s); g.moveTo(x + s, y - s); g.lineTo(x - s, y + s); g.stroke(); };
const drawRing = (g: CanvasRenderingContext2D, k: number) => {
  const q = g.createLinearGradient(0, 0, 0, PY); q.addColorStop(0, "#5a2f9a"); q.addColorStop(0.55, "#2f5fc4"); q.addColorStop(1, "#1b9ab0"); g.fillStyle = q; g.fillRect(0, 0, PX, PY);
  const cy = 700; for (let i = 0; i < 3; i++) { const u = (k + i / 3) % 1; g.strokeStyle = `rgba(255,236,170,${0.75 * (1 - u)})`; g.lineWidth = 12; g.beginPath(); g.arc(PX / 2, cy, 175 + 125 * u, 0, 7); g.stroke(); }
  portrait(g, PX / 2, cy, 168); g.strokeStyle = "#fff6dc"; g.lineWidth = 14; g.beginPath(); g.arc(PX / 2, cy, 172, 0, 7); g.stroke();
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 140px ${SANS}`; const w = g.measureText("GRANDMA").width; g.save(); g.translate(PX / 2, 262); g.scale(592 / w, 1.12); g.fillText("GRANDMA", 0, 0); g.restore(); g.font = `800 50px ${SANS}`; g.fillStyle = "#ffe9a6"; g.fillText("is calling", PX / 2, 378);
  for (const [x, c] of [[164, "#f0453a"], [PX - 164, "#35c46a"]] as [number, string][]) { g.fillStyle = c; g.beginPath(); g.arc(x, 1160, 88, 0, 7); g.fill(); g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 7; g.beginPath(); g.arc(x, 1160, 100, 0, 7); g.stroke(); }
  g.strokeStyle = "#ffffff"; cross(g, 164, 1160, 30, 19); g.lineWidth = 19; g.beginPath(); g.moveTo(PX - 204, 1162); g.lineTo(PX - 174, 1192); g.lineTo(PX - 122, 1128); g.stroke();
};
const drawDark = (g: CanvasRenderingContext2D) => { const q = g.createLinearGradient(0, 0, PX, PY); q.addColorStop(0, "#1b2338"); q.addColorStop(0.5, "#0c101c"); q.addColorStop(1, "#141a2a"); g.fillStyle = q; g.fillRect(0, 0, PX, PY); };
const body = () => M("phB", () => std("#23293a", 0.4, 0.35)), rim = () => M("phR", () => std("#c9a45a", 0.3, 0.75));
export type PhoneUi = { mode: "dark" | "ring"; pulse?: number; bright?: number };
export const HomePhone: React.FC<{ matrix: THREE.Matrix4; ui: PhoneUi; f: number }> = ({ matrix, ui, f }) => {
  const font = useTownFonts(), scr = React.useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffffff" }), []);
  const k = Math.round((((ui.pulse ?? 0) % 1) + 1) * 24) % 24, tex = font ? canvasTexture(ui.mode === "ring" ? `v17ring:${k}` : "v17dark", PX, PY, 1, f, (g) => (ui.mode === "ring" ? drawRing(g, k / 24) : drawDark(g))) : null;
  if (scr.map !== tex) { scr.map = tex; scr.needsUpdate = true; } scr.color.setScalar(tex ? (ui.mode === "ring" ? ui.bright ?? 1.25 : 0.9) : 0.02);
  return (<group matrixAutoUpdate={false} matrix={matrix}>
    <mesh geometry={memo("v17:phG", () => new RoundedBoxGeometry(HP.w, HP.h, HP.d, 5, 0.0055))} material={body()} layers={NOINK} castShadow receiveShadow />
    <mesh position={[0, 0, 0]} geometry={memo("v17:phRim", () => new RoundedBoxGeometry(HP.w + 0.0016, HP.h + 0.0016, HP.d * 0.42, 4, 0.0025))} material={rim()} layers={NOINK} />
    <mesh position={[0, 0, HP.d / 2 + 0.0043]} geometry={memo("v17:phS", () => { const g = new THREE.ShapeGeometry(rounded(HP.sw, HP.sh, 0.009), 12), p = g.attributes.position as THREE.BufferAttribute, u = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / HP.sw + 0.5, p.getY(i) / HP.sh + 0.5); return g; })} material={scr} layers={NOINK} />
    {/* the back: a camera island with one eye and a small sticker of a fish (his) */}
    <mesh position={[0.024, 0.066, -HP.d / 2 - 0.002]} geometry={memo("v17:phI", () => new RoundedBoxGeometry(0.03, 0.03, 0.006, 3, 0.0028))} material={rim()} layers={NOINK} /><mesh position={[0.024, 0.066, -HP.d / 2 - 0.0066]} rotation={[Math.PI / 2, 0, 0]} material={M("lens", () => std("#0c0e16", 0.1, 0.5))} layers={NOINK}><cylinderGeometry args={[0.0095, 0.0095, 0.006, 24]} /></mesh>
  </group>);
};
const rounded = (w: number, h: number, r: number) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };

// ---------------------------------------------------------------- s5a: the phone round the picture. Phone space (metres, front +z); the screen is a hole through which the camera sees her kitchen
const drawTalk = (g: CanvasRenderingContext2D, secs: number) => {
  g.clearRect(0, 0, PX, PY); const q = g.createLinearGradient(0, 0, 0, 330); q.addColorStop(0, "rgba(24,14,46,.97)"); q.addColorStop(0.62, "rgba(24,14,46,.84)"); q.addColorStop(1, "rgba(24,14,46,0)"); g.fillStyle = q; g.fillRect(0, 0, PX, 330); const b = g.createLinearGradient(0, PY - 330, 0, PY); b.addColorStop(0, "rgba(24,14,46,0)"); b.addColorStop(1, "rgba(24,14,46,.8)"); g.fillStyle = b; g.fillRect(0, PY - 330, PX, 330);
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 92px ${SANS}`; g.fillText("GRANDMA", PX / 2, 122); g.font = `800 46px ${SANS}`; g.fillStyle = "#ffe9a6"; g.fillText(`0:${String(secs).padStart(2, "0")}`, PX / 2 + 16, 208); g.fillStyle = "#ff4a3d"; g.beginPath(); g.arc(PX / 2 - 62, 207, 13, 0, 7); g.fill();
  g.fillStyle = "#f0453a"; g.beginPath(); g.arc(PX / 2, PY - 112, 72, 0, 7); g.fill(); g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 6; g.beginPath(); g.arc(PX / 2, PY - 112, 82, 0, 7); g.stroke(); g.strokeStyle = "#ffffff"; cross(g, PX / 2, PY - 112, 25, 16);
  g.fillStyle = "rgba(255,255,255,.035)"; g.beginPath(); g.moveTo(PX * 0.72, 0); g.lineTo(PX, 0); g.lineTo(PX, PY * 0.42); g.lineTo(PX * 0.18, PY); g.lineTo(-20, PY); g.fill();
};
/** his own room behind the phone, far out of focus */
const blurT = () => canvasTex("v17blur", 540, 960, (g) => {
  g.fillStyle = "#1a2340"; g.fillRect(0, 0, 540, 960); g.filter = "blur(34px)"; const e = (x: number, y: number, a: number, b: number, c: string) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  e(60, 250, 190, 230, "#8a4f24"); e(24, 210, 90, 110, "#ffbe6a"); e(520, 330, 120, 300, "#2f5ac0"); e(530, 250, 60, 90, "#7fb0ff"); e(270, 900, 420, 190, "#4a3324"); e(60, 820, 120, 90, "#5f9a58"); e(490, 860, 130, 110, "#cfc48e"); e(480, 780, 90, 40, "#7cb872"); e(40, 640, 120, 100, "#2c5a68");
  g.filter = "blur(9px)"; const r = rng(8); for (let i = 0; i < 16; i++) { g.globalAlpha = 0.4 + 0.3 * r(); e(462 + r() * 90, 130 + r() * 420, 13, 13, i % 3 ? "#ffd58a" : "#9fd0ff"); } g.globalAlpha = 1; g.filter = "none";
});
export const CallFrame: React.FC<{ matrix: THREE.Matrix4; f: number; secs: number; view: [number, number]; wall: { m: THREE.Matrix4; hole: number } }> = ({ matrix, f, secs, view, wall }) => {
  const font = useTownFonts(), ui = React.useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), []), tex = font ? canvasTexture(`v17talk:${secs}`, PX, PY, 1, f, (g) => drawTalk(g, secs)) : null;
  if (ui.map !== tex) { ui.map = tex; ui.needsUpdate = true; } ui.color.setScalar(1.3);
  const ring = memo("v17:callRing", () => { const s = rounded(HP.w, HP.h, 0.0125); s.holes.push(new THREE.Path(rounded(HP.sw, HP.sh, 0.009).getPoints(10))); const g = new THREE.ExtrudeGeometry(s, { depth: HP.d - 0.003, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0013, bevelSegments: 3, curveSegments: 14 }); g.translate(0, 0, -HP.d / 2 + 0.0015); return g; });
  return (<>
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh geometry={ring} material={M("callB", () => new THREE.MeshStandardMaterial({ color: "#2a3146", roughness: 0.34, metalness: 0.4, emissive: "#1a2136", emissiveIntensity: 0.55 }))} layers={NOINK} receiveShadow />
      {/* drawn after her kitchen and before his hands: the fingers behind the phone never show through the picture */}
      <group renderOrder={10}><mesh position={[0, 0, HP.d / 2 - 0.0055]} layers={NOINK} material={M("callHole", () => new THREE.MeshBasicMaterial({ colorWrite: false }))} geometry={memo("v17:callHoleG", () => new THREE.ShapeGeometry(rounded(HP.sw + 0.002, HP.sh + 0.002, 0.0095), 10))} /></group>
      <mesh position={[0, 0, HP.d / 2 - 0.0035]} material={ui} layers={NOINK} renderOrder={20}><planeGeometry args={[HP.sw + 0.001, HP.sh + 0.001]} /></mesh>
    </group>
    {/* his dark room behind the phone and the hands, with a hole in line with the screen */}
    <mesh matrixAutoUpdate={false} matrix={wall.m} layers={NOINK} material={M("callW", () => new THREE.MeshBasicMaterial({ map: blurT(), fog: false }))} geometry={memo("v17:callWall", () => { const W = view[0], H = view[1], q = wall.hole, s = new THREE.Shape(); s.moveTo(-W / 2, -H / 2); s.lineTo(W / 2, -H / 2); s.lineTo(W / 2, H / 2); s.lineTo(-W / 2, H / 2); s.lineTo(-W / 2, -H / 2); s.holes.push(new THREE.Path(rounded(HP.sw * q, HP.sh * q, 0.009 * q).getPoints(10))); const g = new THREE.ShapeGeometry(s, 10), p = g.attributes.position as THREE.BufferAttribute, u = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5); return g; })} />
  </>);
};
/** draws its children after everything else (see CallFrame) */
export const Late: React.FC<{ children: React.ReactNode }> = ({ children }) => <group renderOrder={20} ref={(g: THREE.Group | null) => { g?.traverse((o) => { if ((o as THREE.Group).isGroup) o.renderOrder = 20; }); }}>{children}</group>;

// ================================================================ tears, a handkerchief
const HRX = 0.165, HRY = 0.2, HRZ = 0.172, HC = 0.18;
/** a point on the front of the head shell (head bone space): x, y from the middle of the face, lifted by `up` */
export const onFace = (x: number, y: number, up = 0.004): V3 => { const n = 2.7, k = 1 - Math.abs(x / HRX) ** n - Math.abs(y / HRY) ** n, z = HRZ * Math.max(0, k) ** (1 / n); return [x, HC + y, z + up]; };
const dropG = () => memo("v17:drop", () => lumpy(new THREE.SphereGeometry(1, 20, 16), 0, 1, 0));
/** tears on both cheeks: m = the head bone, f = frame; two drops a side run down from under the glasses again and again */
export const Tears: React.FC<{ m: THREE.Matrix4; f: number; k?: number; per?: number }> = ({ m, f, k = 1, per = 34 }) => (<>{[-1, 1].flatMap((s) => [0, 1].map((i) => {
  const u = (((f + (s > 0 ? 9 : 0) + i * (per / 2)) % per) + per) % per / per, e = u * u, x = s * (0.066 + 0.03 * e), y = -0.052 - 0.115 * e, q = Math.min(1, u * 5) * Math.min(1, (1 - u) * 6), p = onFace(x, y, 0.002);
  return q < 0.05 ? null : <Toon key={`${s}${i}`} geo={dropG()} color="#a9defb" matrix={m.clone().multiply(mtx(p, [0.1, s * 0.35, 0], [0.0125 * k * q, 0.0195 * k * q, 0.008 * k * q]))} hull={0.3} gain={1.1} tint={0} seed={4 + i} shadows={false} />;
}))}{[-1, 1].map((s) => <mesh key={s} matrixAutoUpdate={false} matrix={m} layers={NOINK} renderOrder={3} material={M("streak", () => new THREE.MeshBasicMaterial({ color: "#c4e6f7" }))} geometry={memo(`v17:streak${s}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const u = i / 8, e = u * u; return new THREE.Vector3(...onFace(s * (0.066 + 0.03 * e), -0.046 - 0.1 * e, -0.003)); })), 24, 0.0062, 8, false))} />)}</>);
/** a crumpled white handkerchief with a lilac hem; origin = its middle */
export const Hankie: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => {
  const c = memo("v17:hank", () => { const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), q = 1 + 0.16 * Math.sin(a * 5 + z * 3) + 0.1 * Math.sin(a * 9 + 1); p.setXYZ(i, x * 0.05 * q, y * 0.046 * q, z * 0.026 * (1 + 0.25 * Math.sin(a * 7))); } g.computeVertexNormals(); return lumpy(g, 0.004, 22, 5); });
  return (<><Toon geo={c} color="#fffdf6" matrix={matrix} hull={0.7} seed={6} tint={0.15} gain={1.02} /><Toon geo={sblob(0.034, 0.05, 0.012, 2.2, 0.2, 7)} color="#e9dcf7" matrix={matrix.clone().multiply(mtx([-0.012, -0.05, 0.004], [0, 0, 0.35]))} hull={0.6} seed={8} tint={0.15} /></>);
};
const glowT = () => canvasTex("v17glow", 256, 256, (g) => { const q = g.createRadialGradient(128, 128, 4, 128, 128, 126); q.addColorStop(0, "rgba(170,205,255,1)"); q.addColorStop(0.35, "rgba(120,170,255,.5)"); q.addColorStop(1, "rgba(80,130,255,0)"); g.clearRect(0, 0, 256, 256); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
/** the light that the screen throws on his chest and chin: a soft additive patch behind the phone, facing the camera (+z) */
export const ScreenGlow: React.FC<{ p: V3; w?: number; h?: number; o?: number }> = ({ p, w = 0.62, h = 0.55, o = 0.5 }) => <mesh position={p} scale={[w, h, 1]} layers={NOINK} renderOrder={6} material={M(`glow${o}`, () => new THREE.MeshBasicMaterial({ map: glowT(), transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }))}><planeGeometry args={[1, 1]} /></mesh>;
/** her combed white hair: strands from the hairline over the crown to the bun (head bone space); the shared spec has a plain white shell */
export const GranHair: React.FC<{ m: THREE.Matrix4; color?: string }> = ({ m, color = "#b8ad9c" }) => (<>{[-0.8, -0.56, -0.33, -0.12, 0.1, 0.31, 0.55, 0.79].map((x, i) => <Toon key={i} geo={tubePath(`v17gran${i}`, Array.from({ length: 11 }, (_, k) => {
  const t = k / 10, a = (32 + 6 * (i % 3) + (112 - 32 - 6 * (i % 3)) * t) * (Math.PI / 180), d = [x * (1 - 0.72 * t), Math.sin(a) * Math.sqrt(1 - (x * (1 - 0.72 * t)) ** 2 * 0.8), Math.cos(a) * Math.sqrt(1 - (x * (1 - 0.72 * t)) ** 2 * 0.8)], n = 2.7, q = 1.078 / (Math.abs(d[0]) ** n + Math.abs(d[1]) ** n + Math.abs(d[2]) ** n) ** (1 / n);
  return [d[0] * q * HRX, HC + d[1] * q * HRY, d[2] * q * HRZ * (d[2] < 0 ? 1.06 : 1)] as V3;
}), 0.0026, 40)} color={color} matrix={m} hull={0} seed={i + 2} tint={0.1} shadows={false} />)}</>);
