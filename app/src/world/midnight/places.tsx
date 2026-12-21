// What If 12 "Million by Midnight": the places. Built on ready sets (the main street of What If 04, the night store of What If 02) and dressed anew; new here:
// the street at night, the all-night hall (televisions, bikes, couches), the watch counter, the candy rack. Pure functions of the frame.
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI, usePBR } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { canvasTex, std } from "../ten/motelKit";
import { FUN, SANS, useTownFonts } from "../ten/townKit";
import { MainStreet, NORTH_SHOPS, SOUTH_SHOPS, Shop, TownLight } from "../ten/town";
import { SHOWROOM, TOWN } from "../ten/townLayout";
import { Supercar } from "../ten/showroom";
import { Sky, SKY, SkyState, sunAt } from "../last/sky";
import { StoreSet } from "../inv/storeSet";
import { Register, SlidingDoors } from "../inv/storeProps";
import { STORE } from "../inv/storeLayout";
import { ceilingTexture, floorTexture } from "../inv/storeTex";
import { Bike, bikeAt, ridePath } from "../last/bike";
import { mtx } from "../vault/props";
import { Inst, rng, setInst, setInstColor, V3 } from "../usb/kitB";
import { Parts, PartsB, box, cyl, rbox } from "../death/kitB";
import { CandyBar, G1, GoldWatchB, LedClock, M1, Sign, StreetClock } from "./kit";
import { Couch, Tv } from "./loot";
import { HallExtras, Ride, RIDE_X } from "./rides";
const TAU = Math.PI * 2, HDR = "inv/store/small_empty_room_1_1k.hdr";

// ================================================================ the main street, day and night
export const CLOCK_P: V3 = [3.1, 0, -6.1];                       // the street clock: on the north sidewalk, between the pharmacy and the showroom
/** the street by day: the sun, the town, the street clock */
export const DayTown: React.FC<{ target: V3; t: number; size?: number; clock?: boolean }> = ({ target, t, size = 10, clock = true }) => (<><TownLight target={target} shadowSize={size} /><MainStreet skipCars={(i) => i === 8} />{clock ? <StreetClock p={CLOCK_P} yaw={-1.2} t={t} glow={0.25} /> : null}</>);

