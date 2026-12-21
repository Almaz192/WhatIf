// What If 14, agent B: shots 5 (the numbers, rewind one day), 6 (rich, the friend's face), 7 (the button, held out to you), 9 (held too long: he shrinks).
import React from "react";
import * as THREE from "three";
import { youMats, YouSpec } from "../../cast/You";
import { taper, lathe } from "../../cast/toon";
import { sh, W, CUT, P, Act, tt, liveOn, exprs, rewT, move, u01, lerp, lerp3, ss, clamp01, mtx, placed, toW, hop, V3, Ex, HAND, mixPose, hnd } from "../../videos/rewind/act";
import { HERO, FRIEND } from "../../videos/rewind/cast";
import { seatedK } from "../luck/kitB";
import { Toon } from "../vault/props";
import { RewButton } from "./button";
import { pinch, v3 } from "./b-util";
import { LivingSet, LottoTv, Ticket, MoneyRain, SOFA, TICKET } from "./b-living";

const e = (f: number, k: [number, Ex][]) => exprs(f, k);
const faceTo = (p: V3, eye: V3, roll = 0, s = 1) => { const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...eye), new THREE.Vector3(...p), new THREE.Vector3(Math.sin(roll), Math.cos(roll), 0)); return m.setPosition(...p).scale(new THREE.Vector3(s, s, s)); };

// ================================================================ s5: the numbers; rewind one day
const HS: V3 = [0.0, 0, SOFA.z + 0.04], FS: V3 = [0.54, 0, SOFA.z + 0.02];
const S5CAM = { a: [0.0, 1.44, 2.2] as V3, al: [0.02, 0.96, -1.2] as V3, b: [0.02, 1.32, 0.18] as V3, bl: [0.02, 1.02, -1.3] as V3 };
const toTicket = (f: number) => u01(f, CUT.s5 + 28, CUT.s6 - 3);   // slow: the wall must not run faster than ~8 px a frame
const heroLotto = (t: number, f: number): Act => {
  const back = f >= W.rw5 + 8;
  return { pose: liveOn(seatedK(0.46, 1, back ? 8 : lerp(6, 14, ss(W.lottery, W.numbers + 6, t)), { head: [0, 0, 0] }), t, 0.6), t: tt(t), position: HS, rotationY: -14,
    look: [lerp(-24, -6, u01(f, W.rw5 + 10, W.day5)), lerp(-6, -16, u01(f, W.rw5 + 10, W.day5))],
    ...(f < W.rw5 ? e(f, [[0, "curious"], [W.numbers - 4, "gasp"]]) : e(f, [[0, "gasp"], [W.rw5 + 7, "smirk"]])) };
};
const s5 = sh("s5", "interior", [{ f: CUT.s5, cut: true, pos: (f) => lerp3(lerp3(S5CAM.a, [0, 1.43, 2.0], u01(f, CUT.s5, W.rw5)), S5CAM.b, toTicket(f)), look: (f) => lerp3(S5CAM.al, S5CAM.bl, toTicket(f)), fov: () => 44 }],
  ({ f }) => {
    const t = rewT(f, CUT.s5, W.rw5, 2.3, W.see - 6), a = heroLotto(t, f), day = u01(f, W.rw5 + 2, W.day5 + 2);
    const up = u01(f, W.rw5 + 8, W.day5), tk = lerp3([-0.11, 0.86, 0.38], [-0.03, 0.94, 0.42], up), T = toW(a, tk), eye: V3 = [0.02, 1.3, 0.4];
    const th = pinch({ side: -1, center: T, up: [0, 1, 0], face: [eye[0] - T[0], 0.1, eye[2] - T[2]], size: [TICKET.h, TICKET.w, 0.008], along: -0.095, roll: 1 });
    const L = hnd(a, 1, [0.2, 0.66, 0.34], [-0.1, -0.2, 1], [0, -1, 0.1], HAND.relaxed);
    const n = f >= W.day5 ? Math.min(6, Math.floor((f - W.day5) / 2.4) + 1) : 0;
    // the friend: popcorn on his lap, a handful to the mouth, chewing; he knows nothing
    const cyc = (((t - CUT.s5) % 30) + 30) % 30, eat = ss(2, 9, cyc) * (1 - ss(14, 21, cyc));
    const fr: Act = { pose: liveOn(seatedK(0.46, 1.02, 2, { head: [-2, 0, 0] }), t, 0.8), t: tt(t), position: FS, rotationY: -20, look: [-22, -4], ...e(t, [[0, "munch"], [W.see + 2, "chew"], [W.see + 14, "munch"], [W.lottery + 4, "chew"], [W.lottery + 20, "munch"]]) };
    const bowl = toW(fr, [0.0, 0.66, 0.34], 1), mouth = toW(fr, [-0.05, 1.12, 0.3], 1), hr = lerp3([bowl[0] - 0.1, bowl[1] + 0.1, bowl[2] + 0.02], mouth, eat);
    const F1 = pinch({ side: -1, center: hr, up: [0.2, 1, 0], face: [0, 0, 1], size: [0.05, 0.05, 0.035], along: 0.01 });
    return (<>
      <LivingSet day={day} />
      <group position={[lerp(-0.27, -0.36, toTicket(f)), lerp(0.83, 0.66, toTicket(f)), -0.72]} rotation={[0, 0.46, 0]} scale={0.84}><LottoTv u={(i) => t - (W.see + 2 + i * 6)} /></group>
      <P s={HERO} a={a} hands={[th, L]} seed={8} />
      <P s={FRIEND} a={fr} hands={[F1]} seed={5} />
      <Popcorn p={bowl} />
      <group position={toW(fr, [-0.05, 0, 0])}><group position={[0, lerp(bowl[1] + 0.1, mouth[1], eat), lerp(0.36, 0.3, eat)]} /></group>
      <Ticket matrix={faceTo(T, [eye[0], T[1] + 0.1, eye[2]])} filled={n} />
    </>);
  }, { dof: { blur: (f) => 2.5 * toTicket(f), focus: [0.0, 1.1, -1.3] } });

