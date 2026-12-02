import { localPlot } from "./core/local-environment";
import type { World } from "./core/types";

const clamp = (amount: number) =>
  Math.round(Math.max(0, Math.min(1, amount)) * 100) / 100;

/** Recolour the existing growth sprites without changing row maturity or yield. */
export function cropConditionFilter(
  w: Pick<World, "localEnvironment" | "moisture">,
  x: number,
  y: number,
) {
  const ash = clamp(((localPlot(w, x, y)?.scorch ?? 0) - 5) / 70);
  if (ash)
    return `grayscale(${ash}) brightness(${(1 - 0.58 * ash).toFixed(2)})`;
  const dry = clamp((45 - w.moisture) / 35);
  if (dry)
    return `sepia(${dry}) saturate(${(1 - 0.2 * dry).toFixed(2)}) brightness(${(1 - 0.12 * dry).toFixed(2)})`;
}
