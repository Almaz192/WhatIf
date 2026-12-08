// Transitions by moving THROUGH things (the owner's favourite camera grammar): an occluder is placed exactly where the
// camera will be at frame `at` (paths.ts passFrame), facing it, so a few frames before `at` it fills the whole picture
// (out of focus, near DOF) and the camera flies through it. End a shot on such a frame and start the next one on the
// mirror image (an occluder right behind the camera's start: `at` = shot start, `ahead` < 0 ... or just after it).
//   <PassBlade>  - a grass blade (green, translucent, veined) sweeping across the lens
//   <PassMoss>   - a bunch of moss leaflets brushing the lens
//   <PassShadow> - a soft black curtain: into the darkness under the stone
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import type { CamKey } from "../engine/camera";
import { NOINK } from "../engine/ink";
import { bladeGeo, grassMaterial, setLeafLight } from "./grass";
import { mossShootGeo } from "./moss";
import { MoodArg } from "./moods";
import { passFrame } from "./paths";
import { mesh, noInk } from "./util";

export type PassProps = { keys: CamKey[]; at: number; mood: MoodArg; ahead?: number; size?: number; tilt?: number };

/** a big blade standing across the camera path (camera crosses it at frame `at`) */
export const PassBlade: React.FC<PassProps> = ({ keys, at, mood, ahead = 0, size = 1, tilt = 0.25 }) => {
  const { camera } = useThree();
  const o = useMemo(() => {
    const mat = grassMaterial({ sway: 0, key: "pass" });
    const g = bladeGeo(30, 3.2, 0.25, 0.3, 77);
    const m = mesh(g, mat, [false, false]);
    const pf = passFrame(keys, at, ahead);
    m.quaternion.copy(pf.quat).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, tilt)));
    // pivot so the camera crosses the blade 12 AU up its length, whatever the camera pitch / roll
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(m.quaternion);
    m.position.set(pf.pos[0], pf.pos[1], pf.pos[2]).addScaledVector(up, -12 * size);
    m.scale.setScalar(size);
    return { m, mat };
  }, [keys, at, ahead, size, tilt]);
  setLeafLight(o.mat, mood, camera, 1.2);
  return <primitive object={o.m} dispose={null} />;
};

/** a cluster of moss shoots around the camera path at frame `at` */
export const PassMoss: React.FC<PassProps> = ({ keys, at, mood, ahead = 0, size = 1 }) => {
  const { camera } = useThree();
  const o = useMemo(() => {
    const mat = grassMaterial({ base: "#24401a", mid: "#3f7a1e", tip: "#9ccc48", sway: 0, key: "pass-moss" });
    const pf = passFrame(keys, at, ahead), grp = new THREE.Group();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(pf.quat), up = new THREE.Vector3(0, 1, 0).applyQuaternion(pf.quat);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, r = 0.35 + (i % 3) * 0.3;
      const p = new THREE.Vector3(...pf.pos).addScaledVector(right, Math.cos(a) * r * size).addScaledVector(up, Math.sin(a) * r * size - 4.5 * size);
      const s = mesh(mossShootGeo(5.0, 2 + (i % 3)), mat, [false, false]);
      s.position.copy(p); s.rotation.set((i % 2 ? 0.25 : -0.2), a * 3, (i % 3 - 1) * 0.3); s.scale.setScalar(size * (0.9 + 0.2 * (i % 2)));
      grp.add(s);
    }
    return { grp: noInk(grp), mat };
  }, [keys, at, ahead, size]);
  setLeafLight(o.mat, mood, camera, 1.2);
  return <primitive object={o.grp} dispose={null} />;
};

/** a soft black curtain across the path (the camera passes into the dark) */
export const PassShadow: React.FC<PassProps & { color?: string }> = ({ keys, at, ahead = 0, size = 1, color = "#020202" }) => {
  const m = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 128;
    const g = cv.getContext("2d")!, gr = g.createRadialGradient(64, 64, 10, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.6, "rgba(255,255,255,0.97)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const me = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color, alphaMap: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    me.layers.set(NOINK); me.renderOrder = 10;
    const pf = passFrame(keys, at, ahead);
    me.position.set(...pf.pos); me.quaternion.copy(pf.quat); me.scale.setScalar(6 * size);
    return me;
  }, [keys, at, ahead, size, color]);
  return <primitive object={m} dispose={null} />;
};
