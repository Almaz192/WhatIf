// What If 05 "No Sleep" (agent C, draft 2): the props of the "Every goal, checked. You're rich. You're happy." beat.
//   <GoalsKitchen>  the family's kitchen in the morning sun (local metres, floor y = 0, seen from +z): a mint retro
//                   fridge against the back wall (its door = the plane z = 0, x in [-0.42, 0.42]), sage cabinets and a
//                   butcher-block counter each side, cream subway tiles, a window right of the fridge onto a sunny
//                   back garden; on the fridge door: the daughter's crayon drawing, a wedding snapshot, magnets.
//   <GoalsList>     the hand-written LIFE GOALS list (a yellow notepad page held by four magnets) with a check box at
//                   the END of every line; `ticks[i]` 0..1 draws the green marker tick of line i (a ribbon that grows
//                   along the stroke). GOALS / goalBox(i) / tickTip(i, u) give the shot where the pen tip is.
//   <Marker>        a marker pen between two world points (tip -> grip end), cap off.
//   <GiftBow>       the big red bow (+ ribbon) on top of the new car; <KeyRing> the car keys.
// Render-safe: geometry and textures built once (memo); the tick ribbons are cached per quantised progress.
import React, { useMemo } from "react";
import * as THREE from "three";
import { usePBR } from "../../engine/assets";
import { memo } from "../util";
import { Parts, V3, box, wbox, rbox, cyl, rod, sph, panel, std, PartsMesh, canvasTex, grain, rnd } from "./houseKit";

const TEX = "last/home/tex";
const FLOOR = "inv/arena/wood_floor";
const useWall = (color: string) => usePBR({ albedo: `${TEX}/painted_plaster_wall/color.jpg`, normal: `${TEX}/painted_plaster_wall/normal_gl.jpg`, repeat: [0.45, 0.45], color, roughnessValue: 0.95, metalness: 0, normalScale: 0.45 });
const useFloor = (color: string) => usePBR({ albedo: `${FLOOR}/color.jpg`, normal: `${FLOOR}/normal_gl.jpg`, arm: `${FLOOR}/arm.jpg`, repeat: [0.7, 0.7], color, metalness: 0, normalScale: 0.5, roughnessValue: 0.85 });

// ================================================================ the list
/** the paper (metres) and its texture (px): 0.40 x 0.54 m page */
export const PAGE = { w: 0.40, h: 0.5414, px: 2560 };
const TW = 1024, TH = 1386;
export const GOALS = ["LEARN GUITAR", "ACE EVERY EXAM", "GET RIPPED", "MARRY HER", "HAVE A KID", "DREAM HOUSE", "GET RICH"];
const ROW0 = 352, ROWH = 142, BOXX = 900, BOX = 74;
/** centre of the check box of line i, page-local metres (x right, y up, page centre = 0) */
export const goalBox = (i: number): [number, number] => [BOXX / PAGE.px - PAGE.w / 2, PAGE.h / 2 - (ROW0 + ROWH * i) / PAGE.px];
// the tick stroke in px around the box centre (screen y down): a short dip, then a long flick up past the box
const TICK: [number, number][] = [[-34, -6], [-20, 8], [-6, 26], [16, -6], [40, -44], [62, -78]];
const tickPts = (i: number) => {
  const [cx, cy] = goalBox(i);
  return TICK.map(([x, y]) => new THREE.Vector2(cx + x / PAGE.px, cy - y / PAGE.px));
};
const tickLen = memo("hsGoals:tickLen", () => { let L = 0; for (let k = 1; k < TICK.length; k++) L += Math.hypot(TICK[k][0] - TICK[k - 1][0], TICK[k][1] - TICK[k - 1][1]); return L; });
/** the point of the tick of line i at stroke progress u (page-local metres) */
export const tickTip = (i: number, u: number): [number, number] => {
  const P = tickPts(i);
  let want = Math.min(1, Math.max(0, u)) * tickLen / PAGE.px;
  for (let k = 1; k < P.length; k++) {
    const d = P[k].distanceTo(P[k - 1]);
    if (want <= d || k === P.length - 1) { const t = Math.min(1, want / d); return [P[k - 1].x + (P[k].x - P[k - 1].x) * t, P[k - 1].y + (P[k].y - P[k - 1].y) * t]; }
    want -= d;
  }
  return [P[P.length - 1].x, P[P.length - 1].y];
};

