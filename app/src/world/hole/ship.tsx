// READY (agent A, 2026-12-11): constants and signatures below are stable; only the look may still be tuned.
// What If 07 "Black Hole" - YOUR SHIP, exterior: a compact UPRIGHT white / dark-grey exploration ship with orange bands: a
// rounded nose with a dark docking collar, a drum cabin with ONE big round window (facing local +z) in a thick dark collar
// with an orange trim, a narrower dark service module with round tanks, one wide engine ring on struts and a central bell.
// No logos, flags or text.
//   <Ship position? rotation? scale? glow? cabin? crew? />   rotation in DEGREES (order YXZ); children / crew are drawn in
//     SHIP SPACE (put <You> there: they show through the window, e.g. crew={<><You position={SHIP.crewL} .../></>})
//     glow 0..1 the pale-blue light of the engine ring; cabin 0..1.5 brightness of the lit cabin behind the window
//   SHIP: layout in ship space (metres, +y = up the ship, window toward +z):
//     window.center / normal / r (clear opening radius) / glassZ; innerR (cabin inner radius), floorY, ceilY, hullR
//     TETHER (the D-ring of the safety rope on the engine ring, front), crewL / crewR (feet points of two
//     crew members whose heads are in the window; x- is the viewer's left from outside)
//   shipMatrix(place) and shipPoint(local, place) -> world
// Agent B's cabin: the window is a round hole of radius SHIP.window.r in the curved wall, its centre SHIP.window.center[1] -
// SHIP.floorY = 1.2 m above the cabin floor, the wall is ~0.5 m deep there (dark collar, thin orange trim outside).
import React, { useMemo, useEffect } from "react";
import * as THREE from "three";
import { canvasTexture } from "../../engine/texcache";

export type V3 = [number, number, number];
const D2R = Math.PI / 180;
export const SHIP = {
  hullR: 1.5, innerR: 1.36, floorY: -1.1, ceilY: 1.15, top: 2.62, bottom: -2.95, ringR: 2.02,
  window: { center: [0, 0.1, 1.5] as V3, normal: [0, 0, 1] as V3, r: 0.74, glassZ: 1.5 },
  crewL: [-0.33, -1.38, 0.62] as V3, crewR: [0.36, -1.42, 0.55] as V3,
} as const;
/** the rope's ring: on the front of the engine ring (the rope leaves the ship over open space) */
const TA = -8 * D2R;
export const TETHER: V3 = [Math.sin(TA) * 2.29, -2.1, Math.cos(TA) * 2.29];

export type ShipPlace = { position?: V3; rotation?: V3; scale?: number };
export const shipMatrix = (p: ShipPlace = {}) => {
  const [rx, ry, rz] = p.rotation ?? [0, 0, 0];
  return new THREE.Matrix4().compose(new THREE.Vector3(...(p.position ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx * D2R, ry * D2R, rz * D2R, "YXZ")), new THREE.Vector3().setScalar(p.scale ?? 1));
};
export const shipPoint = (l: V3, p: ShipPlace = {}) => new THREE.Vector3(...l).applyMatrix4(shipMatrix(p));