const Popcorn: React.FC<{ p: V3 }> = ({ p }) => (
  <group>
    <Toon geo={lathe("rb:popbowl", [[0.0001, 0], [0.08, 0], [0.15, 0.11], [0.138, 0.11], [0.075, 0.012], [0.0001, 0.012]], 1, 1, 32)} color="#e0453a" matrix={mtx(p)} hull={0.8} seed={31} />
    {Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, q = 0.115 * Math.sqrt((i + 0.5) / 26); return <mesh key={i} position={[p[0] + Math.cos(a) * q, p[1] + 0.105 + 0.045 * (1 - q / 0.115) + 0.008 * (i % 3), p[2] + Math.sin(a) * q]} castShadow><icosahedronGeometry args={[0.028, 1]} /><meshStandardMaterial color={i % 4 ? "#fff1bc" : "#f4d672"} roughness={0.9} flatShading /></mesh>; })}
  </group>
);

// ================================================================ s6: rich. The two of them hug and jump; the friend's face is the point
const s6pos = (f: number) => { const u = clamp01((f - CUT.s6) / (CUT.s7 - CUT.s6)); return { pos: lerp3([0.03, 1.43, 1.66], [0.05, 1.46, 1.26], u), look: lerp3([0.01, 1.29, -0.6], [0.02, 1.38, -0.6], u) }; };
const s6 = sh("s6", "interior", [{ f: CUT.s6, cut: true, pos: (f) => s6pos(f).pos, look: (f) => s6pos(f).look, fov: () => 44 }],
  ({ f }) => {
    const per = 16, j = hop(f + 4, per, lerp(0.15, 0.09, u01(f, CUT.s6 + 4, W.friend6))), y = j.y, t = (f - CUT.s6) / 30;
    const legs = (j.pose as { knL: number; knR: number }), sway = 2.5 * Math.sin(f / 6);
    const base = (lean: number) => ({ ground: true, hipL: [-10 - legs.knL * 0.35, 0, 5] as V3, hipR: [-10 - legs.knR * 0.35, 0, -5] as V3, knL: legs.knL, knR: legs.knR, ftL: -6, ftR: -6, spine: [-4, 0, lean + sway] as V3, head: [-4, 0, lean * 0.6] as V3 });
    const h: Act = { pose: { ...base(-4), shR: [-20, 0, -148 - 10 * Math.sin(f / 3)], elR: -28 }, t: tt(f), position: [-0.2, y, -0.64], rotationY: 12, look: [10, 0], ...e(f, [[0, "laugh"]]) };
    const fr: Act = { pose: { ...base(4), shL: [-20, 0, 148 + 10 * Math.sin(f / 3 + 1)], elL: -28 }, t: tt(f), position: [0.2, y, -0.58], rotationY: -10, look: [-4, 0], ...e(f, [[0, "laugh"]]) };
    // the inner arms round each other's backs
    h.reachL = { hand: [0.38, 1.24, -0.16], pole: [0.5, -0.5, -0.6], rot: [0, 0, 0] };
    fr.reachR = { hand: [-0.36, 1.2, -0.17], pole: [-0.5, -0.5, -0.6], rot: [0, 0, 0] };
    return (<>
      <LivingSet key_={[0.55, 0.45, 0.85]} />
      <P s={HERO} a={h} seed={8} ground={0} />
      <P s={FRIEND} a={fr} seed={5} ground={0} />
      <MoneyRain t={t + 1.1} />
      <pointLight position={[0.75, 1.75, 0.45]} color="#fff0da" intensity={1.5 * ss(CUT.s6, W.friend6, f)} distance={3} decay={1.4} />
    </>);
  });

