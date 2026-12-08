// What If 04 "Ten Million" (agent C): HIS SMALL CAR WASH (shot 7), its own set at the origin (metres, y up). A single
// drive-through bay (open front toward +z), white block walls with a blue band, a roof slab and a big roof sign
// "CAR WASH" (yellow comic letters, dark-blue outline - world text in the channel's colours, no brand). Inside: a
// customer's sedan (world/last/cars.tsx) nose-in, covered in foam that builds up, two tall spinning side brushes and
// a top brush on a steel gantry, a spray bar raining water, wet concrete with a drain. To the right the pay BOOTH: a
// service window on its front, inside a counter with the open TILL (bill compartments with customers' small bills, a
// coin row), a stool with the canvas money bag, a back wall with a calendar and soap shelves, a side window onto the
// bay. Exports: <CarWash f foam blast>, <Booth>, WASH (layout), TILL (till frame + compartment points), <Till open
// stacks lift>, foam / brush helpers.
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { Car } from "../last/cars";
import { memo, rng } from "../util";
import { box, cyl, mergeParts, Parts, quad, addGeo, useTownMats, PartsMesh, signTex, FUN, SANS, cvTex, V3, P2, ss } from "./townKit";
import { BILL, billTex } from "./bank";
import { CashBag } from "./money";

export const WASH = {
  bay: { x0: -2.7, x1: 2.7, z0: -6.5, z1: 2.6, h: 4.2, open: 3.5 },
  car: [0, 0, -1.4] as V3, carYaw: Math.PI,          // nose toward the back (driving through)
  booth: { x0: 3.7, x1: 7.1, z0: -2.8, z1: 1.6, h: 2.95, win: [4.45, 6.35, 1.0, 2.05] as [number, number, number, number] },
  counterY: 1.0, counterZ: [0.75, 1.45] as P2,
  /** where he stands in the booth (behind the counter, facing the service window +z) */
  clerk: [5.4, 0, 0.6] as V3,
};
/** the bench with the open money bag at his right (bag centre, bottom) */
export const SACK = { c: [4.93, 0.64, 0.45] as V3 };
/** the till on the counter: housing toward the window, the tray slides out toward him (-z) */
export const TILL = { c: [5.4, WASH.counterY, 1.12] as V3, w: 0.44, d: 0.4, h: 0.1, slide: 0.28, comps: 5 };
/** world centre (top of the bill pile) of compartment i at drawer opening `open` (0..1) */
export const tillComp = (i: number, open: number): V3 => {
  const T = TILL, cw = (T.w - 0.04) / T.comps;
  return [T.c[0] - T.w / 2 + 0.02 + cw * (i + 0.5), T.c[1] + 0.035, T.c[2] - T.d / 2 - T.slide * open + 0.13];
};

