import { daylight } from "./daylight";
import { needsHomeCare } from "./core/shelter";
import type { Villager, World } from "./core/types";

export function handLanternStrength(visualTick: number) {
  return Math.min(1, Math.max(0, (0.72 - daylight(visualTick)) / 0.72));
}

/** Local offsets from the same foot position and scale as the walking sprite. */
export function handLanternPose(v: Villager, w: World, time: number) {
  const next = v.route[0];
  if (
    !next ||
    v.dead ||
    needsHomeCare(v) ||
    (v.visit && v.visit.phase !== "approaching") ||
    w.disasters?.some(
      (event) => event.kind === "fight" && event.people.includes(v.id),
    )
  )
    return null;

  const side = next[0] - v.x < next[1] - v.y ? -1 : 1;
  const swing = w.settings.reducedMotion ? 0 : Math.sin(time * 9 + v.id);
  return { x: side * (12 + swing * 0.9), y: -39 + swing * 0.7 };
}
