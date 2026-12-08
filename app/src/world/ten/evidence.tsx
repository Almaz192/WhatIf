// What If 04 "Ten Million" (v4 ending, s11a "Ten million dollars..."): a detective's desk at night. On it, his
// ten-dollar bill sealed in a clear EVIDENCE bag (printed red band, a write-on block with scribbles, a red seal strip)
// next to a printed still of his face from the gas station camera (a grey security-camera print on a manila folder).
// A green desk lamp is the key; behind: a window with blinds onto the night, a filing cabinet, a corkboard.
// Desk top at EV.top, centred on the origin; metres, y up. The print is a live render (useFootage) of a "recorded"
// hero standing far away on the FOOT layer only (the shot camera never sees FOOT).
// Render-safety: geometry / textures / materials once per page (memo); poses / uniforms during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { memo, rng } from "../util";
import { V3, std, glow, canvasTex } from "./motelKit";
import { TenBill, BILL } from "./money";
import { useFootage, FootagePass, FOOT } from "./gas";

export const EV = {
  top: 0.76,
  bag: [-0.005, 0.76, 0.1] as V3, bagYaw: -0.06,
  print: [0.03, 0.76, -0.13] as V3, printYaw: 0.08,
  lamp: [-0.42, 0.76, -0.3] as V3,
  hidden: [60, 0, 0] as V3,                     // where the recorded hero stands for the print (FOOT only)
};
export const BAG = { w: 0.26, d: 0.2 };
export const PRINT = { w: 0.15, h: 0.112 };

