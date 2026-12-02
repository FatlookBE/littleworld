import { expect, it } from "vitest";
import { createWorld } from "./core/engine";
import { wellBuckets } from "./well-scene";

function scene() {
  const w = createWorld(0);
  const well = w.buildings.find((b) => b.type === "well")!;
  const stop: [number, number] = [well.x + 0.5, well.y + 1.5];
  const [first, second, third] = w.villagers;
  for (const v of [first, second, third]) {
    Object.assign(v, {
      x: stop[0], y: stop[1], target: stop, route: [],
      action: "Attend son tour au puits",
    });
  }
  return { w, well, first, second, third, stop };
}

it("sets out up to two separate buckets for residents actually drawing water at the well", () => {
  const { w, well, second, third, stop } = scene();
  second.route = [stop];
  third.action = "Boit au point d’eau";
  expect(wellBuckets(w, well)).toEqual([
    { x: well.x + 1.43, y: well.y + 1.5, size: 33 },
  ]);
  second.route = [];
  third.action = "Attend son tour au puits";
  expect(wellBuckets(w, well)).toHaveLength(2);
  expect(wellBuckets(w, well)[1].x).toBeGreaterThan(wellBuckets(w, well)[0].x);
});

it("removes the cue when people move away or the water runs out, including in reduced motion", () => {
  const { w, well, first, second, third } = scene();
  w.settings.reducedMotion = true;
  expect(wellBuckets(w, well)).toHaveLength(2);
  for (const v of [first, second, third]) v.x -= 2;
  expect(wellBuckets(w, well)).toEqual([]);
  for (const v of [first, second, third]) v.x += 2;
  w.water = 1;
  expect(wellBuckets(w, well)).toEqual([]);
});

it("ignores interrupted residents and the same action string away from the well", () => {
  const { w, well, first, second, third } = scene();
  first.dead = true;
  second.health = 20;
  third.x += 3;
  third.target = [third.x, third.y];
  expect(wellBuckets(w, well)).toEqual([]);
});