// ================================================================ s7: the money and the friend all but freeze; he walks up and holds the button out to you
const walkU = (f: number) => u01(f, CUT.s7 + 2, W.already + 14);
const s7 = sh("s7", "interior", move(CUT.s7, CUT.s8, [0, 1.47, 2.15], [0, 1.49, 1.72], [0.02, 1.34, -0.1], [0.02, 1.35, 0.1], 42, 41),
  ({ f }) => {
    const tb = CUT.s7 + (f - CUT.s7) * 0.07, w = walkU(f), z = lerp(-0.75, 0.3, w), out = u01(f, CUT.s7 + 3, W.already + 8);
    const h: Act = { pose: [{ pose: liveOn({ spine: [1, 0, 0], shL: [3, 0, 9], elL: -14, shR: [3, 0, -9], elR: -14, hipL: [0, 0, 3], hipR: [0, 0, -3] }, f, 0.5) }, { pose: "walk", w: 1 - u01(f, W.already + 8, W.already + 16), t: (f - CUT.s7) / 34 }], t: tt(f), position: [-0.07, 0, z], rotationY: 0, look: [3, lerp(-4, 0, w)], ...e(f, [[0, "eyebrow"], [W.moment - 2, "smirk"]]) };
    const B: V3 = lerp3([-0.24, 1.18, z + 0.24], [-0.15, 1.32, z + 0.42], out);
    const bh = pinch({ side: -1, center: B, up: [0.42, 0.9, 0], face: [0, 0, 1], size: [0.15, 0.15, 0.034], along: -0.062, roll: 1, k: 1.15, pole: [-0.9, -0.4, -0.2] });
    const fr: Act = { pose: hop(tb, 17, 0.13).pose, t: tt(tb), position: [0.43, hop(tb, 17, 0.13).y, -1.32], rotationY: -14, ...e(f, [[0, "laugh"]]) };
    return (<>
      <LivingSet />
      <P s={FRIEND} a={fr} seed={5} />
      <MoneyRain t={(tb - CUT.s6) / 30 + 1.3} back={-1.55} />
      <P s={HERO} a={h} hands={[bh]} seed={8} />
      <RewButton matrix={mtx(B, [-0.06, 0, 0], 1.55)} glow={1.1} ring={0} />
    </>);
  }, { dof: { blur: (f) => 4 * u01(f, W.already, W.moment), focus: (f) => [0, 1.45, lerp(-0.75, 0.3, walkU(f))] } });

