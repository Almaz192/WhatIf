// What If 06 v3 - the BIG WINDOW of the opening shot (agent A, A1a only): the round front end of a small station module
// seen from outside, filling the width of a 9:16 frame: a metal ring with bolts round a large clear window, a collar of
// white hull blanket with a soft edge, a yellow handrail, the module running away behind it; inside, a narrow padded
// cabin with two light strips, the inner hatch at the far end and a red alarm lamp. Local frame: the window centre at
// the origin, facing +z (toward the camera), metres. Put the person inside the same group (head about z -0.27).
//   <BigWindow pulse />     WIN = { r (clear radius), ring (outer radius), hull (outer radius) }
// Nothing here is used by any other shot. Geometry is cached, materials are created once.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { StageCtx } from "../../engine/context";
import { canvasTexture } from "../../engine/texcache";
import { mliTex } from "./mats";

type V3 = [number, number, number];
export const WIN = { r: 0.29, ring: 0.36, hull: 0.418 } as const;
const G = new Map<string, THREE.BufferGeometry>();
const geo = <T extends THREE.BufferGeometry>(k: string, make: () => T): T => { let g = G.get(k) as T | undefined; if (!g) { g = make(); G.set(k, g); } return g; };
const padTex = (frame: number) => {
  const t = canvasTexture("space:pad2", 512, 512, 1, frame, (g) => {
    g.fillStyle = "#cfd0cc"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = i * 128, y = j * 128, gr = g.createRadialGradient(x + 64, y + 64, 8, x + 64, y + 64, 92);
      gr.addColorStop(0, "rgba(255,255,255,0.25)"); gr.addColorStop(1, "rgba(60,64,72,0.3)");
      g.fillStyle = gr; g.fillRect(x, y, 128, 128);
    }
    g.strokeStyle = "rgba(50,54,62,0.6)"; g.lineWidth = 5;
    for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16;
  return t;
};

export const BigWindow: React.FC<{ pulse?: number }> = ({ pulse = 0 }) => {
  const f = useContext(StageCtx)?.f ?? 0;
  const M = useMemo(() => {
    const ht = mliTex(f).clone(); ht.needsUpdate = true; ht.repeat.set(2, 1.2);
    const pt = padTex(f).clone(); pt.needsUpdate = true; pt.repeat.set(3, 2.6);
    return {
      ht, pt,
      hull: new THREE.MeshStandardMaterial({ map: ht, roughness: 0.82, side: THREE.DoubleSide }),
      ring: new THREE.MeshStandardMaterial({ color: "#8d9bb0", roughness: 0.36, metalness: 0.7 }),
      lip: new THREE.MeshStandardMaterial({ color: "#2b3138", roughness: 0.6, metalness: 0.4 }),
      bolt: new THREE.MeshStandardMaterial({ color: "#8c939d", roughness: 0.4, metalness: 0.8 }),
      yellow: new THREE.MeshStandardMaterial({ color: "#f2b822", roughness: 0.5 }),
      wall: new THREE.MeshStandardMaterial({ map: pt, roughness: 0.9, side: THREE.BackSide }),
      end: new THREE.MeshStandardMaterial({ color: "#8e959e", roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide }),
      dark: new THREE.MeshStandardMaterial({ color: "#3d434b", roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide }),
      strip: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fff1dc", emissiveIntensity: 2.4 }),
      mask: new THREE.MeshBasicMaterial({ colorWrite: false }),
      lamp: new THREE.MeshStandardMaterial({ color: "#3a0a08", emissive: "#ff2a1a", emissiveIntensity: 0 }),
      glass: new THREE.MeshPhysicalMaterial({ color: "#a8c4e0", roughness: 0.03, transparent: true, opacity: 0.1, envMapIntensity: 1.2, depthWrite: false }),
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { Object.values(M).forEach((m) => (m as { dispose: () => void }).dispose()); }, [M]);
  const L = useMemo(() => ({ red: new THREE.PointLight("#ff2a1a", 0, 3, 1.6), cab: new THREE.PointLight("#ffeedd", 1, 4, 1.6) }), []);
  M.lamp.emissiveIntensity = 0.5 + 7 * pulse;
  M.strip.emissiveIntensity = 2.4 - 1.3 * pulse;
  L.red.intensity = 1.5 * pulse; L.red.position.set(-0.22, 0.2, -0.85);
  L.cab.intensity = 0.55 - 0.3 * pulse; L.cab.position.set(0, 0.3, -1.0);
  const len = 2.0, rin = WIN.hull - 0.012;
  const ph = (n: number, r: number, o = 0) => Array.from({ length: n }, (_, i) => { const a = ((i + o) / n) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]; });
  return (
    <group>
      {/* outside: the collar (soft edge) and the module behind it */}
      <mesh geometry={geo("bw:hull", () => {
        const R = WIN.hull, pts = [[WIN.ring - 0.02, 0.0], [R - 0.035, 0.0], [R - 0.012, -0.008], [R, -0.03], [R + 0.002, -0.08], [R + 0.002, -len]].map(([r, z]) => new THREE.Vector2(r, z));
        const g = new THREE.LatheGeometry(pts, 96); g.rotateX(Math.PI / 2); return g;
      })} material={M.hull} castShadow receiveShadow />
      <mesh geometry={geo("bw:ring", () => {
        const a = WIN.r, b = WIN.ring, pts = [[a - 0.004, -0.06], [a - 0.004, 0.012], [a + 0.004, 0.028], [a + 0.014, 0.034], [b - 0.012, 0.034], [b - 0.002, 0.026], [b, 0.012], [b, -0.01]].map(([r, z]) => new THREE.Vector2(r, z));
        const g = new THREE.LatheGeometry(pts, 96); g.rotateX(Math.PI / 2); return g;
      })} material={M.ring} castShadow receiveShadow />
      <mesh geometry={geo("bw:lip", () => new THREE.TorusGeometry(WIN.r + 0.002, 0.009, 10, 96))} material={M.lip} position={[0, 0, 0.026]} />
      {ph(20, (WIN.r + WIN.ring) / 2 + 0.004, 0.5).map(([x, y], i) => <mesh key={`b${i}`} geometry={geo("bw:bolt", () => { const g = new THREE.CylinderGeometry(0.0085, 0.0095, 0.012, 6); g.rotateX(Math.PI / 2); return g; })} material={M.bolt} position={[x, y, 0.038]} castShadow />)}
      {/* hull seams: thin straps across the collar */}
      {ph(8, (WIN.ring + WIN.hull) / 2 - 0.004, 0.5).map(([x, y], i) => <mesh key={`s${i}`} geometry={geo("bw:strap", () => new THREE.BoxGeometry(0.05, 0.012, 0.008))} material={M.bolt} position={[x, y, 0.001]} rotation={[0, 0, Math.atan2(y, x)]} />)}
      {/* a handrail curved round the upper right of the collar */}
      <group rotation={[0, 0, 0.32]}>
        <mesh geometry={geo("bw:rail", () => new THREE.TorusGeometry(WIN.hull - 0.03, 0.0085, 10, 40, 0.95))} material={M.yellow} position={[0, 0, 0.05]} castShadow />
        {[0.06, 0.89].map((a) => <mesh key={a} geometry={geo("bw:post", () => { const g = new THREE.CylinderGeometry(0.007, 0.007, 0.05, 10); g.rotateX(Math.PI / 2); return g; })} material={M.bolt} position={[Math.cos(a) * (WIN.hull - 0.03), Math.sin(a) * (WIN.hull - 0.03), 0.025]} />)}
      </group>
      {/* depth only (draws nothing): the person's arms and legs never show past the module's edge, the sky stays visible */}
      <mesh geometry={geo("bw:mask", () => new THREE.RingGeometry(WIN.hull - 0.02, 4, 96))} material={M.mask} position={[0, 0, -0.05]} renderOrder={-20} />
      {/* inside */}
      <mesh geometry={geo("bw:tube", () => { const g = new THREE.CylinderGeometry(WIN.r, WIN.r, 0.1, 64, 1, true); g.rotateX(Math.PI / 2); return g; })} material={M.dark} position={[0, 0, -0.07]} />
      <mesh geometry={geo("bw:wall", () => { const g = new THREE.CylinderGeometry(rin, rin, len - 0.12, 64, 2, true); g.rotateX(Math.PI / 2); return g; })} material={M.wall} position={[0, 0, -(len + 0.12) / 2]} receiveShadow />
      <mesh geometry={geo("bw:end", () => new THREE.CircleGeometry(rin, 64))} material={M.end} position={[0, 0, -len + 0.01]} receiveShadow />
      <mesh geometry={geo("bw:hatch", () => new THREE.TorusGeometry(0.27, 0.025, 10, 48))} material={M.dark} position={[0, -0.02, -len + 0.03]} />
      <mesh geometry={geo("bw:hwin", () => new THREE.CircleGeometry(0.1, 32))} material={M.dark} position={[0, 0.06, -len + 0.03]} />
      {[-0.55, 0.55].map((a) => <mesh key={a} geometry={geo("bw:strip", () => new THREE.BoxGeometry(0.05, 0.014, 1.5))} material={M.strip} position={[Math.sin(a) * (rin - 0.02), Math.cos(a) * (rin - 0.02), -1.1]} rotation={[0, 0, -a]} />)}
      <group position={[-0.265, 0.2, -0.72]} rotation={[0.5, 0.4, 0.9]}>
        <mesh geometry={geo("bw:lampB", () => new THREE.CylinderGeometry(0.06, 0.065, 0.03, 24))} material={M.dark} />
        <mesh geometry={geo("bw:lampD", () => new THREE.SphereGeometry(0.048, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2))} material={M.lamp} position={[0, 0.012, 0]} rotation={[Math.PI, 0, 0]} />
      </group>
      <mesh geometry={geo("bw:glass", () => new THREE.CircleGeometry(WIN.r, 64))} material={M.glass} position={[0, 0, 0.004] as V3} renderOrder={4} />
      <primitive object={L.red} dispose={null} /><primitive object={L.cab} dispose={null} />
    </group>
  );
};
