// SCALE CONVENTION (video 01 "What If You Were the Size of an Ant?")
// The whole world is built in ANT UNITS (AU): 1 AU = 1 metre as the shrunk hero sees it = 1/350 real metre (2.86 mm).
// So the shrunk hero is a normal 1.75 AU person (the cast builds him at 1.75 and never rescales him after the shrink),
// a sand grain (0.3 mm) is a 0.1 AU pebble, a 5 mm grit stone is a 1.75 AU boulder, a 6 mm crack is a 2 AU canyon,
// the antlion pit (5.7 cm) is 20 AU wide, a centipede (3 cm) is a 10 AU bus, a grown-up (1.75 m) is a 612 AU giant.
// Before / during the shrink the hero is drawn at scale k (350 -> 1, see paths.ts shrinkPath): at k = 350 he is a
// 612 AU tall normal-size person walking on 420 AU sidewalk slabs. The world never moves or rescales; only the hero
// and the camera offset scale, and the clip range follows k (near = 0.012 k), so there is no precision problem:
// all detail lives within ~1500 AU of the origin (float32 step there ~1e-4 AU).
// The yard map below is ONE coordinate frame for all zones: x = across the street (- road, + lawn), z = along the
// sidewalk (the hero walks toward -z at the start), y = up. Zone centres are where each long shot plays.
import type { V3 } from "./util";

export const ANT = 350;                       // shrink factor (real / ant scale)
export const HERO_H = 1.75;                   // hero height in AU (= 5 mm real)
/** real metres -> ant units */
export const au = (realMetres: number) => realMetres * ANT;
/** ant units -> real millimetres (for labels / checks) */
export const mm = (antUnits: number) => (antUnits / ANT) * 1000;

/** the yard: sidewalk (concrete slabs) between a curb + asphalt road (x < CURB_X) and a dirt strip, then a lawn */
export const YARD = {
  curbX: -250,        // outer top edge of the curb (the curb stone is part of the sidewalk, 52 AU = 15 cm wide)
  curbW: 52,
  roadY: -50,         // asphalt level (14 cm curb)
  edgeX: 380,         // inner edge of the sidewalk: the slabs end, dirt starts 2 cm lower
  dirtY: -7,
  lawnX: 860,         // lawn soil from here on (+ noise)
  soilY: -9,
  slabLen: 420,       // transverse joints every 1.2 m
  joint0: -36,        // z of the joint 36 AU ahead of the landing spot (the hero faces it after the shrink)
  jointW: 3.2,        // groove width / depth (tooled joint, 9 mm)
  jointD: 3.0,
  farCurbX: -2700,    // v2: the road is 7 m wide; the far curb + far sidewalk (x < farCurbX) are back at slab level
  farWalkX: -3400,    // far sidewalk ends, front gardens begin
};

/** v2 (2026-11-30): the real 3D street around the shrink (street3d.tsx), at true distances (AU = real m x 350).
 *  Houses face the street on both sides; the HDRI is only far sky now. */
export const STREET = {
  roadMid: (YARD.curbX + YARD.farCurbX) / 2,      // dashed centre line
  facadeX: 3600,                                    // house fronts on our side (+x), facing -x
  farFacadeX: -4450,                                // house fronts across the road, facing +x
  houseW: 2100,                                     // 6 m wide terraced houses, repeated along z
  houseZ0: -30000, houseZ1: 14000,
  cars: [{ x: -598, z: -423, yaw: Math.PI, color: "#4a6a8c" },   // rear wheel right behind SHRINK_SPOT
     { x: -598, z: -5600, yaw: Math.PI, color: "#8a2c26" }, { x: -2400, z: -2400, yaw: 0, color: "#d8d4c8" }],
  lamps: [{ x: -205, z: -2650, face: -1 }, { x: -2745, z: -9100, face: 1 }, { x: -205, z: -12600, face: -1 }],
  bins: [{ x: 300, z: -1950 }],
  trees: [{ x: 1500, z: -3300 }, { x: 1450, z: 2900 }, { x: -3900, z: -1200 }, { x: -3950, z: -7400 }],
};

/** v2: where the side-on shrink plays (next to the curb, a crack, a coin, a bottle cap, a leaf) */
export const SHRINK_SPOT: V3 = [-212, 0, 60];

/** v2: hiding pebble (2 x 1.7 cm) resting on two grains: a crawl-height gap (1.1 AU = 3 mm) underneath */
export const HIDE = {
  center: [602, YARD.dirtY, 196] as V3,
  size: [7.2, 2.6, 6.0] as V3,     // x, y (thickness), z
  yaw: -0.5,
  gap: 1.15,                        // clearance at the entrance (the hero crawls in on hands and knees)
};

/** v2: rain on the dirt strip (replaces the antlion pit in the video): puddle basins [x, z, radius, depth] */
export const RAIN = {
  center: [560, YARD.dirtY, -560] as V3,
  puddles: [[556, -548, 7, 0.75], [572, -574, 5, 0.6], [541, -579, 4, 0.5], [585, -540, 3.5, 0.45]] as [number, number, number, number][],
};

/** antlion pit: perfect cone (slope ~33 deg) in the dirt strip near the sidewalk edge */
export const CRATER = {
  center: [480, YARD.dirtY, -240] as V3,
  R: 10,              // rim radius (20 AU wide = 5.7 cm real)
  depth: 6.6,
  /** the spot at the very bottom where the jaws rise (y = pit floor) */
  get bottom(): V3 { return [this.center[0], this.center[1] - this.depth, this.center[2]]; },
};

/** big flat stone in the dirt strip (12 x 9 x 3 cm), raised on its front (-z) side: a dark gap underneath */
export const STONE = {
  center: [640, YARD.dirtY, 260] as V3,
  size: [42, 10, 31] as V3,  // x, y (thickness), z
  yaw: 0.35,          // rad
  gapH: 3.4,          // height of the gap at the front edge
  /** the dark gap: mouth centre (world) and the direction it opens to */
  get mouth(): V3 { return [this.center[0] - 5, this.center[1] + 1.0, this.center[2] - 15.5]; },
};

/** zone centres (where the hero is when each long shot plays); y is the ground there */
export const ZONES = {
  street: [0, 0, 0] as V3,                       // shrink landing spot on the sidewalk
  crater: [CRATER.center[0] - 14, YARD.dirtY, CRATER.center[2] + 8] as V3,   // hero on the dirt by the pit rim
  grass: [1060, YARD.soilY, -120] as V3,         // lawn: blades 25-80 AU tall
  dew: [1090, YARD.soilY, -175] as V3,           // the leaf with the big dew drop
  moss: [597, YARD.dirtY, 232] as V3,            // moss cushion by the stone (pass-through into shot 4)
  stone: [STONE.center[0] - 4, YARD.dirtY, STONE.center[2] - 34] as V3,     // in front of the stone's gap
  dusk: [610, YARD.dirtY, 190] as V3,            // the dirt by the hiding crack in front of the stone, looking +x into the sunset
  shrink: SHRINK_SPOT,                           // v2 side-on shrink by the curb
  rain: [552, YARD.dirtY, -560] as V3,           // v2 rain + puddles
  sunset: [812, YARD.dirtY, 420] as V3,          // v2 sunset: low side view on the dirt, the sun behind the lawn's giant blades (+x)
};
export type ZoneName = keyof typeof ZONES;
