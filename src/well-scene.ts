import { indoors } from "./core/shelter";
import type { Building, World } from "./core/types";
import { residentAction } from "./resident-actions";

/** Two ground props are enough to distinguish a busy well without crowding the scene. */
export function wellBuckets(w: World, well: Building): { x: number; y: number; size: number }[] {
  if (well.type !== "well" || w.water <= 1) return [];
  let people = 0;
  for (const v of w.villagers) {
    if (
      v.action !== "Attend son tour au puits" ||
      indoors(v, w) ||
      Math.hypot(v.x - well.x - 0.5, v.y - well.y - 1.5) >= 1.1 ||
      residentAction(v, w) !== "drink"
    ) continue;
    if (++people === 2) break;
  }
  return [
    { x: well.x + 1.43, y: well.y + 1.5, size: 33 },
    { x: well.x + 1.91, y: well.y + 1.58, size: 28 },
  ].slice(0, people);
}
