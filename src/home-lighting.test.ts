import { expect, it } from "vitest";
import { createWorld } from "./core/engine";
import { hasHomeLight } from "./home-lighting";

it("lights a house only once somebody is actually inside", () => {
  const w = createWorld(123456);
  const a = w.villagers[0];
  const home = w.buildings[a.home];
  expect(hasHomeLight(w, home)).toBe(false);
  a.visit = { building: home.id, phase: "approaching", since: 0, until: 9 };
  expect(hasHomeLight(w, home)).toBe(false);
  a.visit.phase = "entering";
  expect(hasHomeLight(w, home)).toBe(false);
  a.visit.phase = "inside";
  expect(hasHomeLight(w, home)).toBe(true);
  a.visit.phase = "exiting";
  expect(hasHomeLight(w, home)).toBe(false);
});

it("keeps the light on while another resident is at home", () => {
  const w = createWorld(123456);
  const [a, b] = w.villagers;
  const home = w.buildings[a.home];
  a.visit = { building: home.id, phase: "exiting", since: 0, until: 9 };
  b.visit = { ...a.visit, phase: "inside" };
  expect(hasHomeLight(w, home)).toBe(true);
  b.dead = true;
  expect(hasHomeLight(w, home)).toBe(false);
});

it("counts infants under home care, except if the house becomes unsafe", () => {
  const w = createWorld(123456);
  const child = w.villagers[0];
  const home = w.buildings[child.home];
  child.bornAt = 0;
  child.age = 1;
  expect(hasHomeLight(w, home)).toBe(true);
  w.disasters = [{ kind: "fire", x: home.x, y: home.y, life: 4, people: [] }];
  expect(hasHomeLight(w, home)).toBe(false);
  w.disasters = [];
  home.condition = 15;
  expect(hasHomeLight(w, home)).toBe(false);
});