const roomTex = (k: number) => canvasTex(`v12room${k}`, 1024, 420, (g) => {
  const r = rng(90 + k), b = g.createLinearGradient(0, 0, 0, 420); b.addColorStop(0, "#fff0c4"); b.addColorStop(0.6, "#ffc46c"); b.addColorStop(1, "#b8702e"); g.fillStyle = b; g.fillRect(0, 0, 1024, 420);
  for (let x = 20; x < 1000; x += 150 + r() * 40) { g.fillStyle = "rgba(110,62,28,.75)"; g.fillRect(x, 96, 128, 300); for (let y = 112; y < 370; y += 62) { g.fillStyle = "#ffd999"; g.fillRect(x + 8, y, 112, 46); for (let q = x + 12; q < x + 106; q += 22) { g.fillStyle = ["#c4503a", "#2f8a83", "#5a6fb0", "#e8e0c8", "#8a5a9c"][Math.floor(r() * 5)]; const h = 18 + r() * 24; g.fillRect(q, y + 46 - h, 17, h); } } }
  for (let x = 90; x < 1024; x += 250) { const q = g.createRadialGradient(x, 14, 4, x, 14, 120); q.addColorStop(0, "rgba(255,255,240,1)"); q.addColorStop(1, "rgba(255,255,240,0)"); g.fillStyle = q; g.fillRect(x - 120, 0, 240, 140); }
});
const paneTex = () => canvasTex("v12pane", 128, 192, (g) => { const b = g.createLinearGradient(0, 0, 0, 192); b.addColorStop(0, "#ffe2a0"); b.addColorStop(1, "#ffb452"); g.fillStyle = b; g.fillRect(0, 0, 128, 192); g.fillStyle = "rgba(170,80,30,.5)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(46, 0); g.quadraticCurveTo(40, 100, 12, 192); g.lineTo(0, 192); g.fill(); g.beginPath(); g.moveTo(128, 0); g.lineTo(82, 0); g.quadraticCurveTo(88, 100, 116, 192); g.lineTo(128, 192); g.fill(); });
const glowTex = () => canvasTex("v12glow", 128, 128, (g) => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, "rgba(255,236,190,1)"); r.addColorStop(0.25, "rgba(255,206,120,.45)"); r.addColorStop(1, "rgba(255,190,90,0)"); g.clearRect(0, 0, 128, 128); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const basic = (key: string, t: THREE.Texture | null, c: string, k: number) => M1(`bas:${key}:${k}`, () => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(c).multiplyScalar(k) }));
const winOf = (s: Shop): [number, number] => (s.door === "r" ? [0.55, s.x1 - s.x0 - 1.95] : [1.95, s.x1 - s.x0 - 0.55]);
/** the lit windows of one row; `lit(sign)` 0..1 switches a shop's light */
const Windows: React.FC<{ shops: Shop[]; south?: boolean; lit: (s: Shop) => number }> = ({ shops, south, lit }) => <>{shops.filter((s) => s.x0 > -48 && s.x1 < 48).map((s, i) => {
  const W = s.x1 - s.x0, [a, b] = winOf(s), k = Math.round(lit(s) * 6) / 6, n = Math.max(2, Math.round(W / 2.7)), r = rng(Math.round(s.x0 * 7) + (south ? 5 : 0));
  return (
    <group key={i} position={[south ? s.x1 : s.x0, 0, south ? TOWN.fzS : TOWN.fzN]} rotation={[0, south ? Math.PI : 0, 0]}>
      <mesh position={[(a + b) / 2, 1.78, -0.42]} material={basic(`room${i % 4}`, roomTex(i % 4), "#ffffff", 0.06 + 1.05 * k)} layers={NOINK}><planeGeometry args={[b - a + 0.3, 2.5]} /></mesh>
      {Array.from({ length: n }, (_, j) => (r() > 0.45 ? <mesh key={j} position={[(W * (j + 0.5)) / n, 5.7, -0.105]} material={basic("pane", paneTex(), "#ffffff", 0.95)} layers={NOINK}><planeGeometry args={[0.96, 1.56]} /></mesh> : null))}
    </group>);
})}</>;
export const NIGHT_SKY: SkyState = { ...SKY.blue, zenith: "#0c1636", horizon: "#3a4a86", ground: "#141a30", sunDir: sunAt(196, -14), twilight: 0.12, stars: 0.9, milky: 0.25, sunGlow: 0.2 };
const LAMPS: V3[] = [-42, -28, -14, 0, 14, 28, 42].flatMap((x) => [[x, 4.1, -TOWN.lampZ], [x, 4.1, TOWN.lampZ]] as V3[]);
const fogPool = () => M1("pool", () => new THREE.MeshBasicMaterial({ map: glowTex(), color: "#ffb765", transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }));
/** the same street at night: lit windows, glowing lamps, a moonlit sky. `t` = the street clock (hours), `lit` = which shops still have light */
export const NightTown: React.FC<{ target: V3; t: number; lit?: (s: Shop) => number; size?: number; keyDir?: V3; keyI?: number; coupe?: boolean; clockGlow?: number; clock?: boolean }> = ({ target, t, lit = () => 1, size = 9, keyDir = [0.35, 0.8, 0.75], keyI = 2.1, coupe = false, clockGlow = 0.95, clock = true }) => (
  <>
    <LookRig look="night" background={false} sunWorld={keyDir} target={target} shadowSize={size} keyColor="#f0e6ea" keyI={keyI} sky="#6a7cc4" ground="#4a3c44" fillI={1.1} fog={["#26336a", 26, 120]} envI={0.3} />
    <HDRI path={HDR} intensity={0.22} rotation={40} />
    <Sky state={NIGHT_SKY} />
    <MainStreet coupe={coupe} backdrop={false} skipCars={(i) => i === 8 || i === 9} />
    <Windows shops={NORTH_SHOPS} lit={lit} /><Windows shops={SOUTH_SHOPS} south lit={lit} />
    {clock ? <StreetClock p={CLOCK_P} yaw={-1.2} t={t} glow={clockGlow} /> : null}
    <Inst count={LAMPS.length} geo={G1("lampBall", () => { const g = new THREE.SphereGeometry(0.225, 20, 14); g.scale(1, 1.25, 1); return g; })} mat={M1("lampBall", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe6b0").multiplyScalar(2.6) }))} fill={(im) => LAMPS.forEach((p, i) => setInst(im, i, p))} />
    {LAMPS.map((p, i) => <sprite key={i} position={p} scale={[2.6, 2.6, 1]} material={memo("v12:lampSpr", () => new THREE.SpriteMaterial({ map: glowTex(), color: "#ffcf86", transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }))} layers={NOINK} />)}
    {LAMPS.map((p, i) => <mesh key={i} position={[p[0], 0.012, p[2] * 1.18]} rotation={[-Math.PI / 2, 0, 0]} material={fogPool()} layers={NOINK} renderOrder={1}><planeGeometry args={[7, 3.4]} /></mesh>)}
    {[-14, 0, 14].map((x) => <pointLight key={x} position={[x, 3.9, -TOWN.lampZ - 0.5]} color="#ffcf8c" intensity={x === 0 ? 26 : 18} distance={13} decay={1.5} />)}
  </>
);

// ================================================================ the showroom, dressed
const tileTex = () => canvasTex("v12tile", 512, 512, (g) => { for (let i = 0; i < 4; i++) { const x = (i % 2) * 256, y = Math.floor(i / 2) * 256; g.fillStyle = (i + Math.floor(i / 2)) % 2 ? "#c9ced6" : "#8f98a8"; g.fillRect(x, y, 256, 256); } const r = rng(21); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "40,48,70"},${0.05 + 0.07 * r()})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 30, 1 + r() * 2); } g.strokeStyle = "rgba(40,46,62,.55)"; g.lineWidth = 4; g.strokeRect(0, 0, 256, 256); g.strokeRect(256, 0, 256, 256); g.strokeRect(0, 256, 256, 256); g.strokeRect(256, 256, 256, 256); }, [8, 5.5]);
const bannerTex = () => canvasTex("v12banner", 2048, 400, (g) => { const b = g.createLinearGradient(0, 0, 2048, 0); b.addColorStop(0, "#13265c"); b.addColorStop(0.5, "#23489c"); b.addColorStop(1, "#13265c"); g.fillStyle = b; g.fillRect(0, 0, 2048, 400); g.fillStyle = "rgba(255,255,255,.07)"; for (let x = -400; x < 2100; x += 130) { g.beginPath(); g.moveTo(x, 400); g.lineTo(x + 60, 400); g.lineTo(x + 320, 0); g.lineTo(x + 260, 0); g.fill(); } g.fillStyle = "#fff"; g.font = `900 210px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("SPORTS CARS", 1024, 210); });
export const Showroom: React.FC<{ children?: React.ReactNode }> = ({ children }) => { const font = useTownFonts(), zb = TOWN.fzN - SHOWROOM.depth, cx = (SHOWROOM.x0 + SHOWROOM.x1) / 2; if (!font) return null; return (<>
  <TownLight target={[8, 1, -13]} shadowSize={9} />
  <MainStreet coupe={false} />
  <mesh position={[cx, 0.006, (TOWN.fzN + zb) / 2]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK} receiveShadow material={M1("tile", () => new THREE.MeshStandardMaterial({ map: tileTex(), roughness: 0.22, envMapIntensity: 0.9 }))}><planeGeometry args={[15.5, 11.7]} /></mesh>
  <mesh position={[cx, 3.5, zb + 0.04]} layers={NOINK} material={M1("banner", () => new THREE.MeshStandardMaterial({ map: bannerTex(), roughness: 0.7, emissiveMap: bannerTex(), emissive: new THREE.Color("#fff"), emissiveIntensity: 0.18 }))}><planeGeometry args={[14.6, 1.9]} /></mesh>
  {[4.8, 8, 11.2, 14.4, 17.4].map((x, i) => <mesh key={x} position={[x, 1.05, zb + 0.05]} layers={NOINK} material={M1(`wpan${i % 2}`, () => std(i % 2 ? "#2b3a68" : "#394b80", 0.8))}><planeGeometry args={[2.7, 1.9]} /></mesh>)}
  <mesh position={[SHOWROOM.x0 + 0.23, 3.35, -17.2]} rotation={[0, Math.PI / 2, 0]} layers={NOINK} material={M1("banner", () => new THREE.MeshStandardMaterial({ map: bannerTex(), roughness: 0.7, emissiveMap: bannerTex(), emissive: new THREE.Color("#fff"), emissiveIntensity: 0.18 }))}><planeGeometry args={[6.6, 1.5]} /></mesh>
  {[0, 1, 2, 3, 4].map((i) => <mesh key={`s${i}`} position={[SHOWROOM.x0 + 0.23, 1.12, -11 - i * 2.1]} rotation={[0, Math.PI / 2, 0]} layers={NOINK} receiveShadow material={M1(`wpan${i % 2}`, () => std(i % 2 ? "#2b3a68" : "#394b80", 0.8))}><planeGeometry args={[2.0, 2.0]} /></mesh>)}
  <Supercar position={[13.4, 0, -17.2]} yaw={-0.6} color="#1f8f86" /><Supercar position={[4.9, 0, -17.6]} yaw={1.2} color="#e8a42c" />
  <pointLight position={[8, 4.2, -11.5]} color="#fff4e2" intensity={9} distance={12} decay={1.4} /><pointLight position={[8, 3.4, -17.5]} color="#dfe9ff" intensity={7} distance={11} decay={1.4} />
  {children}
</>); };

// ================================================================ the watch counter
const panelTex = () => canvasTex("v12wpanel", 512, 512, (g) => { g.fillStyle = "#17453f"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "rgba(224,180,84,.5)"; g.lineWidth = 5; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128 + 64 + (j % 2 ? 64 : 0), y = j * 128 + 64; g.beginPath(); g.moveTo(x, y - 60); g.lineTo(x + 60, y); g.lineTo(x, y + 60); g.lineTo(x - 60, y); g.closePath(); g.stroke(); g.fillStyle = "rgba(224,180,84,.55)"; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } }, [2.5, 1.6]);
const watchShopParts = (): Parts => { const P: Parts = {};
  box(P, "floor", [-3.2, 3.2], [-0.05, 0], [-2.6, 3.2], 1); box(P, "ceil", [-3.2, 3.2], [2.9, 3], [-2.6, 3.2], 1); box(P, "panel", [-3.2, 3.2], [0, 2.9], [-2.7, -2.6], 2); box(P, "panel", [-3.3, -3.2], [0, 2.9], [-2.6, 3.2], 2); box(P, "panel", [3.2, 3.3], [0, 2.9], [-2.6, 3.2], 2);
  for (let i = 0; i < 4; i++) { const x = -2.4 + i * 1.6; rbox(P, "wood", [x, 1.55, -2.42], [1.36, 1.9, 0.34], 0.03); box(P, "velvet", [x - 0.6, x + 0.6], [0.68, 2.42], [-2.26, -2.24], 1); for (const y of [0.72, 1.28, 1.84]) box(P, "gold", [x - 0.6, x + 0.6], [y, y + 0.02], [-2.24, -2.02], 1); box(P, "lamp", [x - 0.55, x + 0.55], [2.4, 2.43], [-2.2, -2.06], 1); }
  box(P, "wood", [-2.9, 2.9], [0, 0.92], [-1.1, -0.5], 1); box(P, "gold", [-2.95, 2.95], [0.92, 0.95], [-1.15, -0.45], 1); box(P, "velvet", [-2.8, 2.8], [0.951, 0.955], [-1.08, -0.52], 1); return P; };
export const WatchShop: React.FC = () => { const r = rng(5), W: [V3, number][] = []; for (let i = 0; i < 4; i++) for (const y of [0.83, 1.39, 1.95]) for (const dx of [-0.36, 0, 0.36]) W.push([[-2.4 + i * 1.6 + dx, y, -2.1], r() * 12]); return (<>
  <LookRig look="interior" keyColor="#ffe2b4" keyI={2.2} sky="#ffe9c8" ground="#4a3a2a" fillI={0.85} bg="#1a2a26" envI={0.6} sunWorld={[0.35, 0.75, 0.8]} target={[0, 1.2, 0.6]} shadowSize={4} /><HDRI path={HDR} intensity={0.6} rotation={40} />
  <PartsB id="v12watchshop" build={watchShopParts} noCast={["panel", "ceil", "lamp"]} mats={{ floor: M1("wfloor", () => std("#5b3a26", 0.4)), ceil: M1("wceil", () => std("#e9dcc0", 0.9)), panel: M1("wpanel", () => new THREE.MeshStandardMaterial({ map: panelTex(), roughness: 0.75 })), wood: M1("wwood", () => std("#4a2a1a", 0.45)), velvet: M1("wvel", () => std("#7a1f36", 0.95)), gold: M1("wgold", () => std("#e8b23c", 0.28, 0.9, { emissive: new THREE.Color("#5a3600"), emissiveIntensity: 0.35 })), lamp: M1("wlamp", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe9bd").multiplyScalar(1.9) })) }} />
  {W.map(([p, t], i) => <GoldWatchB key={i} matrix={mtx(p, [0, 0, 0], 1.35)} t={t} />)}
  {[-1.6, 1.6].map((x) => <pointLight key={x} position={[x, 2.3, -1.2]} color="#ffdfa6" intensity={5} distance={5} decay={1.5} />)}
</>); };

// ================================================================ the all-night store
export const REG: V3 = [0.35, 0.95, -3.82];                       // the till, right of the gap in the counter; the candy rack stands left of it
export const StoreLight: React.FC<{ target?: V3; size?: number; dim?: number }> = ({ target = [0, 1, 0], size = 7, dim = 1 }) => (<><LookRig look="interior" keyColor="#f4f7ff" keyI={2.2 * dim} sky="#f6f4ee" ground="#9a958c" fillI={1.05 * dim} bg="#0d1428" envI={0.55 * dim} sunWorld={[0.22, 1, 0.42]} target={target} shadowSize={size} /><HDRI path={HDR} intensity={0.55 * dim} rotation={40} /></>);
const brickTex = (k: number) => canvasTex(`v12facade${k}`, 2048, 1024, (g) => { const r = rng(60 + k); let x = 0; while (x < 2048) { const w = 380 + r() * 260, top = k ? 60 + r() * 260 : 0, c = ["#5a2f36", "#3d3f66", "#4a4a44", "#63423a", "#2f4a58"][Math.floor(r() * 5)]; g.fillStyle = c; g.fillRect(x, top, w - 4, 1024 - top); g.fillStyle = "rgba(0,0,0,.16)"; for (let y = top; y < 1024; y += 14) g.fillRect(x, y, w - 4, 2); for (let y = top + 7; y < 1024; y += 28) for (let q = x + 8; q < x + w - 8; q += 34) g.fillRect(q, y, 2, 14); g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(x, top, w - 4, 16);
    for (let y = top + 70; y < (k ? 720 : 980); y += 170) for (let q = x + 50; q < x + w - 90; q += 116) { const on = r() > 0.5; g.fillStyle = "#1b1d2c"; g.fillRect(q - 6, y - 6, 72, 112); g.fillStyle = on ? ["#ffd88a", "#ffc463", "#ffe9b8"][Math.floor(r() * 3)] : "#26304f"; g.fillRect(q, y, 60, 100); g.fillStyle = "#1b1d2c"; g.fillRect(q + 28, y, 4, 100); g.fillRect(q, y + 48, 60, 4); }
    if (k) { g.fillStyle = "#1a1c28"; g.fillRect(x + 24, 790, w - 52, 200); g.fillStyle = r() > 0.35 ? "#ffcf7a" : "#2a3354"; g.fillRect(x + 34, 800, w - 72, 180); g.fillStyle = ["#c4453a", "#2f8a83", "#d88a2a"][Math.floor(r() * 3)]; g.fillRect(x + 14, 744, w - 32, 50); } x += w; } });
const ROAD = -0.18;
/** the street around the night store: the house above the shop, the neighbours' fronts, the far side of the road, the sky */
export const StoreStreet: React.FC = () => (<>
  <Sky state={NIGHT_SKY} />
  <mesh position={[0.1, 3.62 + 4, STORE.z1 + 0.16]} layers={NOINK} receiveShadow material={M1("fac0", () => new THREE.MeshStandardMaterial({ map: brickTex(0), roughness: 0.9, emissiveMap: brickTex(0), emissive: new THREE.Color("#fff"), emissiveIntensity: 0.34 }))}><planeGeometry args={[34, 8]} /></mesh>
  {[-1, 1].map((s) => <mesh key={s} position={[0.1 + s * 10.8, 1.8, STORE.z1 + 0.225]} layers={NOINK} receiveShadow material={M1(`facS${s}`, () => { const t = brickTex(1).clone(); t.repeat.set(0.42, 0.36); t.offset.set(s > 0 ? 0.5 : 0.08, 0); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, emissiveMap: t, emissive: new THREE.Color("#fff"), emissiveIntensity: 0.4 }); })}><planeGeometry args={[12.2, 3.64]} /></mesh>)}
  <mesh position={[0, ROAD + 6, STORE.z1 + 18.6]} rotation={[0, Math.PI, 0]} layers={NOINK} material={M1("facF", () => new THREE.MeshStandardMaterial({ map: brickTex(1), roughness: 0.9, emissiveMap: brickTex(1), emissive: new THREE.Color("#fff"), emissiveIntensity: 0.5 }))}><planeGeometry args={[44, 12]} /></mesh>
  <mesh position={[0, ROAD + 0.06, STORE.z1 + 16.3]} layers={NOINK} receiveShadow material={M1("walkF", () => std("#6d6f7c", 0.9))}><boxGeometry args={[44, 0.14, 4.6]} /></mesh>
  {Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[-15 + i * 3, ROAD + 0.004, STORE.z1 + 9.1]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK} material={M1("dash", () => std("#e8d9a0", 0.8, 0, { polygonOffset: true, polygonOffsetFactor: -2 }))}><planeGeometry args={[1.5, 0.12]} /></mesh>)}
</>);
/** the store front: the big light sign, posters on the glass */
export const BigSign: React.FC<{ k?: number }> = ({ k = 1 }) => (<>
  <Sign p={[-0.5, 3.74, STORE.z1 + 0.34]} w={3.5} h={1.9} d={0.16} text="OPEN" o={{ bg: "#b3182c", fg: "#fff6d8", border: "#ffd9a0", size: 0.44, sub: "ALL NIGHT", subSize: 0.34, glow: 0.9 * k, font: FUN }} />
  {[-1, 1].flatMap((s) => Array.from({ length: 8 }, (_, i) => <mesh key={`${s}${i}`} position={[-0.5 - 1.61 + i * 0.46, 3.74 + s * 1.01, STORE.z1 + 0.4]} layers={NOINK} material={M1("bulb", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe3a0").multiplyScalar(2) }))}><sphereGeometry args={[0.048, 12, 8]} /></mesh>))}
  <Sign p={[-3.3, 1.72, STORE.z1 + 0.14]} w={0.86} h={1.1} d={0.01} text="TVS" o={{ bg: "#163a8c", fg: "#ffffff", sub: "BIKES + COUCHES", subSize: 0.11, size: 0.34, glow: 0.35 }} />
  <Sign p={[1.6, 1.62, STORE.z1 + 0.14]} w={0.86} h={1.1} d={0.01} text="24 H" o={{ bg: "#1f7f78", fg: "#ffffff", sub: "EVERY NIGHT", subSize: 0.12, size: 0.34, glow: 0.35 }} />
</>);
export const StoreOutside: React.FC<{ open: number; target?: V3 }> = ({ open, target = [0, 1, 8] }) => (<>
  <LookRig look="night" background={false} keyColor="#fff1dc" keyI={2.2} sky="#4a5da8" ground="#2a2634" fillI={0.85} envI={0.3} sunWorld={[0.12, 0.55, -1]} target={target} shadowSize={9} fog={["#26336a", 30, 140]} /><HDRI path={HDR} intensity={0.3} rotation={40} />
  <pointLight position={[-1, 2.4, 3.2]} intensity={6} distance={7} /><pointLight position={[-1, 2.6, 0.2]} intensity={9} distance={9} /><pointLight position={[0.2, 2.6, 7.4]} color="#ffd9a0" intensity={16} distance={10} decay={1.5} />
  <StoreSet /><Register position={REG} /><SlidingDoors open={open} /><StoreStreet /><BigSign />
</>);
/** the till end of the store, inside; `time` on the LED clock over the gum wall */
export const Checkout: React.FC<{ time: string; open?: number; pulse?: number; target?: V3; size?: number; out?: boolean; led?: boolean }> = ({ time, open = 0, pulse = 0, target = [0, 1, -3], size = 6, out = false, led = true }) => (<>
  <StoreLight target={target} size={size} /><StoreSet /><Register position={REG} /><SlidingDoors open={open} />
  {led ? <LedClock p={[-0.2, 2.5, STORE.z0 + 0.12]} w={1.25} txt={time} pulse={pulse} /> : null}
  {out ? <><StoreStreet /><pointLight position={[0.5, 3.2, 12]} color="#ffd9a0" intensity={110} distance={16} decay={1.4} /></> : null}
</>);

// ---------------------------------------------------------------- the candy rack on the counter front: three tiers, four prices
export const RACK = { p: [-1.1, 0.95, -3.62] as V3, tag: (i: number): V3 => [-1.1 - 0.42 + i * 0.28, 0.985, -3.34] };
export const PRICES = ["$4.99", "$3.49", "$2.25", "99¢"];
export const CandyRack: React.FC<{ hot?: number; taken?: boolean; bump?: number }> = ({ hot = 0, taken = false, bump = 0 }) => { const [x, y, z] = RACK.p; return (<>
  <mesh position={[x, y + 0.02, z + 0.02]} layers={NOINK} castShadow receiveShadow material={M1("rackW", () => std("#f4efe2", 0.55))}><boxGeometry args={[1.22, 0.04, 0.5]} /></mesh>
  <mesh position={[x, y + 0.27, z - 0.21]} layers={NOINK} castShadow receiveShadow material={M1("rackB", () => std("#2f5fb0", 0.6))}><boxGeometry args={[1.22, 0.54, 0.03]} /></mesh>
  <Sign p={[x, y + 0.64, z - 0.2]} w={1.0} h={0.22} text="SWEETS" o={{ bg: "#e2384c", fg: "#fff", font: FUN, size: 0.72 }} d={0.03} />
  {[-0.61, 0.61].map((q) => <mesh key={q} position={[x + q, y + 0.14, z]} layers={NOINK} castShadow material={M1("rackB", () => std("#2f5fb0", 0.6))}><boxGeometry args={[0.02, 0.28, 0.46]} /></mesh>)}
  {[0, 1, 2, 3].map((i) => { const cx = x - 0.42 + i * 0.28; return (<group key={i}>
    {[0, 1, 2].flatMap((t) => [0, 1, 2].map((s) => (taken && i === 3 && t === 0 && s === 2 ? null : <CandyBar key={`${t}${s}`} i={i} glow={i === 3 ? 0.12 + 0.35 * hot : 0.12} matrix={mtx([cx, y + 0.085 + t * 0.125 + s * 0.026, z + 0.12 - t * 0.12 - s * 0.004], [-0.95, 0, (s - 1) * 0.03], 1.35)} />)))}
    <Sign p={[cx, 0.985 + (i === 3 ? 0.03 * bump : 0), -3.34 + (i === 3 ? 0.02 * hot : 0)]} r={[-0.18, 0, 0]} w={0.25} h={0.13} d={0.012} text={PRICES[i]} o={i === 3 && hot > 0.5 ? { bg: "#ffffff", fg: "#d3241c", border: "#d3241c", size: 0.66, glow: 0.35 } : { bg: "#ffffff", fg: "#1c2438", border: "#8fa0c0", size: 0.56 }} />
  </group>); })}
</>); };

// ================================================================ the hall: televisions, bikes, couches
export const HALL = { x0: -9, x1: 9, z0: -8, z1: 9, h: 5.2 };
const hallParts = (): Parts => { const P: Parts = {}, H = HALL;
  box(P, "floor", [H.x0, H.x1], [-0.05, 0], [H.z0, H.z1], 1.2); box(P, "ceil", [H.x0, H.x1], [H.h, H.h + 0.05], [H.z0, H.z1], 1.2);
  box(P, "wall", [H.x0 - 0.1, H.x0], [0, H.h], [H.z0, H.z1], 2); box(P, "wall", [H.x1, H.x1 + 0.1], [0, H.h], [H.z0, H.z1], 2); box(P, "wall", [H.x0, H.x1], [0, H.h], [H.z0 - 0.1, H.z0], 2); box(P, "wall", [H.x0, H.x1], [0, H.h], [H.z1, H.z1 + 0.1], 2);
  box(P, "band", [H.x0, H.x1], [3.86, 4.06], [H.z0, H.z0 + 0.02], 1); box(P, "band", [H.x0, H.x0 + 0.02], [3.86, 4.06], [H.z0, H.z1], 1); box(P, "band", [H.x1 - 0.02, H.x1], [3.86, 4.06], [H.z0, H.z1], 1); box(P, "band", [H.x0, H.x1], [3.86, 4.06], [H.z1 - 0.02, H.z1], 1);
  for (let x = -7.2; x <= 7.3; x += 2.4) for (let z = H.z0 + 1.2; z < H.z1; z += 2.4) { box(P, "trofF", [x - 0.36, x + 0.36], [H.h - 0.03, H.h], [z - 0.66, z + 0.66], 1); box(P, "trof", [x - 0.31, x + 0.31], [H.h - 0.04, H.h - 0.03], [z - 0.61, z + 0.61], 1); }
  box(P, "tvwall", [-5.4, 5.4], [0, 3.7], [H.z0, H.z0 + 0.12], 1); box(P, "ledge", [-5.5, 5.5], [0, 0.3], [H.z0, H.z0 + 0.5], 1);
  // tall racks with boxes along both side walls
  for (const s of [-1, 1]) { const x = s > 0 ? H.x1 - 0.75 : H.x0 + 0.05; for (let z = H.z0 + 0.6; z < H.z1 - 1; z += 2.2) { for (const zz of [z, z + 2.1]) box(P, "steel", [x, x + 0.7], [0, 3.6], [zz, zz + 0.06], 1); for (const y of [0.15, 1.25, 2.35]) box(P, "steel", [x, x + 0.7], [y, y + 0.05], [z, z + 2.1], 1); } }
  return P; };
const boxLabel = () => canvasTex("v12boxes", 256, 256, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 256); g.fillStyle = "rgba(0,0,0,.14)"; g.fillRect(0, 116, 256, 22); g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(28, 30, 92, 12); g.fillRect(28, 52, 64, 9); g.strokeStyle = "rgba(0,0,0,.5)"; g.lineWidth = 7; g.strokeRect(172, 170, 56, 56); g.beginPath(); g.moveTo(200, 214); g.lineTo(200, 182); g.moveTo(188, 194); g.lineTo(200, 182); g.lineTo(212, 194); g.stroke(); });
const boxList = () => memo("v12:boxlist", () => { const r = rng(31), L: [V3, V3, string][] = []; for (const s of [-1, 1]) for (let z = HALL.z0 + 0.7; z < HALL.z1 - 1; z += 2.2) for (const y of [0.2, 1.3, 2.4]) { let q = z + 0.06; while (q < z + 1.6) { const w = 0.34 + r() * 0.3, h = 0.36 + r() * 0.5; if (q + w > z + 2.05) break; L.push([[s > 0 ? HALL.x1 - 0.42 : HALL.x0 + 0.42, y + h / 2, q + w / 2], [0.56, h, w], ["#c98d52", "#d9a566", "#4f86c6", "#c8473c", "#3f9c82", "#e8e0cc"][Math.floor(r() * 6)]]); q += w + 0.05; } } return L; });
export const TV_AT = (i: number, j: number): V3 => [-4.0 + i * 1.34, 0.86 + j * 0.9, HALL.z0 + 0.2];
export const BIKE_X = RIDE_X;                                   // the ride row lives in rides.tsx: slot 4 = this city bike, the others all different rides
const BIKE_COL = ["#d8443a", "#2f7fd0", "#37a46a", "#e88a2a", "#8a4fc0", "#22b0b0", "#e8467c", "#3b4fb8", "#c8d23a"];
const bikeState = (p: V3, yaw: number) => { const s = bikeAt(ridePath([[0, 0, 0], [0, 0, 4]], "v12still"), 1, 0); return { ...s, pos: p, yaw, lean: 0, steer: 0.22, wheel: 0.4, crank: 1.2 }; };
export const BikeAt: React.FC<{ p: V3; yaw: number; i?: number }> = ({ p, yaw, i = 0 }) => <Bike state={bikeState(p, yaw)} color={BIKE_COL[i % BIKE_COL.length]} />;
export const COUCHES: [V3, number, string, string][] = [[[-3.4, 0, 1.6], 0.12, "#2f8a9c", "#f3ead2"], [[0, 0, 2.2], 0, "#d8573f", "#ffe1b8"], [[3.4, 0, 1.6], -0.12, "#7a58b0", "#f0e4ff"], [[-2.2, 0, 4.6], 0.1, "#3f8f5a", "#f3ead2"], [[2.6, 0, 4.7], -0.1, "#d48f2f", "#fff3d8"]];
/** the hall; `flick` moves the pictures on, `couches` hides the ones a shot places itself */
export const Hall: React.FC<{ time: string; flick?: number; target?: V3; size?: number; skip?: number[]; tvs?: boolean; bikes?: boolean; led?: boolean; extras?: boolean }> = ({ time, flick = 0, target = [0, 1, -3], size = 8, skip = [], tvs = true, bikes = true, led = true, extras = true }) => {
  const plaster = usePBR({ albedo: "inv/store/tex/painted_plaster_wall/color.jpg", normal: "inv/store/tex/painted_plaster_wall/normal_gl.jpg", repeat: [1, 1], color: "#f4ead8", roughnessValue: 0.9, metalness: 0, normalScale: 0.6 });
  const L = boxList(), mats = useMemo(() => ({ floor: M1("hfloor", () => new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.26, envMapIntensity: 0.9 })), ceil: M1("hceil", () => new THREE.MeshStandardMaterial({ map: ceilingTexture(), roughness: 0.95 })), band: M1("hband", () => std("#2f8a83", 0.6)), trof: M1("htrof", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#f2f6ff").multiplyScalar(1.6) })), trofF: M1("htrofF", () => std("#d6d6d2", 0.5, 0.3)), tvwall: M1("htv", () => std("#2a3560", 0.8)), ledge: M1("hledge", () => std("#1f2748", 0.6)), steel: M1("hsteel", () => std("#3f6f9c", 0.5, 0.4)), stage: M1("hstage", () => std("#d9cfbd", 0.6)), edge: M1("hedge", () => std("#d3322c", 0.5)) }), []);
  if (!plaster) return null;
  return (<>
    <StoreLight target={target} size={size} />
    <PartsB id="v12hall" build={hallParts} mats={{ ...mats, wall: plaster }} noCast={["floor", "ceil", "wall", "trof", "trofF", "band"]} />
    <Inst count={L.length} geo={G1("unitBox", () => new THREE.BoxGeometry(1, 1, 1))} mat={M1("boxM", () => new THREE.MeshStandardMaterial({ map: boxLabel(), roughness: 0.85 }))} cast receive fill={(im) => L.forEach(([p, s, c], i) => { setInst(im, i, p, [0, 0, 0], s); setInstColor(im, i, c); })} />
    {tvs ? Array.from({ length: 21 }, (_, k) => { const i = k % 7, j = Math.floor(k / 7); return <Tv key={k} i={i * 3 + j * 5 + Math.floor((flick + k * 7) / 34)} matrix={mtx(TV_AT(i, j))} />; }) : null}
    {led ? <LedClock p={[0, 4.46, HALL.z0 + 0.12]} w={1.75} txt={time} /> : null}
    <Sign p={[-5.9, 3.0, -2.2]} r={[0, 0.5, 0]} w={1.7} h={0.52} text="BIKES" o={{ bg: "#d3322c", fg: "#fff", font: FUN, size: 0.72 }} back /><Sign p={[5.9, 3.0, 2.6]} r={[0, -0.5, 0]} w={2.1} h={0.52} text="COUCHES" o={{ bg: "#1f7f78", fg: "#fff", font: FUN, size: 0.72 }} back />
    {[[-5.9, -2.2], [5.9, 2.6]].map(([x, z]) => [-0.6, 0.6].map((d) => <mesh key={`${x}${d}`} position={[x + d * 0.88, (HALL.h + 3.26) / 2, z - Math.sign(x) * -0.29 * d]} layers={NOINK} material={M1("wireM", () => std("#8a94a8", 0.4, 0.6))}><cylinderGeometry args={[0.009, 0.009, HALL.h - 3.26, 8]} /></mesh>))}
    {bikes ? <><mesh position={[0, 0.08, -2.45]} layers={NOINK} castShadow receiveShadow material={mats.stage}><boxGeometry args={[10.4, 0.16, 1.9]} /></mesh><mesh position={[0, 0.13, -1.49]} layers={NOINK} material={mats.edge}><boxGeometry args={[10.42, 0.07, 0.03]} /></mesh></> : null}
    {bikes ? Array.from({ length: 9 }, (_, i) => (i === 4 ? <BikeAt key={i} i={i} p={[BIKE_X(i), 0.16, -2.5]} yaw={0.5} /> : <Ride key={i} i={i} />)) : null}
    {extras ? <HallExtras f={flick} /> : null}
    {COUCHES.map(([p, y, c, q], i) => (skip.includes(i) ? null : <Couch key={i} matrix={mtx(p, [0, y, 0])} color={c} pillow={q} />))}
  </>);
};
void TAU; void cyl;