/** a wobbly hand-drawn line */
const wobble = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, seed: number, amp = 2.5) => {
  const n = 8;
  g.beginPath();
  for (let k = 0; k <= n; k++) {
    const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    const o = Math.sin(t * 9 + seed) * amp * (rnd(seed + k) - 0.3);
    if (k === 0) g.moveTo(x + o * 0.3, y + o); else g.lineTo(x + o * 0.3, y + o);
  }
  g.stroke();
};
const pageTex = () => canvasTex("goalsPage", TW, TH, (g) => {
  // a yellow legal-pad page: pale blue rules, a red margin line, a ragged torn top edge
  g.fillStyle = "#fbf0a8"; g.fillRect(0, 0, TW, TH);
  const vig = g.createRadialGradient(TW / 2, TH / 2, 200, TW / 2, TH / 2, 900); vig.addColorStop(0, "rgba(255,255,255,0.12)"); vig.addColorStop(1, "rgba(160,120,40,0.12)");
  g.fillStyle = vig; g.fillRect(0, 0, TW, TH);
  g.strokeStyle = "rgba(90,140,200,0.55)"; g.lineWidth = 3;
  for (let y = ROW0 + 48; y < TH - 20; y += ROWH) { g.beginPath(); g.moveTo(0, y); g.lineTo(TW, y); g.stroke(); }
  g.beginPath(); g.moveTo(0, 230); g.lineTo(TW, 230); g.stroke();
  g.strokeStyle = "rgba(214,70,70,0.6)"; g.lineWidth = 4; g.beginPath(); g.moveTo(58, 0); g.lineTo(58, TH); g.stroke();
  // the title, a thick red marker with a double wobbly underline
  g.textAlign = "left"; g.textBaseline = "alphabetic"; g.lineJoin = "round";
  g.font = "150px 'Patrick Hand', sans-serif";
  g.fillStyle = "#cf3a2c"; g.strokeStyle = "#cf3a2c"; g.lineWidth = 7;
  g.strokeText("LIFE GOALS", 96, 178); g.fillText("LIFE GOALS", 96, 178);
  g.lineWidth = 9; g.lineCap = "round"; wobble(g, 96, 202, 760, 198, 3, 3); g.lineWidth = 6; wobble(g, 120, 222, 700, 220, 7, 2.5);
  // the lines: blue marker words, a hand-drawn box at the end of each
  g.font = "106px 'Patrick Hand', sans-serif";
  GOALS.forEach((t, i) => {
    const y = ROW0 + ROWH * i;
    g.fillStyle = "#1f3f95"; g.strokeStyle = "#1f3f95"; g.lineWidth = 4.5;
    const x = 92 + (rnd(i + 40) - 0.5) * 10, yy = y + 32 + (rnd(i + 41) - 0.5) * 6;
    g.save(); g.translate(x, yy); g.rotate((rnd(i + 42) - 0.5) * 0.02);
    g.strokeText(t, 0, 0); g.fillText(t, 0, 0);
    g.restore();
    if (t === "MARRY HER") {
      // a little red heart after it
      const hx = x + g.measureText(t).width + 46, hy = yy - 30;
      g.fillStyle = "#d8432f"; g.beginPath();
      g.moveTo(hx, hy + 22); g.bezierCurveTo(hx - 40, hy - 4, hx - 22, hy - 34, hx, hy - 14); g.bezierCurveTo(hx + 22, hy - 34, hx + 40, hy - 4, hx, hy + 22); g.fill();
    }
    // the box
    g.strokeStyle = "#1f3f95"; g.lineWidth = 7; g.lineCap = "round";
    const b = BOX / 2, cx = BOXX, cy = y;
    wobble(g, cx - b, cy - b, cx + b, cy - b + 2, i * 4 + 1, 2);
    wobble(g, cx + b, cy - b, cx + b - 2, cy + b, i * 4 + 2, 2);
    wobble(g, cx + b, cy + b, cx - b, cy + b - 1, i * 4 + 3, 2);
    wobble(g, cx - b, cy + b, cx - b + 1, cy - b, i * 4 + 4, 2);
  });
  grain(g, TW, TH, 9000, 0.05, 11);
  // the torn top edge (transparent bites) - drawn last
  g.globalCompositeOperation = "destination-out";
  for (let x = 0; x < TW; x += 14) { g.beginPath(); g.arc(x + 7, -3 + rnd(x) * 6, 7 + rnd(x + 1) * 4, 0, Math.PI * 2); g.fill(); }
  g.globalCompositeOperation = "source-over";
});

