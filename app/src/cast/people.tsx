// People (v2): passers-by and giants built from the hero model - the same <You> with spec variants (hair, top, bottom,
// beard, glasses, lashes, build, height), so a 600 m giant has the same anatomy as the hero (seat, crotch, sneakers)
// and the same print look. Presets for both sexes, a jogger and a dog-walker with a retro toon dog on a leash.
// Any scale: pass scale = 350 for a giant (outline, halftone pitch and print offset scale with it). Walk / jog cycles
// come from rig.ts (WALK, JOG); the caller moves `position` at the cycle speed x scale.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { NOINK, CARD_LOOK, untone } from "../engine";
import { StageCtx } from "../engine/context";
import { You, YouProps, YouSpec, YOU, youHand, printScreen } from "./You";
import { V3, WALK } from "./rig";
import { makeToon, setToon, makeHull, setHull, ToonMat, sblob, taper, rbox, ring, tubePath, INK, mixHex } from "./toon";
import { segGeo, segMatrix } from "./bug";

const base = (o: Partial<YouSpec>): YouSpec => ({ ...YOU, hairDots: mixHex(o.hair ?? YOU.hair, "#120a06", 0.45), ...o });
/** people presets: the hero + six passers-by (both sexes, a jogger, a dog-walker) */
export const PEOPLE = {
  you: YOU,
  mum: base({ skin: "#e8b088", hair: "#4a2a1c", hairStyle: "long", lashes: true, top: "jacket", hoodie: "#dda13a", top2: "#f8efda", jeans: "#41557a", shoe: "#6e4430", sole: "#3a2a22", accent: "#a8432e", build: 0.94, height: 0.96 }),
  dad: base({ skin: "#c98c5d", hair: "#2e2420", beard: "#2e2420", glasses: "#2b1e18", top: "tee", hoodie: "#8e8a3c", top2: "#f8efda", jeans: "#c9a06a", shoe: "#6e4430", sole: "#3a2a22", accent: "#6e4430", build: 1.08, height: 1.04 }),
  teen: base({ skin: "#f1c6a2", hair: "#a8432e", hairStyle: "ponytail", freckles: true, lashes: true, top: "tee", hoodie: "#2f8a83", top2: "#fdf7ea", bottom: "shorts", jeans: "#5e80a6", sock: "#fdf7ea", shoe: "#e2704f", sole: "#fdf7ea", accent: "#dda13a", build: 0.92, height: 0.95 }),
  grandpa: base({ skin: "#f0c0a0", hair: "#d8d2c6", hairStyle: "buzz", glasses: "#4b4757", top: "jacket", hoodie: "#a8432e", top2: "#f8efda", jeans: "#6b6a66", shoe: "#6e4430", sole: "#3a2a22", accent: "#4b4757", build: 1.02, height: 0.97 }),
  jogger: base({ skin: "#8a5a3c", hair: "#1a1210", hairStyle: "cap", cap: "#fdf7ea", top: "tee", hoodie: "#dda13a", top2: "#dda13a", bottom: "shorts", jeans: "#4b4757", sock: "#fdf7ea", shoe: "#2f8a83", sole: "#fdf7ea", accent: "#e2704f", height: 1.0 }),
  walker: base({ skin: "#b47a52", hair: "#1d1512", hairStyle: "bun", lashes: true, top: "jacket", hoodie: "#8e8a3c", top2: "#e2704f", bottom: "skirt", jeans: "#5e80a6", legs: "#4b4757", shoe: "#2b1e18", sole: "#3a2a22", accent: "#dda13a", build: 0.95, height: 0.98 }),
  curly: base({ skin: "#7a4a30", hair: "#16100c", hairStyle: "curly", top: "sweat", hoodie: "#7094b6", jeans: "#2f3442", shoe: "#fdf7ea", accent: "#dda13a", build: 1.04, height: 1.02 }),
} satisfies Record<string, YouSpec>;
export type PersonName = keyof typeof PEOPLE;
export const PERSON_NAMES = Object.keys(PEOPLE) as PersonName[];

export type PersonProps = Omit<YouProps, "spec"> & { who?: PersonName; spec?: YouSpec };
/** one person: the hero model with a preset (or any spec); scale is multiplied by the preset's height */
export const Person: React.FC<PersonProps> = ({ who = "mum", spec, scale = 1, seed, ...p }) => {
  const s = spec ?? PEOPLE[who];
  return <You {...p} spec={s} scale={scale * (s.height ?? 1)} seed={seed ?? 3 + PERSON_NAMES.indexOf(who) * 7} />;
};

