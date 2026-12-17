// What If 10 "Faked Death" (agent B): a hand holding the cheap phone (HandC, the one hand for close-ups) with a dark sleeve: the palm behind the phone's
// lower half, the fingers wrapped round its left edge, the thumb free to tap (`thumb` = its tip target in PHONE space, or null = resting on the right
// edge). The hand follows the phone's matrix, so the phone is placed by the shot and the hand rides with it.
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { HandC, handPose, HandPose } from "../usb/handC";
import { TextPhone, TextPhoneProps, PH } from "./textPhoneB";
import type { V3 } from "./kitB";

/** where the wrist sits in phone space (right hand: fingers go to -x, the palm faces +z, the thumb side is +y) */
export const WRIST: V3 = [0.052, -0.07, -0.02];
const HAND_TO_PHONE = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)).setPosition(...WRIST);
const toHand = (p: V3): V3 => [-(p[0] - WRIST[0]), p[2] - WRIST[2], p[1] - WRIST[1]];
const sleeveGeo = () => new THREE.CylinderGeometry(0.046, 0.05, 0.4, 20, 1, true).rotateZ(Math.PI / 2).translate(-0.215, 0, 0);

export const CopHand: React.FC<TextPhoneProps & { phone: THREE.Matrix4; skin: string; sleeve?: string; thumb?: V3 | null; curl?: number }> = ({ phone, skin, sleeve = "#1d1f24", thumb = null, curl = 1, ...tp }) => {
  const pose: HandPose = useMemo(() => {
    const t = thumb ? toHand(thumb) : toHand([0.034, -0.01, 0.0125]);
    const c = curl;
    return handPose({ index: [3, 38 * c, 46 * c], middle: [0, 42 * c, 50 * c], ring: [-3, 46 * c, 52 * c], pinky: [-7, 50 * c, 54 * c], thumb: t });
  }, [thumb && thumb.join(","), curl]); // eslint-disable-line react-hooks/exhaustive-deps
  const handM = useMemo(() => phone.clone().multiply(HAND_TO_PHONE), [phone]);
  const sg = useMemo(sleeveGeo, []);
  const sm = useMemo(() => new THREE.MeshStandardMaterial({ color: sleeve, roughness: 0.85, side: THREE.DoubleSide }), [sleeve]);
  return (
    <>
      <TextPhone matrix={phone} {...tp} />
      <HandC matrix={handM} pose={pose} skin={skin} side={-1} gain={0.95} tint={0.4} res={0.0014} />
      <group matrixAutoUpdate={false} matrix={handM}><mesh geometry={sg} material={sm} layers={NOINK} castShadow /></group>
    </>
  );
};
export { PH };
