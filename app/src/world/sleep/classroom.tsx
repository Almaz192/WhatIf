// What If 05 "No Sleep" (agent B, draft 2): the exam room for "...and ace every exam" - a college classroom on a sunny
// morning where everybody is asleep except him. Ported from the Generations video-04 classroom (gen04/locations/school:
// the CLS box with the windows on the right wall and the daylight from there, the rows of single desks, the e99 desk -
// laminate top, steel book box, tube legs - and the molded plastic chair on a tube frame), re-dressed in the What If
// palette (butter walls, sage wainscot, teal chairs, a burgundy door) and rebuilt with the What If kit (merged parts per
// material, no ink). Metres, y up, floor y = 0. Here the students face +z (the camera side; the board is behind the
// camera), the back wall is at z0 with the clock, a corkboard and the door; the teacher's desk is in the back-left corner.
// Also: the exam paper (in-world "FINAL EXAM" sheet + a red "A+" stamp) and a drool strand.
// Render-safe: geometry / textures / materials are built once per page (memo) during render.
import React from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { memo, rng } from "../util";
import { Parts, V3, box, rbox, cyl, plane, wallWithHoles, std, glow, canvasTex, StaticParts, WallClock } from "./nightsKit";
import { add } from "../ten/motelKit";

const ROOM = { x0: -3.4, x1: 3.4, z0: -3.75, z1: 2.8, H: 2.95 };
export const DESK = { top: 0.72, w: 0.64, d: 0.46, seatH: 0.42, seatD: 0.36 };
/** the sitter sits SEAT_BACK behind the desk centre, facing +z */
const SEAT_BACK = 0.44;
export type ClassSeat = { desk: V3; sit: V3; top: V3 };
/** exam seating, staggered (desk centres x, z): the hero in the middle, two neighbours, a front pair, a back pair */
const SEATS = {
  hero: [0, -0.45], drool: [-0.75, -0.45], snore: [0.8, -0.45],
  frontL: [-0.45, 1.7], frontR: [0.6, 1.75], backL: [-0.5, -1.6], backR: [0.55, -1.6],
} as const;
export type SeatName = keyof typeof SEATS;
export const classSeat = (n: SeatName): ClassSeat => {
  const [x, z] = SEATS[n];
  return { desk: [x, 0, z], sit: [x, 0, z - SEAT_BACK], top: [x, DESK.top, z] };
};
export const CLASSROOM = {
  ...ROOM,
  win: { zs: [-2.5, -0.6, 1.3], w: 1.3, y0: 0.95, y1: 2.45 },
  clock: [-0.15, 1.72, ROOM.z0 + 0.03] as V3,
  teacher: { desk: [-1.15, 0, -3.0] as V3, sit: [-1.15, 0, -3.43] as V3 },
};

