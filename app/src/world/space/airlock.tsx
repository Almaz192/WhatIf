// READY (agent A, 2026-12-10): stable API below; detail / look may still be tuned (never the signatures).
// What If 06 - the airlock INTERIOR (shared world frame, layout.ts): a small padded cylinder (radius 1.05, along z) from
// the inner hatch (z AIR.zIn, with a small window into the friend's lab + a short vestibule) to the outer hatch opening
// (z AIR.zOut; the outer hatch DOOR itself belongs to <Station>, so render the airlock through <Station airlockInterior>
// or next to it), a porthole on the +x wall tilted toward the Earth (frost 0..1), the hatch lamp (red / green, pulse),
// two vents, the cord winch with its button, a thermos in a clip, handrails, storage bags and straps.
//   <Airlock hatch? innerHatch? lamp? pulse? frost? thermos? winchTurn? lights? />
//   <AirlockLights lamp pulse alarm? />  the cabin key light (directional "key", no sun inside) + soft lamps + the porthole
//        glow; use it INSTEAD of SpaceLights for shots inside (keep <SpaceSky> for the porthole / open hatch view).
//   <Thermos />, <Pen />, <StickyNote /> props (the thermos is the one from the clip; B6b catches it).
//   anchors: WINCH, WINCH_BUTTON, PORTHOLE, LAMP, VENTS, THERMOS_CLIP, INNER_WINDOW (layout.ts, re-exported)
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { StageCtx } from "../../engine/context";
import { canvasTexture } from "../../engine/texcache";
import { AIR, HATCH, INNER_WINDOW, LAB, LAMP, PORTHOLE, THERMOS_CLIP, VENTS, WINCH, WINCH_BUTTON } from "./layout";
import { withHoles } from "./mats";
export { WINCH, WINCH_BUTTON, PORTHOLE, LAMP, VENTS, THERMOS_CLIP, INNER_WINDOW } from "./layout";

type V3 = [number, number, number];
const D2R = Math.PI / 180;
const G = new Map<string, THREE.BufferGeometry>();
const geo = <T extends THREE.BufferGeometry>(k: string, make: () => T): T => { let g = G.get(k) as T | undefined; if (!g) { g = make(); G.set(k, g); } return g; };

/** padded wall panels: cream quilted squares with darker seams and velcro patches (1 texture = 1.1 x 1.1 m) */
const padTex = (frame: number) => {
  const t = canvasTexture("space:pad", 512, 512, 1, frame, (g) => {
    g.fillStyle = "#d7d3c8"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = i * 128, y = j * 128, gr = g.createRadialGradient(x + 64, y + 64, 8, x + 64, y + 64, 90);
      gr.addColorStop(0, "rgba(255,255,255,0.22)"); gr.addColorStop(1, "rgba(80,74,64,0.16)");
      g.fillStyle = gr; g.fillRect(x, y, 128, 128);
    }
    g.strokeStyle = "rgba(70,66,58,0.45)"; g.lineWidth = 3;
    for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
    g.fillStyle = "#9aa3ad"; g.fillRect(40, 300, 46, 26); g.fillRect(360, 90, 46, 26);   // velcro patches
    g.strokeStyle = "rgba(60,64,70,0.5)"; g.lineWidth = 2; g.strokeRect(300, 380, 150, 90); // a placard frame (blank)
    g.fillStyle = "#e9e5da"; g.fillRect(302, 382, 146, 86);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16;
  return t;
};
/** frost on glass: soft white crystals from the rim inward, alpha */
const frostTex = (frame: number) => canvasTexture("space:frost", 512, 512, 1, frame, (g) => {
  g.clearRect(0, 0, 512, 512);
  let s = 5; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 900; i++) {
    const a = r() * Math.PI * 2, d = 256 * (1 - Math.pow(r(), 2.2) * 0.85), x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, L = 8 + r() * 26;
    g.strokeStyle = `rgba(240,248,255,${0.25 + 0.4 * r()})`; g.lineWidth = 1 + r() * 1.5;
    g.beginPath(); g.moveTo(x, y); const b = a + Math.PI + (r() - 0.5); g.lineTo(x + Math.cos(b) * L, y + Math.sin(b) * L); g.stroke();
  }
  const gr = g.createRadialGradient(256, 256, 60, 256, 256, 256);
  gr.addColorStop(0, "rgba(230,240,250,0.05)"); gr.addColorStop(1, "rgba(230,240,250,0.55)");
  g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 256, 0, 7); g.fill();
});

