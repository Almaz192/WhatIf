// CC0 texture sets of the macro world (Poly Haven, see <ROOT>\WhatIf\assets\LICENSES.md), stored under
// public/assets/world/tex/<id>/{diff,nor,arm}.jpg. World shaders sample them in world / object space at several
// scales (macro.ts), so they are loaded as raw textures (repeat wrap, mipmaps, anisotropy) and shared by every
// material and canvas. useTex holds the render (delayRender, engine useAsset) until all files are in.
import * as THREE from "three";
import { assetUrl, useAsset } from "../engine/assets";

export const TEX = {
  concrete: "concrete_floor_02",   // sidewalk slab scale (stains), 2K
  granular: "granular_concrete",   // concrete at 10 cm
  pebbles: "clean_pebbles",        // grey grit: concrete / asphalt aggregate at macro
  asphalt: "asphalt_02",
  river: "dry_river_pebbles",      // rounded pebbles = sand / soil grains at macro (tinted per surface)
  sand: "playground_sand",
  dirt: "dirt_floor",
  soil: "forest_ground_05",
  trail: "rocky_trail_02",         // soil with grit, 3 cm scale
  lichen: "lichen_rock",           // the big stone
  boulder: "rock_boulder_dry",     // grit stones / grains
  leaves: "dry_decay_leaves",      // leaf litter under the lawn
  mossy: "mossy_rock",
  brick: "red_brick_03",           // v2: house fronts, garden walls
  slates: "roof_slates_02",        // v2: roofs
  bark: "bark_brown_02",           // v2: street trees
} as const;
export type TexName = keyof typeof TEX;
export type MapKind = "diff" | "nor" | "arm";
export type TexSet = Record<string, THREE.Texture>;   // keys "<name>.<map>", e.g. "concrete.diff"

const loader = new THREE.TextureLoader();
const files = new Map<string, Promise<THREE.Texture>>();
const loadFile = (name: TexName, map: MapKind) => {
  const key = `${name}.${map}`;
  let p = files.get(key);
  if (!p) {
    p = loader.loadAsync(assetUrl(`world/tex/${TEX[name]}/${map}.jpg`)).then((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = map === "diff" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    files.set(key, p);
  }
  return p;
};

/** the textures `want` (["concrete.diff", "granular.nor", ...]); null while loading (the render is held) */
export function useTex(want: string[]): TexSet | null {
  const key = `wi-tex:${[...want].sort().join(",")}`;
  return useAsset<TexSet>(key, async () => {
    const out: TexSet = {};
    await Promise.all(want.map(async (w) => { const [n, m] = w.split(".") as [TexName, MapKind]; out[w] = await loadFile(n, m); }));
    return out;
  });
}