// ---------------------------------------------------------------- ported furniture (gen04 desks.tsx, e99 + molded chair)
const put = (P: Parts, k: string, g: THREE.BufferGeometry, m: THREE.Matrix4) => { g.applyMatrix4(m); add(P, k, g); };
const T = (p: V3, rot: V3 = [0, 0, 0]) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1));
const tubeAB = (P: Parts, k: string, r: number, a: V3, b: V3, M: THREE.Matrix4) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  const m = A.clone().add(B).multiplyScalar(0.5);
  g.translate(m.x, m.y, m.z);
  put(P, k, g, M);
};
/** one student desk, desk-local: origin = desk centre on the floor, the sitter on the -z side (book box open toward -z) */
function deskInto(P: Parts, M: THREE.Matrix4) {
  const { top: Tt, w: W, d: D } = DESK;
  const RB = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 2, r);
  put(P, "deskTop", RB(W, 0.028, D, 0.006), T([0, Tt - 0.014, 0]).premultiply(M));
  put(P, "deskEdge", new THREE.BoxGeometry(W + 0.006, 0.02, D + 0.006), T([0, Tt - 0.018, 0]).premultiply(M));
  put(P, "deskBox", new THREE.BoxGeometry(W - 0.06, 0.012, D - 0.08), T([0, Tt - 0.15, 0]).premultiply(M));
  put(P, "deskBox", new THREE.BoxGeometry(W - 0.06, 0.13, 0.012), T([0, Tt - 0.09, D / 2 - 0.05]).premultiply(M));
  for (const x of [-1, 1]) put(P, "deskBox", new THREE.BoxGeometry(0.012, 0.13, D - 0.08), T([x * (W / 2 - 0.03), Tt - 0.09, 0]).premultiply(M));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    put(P, "tube", new THREE.CylinderGeometry(0.012, 0.012, Tt - 0.04, 8), T([x * (W / 2 - 0.035), (Tt - 0.04) / 2, z * (D / 2 - 0.035)]).premultiply(M));
    put(P, "dark", new THREE.CylinderGeometry(0.016, 0.016, 0.02, 8), T([x * (W / 2 - 0.035), 0.01, z * (D / 2 - 0.035)]).premultiply(M));
  }
  for (const x of [-1, 1]) put(P, "tube", new THREE.BoxGeometry(0.016, 0.016, D - 0.07), T([x * (W / 2 - 0.035), 0.16, 0]).premultiply(M));
}
/** the molded plastic chair (one shell seat + back) on a tube frame, chair-local: origin = chair centre, back toward -z */
function chairInto(P: Parts, M: THREE.Matrix4, key = "chair") {
  const H = DESK.seatH, SD = DESK.seatD, SW = 0.4;
  const shell = new THREE.BoxGeometry(SW, 0.02, SD, 6, 1, 6), sp = shell.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i); sp.setY(i, sp.getY(i) + 0.03 * (x / SW) ** 2 * 4 - 0.012 * Math.max(0, z / SD)); }
  shell.computeVertexNormals();
  put(P, key, shell, T([0, H, 0]).premultiply(M));
  const back = new THREE.BoxGeometry(SW - 0.02, 0.26, 0.018, 6, 2, 1), bp = back.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i); bp.setZ(i, bp.getZ(i) - 0.05 * (x / SW) ** 2 * 4); }
  back.computeVertexNormals();
  put(P, key, back, T([0, H + 0.31, -SD / 2 - 0.02], [-0.12, 0, 0]).premultiply(M));
  for (const x of [-1, 1]) {
    tubeAB(P, "tube", 0.01, [x * (SW / 2 - 0.03), 0, SD / 2 - 0.03], [x * (SW / 2 - 0.03), H - 0.012, SD / 2 - 0.05], M);
    tubeAB(P, "tube", 0.01, [x * (SW / 2 - 0.03), 0, -SD / 2 + 0.02], [x * (SW / 2 - 0.03), H + 0.2, -SD / 2 - 0.03], M);
    put(P, "dark", new THREE.CylinderGeometry(0.013, 0.013, 0.015, 8), T([x * (SW / 2 - 0.03), 0.008, SD / 2 - 0.03]).premultiply(M));
    put(P, "dark", new THREE.CylinderGeometry(0.013, 0.013, 0.015, 8), T([x * (SW / 2 - 0.03), 0.008, -SD / 2 + 0.02]).premultiply(M));
  }
}