// ---------------------------------------------------------------- the dog
export type DogProps = {
  position?: V3; rotationY?: number; scale?: number; t?: number; speed?: number;   // speed m/s (0 = standing, tail wags)
  color?: string; patch?: string; collar?: string;
  leashTo?: V3;            // world point of the walker's hand: draws the leash from the collar
  layer?: number; shadows?: boolean;
};
const D2R = Math.PI / 180;
/** the collar point of a dog in dog space (leash anchor) */
export const DOG_COLLAR: V3 = [0, 0.66, 0.33];
type Role = { fill: ToonMat; plate: ToonMat };
/** a medium retro toon dog (0.85 m long), trotting with a simple diagonal gait */
export const Dog: React.FC<DogProps> = (p) => {
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const t = p.t ?? 0, speed = p.speed ?? 0, K = p.scale ?? 1, layer = p.layer ?? NOINK, sh = p.shadows ?? true;
  const mats = useMemo(() => ({ bank: new Map<string, Role>(), hull: makeHull(), hullThin: makeHull() }), []);
  useEffect(() => () => { mats.bank.forEach((r) => { r.fill.dispose(); r.plate.dispose(); }); mats.hull.dispose(); mats.hullThin.dispose(); }, [mats]);
  const cl = CARD_LOOK[st?.look ?? "day"] ?? CARD_LOOK.day;
  const size = gl.getDrawingBufferSize(new THREE.Vector2());
  const W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const rot = new THREE.Matrix4().makeRotationY((p.rotationY ?? 0) * D2R);
  const pos = new THREE.Vector3(...(p.position ?? [0, 0, 0]));
  const toWorld = (v: V3) => new THREE.Vector3(...v).multiplyScalar(K).applyMatrix4(rot).add(pos);
  const screen = printScreen(st, W, H, toWorld([0, 0.5, 0]));
  const off = { w: 0.021 * K, min: 2.4, max: 12, push: 0.04 * K };
  const role = (name: string, color: string) => {
    let r = mats.bank.get(name);
    if (!r) { r = { fill: makeToon(), plate: makeToon({ plate: true }) }; mats.bank.set(name, r); }
    const q = { color, gain: cl.gain, tint: cl.tint, seed: mats.bank.size * 2.3, screen, off };
    setToon(r.fill, q); setToon(r.plate, q);
    return r;
  };
  const inkC = untone(INK);
  setHull(mats.hull, { res: [W, H], width: 0.016 * K, pxMin: 1.5, pxMax: 9, pxScale, seed: 2.1, ink: inkC });
  setHull(mats.hullThin, { res: [W, H], width: 0.01 * K, pxMin: 1, pxMax: 5.4, pxScale, seed: 3.3, ink: inkC, wob: 0.25 });
  const fur = role("fur", p.color ?? "#c9a06a"), patch = role("patch", p.patch ?? "#6e4430"), ink = role("ink", INK), collar = role("collar", p.collar ?? "#2f8a83");
  let n = 0;
  const part = (g: THREE.BufferGeometry, r: Role, at?: V3, rt?: V3, sc?: V3 | number, hull: false | 0.5 | 1 = 1) => (
    <group key={n++} position={at} rotation={rt} scale={sc}>
      <mesh geometry={g} material={r.fill} castShadow={sh} receiveShadow={sh} layers={layer} />
      <mesh geometry={g} material={r.plate} receiveShadow={sh} layers={layer} renderOrder={1} />
      {hull !== false && <mesh geometry={g} material={hull === 0.5 ? mats.hullThin : mats.hull} layers={layer} renderOrder={2} />}
    </group>
  );
  const f = speed > 0 ? Math.max(1.6, speed / 0.55) : 0, ph = 2 * Math.PI * f * t;
  const bob = speed > 0 ? 0.015 * Math.abs(Math.sin(ph)) : 0;
  const legs = ([[1, 1, 0], [-1, 1, Math.PI], [1, -1, Math.PI], [-1, -1, 0]] as [number, number, number][]).map(([s, fb, o], i) => {
    const sw = speed > 0 ? 28 * Math.sin(ph + o) : 0, kn = speed > 0 ? 25 * Math.max(0, Math.sin(ph + o + 1.2)) : 4;
    return (
      <group key={`leg${i}`} position={[s * 0.09, 0.42 + bob, fb * 0.22]} rotation={[-sw * D2R, 0, 0]}>
        {part(taper(0.05, 0.04, 0.21, 0.04, 80 + i, 0.6, 2.4), fur)}
        <group position={[0, -0.21, 0]} rotation={[(fb > 0 ? -kn : kn) * D2R, 0, 0]}>
          {part(taper(0.038, 0.032, 0.19, 0.03, 84 + i, 0.6, 2.4), fur)}
          {part(sblob(0.04, 0.025, 0.055, 2.4, 0.05, 88 + i, 14), fur, [0, -0.2, 0.02], undefined, undefined, 0.5)}
        </group>
      </group>
    );
  });
  const wag = Math.sin(t * (speed > 0 ? 9 : 6)) * 0.5;
  const dog = (
    <group position={p.position} rotation={[0, (p.rotationY ?? 0) * D2R, 0]} scale={K}>
      {legs}
      <group position={[0, bob, 0]}>
        {part(sblob(0.15, 0.15, 0.34, 2.4, 0.04, 70, 28), fur, [0, 0.5, 0])}
        {part(sblob(0.1, 0.09, 0.12, 2.3, 0.05, 71, 20), patch, [0.04, 0.6, -0.08], undefined, undefined, 0.5)}
        {part(taper(0.075, 0.07, 0.18, 0.03, 72, 0.6, 2.2), fur, [0, 0.62, 0.27], [-0.9, 0, 0])}
        {part(ring(0.07, 0.07, 0.03, 0.01, 0, 73, 2.2), collar, [0, 0.64, 0.33], [-0.9, 0, 0], undefined, 0.5)}
        <group position={[0, 0.74, 0.4]} rotation={[0.05 * Math.sin(t * 2), 0.15 * Math.sin(t * 0.7), 0]}>
          {part(sblob(0.12, 0.11, 0.13, 2.5, 0.05, 74, 24), fur)}
          {part(sblob(0.065, 0.06, 0.1, 2.6, 0.04, 75, 18), fur, [0, -0.04, 0.12])}
          {part(sblob(0.028, 0.022, 0.02, 2.2, 0.05, 76, 12), ink, [0, -0.02, 0.215], undefined, undefined, false)}
          {[-1, 1].map((s) => <React.Fragment key={s}>
            {part(sblob(0.016, 0.019, 0.01, 2, 0.05, 77 + s, 10), ink, [s * 0.05, 0.03, 0.115], undefined, undefined, false)}
            {part(sblob(0.022, 0.09, 0.055, 2.3, 0.06, 79 + s, 16), patch, [s * 0.11, -0.02, -0.02], [0.1, 0, s * 0.35])}
          </React.Fragment>)}
        </group>
        <group position={[0, 0.58, -0.32]} rotation={[0, wag, 0]}>
          {part(tubePath("dog:tail", [[0, 0, 0], [0, 0.08, -0.08], [0, 0.18, -0.12]], 0.026, 10), fur, undefined, undefined, undefined, 0.5)}
        </group>
      </group>
    </group>
  );
  // the leash: a sagging chain of thin segments from the collar to the hand (world space)
  const leash: React.ReactNode[] = [];
  if (p.leashTo) {
    const a = toWorld(DOG_COLLAR), b = new THREE.Vector3(...p.leashTo), N = 12, sag = 0.12 * K + 0.08 * a.distanceTo(b);
    let prev = a;
    for (let i = 1; i <= N; i++) {
      const u = i / N, q = a.clone().lerp(b, u); q.y -= sag * 4 * u * (1 - u);
      leash.push(<mesh key={`ls${i}`} geometry={segGeo(1)} material={ink.fill} matrixAutoUpdate={false} matrix={segMatrix(prev, q, 0.008 * K)} castShadow={sh} layers={layer} />);
      prev = q;
    }
  }
  return <>{dog}{leash}</>;
};

