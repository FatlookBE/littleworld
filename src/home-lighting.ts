import { homeIsUnsafe, needsHomeCare } from "./core/shelter";
import type { Building, World } from "./core/types";

/** A healthy house can be dark: its residents may still be outside. */
export function hasHomeLight(w: World, home: Building) {
  return (
    home.type === "home" &&
    !homeIsUnsafe(w, home) &&
    w.villagers.some(
      (resident) =>
        !resident.dead &&
        (resident.visit
          ? resident.visit.building === home.id &&
            resident.visit.phase === "inside"
          : resident.home === home.id && needsHomeCare(resident)),
    )
  );
}
