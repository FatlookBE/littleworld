import { TICKS_PER_DAY } from "./daylight";
import { marketOffer } from "./core/market";
import type { Building, World } from "./core/types";

const displayTicks = TICKS_PER_DAY / 12; // Two village hours.

export function marketDelivery(w: World, hall: Building) {
  const tradedAt = w.marketTradedAt;
  if (
    tradedAt === undefined ||
    tradedAt > w.tick ||
    w.tick - tradedAt >= displayTicks
  )
    return;
  const offer = marketOffer(w, hall);
  if (!offer?.open || !offer.sold) return;

  // Stage the incoming goods beside the entrance, not on the stall that was cleared.
  return {
    prop: offer.gets === "food" ? ("loaves" as const) : ("bucket" as const),
    x: hall.x - 0.2,
    y: hall.y + 3.35,
  };
}