// ---------------------------------------------------------------- textures
const vctTex = () => canvasTex("sl:cls:vct", 512, 512, (g) => {
  const r = rng(17), n = 4, s = 512 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = (i === 1 && j === 2) || (i === 3 && j === 0) ? "#5f9488" : (i + j) % 2 ? "#e3d6b6" : "#d8caa6"; g.fillRect(i * s, j * s, s, s);
  }
  for (let k = 0; k < 9000; k++) { const c = ["rgba(90,70,50,", "rgba(255,255,255,", "rgba(60,90,80,"][k % 3]; g.fillStyle = `${c}${0.12 * r()})`; g.fillRect(r() * 512, r() * 512, 3, 2); }
  g.strokeStyle = "rgba(60,50,40,0.28)"; g.lineWidth = 2;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); }
}, [1 / 1.2, 1 / 1.2]);
/** butter wall over a sage wainscot (uv in metres: v = height / H) */
const wallTex = () => canvasTex("sl:cls:wall", 256, 1024, (g) => {
  const y = (m: number) => 1024 - (m / ROOM.H) * 1024;
  g.fillStyle = "#f0dfaa"; g.fillRect(0, 0, 256, 1024);
  g.fillStyle = "#7fa58e"; g.fillRect(0, y(1.0), 256, 1024 - y(1.0));
  g.fillStyle = "#f6ecd0"; g.fillRect(0, y(1.05), 256, y(1.0) - y(1.05));
  const r = rng(4);
  for (let k = 0; k < 3000; k++) { g.fillStyle = `rgba(80,60,40,${0.04 * r()})`; g.fillRect(r() * 256, r() * 1024, 2, 2); }
}, [1, 1 / ROOM.H]);
/** the morning view through the windows: blue sky, soft clouds, a green campus lawn and trees, a far brick building */
const viewTex = () => canvasTex("sl:cls:view", 1024, 512, (g) => {
  const r = rng(23);
  const sky = g.createLinearGradient(0, 0, 0, 512); sky.addColorStop(0, "#7fb6e6"); sky.addColorStop(0.6, "#cfe6f2"); sky.addColorStop(1, "#f4f0dc");
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 7; i++) { const x = r() * 1024, yy = 60 + r() * 140; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * 26, yy + (k % 2) * 8, 40 + r() * 20, 18 + r() * 6, 0, 0, Math.PI * 2); g.fill(); } }
  g.fillStyle = "#b8664a"; g.fillRect(560, 250, 300, 170);
  g.fillStyle = "#f4ead0"; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) g.fillRect(580 + i * 46, 270 + j * 48, 26, 30);
  g.fillStyle = "#6fae5a"; g.fillRect(0, 400, 1024, 112);
  for (let i = 0; i < 12; i++) {
    const tx = i * 92 + r() * 40, ty = 330 + r() * 40, tr = 50 + r() * 30;
    g.fillStyle = "#6a4a32"; g.fillRect(tx - 5, ty, 10, 100);
    g.fillStyle = i % 2 ? "#4f8f4a" : "#5fa456";
    for (let n = 0; n < 5; n++) { g.beginPath(); g.arc(tx + (r() - 0.5) * tr, ty - tr * 0.2 + (r() - 0.5) * tr * 0.6, tr * (0.45 + 0.25 * r()), 0, Math.PI * 2); g.fill(); }
  }
}, [1, 1]);
const corkTex = () => canvasTex("sl:cls:cork", 512, 256, (g) => {
  const r = rng(31);
  g.fillStyle = "#c89a62"; g.fillRect(0, 0, 512, 256);
  for (let k = 0; k < 5000; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "90,60,30" : "240,210,160"},${0.25 * r()})`; g.fillRect(r() * 512, r() * 256, 2, 2); }
  const cols = ["#fdf7ea", "#f6d35a", "#9fd0e0", "#f2a6a0", "#fdf7ea", "#b8dca0"];
  for (let i = 0; i < 9; i++) {
    const x = 20 + (i % 5) * 98 + r() * 12, y = 18 + Math.floor(i / 5) * 120 + r() * 14, w = 70 + r() * 16, h = 86 + r() * 10;
    g.save(); g.translate(x + w / 2, y + h / 2); g.rotate((r() - 0.5) * 0.16);
    g.fillStyle = cols[i % cols.length]; g.fillRect(-w / 2, -h / 2, w, h);
    g.fillStyle = "rgba(60,60,70,0.45)"; for (let l = 0; l < 5; l++) g.fillRect(-w / 2 + 8, -h / 2 + 14 + l * 13, w - 16 - (l % 2) * 14, 3);
    g.fillStyle = "#d8433a"; g.beginPath(); g.arc(0, -h / 2 + 5, 5, 0, Math.PI * 2); g.fill();
    g.restore();
  }
}, [1, 1]);

// ---------------------------------------------------------------- materials
const mats = () => memo("sl:cls:mats", () => {
  const M: Record<string, THREE.Material> = {
    floor: new THREE.MeshStandardMaterial({ map: vctTex(), roughness: 0.45 }),
    wall: new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 0.9 }),
    ceil: std("#f2ecdc", 0.95), trim: std("#f6efdc", 0.6), base: std("#4f6f62", 0.6),
    frame: std("#f4efe2", 0.5), glass: std("#dff0ff", 0.05, 0.1, { transparent: true, opacity: 0.12, depthWrite: false }),
    deskTop: std("#e2c79a", 0.55), deskEdge: std("#7a5a44", 0.6), deskBox: std("#8a8e96", 0.55, 0.4), tube: std("#9aa0a8", 0.4, 0.6), dark: std("#2a2a2e", 0.7),
    chair: std("#2f8a83", 0.55), chairB: std("#e2704f", 0.55),
    tDesk: std("#8a5a36", 0.6), tDeskD: std("#5a3a22", 0.6), door: std("#8a3a3e", 0.6), doorFrame: std("#f4efe2", 0.55), knob: std("#d8c088", 0.3, 0.8),
    cork: new THREE.MeshStandardMaterial({ map: corkTex(), roughness: 0.95 }), corkFrame: std("#7a5232", 0.6),
    tube2: glow("#fffaf0", 2.2), fixture: std("#e8e6e0", 0.6), shelf: std("#a07a4a", 0.6),
    book1: std("#c8433a", 0.7), book2: std("#2f6f8a", 0.7), book3: std("#e0a63a", 0.7), book4: std("#4a7a52", 0.7),
    view: new THREE.MeshBasicMaterial({ map: viewTex(), fog: false, toneMapped: true }),
    paper: std("#fbf8ef", 0.85), shade: std("#f2ead8", 0.8),
  };
  return M;
});

function roomParts(): Parts {
  const P: Parts = {}, S = CLASSROOM, W = S.win;
  // floor, ceiling, the back wall (z0), the left wall (x0, the door), the right wall with three windows (x1)
  box(P, "floor", [S.x0 - 0.15, S.x1 + 0.15], [-0.06, 0], [S.z0 - 0.15, S.z1], 1);
  box(P, "ceil", [S.x0 - 0.15, S.x1 + 0.15], [S.H, S.H + 0.05], [S.z0 - 0.15, S.z1], 1);
  box(P, "wall", [S.x0, S.x1], [0, S.H], [S.z0 - 0.15, S.z0], 1);
  box(P, "wall", [S.x0 - 0.15, S.x0], [0, S.H], [S.z0 - 0.15, S.z1], 1);
  wallWithHoles(P, "wall", "x", [S.x1, S.x1 + 0.15], [S.z0 - 0.15, S.z1], S.H, W.zs.map((z) => ({ a: [z - W.w / 2, z + W.w / 2] as [number, number], y: [W.y0, W.y1] as [number, number] })), 1);
  // skirting
  box(P, "base", [S.x0, S.x1], [0, 0.1], [S.z0, S.z0 + 0.02]); box(P, "base", [S.x0, S.x0 + 0.02], [0, 0.1], [S.z0, S.z1]); box(P, "base", [S.x1 - 0.02, S.x1], [0, 0.1], [S.z0, S.z1]);
  // window frames + a mullion each + sills (the glass is a separate faint plane)
  for (const z of W.zs) {
    const a: [number, number] = [z - W.w / 2, z + W.w / 2], t = 0.06, xf: [number, number] = [S.x1 - 0.02, S.x1 + 0.12];
    box(P, "frame", xf, [W.y0, W.y0 + t], a); box(P, "frame", xf, [W.y1 - t, W.y1], a);
    box(P, "frame", xf, [W.y0, W.y1], [a[0], a[0] + t]); box(P, "frame", xf, [W.y0, W.y1], [a[1] - t, a[1]]);
    box(P, "frame", [S.x1 + 0.02, S.x1 + 0.06], [W.y0, W.y1], [z - 0.02, z + 0.02]);
    box(P, "frame", [S.x1 + 0.02, S.x1 + 0.06], [1.72, 1.76], a);
    box(P, "frame", [S.x1 - 0.12, S.x1 + 0.02], [W.y0 - 0.04, W.y0], [a[0] - 0.06, a[1] + 0.06]);
    plane(P, "glass", [S.x1 + 0.05, (W.y0 + W.y1) / 2, z], W.w - 0.1, W.y1 - W.y0 - 0.1, [0, -Math.PI / 2, 0]);
  }
  // back wall: a burgundy door on the right part, a corkboard in the middle-left, a low shelf with books under it
  const dz = S.z0 + 0.02;
  box(P, "doorFrame", [1.75, 2.85], [0, 2.18], [dz, dz + 0.05]); box(P, "door", [1.83, 2.77], [0, 2.1], [dz + 0.02, dz + 0.07]);
  box(P, "glass", [2.12, 2.48], [1.35, 1.85], [dz + 0.075, dz + 0.08]);
  cyl(P, "knob", [1.95, 1.02, dz + 0.07], 0.03, 0.03, 0.05, 12, [Math.PI / 2, 0, 0]);
  box(P, "corkFrame", [0.2, 1.62], [1.1, 1.9], [dz, dz + 0.03]);
  plane(P, "cork", [0.91, 1.5, dz + 0.035], 1.34, 0.72);
  box(P, "shelf", [-3.3, -2.05], [0.0, 0.85], [S.z0, S.z0 + 0.32]);
  for (let i = 0; i < 11; i++) rbox(P, `book${1 + (i % 4)}`, [-3.2 + i * 0.105, 0.86 + 0.12 - 0.02 * (i % 3), S.z0 + 0.16], [0.07, 0.24 - 0.04 * (i % 3), 0.2], 0.006);
  // the ceiling: two rows of fluorescent wrap fixtures (lit tubes)
  for (const x of [-1.4, 1.4]) for (const z of [-2.4, -0.6, 1.2]) {
    box(P, "fixture", [x - 0.14, x + 0.14], [S.H - 0.08, S.H], [z - 0.62, z + 0.62]);
    box(P, "tube2", [x - 0.1, x + 0.1], [S.H - 0.085, S.H - 0.08], [z - 0.58, z + 0.58]);
  }
  // student desks + chairs (teal chairs, a few orange), each a little askew except the hero's
  (Object.keys(SEATS) as SeatName[]).forEach((n, i) => {
    const s = classSeat(n), j = n === "hero" ? 0 : ((i * 7) % 5 - 2) * 0.02;
    deskInto(P, T([s.desk[0], 0, s.desk[2]], [0, j, 0]));
    chairInto(P, T([s.sit[0], 0, s.sit[2] - 0.02], [0, -j, 0]), i % 3 === 2 ? "chairB" : "chair");
  });
  // the teacher's desk (back-left) with a drawer pedestal + her chair (the ported chair, orange)
  const td = S.teacher.desk;
  box(P, "tDesk", [td[0] - 0.7, td[0] + 0.7], [0.72, 0.76], [td[2] - 0.36, td[2] + 0.36]);
  box(P, "tDeskD", [td[0] - 0.68, td[0] + 0.68], [0.08, 0.72], [td[2] + 0.3, td[2] + 0.34]);
  box(P, "tDeskD", [td[0] + 0.3, td[0] + 0.68], [0.0, 0.72], [td[2] - 0.34, td[2] + 0.32]);
  box(P, "tDeskD", [td[0] - 0.68, td[0] - 0.62], [0.0, 0.72], [td[2] - 0.34, td[2] + 0.32]);
  chairInto(P, T([S.teacher.sit[0], 0, S.teacher.sit[2] - 0.02]), "chairB");
  // a stack of exam papers + a mug on her desk
  for (let i = 0; i < 6; i++) box(P, "paper", [td[0] - 0.38, td[0] - 0.12], [0.76 + i * 0.008, 0.766 + i * 0.008], [td[2] - 0.05 + (i % 2) * 0.01, td[2] + 0.28]);
  cyl(P, "book2", [td[0] + 0.42, 0.76, td[2] + 0.05], 0.045, 0.045, 0.1, 14);
  return P;
}

/** the classroom on a sunny morning: low warm sun through the right-wall windows, fluorescent fill, a clock on the back wall */
export const ClassroomMorning: React.FC<{ clockH?: number; clockM?: number }> = ({ clockH = 8, clockM = 5 }) => {
  const S = CLASSROOM, M = mats();
  return (
    <group>
      <StaticParts id="classroom" build={roomParts} mats={M} noCast={["floor", "ceil", "wall", "glass", "tube2", "fixture"]} />
      <WallClock p={S.clock} h={clockH} m={clockM} r={0.21} rim="#2b2622" />
      <mesh position={[S.x1 + 2.6, 1.7, -0.4]} rotation={[0, -Math.PI / 2, 0]} material={M.view}><planeGeometry args={[11, 5.5]} /></mesh>
      <LookRig look="interior" background={false} sunWorld={[1, 0.55, 0.35]} target={[0, 0.8, -0.6]} shadowSize={5} keyColor="#ffe6c2" keyI={2.1} sky="#f4efe8" ground="#9a8a74" fillI={1.0} />
      <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.5} />
      <pointLight position={[0, 2.6, -0.6]} color="#fff6e6" intensity={2.2} distance={8} decay={1.4} />
      <pointLight position={[2.6, 1.7, -0.4]} color="#ffe2b8" intensity={2.4} distance={6} decay={1.4} />
    </group>
  );
};

// ---------------------------------------------------------------- the exam paper and the A+
/** the exam sheet (portrait 0.22 x 0.29): "FINAL EXAM" header, a name line, numbered answers; `fill` 0..1 = how much of it
 *  is written (the hero's fills, the sleepers' stay ~empty) */
const examTex = (fill: number) => canvasTex(`sl:cls:exam:${Math.round(fill * 10)}`, 256, 340, (g) => {
  g.fillStyle = "#fdfbf4"; g.fillRect(0, 0, 256, 340);
  g.fillStyle = "#2a2a30"; g.font = "bold 30px Arial, Helvetica, sans-serif"; g.textAlign = "center"; g.fillText("FINAL EXAM", 128, 40);
  g.fillRect(28, 52, 200, 3);
  g.fillStyle = "rgba(40,40,60,0.5)"; g.fillRect(28, 78, 90, 2); g.fillRect(140, 78, 88, 2);
  const r = rng(Math.round(fill * 10) + 2), n = 9;
  for (let i = 0; i < n; i++) {
    const y = 104 + i * 26;
    g.fillStyle = "#2a2a30"; g.font = "bold 15px Arial, Helvetica, sans-serif"; g.textAlign = "left"; g.fillText(`${i + 1}.`, 26, y + 5);
    if (i / n < fill) { g.fillStyle = "rgba(40,50,110,0.8)"; let x = 50; while (x < 220) { const w = 14 + r() * 30; g.fillRect(x, y - 2 + r() * 3, Math.min(w, 226 - x), 4); x += w + 6; } }
    else { g.fillStyle = "rgba(40,40,60,0.18)"; g.fillRect(50, y + 4, 176, 1.5); }
  }
}, [1, 1]);
const aPlusTex = () => canvasTex("sl:cls:aplus", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = "#e0262a"; g.lineWidth = 12; g.lineCap = "round";
  g.beginPath(); g.ellipse(128, 132, 112, 96, -0.12, 0.2, Math.PI * 2 - 0.1); g.stroke();
  g.fillStyle = "#e0262a"; g.font = "900 148px 'Arial Black', Arial, Helvetica, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.save(); g.translate(128, 136); g.rotate(-0.12); g.fillText("A+", 0, 0); g.restore();
}, [1, 1]);
export const EXAM_SIZE: [number, number] = [0.22, 0.29];
/** an exam sheet (+z = its face; lies flat with rot [-PI/2, 0, yaw]). stamp 0..1 = the red A+ slamming on (big -> 1) */
export const ExamPaper: React.FC<{ p: V3; rot: V3; fill?: number; stamp?: number; scale?: number }> = ({ p, rot, fill = 0, stamp = 0, scale = 1 }) => {
  const m = memo(`sl:cls:examM:${Math.round(fill * 10)}`, () => new THREE.MeshStandardMaterial({ map: examTex(fill), roughness: 0.85, side: THREE.DoubleSide }));
  const ma = memo("sl:cls:aplusM", () => new THREE.MeshBasicMaterial({ map: aPlusTex(), transparent: true, depthWrite: false, toneMapped: false }));
  const k = stamp <= 0 ? 0 : stamp >= 1 ? 1 : 1 + 1.6 * (1 - stamp) ** 2;
  return (
    <group position={p} rotation={rot} scale={scale}>
      <mesh material={m}><planeGeometry args={EXAM_SIZE} /></mesh>
      {stamp > 0 ? <mesh material={ma} position={[0.0, -0.02, 0.003]} scale={k} rotation={[0, 0, 0.05 * (k - 1)]}><planeGeometry args={[0.2, 0.2]} /></mesh> : null}
    </group>
  );
};
/** a pencil (yellow, pink eraser) along +x at p, turned rot */
export const Pencil: React.FC<{ p: V3; rot?: V3 }> = ({ p, rot = [0, 0, 0] }) => {
  const y = memo("sl:cls:pencilY", () => std("#f0b83a", 0.5)), pk = memo("sl:cls:pencilP", () => std("#e88a9a", 0.7)), w = memo("sl:cls:pencilW", () => std("#e8c89a", 0.7)), d = memo("sl:cls:pencilD", () => std("#2a2a2e", 0.5));
  return (
    <group position={p} rotation={rot}>
      <mesh material={y} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.0045, 0.0045, 0.15, 6]} /></mesh>
      <mesh material={pk} position={[-0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.0048, 0.0048, 0.014, 8]} /></mesh>
      <mesh material={w} position={[0.083, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.0045, 0.018, 8]} /></mesh>
      <mesh material={d} position={[0.093, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.0016, 0.005, 6]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- drool
/** a glossy drool strand from the mouth corner `a` down to the desk point `b`, swinging a little, + a small puddle */
export const Drool: React.FC<{ a: V3; b: V3; f: number; k?: number }> = ({ a, b, f, k = 1 }) => {
  const m = memo("sl:cls:drool", () => new THREE.MeshStandardMaterial({ color: "#cfeaff", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85, emissive: new THREE.Color("#9fd0ff"), emissiveIntensity: 0.35 }));
  if (k <= 0) return null;
  const N = 8, sw = Math.sin(f * 0.25) * 0.008;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, y = a[1] + (b[1] - a[1]) * u * k;
    pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * u + sw * Math.sin(Math.PI * u), y, a[2] + (b[2] - a[2]) * u));
  }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.0045, 6, false);
  return (
    <group>
      <mesh geometry={g} material={m} />
      <mesh material={m} position={[b[0], b[1] + 0.002, b[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[k, k, 1]}><circleGeometry args={[0.03, 16]} /></mesh>
      <mesh material={m} position={pts[N]} scale={0.011 * (0.8 + 0.2 * Math.sin(f * 0.4))}><sphereGeometry args={[1, 10, 8]} /></mesh>
    </group>
  );
};
void glow;
