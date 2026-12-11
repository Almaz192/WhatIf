// What If 07 "Black Hole" (agent B): YOUR SHIP, inside: the round cabin behind the big window, in SHIP SPACE (world/hole/
// ship.tsx SHIP: +y up the ship, the window faces +z, its centre (0, 0.1, 1.5), opening r 0.74). Same collar, same orange
// trim as outside. Warm white panels, dark-grey lockers, orange pulls, two soft light strips, a console under the window.
//   <Cabin />            the curved wall (seen from inside only: a camera outside the wall looks straight in), floor, ceiling,
//                        the window's collar and glass, the console, rails, lockers
//   <CabinLights dir? ring? cabin? />   the ring's warm light coming in through the window = the hard "key" (people read only
//                        this light), a soft cabin fill, two warm lamps
// No text, no logos, no blinking: the little console lights breathe slowly.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { StageCtx } from "../../engine/context";
import { canvasTexture } from "../../engine/texcache";
import { SHIP } from "./ship";

export type V3 = [number, number, number];
const D2R = Math.PI / 180;
const G = new Map<string, THREE.BufferGeometry>();
const geo = (k: string, make: () => THREE.BufferGeometry) => { let g = G.get(k); if (!g) { g = make(); G.set(k, g); } return g; };
const C = SHIP.window.center, R = SHIP.innerR, H = SHIP.ceilY - SHIP.floorY;
const latheZ = (pts: [number, number][], seg = 96) => { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg); g.rotateX(Math.PI / 2); return g; };

/** the wall: 1 texture = the whole turn x the height (soft seams only, no fine pattern) */
const wallTex = () => canvasTexture("hole:cabin:wall", 4096, 1024, 1, 0, (g) => {
  let s = 17; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = "#e9e6df"; g.fillRect(0, 0, 4096, 1024);
  const n = 16, w = 4096 / n;
  for (let i = 0; i < n; i++) {
    const x = i * w;
    for (const [y0, h] of [[110, 250], [360, 330], [690, 230]] as [number, number][]) {
      const k = r();
      g.fillStyle = k < 0.3 ? "#dcd8cf" : k < 0.45 ? "#cfccc6" : "#ebe8e1"; g.fillRect(x, y0, w, h);
      const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, "rgba(255,255,255,0.18)"); gr.addColorStop(1, "rgba(80,74,66,0.14)"); g.fillStyle = gr; g.fillRect(x, y0, w, h);
      g.strokeStyle = "rgba(72,70,68,0.6)"; g.lineWidth = 7; g.strokeRect(x, y0, w, h);
      const q = r();
      if (q < 0.34) { g.fillStyle = "#59616b"; g.beginPath(); g.roundRect(x + 34, y0 + 36, w - 68, h - 72, 20); g.fill(); g.fillStyle = "#f07a2b"; g.beginPath(); g.roundRect(x + w / 2 - 46, y0 + h / 2 - 12, 92, 24, 10); g.fill(); }
      else if (q < 0.5) { g.strokeStyle = "rgba(72,70,68,0.45)"; g.lineWidth = 6; g.beginPath(); g.roundRect(x + 40, y0 + 44, w - 80, h - 88, 26); g.stroke(); }
    }
  }
  g.fillStyle = "#4a515a"; g.fillRect(0, 0, 4096, 60); g.fillRect(0, 920, 4096, 104);
  g.fillStyle = "#f07a2b"; g.fillRect(0, 84, 4096, 26); g.fillRect(0, 894, 4096, 26);
});
const screenTex = () => canvasTexture("hole:cabin:screen", 512, 256, 1, 0, (g) => {
  g.fillStyle = "#14222b"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#58c0cf"; g.lineWidth = 7; g.beginPath(); g.arc(150, 128, 78, 0, 7); g.stroke();
  g.strokeStyle = "#f0a04b"; g.lineWidth = 9; g.beginPath(); g.arc(150, 128, 44, 0.4, 4.4); g.stroke();
  g.fillStyle = "#0a0f13"; g.beginPath(); g.arc(150, 128, 26, 0, 7); g.fill();
  for (let i = 0; i < 5; i++) { g.fillStyle = i === 1 ? "#f0a04b" : "#58c0cf"; g.fillRect(290, 52 + i * 34, 60 + ((i * 53) % 120), 14); }
});
const cut = (m: THREE.MeshStandardMaterial) => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSl;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSl = (modelMatrix * vec4(position, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSl;")
      .replace("void main() {", `void main() {\n  if (vSl.z > 0.0 && length(vSl.xy - vec2(${C[0].toFixed(3)}, ${C[1].toFixed(3)})) < 0.86) discard;`);
  };
  m.customProgramCacheKey = () => "hole:cabin:cut";
  return m;
};

