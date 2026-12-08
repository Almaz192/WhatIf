// WiCast: the cast test sheets for "What If" (not part of a video), hero in the Retro-modern print style:
//   0 "you" turnaround | 10 expressions | 20 / 25 poses | 30 walk + run cycles | 40-43 third person on grey street /
//   golden sand / green moss / cold blue | 50 ant, 51 ant walk, 52 ant at your eye level | 60 antlion jaws,
//   61 snapping shut | 70 centipede running, 71 coming out of a crack, 72 head | 80 giant shoe + leg, 81 coming down,
//   95 shoe side | 90 scale lineup | 96-99 perf shot (moving camera, you + ant + centipede, DOF)
// Stills: 0 10 20 25 30 40 41 42 43 50 51 52 60 61 70 71 72 80 81 90 95 96
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Shots, Shot, CamState, applyCamera, useSceneState, untone, HAND, DISPLAY, V3, NOINK } from "../engine";
import { You, YouProps } from "./You";
import { EXPR_NAMES } from "./face";
import { CLIMB, RUN, WALK } from "./rig";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Ant } from "./Ant";
import { Antlion } from "./Antlion";
import { Centipede, CENTI } from "./Centipede";
import { GiantShoe } from "./GiantShoe";
import { Person, PersonName, Dog, DogWalker } from "./people";
import { Bee, Spider, Ladybug, AntLine } from "./critters";
import { DRINK } from "./rig";
import { youHand } from "./You";

export const WI_CAST_FRAMES = 200;

// ---------------------------------------------------------------- studio: one key (top-left, like the 2D sheet) + sky fill
const Studio: React.FC<{ target?: V3; bg?: string; floor?: string | null; size?: number; keyDir?: V3; env?: boolean; keyI?: number; keyCol?: string }> = ({ target = [0, 1, 0], bg = "#f2e6cb", floor = "#e6d4b0", size = 6, keyDir = [0.55, 0.75, 0.6], keyI = 2.6, keyCol = "#fff3e2" }) => {
  const { scene } = useThree();
  useSceneState(scene, `${bg}`, () => ({ background: untone(bg), fog: null }));
  const L = useMemo(() => {
    const key = new THREE.DirectionalLight();
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02;
    key.shadow.camera.layers.enable(NOINK);
    const hemi = new THREE.HemisphereLight();
    return { key, hemi };
  }, []);
  const [tx, ty, tz] = target, d = new THREE.Vector3(...keyDir).normalize().multiplyScalar(size * 3);
  L.key.color.set(keyCol); L.key.intensity = keyI; L.key.position.set(tx + d.x, ty + d.y, tz + d.z);
  L.key.target.position.set(tx, ty, tz);
  L.hemi.color.set("#eef4ff"); L.hemi.groundColor.set("#a08a6c"); L.hemi.intensity = 1.0;
  const sc = L.key.shadow.camera;
  if (sc.right !== size) { sc.left = -size; sc.right = size; sc.top = size; sc.bottom = -size; sc.near = 0.1; sc.far = size * 8; sc.updateProjectionMatrix(); }
  const fm = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 1 }), []);
  fm.color.set(floor ?? "#000");
  return (
    <>
      <primitive object={L.key} dispose={null} />
      <primitive object={L.key.target} dispose={null} />
      <primitive object={L.hemi} dispose={null} />
      {floor && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[tx, 0, tz]} material={fm} receiveShadow><planeGeometry args={[size * 8, size * 8]} /></mesh>}
    </>
  );
};

/** soft studio reflections for the realistic creatures (PMREM of three's RoomEnvironment, built once per canvas) */
const Env: React.FC<{ intensity?: number }> = ({ intensity = 0.55 }) => {
  const { gl, scene } = useThree();
  const tex = useMemo(() => { const pm = new THREE.PMREMGenerator(gl); const t = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); return t; }, [gl]);
  useSceneState(scene, `env${intensity}`, () => ({ environment: tex, environmentIntensity: intensity }));
  return null;
};
/** a sandy macro floor with a little relief */
const Ground: React.FC<{ color?: string; size?: number; y?: number }> = ({ color = "#b59a72", size = 80, y = 0 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.95 }), []);
  m.color.set(color);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} material={m} receiveShadow><planeGeometry args={[size, size]} /></mesh>;
};

