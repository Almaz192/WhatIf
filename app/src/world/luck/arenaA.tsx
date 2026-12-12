// What If 08 "Infinite Luck" (agent A): the halftime half-court shot. Re-dresses What If 02's arena (world/inv/arena.tsx +
// arenaCrowd.tsx): <LuckArena> = rig + arena (score board frozen at HALF) + the lite crowd + our overlays:
//   - the big screen's two wide faces show the prize: a painted car with a red bow on a stage (jumboCarTex)
//   - <PrizeCar>: the modest new car (world/last/cars "hatch", fresh paint) parked on the court with a big red bow
//   - <Spot>: a follow-spot from the catwalk: a real spot light + a soft additive beam cone + a bright disc on the target
//   - <Confetti>: deterministic paper confetti (seeded by index, never per-frame random), falling and fluttering
// Seats: seatOf(row, x) = a lower-bowl seat on the +z side near x (the hero's section); crowd keys for skipping.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { Arena } from "../inv/arena";
import { ArenaCrowd, setCrowd } from "../inv/arenaCrowd";
import { SEATS, Seat } from "../inv/arenaBowl";
import type { Board } from "../inv/arenaTex";
import { Car } from "../last/cars";
import { memo, rng } from "../util";

type V3 = [number, number, number];
export const BOARD: Board = { home: 52, away: 49, clock: "0:00", q: "HALF", shot: "" };
const JUMBO = { y0: 16.6, y1: 24.2, wx: 11, wz: 8.4 };

// ---------------------------------------------------------------- seats
/** the lower-bowl seat of row `row` nearest to the floor point (x, z) */
export const seatNear = (row: number, x: number, z: number): Seat => memo(`luck:seat:${row}:${x.toFixed(2)}:${z.toFixed(2)}`, () => {
  let best: Seat | null = null, bd = 1e9;
  for (const s of SEATS) if (s.tier === 0 && s.row === row) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } }
  return best!;
});
/** a seat in the -x end stands (they face +x, behind the hero at the +x basket's free-throw line) at row and z */
export const seatW = (row: number, z: number) => seatNear(row, -30, z);
export const seatKey = (s: Seat) => `b${s.i}`;
/** the seat n places along the row from s (W end: along z, +1 = +z) */
export const seatNextW = (s: Seat, dir: 1 | -1, n = 1): Seat => seatNear(s.row, s.x, s.z + dir * 0.56 * n);