export const Cabin: React.FC<{ glass?: boolean }> = ({ glass = true }) => {
  const st = useContext(StageCtx), f = st?.f ?? 0;
  const M = useMemo(() => {
    const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.04, envMapIntensity: 0.25, ...o });
    return {
      wall: cut(std({ map: wallTex(), side: THREE.BackSide })), grey: std({ color: "#454d57", metalness: 0.25, roughness: 0.5 }), dark: std({ color: "#2c3138" }), collar: std({ color: "#2a3037", roughness: 0.75 }), white: std({ color: "#e6e4de" }),
      floor: std({ color: "#6c7078", side: THREE.DoubleSide }), metal: std({ color: "#b9c0c8", metalness: 0.5, roughness: 0.4 }),
      orange: std({ color: "#f07a2b", emissive: "#f07a2b", emissiveIntensity: 0.1 }), strip: new THREE.MeshBasicMaterial({ color: "#fff1dc" }),
      scr: new THREE.MeshBasicMaterial({ map: screenTex() }), l1: new THREE.MeshBasicMaterial(), l2: new THREE.MeshBasicMaterial(),
      glass: new THREE.MeshBasicMaterial({ map: canvasTexture("hole:cabin:shine", 512, 512, 1, 0, (g) => {
        g.clearRect(0, 0, 512, 512); g.translate(170, 130); g.rotate(-0.72);
        for (let y = -60; y < 60; y++) { const a = Math.pow(Math.cos((y / 60) * Math.PI / 2), 2) * 0.5; const gx = g.createLinearGradient(-150, 0, 150, 0); gx.addColorStop(0, "rgba(255,240,220,0)"); gx.addColorStop(0.5, `rgba(255,240,220,${a})`); gx.addColorStop(1, "rgba(255,240,220,0)"); g.fillStyle = gx; g.fillRect(-150, y, 300, 1.5); }
      }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.16 }),
    };
  }, []);
  useEffect(() => () => Object.values(M).forEach((m) => m.dispose()), [M]);
  M.strip.color.setRGB(2.0, 1.85, 1.6);
  M.scr.color.setScalar(1.2);
  const b1 = 0.6 + 0.4 * Math.sin(f * 0.07), b2 = 0.6 + 0.4 * Math.sin(f * 0.05 + 2);
  M.l1.color.setRGB(1.5 * b1 + 0.2, 0.55 * b1 + 0.08, 0.08); M.l2.color.setRGB(0.1, 0.8 * b2 + 0.15, 0.9 * b2 + 0.15);
  const around = (deg: number, r: number, y: number): V3 => [Math.sin(deg * D2R) * r, y, Math.cos(deg * D2R) * r];
  const box = (k: string, s: V3, m: THREE.Material, p: V3, r: V3 = [0, 0, 0]) => <mesh key={k} geometry={geo(`b${s.join(",")}`, () => new THREE.BoxGeometry(...s))} material={m} position={p} rotation={r} receiveShadow />;
  return (
    <group>
      <mesh geometry={geo("wall", () => { const g = new THREE.CylinderGeometry(R, R, H, 128, 1, true); g.rotateY(Math.PI / 16); return g; })} material={M.wall} position={[0, (SHIP.ceilY + SHIP.floorY) / 2, 0]} receiveShadow />
      <mesh geometry={geo("fl", () => { const g = new THREE.CircleGeometry(R, 64); g.rotateX(-Math.PI / 2); return g; })} material={M.floor} position={[0, SHIP.floorY, 0]} receiveShadow />
      <mesh geometry={geo("ce", () => { const g = new THREE.CircleGeometry(R, 64); g.rotateX(Math.PI / 2); return g; })} material={M.white} position={[0, SHIP.ceilY, 0]} />
      <mesh geometry={geo("st", () => { const g = new THREE.TorusGeometry(R - 0.11, 0.035, 10, 96); g.rotateX(Math.PI / 2); return g; })} material={M.strip} position={[0, SHIP.ceilY - 0.05, 0]} />
      {/* the window: the same thick dark collar and orange trim as outside */}
      <mesh geometry={geo("col", () => latheZ([[0.74, 1.6], [0.74, 1.06], [0.775, 1.0], [0.93, 1.0], [0.99, 1.05], [0.99, 1.5]]))} material={M.collar} position={[C[0], C[1], 0]} receiveShadow />
      <mesh geometry={geo("tr", () => new THREE.TorusGeometry(0.772, 0.032, 12, 96))} material={M.orange} position={[C[0], C[1], 1.0]} />
      {[22, 67, 112, 157, 202, 247, 292, 337].map((a) => <mesh key={`bo${a}`} geometry={geo("bolt", () => { const g = new THREE.CylinderGeometry(0.026, 0.026, 0.03, 16); g.rotateX(Math.PI / 2); return g; })} material={M.metal} position={[C[0] + 0.875 * Math.cos(a * D2R), C[1] + 0.875 * Math.sin(a * D2R), 0.99]} />)}
      {glass ? <mesh geometry={geo("gl", () => { const g = new THREE.CircleGeometry(0.739, 72); g.rotateY(Math.PI); return g; })} material={M.glass} position={[C[0], C[1], SHIP.window.glassZ]} renderOrder={12} /> : null}
      {/* grab rails beside the window, lockers, pipes */}
      {[-62, 62].map((a) => <group key={`r${a}`} position={around(a, R - 0.09, 0.1)}>
        <mesh geometry={geo("rail", () => new THREE.CapsuleGeometry(0.022, 0.8, 6, 14))} material={M.orange} />
        {box(`ra${a}`, [0.05, 0.05, 0.05], M.grey, [0, 0.3, 0], [0, a * D2R, 0])}{box(`rb${a}`, [0.05, 0.05, 0.05], M.grey, [0, -0.3, 0], [0, a * D2R, 0])}
      </group>)}
      {[-38, 38].map((a, i) => <group key={`c${a}`} position={around(a, R - 0.1, -0.86)} rotation={[-0.35, a * D2R + Math.PI, 0]}>
        {box(`cb${a}`, [0.5, 0.3, 0.12], M.grey, [0, 0, 0])}
        <mesh geometry={geo("scr", () => new THREE.PlaneGeometry(0.34, 0.17))} material={M.scr} position={[0, 0.03, 0.067]} />
        {[0, 1, 2].map((k) => <mesh key={k} geometry={geo("led", () => new THREE.CircleGeometry(0.014, 20))} material={(k + i) % 2 ? M.l1 : M.l2} position={[-0.12 + k * 0.12, -0.1, 0.068]} />)}
      </group>)}
    </group>
  );
};

