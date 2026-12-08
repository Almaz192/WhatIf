// Shots -> pictures. A video is a table of shots (frames, camera keys, look, DOF, scene content); <Shots> renders the
// shot of the current frame in one 1080x1920 ThreeCanvas and, only during a crossfade, stacks the next shot's canvas
// on top (template Bridge.tsx approach: two WebGL canvases for the fade frames only).
// Stills at --scale 0.5 can force a half-size buffer with inputProps `{ post: { dpr: 0.5 } }` (R3F clamps dpr >= 1).
// Anti-flicker (antiflicker.ts): while rendering, the canvas draws at ssaaFactor() (2) x that resolution and is
// box-filtered down by the browser; the renderer uses a logarithmic depth buffer (no z-fighting at any distance).
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { applyCamera, cameraAt, CamKey, CamState, Kick, NumFn, V3Fn } from "./camera";
import { StageCtx, StageInfo } from "./context";
import { Post, GradeArg } from "./post";
import type { InkOptions } from "./ink";
import type { LookName } from "./looks";
import { useFonts } from "./fonts";
import { installAntiFlicker, ssaaFactor } from "./antiflicker";

export type Dof = {
  blur: NumFn;                 // cInf px at 1080x1920: CU 12-16, MS 10-12, wide 0
  focus?: V3Fn | NumFn;        // world point to keep sharp, or a distance in m (default: the camera's look point)
};
export type ShotCtx = { f: number; lf: number; cam: CamState; shot: Shot };
export type Shot = {
  id: string;
  from: number; to: number;    // frames [from, to)
  cam: CamKey[];               // camera.ts keys (absolute frames)
  kicks?: Kick[];              // [frame, strength]
  look?: LookName;             // grade + card light + rig preset (default "day")
  grade?: GradeArg | ((f: number) => GradeArg);  // overrides the look's grade
  dof?: Dof;
  bloom?: NumFn;               // default 0.5
  ink?: boolean | InkOptions;  // world outlines (default on)
  xfade?: number;              // crossfade INTO this shot over this many frames (the previous shot keeps rendering)
  fov?: number;                // default camera fov when keys omit it
  scene: (c: ShotCtx) => React.ReactNode;   // world content: location, rig, cast, labels (inside the canvas)
  overlay?: (c: ShotCtx) => React.ReactNode; // DOM on top of this shot (captions, cards)
};

const num = (v: NumFn | undefined, f: number, d: number) => (v === undefined ? d : typeof v === "function" ? v(f) : v);
const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const _fwd = new THREE.Vector3(), _p = new THREE.Vector3();

/** shot layers at frame f: the base shot, plus the incoming one with its alpha during a crossfade */
export function layersAt(shots: Shot[], f: number): { shot: Shot; alpha: number }[] {
  const i = shots.findIndex((s) => f >= s.from && f < s.to);
  if (i < 0) return f < (shots[0]?.from ?? 0) ? [] : [{ shot: shots[shots.length - 1], alpha: 1 }];
  const s = shots[i];
  if (i > 0 && s.xfade && f < s.from + s.xfade) return [{ shot: shots[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.from + 1) / (s.xfade + 1) }];
  return [{ shot: s, alpha: 1 }];
}

/** everything inside one canvas for one shot at the current frame */
const ShotScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const f = useCurrentFrame();
  const { camera, gl } = useThree();
  installAntiFlicker(gl);   // log depth for hand-written shaders + max anisotropy (antiflicker.ts), before the first gl.render
  const cam = cameraAt(shot.cam, f, shot.kicks);
  const cam0 = cameraAt(shot.cam, shot.from);
  if (shot.fov && !shot.cam.some((k) => k.fov !== undefined)) { cam.fov = shot.fov; cam0.fov = shot.fov; }
  const pc = camera as THREE.PerspectiveCamera;
  applyCamera(pc, cam);
  const info: StageInfo = { f, lf: f - shot.from, cam, cam0, pxH: gl.domElement.height || 1920, look: shot.look ?? "day", shotId: shot.id };
  // focus distance along the view axis
  pc.getWorldDirection(_fwd);
  const fo = shot.dof?.focus, fv = typeof fo === "function" ? fo(f) : fo;
  const focus = typeof fv === "number" ? fv : _p.set(...(fv ?? cam.look)).sub(pc.position).dot(_fwd);
  const grade = typeof shot.grade === "function" ? shot.grade(f) : shot.grade ?? info.look;
  const ctx: ShotCtx = { f, lf: info.lf, cam, shot };
  return (
    <StageCtx.Provider value={info}>
      {shot.scene(ctx)}
      <Post focusDist={focus} blur={num(shot.dof?.blur, f, 0)} grade={grade} bloom={num(shot.bloom, f, 0.5)} ink={shot.ink ?? true} />
    </StageCtx.Provider>
  );
};

/** one shot in its own ThreeCanvas (opacity for crossfades) */
export const Stage: React.FC<{ shot: Shot; alpha?: number }> = ({ shot, alpha = 1 }) => {
  const base = dprOverride() ?? (typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
  const dpr = Math.max(base, 0.25) * ssaaFactor();
  return (
    <AbsoluteFill style={{ opacity: alpha }}>
      <ThreeCanvas width={1080} height={1920} dpr={dpr} shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0, logarithmicDepthBuffer: true }}
        camera={{ fov: shot.fov ?? 40, near: 0.1, far: 1000 }}>
        <ShotScene key={shot.id} shot={shot} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** the whole video: shots in order, crossfades, per-shot overlays, plus an optional global overlay */
export const Shots: React.FC<{ shots: Shot[]; background?: string; overlay?: (f: number) => React.ReactNode }> = ({ shots, background = "#000", overlay }) => {
  const f = useCurrentFrame();
  const fonts = useFonts();
  if (!fonts) return null;
  const layers = layersAt(shots, f);
  return (
    <AbsoluteFill style={{ background }}>
      {layers.map((l, i) => <Stage key={i ? "over" : "base"} shot={l.shot} alpha={l.alpha} />)}
      {layers.map((l) => {
        if (!l.shot.overlay) return null;
        const cam = cameraAt(l.shot.cam, f, l.shot.kicks);
        return <AbsoluteFill key={`ov-${l.shot.id}`} style={{ opacity: l.alpha }}>{l.shot.overlay({ f, lf: f - l.shot.from, cam, shot: l.shot })}</AbsoluteFill>;
      })}
      {overlay ? overlay(f) : null}
    </AbsoluteFill>
  );
};
