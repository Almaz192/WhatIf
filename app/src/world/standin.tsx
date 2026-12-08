// Hero stand-in (the cast in src/cast replaces it): a 1.75 AU capsule person on the normal (inked) layer, so tests can
// check that the hero gets outlines while the world (NOINK) does not. `scale` = hero scale k (shrink).
import React, { useMemo } from "react";
import { heatMaterial } from "./thermal";
import type { V3 } from "./util";

/** `heat`: thermal view (the hero glows; thermal.tsx heatMaterial / applyHeat do the same for the real cast) */
export const HeroStandIn: React.FC<{ at: V3; yaw?: number; scale?: number; color?: string; heat?: boolean }> = ({ at, yaw = 0, scale = 1, color = "#e2b13c", heat }) => {
  const hm = useMemo(() => heatMaterial(), []);
  const m = (c: string, r: number) => (heat ? <primitive object={hm} attach="material" /> : <meshStandardMaterial color={c} roughness={r} />);
  return (
    <group position={at} rotation={[0, yaw, 0]} scale={scale}>
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow><capsuleGeometry args={[0.24, 0.84, 6, 16]} />{m("#3d5a8a", 0.85)}</mesh>
      <mesh position={[0, 1.52, 0]} castShadow receiveShadow><sphereGeometry args={[0.19, 24, 16]} />{m(color, 0.7)}</mesh>
      <mesh position={[0, 1.27, 0.2]} castShadow><boxGeometry args={[0.34, 0.42, 0.16]} />{m("#8a5a3a", 0.9)}</mesh>
    </group>
  );
};