export type AirlockProps = {
  hatch?: number;          // outer hatch 0..1 (the door is drawn by <Station>; here only for the light spilling in)
  innerHatch?: number;     // inner hatch 0 closed .. 1 open (swings into the vestibule)
  lamp?: "red" | "green" | "off";
  pulse?: number;          // lamp brightness 0..1 (animate it for the alarm blink; default 1)
  frost?: number;          // frost on the porthole 0..1
  thermos?: boolean;       // the thermos in its clip (default true; false once it has flown out)
  winchTurn?: number;      // drum rotation in turns (reeling in)
  lights?: boolean;        // the cabin light fixtures glow (default true)
};

// ---------------------------------------------------------------- props
const steelM = () => new THREE.MeshStandardMaterial({ color: "#d9dde2", roughness: 0.28, metalness: 0.9 });
export const Thermos: React.FC<{ position?: V3; rotation?: V3; scale?: number }> = ({ position, rotation, scale = 1 }) => {
  const M = useMemo(() => ({ steel: steelM(), cap: new THREE.MeshStandardMaterial({ color: "#2f8a83", roughness: 0.55 }), band: new THREE.MeshStandardMaterial({ color: "#1f2328", roughness: 0.7 }) }), []);
  useEffect(() => () => Object.values(M).forEach((m) => m.dispose()), [M]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo("th:body", () => new THREE.CylinderGeometry(0.038, 0.038, 0.22, 32))} material={M.steel} castShadow receiveShadow />
      <mesh geometry={geo("th:shoulder", () => new THREE.CylinderGeometry(0.03, 0.038, 0.025, 32))} material={M.steel} position={[0, 0.122, 0]} castShadow />
      <mesh geometry={geo("th:cap", () => new THREE.CylinderGeometry(0.033, 0.033, 0.055, 32))} material={M.cap} position={[0, 0.16, 0]} castShadow receiveShadow />
      <mesh geometry={geo("th:band", () => new THREE.CylinderGeometry(0.0395, 0.0395, 0.03, 32))} material={M.band} position={[0, -0.04, 0]} castShadow />
    </group>
  );
};
export const Pen: React.FC<{ position?: V3; rotation?: V3 }> = ({ position, rotation }) => {
  const M = useMemo(() => ({ body: new THREE.MeshStandardMaterial({ color: "#2c4f9e", roughness: 0.4 }), tip: steelM() }), []);
  useEffect(() => () => Object.values(M).forEach((m) => m.dispose()), [M]);
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo("pen:body", () => new THREE.CylinderGeometry(0.0055, 0.0055, 0.13, 12))} material={M.body} castShadow />
      <mesh geometry={geo("pen:tip", () => new THREE.ConeGeometry(0.0055, 0.016, 12))} material={M.tip} position={[0, -0.073, 0]} rotation={[Math.PI, 0, 0]} />
      <mesh geometry={geo("pen:clip", () => new THREE.BoxGeometry(0.002, 0.045, 0.004))} material={M.tip} position={[0.0065, 0.04, 0]} />
    </group>
  );
};
export const StickyNote: React.FC<{ position?: V3; rotation?: V3; curl?: number }> = ({ position, rotation, curl = 0.3 }) => {
  const M = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f5df5a", roughness: 0.85, side: THREE.DoubleSide }), []);
  useEffect(() => () => M.dispose(), [M]);
  const g = geo(`note:${curl.toFixed(2)}`, () => {
    const p = new THREE.PlaneGeometry(0.076, 0.076, 8, 8), a = p.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) { const y = a.getY(i) + 0.038; a.setZ(i, curl * 4 * y * y); }
    p.computeVertexNormals();
    return p;
  });
  return <mesh geometry={g} material={M} position={position} rotation={rotation} castShadow receiveShadow />;
};