// ================================================================ s9: he holds it too long and grows young; the sweater does not
const pl = (x: number, k: [number, number][]) => { if (x <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (x <= k[i][0]) return lerp(k[i - 1][1], k[i][1], (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return k[k.length - 1][1]; };
export const shrunk = (age: number): { s: YouSpec; over: number } => {
  const height = pl(age, [[5, 0.62], [10, 0.79], [15, 0.92], [22, 1]]), kid = pl(age, [[5, 1], [10, 0.62], [15, 0.3], [22, 0]]), over = clamp01((22 - age) / 17);
  return { s: { ...HERO, height, kid, build: 0.94 + 0.34 * over, muscle: 0.3 * over }, over };
};
/** three clear steps down (for the eye and the sound): 30 -> 15 -> 10 -> 5 */
const SHRINK = [CUT.s9 + 11, CUT.s9 + 16, CUT.s9 + 21];
const ageAt9 = (f: number) => 30 - 15 * u01(f, SHRINK[0] - 1, SHRINK[0] + 2) - 5 * u01(f, SHRINK[1] - 1, SHRINK[1] + 2) - 5 * u01(f, SHRINK[2] - 1, SHRINK[2] + 2);
/** the sweater that stayed adult-size: a long hem and sleeves hanging past the hands */
const BigSweater: React.FC<{ s: YouSpec; a: Act; over: number }> = ({ s, a, over }) => {
  if (over <= 0.03) return null;
  const m = youMats(placed(s, a)), K = s.height ?? 1, o = Math.round(over * 20) / 20, bw = s.build ?? 1, down = new THREE.Vector3(0, -1, 0);
  const hem = m.pelvis.clone().multiply(mtx([0, 0, 0], [0, 0, 0], [bw * (1 + 0.04 * o), 1, bw * (1 + 0.04 * o)]));
  const L = 0.24 * o;
  return (<>
    <Toon geo={lathe(`rb:hem${o}`, [[0.17, -0.052 - 0.2 * o], [0.215, -0.05 - 0.2 * o], [0.2, -0.02 - 0.19 * o], [0.19, 0.04]], 1, 0.72, 40, 0.02, 7, 2.8)} color={HERO.hoodie} matrix={hem} hull={0.9} seed={43} gain={1} tint={0.25} />
    {(["haL", "haR"] as const).map((h, i) => {
      const w = new THREE.Vector3(0, 0.03, 0).applyMatrix4(m[h]), el = new THREE.Vector3().setFromMatrixPosition(m[i ? "elR" : "elL"]);
      const d = w.clone().sub(el).normalize().lerp(down, 0.75).normalize();
      const mm = new THREE.Matrix4().compose(w, new THREE.Quaternion().setFromUnitVectors(down, d), new THREE.Vector3(K, K, K).multiplyScalar(1.12));
      return <Toon key={h} geo={taper(0.066, 0.072, L + 0.03, 0.05, 71 + i, 0.5, 2.6)} color={HERO.hoodie} matrix={mm} hull={0.9} seed={44 + i} gain={1} tint={0.25} />;
    })}
  </>);
};
const s9cam = (f: number) => clamp01((f - CUT.s9) / (CUT.s10 - CUT.s9));
const s9 = sh("s9", "interior", [{ f: CUT.s9, cut: true, pos: (f) => lerp3([0, 1.34, 2.1], [0, 1.22, 1.88], s9cam(f)), look: (f) => lerp3([0, 1.06, -0.3], [0, 0.9, -0.3], s9cam(f)), fov: () => 42 }],
  ({ f }) => {
    const age = ageAt9(f), { s, over } = shrunk(age), k = s.height ?? 1, p = f >= W.little + 14;
    const a: Act = { pose: liveOn({ spine: [p ? -3 : 2, 0, 0], head: [p ? 2 : 4, 0, p ? 4 * Math.sin(f / 2.2) : 0], shL: [3, 0, 11 + 6 * over], elL: -12, shR: [3, 0, -11], elR: -16, hipL: [0, 0, 3], hipR: [0, 0, -3] }, f, 0.8), t: tt(f), position: [0, 0, -0.3], rotationY: 0, ...e(f, [[0, "smirk"], [W.little + 12, "panic"]]) };
    const B: V3 = [-0.14 * k, 1.1 * k, -0.3 + 0.4 * k];
    const bh = pinch({ side: -1, center: B, up: [0.95, 0.3, 0], face: [0, 0, 1], size: [0.12, 0.12, 0.03], along: -0.048, roll: 1, k: 1.2 * (0.45 + 0.55 * k), pole: [-0.9, -0.2, -0.2] });
    return (<>
      <LivingSet />
      <P s={s} a={a} hands={[bh]} seed={8} />
      <BigSweater s={s} a={{ ...a, reachR: { hand: [(bh.wrist[0]) / k, bh.wrist[1] / k, (bh.wrist[2] + 0.3) / k], pole: [-0.9, -0.2, -0.2], rot: [0, 0, 0] } }} over={over} />
      <RewButton matrix={mtx(B, [-0.05, 0, 0], 1.3)} press={1} ring={1} glow={1.3} />
    </>);
  });

export const homeShots = [s5, s6, s7, s9];
void CUT; void toW; void mixPose; void v3;
