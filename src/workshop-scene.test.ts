import { expect, it } from "vitest";
import { createWorld, step } from "./core/engine";
import { workshopBench } from "./workshop-scene";

function shift() {
  const w = createWorld(0);
  const site = w.buildings[14];
  const worker = w.villagers[5];
  Object.assign(worker, {
    x: site.x + 0.5,
    y: site.y + 2.5,
    target: [site.x + 0.5, site.y + 2.5],
    route: [],
    action: "Aide à l’atelier",
  });
  return { w, site, worker };
}

it("sets the outdoor bench beside the workshop only once the worker arrives", () => {
  const { w, site, worker } = shift();
  worker.route = [worker.target];
  expect(workshopBench(w)).toBeNull();
  worker.route = [];
  w.settings.reducedMotion = true;
  expect(workshopBench(w)).toEqual([site.x + 1.65, site.y + 2.45]);
  worker.action = "Répare les toitures";
  expect(workshopBench(w)).toBeNull();
});

it("does not show a bench for absent, injured or dead workers or at a ruined workshop", () => {
  const { w, site, worker } = shift();
  worker.x += 8;
  worker.target = [worker.x, worker.y];
  expect(workshopBench(w)).toBeNull();
  worker.x -= 8;
  worker.target = [worker.x, worker.y];
  worker.health = 20;
  expect(workshopBench(w)).toBeNull();
  worker.health = 95;
  worker.dead = true;
  expect(workshopBench(w)).toBeNull();
  worker.dead = false;
  site.condition = 15;
  expect(workshopBench(w)).toBeNull();
});

it("appears during ordinary simulation and clears when the shift changes", () => {
  const w = createWorld(0);
  let on = false;
  let ended = false;
  for (let i = 0; i < 864 && !ended; i++) {
    step(w);
    if (workshopBench(w)) on = true;
    else if (on) ended = true;
  }
  expect(on).toBe(true);
  expect(ended).toBe(true);
});
