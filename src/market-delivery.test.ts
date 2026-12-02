import { expect, it } from "vitest";
import { createWorld, tradeAtMarket } from "./core/engine";
import { DAYS_PER_SEASON } from "./core/seasons";
import { TICKS_PER_DAY } from "./daylight";
import { marketDelivery } from "./market-delivery";

function village(tick = 36) {
  const w = createWorld(123456);
  w.tick = tick;
  w.food = 45;
  w.water = 42;
  const hall = w.buildings.find((b) => b.type === "market")!;
  return { w, hall };
}

it("stages the incoming bread at the hall only after a successful trade", () => {
  const { w, hall } = village();
  expect(marketDelivery(w, hall)).toBeUndefined();
  w.water = 11;
  expect(tradeAtMarket(w, hall.id)).toBeNull();
  expect(marketDelivery(w, hall)).toBeUndefined();
  w.water = 42;
  expect(tradeAtMarket(w, hall.id)).not.toBeNull();
  expect(marketDelivery(w, hall)).toEqual({
    prop: "loaves",
    x: hall.x - 0.2,
    y: hall.y + 3.35,
  });
  w.tick += 23;
  expect(marketDelivery(w, hall)?.prop).toBe("loaves");
  w.tick++;
  expect(marketDelivery(w, hall)).toBeUndefined();
  w.tick += TICKS_PER_DAY;
  expect(marketDelivery(w, hall)).toBeUndefined();
});

it("shows incoming water instead of bread when the seasonal offer changes", () => {
  const { w, hall } = village(TICKS_PER_DAY * DAYS_PER_SEASON + 36);
  expect(tradeAtMarket(w, hall.id)).not.toBeNull();
  expect(marketDelivery(w, hall)?.prop).toBe("bucket");
});

it("clears the delivery in danger and after closing time", () => {
  const { w, hall } = village(90);
  expect(tradeAtMarket(w, hall.id)).not.toBeNull();
  w.disasters = [{ kind: "fire", x: hall.x, y: hall.y, life: 3, people: [] }];
  expect(marketDelivery(w, hall)).toBeUndefined();
  w.disasters = [];
  expect(marketDelivery(w, hall)).toBeDefined();
  w.tick = 96;
  expect(marketDelivery(w, hall)).toBeUndefined();
});