// ---------------------------------------------------------------- labels
const _cam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 5000);
const project = (c: CamState, p: V3): [number, number] => {
  applyCamera(_cam, c);
  const v = new THREE.Vector3(...p).project(_cam);
  return [(v.x * 0.5 + 0.5) * 1080, (0.5 - v.y * 0.5) * 1920];
};
const Labels: React.FC<{ cam: CamState; items: [string, V3][]; size?: number; color?: string }> = ({ cam, items, size = 30, color = "#3b2f25" }) => (
  <>
    {items.map(([text, p], i) => {
      const [x, y] = project(cam, p);
      return <div key={i} style={{ position: "absolute", left: x - 160, top: y, width: 320, textAlign: "center", fontFamily: HAND, fontSize: size, color, lineHeight: 1 }}>{text}</div>;
    })}
  </>
);
const Title: React.FC<{ text: string; sub?: string; color?: string }> = ({ text, sub, color = "#2a1a14" }) => (
  <div style={{ position: "absolute", left: 0, top: 40, width: 1080, textAlign: "center", color }}>
    <div style={{ fontFamily: DISPLAY, fontSize: 58, lineHeight: 1.05 }}>{text}</div>
    {sub && <div style={{ fontFamily: HAND, fontSize: 32, marginTop: 6 }}>{sub}</div>}
  </div>
);

// ---------------------------------------------------------------- simple props for the pose sheet
const Block: React.FC<{ position: V3; size: V3; color?: string }> = ({ position, size, color = "#b9a98c" }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.95 }), []);
  m.color.set(color);
  return <mesh position={position} material={m} castShadow receiveShadow><boxGeometry args={size} /></mesh>;
};
const Drop: React.FC<{ position: V3; r: number }> = ({ position, r }) => {
  const m = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#cfe9ff", roughness: 0.05, transmission: 0, transparent: true, opacity: 0.55, clearcoat: 1 }), []);
  return <mesh position={position} scale={[1, 0.82, 1]} material={m}><sphereGeometry args={[r, 32, 24]} /></mesh>;
};

const T = 1.2;     // fixed time for breathing on sheets
const P0: Partial<YouProps> = { t: T, blink: 0 };

/** a pose cell: label, props, rotation, extra prop ("drop" = a dew drop in front, "ledge" = the climb ledge) */
type Cell = { label: string; p: YouProps; r?: number; extra?: "drop" | "ledge" | "drink" | "slab"; who?: PersonName };
const POSES_A: Cell[] = [
  { label: "stand", p: { pose: "stand" } },
  { label: "walk", p: { pose: "walk", t: 0.25 } },
  { label: "run", p: { pose: "run", t: 0.16, expr: "scared" } },
  { label: "lookUp", p: { pose: "lookUp", expr: "wonder" } },
  { label: "waveShout", p: { pose: "waveShout", t: 0.1, expr: "shout" } },
  { label: "stepBack", p: { pose: "stepBack", expr: "scared" } },
  { label: "leanOver (peek)", p: { pose: "leanOver", expr: "curious" } },
  { label: "kneelDrink", p: { pose: "kneelDrink", expr: "relieved" }, extra: "drop" },
  { label: "crouch", p: { pose: "crouch", expr: "scared" } },
];
const POSES_B: Cell[] = [
  { label: "dive", p: { pose: "dive", expr: "scared" }, r: 75 },
  { label: "climb u=0", p: { pose: "climb", t: 0, expr: "scared" }, r: 205, extra: "ledge" },
  { label: "climb u=0.5", p: { pose: "climb", t: 0.5, expr: "scared" }, r: 205, extra: "ledge" },
  { label: "climb u=1", p: { pose: "climb", t: 1, expr: "relieved" }, r: 205, extra: "ledge" },
  { label: "sitHug + shiver", p: { pose: "sitHug", shiver: 1, t: 0.31, expr: "cold" } },
  { label: "sad + look down", p: { pose: "stand", look: [10, -22], expr: "sad" } },
  { label: "lookUp (back)", p: { pose: "lookUp", expr: "wonder" }, r: 160 },
  { label: "waveShout (back)", p: { pose: "waveShout", t: 0.3, expr: "shout" }, r: 160 },
  { label: "stand + look (3/4 back)", p: { pose: "stand", look: [45, 10], expr: "curious" }, r: 140 },
];
const ROW = 2.75, COL = 1.42;
const cellPos = (i: number): V3 => [((i % 3) - 1) * COL, (2 - Math.floor(i / 3)) * ROW, 0];
const poseSheet = (id: string, from: number, cells: Cell[], title: string, camY = 4.0): Shot => ({
  id, from, to: from + 1, ink: false, cam: [{ f: from, pos: [0, camY, 26], look: [0, 3.55, 0], fov: 20 }],
  scene: () => (<>
    <Studio target={[0, 3.6, 0]} size={7} floor={null} />
    {[0, 1, 2].map((r) => <Block key={r} position={[0, r * ROW - 0.05, -0.3]} size={[4.4, 0.1, 2.2]} color="#e2cfa8" />)}
    {cells.map((c, i) => {
      const [x, y, z] = cellPos(i), r = c.r ?? 25, a = (r * Math.PI) / 180;
      return <React.Fragment key={c.label}>
        {c.who ? <Person {...P0} {...c.p} who={c.who} position={[x, y, z]} rotationY={r} /> : <You {...P0} {...c.p} position={[x, y, z]} rotationY={r} />}
        {c.extra === "drop" && <Drop position={[x + Math.sin(a) * 0.62, y + 0.2, z + Math.cos(a) * 0.62]} r={0.22} />}
        {c.extra === "drink" && <group position={[x, y, z]} rotation={[0, a, 0]}><Drop position={[DRINK.touch[0], 0.33, DRINK.touch[2] + 0.38]} r={0.4} /></group>}
        {c.extra === "slab" && <group position={[x, y, z]} rotation={[0, a, 0]}><Block position={[0.1, 0.84, -0.25]} size={[0.9, 0.1, 0.8]} color="#8f8578" /><Block position={[0.1, 0.4, -0.6]} size={[0.8, 0.8, 0.1]} color="#8f8578" /></group>}
        {c.extra === "ledge" && <group position={[x, y, z]} rotation={[0, a, 0]}><Block position={[0, CLIMB.ledgeY / 2, CLIMB.ledgeZ + 0.45]} size={[1.1, CLIMB.ledgeY, 0.9]} /></group>}
      </React.Fragment>;
    })}
  </>),
  overlay: ({ cam }) => (<><Title text={title} /><Labels cam={cam} size={25} items={cells.map((c, i) => { const [x, y] = cellPos(i); return [c.label, [x, y - 0.06, 1.1]] as [string, V3]; })} /></>),
});

