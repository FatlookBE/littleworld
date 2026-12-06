import type { Disaster } from "./core/apocalypse";
import { drawPaintedProp } from "./painted-props";

/** Set donated water beside the fire, not on the burning roof. */
export function fireWaterDelivery(event: Disaster) {
  if (event.kind !== "fire" || event.life <= 0 || !event.waterAidTicks) return [];
  return [
    { x: event.x + 2.45, y: event.y + 2.25, size: 38 },
    { x: event.x + 2.9, y: event.y + 2.45, size: 32 },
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
