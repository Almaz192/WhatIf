// What If 04 "Ten Million" (agent C): the plan of the small town's main street (metres, y up). The street runs along
// x (west -x .. east +x); the roadway z in [-5, 5] sits 0.15 m below the sidewalks (sidewalk top = y 0). The NORTH row of
// shops has its fronts on z = -9 facing +z (south, toward the sun); the SOUTH row has its fronts on z = +9 facing -z.
// The hero walks east (+x) along the north sidewalk at z = WALK_Z, past the BANK and on to the car SHOWROOM.
export type V3 = [number, number, number];

export const TOWN = {
  x0: -95, x1: 95,              // street extent (the fog swallows the ends)
  road: -0.15,                  // roadway top
  roadHalf: 5,                  // roadway z in [-5, 5]
  curb: 0.25,                   // curb stone width (z 5 .. 5.25)
  fzN: -9, fzS: 9,              // shop fronts
  park: 3.85,                   // parked-car centre line |z|
  lampZ: 5.65,                  // lamp posts / trees |z|
};
/** the hero's walking line on the north sidewalk */
export const WALK_Z = -7.1;

/** the bank (north row): a stone front with two tall windows and a central door, "BANK" on the frieze */
export const BANK = {
  x0: -19, x1: -5, cx: -12, H: 8.4, depth: 11, ceil: 6.0,
  winL: [-17.6, -14.4] as [number, number], winR: [-9.6, -6.4] as [number, number], winY: [0.9, 5.4] as [number, number],
  door: [-12.9, -11.1] as [number, number], doorH: 3.4,
  counterZ: -12.4, counterH: 1.05, counterD: 0.7,
  /** where the teller stands (behind the counter, facing the street) */
  teller: [-8.1, 0, -13.25] as V3,
};
/** the car showroom (north row): a glass front, the red coupe on a low turntable */
export const SHOWROOM = {
  x0: 3, x1: 19, H: 6.2, depth: 12, ceil: 4.9, glassY: [0.25, 4.6] as [number, number],
  car: [8.0, 0.12, -13.06] as V3, carYaw: -3.07,   // on the turntable behind the glass, nose toward the back wall (C6: front 3/4, then over its rear deck)
  dais: { c: [8.0, -13.06] as [number, number], r: 3.1, h: 0.12 },
};