/** turnaround: [rotationY, x, y] (two rows) */
const TURN: [number, number, number][] = [[0, -1.0, 2.25], [35, 0, 2.25], [90, 1.0, 2.25], [145, -0.55, 0], [180, 0.55, 0]];

/** third-person readability: the hero from behind / above on four grounds */
const READ: { id: string; label: string; ground: string; bg: string; key: string; keyI: number; look?: "night"; pose: YouProps }[] = [
  { id: "readGrey", label: "grey street", ground: "#77736e", bg: "#c9ccd0", key: "#fff6ea", keyI: 2.4, pose: { pose: "walk", t: 0.3 } },
  { id: "readSand", label: "golden sand", ground: "#d8b46c", bg: "#f0d9a2", key: "#ffe2b0", keyI: 2.8, pose: { pose: "leanOver", expr: "curious" } },
  { id: "readMoss", label: "green moss", ground: "#5d7f34", bg: "#a9c48a", key: "#fff2dc", keyI: 2.4, pose: { pose: "kneelDrink", expr: "relieved" } },
  { id: "readCold", label: "cold blue", ground: "#7f93b5", bg: "#2c3c62", key: "#b9cdff", keyI: 1.4, look: "night", pose: { pose: "sitHug", shiver: 1, t: 0.3, expr: "cold" } },
];

