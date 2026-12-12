// What If 08 "Infinite Luck" (agent A): <Kid> = the hero or the friend (~15) as one component; the friend always wears
// his orange backpack. Re-exported by videos/luck/cast.ts (import it from there).
import React from "react";
import { You, YouProps, YouSpec } from "../../cast/You";
import { HERO, FRIEND, FRIEND_TEE, HERO_SEED, FRIEND_SEED } from "../../videos/luck/cast";
import { Backpack } from "./backpackA";

export type KidWho = "hero" | "friend" | "friendTee";
export const KID_SPECS = (): Record<KidWho, YouSpec> => ({ hero: HERO, friend: FRIEND, friendTee: FRIEND_TEE });
// lazy (cast.ts re-exports this file: no module-load-time use of its bindings)
const seedOf = (w: KidWho) => (w === "hero" ? HERO_SEED : FRIEND_SEED);
export type KidProps = Omit<YouProps, "seed"> & { who: KidWho; backpack?: boolean };
/** the placement props of a kid with the height applied and the spec filled in (youHand / youPoint / handMatrix / Backpack) */
export const kidPlaced = (who: KidWho, p: Omit<YouProps, "seed">): YouProps => {
  const s = p.spec ?? KID_SPECS()[who];
  return { ...p, spec: s, scale: (p.scale ?? 1) * (s.height ?? 1) };
};
export const Kid: React.FC<KidProps> = ({ who, backpack, ...p }) => {
  const placed = kidPlaced(who, p);
  const bag = backpack ?? who !== "hero";
  return (<>
    <You {...placed} seed={seedOf(who)} />
    {bag && <Backpack at={placed} layer={p.layer} shadows={p.shadows} />}
  </>);
};
