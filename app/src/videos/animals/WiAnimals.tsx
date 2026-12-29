// What If 18 "Talk to Animals": the whole video.
import { makeAnimals } from "./makeAnimals";
import { shots_street } from "./shots_street";
import { shots_jewel } from "./shots_jewel";
import { shots_park } from "./shots_park";
import { shots_cat } from "./shots_cat";
import { shots_end } from "./shots_end";
export { WI_ANIMALS_FRAMES } from "./makeAnimals";
export const WiAnimals = makeAnimals([...shots_street(), ...shots_jewel(), ...shots_park(), ...shots_cat(), ...shots_end()]);
