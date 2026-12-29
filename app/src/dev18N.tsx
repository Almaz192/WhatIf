// What If 18, agent N: test views of the dentist's room. bash scripts/an18Stills.sh N <out.jpg> 40 160 ...
//   0..119 plan 1 through the door , 120..239 plan 2 close, 240 the room from above, 241 the bag, 242 the dentist, 243 the chair from the side
import React from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import { Shots } from "./engine/Stage";
import type { Shot } from "./engine/Stage";
import { SceneReset } from "./videos/stoptime/WiStop";
import { Act, liveOn, Man, move, sh, STAND, V3 } from "./videos/saytrue/act";
import { HERO } from "./videos/animals/cast";
import { Scruff } from "./cast/animals/dog";
import { clockRun, DENT, DENT_CAM, Dentist18, DentistRoom, MailmanInChair } from "./world/animals/dentist";
const Two: React.FC<{ f: number }> = ({ f }) => { const a: Act = { pose: liveOn(STAND, f, 0.5), t: 100 + f / 30, position: DENT.HERO_AT, rotationY: 172, look: [0, 0], expr: "neutral" }; return <><Man s={HERO} a={a} /><Scruff position={DENT.DOG_AT} rotationY={186} t={f / 30} pose="sit" look={[0, 8]} mood="sure" /></>; };
const C = DENT_CAM, S0 = (id: string, a: number, b: number, c: typeof C.door, scene: (f: number) => React.ReactNode, blur = 0.6): Shot => sh(id, a, b, "bank", move(a, b, c.a, c.b, c.la, c.lb, c.fov), ({ f }) => <><SceneReset />{scene(f - a)}</>, { dof: { blur, focus: DENT.FACE } });
const still = (id: string, a: number, pos: V3, look: V3, fov: number): Shot => sh(id, a, a + 1, "bank", move(a, a + 1, pos, pos, look, look, fov), () => <><SceneReset /><DentistRoom f={40} day={1} size={3} /><MailmanInChair f={40} /><Dentist18 f={40} /></>);
const shots: Shot[] = [
  S0("door", 0, 120, C.door, (f) => <><DentistRoom f={f} {...clockRun(f, 30, 90)} size={3} /><MailmanInChair f={f} /><Dentist18 f={f} /><Two f={f} /></>),
  S0("face", 120, 240, C.face, (f) => <><DentistRoom f={f} {...clockRun(f, 20, 80)} /><MailmanInChair f={f} /><Dentist18 f={f} /></>),
  still("top", 240, [-0.4, 2.55, 1.0], [0.1, 0.7, -0.8], 70), still("bag", 241, [-0.45, 1.3, 0.1], [-0.6, 1.15, -1.2], 40), still("doc", 242, [0.3, 1.45, 0.3], [0.5, 1.25, -1.0], 44), still("side", 243, [-1.6, 1.1, -0.3], [0, 0.75, -0.6], 60),
];
const V: React.FC = () => <AbsoluteFill><Shots shots={shots} /></AbsoluteFill>;
registerRoot(() => <Composition id="V" component={V} durationInFrames={244} fps={30} width={1080} height={1920} />);
