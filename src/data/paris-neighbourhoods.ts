import type { Location } from "@/types";
import { community } from "@/config/community";

// Approximate resident-selected anchors, not civic boundary definitions. Coarse
// points are used directly; selecting one doesn't call the address service.
export const parisNeighbourhoods = [
  { name: "Downtown Paris", latitude: 43.194, longitude: -80.386 },
  { name: "North Paris", latitude: 43.205, longitude: -80.386 },
  { name: "South Paris", latitude: 43.182, longitude: -80.386 },
  { name: "East Paris", latitude: 43.195, longitude: -80.369 },
  { name: "West Paris", latitude: 43.191, longitude: -80.403 },
] as const;
export type ParisNeighbourhood = typeof parisNeighbourhoods[number];

export function neighbourhoodLocation(area: ParisNeighbourhood, options: {
  id: string; userId: string; primary: boolean;
}): Location {
  return {
    id: options.id,
    user_id: options.userId,
    community_id: community.id,
    label: area.name,
    address_line: area.name,
    postal_code: "",
    city: community.name,
    province: community.province,
    latitude: area.latitude,
    longitude: area.longitude,
    location_type: "other",
    is_primary: options.primary,
  };
}