/** `dir` = direction from the cabin toward the ring of light outside (the key comes from there), `ring` its strength */
export const CabinLights: React.FC<{ dir?: V3; ring?: number; cabin?: number; color?: string }> = ({ dir = [-0.1, 0.25, 1], ring = 1, cabin = 1, color = "#ffe9cf" }) => {
  const L = useMemo(() => {
    const key = new THREE.DirectionalLight(); key.name = "key";
    return { key, hemi: new THREE.HemisphereLight("#fff2df", "#6b6258", 1), a: new THREE.PointLight("#ffe6c4", 1, 4, 2), b: new THREE.PointLight("#ffc98c", 1, 3, 2) };
  }, []);
  const d = new THREE.Vector3(...dir).normalize();
  L.key.color.set(color); L.key.intensity = 2.8 * ring; L.key.position.set(d.x * 40, d.y * 40, d.z * 40); L.key.target.position.set(0, 0, 0);
  L.hemi.intensity = 0.75 * cabin; L.a.intensity = 1.6 * cabin; L.a.position.set(0, 0.85, 0.1); L.b.intensity = 0.35 * ring; L.b.position.set(C[0], C[1], 1.35);
  return <><primitive object={L.key} dispose={null} /><primitive object={L.key.target} dispose={null} /><primitive object={L.hemi} dispose={null} /><primitive object={L.a} dispose={null} /><primitive object={L.b} dispose={null} /></>;
};
