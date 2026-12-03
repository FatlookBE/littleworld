import { loopFrame } from "./animation";
import { recentHarvest } from "./core/harvest";
import type { World } from "./core/types";
import type { villageHens } from "./hens";

type Flock = ReturnType<typeof villageHens>;

/** Two of the usual hens investigate a newly cleared row, then disperse. */
export function hensAtHarvest(
  w: World,
  flock: Flock,
  time: number,
  interpolation: number,
): Flock {
  if (
    w.disasters?.some(
      (e) => e.life > 0 && (e.kind === "blight" || e.kind === "quake"),
    )
  )
    return flock;
  let latest: ReturnType<typeof recentHarvest>;
  for (const resident of w.villagers) {
    const crop = recentHarvest(w, resident);
    if (crop && (!latest || crop.at > latest.at)) latest = crop;
  }
  if (!latest) return flock;
  const age = w.tick - latest.at + interpolation;
  // The birds arrive at different times and leave before the harvest basket.
  const reduced = w.settings.reducedMotion;
  const [x, y] = latest.stop;
  return flock.map((hen, i) => {
    if (i > 1) return hen;
    const elapsed = age - i;
    const progress = reduced
      ? 1
      : Math.max(0, Math.min(1, elapsed / 3, (11 - elapsed) / 3));
    if (!progress) return hen;
    const tx = x + (i ? 1.5 : -1.5);
    const ty = y + (i ? 0.4 : -0.15);
    const toward = tx - hen.x < ty - hen.y;
    return {
      ...hen,
      x: hen.x + progress * (tx - hen.x),
      y: hen.y + progress * (ty - hen.y),
      mirror: elapsed < 8 ? toward : !toward,
      frame: reduced
        ? 4
        : progress === 1
          ? 4 + loopFrame(time, 4, 6, i)
          : loopFrame(time, 4, 12, i),
    };
  });
}
