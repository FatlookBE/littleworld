import type { Disaster } from "./core/apocalypse";
import { drawPaintedProp } from "./painted-props";

/** Set donated water beside the fire, not on the burning roof. */
export function fireWaterDelivery(event: Disaster) {
  if (event.kind !== "fire" || event.life <= 0 || !event.waterAidTicks) return [];
  return [
    { x: event.x + 2.55, y: event.y + 3.8, size: 34 },
    { x: event.x + 3.25, y: event.y + 4, size: 30 },
  ];
}

export function drawFireWaterDelivery(
  c: CanvasRenderingContext2D,
  event: Disaster,
  project: (x: number, y: number) => [number, number],
  scale: number,
) {
  for (const { x, y, size } of fireWaterDelivery(event)) {
    const [px, py] = project(x, y);
    drawPaintedProp(c, "bucket", px, py, size * scale);
  }
}