// ---------------------------------------------------------------- lights inside
export type AirlockLightsProps = { lamp?: "red" | "green" | "off"; pulse?: number; alarm?: number; key?: never; intensity?: number };
/** the cabin light (a directional "key" from the ceiling, soft shadows off) + a warm fill, the lamp glow, the blue
 *  porthole glow. Use inside the airlock instead of <SpaceLights>. `alarm` 0..1 tints the key toward red (the toon cast
 *  takes a little of it). */
export const AirlockLights: React.FC<AirlockLightsProps> = ({ lamp = "red", pulse = 1, alarm = 0, intensity = 1 }) => {
  const L = useMemo(() => {
    const key = new THREE.DirectionalLight("#fff4e4", 1.9); key.name = "key";
    const hemi = new THREE.HemisphereLight("#fff2e0", "#5d6d86", 0.9);
    const lampL = new THREE.PointLight("#ff2a1a", 0, 2.6, 2);
    const port = new THREE.PointLight("#6f9bff", 1.4, 2.4, 2);
    const ceil = new THREE.PointLight("#fff0da", 2.0, 4.0, 2);
    return { key, hemi, lampL, port, ceil };
  }, []);
  const c = new THREE.Color("#fff4e4").lerp(new THREE.Color("#ff6a5a"), 0.55 * alarm * pulse);
  L.key.color.copy(c); L.key.intensity = 1.9 * intensity;
  L.key.position.set(AIR.x - 0.4, 2.0, 4.6); L.key.target.position.set(AIR.x + 0.2, -0.6, 3.6);
  L.hemi.intensity = 0.9 * intensity;
  L.lampL.color.set(lamp === "green" ? "#3cff6a" : "#ff2a1a"); L.lampL.intensity = lamp === "off" ? 0 : 2.2 * pulse;
  L.lampL.position.set(LAMP[0] + 0.15, LAMP[1] - 0.12, LAMP[2] + 0.2);
  L.port.position.set(PORTHOLE.center[0] - 0.3, PORTHOLE.center[1] + 0.1, PORTHOLE.center[2]);
  L.ceil.position.set(AIR.x, 0.85, 3.8); L.ceil.intensity = 2.0 * intensity;
  return (
    <>
      <primitive object={L.key} dispose={null} /><primitive object={L.key.target} dispose={null} />
      <primitive object={L.hemi} dispose={null} /><primitive object={L.lampL} dispose={null} />
      <primitive object={L.port} dispose={null} /><primitive object={L.ceil} dispose={null} />
    </>
  );
};

