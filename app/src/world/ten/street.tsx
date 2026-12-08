// What If 04 "Ten Million" (agent A): the hook's street (s1) - a morning in the city of world/last (agent B's city kit,
// used read-only) with our own props on top:
//   <StreetRig>    morning light: the low sun down the east-west street (sky.tsx SKY.morning), cool sky fill, haze
//   <Pothole>      a broken pothole in the asphalt near the curb (a dark crumbly decal + loose chunks)
//   <PoliceCar>    a patrol sedan (our <Car>, dark navy, no text, no badges) with a roof light bar flashing red / blue
//                  (emissive lenses + two coloured point lights: the light sources of the police glow)
//   <CoffeeCup>    a paper coffee cup with a sleeve and a lid (in his hand: matrix from youMats)
//   <Hydrant>      a plain fire hydrant on the sidewalk
// Units: metres, city frame (+x east, -z north, street centrelines on x / z = 80k, sidewalks 0.15 m high).
import React from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { untone } from "../../engine/tone";
import { Car } from "../last/cars";
import { SKY, skyFog, sunAt } from "../last/sky";
import { memo, rng } from "../util";

type V3 = [number, number, number];
export const ENV_DAY = "world/hdri/kloofendal_overcast_puresky_2k.hdr";

/** the hook's morning: the sun low in the east, straight down the east-west street (a touch north of east so the
 *  south sidewalk stays sunlit and faces looking north get a side light); use MORNING for the <Sky> too: one sun */
export const MORNING = { ...SKY.morning, sunDir: sunAt(-10, 30) };
/** morning light of the hook (one sun for every s1 shot) */
export const StreetRig: React.FC<{ target?: V3; shadow?: number; keyI?: number }> = ({ target = [20, 0, 6], shadow = 18, keyI = 3.3 }) => (
  <>
    <LookRig look="golden" background={false} sunWorld={MORNING.sunDir} target={target} shadowSize={shadow} keyColor="#ffe6c8" keyI={keyI}
      sky="#bcd0e8" ground="#8d8478" fillI={0.85} fog={[skyFog(SKY.morning), 120, 1500]} envI={0.5} />
    <HDRI path={ENV_DAY} intensity={0.45} rotation={30} />
  </>
);

