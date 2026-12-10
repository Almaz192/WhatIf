// READY (agent A, 2026-12-10): stable API below; detail / look may still be tuned (never the signatures).
// What If 06 - the friend's lab module INTERIOR (shared world frame, layout.ts): a square tunnel (+-1.0 m in y and z)
// along x lined with equipment racks (light grey-blue panels, cable bundles, storage bags, handrails, soft LED light
// strips), the vestibule to the airlock on the +z wall (x = AIR.x), the window on the +z wall (WINDOW, a real opening
// to space), the laptop on a bracket at LAPTOP (screen toward +z: an abstract music player, no text) where the friend
// floats (FRIEND_SPOT, rotationY 180 = facing -z, back to the airlock and the window).
//   <Module laptop? screen? />           <ModuleLights intensity? />  (the cabin key "key" + fills; use inside)
//   <Headphones position rotation scale? color? />  the friend's headphones as a loose prop (after he takes them off)
//   anchors: LAPTOP, FRIEND_SPOT, WINDOW (inner end: WINDOW.inner)
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { StageCtx } from "../../engine/context";
import { canvasTexture } from "../../engine/texcache";
import { AIR, LAB, LAPTOP, WINDOW } from "./layout";
import { withHoles } from "./mats";
export { LAPTOP, FRIEND_SPOT } from "./layout";

type V3 = [number, number, number];
const G = new Map<string, THREE.BufferGeometry>();
const geo = <T extends THREE.BufferGeometry>(k: string, make: () => T): T => { let g = G.get(k) as T | undefined; if (!g) { g = make(); G.set(k, g); } return g; };

/** rack fronts: soft grey-blue panels, latches, small coloured blocks, vents (no text); 1 texture = 2 x 2 m */
const rackTex = (frame: number) => {
  const t = canvasTexture("space:rack", 1024, 1024, 1, frame, (g) => {
    let s = 9; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    g.fillStyle = "#c9d0d6"; g.fillRect(0, 0, 1024, 1024);
    const cols = ["#d6dce1", "#bcc5cd", "#cfd5d0", "#e2e4e0"];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) {
      const x = i * 512 + 10, y = j * 256 + 10;
      g.fillStyle = cols[(i + j * 3) % 4]; g.fillRect(x, y, 492, 236);
      g.strokeStyle = "rgba(60,68,78,0.45)"; g.lineWidth = 3; g.strokeRect(x, y, 492, 236);
      g.fillStyle = "rgba(60,68,78,0.55)";
      for (const [px, py] of [[16, 16], [476, 16], [16, 220], [476, 220]]) { g.beginPath(); g.arc(x + px, y + py, 5, 0, 7); g.fill(); }
      const k = r();
      if (k < 0.35) { for (let q = 0; q < 8; q++) { g.fillStyle = "rgba(70,78,88,0.5)"; g.fillRect(x + 60, y + 60 + q * 14, 200, 6); } }
      else if (k < 0.7) { g.fillStyle = ["#d96b4a", "#3f8fbf", "#e8c34a", "#5aa06a"][Math.floor(r() * 4)]; g.fillRect(x + 300, y + 40, 90, 50); g.fillStyle = "#4d5662"; g.fillRect(x + 60, y + 120, 180, 70); }
      else { g.fillStyle = "#e9ecee"; g.fillRect(x + 50, y + 40, 150, 90); g.strokeStyle = "rgba(60,68,78,0.5)"; g.strokeRect(x + 50, y + 40, 150, 90); }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16;
  return t;
};
/** the laptop screen: a dark music player, album square, waveform bars, a progress line (no words) */
const screenTex = (frame: number, phase: number) => canvasTexture(`space:screen:${phase}`, 512, 320, 1, frame, (g) => {
  g.fillStyle = "#121826"; g.fillRect(0, 0, 512, 320);
  const gr = g.createLinearGradient(30, 30, 180, 180); gr.addColorStop(0, "#e2704f"); gr.addColorStop(1, "#7b3fa0");
  g.fillStyle = gr; g.fillRect(30, 30, 150, 150);
  for (let i = 0; i < 26; i++) { const h = 20 + 70 * Math.abs(Math.sin(i * 0.7 + phase * 1.3) * Math.cos(i * 0.31 + phase)); g.fillStyle = "#4fd1c5"; g.fillRect(205 + i * 11, 150 - h, 7, h); }
  g.fillStyle = "#3a4458"; g.fillRect(30, 230, 452, 8); g.fillStyle = "#4fd1c5"; g.fillRect(30, 230, 180 + phase * 4, 8);
  g.fillStyle = "#e8edf5"; g.beginPath(); g.moveTo(240, 262); g.lineTo(240, 300); g.lineTo(272, 281); g.closePath(); g.fill();
});

export const Headphones: React.FC<{ position?: V3; rotation?: V3; scale?: number; color?: string }> = ({ position, rotation, scale = 1, color = "#2a2d33" }) => {
  const M = useMemo(() => ({ shell: new THREE.MeshStandardMaterial({ color, roughness: 0.5 }), pad: new THREE.MeshStandardMaterial({ color: "#16181c", roughness: 0.9 }) }), [color]);
  useEffect(() => () => Object.values(M).forEach((m) => m.dispose()), [M]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo("hp:band", () => new THREE.TorusGeometry(0.1, 0.012, 8, 32, Math.PI))} material={M.shell} castShadow />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.1, -0.01, 0]}>
          <mesh geometry={geo("hp:cup", () => { const g = new THREE.CylinderGeometry(0.045, 0.045, 0.035, 24); g.rotateZ(Math.PI / 2); return g; })} material={M.shell} castShadow />
          <mesh geometry={geo("hp:pad", () => { const g = new THREE.CylinderGeometry(0.04, 0.04, 0.02, 24); g.rotateZ(Math.PI / 2); return g; })} material={M.pad} position={[-s * 0.024, 0, 0]} />
        </group>
      ))}
    </group>
  );
};