/** a dog-walker: the "walker" preset walking, left hand out holding the leash, the dog trotting ahead to the left */
export const DogWalker: React.FC<Omit<PersonProps, "pose" | "reachL"> & { dog?: Partial<DogProps> }> = ({ dog, t = 0, position = [0, 0, 0], rotationY = 0, scale = 1, ...p }) => {
  const who = p.who ?? "walker", h = PEOPLE[who].height ?? 1, K = scale * h;
  const hand: V3 = [0.34, 0.86, 0.36];
  const placed = { pose: "walk" as const, t, position, rotationY, scale: K, reachL: { hand, pole: [0.9, 0.6, -0.3] as V3 } };
  const handW = youHand(placed, 1);
  const r = rotationY * D2R, dx = 0.62 * K, dz = 0.95 * K;
  const dogPos: V3 = [position[0] + Math.cos(r) * dx + Math.sin(r) * dz, position[1], position[2] - Math.sin(r) * dx + Math.cos(r) * dz];
  return (<>
    <Person {...p} who={who} t={t} pose="walk" position={position} rotationY={rotationY} scale={scale} reachL={{ hand, pole: [0.9, 0.6, -0.3] }} />
    <Dog t={t} speed={WALK.speed} position={dogPos} rotationY={rotationY} scale={scale * 0.95} leashTo={handW.toArray() as V3} {...dog} />
  </>);
};
