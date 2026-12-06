import { expect, it } from "vitest";
import type { Disaster } from "./core/apocalypse";
import { createWorld, supportFireCrew } from "./core/engine";
import { restore } from "./core/persistence";
import { fireWaterDelivery } from "./fire-scene";

function nearbyFires() {
  const w = createWorld(0);
  const a = w.buildings[1];
  const b = w.buildings[2];
  const fire: Disaster = { kind: "fire", x: a.x, y: a.y, life: 220, people: [] };
  const other: Disaster = { kind: "fire", x: b.x, y: b.y, life: 230, people: [] };
  w.disasters = [fire, other];
  return { w, a, fire, other };
}

it("shows delivered water only at the fire the player supported", () => {
  const { w, a, fire, other } = nearbyFires();
  expect(fireWaterDelivery(fire)).toEqual([]);
  expect(fireWaterDelivery(other)).toEqual([]);

  w.water = 8;
  expect(supportFireCrew(w, a.id)).toBeNull();
  expect(fireWaterDelivery(fire)).toEqual([]);

  w.water = 50;
  w.settings.reducedMotion = true;
  expect(supportFireCrew(w, a.id)).not.toBeNull();
  const buckets = fireWaterDelivery(fire);
  expect(buckets).toHaveLength(2);
  expect(buckets.every((bucket) => bucket.x > a.x && bucket.y > a.y)).toBe(true);
  expect(fireWaterDelivery(other)).toEqual([]);
  expect(w.water).toBe(45);
  expect(fireWaterDelivery(restore(JSON.stringify(w)).disasters![0])).toEqual(buckets);
});

it("clears the delivery as soon as the fire is out", () => {
  const { w, a, fire } = nearbyFires();
  supportFireCrew(w, a.id);
  fire.life = 1;
  expect(fireWaterDelivery(fire)).toHaveLength(2);
  fire.life = 0;
  expect(fireWaterDelivery(fire)).toEqual([]);
  expect(fireWaterDelivery({ ...fire, kind: "fight", life: 15 })).toEqual([]);
});
