import { expect, it } from "vitest";
import { createWorld, step } from "./engine";
import { restore } from "./persistence";
import { reconstructionJob, repairAtDestination } from "./reconstruction";
import {
  ensureLocalEnvironment,
  updateLocalEnvironment,
} from "./local-environment";
import { updateNutrition } from "./nutrition";

it("sends residents to damaged buildings and records a completed repair stage", () => {
  const w = createWorld(0);
  const b = w.buildings[0];
  b.condition = 5;
  let sawRepair = false;
  for (let i = 0; i < 750 && b.condition <= 15; i++) {
    step(w);
    sawRepair ||= w.villagers.some((v) => v.repairTarget === b.id);
  }
  expect(sawRepair).toBe(true);
  expect(b.condition).toBeGreaterThan(15);
  expect(b.events.some((e) => e.text.includes("de nouveau habitable"))).toBe(
    true,
  );
  expect(restore(JSON.stringify(w)).buildings[b.id].condition).toBe(
    b.condition,
  );
});

it("reserves a repair for one resident and halts it during a fire", () => {
  const w = createWorld(0),
    [worker, neighbour] = w.villagers;
  const b = w.buildings[8];
  b.condition = 35;
  const job = reconstructionJob(w, worker)!;
  expect(job.b).toBe(b);
  worker.repairTarget = b.id;
  worker.action = `Reconstruit ${b.name}`;
  worker.target = job.target;
  [worker.x, worker.y] = job.target;
  worker.route = [];
  expect(reconstructionJob(w, neighbour)).toBeUndefined();
  w.disasters = [{ kind: "fire", x: b.x, y: b.y, life: 200, people: [] }];
  repairAtDestination(w, worker);
  expect(b.condition).toBe(35);
  w.disasters = [];
  repairAtDestination(w, worker);
  expect(b.condition).toBeGreaterThan(35);
});

it("lets drier outlying soil and underfed residents recover over time", () => {
  const w = createWorld(0);
  const soil = ensureLocalEnvironment(w).plots[35];
  w.water = w.moisture = 100;
  soil.health = 65;
  soil.scorch = 10;
  for (let i = 0; i < 600; i++) updateLocalEnvironment(w);
  expect(soil.health).toBeGreaterThan(70);
  expect(soil.scorch).toBeLessThan(10);
  const v = w.villagers[0];
  v.malnutrition = 65;
  v.hunger = 10;
  for (let i = 0; i < 300; i++) updateNutrition(v);
  expect(v.malnutrition).toBeCloseTo(47);
});

it("interrupts a reconstruction trip when fire breaks out and rejects work during combat", () => {
  const w = createWorld(0),
    [worker, neighbour] = w.villagers;
  const site = w.buildings[8];
  site.condition = 35;
  worker.repairTarget = site.id;
  worker.action = `Reconstruit ${site.name}`;
  worker.target = [site.x + 0.5, site.y + 2.5];
  worker.route = [worker.target];
  w.disasters = [{ kind: "fire", x: site.x, y: site.y, life: 200, people: [] }];
  step(w);
  expect(worker.repairTarget).toBeUndefined();
  expect(worker.action.startsWith("Reconstruit")).toBe(false);
  worker.repairTarget = site.id;
  worker.action = `Reconstruit ${site.name}`;
  [worker.x, worker.y] = worker.target = [site.x + 0.5, site.y + 2.5];
  worker.route = [];
  w.disasters = [
    {
      kind: "fight",
      x: worker.x,
      y: worker.y,
      life: 40,
      people: [worker.id, neighbour.id],
    },
  ];
  const condition = site.condition;
  repairAtDestination(w, worker);
  expect(site.condition).toBe(condition);
  w.disasters = [];
  worker.hitAt = w.tick;
  repairAtDestination(w, worker);
  expect(site.condition).toBe(condition);
});

