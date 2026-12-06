import { indoors } from "./core/shelter";
import type { World } from "./core/types";
import { residentAction } from "./resident-actions";

/** The bench is out only when a resident is actually working by the workshop. */
export function workshopBench(w: World): [number, number] | null {
  const site = w.buildings.find((b) => b.type === "workshop");
  if (!site || site.condition <= 15) return null;
  const working = w.villagers.some(
    (v) =>
      v.action === "Aide à l’atelier" &&
      !indoors(v, w) &&
      Math.hypot(v.x - site.x, v.y - (site.y + 2.5)) < 2 &&
      residentAction(v, w) === "work",
  );
  return working ? [site.x + 1.65, site.y + 2.45] : null;
}