const G = new Map<string, THREE.BufferGeometry>();
const geo = (k: string, make: () => THREE.BufferGeometry) => { let g = G.get(k); if (!g) { g = make(); G.set(k, g); } return g; };
/** lathe round y from [r, y] points; u = 0.5 faces +z, v = height (0 bottom .. 1 top of the profile) */
const latheY = (pts: [number, number][], seg = 96) => {
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, Math.PI);
  const ys = pts.map((p) => p[1]), lo = Math.min(...ys), hi = Math.max(...ys);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (p.getY(i) - lo) / (hi - lo));
  return g;
};
/** a ring body round z (window collar) from [r, z] points */
const latheZ = (pts: [number, number][], seg = 72) => { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg); g.rotateX(Math.PI / 2); return g; };
const HULL_LO = -1.36, HULL_HI = 2.4;
const hullProfile = (): [number, number][] => {
  const o: [number, number][] = [[1.1, HULL_LO], [1.34, -1.3], [1.47, -1.2], [1.5, -1.08], [1.5, -0.4], [1.5, 0.4], [1.5, 1.05]];
  for (let i = 1; i <= 16; i++) { const a = (i / 16) * 72 * D2R; o.push([0.5 + 1.0 * Math.cos(a) * 1.0, 1.05 + 1.42 * Math.sin(a) * 1.0]); }
  o.push([0.62, HULL_HI + 0.0]);
  return o.filter((p, i) => i === 0 || p[1] > o[i - 1][1] + 1e-4);
};
let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
/** the painted skin: off-white panels, soft seams, orange bands, a dark nose (no small high-contrast detail: no shimmer) */
const hullTex = () => canvasTexture("hole:ship:hull2", 2048, 2048, 1, 0, (g) => {
  const Y = (y: number) => 2048 * (1 - (y - HULL_LO) / (HULL_HI - HULL_LO));
  sd = 7;
  g.fillStyle = "#e6e8ea"; g.fillRect(0, 0, 2048, 2048);
  const rows = [HULL_LO, -0.82, 0.1, 1.02, 1.32, 1.78, 2.16, HULL_HI];
  for (let j = 0; j < rows.length - 1; j++) {
    const n = j < 3 ? 12 : 8, off = (j % 2) * 0.5;
    for (let i = -1; i < n + 1; i++) {
      const x0 = ((i + off) / n) * 2048, w = 2048 / n, y0 = Y(rows[j + 1]), h = Y(rows[j]) - y0, k = rnd();
      g.fillStyle = k < 0.22 ? "#d3d7db" : k < 0.34 ? "#c3c8ce" : k < 0.6 ? "#eef0f1" : "#e6e8ea";
      g.fillRect(x0, y0, w, h);
      const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(70,80,95,0.12)");
      g.fillStyle = gr; g.fillRect(x0, y0, w, h);
      g.strokeStyle = "rgba(70,78,90,0.62)"; g.lineWidth = 6; g.strokeRect(x0, y0, w, h);
      if (rnd() < 0.3 && h > 200) { g.strokeStyle = "rgba(70,78,90,0.45)"; g.lineWidth = 5; g.beginPath(); g.roundRect(x0 + w * 0.22, y0 + h * 0.3, w * 0.56, h * 0.36, 18); g.stroke(); }
    }
  }
  const band = (a: number, b: number, c: string) => { g.fillStyle = c; g.fillRect(0, Y(b), 2048, Y(a) - Y(b)); };
  band(1.12, 1.36, "#f07a2b"); band(1.42, 1.47, "#f07a2b"); band(-1.1, -0.95, "#f07a2b"); band(HULL_LO, -1.14, "#4a515a");
  band(1.98, HULL_HI, "#3d444d");
});
const darkTex = () => canvasTexture("hole:ship:dark", 1024, 512, 1, 0, (g) => {
  sd = 91;
  g.fillStyle = "#545c66"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 16; i++) { g.fillStyle = ["#4a525c", "#5d656f", "#676f79"][Math.floor(rnd() * 3)]; g.fillRect(i * 64, 0, 64, 512); g.strokeStyle = "rgba(20,24,30,0.6)"; g.lineWidth = 5; g.strokeRect(i * 64, 0, 64, 512); }
  g.fillStyle = "rgba(20,24,30,0.5)"; g.fillRect(0, 250, 1024, 8);
});
const ringTex = () => canvasTexture("hole:ship:ring", 2048, 128, 1, 0, (g) => {
  g.fillStyle = "#e2e5e8"; g.fillRect(0, 0, 2048, 128);
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 3 === 0 ? "#f07a2b" : "#e2e5e8"; g.fillRect(i * (2048 / 12), 0, 2048 / 12, 128); g.strokeStyle = "rgba(60,68,80,0.7)"; g.lineWidth = 8; g.strokeRect(i * (2048 / 12), -10, 2048 / 12, 148); }
});
/** the lit cabin wall seen through the window: warm white panels, dark lockers with orange pulls, light strips */
const cabinTex = () => canvasTexture("hole:ship:cabin", 2048, 512, 1, 0, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#fff1d6"); gr.addColorStop(0.55, "#f2d9b2"); gr.addColorStop(1, "#b99672");
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 512);
  for (let i = 0; i < 16; i++) {
    const x = i * 128;
    g.strokeStyle = "rgba(110,80,50,0.5)"; g.lineWidth = 5; g.strokeRect(x, 70, 128, 372);
    if (i % 4 === 1) { g.fillStyle = "#6a6460"; g.fillRect(x + 14, 210, 100, 150); g.fillStyle = "#f07a2b"; g.fillRect(x + 44, 275, 40, 14); }
    if (i % 4 === 3) { g.fillStyle = "#57606a"; g.fillRect(x + 14, 120, 100, 80); g.fillStyle = "#8fd0d8"; g.fillRect(x + 24, 130, 80, 56); }
  }
  g.fillStyle = "#ffffff"; g.fillRect(0, 22, 2048, 30);
});