export type ModuleProps = { laptop?: boolean; screen?: boolean };
export const Module: React.FC<ModuleProps> = ({ laptop = true, screen = true }) => {
  const st = useContext(StageCtx);
  const f = st?.f ?? 0;
  const L = LAB.x1 - LAB.x0 - 0.8, cx = (LAB.x0 + LAB.x1) / 2, H = LAB.half;
  const M = useMemo(() => {
    const rt = rackTex(f).clone(); rt.needsUpdate = true; rt.repeat.set(L / 2, 1);
    const holes = [{ c: [AIR.x, 0, H] as V3, n: [0, 0, 1] as V3, r: 0.6 }, { c: WINDOW.inner, n: [0, 0, 1] as V3, r: WINDOW.r + 0.06 }];
    const rack = withHoles(new THREE.MeshStandardMaterial({ map: rt, roughness: 0.7, metalness: 0.1, side: THREE.DoubleSide }), holes);
    const corner = new THREE.MeshStandardMaterial({ color: "#aab3bc", roughness: 0.5, metalness: 0.4 });
    const strip = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#f3f6ff", emissiveIntensity: 3.0 });
    const bag = new THREE.MeshStandardMaterial({ color: "#d2c6a8", roughness: 0.95 });
    const bag2 = new THREE.MeshStandardMaterial({ color: "#a9b6bf", roughness: 0.95 });
    const cable = new THREE.MeshStandardMaterial({ color: "#2b2f36", roughness: 0.6 });
    const cable2 = new THREE.MeshStandardMaterial({ color: "#3f6fb0", roughness: 0.6 });
    const lap = new THREE.MeshStandardMaterial({ color: "#3b4048", roughness: 0.45, metalness: 0.5 });
    const scr = new THREE.MeshBasicMaterial({ map: screenTex(f, 0), toneMapped: true });
    const endWall = new THREE.MeshStandardMaterial({ color: "#c3cad1", roughness: 0.6, metalness: 0.2 });
    return { rack, corner, strip, bag, bag2, cable, cable2, lap, scr, endWall, rt };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => Object.values(M).forEach((m) => (m as { dispose: () => void }).dispose()), [M]);
  M.scr.map = screenTex(f, Math.floor(f / 4) % 16);
  M.scr.color.setScalar(screen ? 1.6 : 0.05);
  const wall = (k: string, pos: V3, rot: V3) => <mesh key={k} geometry={geo("mod:wall", () => new THREE.PlaneGeometry(L, 2 * H))} material={M.rack} position={pos} rotation={rot} receiveShadow castShadow />;
  const cables: [V3[], THREE.Material][] = [
    [[[cx - 4, H - 0.08, -H + 0.08], [cx - 1, H - 0.12, -H + 0.1], [cx + 2, H - 0.07, -H + 0.12], [cx + 4.5, H - 0.1, -H + 0.08]], M.cable],
    [[[cx - 3, -H + 0.1, -H + 0.1], [cx, -H + 0.14, -H + 0.15], [cx + 3, -H + 0.09, -H + 0.1]], M.cable2],
  ];
  return (
    <group>
      {wall("n", [cx, 0, -H], [0, 0, 0])}
      {wall("p", [cx, 0, H], [0, Math.PI, 0])}
      {wall("t", [cx, H, 0], [Math.PI / 2, 0, 0])}
      {wall("b", [cx, -H, 0], [-Math.PI / 2, 0, 0])}
      {[LAB.x0 + 0.4, LAB.x1 - 0.4].map((x, i) => <mesh key={`e${i}`} geometry={geo("mod:end", () => new THREE.PlaneGeometry(2 * H, 2 * H))} material={M.endWall} position={[x, 0, 0]} rotation={[0, i ? -Math.PI / 2 : Math.PI / 2, 0]} receiveShadow />)}
      {/* corner beams with LED strips */}
      {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sy, sz], i) => (
        <group key={`c${i}`}>
          <mesh geometry={geo("mod:corner", () => new THREE.BoxGeometry(L, 0.16, 0.16))} material={M.corner} position={[cx, sy * (H - 0.06), sz * (H - 0.06)]} castShadow receiveShadow />
          {sy > 0 ? <mesh geometry={geo("mod:led", () => new THREE.BoxGeometry(L - 0.4, 0.03, 0.05))} material={M.strip} position={[cx, sy * (H - 0.15), sz * (H - 0.15)]} rotation={[sz * Math.PI / 4, 0, 0]} /> : null}
        </group>
      ))}
      {/* window shaft opening frame (inside) */}
      <mesh geometry={geo("mod:winRim", () => new THREE.TorusGeometry(WINDOW.r + 0.07, 0.03, 8, 40))} material={M.corner} position={[WINDOW.inner[0], WINDOW.inner[1], H - 0.015]} />
      <mesh geometry={geo("mod:vestRim", () => new THREE.TorusGeometry(0.62, 0.035, 8, 48))} material={M.corner} position={[AIR.x, 0, H - 0.015]} />
      {/* bags, cables */}
      <mesh geometry={geo("mod:bag1", () => new THREE.BoxGeometry(0.5, 0.36, 0.3))} material={M.bag} position={[cx - 3.2, -0.55, -0.82]} castShadow receiveShadow />
      <mesh geometry={geo("mod:bag2", () => new THREE.BoxGeometry(0.42, 0.3, 0.28))} material={M.bag2} position={[cx - 2.7, 0.6, 0.84]} castShadow receiveShadow />
      <mesh geometry={geo("mod:bag3", () => new THREE.BoxGeometry(0.4, 0.3, 0.3))} material={M.bag} position={[cx + 3.4, 0.62, -0.84]} castShadow receiveShadow />
      {cables.map(([p, m], i) => <mesh key={`cb${i}`} geometry={geo(`mod:cable${i}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...v))), 40, 0.018, 8))} material={m} castShadow />)}
      {/* laptop on a bracket (screen toward +z) */}
      {laptop ? <group position={LAPTOP}>
        <mesh geometry={geo("mod:arm", () => new THREE.BoxGeometry(0.04, 0.04, 0.36))} material={M.corner} position={[0, -0.12, -0.2]} castShadow />
        <mesh geometry={geo("mod:base", () => new THREE.BoxGeometry(0.34, 0.018, 0.24))} material={M.lap} position={[0, -0.12, 0.1]} castShadow receiveShadow />
        <group position={[0, -0.11, 0.0]} rotation={[-0.32, 0, 0]}>
          <mesh geometry={geo("mod:lid", () => new THREE.BoxGeometry(0.34, 0.23, 0.012))} material={M.lap} position={[0, 0.115, -0.008]} castShadow />
          <mesh geometry={geo("mod:scr", () => new THREE.PlaneGeometry(0.31, 0.195))} material={M.scr} position={[0, 0.115, 0.0]} />
        </group>
      </group> : null}
    </group>
  );
};

/** the lab's light: a cool-white key from the LED strips (directional "key", no shadows), fill, two soft point lights */
export const ModuleLights: React.FC<{ intensity?: number }> = ({ intensity = 1 }) => {
  const L = useMemo(() => {
    const key = new THREE.DirectionalLight("#f4f7ff", 1.8); key.name = "key";
    const hemi = new THREE.HemisphereLight("#f2f5fa", "#7d8794", 1.0);
    const p1 = new THREE.PointLight("#f3f6ff", 2.2, 5, 2), p2 = new THREE.PointLight("#f3f6ff", 2.2, 5, 2);
    return { key, hemi, p1, p2 };
  }, []);
  L.key.intensity = 1.8 * intensity; L.hemi.intensity = 1.0 * intensity;
  L.key.position.set(LAPTOP[0] - 1.5, 3, 2.5); L.key.target.position.set(LAPTOP[0], 0, 0);
  L.p1.position.set(LAPTOP[0] - 1.6, 0.7, 0); L.p2.position.set(LAPTOP[0] + 1.8, 0.7, 0);
  L.p1.intensity = L.p2.intensity = 2.2 * intensity;
  return (
    <>
      <primitive object={L.key} dispose={null} /><primitive object={L.key.target} dispose={null} />
      <primitive object={L.hemi} dispose={null} /><primitive object={L.p1} dispose={null} /><primitive object={L.p2} dispose={null} />
    </>
  );
};