const woodTex = () => canvasTex("evWood", 1024, 512, (g) => {
  g.fillStyle = "#6a3e22"; g.fillRect(0, 0, 1024, 512);
  const r = rng(5);
  for (let i = 0; i < 260; i++) {
    const y = r() * 512, a = 0.04 + r() * 0.08;
    g.strokeStyle = r() < 0.5 ? `rgba(40,20,10,${a})` : `rgba(150,96,56,${a})`; g.lineWidth = 1 + r() * 3;
    g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + Math.sin(x * 0.006 + i) * 6); g.stroke();
  }
}, [1 / 1.2, 1 / 0.6]);
/** the bag's print: a red band with EVIDENCE, a write-on block of lines with scribbles (no readable handwriting) */
const bagTex = () => canvasTex("evBag", 520, 400, (g) => {
  g.clearRect(0, 0, 520, 400);
  g.fillStyle = "rgba(200,30,36,0.92)"; g.fillRect(0, 0, 520, 64);
  g.fillStyle = "#ffffff"; g.font = "900 44px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("EVIDENCE", 260, 34);
  g.fillStyle = "rgba(250,250,246,0.94)"; g.fillRect(372, 80, 134, 300);
  g.strokeStyle = "rgba(200,30,36,0.8)"; g.lineWidth = 2;
  for (let y = 116; y < 370; y += 34) { g.beginPath(); g.moveTo(382, y); g.lineTo(496, y); g.stroke(); }
  g.strokeStyle = "#20306a"; g.lineWidth = 3; const r = rng(4);
  for (let y = 108; y < 300; y += 34) { g.beginPath(); for (let x = 386; x < 386 + 40 + r() * 60; x += 4) { const yy = y + Math.sin(x * 0.5) * 3 + (r() - 0.5) * 2; x === 386 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); }
  g.fillStyle = "rgba(200,30,36,0.9)"; g.fillRect(0, 384, 520, 16);
}, [1, 1]);
const folderTex = () => canvasTex("evFolder", 256, 256, (g) => {
  g.fillStyle = "#d9b878"; g.fillRect(0, 0, 256, 256);
  const r = rng(9);
  for (let k = 0; k < 3000; k++) { g.fillStyle = `rgba(120,80,30,${0.06 * r()})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
});
const blindsTex = () => canvasTex("evBlinds", 256, 512, (g) => {
  g.fillStyle = "#0a1020"; g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 32) { const gr = g.createLinearGradient(0, y, 0, y + 24); gr.addColorStop(0, "#c8c4b8"); gr.addColorStop(1, "#8a867c"); g.fillStyle = gr; g.fillRect(0, y, 256, 24); }
}, [1, 1]);
const corkTex = () => canvasTex("evCork", 512, 384, (g) => {
  g.fillStyle = "#a8865a"; g.fillRect(0, 0, 512, 384);
  const r = rng(22);
  for (let i = 0; i < 7; i++) {
    g.save(); g.translate(60 + r() * 400, 60 + r() * 260); g.rotate((r() - 0.5) * 0.2);
    g.fillStyle = i % 3 ? "#f6f3ea" : "#d8dde4"; g.fillRect(-55, -40, 110, 80);
    g.fillStyle = "#c8343a"; g.beginPath(); g.arc(0, -34, 5, 0, 7); g.fill(); g.restore();
  }
});

const G = {
  box: () => memo("ev:gbox", () => new THREE.BoxGeometry(1, 1, 1)),
  cyl: () => memo("ev:gcyl", () => new THREE.CylinderGeometry(0.5, 0.5, 1, 28)),
  /** the bag's clear film: a slightly puffy, crinkled sheet (pillow shape) */
  film: () => memo("ev:film", () => {
    const g = new THREE.PlaneGeometry(BAG.w, BAG.d, 40, 30); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute, r = rng(3);
    const kx: number[] = Array.from({ length: 6 }, () => r() * 60), kz: number[] = Array.from({ length: 6 }, () => r() * 60);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / (BAG.w / 2), z = p.getZ(i) / (BAG.d / 2);
      const puff = 0.006 * Math.max(0, 1 - x * x) * Math.max(0, 1 - z * z);
      let cr = 0; for (let k = 0; k < 6; k++) cr += 0.0007 * Math.sin(x * kx[k] + z * kz[k] + k);
      p.setY(i, 0.0035 + puff + cr * Math.max(0, 1 - x * x) * Math.max(0, 1 - z * z));
    }
    g.computeVertexNormals();
    return g;
  }),
  plane: () => memo("ev:plane", () => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; }),
};
const M = () => memo("ev:mats", () => ({
  wood: new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.45 }),
  folder: new THREE.MeshStandardMaterial({ map: folderTex(), roughness: 0.85 }),
  film: new THREE.MeshPhysicalMaterial({ color: "#f4f8fa", roughness: 0.18, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.15, side: THREE.DoubleSide }),
  bagPrint: new THREE.MeshStandardMaterial({ map: bagTex(), transparent: true, roughness: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  seal: std("#c8222a", 0.5), paperW: std("#f4f2ec", 0.6),
  lampGreen: new THREE.MeshStandardMaterial({ color: "#1f5a3a", roughness: 0.2, metalness: 0.2, side: THREE.DoubleSide }),
  brass: std("#b8903a", 0.3, 0.9), bulb: glow("#fff2d0", 4), dark: std("#26282c", 0.5, 0.2),
  wall: std("#7a7e72", 0.9), blinds: new THREE.MeshBasicMaterial({ map: blindsTex(), color: new THREE.Color(0.55, 0.55, 0.6) }),
  cabinet: std("#6e7a80", 0.45, 0.6), cork: new THREE.MeshStandardMaterial({ map: corkTex(), roughness: 0.9 }),
  mug: std("#2f5a8a", 0.35), coffee: std("#2a160a", 0.15), pen: std("#1e2a5a", 0.3), floor: std("#2a2a2e", 0.8),
}));
type BxP = { p: V3; s: V3; m: THREE.Material; r?: V3; cast?: boolean; layer?: number };
const Bx: React.FC<BxP> = ({ p, s, m, r, cast = true, layer = NOINK }) => <mesh geometry={G.box()} material={m} position={p} scale={s} rotation={r} castShadow={cast} receiveShadow layers={layer} />;

/** the sealed evidence bag with the ten inside (origin at its centre on the desk) */
export const EvidenceBag: React.FC = () => {
  const m = M(), p = EV.bag;
  return (
    <group position={p} rotation={[0, EV.bagYaw, 0]}>
      <mesh geometry={G.plane()} material={m.film} scale={[BAG.w, 1, BAG.d]} position={[0, 0.0012, 0]} layers={NOINK} />
      <group position={[-0.03, 0.0028, 0.018]} rotation={[0, 0.06, 0]}><TenBill crumple={0.18} seed={5} /></group>
      <mesh geometry={G.film()} material={m.film} layers={NOINK} />
      {/* the print on the film (red band, write-on block) floats 3 mm over the bill area */}
      <mesh geometry={G.plane()} material={m.bagPrint} scale={[BAG.w, 1, BAG.d]} position={[0, 0.0105, 0]} layers={NOINK} />
      {/* the red seal strip across the top end */}
      <Bx p={[0, 0.006, -BAG.d / 2 + 0.012]} s={[BAG.w, 0.004, 0.022]} m={m.seal} />
    </group>
  );
};

/** the printed still of his face (a live render of the recorded hero far away on FOOT), on a manila folder */
export const FacePrint: React.FC<{ f: number; children?: React.ReactNode }> = ({ f, children }) => {
  const kit = useFootage(400, 300, 22, true);
  const h = EV.hidden;
  kit.cam.position.set(h[0] + 0.55, 2.05, h[2] - 1.9); kit.cam.up.set(0, 1, 0); kit.cam.lookAt(h[0], 1.6, h[2]); kit.cam.updateMatrixWorld(); kit.cam.updateProjectionMatrix();
  const u = kit.mat.uniforms;
  u.uFrame.value = 7; u.uFreeze.value = 1; u.uPrint.value = 1; u.uZoom.value = 0;
  const m = M(), p = EV.print;
  const backdrop = memo("ev:footBack", () => std("#1a2030", 0.9));
  const frame = memo("ev:footFrame", () => std("#3a3e44", 0.5));
  return (
    <>
      <FootagePass kit={kit} />
      {/* the recorded scene for the print: him + the dark window behind, lit by one lamp (FOOT only) */}
      <group position={h}>
        {children}
        <mesh position={[0, 1.6, 1.6]} rotation={[0, Math.PI, 0]} material={backdrop} layers={FOOT}><planeGeometry args={[6, 4]} /></mesh>
        <mesh position={[0.9, 1.6, 1.0]} material={frame} layers={FOOT} scale={[0.08, 3, 0.08]} geometry={G.box()} />
        <pointLight position={[0.4, 2.4, -1.2]} intensity={6} distance={5} decay={1.4} color="#fff2e0" layers={FOOT} />
      </group>
      <group position={[p[0] + 0.03, EV.top, p[2] + 0.01]} rotation={[0, EV.printYaw - 0.1, 0]}>
        <mesh geometry={G.box()} material={m.folder} position={[0, 0.002, 0]} scale={[0.3, 0.004, 0.22]} castShadow receiveShadow layers={NOINK} />
      </group>
      <group position={[p[0], EV.top + 0.0065, p[2]]} rotation={[0, EV.printYaw, 0]}>
        <mesh geometry={G.box()} material={m.paperW} position={[0, 0.0005, 0]} scale={[PRINT.w + 0.012, 0.001, PRINT.h + 0.012]} castShadow receiveShadow layers={NOINK} />
        <mesh geometry={G.plane()} material={kit.mat} position={[0, 0.0022, 0]} scale={[PRINT.w, 1, PRINT.h]} layers={NOINK} />
      </group>
    </>
  );
};

/** the desk, the lamp, a mug and pen, the office behind (window with blinds, cabinet, corkboard) */
export const DeskSet: React.FC = () => {
  const m = M(), t = EV.top, L = EV.lamp;
  const shade = useMemo(() => new THREE.CylinderGeometry(0.06, 0.13, 0.12, 28, 1, true, 0, Math.PI), []);
  return (
    <group>
      <Bx p={[0, t - 0.02, 0]} s={[1.8, 0.04, 1.0]} m={m.wood} />
      <Bx p={[0, (t - 0.04) / 2, -0.4]} s={[1.7, t - 0.04, 0.06]} m={m.wood} />
      {[-0.84, 0.84].map((x) => <Bx key={x} p={[x, (t - 0.04) / 2, 0]} s={[0.06, t - 0.04, 0.96]} m={m.wood} />)}
      <Bx p={[0, -0.01, 0]} s={[12, 0.02, 12]} m={m.floor} cast={false} />
      {/* the lamp: brass foot + stem, green half-cylinder shade, a glowing tube */}
      <mesh geometry={G.cyl()} material={m.brass} position={[L[0], t + 0.01, L[2]]} scale={[0.14, 0.02, 0.1]} castShadow layers={NOINK} />
      <mesh geometry={G.cyl()} material={m.brass} position={[L[0], t + 0.16, L[2]]} scale={[0.016, 0.3, 0.016]} castShadow layers={NOINK} />
      <mesh geometry={shade} material={m.lampGreen} position={[L[0], t + 0.33, L[2] + 0.02]} rotation={[0, 0, Math.PI / 2]} castShadow layers={NOINK} />
      <mesh geometry={G.cyl()} material={m.bulb} position={[L[0], t + 0.3, L[2] + 0.02]} rotation={[0, 0, Math.PI / 2]} scale={[0.025, 0.2, 0.025]} layers={NOINK} />
      {/* a mug of coffee, a pen */}
      <mesh geometry={G.cyl()} material={m.mug} position={[0.3, t + 0.05, -0.3]} scale={[0.085, 0.1, 0.085]} castShadow layers={NOINK} />
      <mesh geometry={G.cyl()} material={m.coffee} position={[0.3, t + 0.094, -0.3]} scale={[0.07, 0.004, 0.07]} layers={NOINK} />
      <mesh geometry={G.cyl()} material={m.pen} position={[0.19, t + 0.006, 0.26]} rotation={[0, 0.5, Math.PI / 2]} scale={[0.009, 0.14, 0.009]} castShadow layers={NOINK} />
      {/* the office behind */}
      <Bx p={[0, 1.5, -1.6]} s={[6, 3, 0.1]} m={m.wall} cast={false} />
      <mesh position={[-0.7, 1.55, -1.54]} material={m.blinds}><planeGeometry args={[1.2, 1.3]} /></mesh>
      <Bx p={[-0.7, 1.55, -1.56]} s={[1.3, 1.4, 0.02]} m={m.dark} cast={false} />
      <Bx p={[1.0, 0.65, -1.3]} s={[0.5, 1.3, 0.5]} m={m.cabinet} />
      {[0.25, 0.65, 1.05].map((y) => <Bx key={y} p={[1.0, y, -1.045]} s={[0.12, 0.02, 0.02]} m={m.brass} cast={false} />)}
      <mesh position={[0.5, 1.75, -1.54]} material={m.cork}><planeGeometry args={[0.9, 0.65]} /></mesh>
      <Bx p={[-2.2, 1.5, -1.0]} s={[0.1, 3, 2]} m={m.wall} cast={false} />
    </group>
  );
};
export const DeskLights: React.FC<{ target: V3 }> = ({ target }) => {
  const L = EV.lamp;
  return (
    <>
      <LookRig look="night" sunWorld={[L[0] - target[0], 0.8, L[2] - target[2] + 0.1]} target={target} shadowSize={1.2} keyColor="#ffe2b0" keyI={1.6}
        sky="#3a4460" ground="#2a2018" fillI={0.35} bg="#0e1424" />
      <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.08} />
      <pointLight position={[L[0], EV.top + 0.27, L[2] + 0.05]} color="#ffd8a0" intensity={1.6} distance={2.5} decay={1.6} />
      <pointLight position={[-0.7, 1.8, -1.2]} color="#7088c0" intensity={0.6} distance={3} decay={1.6} />
    </>
  );
};
void BILL;