// ---------------------------------------------------------------- pothole
const potholeTex = () => memo("ten:pothole:tex", () => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 512;
  const g = c.getContext("2d")!, r = rng(4);
  g.clearRect(0, 0, 512, 512);
  const blob = (k: number, rad: number) => {
    g.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2, rr = rad * (1 + 0.16 * Math.sin(a * 3 + k) + 0.09 * Math.sin(a * 7 + 2 * k) + 0.05 * Math.sin(a * 13 + k));
      const x = 256 + Math.cos(a) * rr, y = 256 + Math.sin(a) * rr * 0.82;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath();
  };
  // cracked rim (lighter, broken asphalt), the hole (dark, wet grit), a darker deep part
  g.fillStyle = "rgba(70,68,64,0.85)"; blob(1, 236); g.fill();
  g.fillStyle = "rgba(34,32,30,1)"; blob(2, 196); g.fill();
  g.fillStyle = "rgba(20,19,18,1)"; blob(3, 120); g.fill();
  for (let i = 0; i < 900; i++) {
    const a = r() * Math.PI * 2, d = r() * 200, v = 40 + Math.floor(r() * 70);
    g.fillStyle = `rgba(${v},${v - 2},${v - 5},${0.5 + r() * 0.5})`;
    g.fillRect(256 + Math.cos(a) * d, 256 + Math.sin(a) * d * 0.82, 2 + r() * 5, 2 + r() * 4);
  }
  g.strokeStyle = "rgba(25,24,22,0.9)"; g.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const a = r() * Math.PI * 2; let x = 256 + Math.cos(a) * 200, y = 256 + Math.sin(a) * 165;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += Math.cos(a + (r() - 0.5)) * 14; y += Math.sin(a + (r() - 0.5)) * 12; g.lineTo(x, y); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
});
const potholeMat = () => memo("ten:pothole:mat", () => new THREE.MeshStandardMaterial({ map: potholeTex(), transparent: true, roughness: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
const chunkMat = () => memo("ten:pothole:chunk", () => new THREE.MeshStandardMaterial({ color: "#3e3c39", roughness: 0.95 }));
/** a pothole decal (size along x, z) with a few loose asphalt chunks on its rim */
export const Pothole: React.FC<{ position: V3; size?: [number, number]; rotY?: number }> = ({ position, size = [1.0, 0.75], rotY = 0 }) => {
  const r = rng(9);
  const chunks = Array.from({ length: 7 }, () => { const a = r() * Math.PI * 2; return { p: [Math.cos(a) * size[0] * 0.55, 0.012, Math.sin(a) * size[1] * 0.55] as V3, s: 0.03 + r() * 0.04, ry: r() * 3 }; });
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} material={potholeMat()} receiveShadow layers={NOINK} renderOrder={1}>
        <planeGeometry args={[size[0], size[1]]} />
      </mesh>
      {chunks.map((c, i) => <mesh key={i} position={c.p} rotation={[0.3, c.ry, 0.2]} material={chunkMat()} castShadow receiveShadow layers={NOINK}><dodecahedronGeometry args={[c.s, 0]} /></mesh>)}
    </group>
  );
};

// ---------------------------------------------------------------- police car
/** light-bar flash pattern 0..1 for the red (left) and blue (right) halves at frame f (quick double flashes) */
export const policeFlash = (f: number, phase = 0): [number, number] => {
  const p = (((f + phase) % 16) + 16) % 16;
  const red = p < 6 && p !== 3 ? 1 : 0;
  const blue = p >= 8 && p < 14 && p !== 11 ? 1 : 0;
  return [red, blue];
};
const lensMat = (col: string, on: boolean) => memo(`ten:police:lens:${col}:${on}`, () => new THREE.MeshStandardMaterial({
  color: col, roughness: 0.2, emissive: on ? untone(col).multiplyScalar(1) : new THREE.Color(0, 0, 0), emissiveIntensity: on ? 16 : 0, transparent: false,
}));
const barMat = () => memo("ten:police:bar", () => new THREE.MeshStandardMaterial({ color: "#1b1d20", roughness: 0.5, metalness: 0.4 }));
const headMat = () => memo("ten:police:head", () => new THREE.MeshBasicMaterial({ color: untone("#fff6e0").multiplyScalar(3) }));
export type PoliceCarProps = { position: V3; yaw?: number; f: number; phase?: number; lights?: boolean; lightI?: number };
/** a patrol sedan (sedan from world/last/cars, dark navy) with the light bar; yaw in radians (0 = facing +z) */
export const PoliceCar: React.FC<PoliceCarProps> = ({ position, yaw = 0, f, phase = 0, lights = true, lightI = 1 }) => {
  const [rd, bl] = lights ? policeFlash(f, phase) : [0, 0];
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <Car kind="sedan" color="#1d2634" seed={7} />
      {/* light bar on the roof (the sedan roof is ~1.42 m high between z -0.98 .. 0.32) */}
      <group position={[0, 1.445, -0.25]}>
        <mesh material={barMat()} castShadow layers={NOINK}><boxGeometry args={[1.18, 0.05, 0.24]} /></mesh>
        <mesh position={[0.3, 0.075, 0]} material={lensMat("#ff2a2a", rd > 0)} layers={NOINK}><boxGeometry args={[0.54, 0.11, 0.22]} /></mesh>
        <mesh position={[-0.3, 0.075, 0]} material={lensMat("#2a5cff", bl > 0)} layers={NOINK}><boxGeometry args={[0.54, 0.11, 0.22]} /></mesh>
      </group>
      {/* headlights on */}
      {[1, -1].map((s) => <mesh key={s} position={[s * 0.6, 0.71, 2.33]} material={headMat()} layers={NOINK}><boxGeometry args={[0.3, 0.08, 0.02]} /></mesh>)}
      {rd > 0 ? <pointLight position={[0.4, 1.7, -0.25]} color="#ff2a2a" intensity={22 * lightI} distance={16} decay={1.6} /> : null}
      {bl > 0 ? <pointLight position={[-0.4, 1.7, -0.25]} color="#2a5cff" intensity={26 * lightI} distance={16} decay={1.6} /> : null}
    </group>
  );
};

