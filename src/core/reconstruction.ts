import type { Building, Villager, World } from "./types";
import { homeHabitabilityThreshold, homeIsUnsafe } from "./shelter";
import { walkable } from "./navigation";

export function reconstructionSiteIsSafe(w: World, b: Building) {
  return (
    w.pressure < 20 &&
    !w.disasters?.some(
      (e) =>
        e.life > 0 &&
        (e.kind === "quake" ||
          ((e.kind === "fire" || e.kind === "monster") &&
            Math.hypot(e.x - b.x, e.y - b.y) < 4)),
    )
  );
}

export function canRebuild(w: World, v: Villager, b: Building) {
  return (
    !v.dead &&
    !v.visit &&
    !(v.hitAt !== undefined && w.tick - v.hitAt >= 0 && w.tick - v.hitAt < 4) &&
    v.health >= 55 &&
    v.energy >= 30 &&
    v.hunger < 50 &&
    v.thirst < 45 &&
    w.food > 30 &&
    w.water > 30 &&
    b.condition < 85 &&
    b.type !== "farm" &&
    reconstructionSiteIsSafe(w, b) &&
    !w.disasters?.some(
      (e) => e.life > 0 && e.kind === "fight" && e.people.includes(v.id),
    )
  );
}

/** Only actual households count; abandoned ruins do not displace anyone. */
export function displacedResidents(w: World, b: Building) {
  if (b.type !== "home" || b.condition > homeHabitabilityThreshold) return 0;
  return w.villagers.filter(
    (resident) => !resident.dead && resident.home === b.id,
  ).length;
}

/** Keep repairs close to the building and leave space for normal traffic. */
export function reconstructionJob(w: World, v: Villager) {
  const candidates = w.buildings
    .filter(
      (b) =>
        b.condition < 70 &&
        canRebuild(w, v, b) &&
        !w.villagers.some(
          (other) =>
            !other.dead &&
            other.id !== v.id &&
            other.repairTarget === b.id &&
            other.action.startsWith("Reconstruit"),
        ),
    )
    .map((b) => ({ b, displaced: displacedResidents(w, b) }));
  // The well supplies every household; then rehouse as many people as possible.
  candidates.sort((left, right) => {
    const { b: first, displaced: firstDisplaced } = left;
    const { b: second, displaced: secondDisplaced } = right;
    return (
      Number(second.type === "well") - Number(first.type === "well") ||
      secondDisplaced - firstDisplaced ||
      first.condition - second.condition ||
      first.id - second.id
    );
  });
  for (const { b } of candidates) {
    const stops: [number, number][] = [
      [b.x + 0.5, b.y + 2.5],
      [b.x + 2.5, b.y + 0.5],
      [b.x - 0.5, b.y + 0.5],
      [b.x + 0.5, b.y - 0.5],
    ];
    const target = stops.find(
      ([x, y]) =>
        walkable(w, Math.floor(x), Math.floor(y)) &&
        !w.villagers.some(
          (other) =>
            !other.dead &&
            !other.visit &&
            other.id !== v.id &&
            (Math.hypot(x - other.x, y - other.y) < 0.8 ||
              Math.hypot(x - other.target[0], y - other.target[1]) < 0.8),
        ),
    );
    if (target) return { b, target };
  }
}

export function activeRepairAt(w: World, v: Villager) {
  const b = w.buildings[v.repairTarget ?? -1];
  if (
    !b ||
    !v.action.startsWith("Reconstruit") ||
    !canRebuild(w, v, b) ||
    v.route.length ||
    Math.hypot(v.x - v.target[0], v.y - v.target[1]) >= 0.3 ||
    Math.hypot(v.x - b.x, v.y - b.y) > 3
  )
    return;
  return b;
}

export function repairAtDestination(w: World, v: Villager) {
  const b = activeRepairAt(w, v);
  if (!b) return;
  const before = b.condition;
  b.condition = Math.min(85, before + 0.18);
  v.energy = Math.max(0, v.energy - 0.12);
  if (
    b.type === "home" &&
    before <= homeHabitabilityThreshold &&
    !homeIsUnsafe(w, b)
  ) {
    return { building: b, habitableAgain: true };
  }
  if (
    [homeHabitabilityThreshold, 40, 70].some(
      (threshold) => before <= threshold && b.condition > threshold,
    )
  )
    return { building: b, habitableAgain: false };
}
