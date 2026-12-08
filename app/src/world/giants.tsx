// Placeholder grown-ups (the cast replaces them): 1.75 m people = 612 AU giants, built from simple tapered limbs in
// everyday clothes, walking with a slow stride. Seen from the hero they are towers of jeans and sneakers in the
// haze ("PEOPLE = 600 m TALL"); at human scale (start of the shrink) they read as passers-by down the sidewalk.
import React, { useMemo } from "react";
import * as THREE from "three";
import { ANT } from "./scale";
import { yardHeight } from "./terrain";
import { noInk, V3 } from "./util";

export type GiantLook = { pants: string; top: string; shoe: string; skin: string; hair: string };
export const GIANT_LOOKS: GiantLook[] = [
  { pants: "#2c3e5c", top: "#b8423a", shoe: "#e8e6e0", skin: "#d8a07c", hair: "#3a2a20" },
  { pants: "#3a3a3e", top: "#e0d8c8", shoe: "#2a2a2c", skin: "#8a5a3c", hair: "#1a1410" },
  { pants: "#6a5a44", top: "#3a6a8a", shoe: "#c8c0b0", skin: "#e8c0a0", hair: "#8a6a3a" },
  { pants: "#22324a", top: "#e8b84a", shoe: "#f0f0f0", skin: "#c88a64", hair: "#2a1a14" },
];

const mat = (c: string, rough = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0 });
function limb(r0: number, r1: number, len: number, m: THREE.Material) {
  const g = new THREE.CylinderGeometry(r1, r0, len, 14, 1);
  g.translate(0, -len / 2, 0);           // pivot at the top
  const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true;
  return me;
}
type Rig = { root: THREE.Group; hipL: THREE.Group; hipR: THREE.Group; kneeL: THREE.Group; kneeR: THREE.Group; armL: THREE.Group; armR: THREE.Group; body: THREE.Group };
/** a unit-height person (feet at y = 0, faces -z) */
function buildGiant(look: GiantLook): Rig {
  const pants = mat(look.pants, 0.92), top = mat(look.top, 0.9), shoe = mat(look.shoe, 0.7), skin = mat(look.skin, 0.6), hair = mat(look.hair, 0.8);
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const legs = (side: number) => {
    const hip = new THREE.Group(); hip.position.set(side * 0.055, 0.5, 0);
    hip.add(limb(0.062, 0.046, 0.25, pants));
    const knee = new THREE.Group(); knee.position.set(0, -0.25, 0); hip.add(knee);
    knee.add(limb(0.045, 0.036, 0.22, pants));
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.15, 2, 1, 3), shoe);
    foot.position.set(0, -0.235, -0.035); foot.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.012, 0.155), mat("#f4f2ec", 0.6));
    sole.position.set(0, -0.252, -0.035);
    knee.add(foot, sole);
    body.add(hip);
    return { hip, knee };
  };
  const L = legs(-1), R = legs(1);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.22, 6, 16), top);
  torso.scale.set(1.25, 1, 0.68); torso.position.set(0, 0.69, 0); torso.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.062, 24, 16), skin);
  head.position.set(0, 0.92, 0); head.scale.set(0.9, 1.08, 1); head.castShadow = true;
  const hr = new THREE.Mesh(new THREE.SphereGeometry(0.065, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
  hr.position.set(0, 0.935, 0.006);
  body.add(torso, head, hr);
  const arm = (side: number) => {
    const sh = new THREE.Group(); sh.position.set(side * 0.155, 0.8, 0);
    sh.add(limb(0.036, 0.028, 0.3, top));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), skin); hand.position.set(0, -0.32, 0);
    sh.add(hand); body.add(sh);
    return sh;
  };
  const armL = arm(-1), armR = arm(1);
  noInk(root);
  return { root, hipL: L.hip, hipR: R.hip, kneeL: L.knee, kneeR: R.knee, armL, armR, body };
}

export type GiantProps = {
  from: V3;                 // ground point at frame f0 (y is snapped to the yard ground)
  heading: number;          // radians, 0 = walking toward -z, +pi/2 = toward -x
  f0?: number;
  speed?: number;           // AU per frame (default 1.3 m/s)
  height?: number;          // default 1.75 m = 612 AU
  look?: number;            // GIANT_LOOKS index
  phase?: number;           // stride phase offset (0..1)
  standing?: boolean;
  frame: number;
};
/** one walking grown-up (placeholder) */
export const Giant: React.FC<GiantProps> = ({ from, heading, f0 = 0, speed, height = 1.75 * ANT, look = 0, phase = 0, standing, frame }) => {
  const rig = useMemo(() => buildGiant(GIANT_LOOKS[look % GIANT_LOOKS.length]), [look]);
  const v = speed ?? (1.3 * ANT) / 30;
  const t = standing ? 0 : frame - f0;
  const x = from[0] - Math.sin(heading) * v * t, z = from[2] - Math.cos(heading) * v * t;
  const period = 34 * (height / (1.75 * ANT)) ** 0.5, ph = (t / period + phase) * Math.PI * 2;
  const sw = standing ? 0 : 0.42;
  rig.root.position.set(x, yardHeight(x, z), z);
  rig.root.rotation.set(0, heading, 0);
  rig.root.scale.setScalar(height);
  rig.hipL.rotation.x = Math.sin(ph) * sw; rig.hipR.rotation.x = -Math.sin(ph) * sw;
  rig.kneeL.rotation.x = Math.max(0, -Math.cos(ph)) * sw * 1.4; rig.kneeR.rotation.x = Math.max(0, Math.cos(ph)) * sw * 1.4;
  rig.armL.rotation.x = -Math.sin(ph) * sw * 0.7; rig.armR.rotation.x = Math.sin(ph) * sw * 0.7;
  rig.body.position.y = standing ? 0 : Math.abs(Math.cos(ph)) * 0.012;
  return <primitive object={rig.root} dispose={null} />;
};

/** a few passers-by for the street: some down the sidewalk, some on the far side, one crossing (frame-driven) */
export const StreetGiants: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    <Giant frame={frame} from={[-120, 0, -5200]} heading={Math.PI} look={1} phase={0.2} />
    <Giant frame={frame} from={[160, 0, -9000]} heading={Math.PI} look={2} phase={0.6} />
    <Giant frame={frame} from={[60, 0, -2600]} heading={0} look={3} phase={0.1} speed={(1.1 * ANT) / 30} />
    <Giant frame={frame} from={[-1900, -50, -7000]} heading={Math.PI * 0.5} look={0} phase={0.4} />
    <Giant frame={frame} from={[700, -10, -14000]} heading={Math.PI} look={2} phase={0.8} />
  </>
);