// ---------------------------------------------------------------- the big screen: the prize
export const jumboCarTex = () => memo("luck:jumbo:car", () => {
  const W = 1024, H = 560, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0c1a3a"); bg.addColorStop(0.7, "#1d3f7a"); bg.addColorStop(1, "#0a1226");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // stage light rays
  g.globalAlpha = 0.18; g.fillStyle = "#ffffff";
  for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(W / 2 + (i - 3) * 40, 0); g.lineTo(W / 2 + (i - 3) * 160 - 60, H); g.lineTo(W / 2 + (i - 3) * 160 + 60, H); g.closePath(); g.fill(); }
  g.globalAlpha = 1;
  // the turntable
  g.fillStyle = "#c9d3e6"; g.beginPath(); g.ellipse(W / 2, 470, 270, 36, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#8b97b0"; g.fillRect(W / 2 - 270, 470, 540, 20); g.beginPath(); g.ellipse(W / 2, 490, 270, 36, 0, 0, Math.PI); g.fill();
  // the car (side view of a compact hatchback, teal-blue)
  const body = "#2f7fc0", dark = "#1d2733";
  g.save(); g.translate(W / 2 - 200, 250); g.scale(0.8, 0.8);
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(10, 210); g.lineTo(0, 150); g.quadraticCurveTo(4, 120, 40, 112); g.lineTo(150, 100);
  g.quadraticCurveTo(200, 30, 260, 20); g.lineTo(390, 18); g.quadraticCurveTo(440, 22, 470, 90); g.lineTo(492, 120);
  g.quadraticCurveTo(505, 160, 500, 210); g.closePath(); g.fill();
  g.fillStyle = "#bfe3f6";
  g.beginPath(); g.moveTo(178, 98); g.quadraticCurveTo(215, 44, 262, 36); g.lineTo(318, 34); g.lineTo(318, 98); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(330, 98); g.lineTo(330, 34); g.lineTo(388, 34); g.quadraticCurveTo(425, 40, 450, 98); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(30, 128, 440, 6);
  g.fillStyle = "#ffe9a8"; g.fillRect(4, 132, 26, 14); g.fillStyle = "#d8343a"; g.fillRect(484, 126, 14, 22);
  for (const x of [105, 400]) { g.fillStyle = dark; g.beginPath(); g.arc(x, 210, 52, 0, Math.PI * 2); g.fill(); g.fillStyle = "#c8ccd2"; g.beginPath(); g.arc(x, 210, 28, 0, Math.PI * 2); g.fill(); }
  // the bow on the roof + ribbon over the body
  g.fillStyle = "#e0262e"; g.fillRect(292, 18, 22, 192);
  g.beginPath(); g.ellipse(270, 0, 46, 26, -0.4, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(336, 0, 46, 26, 0.4, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#b51920"; g.beginPath(); g.arc(303, 6, 16, 0, Math.PI * 2); g.fill();
  g.restore();
  // the headline
  g.textAlign = "center"; g.fillStyle = "#ffd23a"; g.font = "900 58px Arial Black, Arial, sans-serif";
  g.fillText("HALF-COURT SHOT", W / 2, 96);
  g.fillStyle = "#ffffff"; g.font = "900 46px Arial Black, Arial, sans-serif"; g.fillText("WIN A NEW CAR!", W / 2, 156);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
});
const JumboPrize: React.FC = () => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: jumboCarTex(), emissiveIntensity: 1.5, roughness: 0.6 }), []);
  const ym = (JUMBO.y0 + JUMBO.y1) / 2, h = JUMBO.y1 - JUMBO.y0 - 1.6;
  return (
    <group>
      <mesh material={m} position={[0, ym, JUMBO.wz / 2 + 0.03]}><planeGeometry args={[JUMBO.wx - 0.5, h]} /></mesh>
      <mesh material={m} position={[0, ym, -JUMBO.wz / 2 - 0.03]} rotation={[0, Math.PI, 0]}><planeGeometry args={[JUMBO.wx - 0.5, h]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the prize car with the bow
export const PRIZE_COLOR = "#2f7fc0";
const bowMat = () => memo("luck:bow:mat", () => new THREE.MeshStandardMaterial({ color: "#d4202a", roughness: 0.35, metalness: 0.05, sheen: 0 } as THREE.MeshStandardMaterialParameters));
const loopGeo = () => memo("luck:bow:loop", () => {
  // a flattened ribbon loop: a torus with a flat rectangular-ish section
  const g = new THREE.TorusGeometry(0.2, 0.05, 8, 28); g.scale(1, 0.62, 0.42); return g;
});
/** a big gift bow (centre on the roof), ribbon bands over the roof and down the sides (approximate the hatch's roof) */
export const Bow: React.FC<{ at: V3; yaw?: number; s?: number }> = ({ at, yaw = 0, s = 1 }) => {
  const m = bowMat();
  return (
    <group position={at} rotation={[0, yaw, 0]} scale={s}>
      {[-1, 1].map((k) => <mesh key={k} geometry={loopGeo()} material={m} position={[k * 0.2, 0.12, 0]} rotation={[0, k * 0.5, k * 0.5]} castShadow layers={NOINK} />)}
      {[-1, 1].map((k) => <mesh key={`b${k}`} geometry={loopGeo()} material={m} position={[k * 0.13, 0.1, k * 0.08]} rotation={[Math.PI / 2 - 0.3, k * 1.1, 0]} scale={0.8} castShadow layers={NOINK} />)}
      <mesh material={m} position={[0, 0.08, 0]} castShadow layers={NOINK}><sphereGeometry args={[0.08, 16, 12]} /></mesh>
      {[-1, 1].map((k) => <mesh key={`t${k}`} material={m} position={[k * 0.16, 0.02, 0.22]} rotation={[-0.2, k * 0.5, 0]} castShadow layers={NOINK}><boxGeometry args={[0.1, 0.012, 0.42]} /></mesh>)}
    </group>
  );
};
/** the prize: the hatch (nose toward +z at yaw 0, L 4.05 W 1.76 H 1.53) in fresh paint + bow + ribbon bands */
export const PrizeCar: React.FC<{ position: V3; yaw?: number }> = ({ position, yaw = 0 }) => {
  const m = bowMat();
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <Car kind="hatch" color={PRIZE_COLOR} position={[0, 0, 0]} yaw={0} lod={1} seed={3} />
      <Bow at={[0, 1.5, -0.45]} s={1.1} />
      {/* ribbon bands over the roof (just above the paint: never coplanar) */}
      <mesh material={m} position={[0, 1.505, -0.45]} castShadow layers={NOINK}><boxGeometry args={[1.62, 0.012, 0.12]} /></mesh>
      <mesh material={m} position={[0, 1.512, -0.6]} castShadow layers={NOINK}><boxGeometry args={[0.12, 0.012, 1.7]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the follow-spot
/** a follow spot from the catwalk at `from` onto `to` (world); `k` 0..1 intensity, `r` = the disc radius on the target */
export const Spot: React.FC<{ from: V3; to: V3; k?: number; r?: number }> = ({ from, to, k = 1, r = 0.9 }) => {
  const { scene } = useThree();
  const o = useMemo(() => {
    const l = new THREE.SpotLight("#fff4e2", 0, 0, 0.1, 0.35, 1.2);
    l.castShadow = false;
    const tgt = new THREE.Object3D(); scene.add(tgt); l.target = tgt;
    const beam = new THREE.MeshBasicMaterial({ color: "#fff2dc", transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    return { l, tgt, beam };
  }, [scene]);
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), L = a.distanceTo(b);
  o.tgt.position.copy(b); o.tgt.updateMatrixWorld();
  o.l.position.copy(a); o.l.angle = Math.atan(r / L) * 1.25; o.l.intensity = 22000 * k; o.l.distance = 0; o.l.decay = 1.2;
  o.beam.opacity = 0.06 * k;
  const mid = a.clone().lerp(b, 0.5), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), b.clone().sub(a).normalize());
  return (
    <>
      <primitive object={o.l} />
      {k > 0.01 ? <mesh material={o.beam} position={mid} quaternion={q} renderOrder={6} layers={NOINK}><cylinderGeometry args={[r * 1.1, 0.25, L, 24, 1, true]} /></mesh> : null}
    </>
  );
};

// ---------------------------------------------------------------- confetti
const CONF_COLS = ["#ffd23a", "#ffffff", "#e0262e", "#2f7fc0", "#f08a2a", "#3fbf8a", "#ffd23a", "#ffffff"];
/** paper confetti released at frame f0 from a ring above `center`, n pieces; pure function of (f - f0) */
export const Confetti: React.FC<{ f: number; f0: number; center: V3; n?: number; spread?: number; height?: number; slow?: number }> = ({ f, f0, center, n = 900, spread = 9, height = 9, slow = 1 }) => {
  const o = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.035, 0.05);
    const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6, side: THREE.DoubleSide, emissive: "#ffffff", emissiveIntensity: 0.12 });
    const im = new THREE.InstancedMesh(g, m, n);
    const r = rng(77);
    const P = Array.from({ length: n }, (_, i) => ({ x: (r() - 0.5) * 2 * spread, z: (r() - 0.5) * 2 * spread, y: height + r() * 7, d: r() * 10, v: 0.9 + r() * 0.7, ph: r() * 6.28, fr: 1.2 + r() * 1.8, ax: r() * 6.28, sw: 0.15 + r() * 0.35, i }));
    P.forEach((p, i) => im.setColorAt(i, new THREE.Color(CONF_COLS[i % CONF_COLS.length])));
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.frustumCulled = false; im.layers.set(NOINK);
    return { im, P };
  }, [n, spread, height]);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  o.P.forEach((c, i) => {
    const t = ((f - f0) / 30) * slow - c.d / 30;            // seconds since this piece was released
    if (t < 0) { m4.makeScale(0, 0, 0); o.im.setMatrixAt(i, m4); return; }
    const y = Math.max(0.01, c.y - c.v * t);
    p.set(center[0] + c.x + Math.sin(t * c.fr + c.ph) * c.sw, y, center[2] + c.z + Math.cos(t * c.fr * 0.8 + c.ph) * c.sw);
    const landed = y <= 0.011;
    e.set(landed ? -Math.PI / 2 : t * c.fr * 2.2 + c.ph, c.ax + t * 0.7, landed ? 0 : t * c.fr * 1.3);
    q.setFromEuler(e);
    m4.compose(p, q, s); o.im.setMatrixAt(i, m4);
  });
  o.im.instanceMatrix.needsUpdate = true;
  return <primitive object={o.im} />;
};

// ---------------------------------------------------------------- the set
export type LuckArenaProps = { f: number; target: V3; skip?: string[]; excite?: number; cheer?: number; dim?: number; shadow?: number; crowdT?: number; beams?: boolean; net?: number };
/** the arena at halftime: `dim` 0..1 house lights down (the spotlight moment), `crowdT` = crowd time (slow motion) */
export const LuckArena: React.FC<LuckArenaProps> = ({ f, target, skip = [], excite = 0.5, cheer = 0, dim = 0, shadow = 6, crowdT, beams = true, net = 0 }) => {
  setCrowd(crowdT ?? f / 30, excite, cheer);
  return (
    <>
      <LookRig look="interior" keyColor="#fff1de" keyI={2.5 * (1 - 0.7 * dim)} az={150} el={54} sky="#5d6c92" ground="#80552e" fillI={0.9 * (1 - 0.65 * dim)}
        bg="#06070b" fog={["#0e111a", 40, 170]} envI={0.6 * (1 - 0.6 * dim)} target={target} shadowSize={shadow} />
      <Arena board={BOARD} ribbon={(crowdT ?? f / 30) * 1.8} beams={beams} net={net} />
      <ArenaCrowd skip={skip} />
      <JumboPrize />
    </>
  );
};
