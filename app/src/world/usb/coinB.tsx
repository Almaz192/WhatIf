// READY. What If 09 "Bitcoin USB" (agent B): the plain gold coin with a simple letter "B" (no real Bitcoin symbol).
// `<GoldCoin position rotation scale />`: unit coin, DIAMETER 1 (scale = diameter in metres), its face normal is local +y
// (lying flat on a table, "B" readable from above, the top of the letter toward -z). `rotation` is XYZ euler (radians).
// `coinGeo()` / `coinMats()` are shared with the instanced swarms (kitB.tsx `Inst`).
import React from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { canvasTex } from "../ten/motelKit";

export const COIN_T = 0.1;   // thickness / diameter

/** coin geometry: groups 0 = rim, 1 = top face, 2 = bottom face */
export const coinGeo = () => memo("usb:coin:geo", () => {
  const T = COIN_T, R = 0.5;
  const side = new THREE.CylinderGeometry(R, R, T, 40, 1, true);
  const top = new THREE.CircleGeometry(R * 0.985, 40); top.rotateX(-Math.PI / 2); top.translate(0, T / 2 + 0.0008, 0);
  const bot = new THREE.CircleGeometry(R * 0.985, 40); bot.rotateX(Math.PI / 2); bot.translate(0, -T / 2 - 0.0008, 0);
  // the rim ring, so the edge reads as a thick coin edge (a short wider cylinder)
  return mergeGeometries([side, top, bot], true)!;
});

const faceTex = () => canvasTex("usbCoinFace", 512, 512, (g) => {
  const c = 256;
  const bg = g.createRadialGradient(c - 40, c - 50, 20, c, c, 250);
  bg.addColorStop(0, "#ffe27a"); bg.addColorStop(0.6, "#f0b92e"); bg.addColorStop(1, "#c98412");
  g.fillStyle = bg; g.fillRect(0, 0, 512, 512);
  g.lineWidth = 16; g.strokeStyle = "#b8780f"; g.beginPath(); g.arc(c, c, 232, 0, 7); g.stroke();
  g.lineWidth = 6; g.strokeStyle = "#ffe9a0"; g.beginPath(); g.arc(c, c, 214, 0, 7); g.stroke();
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 330px Arial, Helvetica, sans-serif";
  g.fillStyle = "#fff0b0"; g.fillText("B", c - 5, c + 21);
  g.fillStyle = "#9a5f08"; g.fillText("B", c + 5, c + 31);
  g.fillStyle = "#d89a1c"; g.fillText("B", c, c + 26);
}, [1, 1]);

export const coinMats = () => memo("usb:coin:mats", () => {
  const face = new THREE.MeshStandardMaterial({ map: faceTex(), color: "#ffffff", metalness: 0.45, roughness: 0.34, emissive: "#8a5410", emissiveIntensity: 0.55 });
  const rim = new THREE.MeshStandardMaterial({ color: "#e0a526", metalness: 0.5, roughness: 0.36, emissive: "#8a5410", emissiveIntensity: 0.5 });
  return { rim, face, all: [rim, face, face] as THREE.Material[] };
});

type P = { position?: [number, number, number]; rotation?: [number, number, number]; scale?: number; matrix?: THREE.Matrix4 };
export const GoldCoin: React.FC<P> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, matrix }) => {
  const g = coinGeo(), m = coinMats();
  if (matrix) return <mesh geometry={g} material={m.all} matrixAutoUpdate={false} matrix={matrix} layers={NOINK} castShadow />;
  return <mesh geometry={g} material={m.all} position={position} rotation={rotation} scale={scale} layers={NOINK} castShadow />;
};
