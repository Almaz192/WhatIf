// What If 10 "Faked Death" (agent B): THE STUDY in the hero's house at night (s9a, seen by a camera high in the corner): a dark room, moonlight through blinds,
// a desk with a lamp, a bookcase, a leather armchair, a rug, a globe, and in the back wall (z = -2.2) a steel WALL SAFE behind a framed picture on a hinge.
// Frame: metres, floor y = 0; x [-2.6, 2.6], z [-2.2, 2.4] (the room), the back wall is z = -2.2, the safe's opening x [0.4, 0.9] y [1.05, 1.55].
//   <StudyRoom pic={0..1} safe={0..1} dial={deg} box={bool} />   pic = the picture swung open (100 deg), safe = the safe door open (95 deg), box = the watch box on the safe's shelf
//   <MoonLight /> the blinds' light on the floor and the desk (a spot with a striped map); <Torch from to /> the brother's flashlight (a spot and a faint beam)
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { usePBR, HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { memo, rng } from "../util";
import { wallWithHoles } from "../ten/motelKit";
import { drawPortrait } from "./brotherB";
import { Parts, V3, PartsB, box, cyl, rbox, plane, std, canvasTex } from "./kitB";

export const STUDY = { x0: -2.6, x1: 2.6, z0: -2.2, z1: 2.4, H: 2.8, safe: { x0: 0.4, x1: 0.9, y0: 1.05, y1: 1.55 } };
const paintingTex = () => canvasTex("deathB:painting", 512, 384, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 220); sky.addColorStop(0, "#2d3f6a"); sky.addColorStop(1, "#d8946a"); g.fillStyle = sky; g.fillRect(0, 0, 512, 384);
  g.fillStyle = "#f6dca0"; g.beginPath(); g.arc(340, 170, 34, 0, 7); g.fill();
  g.fillStyle = "#3a3a52"; g.beginPath(); g.moveTo(0, 220); g.lineTo(90, 130); g.lineTo(170, 200); g.lineTo(260, 110); g.lineTo(370, 210); g.lineTo(512, 150); g.lineTo(512, 384); g.lineTo(0, 384); g.fill();
  g.fillStyle = "#4a6a52"; g.fillRect(0, 250, 512, 134);
  g.strokeStyle = "#8ab4d8"; g.lineWidth = 40; g.lineCap = "round"; g.beginPath(); g.moveTo(-10, 340); g.bezierCurveTo(150, 280, 250, 330, 330, 270); g.bezierCurveTo(400, 220, 450, 290, 530, 250); g.stroke();
});
const safeFaceTex = () => canvasTex("deathB:safeface", 256, 256, (g) => {
  const b = g.createLinearGradient(0, 0, 256, 256); b.addColorStop(0, "#58606a"); b.addColorStop(1, "#2e343c"); g.fillStyle = b; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#1c2026"; g.lineWidth = 8; g.strokeRect(10, 10, 236, 236);
  g.fillStyle = "#14171c"; g.beginPath(); g.arc(128, 126, 62, 0, 7); g.fill();
  g.fillStyle = "#c8ccd2"; g.beginPath(); g.arc(128, 126, 54, 0, 7); g.fill();
  g.strokeStyle = "#232830"; g.lineWidth = 4; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; g.beginPath(); g.moveTo(128 + Math.cos(a) * 44, 126 + Math.sin(a) * 44); g.lineTo(128 + Math.cos(a) * (i % 5 ? 50 : 54), 126 + Math.sin(a) * (i % 5 ? 50 : 54)); g.stroke(); }
  g.fillStyle = "#d84a3a"; g.beginPath(); g.moveTo(128, 56); g.lineTo(120, 44); g.lineTo(136, 44); g.fill();
});
const famTex = () => canvasTex("deathB:fam", 840, 300, (g) => {
  g.fillStyle = "#3a2616"; g.fillRect(0, 0, 840, 300);
  for (let i = 0; i < 3; i++) { g.fillStyle = "#5a4028"; g.fillRect(14 + i * 276, 10, 260, 280); drawPortrait(g, 30 + i * 276, 22, 228, 256); }
});
const rugTex = () => canvasTex("deathB:rug", 512, 512, (g) => {
  g.fillStyle = "#5a2a30"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "#c8a45a"; g.lineWidth = 14; g.strokeRect(28, 28, 456, 456); g.strokeStyle = "#2a3a5a"; g.lineWidth = 10; g.strokeRect(60, 60, 392, 392);
  g.fillStyle = "#8a4a3a"; g.beginPath(); g.moveTo(256, 120); g.lineTo(392, 256); g.lineTo(256, 392); g.lineTo(120, 256); g.fill();
  const r = rng(2); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(0,0,0,${0.06 * r()})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
});
const blindsMap = () => memo("deathB:blindmap", () => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const g = c.getContext("2d")!; g.fillStyle = "#000"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9; i++) { g.fillStyle = "#fff"; g.fillRect(0, 14 + i * 26, 256, 12); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
function buildStudy(): Parts {
  const P: Parts = {};
  const S = STUDY, sf = S.safe;
  box(P, "floor", [S.x0, S.x1], [-0.1, 0], [S.z0, S.z1], 1);
  box(P, "ceil", [S.x0, S.x1], [S.H, S.H + 0.1], [S.z0, S.z1], 1);
  wallWithHoles(P, "wall", "z", [S.z0 - 0.3, S.z0], [S.x0, S.x1], S.H, [{ a: [sf.x0, sf.x1], y: [sf.y0, sf.y1] }], 1);
  box(P, "wall", [S.x0 - 0.2, S.x0], [0, S.H], [S.z0, S.z1], 1); box(P, "wall", [S.x1, S.x1 + 0.2], [0, S.H], [S.z0, S.z1], 1); box(P, "wall", [S.x0, S.x1], [0, S.H], [S.z1, S.z1 + 0.2], 1);
  // the safe's cavity: back, four sides, a shelf, papers and a cash band
  box(P, "cavity", [sf.x0, sf.x1], [sf.y0, sf.y1], [S.z0 - 0.3, S.z0 - 0.28], 1);
  box(P, "cavity", [sf.x0 - 0.03, sf.x0], [sf.y0 - 0.03, sf.y1 + 0.03], [S.z0 - 0.3, S.z0], 1); box(P, "cavity", [sf.x1, sf.x1 + 0.03], [sf.y0 - 0.03, sf.y1 + 0.03], [S.z0 - 0.3, S.z0], 1);
  box(P, "cavity", [sf.x0, sf.x1], [sf.y1, sf.y1 + 0.03], [S.z0 - 0.3, S.z0], 1); box(P, "cavity", [sf.x0, sf.x1], [sf.y0 - 0.03, sf.y0], [S.z0 - 0.3, S.z0], 1);
  box(P, "steel", [sf.x0, sf.x1], [1.3, 1.315], [S.z0 - 0.28, S.z0 - 0.02], 1);
  box(P, "papers", [0.45, 0.62], [1.315, 1.34], [S.z0 - 0.26, S.z0 - 0.08], 1); box(P, "papers", [0.47, 0.64], [1.34, 1.355], [S.z0 - 0.25, S.z0 - 0.07], 1);
  box(P, "cashband", [0.7, 0.84], [1.315, 1.36], [S.z0 - 0.26, S.z0 - 0.1], 1);
  // the desk, the chair, the bookcase on the left wall, the armchair, a globe, the rug, a window on the right wall (the blinds only)
  box(P, "desk", [-1.95, -0.35], [0.72, 0.77], [-2.1, -1.35], 1);
  for (const [x, z] of [[-1.9, -2.05], [-0.4, -2.05], [-1.9, -1.4], [-0.4, -1.4]] as [number, number][]) box(P, "deskleg", [x - 0.03, x + 0.03], [0, 0.72], [z - 0.03, z + 0.03], 1);
  box(P, "deskleg", [-1.9, -1.0], [0.35, 0.72], [-2.08, -1.4], 1);
  rbox(P, "leather", [-1.15, 0.5, -0.72], [0.55, 0.1, 0.55], 0.04, 0.2); rbox(P, "leather", [-1.2, 0.95, -0.46], [0.55, 0.8, 0.1], 0.05, 0.2); cyl(P, "deskleg", [-1.15, 0, -0.72], 0.04, 0.04, 0.45, 8);
  box(P, "shelfwood", [S.x0, S.x0 + 0.36], [0, 2.4], [-1.9, 1.3], 1);
  for (let k = 0; k < 6; k++) box(P, "wall", [S.x0 + 0.04, S.x0 + 0.36], [0.2 + k * 0.4 - 0.015, 0.2 + k * 0.4 + 0.015], [-1.86, 1.26], 1);
  const r = rng(4), cols = ["book1", "book2", "book3", "book4", "book5"];
  for (let k = 0; k < 6; k++) { let z = -1.84; while (z < 1.2) { const w = 0.03 + r() * 0.04, h = 0.24 + r() * 0.12; rbox(P, cols[Math.floor(r() * 5)], [S.x0 + 0.2, 0.2 + k * 0.4 + 0.015 + h / 2, z + w / 2], [0.2, h, w], 0.004); z += w + 0.004; } }
  rbox(P, "leather", [1.75, 0.3, -1.0], [0.9, 0.5, 0.9], 0.1); rbox(P, "leather", [2.15, 0.66, -1.0], [0.16, 0.7, 0.9], 0.08); rbox(P, "leather", [1.75, 0.5, -1.38], [0.9, 0.2, 0.14], 0.05);
  cyl(P, "globeStand", [1.2, 0, 0.3], 0.18, 0.06, 0.05, 14); cyl(P, "globeStand", [1.2, 0.05, 0.3], 0.02, 0.02, 0.8, 8);
  plane(P, "rug", [-0.1, 0.006, 0.2], 2.4, 2.4, [-Math.PI / 2, 0, 0]);
  box(P, "frame", [S.x1 - 0.02, S.x1], [1.0, 2.3], [-0.4, 1.0], 1);
  for (let i = 0; i < 10; i++) box(P, "blind", [S.x1 - 0.06, S.x1 - 0.04], [1.04 + i * 0.125, 1.1 + i * 0.125], [-0.36, 0.96], 1);
  // the desk clutter: a lamp (off), papers, a mug, a photo frame, the laptop closed
  cyl(P, "lampBase", [-1.7, 0.77, -1.9], 0.1, 0.08, 0.03, 14); cyl(P, "brass", [-1.7, 0.8, -1.9], 0.012, 0.012, 0.4, 8); cyl(P, "shade", [-1.7, 1.12, -1.9], 0.12, 0.07, 0.14, 16);
  box(P, "paper", [-1.3, -1.05], [0.77, 0.775], [-1.85, -1.6], 1); box(P, "paper", [-1.0, -0.78], [0.77, 0.778], [-1.9, -1.7], 1);
  cyl(P, "mug", [-0.6, 0.77, -1.6], 0.04, 0.036, 0.09, 12); box(P, "laptop", [-1.4, -1.1], [0.77, 0.79], [-1.5, -1.3], 1);
  rbox(P, "frame", [-0.5, 0.86, -1.95], [0.16, 0.2, 0.02], 0.004, 0.15);
  return P;
}
/** the study's static room + the moving parts (the picture on its hinge, the safe door, the box) */
export const StudyRoom: React.FC<{ pic?: number; safe?: number; dial?: number; box?: boolean }> = ({ pic = 0, safe = 0, dial = 0, box: boxIn = true }) => {
  const floor = usePBR({ albedo: "last/home/tex/dark_wood/color.jpg", normal: "last/home/tex/dark_wood/normal_gl.jpg", arm: "last/home/tex/dark_wood/arm.jpg", repeat: [0.5, 0.5], roughnessValue: 0.6, color: "#8a6a4e" });
  const plaster = usePBR({ albedo: "last/home/tex/painted_plaster_wall/color.jpg", normal: "last/home/tex/painted_plaster_wall/normal_gl.jpg", repeat: [0.4, 0.4], roughnessValue: 0.95, normalScale: 0.5, color: "#7e8c8a" });
  const M = useMemo(() => memo("deathB:study:mats", () => ({
    cavity: std("#14161a", 0.9), steel: std("#8a929c", 0.4, 0.8), papers: std("#e8e4d2", 0.9), cashband: std("#b8c8a0", 0.8),
    desk: std("#4a3020", 0.55), deskleg: std("#2a1c12", 0.6), leather: std("#5a2e20", 0.5), shelfwood: std("#3a2616", 0.6),
    book1: std("#7a2a24", 0.8), book2: std("#2a4a6a", 0.8), book3: std("#c8a84a", 0.8), book4: std("#3a5a3a", 0.8), book5: std("#6a4a6a", 0.8),
    globeStand: std("#b8903a", 0.3, 0.9), rug: new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 1 }), frame: std("#2a2018", 0.5), blind: std("#c8c0a8", 0.8),
    lampBase: std("#2a2a2e", 0.5), brass: std("#b8903a", 0.3, 0.9), shade: std("#d8c8a0", 0.9), paper: std("#e8e4d4", 0.9), mug: std("#e8e2d0", 0.8), laptop: std("#9aa0a8", 0.4, 0.6), ceil: std("#6a706e", 1),
    fam: new THREE.MeshStandardMaterial({ map: famTex(), roughness: 0.7 }),
    painting: new THREE.MeshStandardMaterial({ map: paintingTex(), roughness: 0.7 }), pframe: std("#6a4a28", 0.5, 0.2),
    safeface: new THREE.MeshStandardMaterial({ map: safeFaceTex(), roughness: 0.4, metalness: 0.6 }), safeedge: std("#3a4048", 0.4, 0.8),
    watchbox: std("#5a2a20", 0.5), gold: std("#e8c05a", 0.25, 0.9),
  }) as Record<string, THREE.Material>), []);
  if (!floor || !plaster) return null;
  const mats: Record<string, THREE.Material> = { ...M, floor, wall: plaster, default: M.desk };
  const S = STUDY, sf = S.safe;
  return (
    <group>
      <PartsB id="study" build={buildStudy} mats={mats} noShadow={["rug", "blind"]} />
      <mesh material={M.fam} position={[-0.75, 1.7, S.z0 + 0.012]} layers={NOINK}><planeGeometry args={[1.05, 0.375]} /></mesh>
      {/* the picture, hinged at its left edge (x = 0.2), swung into the room by `pic` * 100 deg */}
      <group position={[-0.35, 0.42, S.z0 + 0.3]} rotation={[-0.3, 0.25, 0]} visible={pic > 0}>
        <mesh material={M.pframe} castShadow layers={NOINK}><boxGeometry args={[0.92, 0.72, 0.05]} /></mesh>
        <mesh material={M.painting} position={[0, 0, 0.0265]} layers={NOINK}><planeGeometry args={[0.8, 0.6]} /></mesh>
      </group>
      {/* the safe door, hinged at x = 0.4, swung out by `safe` * 95 deg */}
      <group position={[sf.x1, 0, S.z0 - 0.02]} rotation={[0, (safe * 95 * Math.PI) / 180, 0]}>
        <mesh material={M.safeedge} position={[-(sf.x1 - sf.x0) / 2, (sf.y0 + sf.y1) / 2, -0.02]} castShadow layers={NOINK}><boxGeometry args={[sf.x1 - sf.x0 - 0.004, sf.y1 - sf.y0 - 0.004, 0.07]} /></mesh>
        <mesh material={M.safeface} position={[-(sf.x1 - sf.x0) / 2, (sf.y0 + sf.y1) / 2, 0.0155]} layers={NOINK}><planeGeometry args={[sf.x1 - sf.x0 - 0.03, sf.y1 - sf.y0 - 0.03]} /></mesh>
        <mesh material={M.steel} position={[-0.14, 1.3, 0.035]} rotation={[Math.PI / 2, 0, 0]} layers={NOINK}><cylinderGeometry args={[0.012, 0.012, 0.06, 10]} /></mesh>
        <mesh material={M.gold} position={[-0.3, 1.3, 0.02]} rotation={[Math.PI / 2, dial * (Math.PI / 180), 0]} layers={NOINK}><cylinderGeometry args={[0.065, 0.065, 0.028, 24]} /></mesh>
        <mesh material={M.steel} position={[-0.3 + 0.04 * Math.sin((dial * Math.PI) / 180), 1.3 + 0.04 * Math.cos((dial * Math.PI) / 180), 0.036]} layers={NOINK}><boxGeometry args={[0.012, 0.012, 0.012]} /></mesh>
      </group>
      {boxIn ? (
        <group position={[0.55, 1.315, S.z0 - 0.12]} rotation={[0, 0.25, 0]}>
          <mesh material={M.watchbox} position={[0, 0.04, 0]} castShadow layers={NOINK}><boxGeometry args={[0.18, 0.08, 0.12]} /></mesh>
          <mesh material={M.gold} position={[0, 0.082, 0]} layers={NOINK}><boxGeometry args={[0.04, 0.004, 0.03]} /></mesh>
        </group>
      ) : null}
    </group>
  );
};
/** moonlight through the blinds: a cold spot from the right wall with a striped map (stripes on the floor, the desk, the wall) */
export const MoonLight: React.FC = () => {
  const l = useMemo(() => {
    const s = new THREE.SpotLight("#a8c0ff", 90, 12, 0.7, 0.35, 1.2);
    s.position.set(2.5, 2.0, 0.3); s.target.position.set(-1.2, 0.6, -0.8);
    s.map = blindsMap(); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0005; s.shadow.camera.near = 0.3; s.shadow.camera.layers.enable(NOINK);
    return s;
  }, []);
  return <><primitive object={l} dispose={null} /><primitive object={l.target} dispose={null} /></>;
};
/** the base lighting of the dark study: a cool low fill and the moon */
export const StudyLights: React.FC<{ target: V3 }> = ({ target }) => (
  <>
    <LookRig look="night" background={false} sunWorld={[0.6, 0.5, 0.8]} target={target} shadowSize={3} keyColor="#a8bcf0" keyI={2.2} sky="#38466e" ground="#1c1e28" fillI={1.8} />
    <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.06} />
    <MoonLight />
    <pointLight position={[0.0, 2.4, 0.4]} color="#8aa0d8" intensity={7.0} distance={9} decay={1.3} />
    <pointLight position={[1.0, 1.9, -0.6]} color="#9fb4e8" intensity={4.5} distance={7} decay={1.3} />
    <pointLight position={[-1.4, 1.6, 1.0]} color="#c8d4f8" intensity={3.5} distance={7} decay={1.3} />
  </>
);
/** the flashlight: a warm-white spot from `from` toward `to`, a soft cone of light, its lens */
export const Torch: React.FC<{ from: V3; to: V3; k?: number }> = ({ from, to, k = 1 }) => {
  const l = useMemo(() => {
    const s = new THREE.SpotLight("#fff2d8", 16, 6, 0.38, 0.55, 1.4);
    s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0004; s.shadow.camera.near = 0.1; s.shadow.camera.layers.enable(NOINK);
    return s;
  }, []);
  l.position.set(...from); l.target.position.set(...to); l.intensity = 16 * k;
  const dir = new THREE.Vector3(...to).sub(new THREE.Vector3(...from)), len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#fff2d8", transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), []);
  return (
    <>
      <primitive object={l} dispose={null} /><primitive object={l.target} dispose={null} />
      <mesh position={new THREE.Vector3(...from).addScaledVector(dir, 0.5)} quaternion={q} material={mat} layers={NOINK}><coneGeometry args={[Math.tan(0.38) * len, len, 24, 1, true]} /></mesh>
    </>
  );
};