/** the tick ribbon of line i at progress u (0..1), page-local, quantised and cached */
const TICK_W = 0.0085;
const tickGeo = (i: number, u: number) => {
  const q = Math.round(Math.min(1, Math.max(0, u)) * 48);
  return memo(`hsGoals:tick:${i}:${q}`, () => {
    const P = tickPts(i), L = (tickLen / PAGE.px) * (q / 48);
    // resample the polyline every 2 mm up to length L
    const pts: THREE.Vector2[] = [P[0].clone()];
    let acc = 0;
    for (let k = 1; k < P.length && acc < L; k++) {
      const a = P[k - 1], b = P[k], d = a.distanceTo(b);
      const steps = Math.max(1, Math.ceil(d / 0.002));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps, l = acc + d * t;
        if (l > L) { pts.push(a.clone().lerp(b, (L - acc) / d)); acc = L; break; }
        pts.push(a.clone().lerp(b, t));
      }
      if (acc < L) acc += d;
    }
    const pos: number[] = [];
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1], dir = b.clone().sub(a);
      if (dir.lengthSq() < 1e-10) continue;
      dir.normalize();
      // the marker nib: a little thicker in the middle of the stroke
      const t = (k + 0.5) / Math.max(1, pts.length - 1), w = TICK_W * (0.8 + 0.35 * Math.sin(Math.PI * t)) / 2;
      const n = new THREE.Vector2(-dir.y, dir.x).multiplyScalar(w);
      const A0 = a.clone().add(n), A1 = a.clone().sub(n), B0 = b.clone().add(n), B1 = b.clone().sub(n);
      pos.push(A0.x, A0.y, 0, A1.x, A1.y, 0, B0.x, B0.y, 0, A1.x, A1.y, 0, B1.x, B1.y, 0, B0.x, B0.y, 0);
    }
    // round caps (small discs) at both ends of what is drawn
    const cap = (c: THREE.Vector2) => { for (let s = 0; s < 12; s++) { const a0 = (s / 12) * Math.PI * 2, a1 = ((s + 1) / 12) * Math.PI * 2, r = TICK_W * 0.45; pos.push(c.x, c.y, 0, c.x + Math.cos(a0) * r, c.y + Math.sin(a0) * r, 0, c.x + Math.cos(a1) * r, c.y + Math.sin(a1) * r, 0); } };
    if (pts.length > 1) { cap(pts[0]); cap(pts[pts.length - 1]); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos.length ? pos : [0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
    g.computeVertexNormals();
    return g;
  });
};

const MAG_COLS = ["#e2704f", "#3d7fc4", "#f2c14e", "#7cb36a"];
/** the LIFE GOALS page on the fridge: centre `pos`, facing +z; `ticks` = progress of each line's tick */
export const GoalsList: React.FC<{ pos: V3; ticks: number[] }> = ({ pos, ticks }) => {
  const mats = useMemo(() => ({
    page: new THREE.MeshStandardMaterial({ map: pageTex(), roughness: 0.9, transparent: true, alphaTest: 0.5 }),
    tick: new THREE.MeshStandardMaterial({ color: "#1c9a4e", roughness: 0.55, side: THREE.DoubleSide }),
    mags: MAG_COLS.map((c) => std(c, 0.35)),
  }), []);
  const pageG = memo("hsGoals:pageG", () => new THREE.PlaneGeometry(PAGE.w, PAGE.h));
  const magG = memo("hsGoals:magG", () => { const g = new THREE.CylinderGeometry(0.019, 0.021, 0.012, 24); g.rotateX(Math.PI / 2); return g; });
  const corners: [number, number][] = [[-PAGE.w / 2 + 0.03, PAGE.h / 2 - 0.035], [PAGE.w / 2 - 0.03, PAGE.h / 2 - 0.035], [-PAGE.w / 2 + 0.03, -PAGE.h / 2 + 0.03], [PAGE.w / 2 - 0.03, -PAGE.h / 2 + 0.03]];
  return (
    <group position={pos} rotation={[0, 0, 0.012]}>
      <mesh geometry={pageG} material={mats.page} receiveShadow />
      {ticks.map((u, i) => (u > 0.001 ? <mesh key={i} geometry={tickGeo(i, u)} material={mats.tick} position={[0, 0, 0.005]} /> : null))}
      {corners.map(([x, y], i) => <mesh key={i} geometry={magG} material={mats.mags[i]} position={[x, y, 0.009]} castShadow />)}
    </group>
  );
};

