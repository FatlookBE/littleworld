import { clinicConsultation } from "./core/clinic";
import type { World } from "./core/types";

/** The doorstep lamp signals a consultation in progress, not opening hours. */
export function clinicLamp(w: World): [number, number] | null {
  const site = w.buildings.find((b) => b.type === "clinic");
  if (!site || !clinicConsultation(w, site)) return null;
  return [site.x + 2.65, site.y + 2.55];
}