/** cut the round window out of a skin material (in the mesh's own space = ship space, so the ship can move freely) */
const cutWindow = (m: THREE.MeshStandardMaterial) => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSl;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSl = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSl;")
      .replace("void main() {", `void main() {\n  if (vSl.z > 0.0 && length(vSl.xy - vec2(${SHIP.window.center[0].toFixed(3)}, ${SHIP.window.center[1].toFixed(3)})) < 0.84) discard;`);
  };
  m.customProgramCacheKey = () => "hole:ship:cut";
  return m;
};

export type ShipProps = ShipPlace & { glow?: number; cabin?: number; crew?: React.ReactNode; children?: React.ReactNode };
export const Ship: React.FC<ShipProps> = ({ glow = 0.6, cabin = 1, crew, children, ...place }) => {
  const M = useMemo(() => {
    const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.05, envMapIntensity: 0.6, ...o });
    return {
      hull: cutWindow(std({ map: hullTex(), side: THREE.DoubleSide })), dark: std({ map: darkTex(), metalness: 0.3, roughness: 0.5 }), ring: std({ map: ringTex() }),
      grey: std({ color: "#3c434c", metalness: 0.35, roughness: 0.45 }), metal: std({ color: "#b9c0c8", metalness: 0.6, roughness: 0.35 }), white: std({ color: "#e6e8ea" }), orange: std({ color: "#f07a2b", emissive: "#f07a2b", emissiveIntensity: 0.12 }),
      emit: new THREE.MeshBasicMaterial({ color: "#8fd0ff" }), bell: std({ color: "#2b3037", metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide }),
      cabin: new THREE.MeshBasicMaterial({ map: cabinTex(), side: THREE.BackSide }), floor: new THREE.MeshBasicMaterial({ color: "#8c7358", side: THREE.DoubleSide }),
      glass: new THREE.MeshStandardMaterial({ color: "#cfe6ff", roughness: 0.06, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false, envMapIntensity: 1.2 }),
      shine: new THREE.MeshBasicMaterial({ map: canvasTexture("hole:ship:shine", 256, 256, 1, 0, (g) => {
        g.clearRect(0, 0, 256, 256); g.save(); g.translate(92, 70); g.rotate(-0.72);
        const gr = g.createLinearGradient(0, -15, 0, 15); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,0.8)"); gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr; g.fillRect(-60, -15, 120, 30); g.restore();
      }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.3 }),
      lamp: new THREE.MeshBasicMaterial({ color: "#fff3da" }),
    };
  }, []);
  useEffect(() => () => Object.values(M).forEach((m) => m.dispose()), [M]);
  M.emit.color.setRGB(0.2 + 0.7 * glow, 0.45 + 1.5 * glow, 0.7 + 2.6 * glow);
  M.cabin.color.setScalar(1.15 * cabin); M.floor.color.set("#8c7358").multiplyScalar(cabin); M.lamp.color.setRGB(3.2, 2.9, 2.2);
  const C = SHIP.window.center;
  const R = (place.rotation ?? [0, 0, 0]).map((v) => v * D2R) as V3;
  const box = (k: string, s: V3, m: THREE.Material, p: V3, r: V3 = [0, 0, 0]) => <mesh key={k} geometry={geo(`b${s.join(",")}`, () => new THREE.BoxGeometry(...s))} material={m} position={p} rotation={r} castShadow receiveShadow />;
  const around = (deg: number, r: number, y: number): V3 => [Math.sin(deg * D2R) * r, y, Math.cos(deg * D2R) * r];
  return (
    <group position={place.position} rotation={[R[0], R[1], R[2], "YXZ"]} scale={place.scale ?? 1}>
      <mesh geometry={geo("hull", () => latheY(hullProfile()))} material={M.hull} castShadow receiveShadow />
      {/* docking collar on the nose */}
      <mesh geometry={geo("nose", () => latheY([[0.0, 2.36], [0.66, 2.36], [0.7, 2.4], [0.7, 2.52], [0.64, 2.58], [0.5, 2.6], [0.46, 2.54], [0.0, 2.54]], 64))} material={M.metal} castShadow receiveShadow />
      <mesh geometry={geo("noseTrim", () => { const g = new THREE.TorusGeometry(0.715, 0.03, 10, 64); g.rotateX(Math.PI / 2); return g; })} material={M.orange} position={[0, 2.46, 0]} />
      {/* service module, tanks, engine ring on struts, bell */}
      <mesh geometry={geo("svc", () => latheY([[0.0, -2.34], [0.86, -2.34], [0.98, -2.26], [0.98, -1.3], [0.0, -1.3]], 72))} material={M.dark} castShadow receiveShadow />
      {[20, 80, 140, 200, 260, 320].map((a, i) => <mesh key={`tk${a}`} geometry={geo("tank", () => new THREE.SphereGeometry(0.27, 28, 20))} material={i % 2 ? M.metal : M.white} position={around(a, 1.08, -1.72)} castShadow receiveShadow />)}
      {[50, 110, 170, 230, 290, 350].map((a) => box(`st${a}`, [0.13, 0.22, 0.95], M.grey, around(a, 1.36, -2.1), [0, a * D2R, 0]))}
      <mesh geometry={geo("ring", () => latheY([[1.78, -2.3], [1.94, -2.36], [2.1, -2.3], [2.14, -2.2], [2.14, -1.9], [2.08, -1.82], [1.84, -1.82], [1.78, -1.9], [1.78, -2.3]], 96))} material={M.ring} castShadow receiveShadow />
      <mesh geometry={geo("ringEmit", () => { const g = new THREE.TorusGeometry(1.95, 0.07, 12, 96); g.rotateX(Math.PI / 2); return g; })} material={M.emit} position={[0, -2.37, 0]} />
      <mesh geometry={geo("bell", () => latheY([[0.62, -2.95], [0.5, -2.7], [0.34, -2.45], [0.26, -2.3]], 48))} material={M.bell} castShadow />
      {/* the window: thick dark collar, orange trim, glass, the lit cabin behind */}
      <mesh geometry={geo("collar", () => latheZ([[0.74, 1.04], [0.74, 1.6], [0.78, 1.645], [0.94, 1.645], [1.0, 1.6], [1.0, 1.04]]))} material={M.grey} position={[C[0], C[1], 0]} castShadow receiveShadow />
      <mesh geometry={geo("trim", () => new THREE.TorusGeometry(0.765, 0.035, 12, 72))} material={M.orange} position={[C[0], C[1], 1.64]} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <mesh key={`bo${a}`} geometry={geo("bolt", () => { const g = new THREE.CylinderGeometry(0.035, 0.035, 0.05, 12); g.rotateX(Math.PI / 2); return g; })} material={M.metal} position={[C[0] + 0.885 * Math.cos((a + 22) * D2R), C[1] + 0.885 * Math.sin((a + 22) * D2R), 1.65]} />)}
      <mesh geometry={geo("cabin", () => { const g = new THREE.CylinderGeometry(SHIP.innerR, SHIP.innerR, SHIP.ceilY - SHIP.floorY, 64, 1, true); g.rotateY(0.2); return g; })} material={M.cabin} position={[0, (SHIP.ceilY + SHIP.floorY) / 2, 0]} />
      <mesh geometry={geo("floor", () => { const g = new THREE.CircleGeometry(SHIP.innerR, 48); g.rotateX(-Math.PI / 2); return g; })} material={M.floor} position={[0, SHIP.floorY, 0]} />
      <mesh geometry={geo("floor", () => new THREE.BufferGeometry())} material={M.lamp} position={[0, SHIP.ceilY, 0]} scale={[0.55, 1, 0.55]} rotation={[Math.PI, 0, 0]} />
      <mesh geometry={geo("glass", () => new THREE.CircleGeometry(0.745, 64))} material={M.glass} position={[C[0], C[1], SHIP.window.glassZ]} renderOrder={7} />
      <mesh geometry={geo("glass", () => new THREE.BufferGeometry())} material={M.shine} position={[C[0], C[1], SHIP.window.glassZ + 0.012]} renderOrder={8} />
      {/* two lamps over the window, hand rails beside it, thruster blocks, antenna */}
      {[-1, 1].map((s) => <group key={`l${s}`} position={around(s * 26, 1.56, 1.02)} rotation={[0.12, s * 26 * D2R, 0]}>
        {box(`lb${s}`, [0.24, 0.13, 0.16], M.grey, [0, 0, 0])}
        <mesh geometry={geo("lens", () => new THREE.PlaneGeometry(0.18, 0.08))} material={M.lamp} position={[0, 0, 0.086]} />
      </group>)}
      {[-58, 58].map((a) => <group key={`r${a}`} position={around(a, 1.62, 0.1)} rotation={[0, a * D2R, 0]}>
        <mesh geometry={geo("rail", () => new THREE.CapsuleGeometry(0.03, 0.9, 6, 14))} material={M.orange} castShadow />
        {box(`ra${a}`, [0.05, 0.05, 0.14], M.grey, [0, 0.38, -0.07])}{box(`rb${a}`, [0.05, 0.05, 0.14], M.grey, [0, -0.38, -0.07])}
      </group>)}
      {[-90, 90, 180].map((a) => <group key={`q${a}`} position={around(a, 1.56, 0.82)} rotation={[0, a * D2R, 0]}>
        {box(`q1${a}`, [0.3, 0.26, 0.2], M.grey, [0, 0, 0])}
        <mesh geometry={geo("rcs", () => new THREE.CylinderGeometry(0.05, 0.08, 0.14, 16))} material={M.bell} position={[0, -0.19, 0.02]} />
        <mesh geometry={geo("rcs", () => new THREE.BufferGeometry())} material={M.bell} position={[0, 0.19, 0.02]} rotation={[Math.PI, 0, 0]} />
      </group>)}
      <group position={around(118, 1.16, 1.75)} rotation={[0, 118 * D2R, 0]}>
        <mesh geometry={geo("mast", () => new THREE.CylinderGeometry(0.04, 0.04, 0.8, 12))} material={M.metal} position={[0, 0.3, 0.22]} rotation={[0.7, 0, 0]} castShadow />
        <mesh geometry={geo("dish", () => { const g = new THREE.SphereGeometry(0.42, 36, 12, 0, Math.PI * 2, 0, 0.85); return g; })} material={M.white} position={[0, 0.42, 0.62]} rotation={[-2.3, 0, 0]} castShadow receiveShadow />
      </group>
      {/* the rope's ring */}
      <group position={around(-8, 2.14, -2.1)} rotation={[0, TA, 0]}>
        {box("tb", [0.3, 0.3, 0.1], M.grey, [0, 0, 0.03])}
        <mesh geometry={geo("tring", () => new THREE.TorusGeometry(0.1, 0.03, 10, 28))} material={M.orange} position={[0, 0, 0.15]} rotation={[Math.PI / 2, 0, 0]} />
      </group>
      {crew}{children}
    </group>
  );
};