// ---------------------------------------------------------------- static geometry
const washParts = () => memo("ten:wash:parts", () => {
  const P: Parts = {}, B = WASH.bay, t = 0.3;
  // apron and the wet floor inside / in front of the bay, a drain grate, the lane curbs
  box(P, "apron", [-26, 26], [-0.3, 0], [-24, 22], 3);
  box(P, "wet", [B.x0 + 0.05, B.x1 - 0.05], [0, 0.004], [B.z0, B.z1 + 3.2], 3);
  box(P, "metal", [-0.9, 0.9], [0.004, 0.012], [-1.6, -1.3]);
  for (const x of [B.x0 - 0.5, B.x1 + 0.5]) box(P, "curb", [x - 0.12, x + 0.12], [0, 0.14], [B.z1 + 0.3, B.z1 + 7]);
  // the bay: side walls (blue band), back pillars, roof, front fascia with the sign board on top
  for (const [a, b] of [[B.x0 - t, B.x0], [B.x1, B.x1 + t]] as P2[]) {
    box(P, "white", [a, b], [0, B.h], [B.z0, B.z1], 2);
    box(P, "trimBlue", [a - 0.012, b + 0.012], [1.05, 1.35], [B.z0, B.z1 + 0.012]);
  }
  box(P, "white", [B.x0 - t - 0.15, B.x1 + t + 0.15], [B.h, B.h + 0.3], [B.z0 - 0.15, B.z1 + 0.35], 2);
  box(P, "white", [B.x0 - t, B.x1 + t], [B.open, B.h], [B.z1 - 0.3, B.z1 + 0.02], 2);
  box(P, "white", [B.x0 - t, B.x1 + t], [B.open, B.h], [B.z0, B.z0 + 0.3], 2);
  box(P, "trimBlue", [B.x0 - t - 0.15, B.x1 + t + 0.15], [B.h + 0.3, B.h + 0.4], [B.z0 - 0.15, B.z1 + 0.35]);
  // roof sign: board on two legs
  const sy0 = B.h + 0.55, sy1 = sy0 + 1.6;
  for (const x of [-2.2, 2.2]) box(P, "metal", [x - 0.06, x + 0.06], [B.h + 0.4, sy0 + 0.2], [B.z1 - 0.2, B.z1 - 0.08]);
  box(P, "trimBlue", [-3.6, 3.6], [sy0, sy1], [B.z1 - 0.08, B.z1 + 0.04]);
  quad(P, "sign:CARWASH", [0, (sy0 + sy1) / 2, B.z1 + 0.055], 7.0, 1.5);
  quad(P, "sign:CARWASH", [0, (sy0 + sy1) / 2, B.z1 - 0.095], 7.0, 1.5, Math.PI);
  // the gantry for the brushes, the spray bar with nozzles
  for (const x of [-2.35, 2.35]) box(P, "steel", [x - 0.08, x + 0.08], [0, 2.75], [-0.62, -0.46]);
  box(P, "steel", [-2.43, 2.43], [2.67, 2.83], [-0.62, -0.46]);
  for (const x of [-2.35, 2.35]) box(P, "steel", [x - 0.06, x + 0.06], [0, 2.6], [1.55, 1.67]);
  box(P, "steel", [-2.4, 2.4], [2.52, 2.6], [1.55, 1.67]);
  for (let x = -2.0; x <= 2.01; x += 0.5) box(P, "metal", [x - 0.03, x + 0.03], [2.44, 2.52], [1.58, 1.64]);
  // a vacuum post and a bin out front, a price board on a post (numbers only)
  cyl(P, "trimBlue", [-4.6, 3.8], [0, 1.6], 0.14, 0.14, 16);
  cyl(P, "steel", [-4.6, 3.8], [1.6, 1.7], 0.18, 0.18, 16);
  cyl(P, "metal", [-4.0, 4.5], [0, 0.9], 0.28, 0.26, 16);
  box(P, "metal", [-6.0, -5.92], [0, 2.2], [1.6, 1.68]);
  box(P, "white", [-6.6, -5.3], [1.7, 2.6], [1.7, 1.76]);
  quad(P, "sign:PRICE", [-5.95, 2.15, 1.77], 1.22, 0.82);
  // a low hedge and trees behind, a fence at the back
  for (let x = -24; x < 24; x += 2.5) box(P, "metal", [x, x + 0.05], [0, 1.4], [-16.03, -15.97]);
  box(P, "metal", [-24, 24], [1.3, 1.36], [-16.04, -15.96]);
  const r = rng(91);
  for (let i = 0; i < 26; i++) {
    const x = -30 + i * 2.4 + r() * 1.5, z = -20 - r() * 10, R = 2.8 + r() * 2.6;
    const g = new THREE.IcosahedronGeometry(R, 2); g.scale(1, 0.9, 1); g.translate(x, 3 + R * 0.7 + r() * 2, z); addGeo(P, "crown", g);
    cyl(P, "wood", [x, z], [0, 3.5], 0.22, 0.16, 8);
  }
  return mergeParts(P);
});
const boothParts = () => memo("ten:wash:booth", () => {
  const P: Parts = {}, B = WASH.booth, t = 0.18, [wx0, wx1, wy0, wy1] = B.win;
  // walls (front with the service window, left side with a window onto the bay, a door on the right side)
  const front = (P2: Parts) => {
    const xs: [number, number, number, number][] = [[B.x0, wx0, 0, B.h], [wx1, B.x1, 0, B.h], [wx0, wx1, 0, wy0], [wx0, wx1, wy1, B.h]];
    for (const [a, b, c, d] of xs) box(P2, "white", [a, b], [c, d], [B.z1 - t, B.z1], 2);
  };
  front(P);
  box(P, "trimBlue", [B.x0 - 0.01, B.x1 + 0.01], [0.75, 0.95], [B.z1 - 0.01, B.z1 + 0.012]);
  box(P, "white", [B.x0, B.x1], [0, B.h], [B.z0, B.z0 + t], 2);
  const sw: [number, number, number, number] = [-1.9, -0.3, 1.1, 2.1];   // left-side window (z range, y range)
  for (const [a, b, c, d] of [[B.z0 + t, sw[0], 0, B.h], [sw[1], B.z1 - t, 0, B.h], [sw[0], sw[1], 0, sw[2]], [sw[0], sw[1], sw[3], B.h]] as [number, number, number, number][]) box(P, "white", [B.x0, B.x0 + t], [c, d], [a, b], 2);
  box(P, "glassClear", [B.x0 + 0.08, B.x0 + 0.09], [sw[2], sw[3]], [sw[0], sw[1]]);
  box(P, "trimBlue", [B.x0 - 0.02, B.x0 + t + 0.02], [sw[2] - 0.06, sw[2] + 0.012], [sw[0] - 0.05, sw[1] + 0.05]);
  box(P, "white", [B.x1 - t, B.x1], [0, B.h], [B.z0 + t, B.z1 - t], 2);
  box(P, "trimBlue", [B.x1 - 0.01, B.x1 + 0.02], [0, 2.1], [-1.6, -0.75]);
  box(P, "roof", [B.x0 - 0.25, B.x1 + 0.25], [B.h, B.h + 0.16], [B.z0 - 0.25, B.z1 + 0.45], 3);
  box(P, "trimBlue", [B.x0 - 0.26, B.x1 + 0.26], [B.h + 0.02, B.h + 0.14], [B.z1 + 0.44, B.z1 + 0.47]);
  // service window: frame, a slid-open glass pane, the outside ledge; inside: floor, ceiling lamp, counter
  // sills sit 12 mm proud of the wall tops (draft 3: equal tops z-fought - white/blue streaks every frame)
  box(P, "trimBlue", [wx0 - 0.06, wx1 + 0.06], [wy0 - 0.06, wy0 + 0.012], [B.z1 - t - 0.02, B.z1 + 0.22]);
  box(P, "trimBlue", [wx0 - 0.06, wx0], [wy0, wy1], [B.z1 - t, B.z1 + 0.01]); box(P, "trimBlue", [wx1, wx1 + 0.06], [wy0, wy1], [B.z1 - t, B.z1 + 0.01]);
  box(P, "trimBlue", [wx0 - 0.06, wx1 + 0.06], [wy1, wy1 + 0.06], [B.z1 - t, B.z1 + 0.01]);
  box(P, "glassClear", [wx1 - 0.7, wx1 - 0.02], [wy0 + 0.02, wy1 - 0.02], [B.z1 - t - 0.04, B.z1 - t - 0.03]);
  box(P, "floorIn", [B.x0 + t, B.x1 - t], [0, 0.01], [B.z0 + t, B.z1 - t], 1);
  box(P, "ceilIn", [B.x0 + t, B.x1 - t], [B.h - 0.08, B.h], [B.z0 + t, B.z1 - t], 2);
  box(P, "lampGlow", [5.0, 5.9], [B.h - 0.11, B.h - 0.08], [-0.6, -0.3]);
  const cz = WASH.counterZ, cy = WASH.counterY;
  box(P, "counterTop", [B.x0 + t, B.x1 - t], [cy - 0.04, cy], [cz[0], cz[1]], 1);
  box(P, "wood", [B.x0 + t, B.x1 - t], [0, cy - 0.04], [cz[0] + 0.1, cz[1]], 1);
  // back wall: a calendar (numbers grid), shelves with soap bottles, a stool + a canvas bag at his right
  quad(P, "calendar", [4.6, 1.75, B.z0 + t + 0.01], 0.5, 0.68);
  for (const y of [1.25, 1.75]) box(P, "wood", [5.6, 6.8], [y, y + 0.03], [B.z0 + t, B.z0 + t + 0.25]);
  const r = rng(5), cols = ["soapBlue", "soapPink", "soapYellow"];
  for (const y of [1.28, 1.78]) for (let x = 5.7; x < 6.7; x += 0.17) { const k = cols[Math.floor(r() * 3)]; cyl(P, k, [x, B.z0 + t + 0.12], [y, y + 0.2 + r() * 0.06], 0.045, 0.05, 10); }
  box(P, "wood", [SACK.c[0] - 0.22, SACK.c[0] + 0.22], [0, SACK.c[1]], [SACK.c[2] - 0.45, SACK.c[2] + 0.45]);
  return mergeParts(P);
});
const washMats = () => memo("ten:wash:mats", () => {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const sign = signTex("CAR WASH", 1400, 300, { bg: "#28466a", fg: "#ffd23a", font: FUN, weight: 400, edge: "#132a4a", shadow: "#0e1d33", spacing: 0.06, size: 0.66 });
  const price = cvTex("wash:price", 512, 344, (g) => {
    g.fillStyle = "#28466a"; g.fillRect(0, 0, 512, 344);
    g.fillStyle = "#ffffff"; g.font = `800 64px ${SANS}, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("$8", 140, 110); g.fillText("$12", 372, 110); g.fillText("$15", 256, 250);
    g.fillStyle = "#ffd23a"; for (const [x, y] of [[140, 172], [372, 172], [256, 312]]) { g.beginPath(); g.arc(x - 30, y, 8, 0, 7); g.arc(x, y, 8, 0, 7); g.arc(x + 30, y, 8, 0, 7); g.fill(); }
  });
  const cal = cvTex("wash:cal", 256, 348, (g) => {
    g.fillStyle = "#fdfbf5"; g.fillRect(0, 0, 256, 348);
    g.fillStyle = "#c8641e"; g.fillRect(0, 0, 256, 110);
    g.fillStyle = "#2a2a2a"; g.font = `600 22px ${SANS}, sans-serif`; g.textAlign = "center";
    for (let i = 0; i < 31; i++) g.fillText(String(i + 1), 24 + (i % 7) * 35, 150 + Math.floor(i / 7) * 40);
  });
  return {
    apron: std({ color: "#c9c6bf", roughness: 0.92 }),
    wet: std({ color: "#7d7c78", roughness: 0.12, metalness: 0.1, envMapIntensity: 1.2 }),
    "sign:CARWASH": std({ map: sign, roughness: 0.5 }),
    "sign:PRICE": std({ map: price, roughness: 0.5 }),
    calendar: std({ map: cal, roughness: 0.8 }),
    floorIn: std({ color: "#8e8a80", roughness: 0.8 }),
    ceilIn: std({ color: "#efece4", roughness: 0.9 }),
    counterTop: std({ color: "#d8d2c4", roughness: 0.45 }),
    soapBlue: std({ color: "#3a7ac8", roughness: 0.35 }), soapPink: std({ color: "#e06a9a", roughness: 0.35 }), soapYellow: std({ color: "#e8c23a", roughness: 0.35 }),
    crown: std({ color: "#5c7a3e", roughness: 0.95, flatShading: true }),
  } as Record<string, THREE.Material>;
});

// ---------------------------------------------------------------- foam, brushes, water
/** the sedan's outline (car space, nose +z): roof / bonnet height over z, half-width at that height */
const topY = (z: number) => z < -2.2 ? 0.8 : z < -1.62 ? 0.95 : z < -0.98 ? 0.95 + (1.39 - 0.95) * (z + 1.62) / 0.64 : z < 0.32 ? 1.41 : z < 1.27 ? 1.42 - (0.47 * (z - 0.32)) / 0.95 : z < 2.0 ? 0.97 - 0.1 * (z - 1.27) / 0.73 : 0.8;
const halfW = (z: number) => (z > -1.6 && z < 1.25 ? 0.72 : 0.88);
type Blob = { p: V3; s: number; t: number };
/** foam blobs on the car (car space) with their appearance order t (0..1) */
const foamBlobs = () => memo("ten:wash:foam", () => {
  const r = rng(13), out: Blob[] = [];
  for (let i = 0; i < 900; i++) {
    const z = -2.25 + r() * 4.5, side = r();
    let p: V3;
    if (side < 0.55) { const hw = halfW(z) * (0.2 + 0.8 * r()) * (r() < 0.5 ? -1 : 1); p = [hw, topY(z) + 0.02, z]; }
    else { const s = r() < 0.5 ? -1 : 1, y = 0.45 + r() * (Math.min(topY(z), 0.96) - 0.45); p = [s * 0.91, y, z]; }
    out.push({ p, s: 0.05 + r() ** 2 * 0.12, t: r() });
  }
  return out;
});
const foamMat = () => memo("ten:wash:foammat", () => new THREE.MeshStandardMaterial({ color: "#f4f7fa", roughness: 0.55, emissive: new THREE.Color("#dfe8f0"), emissiveIntensity: 0.18 }));
const foamGeo = () => memo("ten:wash:foamgeo", () => new THREE.IcosahedronGeometry(1, 1));
/** foam on the car: `amount` 0..1 of the blobs shown (they swell in), at the car's place */
export const Foam: React.FC<{ amount: number; f: number }> = ({ amount, f }) => {
  const im = useMemo(() => { const m = new THREE.InstancedMesh(foamGeo(), foamMat(), 900); m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; m.layers.set(NOINK); return m; }, []);
  const B = foamBlobs(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), car = new THREE.Matrix4().compose(new THREE.Vector3(...WASH.car), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), WASH.carYaw), new THREE.Vector3(1, 1, 1));
  let n = 0;
  for (let i = 0; i < B.length; i++) {
    const b = B[i], k = ss(b.t - 0.08, b.t, amount);
    if (k <= 0.01) continue;
    const wob = 1 + 0.06 * Math.sin(f * 0.21 + i);
    const s = b.s * k * wob;
    M.compose(new THREE.Vector3(...b.p), q, new THREE.Vector3(s * 1.2, s * 0.8, s * 1.2)).premultiply(car);
    im.setMatrixAt(n++, M);
  }
  im.count = n; im.instanceMatrix.needsUpdate = true;
  return <primitive object={im} dispose={null} />;
};
/** cloth-strip brush texture: blue and red strips with gaps (alpha) */
const brushTex = () => cvTex("wash:brush", 512, 256, (g) => {
  g.clearRect(0, 0, 512, 256);
  for (let i = 0; i < 32; i++) { g.fillStyle = i % 3 === 0 ? "#d8463a" : i % 3 === 1 ? "#2f6fc0" : "#5a9ae0"; g.fillRect(i * 16 + 1, 0, 12, 256); }
  g.fillStyle = "rgba(255,255,255,0.25)"; for (let i = 0; i < 32; i++) g.fillRect(i * 16 + 3, 0, 3, 256);
}, { wrap: true });
const brushMat = () => memo("ten:wash:brushmat", () => { const t = brushTex().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, transparent: false, roughness: 0.8, side: THREE.DoubleSide }); });
const brushGeo = (r: number, h: number) => memo(`ten:wash:brushgeo:${r}:${h}`, () => {
  const g = new THREE.CylinderGeometry(r, r, h, 40, 8, true);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + 0.06 * Math.sin(y * 9) ; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals();
  return g;
});
/** the brushes: two tall side brushes (spinning about y) and the top brush (spinning about x) */
export const Brushes: React.FC<{ f: number }> = ({ f }) => {
  const a = f * 0.55, M = brushMat();
  const side = (x: number, s: number) => (
    <group key={x} position={[x, 1.32, -0.54]} rotation={[0, s * a, 0]}>
      <mesh geometry={brushGeo(0.42, 2.3)} material={M} castShadow receiveShadow layers={NOINK} />
      <mesh geometry={brushGeo(0.3, 2.3)} material={M} rotation={[0, 0.4, 0]} layers={NOINK} />
      <mesh geometry={brushGeo(0.06, 2.6)} material={M} layers={NOINK} />
    </group>
  );
  return (
    <>
      {side(-1.33, 1)}{side(1.33, -1)}
      <group position={[0, 1.78, -0.54]} rotation={[a, 0, Math.PI / 2]}>
        <mesh geometry={brushGeo(0.34, 3.6)} material={M} castShadow receiveShadow layers={NOINK} />
        <mesh geometry={brushGeo(0.22, 3.6)} material={M} rotation={[0, 0.5, 0]} layers={NOINK} />
      </group>
      {[-2.35, 2.35].map((x) => <mesh key={x} position={[x * 0.62, 2.76, -0.54]} layers={NOINK}><boxGeometry args={[0.08, 0.12, 0.08]} /><meshStandardMaterial color="#2b2e31" /></mesh>)}
    </>
  );
};
const dropGeo = () => memo("ten:wash:drop", () => new THREE.SphereGeometry(1, 6, 4));
const dropMat = () => memo("ten:wash:dropmat", () => new THREE.MeshStandardMaterial({ color: "#dcecf8", roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false, emissive: new THREE.Color("#9fc4e0"), emissiveIntensity: 0.25 }));
/** water raining from the spray bar onto the car (deterministic in f), `k` = flow 0..1 */
export const Spray: React.FC<{ f: number; k?: number }> = ({ f, k = 1 }) => {
  const N = 420;
  const im = useMemo(() => { const m = new THREE.InstancedMesh(dropGeo(), dropMat(), N); m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; m.layers.set(NOINK); m.renderOrder = 6; return m; }, []);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion();
  let n = 0;
  for (let i = 0; i < N * k; i++) {
    const h1 = Math.sin(i * 12.9898) * 43758.5453, u = h1 - Math.floor(h1), h2 = Math.sin(i * 78.233) * 12345.678, v = h2 - Math.floor(h2);
    const x = -2.0 + Math.round(u * 8) * 0.5 + (v - 0.5) * 0.25, ph = ((f / 30) * 1.6 + v) % 1;
    const y = 2.44 - ph * 2.44 * (1 + 0.3 * u), z = 1.61 + (u - 0.5) * 0.35 * ph;
    if (y < topY(-(z - WASH.car[2])) && Math.abs(x) < 0.9) continue;
    if (y < 0.02) continue;
    M.compose(new THREE.Vector3(x + (u - 0.5) * ph * 0.5, y, z), q, new THREE.Vector3(0.008, 0.05, 0.008));
    im.setMatrixAt(n++, M);
  }
  im.count = n; im.instanceMatrix.needsUpdate = true;
  return <primitive object={im} dispose={null} />;
};

// ---------------------------------------------------------------- the till
const tillMats = () => memo("ten:till:mats", () => ({
  body: new THREE.MeshStandardMaterial({ color: "#2a2d31", roughness: 0.5, metalness: 0.3 }),
  tray: new THREE.MeshStandardMaterial({ color: "#3a3e43", roughness: 0.6 }),
  clip: new THREE.MeshStandardMaterial({ color: "#b9bcbd", roughness: 0.3, metalness: 0.85 }),
  coin: new THREE.MeshStandardMaterial({ color: "#c9b16a", roughness: 0.35, metalness: 0.8 }),
  b1: new THREE.MeshStandardMaterial({ map: billTex(1), roughness: 0.8 }), b5: new THREE.MeshStandardMaterial({ map: billTex(5), roughness: 0.8 }),
  b10: new THREE.MeshStandardMaterial({ map: billTex(10), roughness: 0.8 }), b20: new THREE.MeshStandardMaterial({ map: billTex(20), roughness: 0.8 }),
  edge: new THREE.MeshStandardMaterial({ color: "#c7cfb4", roughness: 0.9 }),
}));
/** the cash till: `open` 0..1 tray out toward him; `pile[i]` extra bill height per compartment (m); `lift` the clip
 *  of compartment `liftAt` raised 0..1 */
export const Till: React.FC<{ open: number; pile?: number[]; lift?: number; liftAt?: number }> = ({ open, pile = [0, 0, 0, 0, 0], lift = 0, liftAt = 3 }) => {
  const T = TILL, M = tillMats(), z = -T.slide * open, cw = (T.w - 0.04) / T.comps;
  const box1 = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const faces = [M.b1, M.b5, M.b10, M.b20, M.b20];
  return (
    <group position={T.c}>
      {/* housing (toward the window) */}
      <mesh geometry={box1} material={M.body} position={[0, T.h / 2, 0]} scale={[T.w + 0.02, T.h, T.d]} castShadow receiveShadow layers={NOINK} />
      {/* the tray */}
      <group position={[0, 0, z]}>
        <mesh geometry={box1} material={M.tray} position={[0, 0.012, -T.d / 2 + 0.02 - 0.0]} scale={[T.w, 0.024, 0.04]} castShadow receiveShadow layers={NOINK} />
        <mesh geometry={box1} material={M.tray} position={[0, 0.005, -T.d / 2 + 0.17]} scale={[T.w, 0.01, 0.3]} receiveShadow layers={NOINK} />
        {Array.from({ length: T.comps + 1 }, (_, i) => <mesh key={`d${i}`} geometry={box1} material={M.tray} position={[-T.w / 2 + 0.02 + cw * i, 0.03, -T.d / 2 + 0.13]} scale={[0.006, 0.05, 0.22]} layers={NOINK} />)}
        {Array.from({ length: T.comps }, (_, i) => {
          const h = 0.012 + (i * 0.004) % 0.01 + (pile[i] ?? 0), cx = -T.w / 2 + 0.02 + cw * (i + 0.5);
          return (
            <group key={`c${i}`} position={[cx, 0.01, -T.d / 2 + 0.13]}>
              <mesh geometry={box1} material={[M.edge, M.edge, faces[i], M.edge, M.edge, M.edge]} position={[0, h / 2, 0]} scale={[cw - 0.012, h, 0.2]} castShadow receiveShadow layers={NOINK} rotation={[0, Math.PI / 2, 0]} />
              <mesh geometry={box1} material={M.clip} position={[0, h + 0.012 + (i === liftAt ? lift * 0.05 : 0), -0.02]} rotation={[i === liftAt ? -lift * 0.7 : 0, 0, 0]} scale={[0.012, 0.006, 0.17]} layers={NOINK} />
            </group>
          );
        })}
        {Array.from({ length: 6 }, (_, i) => <mesh key={`k${i}`} geometry={box1} material={M.coin} position={[-T.w / 2 + 0.05 + i * 0.068, 0.012, -T.d / 2 + 0.03 + 0.0]} scale={[0.05, 0.012, 0.03]} layers={NOINK} />)}
      </group>
    </group>
  );
};
void BILL;

/** the canvas money bag (agent A's CashBag, open) on a low bench at his right */
export const Sack: React.FC<{ fill?: number }> = ({ fill = 0.7 }) => (
  <CashBag position={SACK.c} rotation={[0, Math.PI / 2, 0]} open={1} fill={fill} seed={4} />
);

// ---------------------------------------------------------------- the whole set
export const CarWash: React.FC<{ f: number; foam: number; spray?: number; booth?: boolean; carColor?: string }> = ({ f, foam, spray = 1, booth = true, carColor = "#4a6a82" }) => {
  const M = useTownMats();
  const parts = useMemo(() => (M ? { wash: washParts(), booth: boothParts() } : null), [M]);
  if (!M || !parts) return null;
  const X = washMats();
  return (
    <>
      <PartsMesh parts={parts.wash} mats={M} extra={X} />
      {booth ? <PartsMesh parts={parts.booth} mats={M} extra={X} /> : null}
      <Car kind="sedan" color={carColor} position={WASH.car} yaw={WASH.carYaw} seed={5} />
      <Foam amount={foam} f={f} />
      <Brushes f={f} />
      {spray > 0 ? <Spray f={f} k={spray} /> : null}
      <pointLight position={[5.4, WASH.booth.h - 0.3, -0.3]} intensity={4} distance={5} decay={1.6} color="#f4f6ff" />
    </>
  );
};