it("gives hope only to the living occupants when active work reopens their home", () => {
  const w = createWorld(0);
  const house = w.buildings.find((b) => b.type === "home")!;
  const [resident, deceased] = w.villagers.filter((v) => v.home === house.id);
  const worker = w.villagers.find((v) => v.home !== house.id)!;
  deceased.dead = true;
  house.condition = 14.9;
  for (const v of w.villagers) {
    v.nextDecision = 1000;
    v.morale = 50;
  }
  worker.action = `Reconstruit ${house.name}`;
  worker.repairTarget = house.id;
  worker.route = [];
  [worker.x, worker.y] = worker.target = [house.x + 0.5, house.y + 2.5];
  step(w);
  step(w);
  expect(house.condition).toBeGreaterThan(15);
  expect(resident.morale).toBeCloseTo(56, 0);
  expect(worker.morale).toBeCloseTo(50, 0);
  expect(deceased.morale).toBe(50);
  expect(
    resident.memories.filter(({ text }) =>
      text.includes("de nouveau habitable"),
    ),
  ).toHaveLength(1);
  expect(
    deceased.memories.some(({ text }) => text.includes("de nouveau habitable")),
  ).toBe(false);
  expect(
    w.chronicle.filter(({ text }) => text.includes("de nouveau habitable")),
  ).toHaveLength(1);
  expect(house.events[0]).toBe(
    w.chronicle.find(({ text }) => text.includes("de nouveau habitable")),
  );
});

it("keeps a well's recovery a normal repair milestone", () => {
  const w = createWorld(0);
  const well = w.buildings.find((b) => b.type === "well")!;
  const worker = w.villagers[0];
  well.condition = 14.9;
  worker.action = `Reconstruit ${well.name}`;
  worker.repairTarget = well.id;
  worker.route = [];
  [worker.x, worker.y] = worker.target = [well.x + 0.5, well.y + 2.5];
  expect(repairAtDestination(w, worker)).toEqual({
    building: well,
    habitableAgain: false,
  });
});

function triageScenario() {
  const w = createWorld(0);
  const [home, empty] = w.buildings.filter((b) => b.type === "home");
  const well = w.buildings.find((b) => b.type === "well")!;
  const worker = w.villagers.find(
    (v) => v.home !== home.id && v.home !== empty.id,
  )!;
  // Uncrowded doors with other workers far from the repair stops.
  for (const v of w.villagers)
    Object.assign(v, { x: 25, y: 27, target: [25, 27], nextDecision: 1000 });
  for (const v of w.villagers.filter((v) => v.home === empty.id)) v.dead = true;
  home.condition = 14.5;
  empty.condition = 5;
  return { w, worker, home, empty, well };
}

it("rehouses a living household before repairing a more damaged empty ruin", () => {
  const { w, worker, home, empty } = triageScenario();
  expect(reconstructionJob(w, worker)?.b).toBe(home);
  expect(empty.events).toHaveLength(0);
  const job = reconstructionJob(w, worker)!;
  Object.assign(worker, {
    x: job.target[0],
    y: job.target[1],
    route: [],
    target: job.target,
    repairTarget: home.id,
    action: `Reconstruit ${home.name}`,
  });
  for (let i = 0; i < 10; i++) step(w);
  expect(home.condition).toBeGreaterThan(15);
  expect(
    home.events.some((event) => event.text.includes("de nouveau habitable")),
  ).toBe(true);
  expect(empty.events).toHaveLength(0);
});

it("keeps the well first and never sends anyone into a burning home", () => {
  const { w, worker, home, empty, well } = triageScenario();
  well.condition = 65;
  expect(reconstructionJob(w, worker)?.b).toBe(well);
  well.condition = 100;
  w.disasters = [{ kind: "fire", x: home.x, y: home.y, life: 15, people: [] }];
  expect(reconstructionJob(w, worker)?.b).not.toBe(home);
  w.disasters = [];
  for (const v of w.villagers.filter((v) => v.home === home.id)) v.dead = true;
  expect(reconstructionJob(w, worker)?.b).toBe(empty);
});

it("breaks ties between unsafe homes by the number of people without shelter", () => {
  const { w, worker, home, empty } = triageScenario();
  const larger = w.villagers.filter((v) => v.home === home.id);
  const displaced = w.villagers.find((v) => v.home === empty.id)!;
  displaced.dead = false;
  expect(larger.length).toBeGreaterThan(1);
  expect(reconstructionJob(w, worker)?.b).toBe(home);
  for (const v of larger.slice(1)) v.dead = true;
  expect(reconstructionJob(w, worker)?.b).toBe(empty);
});
