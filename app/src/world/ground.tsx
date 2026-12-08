// <Ground>: the yard ground mesh around a zone centre with the multi-scale macro material (macro.ts). One per shot.
// `sky` turns on the HDRI ground projection (far ground fades into the street photo below the horizon).
import React, { useMemo } from "react";
import * as THREE from "three";
import { loadHDR, useAsset } from "../engine/assets";
import { GROUND_TEX, groundMaterial, GroundKind, GroundUniforms } from "./macro";
import { STREET_HDRI } from "./lights";
import { groundGeo, GroundOpts, yardMap } from "./terrain";
import { useTex } from "./textures";
import { mesh, V3 } from "./util";

export type GroundProps = { kind: GroundKind; center: V3; sky?: { intensity: number; rot: number; far?: [number, number] } } & GroundOpts;
export const Ground: React.FC<GroundProps> = ({ kind, center, sky, ...o }) => {
  const tex = useTex(GROUND_TEX[kind]);
  const hdr = useAsset<THREE.Texture>(`hdr:${STREET_HDRI}`, () => loadHDR(STREET_HDRI));
  const geo = groundGeo(center, o);
  const obj = useMemo(() => (tex && hdr ? mesh(geo, groundMaterial(kind, tex, yardMap(), hdr)) : null), [tex, hdr, geo, kind]);
  if (obj) {
    const U = (obj.material as THREE.Material).userData.wi as GroundUniforms;
    U.uHdriI.value = sky ? sky.intensity : 0;
    U.uHdriRot.value = sky ? (sky.rot * Math.PI) / 180 : 0;
    if (sky?.far) U.uHdriFar.value.set(...sky.far);
  }
  return obj ? <primitive object={obj} dispose={null} /> : null;
};
