// What If 03 "Last Human": his solar lantern (agent B) - the light he leaves on in his window every night (s12).
// A camping lantern charged by the roof panels: a dark base, a frosted body (r 0.055, 0.16 high), a cap with a tiny
// solar cell and a push button on top (the click), a wire handle. Origin at the centre of the base bottom; total
// height ~0.25 m. `on` 0..1: the frosted body glows warm and a point light inside lights the room (no shadows).
import React, { useMemo } from "react";
import * as THREE from "three";
import { untone } from "../../engine/tone";
import { memo, mesh, V3 } from "../util";

export const LANTERN = { r: 0.055, base: 0.03, body: 0.16, cap: 0.035, button: [0, 0.236, 0.02] as V3, h: 0.25 };

const parts = () => memo("last-lantern", () => {
  const L = LANTERN;
  const cyl = (r0: number, r1: number, h: number, y: number, seg = 24) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg); g.translate(0, y + h / 2, 0); return g; };
  const base = cyl(L.r + 0.01, L.r + 0.012, L.base, 0);
  const body = cyl(L.r, L.r, L.body, L.base);
  const cap = cyl(L.r + 0.008, L.r + 0.01, L.cap, L.base + L.body);
  const cell = new THREE.BoxGeometry(0.075, 0.006, 0.05); cell.translate(0, L.base + L.body + L.cap + 0.003, -0.012);
  const button = new THREE.CylinderGeometry(0.009, 0.009, 0.008, 12); button.translate(L.button[0], L.base + L.body + L.cap + 0.004, L.button[2]);
  const handle = new THREE.TorusGeometry(0.05, 0.0035, 6, 20, Math.PI); handle.translate(0, L.base + L.body + L.cap, 0);
  // three thin ribs over the frosted body
  const ribs = [0, 1, 2].map((k) => { const g = new THREE.BoxGeometry(0.008, L.body, 0.008); const a = (k / 3) * Math.PI * 2 + 0.5; g.translate(Math.sin(a) * L.r, L.base + L.body / 2, Math.cos(a) * L.r); return g; });
  return { base, body, cap, cell, button, handle, ribs };
});

export const Lantern: React.FC<{ position: V3; rotationY?: number; on: number; press?: number }> = ({ position, rotationY = 0, on, press = 0 }) => {
  const o = useMemo(() => {
    const P = parts(), g = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: untone("#2b2f33"), roughness: 0.55, metalness: 0.2 });
    const frost = new THREE.MeshStandardMaterial({ color: untone("#e9e4da"), roughness: 0.35, metalness: 0, transparent: true, opacity: 0.92 });
    const cellM = new THREE.MeshStandardMaterial({ color: untone("#1d2c4a"), roughness: 0.15, metalness: 0.3 });
    const btn = new THREE.MeshStandardMaterial({ color: untone("#c9763a"), roughness: 0.5 });
    const wire = new THREE.MeshStandardMaterial({ color: untone("#8d9194"), roughness: 0.4, metalness: 0.8 });
    const button = mesh(P.button, btn);
    g.add(mesh(P.base, dark), mesh(P.body, frost), mesh(P.cap, dark), mesh(P.cell, cellM), button, mesh(P.handle, wire), ...P.ribs.map((r) => mesh(r, dark)));
    const light = new THREE.PointLight(untone("#ffc98a"), 0, 7, 1.4);
    light.position.set(0, LANTERN.base + LANTERN.body * 0.55, 0);
    light.castShadow = false;
    g.add(light);
    return { g, frost, light, button };
  }, []);
  const k = Math.min(1, Math.max(0, on));
  o.frost.emissive.copy(untone("#ffd6a0")).multiplyScalar(5.5 * k);
  o.frost.color.copy(untone(k > 0.01 ? "#fff1dc" : "#e9e4da"));
  o.light.intensity = 4.6 * k;
  o.light.visible = k > 0.001;
  o.button.position.y = -0.004 * press;
  o.g.position.set(...position);
  o.g.rotation.set(0, (rotationY * Math.PI) / 180, 0);
  return <primitive object={o.g} dispose={null} />;
};