// ---------------------------------------------------------------- the airlock
export const Airlock: React.FC<AirlockProps> = ({ innerHatch = 0, lamp = "red", pulse = 1, frost = 0, thermos = true, winchTurn = 0, lights = true }) => {
  const st = useContext(StageCtx);
  const f = st?.f ?? 0;
  const len = AIR.zOut - AIR.zIn;
  const M = useMemo(() => {
    const pt = padTex(f).clone(); pt.needsUpdate = true; pt.repeat.set((2 * Math.PI * AIR.rIn) / 1.1, len / 1.1);
    const wall = withHoles(new THREE.MeshStandardMaterial({ map: pt, roughness: 0.9, side: THREE.BackSide }), [{ c: PORTHOLE.center, n: PORTHOLE.normal, r: PORTHOLE.r + 0.02 }]);
    const endIn = withHoles(new THREE.MeshStandardMaterial({ color: "#c9ccd0", roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide }), [{ c: [AIR.x, 0, AIR.zIn], n: [0, 0, 1], r: 0.56 }]);
    const endOut = withHoles(new THREE.MeshStandardMaterial({ color: "#c9ccd0", roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide }), [{ c: [AIR.x, 0, AIR.zOut], n: [0, 0, 1], r: HATCH.r + 0.02 }]);
    const door = withHoles(new THREE.MeshStandardMaterial({ color: "#b4bac2", roughness: 0.45, metalness: 0.55, side: THREE.DoubleSide }), [{ c: INNER_WINDOW.center, n: [0, 0, 1], r: INNER_WINDOW.r }]);
    const metal = new THREE.MeshStandardMaterial({ color: "#c3c8ce", roughness: 0.35, metalness: 0.8 });
    const dark = new THREE.MeshStandardMaterial({ color: "#3d434b", roughness: 0.6, metalness: 0.3 });
    const rail = new THREE.MeshStandardMaterial({ color: "#8e98a6", roughness: 0.4, metalness: 0.6 });
    const bag = new THREE.MeshStandardMaterial({ color: "#cdbf9e", roughness: 0.95 });
    const bag2 = new THREE.MeshStandardMaterial({ color: "#8fa0a8", roughness: 0.95 });
    const strap = new THREE.MeshStandardMaterial({ color: "#3a4a6a", roughness: 0.9 });
    const glass = new THREE.MeshPhysicalMaterial({ color: "#a8c4e0", roughness: 0.04, transparent: true, opacity: 0.12, envMapIntensity: 0.6, depthWrite: false });
    const frostM = new THREE.MeshBasicMaterial({ map: frostTex(f), transparent: true, opacity: 0, depthWrite: false, color: "#ffffff" });
    const lampM = new THREE.MeshStandardMaterial({ color: "#3a0a08", emissive: "#ff2a1a", emissiveIntensity: 0 });
    const strip = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fff1dc", emissiveIntensity: 3.2 });
    const cord = new THREE.MeshStandardMaterial({ color: "#ff6a1a", roughness: 0.6, emissive: "#ff5a10", emissiveIntensity: 0.05 });
    const btn = new THREE.MeshStandardMaterial({ color: "#2fa14a", roughness: 0.4, emissive: "#1f8a3a", emissiveIntensity: 0.6 });
    const vent = new THREE.MeshStandardMaterial({ color: "#5b636d", roughness: 0.5, metalness: 0.6 });
    return { wall, endIn, endOut, door, metal, dark, rail, bag, bag2, strap, glass, frostM, lampM, strip, cord, btn, vent, pt };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { Object.values(M).forEach((m) => (m as { dispose: () => void }).dispose()); }, [M]);
  M.frostM.opacity = Math.min(1, Math.max(0, frost)) * 0.95;
  const lampCol = lamp === "green" ? "#36ff6a" : "#ff2a1a";
  M.lampM.emissive.set(lampCol); M.lampM.color.set(lamp === "green" ? "#0a3a14" : "#3a0a08");
  M.lampM.emissiveIntensity = lamp === "off" ? 0 : 0.4 + 7 * pulse;
  M.strip.emissiveIntensity = lights ? 3.2 : 0;

  const cz = (AIR.zIn + AIR.zOut) / 2;
  const pq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...PORTHOLE.normal).normalize());
  const ia = -Math.min(1, Math.max(0, innerHatch)) * 100 * D2R;
  // rails along the wall (4 o'clock / 8 o'clock) on standoffs
  const railAt = (ang: number) => {
    const r = AIR.rIn - 0.07, x = AIR.x + Math.cos(ang) * r, y = Math.sin(ang) * r;
    return <mesh key={`r${ang}`} geometry={geo("al:rail", () => { const g = new THREE.CylinderGeometry(0.018, 0.018, 2.4, 12); g.rotateX(Math.PI / 2); return g; })} material={M.rail} position={[x, y, cz]} castShadow receiveShadow />;
  };
  return (
    <group>
      {/* shell */}
      <mesh geometry={geo("al:wall", () => { const g = new THREE.CylinderGeometry(AIR.rIn, AIR.rIn, len, 64, 4, true); g.rotateX(Math.PI / 2); return g; })} material={M.wall} position={[AIR.x, 0, cz]} receiveShadow castShadow />
      <mesh geometry={geo("al:endIn", () => new THREE.CircleGeometry(AIR.rIn + 0.01, 64))} material={M.endIn} position={[AIR.x, 0, AIR.zIn]} receiveShadow />
      <mesh geometry={geo("al:endOut", () => new THREE.CircleGeometry(AIR.rIn + 0.01, 64))} material={M.endOut} position={[AIR.x, 0, AIR.zOut]} receiveShadow />
      {/* light strips on the ceiling */}
      {[-0.35, 0.35].map((a) => <mesh key={`ls${a}`} geometry={geo("al:strip", () => new THREE.BoxGeometry(0.07, 0.02, 1.9))} material={M.strip} position={[AIR.x + Math.sin(a) * (AIR.rIn - 0.03), Math.cos(a) * (AIR.rIn - 0.03), cz]} rotation={[0, 0, -a]} />)}
      {railAt(-0.6)}{railAt(Math.PI + 0.6)}{railAt(Math.PI / 2 + 0.9)}
      {/* inner hatch: a door with a small window, the vestibule tunnel behind it */}
      <group position={[AIR.x - 0.56, 0, AIR.zIn - 0.02]} rotation={[0, ia, 0]}>
        <mesh geometry={geo("al:door", () => new THREE.CircleGeometry(0.6, 48))} material={M.door} position={[0.56, 0, 0]} castShadow receiveShadow />
        <mesh geometry={geo("al:doorRim", () => new THREE.TorusGeometry(0.58, 0.03, 8, 48))} material={M.metal} position={[0.56, 0, 0.02]} />
        <mesh geometry={geo("al:winRim", () => new THREE.TorusGeometry(INNER_WINDOW.r + 0.015, 0.018, 8, 32))} material={M.dark} position={[0.56, INNER_WINDOW.center[1], 0.02]} />
        <mesh geometry={geo("al:winGlass", () => new THREE.CircleGeometry(INNER_WINDOW.r, 32))} material={M.glass} position={[0.56, INNER_WINDOW.center[1], 0.004]} renderOrder={2} />
        <mesh geometry={geo("al:handle", () => new THREE.TorusGeometry(0.09, 0.014, 8, 20, Math.PI))} material={M.rail} position={[0.98, -0.05, 0.03]} rotation={[0, 0, -Math.PI / 2]} castShadow />
      </group>
      <mesh geometry={geo("al:vest", () => { const g = new THREE.CylinderGeometry(0.6, 0.6, AIR.zIn - LAB.half + 0.02, 48, 1, true); g.rotateX(Math.PI / 2); return g; })} material={M.endIn} position={[AIR.x, 0, (AIR.zIn + LAB.half) / 2]} />
      {/* outer hatch opening: a rim ring */}
      <mesh geometry={geo("al:outRim", () => new THREE.TorusGeometry(HATCH.r + 0.04, 0.035, 10, 64))} material={M.metal} position={[AIR.x, 0, AIR.zOut - 0.02]} />
      {/* porthole */}
      <group position={PORTHOLE.center} quaternion={pq}>
        <mesh geometry={geo("al:portRim", () => new THREE.TorusGeometry(PORTHOLE.r + 0.03, 0.035, 10, 48))} material={M.metal} castShadow />
        <mesh geometry={geo("al:portTube", () => { const g = new THREE.CylinderGeometry(PORTHOLE.r + 0.02, PORTHOLE.r + 0.02, 0.24, 40, 1, true); g.rotateX(Math.PI / 2); return g; })} material={M.dark} position={[0, 0, 0.12]} />
        <mesh geometry={geo("al:portGlass", () => new THREE.CircleGeometry(PORTHOLE.r + 0.02, 40))} material={M.glass} position={[0, 0, 0.1]} renderOrder={2} rotation={[0, Math.PI, 0]} />
        <mesh geometry={geo("al:portFrost", () => new THREE.CircleGeometry(PORTHOLE.r + 0.02, 40))} material={M.frostM} position={[0, 0, 0.095]} renderOrder={3} rotation={[0, Math.PI, 0]} />
      </group>
      {/* hatch lamp */}
      <group position={LAMP}>
        <mesh geometry={geo("al:lampBase", () => new THREE.BoxGeometry(0.14, 0.05, 0.14))} material={M.dark} rotation={[0, 0, 0]} />
        <mesh geometry={geo("al:lampDome", () => new THREE.SphereGeometry(0.055, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2))} material={M.lampM} position={[0, -0.025, 0]} rotation={[Math.PI, 0, 0]} />
      </group>
      {/* vents */}
      {VENTS.map((v, i) => (
        <group key={`v${i}`} position={v} rotation={[0, (v[0] < AIR.x ? 1 : -1) * Math.PI / 2, 0]}>
          <mesh geometry={geo("al:ventBox", () => new THREE.BoxGeometry(0.3, 0.2, 0.04))} material={M.vent} />
          {[-0.06, -0.02, 0.02, 0.06].map((y) => <mesh key={y} geometry={geo("al:slat", () => new THREE.BoxGeometry(0.26, 0.012, 0.03))} material={M.dark} position={[0, y, 0.02]} />)}
        </group>
      ))}
      {/* winch: bracket, motor, drum with the orange cord wound on it, button */}
      <group position={WINCH}>
        <mesh geometry={geo("al:winBr", () => new THREE.BoxGeometry(0.1, 0.32, 0.36))} material={M.dark} position={[-0.1, 0, 0]} />
        <group rotation={[0, 0, winchTurn * Math.PI * 2]}>
          <mesh geometry={geo("al:drum", () => { const g = new THREE.CylinderGeometry(0.11, 0.11, 0.2, 32); g.rotateX(Math.PI / 2); return g; })} material={M.cord} castShadow />
          <mesh geometry={geo("al:drumEnd", () => { const g = new THREE.CylinderGeometry(0.15, 0.15, 0.02, 32); g.rotateX(Math.PI / 2); return g; })} material={M.metal} position={[0, 0, 0.11]} />
          <mesh geometry={geo("al:drumEnd", () => { const g = new THREE.CylinderGeometry(0.15, 0.15, 0.02, 32); g.rotateX(Math.PI / 2); return g; })} material={M.metal} position={[0, 0, -0.11]} />
          <mesh geometry={geo("al:drumMark", () => new THREE.BoxGeometry(0.02, 0.1, 0.022))} material={M.dark} position={[0, 0.08, 0.125]} />
        </group>
        <mesh geometry={geo("al:motor", () => new THREE.BoxGeometry(0.16, 0.16, 0.18))} material={M.metal} position={[0, 0, -0.24]} castShadow />
      </group>
      <group position={WINCH_BUTTON} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={geo("al:btnBox", () => new THREE.BoxGeometry(0.12, 0.12, 0.04))} material={M.dark} />
        <mesh geometry={geo("al:btn", () => { const g = new THREE.CylinderGeometry(0.035, 0.035, 0.025, 24); g.rotateX(Math.PI / 2); return g; })} material={M.btn} position={[0, 0, 0.03]} />
      </group>
      {/* thermos clip + thermos */}
      <group position={THERMOS_CLIP}>
        <mesh geometry={geo("al:clip", () => new THREE.TorusGeometry(0.045, 0.008, 8, 24, Math.PI * 1.4))} material={M.dark} position={[0.04, 0.0, 0]} rotation={[Math.PI / 2, 0, -0.7]} />
        <mesh geometry={geo("al:clipBase", () => new THREE.BoxGeometry(0.02, 0.06, 0.06))} material={M.dark} position={[-0.005, 0, 0]} />
        {thermos ? <Thermos position={[0.045, -0.05, 0]} /> : null}
      </group>
      {/* storage bags strapped to the -x / top wall */}
      <mesh geometry={geo("al:bag1", () => new THREE.BoxGeometry(0.34, 0.26, 0.5))} material={M.bag} position={[AIR.x - 0.72, 0.62, 4.95]} rotation={[0, 0, -0.75]} castShadow receiveShadow />
      <mesh geometry={geo("al:bag2", () => new THREE.BoxGeometry(0.3, 0.22, 0.4))} material={M.bag2} position={[AIR.x + 0.7, 0.66, 2.55]} rotation={[0, 0, 0.8]} castShadow receiveShadow />
      <mesh geometry={geo("al:strap1", () => new THREE.BoxGeometry(0.36, 0.03, 0.04))} material={M.strap} position={[AIR.x - 0.7, 0.64, 4.95]} rotation={[0, 0, -0.75]} />
    </group>
  );
};