// ---------------------------------------------------------------- coffee cup
const cupGeo = () => memo("ten:cup:geo", () => {
  const prof: [number, number][] = [[0, 0], [0.026, 0], [0.028, 0.004], [0.04, 0.118], [0.041, 0.12]];
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 28);
  return g;
});
const sleeveGeo = () => memo("ten:cup:sleeve", () => new THREE.CylinderGeometry(0.0368, 0.0315, 0.052, 28, 1, true).translate(0, 0.058, 0));
const lidGeo = () => memo("ten:cup:lid", () => new THREE.LatheGeometry([[0, 0.135], [0.03, 0.135], [0.034, 0.128], [0.043, 0.124], [0.044, 0.118], [0.04, 0.116]].map(([r, y]) => new THREE.Vector2(r, y)), 28));
const cupMats = () => memo("ten:cup:mats", () => ({
  paper: new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.7, side: THREE.DoubleSide }),
  sleeve: new THREE.MeshStandardMaterial({ color: "#9a6a3e", roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  lid: new THREE.MeshStandardMaterial({ color: "#2a2624", roughness: 0.5, side: THREE.DoubleSide }),
}));
/** a paper coffee cup (origin at the bottom centre, axis +y); place it with a matrix (in his hand) or position */
export const CoffeeCup: React.FC<{ matrix?: THREE.Matrix4; position?: V3; rotation?: V3 }> = ({ matrix, position, rotation }) => {
  const M = cupMats();
  const kids = (
    <>
      <mesh geometry={cupGeo()} material={M.paper} castShadow receiveShadow layers={NOINK} />
      <mesh geometry={sleeveGeo()} material={M.sleeve} receiveShadow layers={NOINK} />
      <mesh geometry={lidGeo()} material={M.lid} castShadow layers={NOINK} />
    </>
  );
  if (matrix) return <group matrixAutoUpdate={false} matrix={matrix}>{kids}</group>;
  return <group position={position} rotation={rotation}>{kids}</group>;
};
/** a coffee splash on the pavement (dark wet stain), grows 0..1 */
export const CoffeeSpill: React.FC<{ position: V3; grow: number }> = ({ position, grow }) => {
  const m = memo("ten:spill:mat", () => new THREE.MeshStandardMaterial({ color: "#3a2518", roughness: 0.15, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  if (grow <= 0.01) return null;
  return (
    <mesh position={[position[0], position[1] + 0.004, position[2]]} rotation={[-Math.PI / 2, 0, 0.6]} scale={[grow, grow * 0.7, 1]} material={m} layers={NOINK} renderOrder={1}>
      <circleGeometry args={[0.22, 24]} />
    </mesh>
  );
};

// ---------------------------------------------------------------- hydrant
const hydrantMat = () => memo("ten:hydrant:mat", () => new THREE.MeshStandardMaterial({ color: "#b8322a", roughness: 0.55, metalness: 0.2 }));
const hydrantGeo = () => memo("ten:hydrant:geo", () => new THREE.LatheGeometry([[0, 0], [0.14, 0], [0.14, 0.05], [0.11, 0.07], [0.11, 0.52], [0.125, 0.54], [0.125, 0.58], [0.1, 0.6], [0.09, 0.7], [0.05, 0.76], [0.02, 0.8], [0, 0.8]].map(([r, y]) => new THREE.Vector2(r, y)), 24));
export const Hydrant: React.FC<{ position: V3; rotY?: number }> = ({ position, rotY = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh geometry={hydrantGeo()} material={hydrantMat()} castShadow receiveShadow layers={NOINK} />
    {[1, -1].map((s) => <mesh key={s} position={[s * 0.13, 0.44, 0]} rotation={[0, 0, Math.PI / 2]} material={hydrantMat()} castShadow layers={NOINK}><cylinderGeometry args={[0.045, 0.05, 0.1, 12]} /></mesh>)}
    <mesh position={[0, 0.44, 0.13]} rotation={[Math.PI / 2, 0, 0]} material={hydrantMat()} castShadow layers={NOINK}><cylinderGeometry args={[0.06, 0.065, 0.1, 12]} /></mesh>
  </group>
);
