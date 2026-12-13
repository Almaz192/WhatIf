// What If 08 "Infinite Luck" (agent A): the halftime half-court shot. Re-dresses What If 02's arena (world/inv/arena.tsx +
// arenaCrowd.tsx): <LuckArena> = rig + arena (score board frozen at HALF) + the lite crowd + our overlays:
//   - the big screen's two wide faces show the prize: a painted car with a red bow on a stage (jumboCarTex)
//   - <PrizeCar>: the modest new car (world/last/cars "hatch", fresh paint) parked on the court with a big red bow
//   - <Spot>: a follow-spot from the catwalk: a real spot light + a soft additive beam cone + a bright disc on the target
//   - <Confetti>: deterministic paper confetti (seeded by index, never per-frame random), falling and fluttering
// Seats: seatOf(row, x) = a lower-bowl seat on the +z side near x (the hero's section); crowd keys for skipping.
import React, { useLayoutEffect, useMemo, useRef } from "react";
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
import { radialTex, starTex } from "./coinA";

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
// draft 3 (the user: "the car must read BRAND NEW: it gleams, a glint sweeps across the body / windshield, a star or two"):
// the prize's paint and glass are swapped (on its own meshes only) for a clear-coated paint and a mirror glass, both with a
// soft bright band in world space that sweeps across the car (`sweep` 0..1 = its position, `sweepK` its strength).
const GLEAM_DIR = new THREE.Vector3(0.82, 0.5, -0.28).normalize();
type GleamU = { uSweep: { value: number }; uSweepK: { value: number } };
const gleamMat = (orig: THREE.MeshStandardMaterial, glass: boolean, U: GleamU, key: string) => memo(`luck:prize:gleam:${key}:${glass}`, () => {
  const m = new THREE.MeshPhysicalMaterial({
    color: orig.color.clone(), side: orig.side,
    roughness: glass ? 0.03 : 0.22, metalness: glass ? 0.3 : 0.2, clearcoat: glass ? 0 : 1, clearcoatRoughness: 0.05, envMapIntensity: glass ? 2.0 : 1.5,
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSweep = U.uSweep; sh.uniforms.uSweepK = U.uSweepK;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vGlW;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvGlW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vGlW;\nuniform float uSweep;\nuniform float uSweepK;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float glB = dot(vGlW, vec3(${GLEAM_DIR.x.toFixed(4)}, ${GLEAM_DIR.y.toFixed(4)}, ${GLEAM_DIR.z.toFixed(4)})) - uSweep;
        float glV = exp(-glB * glB / 0.008) + 0.4 * exp(-(glB + 0.26) * (glB + 0.26) / 0.002);
        totalEmissiveRadiance += vec3(1.0, 0.97, 0.9) * clamp(uSweepK * glV * ${glass ? "1.1" : "1.0"}, 0.0, 3.0);`);
  };
  m.customProgramCacheKey = () => `luck-prize-gleam-${glass ? 1 : 0}`;
  return m;
});
/** the prize: the hatch (nose toward +z at yaw 0, L 4.05 W 1.76 H 1.53) in fresh paint + bow + ribbon bands.
 *  `gleam` swaps in the showroom paint / glass; `sweep` 0..1 moves the glint band across it, `sweepK` its strength;
 *  `stars` = [local point, 0..1] star twinkles on the body (local car space: +z = nose, +y up, +x = the car's left) */
export const PrizeCar: React.FC<{ position: V3; yaw?: number; gleam?: boolean; sweep?: number; sweepK?: number; stars?: [V3, number][] }> = ({ position, yaw = 0, gleam = false, sweep = 0, sweepK = 0, stars = [] }) => {
  const m = bowMat();
  const ref = useRef<THREE.Group>(null);
  const U = useMemo<GleamU>(() => ({ uSweep: { value: -100 }, uSweepK: { value: 0 } }), []);
  // the band's travel: from the car's lowest to its highest projection on GLEAM_DIR (world)
  const c = Math.cos(yaw), sn = Math.sin(yaw);
  let lo = 1e9, hi = -1e9;
  for (const x of [-0.9, 0.9]) for (const y of [0, 1.55]) for (const z of [-2.05, 2.05]) {
    const w = new THREE.Vector3(position[0] + c * x + sn * z, position[1] + y, position[2] - sn * x + c * z);
    const d = w.dot(GLEAM_DIR); lo = Math.min(lo, d); hi = Math.max(hi, d);
  }
  U.uSweep.value = lo - 0.3 + (hi - lo + 0.6) * sweep; U.uSweepK.value = sweepK;
  useLayoutEffect(() => {
    if (!gleam || !ref.current) return;
    ref.current.traverse((o) => {
      const me = o as THREE.Mesh;
      if (!me.isMesh || !(me.material instanceof THREE.MeshStandardMaterial) || me.material instanceof THREE.MeshPhysicalMaterial) return;
      const mm = me.material, hex = mm.color.getHexString();
      if (hex === PRIZE_COLOR.slice(1) && Math.abs(mm.roughness - 0.42) < 1e-3) me.material = gleamMat(mm, false, U, `${position.join(",")}`);
      else if (hex === "1a1f25" && mm.roughness < 0.1) me.material = gleamMat(mm, true, U, `${position.join(",")}`);
    });
  });
  const st = useMemo(() => Array.from({ length: 4 }, () => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex(), color: "#fffbe8", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    sp.layers.set(NOINK); sp.renderOrder = 9; sp.frustumCulled = false; return sp;
  }), []);
  const halo = useMemo(() => Array.from({ length: 4 }, () => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(), color: "#fff2c8", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    sp.layers.set(NOINK); sp.renderOrder = 9; sp.frustumCulled = false; return sp;
  }), []);
  st.forEach((sp, i) => {
    const s0 = stars[i], k = s0 ? Math.max(0, Math.min(1, s0[1])) : 0;
    sp.visible = halo[i].visible = k > 0.01;
    if (!s0 || k <= 0.01) return;
    sp.position.set(...s0[0]); sp.position.y += 0.02; sp.scale.setScalar(0.55 * k); (sp.material as THREE.SpriteMaterial).rotation = 0.3 * (1 - k) + i;
    (sp.material as THREE.SpriteMaterial).opacity = Math.min(1, 1.2 * k);
    halo[i].position.copy(sp.position); halo[i].scale.setScalar(0.32 * k); (halo[i].material as THREE.SpriteMaterial).opacity = 0.6 * k;
  });
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <group ref={ref}><Car kind="hatch" color={PRIZE_COLOR} position={[0, 0, 0]} yaw={0} lod={1} seed={3} /></group>
      <Bow at={[0, 1.5, -0.45]} s={1.1} />
      {/* ribbon bands over the roof (just above the paint: never coplanar) */}
      <mesh material={m} position={[0, 1.505, -0.45]} castShadow layers={NOINK}><boxGeometry args={[1.62, 0.012, 0.12]} /></mesh>
      <mesh material={m} position={[0, 1.512, -0.6]} castShadow layers={NOINK}><boxGeometry args={[0.12, 0.012, 1.7]} /></mesh>
      {st.map((sp, i) => <primitive key={`s${i}`} object={sp} />)}
      {halo.map((sp, i) => <primitive key={`h${i}`} object={sp} />)}
    </group>
  );
};

// ---------------------------------------------------------------- streamers (draft 3): curly paper ribbons falling
const STREAM_COLS = ["#ffd23a", "#e0262e", "#2f7fc0", "#ffffff", "#3fbf8a", "#f08a2a"];
const streamerGeo = () => memo("luck:streamer:geo", () => {
  // a narrow helical ribbon 1 m long (along -y from the origin), 2.4 cm wide, 3.2 turns
  const N = 80, pos: number[] = [], idx: number[] = [], nrm: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = u * Math.PI * 2 * 3.2, r = 0.05 + 0.02 * Math.sin(u * 9);
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r, y = -u;
    const tx = -Math.sin(a), tz = Math.cos(a);   // ribbon width along the helix tangent (horizontal) tilted
    for (const s of [-1, 1]) { pos.push(cx + s * 0.012 * tx, y + s * 0.006, cz + s * 0.012 * tz); nrm.push(Math.cos(a), 0, Math.sin(a)); }
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3)); g.setIndex(idx);
  return g;
});
/** n streamers released over [f0, f0 + 20] from above `center` (spread m); pure function of the frame */
export const Streamers: React.FC<{ f: number; f0: number; center: V3; n?: number; spread?: number; height?: number; avoid?: [number, number, number][] }> = ({ f, f0, center, n = 70, spread = 5, height = 6, avoid = [] }) => {
  const o = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.55, side: THREE.DoubleSide, emissive: "#ffffff", emissiveIntensity: 0.12 });
    const im = new THREE.InstancedMesh(streamerGeo(), m, n);
    const r = rng(331);
    const P = Array.from({ length: n }, (_, i) => ({ x: (r() - 0.5) * 2 * spread, z: (r() - 0.5) * 2 * spread, y: height + r() * 3, d: r() * 20, v: 0.75 + r() * 0.5, len: 0.6 + r() * 0.7, spin: (r() - 0.5) * 3, ph: r() * 6.28, tilt: (r() - 0.5) * 0.5, i, off: false }));
    for (const p of P) p.off = avoid.some(([ax, az, ar]) => Math.hypot(center[0] + p.x - ax, center[2] + p.z - az) < ar);
    P.forEach((p, i) => im.setColorAt(i, new THREE.Color(STREAM_COLS[i % STREAM_COLS.length])));
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.frustumCulled = false; im.layers.set(NOINK); im.castShadow = false;
    return { im, P };
  }, [n, spread, height, avoid, center[0], center[2]]);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sv = new THREE.Vector3();
  o.P.forEach((c, i) => {
    const t = (f - f0 - c.d) / 30;
    if (t < 0 || c.off) { m4.makeScale(0, 0, 0); o.im.setMatrixAt(i, m4); return; }
    const top = c.y - c.v * t;
    const landed = top - c.len <= 0.01;
    const y = landed ? c.len * 0.02 + 0.012 : top;
    p.set(center[0] + c.x + 0.25 * Math.sin(t * 1.3 + c.ph), y, center[2] + c.z + 0.25 * Math.cos(t * 1.1 + c.ph));
    e.set(landed ? Math.PI / 2 : c.tilt * Math.sin(t * 1.7 + c.ph), c.ph + t * c.spin, landed ? 0 : c.tilt * Math.cos(t * 1.4 + c.ph));
    q.setFromEuler(e); sv.set(1, landed ? 1 : c.len, 1);
    m4.compose(p, q, sv); o.im.setMatrixAt(i, m4);
  });
  o.im.instanceMatrix.needsUpdate = true;
  return <primitive object={o.im} />;
};

// ---------------------------------------------------------------- phone / camera flashes in the stands (draft 3)
/** n flashes popping in the stands (seats with x < xMax, the -x end and the corners), between frames a and b; each lasts
 *  3 frames; seeded by index (never per-frame random) */
export const CrowdFlashes: React.FC<{ f: number; a: number; b: number; n?: number; xMax?: number; size?: number }> = ({ f, a, b, n = 60, xMax = -12, size = 0.5 }) => {
  const o = useMemo(() => {
    const seats = SEATS.filter((s) => s.x < xMax);
    const r = rng(907);
    const ev = Array.from({ length: n }, () => ({ s: seats[Math.floor(r() * seats.length)], t: r() }));
    const spr = ev.map(() => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex(), color: "#f4f8ff", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
      sp.layers.set(NOINK); sp.renderOrder = 9; sp.frustumCulled = false; return sp;
    });
    return { ev, spr };
  }, [n, xMax]);
  o.ev.forEach((e, i) => {
    const sp = o.spr[i], f0 = Math.round(a + (b - a) * e.t), k = [1, 0.55, 0.2][f - f0] ?? 0;
    sp.visible = k > 0;
    if (!sp.visible) return;
    sp.position.set(e.s.pos[0], e.s.pos[1] + 1.25, e.s.pos[2]); sp.scale.setScalar(size * (0.6 + 0.4 * k));
    (sp.material as THREE.SpriteMaterial).opacity = k;
  });
  return <>{o.spr.map((sp, i) => <primitive key={i} object={sp} />)}</>;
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
