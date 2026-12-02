import { expect, it } from "vitest";
import { createWorld } from "./core/engine";
import { finishHarvest, harvestAction, harvestStop } from "./core/harvest";
import { hensAtHarvest } from "./hen-harvest";
import { foragingHens } from "./hens";

function field() {
  const w = createWorld(123456);
  w.tick = 50;
  w.food = 40;
  w.cropGrowth = [0, 0, 0, 0, 1, 0];
  const grower = w.villagers[0];
  grower.action = harvestAction;
  grower.actionAt = 30;
  grower.route = [];
  [grower.x, grower.y] = grower.target = harvestStop(4);
  return { w, grower, flock: foragingHens(0) };
}

it("sends two existing hens to peck a harvested row, then restores the normal flock", () => {
  const { w, grower, flock } = field();
  expect(hensAtHarvest(w, flock, 0, 0)).toBe(flock);
  expect(finishHarvest(w, grower)?.row).toBe(4);
  const at = w.tick;
  w.tick = at + 2;
  const moving = hensAtHarvest(w, flock, 0, 0);
  expect(moving[0].y).toBeGreaterThan(flock[0].y);
  expect(moving[0].frame).toBeLessThan(4);
  w.tick = at + 6;
  const pecking = hensAtHarvest(w, flock, 0, 0);
  expect(pecking[0]).toMatchObject({
    x: grower.x - 1.5,
    y: grower.y - 0.15,
    frame: 4,
  });
  expect(pecking[1]).toMatchObject({
    x: grower.x + 1.5,
    y: grower.y + 0.4,
    frame: 5,
  });
  expect(pecking[2]).toBe(flock[2]);
  expect(pecking[3]).toBe(flock[3]);
  w.tick = at + 10;
  expect(hensAtHarvest(w, flock, 0, 0)[0].y).toBeLessThan(pecking[0].y);
  w.tick = at + 12;
  expect(hensAtHarvest(w, flock, 0, 0)).toBe(flock);
});

it("uses a static pecking pose in reduced motion and skips quakes and blight", () => {
  const { w, grower, flock } = field();
  expect(finishHarvest(w, grower)).toBeDefined();
  w.settings.reducedMotion = true;
  expect(hensAtHarvest(w, flock, 52, 0)).toEqual(hensAtHarvest(w, flock, 0, 0));
  for (const kind of ["blight", "quake"] as const) {
    w.disasters = [{ kind, x: 14, y: 14, life: 3, people: [] }];
    expect(hensAtHarvest(w, flock, 0, 0)).toBe(flock);
  }
});