/** a marker pen from the tip (on the paper) toward `toward` (the grip), length 0.135 m */
export const Marker: React.FC<{ tip: V3; toward: V3 }> = ({ tip, toward }) => {
  const mats = useMemo(() => ({ body: std("#f4f1ea", 0.4), band: std("#1c9a4e", 0.4), nib: std("#16733c", 0.7) }), []);
  const d = new THREE.Vector3(toward[0] - tip[0], toward[1] - tip[1], toward[2] - tip[2]).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  return (
    <group position={tip} quaternion={q}>
      <mesh material={mats.nib} position={[0, 0.006, 0]}><cylinderGeometry args={[0.0045, 0.002, 0.012, 10]} /></mesh>
      <mesh material={mats.body} position={[0, 0.02, 0]} castShadow><cylinderGeometry args={[0.0085, 0.006, 0.018, 14]} /></mesh>
      <mesh material={mats.body} position={[0, 0.075, 0]} castShadow><cylinderGeometry args={[0.0095, 0.0095, 0.095, 14]} /></mesh>
      <mesh material={mats.band} position={[0, 0.118, 0]} castShadow><cylinderGeometry args={[0.0098, 0.0098, 0.018, 14]} /></mesh>
    </group>
  );
};

// ================================================================ the kitchen
export const GK = {
  fridge: { x0: -0.42, x1: 0.42, d: 0.72, h: 1.86 },
  back: -0.74,                         // back wall plane (its face)
  counterY: 0.92, counterD: 0.64,
  win: { x0: 0.95, x1: 2.05, y0: 1.08, y1: 2.08 },
  page: [-0.1, 1.36, 0.008] as V3,    // centre of the LIFE GOALS page (on the fridge door, 8 mm proud)
};
/** the daughter's crayon drawing: our house, a sun, three stick people holding hands */
const drawingTex = () => canvasTex("goalsDrawing", 512, 384, (g) => {
  g.fillStyle = "#fdfbf4"; g.fillRect(0, 0, 512, 384);
  g.lineCap = "round"; g.lineJoin = "round";
  const sc = (c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; };
  g.fillStyle = "#f6c544"; g.beginPath(); g.arc(430, 70, 40, 0, Math.PI * 2); g.fill();
  sc("#f6a63c", 6); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; g.beginPath(); g.moveTo(430 + Math.cos(a) * 52, 70 + Math.sin(a) * 52); g.lineTo(430 + Math.cos(a) * 72, 70 + Math.sin(a) * 72); g.stroke(); }
  sc("#d8432f", 9); g.beginPath(); g.moveTo(40, 170); g.lineTo(130, 90); g.lineTo(220, 170); g.stroke();
  sc("#3d7fc4", 8); g.strokeRect(58, 170, 145, 120); sc("#8a5a2e", 8); g.strokeRect(112, 225, 36, 65);
  sc("#3f9a4a", 10); g.beginPath(); g.moveTo(0, 330); for (let x = 0; x <= 512; x += 32) g.lineTo(x, 330 + Math.sin(x * 0.2) * 6); g.stroke();
  const stick = (x: number, h: number, c: string) => {
    sc(c, 7); g.beginPath(); g.arc(x, 330 - h, h * 0.18, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(x, 330 - h * 0.82); g.lineTo(x, 330 - h * 0.35); g.lineTo(x - h * 0.15, 330); g.moveTo(x, 330 - h * 0.35); g.lineTo(x + h * 0.15, 330); g.stroke();
    g.beginPath(); g.moveTo(x - h * 0.26, 330 - h * 0.6); g.lineTo(x + h * 0.26, 330 - h * 0.6); g.stroke();
  };
  stick(285, 150, "#e2704f"); stick(360, 100, "#e46aa0"); stick(430, 142, "#7a5ab8");
  grain(g, 512, 384, 2500, 0.05, 4);
});
/** a small wedding snapshot (white border): two figures under an arch, warm */
const photoTex = () => canvasTex("goalsPhoto", 256, 300, (g) => {
  g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, 256, 300);
  const sky = g.createLinearGradient(0, 16, 0, 230); sky.addColorStop(0, "#f2b27a"); sky.addColorStop(1, "#f8dcae");
  g.fillStyle = sky; g.fillRect(16, 16, 224, 214);
  g.fillStyle = "#7fae5c"; g.fillRect(16, 190, 224, 40);
  g.strokeStyle = "#f4c6cf"; g.lineWidth = 12; g.beginPath(); g.arc(128, 150, 82, Math.PI, 0); g.stroke();
  g.fillStyle = "#2c3a56"; g.fillRect(92, 120, 30, 72); g.fillStyle = "#f1c6a2"; g.beginPath(); g.arc(107, 106, 15, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#fbf6ec"; g.beginPath(); g.moveTo(140, 120); g.lineTo(170, 120); g.lineTo(178, 192); g.lineTo(132, 192); g.fill();
  g.fillStyle = "#eab58f"; g.beginPath(); g.arc(155, 106, 14, 0, Math.PI * 2); g.fill();
  grain(g, 256, 300, 1500, 0.05, 6);
});
/** the sunny back garden behind the kitchen window: lawn, a fence, a maple, blue sky */
const gardenTex = () => canvasTex("goalsGarden", 1024, 768, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 500); sky.addColorStop(0, "#7fb3e6"); sky.addColorStop(1, "#d6e8f2");
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 520);
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(255,255,255,0.8)"; g.beginPath(); g.ellipse(100 + i * 170 + rnd(i) * 60, 90 + rnd(i + 3) * 80, 70 + rnd(i + 5) * 40, 22, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#5e8c46"; for (let x = -20; x < 1050; x += 60) { g.beginPath(); g.arc(x, 430 - rnd(x) * 50, 50 + rnd(x + 2) * 30, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#86b25a"; g.fillRect(0, 470, 1024, 300);
  g.fillStyle = "#f4efe2"; for (let x = 0; x < 1024; x += 44) g.fillRect(x, 400, 30, 110); g.fillRect(0, 430, 1024, 12); g.fillRect(0, 480, 1024, 12);
  g.fillStyle = "#6e4e34"; g.fillRect(700, 250, 26, 260);
  g.fillStyle = "#4f8a3c"; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(713 + (rnd(k + 60) - 0.5) * 220, 210 + (rnd(k + 61) - 0.5) * 140, 70 + rnd(k + 62) * 30, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#e46a6a"; for (let k = 0; k < 30; k++) { g.beginPath(); g.arc(rnd(k + 90) * 1024, 540 + rnd(k + 91) * 60, 7, 0, Math.PI * 2); g.fill(); }
  grain(g, 1024, 768, 12000, 0.05, 9);
});
/** cream subway tiles (metre UVs: one texture = 0.6 x 0.3 m) */
const tileTex = () => canvasTex("goalsTiles", 512, 256, (g) => {
  g.fillStyle = "#d9d2c2"; g.fillRect(0, 0, 512, 256);
  for (let r = 0; r < 4; r++) for (let c = -1; c < 5; c++) {
    const x = c * 128 + (r % 2) * 64, y = r * 64;
    g.fillStyle = `rgb(${244 - rnd(r * 9 + c) * 10},${238 - rnd(r * 9 + c + 1) * 8},${224 - rnd(r * 9 + c + 2) * 8})`;
    g.fillRect(x + 3, y + 3, 122, 58);
  }
  grain(g, 512, 256, 3000, 0.04, 2);
}, [1, 1]);

const kitchenParts = (): Parts => {
  const P: Parts = {}, F = GK.fridge, zb = GK.back, cy = GK.counterY, cd = GK.counterD, w = GK.win;
  // the fridge: a rounded mint body, a slim door gap low down (freezer drawer), a long chrome handle on the left
  rbox(P, "fridge", [F.x0, F.x1], [0.03, F.h], [-F.d, 0], 0.05);
  box(P, "gap", [F.x0 + 0.03, F.x1 - 0.03], [0.5, 0.512], [-0.004, 0.003]);
  rod(P, "chrome", [F.x0 + 0.06, 0.62, 0.045], [F.x0 + 0.06, 1.62, 0.045], 0.013);
  for (const y of [0.62, 1.62]) rod(P, "chrome", [F.x0 + 0.06, y, 0], [F.x0 + 0.06, y, 0.05], 0.011);
  rod(P, "chrome", [F.x0 + 0.08, 0.36, 0.035], [F.x1 - 0.08, 0.36, 0.035], 0.011);
  box(P, "dark", [F.x0 + 0.02, F.x1 - 0.02], [0, 0.03], [-F.d + 0.05, -0.04]);
  // cabinets: base runs both sides, a butcher-block worktop, uppers on the left, the window on the right
  for (const [x0, x1] of [[-2.6, F.x0 - 0.02], [F.x1 + 0.02, 2.8]] as [number, number][]) {
    box(P, "cab", [x0, x1], [0.1, cy - 0.04], [zb, zb + cd - 0.03]);
    box(P, "kick", [x0, x1], [0, 0.1], [zb, zb + cd - 0.09]);
    box(P, "top", [x0 - 0.01, x1 + 0.01], [cy - 0.04, cy], [zb, zb + cd + 0.02]);
    for (let x = x0 + 0.02; x < x1 - 0.2; x += 0.5) {
      const xe = Math.min(x1 - 0.02, x + 0.48);
      box(P, "cabDoor", [x + 0.01, xe - 0.01], [0.14, cy - 0.1], [zb + cd - 0.03, zb + cd - 0.01]);
      rod(P, "chrome", [xe - 0.06, cy - 0.2, zb + cd + 0.005], [xe - 0.06, cy - 0.34, zb + cd + 0.005], 0.007);
    }
  }
  box(P, "cab", [-2.6, F.x0 - 0.02], [1.5, 2.3], [zb, zb + 0.36]);
  for (let x = -2.58; x < F.x0 - 0.2; x += 0.5) box(P, "cabDoor", [x + 0.01, Math.min(F.x0 - 0.04, x + 0.48) - 0.01], [1.53, 2.27], [zb + 0.36, zb + 0.38]);
  box(P, "cab", [F.x0 - 0.02, F.x1 + 0.02], [F.h + 0.06, 2.3], [zb, zb + 0.4]);
  box(P, "cabDoor", [F.x0, F.x1], [F.h + 0.08, 2.28], [zb + 0.4, zb + 0.42]);
  // tiles between the worktop and the uppers / window
  wbox(P, "tiles", [-2.6, F.x0 - 0.02], [cy, 1.5], [zb, zb + 0.008]);
  wbox(P, "tiles", [F.x1 + 0.02, 2.8], [cy, w.y0 - 0.06], [zb, zb + 0.008]);
  // the window: frame, sill, a cross bar
  box(P, "trim", [w.x0 - 0.06, w.x1 + 0.06], [w.y0 - 0.06, w.y0], [zb, zb + 0.06]);
  box(P, "trim", [w.x0 - 0.06, w.x1 + 0.06], [w.y1, w.y1 + 0.06], [zb, zb + 0.03]);
  box(P, "trim", [w.x0 - 0.06, w.x0], [w.y0, w.y1], [zb, zb + 0.03]);
  box(P, "trim", [w.x1, w.x1 + 0.06], [w.y0, w.y1], [zb, zb + 0.03]);
  box(P, "trim", [(w.x0 + w.x1) / 2 - 0.02, (w.x0 + w.x1) / 2 + 0.02], [w.y0, w.y1], [zb - 0.03, zb - 0.01]);
  box(P, "trim", [w.x0, w.x1], [(w.y0 + w.y1) / 2 - 0.02, (w.y0 + w.y1) / 2 + 0.02], [zb - 0.03, zb - 0.01]);
  // props on the counters: a pot of herbs on the sill, a fruit bowl, a kettle, a jar of utensils
  cyl(P, "pot", [1.25, w.y0, zb + 0.03], 0.055, 0.07, 0.1);
  sph(P, "herb", [1.25, w.y0 + 0.16, zb + 0.03], 0.09, [1, 0.8, 0.8]);
  cyl(P, "pot", [1.78, w.y0, zb + 0.03], 0.05, 0.06, 0.09);
  sph(P, "herb", [1.78, w.y0 + 0.14, zb + 0.03], 0.075, [1, 0.9, 0.8]);
  cyl(P, "bowl", [0.85, cy, zb + 0.3], 0.07, 0.13, 0.08);
  sph(P, "fruitR", [0.81, cy + 0.1, zb + 0.29], 0.04); sph(P, "fruitY", [0.89, cy + 0.1, zb + 0.32], 0.042, [1.3, 0.9, 0.9]); sph(P, "fruitG", [0.86, cy + 0.12, zb + 0.24], 0.038);
  cyl(P, "kettle", [-0.85, cy, zb + 0.25], 0.1, 0.08, 0.2);
  cyl(P, "jar", [-1.25, cy, zb + 0.18], 0.06, 0.06, 0.16);
  for (let k = 0; k < 4; k++) rod(P, "wood", [-1.25 + (k - 1.5) * 0.02, cy + 0.1, zb + 0.18], [-1.25 + (k - 1.5) * 0.045, cy + 0.33, zb + 0.18 + (k % 2) * 0.02], 0.007);
  // the fridge door: the crayon drawing low right, the wedding snapshot top right (each 6 mm proud), magnets
  panel(P, "drawing", [0.2, 0.86, 0.006], 0.26, 0.195, 0);
  panel(P, "photo", [0.27, 1.7, 0.006], 0.1, 0.117, 0);
  return P;
};

/** the kitchen; `sun` 0..1 scales the sunbeam lights (they are part of the set: a key through the window) */
export const GoalsKitchen: React.FC = () => {
  const wallM = useWall("#f2e2c4"), floorM = useFloor("#c9a27a");
  const mats = useMemo(() => {
    const tiles = new THREE.MeshStandardMaterial({ map: tileTex(), roughness: 0.35 });
    tiles.map!.repeat.set(1 / 0.6, 1 / 0.3);
    const m: Record<string, THREE.Material> = {
      fridge: new THREE.MeshPhysicalMaterial({ color: "#bfe6d6", roughness: 0.32, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
      gap: std("#5a6a64", 0.8), chrome: std("#d8dcdc", 0.2, 0.9), dark: std("#2a2a2a", 0.9),
      cab: std("#93a888", 0.7), cabDoor: std("#9db293", 0.65), kick: std("#6f8064", 0.8), top: std("#c48b56", 0.5),
      tiles, trim: std("#f6f1e6", 0.5), pot: std("#c8643c", 0.7), herb: std("#5f9a46", 0.9), bowl: std("#f0ebe0", 0.4),
      fruitR: std("#d8432f", 0.45), fruitY: std("#f2c14e", 0.45), fruitG: std("#8cbf4a", 0.45), kettle: std("#e2704f", 0.3, 0.2), jar: std("#e8e0cc", 0.5), wood: std("#b07a4a", 0.7),
      drawing: new THREE.MeshStandardMaterial({ map: drawingTex(), roughness: 0.9 }),
      photo: new THREE.MeshStandardMaterial({ map: photoTex(), roughness: 0.5 }),
    };
    return m;
  }, []);
  const garden = useMemo(() => new THREE.MeshBasicMaterial({ map: gardenTex(), toneMapped: true, fog: false }), []);
  const w = GK.win, zb = GK.back;
  if (!wallM || !floorM) return null;
  return (
    <group>
      <PartsMesh id="goalsKitchen" build={kitchenParts} mat={(k) => mats[k] ?? null} noCast={["tiles", "drawing", "photo", "gap"]} />
      {/* back wall with the window hole (4 boxes), side wall on the left, floor, ceiling */}
      <mesh material={wallM} position={[(-3 + w.x0 - 0.06) / 2, 1.35, zb - 0.06]} receiveShadow><boxGeometry args={[w.x0 - 0.06 + 3, 2.7, 0.12]} /></mesh>
      <mesh material={wallM} position={[(w.x1 + 0.06 + 3.4) / 2, 1.35, zb - 0.06]} receiveShadow><boxGeometry args={[3.4 - w.x1 - 0.06, 2.7, 0.12]} /></mesh>
      <mesh material={wallM} position={[(w.x0 + w.x1) / 2, (w.y0 - 0.06) / 2, zb - 0.06]} receiveShadow><boxGeometry args={[w.x1 - w.x0 + 0.12, w.y0 - 0.06, 0.12]} /></mesh>
      <mesh material={wallM} position={[(w.x0 + w.x1) / 2, (w.y1 + 0.06 + 2.7) / 2, zb - 0.06]} receiveShadow><boxGeometry args={[w.x1 - w.x0 + 0.12, 2.7 - w.y1 - 0.06, 0.12]} /></mesh>
      <mesh material={wallM} position={[-2.66, 1.35, 1.5]} receiveShadow><boxGeometry args={[0.12, 2.7, 4.6]} /></mesh>
      <mesh material={floorM} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1.5]} receiveShadow><planeGeometry args={[7, 5]} /></mesh>
      <mesh material={wallM} rotation={[Math.PI / 2, 0, 0]} position={[0, 2.7, 1.5]}><planeGeometry args={[7, 5]} /></mesh>
      {/* the garden outside the window (a painted plane 3 m out) */}
      <mesh material={garden} position={[(w.x0 + w.x1) / 2 + 0.3, 1.5, zb - 3.2]}><planeGeometry args={[5.6, 4.2]} /></mesh>
    </group>
  );
};

// ================================================================ the new car's bow and keys
/** a big glossy red gift bow with ribbons over the roof; `pos` = the top of the roof, the ribbons run along x and z */
export const GiftBow: React.FC<{ pos: V3; yaw?: number; s?: number; roofL?: number; roofW?: number }> = ({ pos, yaw = 0, s = 1, roofL = 1.2, roofW = 1.3 }) => {
  const m = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#d4202a", roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15, sheen: 0.4 }), []);
  const loop = memo("hsGoals:bowLoop", () => { const g = new THREE.TorusGeometry(0.2, 0.05, 12, 32); g.scale(1, 0.62, 0.55); return g; });
  return (
    <group position={pos} rotation={[0, yaw, 0]} scale={s}>
      <mesh material={m} position={[0, 0.012, 0]} castShadow><boxGeometry args={[roofL, 0.024, 0.16]} /></mesh>
      <mesh material={m} position={[0, 0.014, 0]} castShadow><boxGeometry args={[0.16, 0.026, roofW]} /></mesh>
      {[[-1, 0.3], [1, -0.3], [-1, -0.25], [1, 0.25]].map(([sx, ry], i) => (
        <mesh key={i} geometry={loop} material={m} position={[sx * 0.17, 0.2 - (i > 1 ? 0.04 : 0), (i > 1 ? -0.06 : 0.05)]} rotation={[0, ry + (i > 1 ? 0.5 : 0), sx * -0.45]} castShadow />
      ))}
      <mesh material={m} position={[0, 0.17, 0]} castShadow><sphereGeometry args={[0.075, 16, 12]} /></mesh>
      {[[-1, 0.6], [1, -0.5]].map(([sx, r], i) => (
        <mesh key={`t${i}`} material={m} position={[sx * 0.11, 0.1, 0.16]} rotation={[0.5, r, sx * 0.4]} castShadow><boxGeometry args={[0.07, 0.24, 0.012]} /></mesh>
      ))}
    </group>
  );
};
/** the car keys on a ring: the ring centre at `pos`, turned by `spin` (rad) about the axis `axis` (the finger) */
export const KeyRing: React.FC<{ pos: V3; spin: number; tilt?: number; yaw?: number; s?: number }> = ({ pos, spin, tilt = 0, yaw = 0, s = 1 }) => {
  const mats = useMemo(() => ({ metal: std("#d6d8d8", 0.25, 0.9), fob: std("#1e1f22", 0.4), btn: std("#c8463a", 0.4), tag: std("#e2704f", 0.6) }), []);
  return (
    <group position={pos} rotation={[tilt, yaw, 0]} scale={s}>
      <group rotation={[0, 0, spin]}>
        <mesh material={mats.metal}><torusGeometry args={[0.022, 0.003, 8, 24]} /></mesh>
        <group position={[0, -0.05, 0]}>
          <mesh material={mats.fob} castShadow><boxGeometry args={[0.034, 0.058, 0.014]} /></mesh>
          <mesh material={mats.btn} position={[0, 0.008, 0.008]}><boxGeometry args={[0.014, 0.01, 0.004]} /></mesh>
        </group>
        <mesh material={mats.metal} position={[0.03, -0.035, 0]} rotation={[0, 0, 0.6]} castShadow><boxGeometry args={[0.012, 0.05, 0.003]} /></mesh>
        <mesh material={mats.tag} position={[-0.03, -0.03, 0]} rotation={[0, 0, -0.5]} castShadow><boxGeometry args={[0.022, 0.034, 0.005]} /></mesh>
      </group>
    </group>
  );
};