const shots: Shot[] = [
  {
    id: "turn", from: 0, to: 10, ink: false, cam: [{ f: 0, pos: [0, 1.85, 17], look: [0, 1.75, 0], fov: 19 }],
    scene: () => (<>
      <Studio target={[0, 1.5, 0]} size={5} floor={null} />
      {TURN.map(([r, x, y]) => <You key={r} {...P0} position={[x, y, 0]} rotationY={r} />)}
      {[0, 1].map((row) => <Block key={row} position={[0, row * 2.25 - 0.05, -0.2]} size={[3.4, 0.1, 1.4]} color="#e2cfa8" />)}
    </>),
    overlay: ({ cam }) => (<><Title text="YOU · turnaround" sub="front · 3/4 · side · 3/4 back · back" /><Labels cam={cam} items={TURN.map(([r, x, y]) => [`${r}°`, [x, y - 0.12, 0.6]] as [string, V3])} /></>),
  },
  {
    id: "faces", from: 10, to: 20, ink: false, cam: [{ f: 10, pos: [0, -0.1, 9], look: [0, -0.1, 0], fov: 17.5 }],
    scene: () => (<>
      <Studio target={[0, 0, 0]} size={2} floor={null} />
      {EXPR_NAMES.map((e, i) => <You key={e} {...P0} headOnly shadows={false} expr={e} position={[(i % 2 - 0.5) * 0.62, 0.8 - Math.floor(i / 2) * 0.62, 0]} rotationY={26} />)}
    </>),
    overlay: ({ cam }) => (<><Title text="YOU · expressions" /><Labels cam={cam} items={EXPR_NAMES.map((e, i) => [e, [(i % 2 - 0.5) * 0.62, 0.8 - Math.floor(i / 2) * 0.62 - 0.27, 0.3]] as [string, V3])} /></>),
  },
  poseSheet("posesA", 20, POSES_A, "YOU · poses 1"),
  poseSheet("posesB", 25, POSES_B, "YOU · poses 2"),
  {
    id: "cycles", from: 30, to: 40, ink: false, cam: [{ f: 30, pos: [0, 3.6, 30], look: [0, 3.35, 0], fov: 19 }],
    scene: () => (<>
      <Studio target={[0, 3, 0]} size={7} floor={null} />
      {[0, 1, 2, 3].map((r) => <Block key={r} position={[0, (3 - r) * 2.15 - 0.05, -0.2]} size={[4.4, 0.1, 1.2]} color="#e2cfa8" />)}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <You key={`w${i}`} {...P0} pose="walk" t={(i / 8) * WALK.period} position={[((i % 4) - 1.5) * 1.0, (3 - Math.floor(i / 4)) * 2.15, 0]} rotationY={90} />)}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <You key={`r${i}`} {...P0} pose="run" expr="scared" t={(i / 8) * RUN.period} position={[((i % 4) - 1.5) * 1.0, (1 - Math.floor(i / 4)) * 2.15, 0]} rotationY={90} />)}
    </>),
    overlay: () => (<><Title text="walk + run cycles" sub="8 frames each, side view (rows 1-2 walk, 3-4 run)" /></>),
  },
  ...READ.map((R, i): Shot => ({
    id: R.id, from: 40 + i, to: 41 + i, ink: false, look: R.look,
    cam: [{ f: 40 + i, pos: [1.1, 2.3, -3.4], look: [0, 0.95, 0.4], fov: 42 }],
    scene: () => (<>
      <Studio target={[0, 0.8, 0]} size={4} bg={R.bg} floor={R.ground} keyCol={R.key} keyI={R.keyI} keyDir={[0.55, 0.8, -0.3]} />
      <You {...P0} {...R.pose} position={[0, 0, 0]} rotationY={0} />
    </>),
    overlay: () => <Title text={`third person · ${R.label}`} color={R.look ? "#e8e0d0" : "#2a1a14"} />,
  })),
];

