// What If 10 "Faked Death" (agent B): shared helpers of my places: merged geometry parts drawn with a material map (everything NOINK, built once per
// page), small math helpers, an image loader that holds the render (delayRender) for the laptop feeds.
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { useAsset } from "../../engine/assets";
import { memo } from "../util";
import { Parts, V3, add, box, cyl, mergeAll, plane, rbox, std, glow, canvasTex, worldUV } from "../ten/motelKit";

export type { Parts, V3 };
export { add, box, cyl, mergeAll, plane, rbox, std, glow, canvasTex, worldUV };
export const D2R = Math.PI / 180;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** a box rotated about y (yaw, rad) around its own centre c */
export const ybox = (P: Parts, k: string, c: V3, sz: V3, yaw: number, s = 1) => {
  const g = new THREE.BoxGeometry(sz[0], sz[1], sz[2]);
  worldUV(g, s);
  g.rotateY(yaw); g.translate(...c);
  add(P, k, g);
};
/** a cone / frustum along y standing on c */
export const cone = (P: Parts, k: string, c: V3, r0: number, r1: number, h: number, seg = 16) => cyl(P, k, c, r0, r1, h, seg);

/** the merged parts of a place, drawn with materials by key; `noShadow` keys neither cast nor receive */
export const PartsB: React.FC<{ id: string; build: () => Parts; mats: Record<string, THREE.Material>; fallback?: THREE.Material; noCast?: string[]; noShadow?: string[] }> = ({ id, build, mats, fallback, noCast = [], noShadow = [] }) => {
  const parts = memo(`death:parts:${id}`, () => Object.entries(build()).map(([k, gs]) => [k, mergeAll(gs)] as [string, THREE.BufferGeometry]));
  return (
    <group>
      {parts.map(([k, g]) => {
        const m = mats[k] ?? fallback ?? mats.default;
        return <mesh key={k} geometry={g} material={m} castShadow={!noShadow.includes(k) && !noCast.includes(k)} receiveShadow={!noShadow.includes(k)} frustumCulled={false} layers={NOINK} />;
      })}
    </group>
  );
};

/** an image file as an HTMLImageElement; holds the frame until it has loaded (delayRender through useAsset) */
export function useImage(url: string): HTMLImageElement | null {
  return useAsset<HTMLImageElement>(`death:img:${url}`, () => new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im); im.onerror = () => rej(new Error(`image ${url}`));
    im.src = url;
  }));
}
export const useMats = <T extends Record<string, THREE.Material>>(key: string, make: () => T): T => useMemo(() => memo(`death:mats:${key}`, make), []); // eslint-disable-line react-hooks/exhaustive-deps

/** a plain emissive lit window pane: warm light in the evening */
export const litWindow = (c: string, k: number) => new THREE.MeshStandardMaterial({ color: "#1c2330", roughness: 0.15, metalness: 0.3, emissive: new THREE.Color(c), emissiveIntensity: k });
