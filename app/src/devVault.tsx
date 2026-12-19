// What If 11: private preview root. "Vault" = the shots at their real frames (props.cam replaces the camera), "VaultSet" = the empty set.
import React from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import { Shots, Shot } from "./engine/Stage";
import { VaultSet } from "./world/vault/vaultSet";
import { useThree } from "@react-three/fiber";
import { useSceneState } from "./engine/assets";
import { vaultShots } from "./videos/vault/shots";
import { WiVault, WI_VAULT_FRAMES } from "./videos/vault/WiVault";
const SceneReset: React.FC = () => { const scene = useThree((s) => s.scene); useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null })); return null; };
const P: React.FC<{ cam?: Cam }> = ({ cam }) => (
  <AbsoluteFill style={{ background: "#000" }}><Shots shots={vaultShots().map((s) => ({ ...s, ...(cam ? { dof: undefined, cam: [{ f: s.from, cut: true, pos: cam.pos, look: cam.look, fov: cam.fov ?? 40 }] } : {}), scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> }))} /></AbsoluteFill>
);
type Cam = { pos: [number, number, number]; look: [number, number, number]; fov?: number };
const SetOnly: React.FC<{ cam?: Cam }> = ({ cam }) => (
  <AbsoluteFill><Shots shots={[{ id: "set", from: 0, to: 100, look: "day", ink: false, bloom: 0.4, cam: [{ f: 0, pos: cam?.pos ?? [0, 1.5, 3.4], look: cam?.look ?? [0, 1.2, -5], fov: cam?.fov ?? 55 }], scene: ({ f }) => <VaultSet f={f} clock={60} /> } as Shot]} /></AbsoluteFill>
);
const Root: React.FC = () => <><Composition id="WiVault" component={WiVault} durationInFrames={WI_VAULT_FRAMES} fps={30} width={1080} height={1920} /><Composition id="Vault" component={P} durationInFrames={1480} fps={30} width={1080} height={1920} /><Composition id="VaultSet" component={SetOnly} durationInFrames={100} fps={30} width={1080} height={1920} /></>;
registerRoot(Root);
