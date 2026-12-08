// What If 03 "Last Human": the abandoned vehicles at the main crossroad (city.tsx ABANDONED), drawn with agent D's
// <Car> (cars.tsx). Shared by the view from his window (s1, agent A) and the crossroad (s2, agent B). Owner: agent B.
import React from "react";
import { Car } from "./cars";
import { ABANDONED } from "./city";

export type AbandonedCarsProps = { dust?: number; leaves?: number; flat?: number; lod?: 0 | 1; shadows?: boolean; hazard?: number };
/** all the abandoned cars and the bus of the crossroad (heading in degrees, see ABANDONED) */
export const AbandonedCars: React.FC<AbandonedCarsProps> = ({ dust = 0, leaves = 0, flat = 0, lod = 1, shadows = true, hazard = 0 }) => (
  <>
    {ABANDONED.map((c, i) => (
      <Car key={i} kind={c.kind} color={c.color} position={c.pos} yaw={(c.heading * Math.PI) / 180} door={c.door ?? 0}
        dust={dust} leaves={leaves} flat={flat} lod={lod} shadows={shadows} hazard={hazard} seed={i + 1} />
    ))}
  </>
);
