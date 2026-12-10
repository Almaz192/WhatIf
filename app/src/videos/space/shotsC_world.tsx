// Agent C's single door to agent A's space world (READY): backdrop, station exterior (+ outer hatch door), airlock interior,
// lab module, cast and cord. Everything shotsC*.tsx shows of A's kit comes through here.
export { SpaceBackdrop, SpaceSky, SpaceLights, SPACE_GRADE, SUN_DIR } from "../../world/space/backdrop";
export { Station, HATCH, RAIL, RAIL_TOP, railAt, WINDOW, WINCH_OUT } from "../../world/space/station";
export { Airlock, AirlockLights, WINCH, WINCH_BUTTON, LAMP, VENTS, PORTHOLE, INNER_WINDOW } from "../../world/space/airlock";
export { Module, ModuleLights, Headphones as LooseHeadphones, LAPTOP, FRIEND_SPOT } from "../../world/space/module";
export { AIR, LAB } from "../../world/space/layout";
export { HERO, FRIEND, FRIEND_NO_HP, HERO_SEED, FRIEND_SEED, SafetyCord } from "./cast";
export { HARNESS_LOCAL } from "../../cast/You";