// ---------------------------------------------------------------- creatures
const BG = "#cfc4b2";
const crShot = (id: string, from: number, cam: Shot["cam"], title: string, sub: string, body: React.ReactNode, o: { size?: number; target?: V3; keyDir?: V3; env?: number; ground?: string | null } = {}): Shot => ({
  id, from, to: from + 1, ink: false, cam,
  scene: () => (<>
    <Studio target={o.target ?? [0, 0.5, 0]} size={o.size ?? 4} bg={BG} floor={null} keyDir={o.keyDir ?? [0.5, 0.8, 0.45]} keyI={2.4} />
    <Env intensity={o.env ?? 0.55} />
    {o.ground !== null && <Ground color={o.ground ?? "#b59a72"} size={(o.size ?? 4) * 30} />}
    {body}
  </>),
  overlay: () => <Title text={title} sub={sub} />,
});
const CPATH: V3[] = [[-6, 0, -9], [-2, 0, -3], [0.5, 0, 2], [1.5, 0, 8]];
shots.push(
  crShot("ant", 50, [{ f: 50, pos: [3.1, 1.6, 3.9], look: [0, 0.4, 0.05], fov: 36 }], "ANT", "x350 · ~1.9 m long (as long as you are tall)", <Ant t={0.4} />),
  crShot("antWalk", 51, [{ f: 51, pos: [0, 2.1, 16.5], look: [0, 1.1, 0], fov: 30 }], "ANT · tripod walk", "4 frames, speed 1.5 m/s (side)",
    <>{[0, 1, 2, 3].map((i) => <Ant key={i} t={i * 0.07} speed={1.5} position={[(i % 2 - 0.5) * 2.7, Math.floor(i / 2) ? 0 : 1.45, 0]} rotationY={90} />)}
      <Block position={[0, 1.4, 0]} size={[6, 0.1, 2]} color="#b59a72" /></>, { ground: "#b59a72" }),
  crShot("antEye", 52, [{ f: 52, pos: [-1.3, 0.9, 3.4], look: [0.4, 0.75, 0], fov: 50 }], "ANT · from your eye level", "the ending: a nearby ant", <><Ant t={1.3} position={[0.9, 0, -0.4]} rotationY={-60} antennae={1.4} /><You t={1.2} blink={0} position={[-0.4, 0, 1.2]} rotationY={150} expr="wonder" /></>),
  crShot("antlion", 60, [{ f: 60, pos: [0.3, 0.9, 4.4], look: [0, 0.65, 0], fov: 40 }], "ANTLION · jaws", "rise 1 · open 1 (head just under the sand)", <Antlion rise={1} open={1} t={0.3} />, { ground: "#d8b46c" }),
  crShot("antlionSnap", 61, [{ f: 61, pos: [0.2, 1.9, 6.6], look: [-0.55, 0.8, 0.4], fov: 44 }], "ANTLION · snapping shut", "rise 0.85 · open 0.1 · you for scale", <><Antlion rise={0.85} open={0.1} t={0.8} /><You t={1.2} blink={0} pose="stepBack" expr="scared" position={[-1.1, 0, 1.3]} rotationY={160} /></>, { ground: "#d8b46c" }),
  crShot("centi", 70, [{ f: 70, pos: [9, 6.5, 9], look: [-1, 0.4, 0], fov: 46 }], "CENTIPEDE", "x350 · ~10 m (a bus) · running, speed 6 m/s", <Centipede path={CPATH} s={14} t={0.6} speed={6} />, { size: 12, target: [0, 0.5, 0] }),
  crShot("centiOut", 71, [{ f: 71, pos: [2.6, 1.4, 6.5], look: [-0.5, 1.2, -1], fov: 52 }], "CENTIPEDE · coming out", "reveal 4.5 of 15 · antennae probing", <><Centipede path={[[0, 0, -12], [0, 0, 0], [0.5, 0, 6]]} s={12 + CENTI.headLen + 4.5 * CENTI.segLen} t={2.2} speed={0} reveal={4.5} antennae={1.4} /><Block position={[0, 1.2, -1.4]} size={[9, 2.4, 2.8]} color="#6b6258" /></>, { size: 10 }),
  crShot("centiHead", 72, [{ f: 72, pos: [2.2, 1.0, 11.2], look: [0, 0.75, 6.6], fov: 42 }], "CENTIPEDE · head", "eyes, forcipules, antennae", <Centipede path={[[0, 0, -10], [0, 0, 10]]} s={17} t={1.1} speed={0} />, { size: 8, target: [0, 0.6, 6] }),
  crShot("shoe", 80, [{ f: 80, pos: [-25, 2, 140], look: [0, 40, 0], fov: 60 }], "GIANT SHOE + LEG", "x350 · planted, from your height", <GiantShoe lift={0} />, { size: 160, target: [0, 20, 0], env: 0.7, ground: "#6f6c68" }),
  crShot("shoeDown", 81, [{ f: 81, pos: [30, 3, 75], look: [0, 90, 0], fov: 75 }], "GIANT SHOE · coming down", "lift 0.7: the tread over your head", <GiantShoe lift={0.7} liftH={0.35} />, { size: 160, target: [0, 60, 0], env: 0.7, ground: "#6f6c68" }),
  crShot("shoeSide", 95, [{ f: 95, pos: [-140, 30, 30], look: [0, 20, 0], fov: 45 }], "GIANT SHOE · side", "canvas upper, laces, rubber toe cap and sole (leg hidden)", <GiantShoe lift={0} leg={false} />, { size: 160, target: [0, 20, 0], env: 0.7, ground: "#6f6c68" }),
  crShot("lineup", 90, [{ f: 90, pos: [0.2, 2.0, 13.5], look: [0.2, 1.15, 0], fov: 40 }], "SCALE LINEUP", "antlion jaws · you · ant · centipede head", <>
    <Antlion rise={1} open={0.9} position={[-2.0, 0, -0.9]} rotationY={25} />
    <You t={1.2} blink={0} position={[-0.75, 0, 0.3]} rotationY={20} expr="curious" />
    <Ant t={0.2} position={[0.75, 0, 0.1]} rotationY={-80} />
    <Centipede path={[[2.5, 0, -14], [2.5, 0, 0.9]]} s={14.9} t={0.4} speed={0} />
  </>, { size: 8, target: [0.2, 1, -2] }),
);

// perf shot (frames 96-99): a third-person moving camera on you walking, an ant and the centipede behind
shots.push({
  id: "perf", from: 96, to: 100, ink: false,
  cam: [{ f: 96, pos: [1.0, 2.2, -2.6], look: [0, 1.0, 1.2], fov: 42, track: [0, 0, WALK.speed / 30] }],
  dof: { blur: 10, focus: 3.2 },
  scene: ({ lf }) => (<>
    <Studio target={[0, 0.8, 1]} size={10} bg="#c9ccd0" floor={null} keyDir={[0.55, 0.8, -0.3]} />
    <Env />
    <Ground color="#77736e" size={300} />
    <You t={lf / 30} pose="walk" position={[0, 0, (lf / 30) * WALK.speed]} />
    <Ant t={lf / 30} speed={1.5} position={[2.2, 0, 3 + (lf / 30) * 1.5]} rotationY={-10} />
    <Centipede path={[[-4, 0, -6], [-3, 0, 14]]} s={10 + (lf / 30) * 4} t={lf / 30} speed={4} />
  </>),
});

// v2 halftone check (frames 100 / 101): a close-up with back light + a cast shadow, and a medium 3/4 shot
const HtBlocker: React.FC = () => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7a756e", roughness: 0.9 }), []);
  return <mesh position={[-0.9, 2.6, 1.6]} material={m} castShadow><boxGeometry args={[0.6, 0.08, 1.2]} /></mesh>;
};
shots.push(
  {
    id: "htClose", from: 100, to: 101, ink: false, cam: [{ f: 100, pos: [0.55, 1.62, 1.05], look: [0, 1.42, 0], fov: 38 }],
    scene: () => (<><Studio target={[0, 1.3, 0]} size={3} bg="#9fa8a0" floor="#8a857c" keyDir={[-0.45, 0.75, -0.55]} /><HtBlocker /><You t={1.2} blink={0} expr="wonder" look={[18, 8]} rotationY={20} /></>),
    overlay: () => <Title text="halftone · close-up" />,
  },
  {
    id: "htMed", from: 101, to: 102, ink: false, cam: [{ f: 101, pos: [1.6, 1.3, 3.6], look: [0, 0.95, 0], fov: 38 }],
    scene: () => (<><Studio target={[0, 0.9, 0]} size={3} bg="#9fa8a0" floor="#8a857c" keyDir={[0.75, 0.6, 0.2]} /><You t={1.2} blink={0} pose="stepBack" expr="scared" rotationY={25} /></>),
    overlay: () => <Title text="halftone · medium" />,
  },
);

// ================================================================ v2 sheets (frames 110+)
const REACT: Cell[] = [
  { label: "oh no", p: { pose: "ohNo", expr: "ohno" } },
  { label: "gasp", p: { pose: "gasp", expr: "gasp" } },
  { label: "flinch / duck", p: { pose: "flinch", expr: "scared" } },
  { label: "amazed look-up", p: { pose: "amazed", expr: "wonder" } },
  { label: "laugh", p: { pose: "laugh", t: 0.1, expr: "laugh" } },
  { label: "determined", p: { pose: "determined", expr: "determined" } },
  { label: "shiver (standing)", p: { pose: "hugSelf", shiver: 1, t: 0.33, expr: "cold" } },
  { label: "scramble", p: { pose: "scramble", t: 0.12, expr: "scared" } },
  { label: "curious", p: { pose: "stand", look: [25, -8], expr: "curious" } },
];
const sideOf = (cells: Cell[], r: number): Cell[] => cells.map((c) => ({ ...c, r }));
const DRINKS: Cell[] = [0.08, 0.2, 0.3, 0.42, 0.55, 0.68, 0.8, 0.88, 0.96].map((u) => ({ label: `drink u=${u}`, p: { pose: "drink", t: u, expr: u > 0.4 && u < 0.72 ? "relieved" : u > 0.74 ? "laugh" : "curious" }, r: 60, extra: "drink" as const }));
const CONTACT: Cell[] = [
  { label: "sitHug (seat + feet down)", p: { pose: "sitHug", shiver: 0.5, t: 0.2, expr: "cold" }, r: 80 },
  { label: "hide under a stone", p: { pose: "hide", expr: "scared" }, r: 80, extra: "slab" },
  { label: "crouch (feet flat)", p: { pose: "crouch", expr: "scared" }, r: 80 },
  { label: "kneel (knees + insteps)", p: { pose: "kneelDrink", expr: "relieved" }, r: 80 },
  { label: "flinch (feet planted)", p: { pose: "flinch", expr: "scared" }, r: 80 },
  { label: "climb u=1 (ledge crouch)", p: { pose: "crouch", expr: "relieved" }, r: 80 },
  { label: "scramble a", p: { pose: "scramble", t: 0.0, expr: "scared" }, r: 90 },
  { label: "scramble b", p: { pose: "scramble", t: 0.17, expr: "scared" }, r: 90 },
  { label: "scramble c", p: { pose: "scramble", t: 0.33, expr: "scared" }, r: 90 },
];
const PEOPLE_A: Cell[] = [
  { label: "you", p: {}, r: 20 },
  { label: "mum (long hair, jacket)", who: "mum", p: { expr: "neutral" }, r: 20 },
  { label: "dad (beard, glasses, tee)", who: "dad", p: { expr: "curious" }, r: 20 },
  { label: "teen (ponytail, shorts)", who: "teen", p: { expr: "laugh", pose: "laugh", t: 0.2 }, r: 20 },
  { label: "grandpa (buzz, jacket)", who: "grandpa", p: { expr: "neutral" }, r: 20 },
  { label: "jogger (cap, jog)", who: "jogger", p: { pose: "jog", t: 0.2, expr: "determined" }, r: 70 },
  { label: "walker (bun, skirt)", who: "walker", p: { pose: "walk", t: 0.3 }, r: 20 },
  { label: "curly (sweatshirt)", who: "curly", p: { expr: "gasp", pose: "gasp" }, r: 20 },
  { label: "back views", who: "mum", p: { pose: "walk", t: 0.6 }, r: 170 },
];
shots.push(
  poseSheet("v2react", 110, REACT, "v2 · quick reactions (3/4)"),
  poseSheet("v2reactSide", 111, sideOf(REACT, 90), "v2 · quick reactions (side)"),
  {
    id: "v2faces", from: 112, to: 113, ink: false, cam: [{ f: 112, pos: [0, -0.1, 9], look: [0, -0.1, 0], fov: 22 }],
    scene: () => (<>
      <Studio target={[0, 0, 0]} size={2} floor={null} />
      {EXPR_NAMES.map((e, i) => <You key={e} {...P0} headOnly shadows={false} expr={e} position={[((i % 3) - 1) * 0.6, 1.0 - Math.floor(i / 3) * 0.66, 0]} rotationY={24} />)}
    </>),
    overlay: ({ cam }) => (<><Title text="v2 · expressions" sub="+ gasp · ohno · laugh · determined" /><Labels cam={cam} size={26} items={EXPR_NAMES.map((e, i) => [e, [((i % 3) - 1) * 0.6, 1.0 - Math.floor(i / 3) * 0.66 - 0.27, 0.3]] as [string, V3])} /></>),
  },
  poseSheet("v2drink", 113, DRINKS, "v2 · drinking a dew drop"),
  poseSheet("v2contact", 114, CONTACT, "v2 · contact poses (side)", 1.6),
  poseSheet("v2people", 115, PEOPLE_A, "v2 · people from the hero model"),
  {
    id: "v2dog", from: 116, to: 117, ink: false, cam: [{ f: 116, pos: [2.6, 1.3, 4.6], look: [0.3, 0.75, 0.4], fov: 40 }],
    scene: () => (<><Studio target={[0, 0.8, 0]} size={4} floor="#cdbb98" /><DogWalker t={0.35} position={[-0.4, 0, 0]} rotationY={20} /><Dog t={1.1} position={[1.4, 0, 1.4]} rotationY={-60} color="#f2ece0" patch="#3a2a20" /></>),
    overlay: () => <Title text="v2 · dog-walker + dog" />,
  },
  {
    id: "v2giant", from: 117, to: 118, ink: false, cam: [{ f: 117, pos: [55, 2, 160], look: [0, 300, 0], fov: 70 }],
    scene: () => (<><Studio target={[0, 250, 0]} size={420} bg="#c9d3dc" floor="#77736e" keyDir={[0.5, 0.75, 0.45]} /><Person who="dad" pose="walk" t={0.4} scale={350} rotationY={10} /></>),
    overlay: () => <Title text="v2 · a giant from the ground" sub="dad x350, walking (seat + crotch read from below)" />,
  },
  {
    id: "v2street", from: 118, to: 119, ink: false, cam: [{ f: 118, pos: [0.2, 0.35, 0], look: [0, 1.4, 20], fov: 40 }],
    dof: { blur: 6, focus: 14 },
    scene: () => (<>
      <Studio target={[0, 1, 14]} size={16} bg="#c9d3dc" floor="#77736e" keyDir={[0.6, 0.7, -0.4]} />
      <Person who="mum" pose="walk" t={0.1} position={[-1.2, 0, 11]} rotationY={180} />
      <Person who="dad" pose="walk" t={0.55} position={[-0.4, 0, 11.6]} rotationY={180} expr="laugh" />
      <Person who="jogger" pose="jog" t={0.3} position={[1.4, 0, 9]} rotationY={190} expr="determined" />
      <DogWalker t={0.8} position={[0.4, 0, 17]} rotationY={170} />
      <Person who="teen" pose="walk" t={0.2} position={[-2.0, 0, 20]} rotationY={10} />
      <Person who="grandpa" pose="walk" t={0.7} position={[2.2, 0, 22]} rotationY={200} />
    </>),
    overlay: () => <Title text="v2 · passers-by down the street" sub="seen from the ground, human scale" />,
  },
  crShot("v2bee", 119, [{ f: 119, pos: [4.2, 1.2, 5.5], look: [0, 0.4, 0], fov: 46 }], "v2 · honeybee", "x350 · ~4 m · hovering, wing blur", <Bee t={0.37} position={[0, 1.2, 0]} rotationY={-35} />, { size: 6, target: [0, 1, 0] }),
  crShot("v2bugs", 120, [{ f: 120, pos: [3.2, 2.2, 7.4], look: [0, 0.4, 0], fov: 46 }], "v2 · spider · ladybug · ants", "you for scale", <>
    <Spider t={0.3} speed={0.8} position={[-1.6, 0, 0.4]} rotationY={40} />
    <Ladybug t={0.5} speed={0.5} position={[1.6, 0, -0.6]} rotationY={-30} />
    <AntLine path={[[-4, 0, -4], [0, 0, -2.4], [4, 0, -3]]} s={6} t={0.4} speed={1.3} count={4} spacing={2.3} />
    <You t={1.2} blink={0} pose="ohNo" expr="ohno" position={[0.2, 0, 1.6]} rotationY={20} />
  </>, { size: 6 }),
  crShot("v2sniff", 121, [{ f: 121, pos: [1.9, 1.0, 2.9], look: [0.1, 0.55, 0.2], fov: 42 }], "v2 · size of an ant", "the ant sniffs your hand", (() => {
    const hero = { pose: "crouch" as const, t: 1.2, position: [-0.55, 0, 0.6] as V3, rotationY: 115, reachL: { hand: [0.16, 0.48, 0.52] as V3, pole: [0.7, 0.3, 0.2] as V3, rot: [-60, 0, 0] as V3 } };
    const hand = youHand(hero, 1);
    return <><You {...hero} blink={0} expr="curious" look={[-10, -10]} /><Ant t={0.9} position={[0.95, 0, -0.35]} rotationY={-110} sniff={hand.toArray() as V3} /></>;
  })(), { size: 5 }),
);

const DRINK_UP = [0.3, 0.55, 0.86];
shots.push(...DRINK_UP.map((u, i): Shot => ({
  id: `v2drinkUp${i}`, from: 122 + i, to: 123 + i, ink: false, cam: [{ f: 122 + i, pos: [1.25, 1.05, 1.5], look: [-0.05, 0.85, 0.35], fov: 40 }],
  scene: () => (<><Studio target={[0, 0.8, 0]} size={3} floor="#6f8a48" bg="#b8cca0" keyDir={[0.6, 0.75, 0.3]} /><Env intensity={0.6} /><You t={u} blink={0} pose="drink" expr={u < 0.4 ? "curious" : u < 0.74 ? "relieved" : "laugh"} rotationY={0} /><Drop position={[DRINK.touch[0], 0.33, DRINK.touch[2] + 0.38]} r={0.4} /></>),
  overlay: () => <Title text={`drink u=${u}`} />,
})));

export const WiCast: React.FC = () => <Shots shots={shots} background="#f2e6cb" />;
