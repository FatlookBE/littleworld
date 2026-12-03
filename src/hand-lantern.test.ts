import { expect, it } from "vitest";
import { createWorld } from "./core/engine";
import { handLanternPose, handLanternStrength } from "./hand-lantern";

it("lights gradually at dusk, stays on after dark, and is put away by day", () => {
  expect(handLanternStrength(48)).toBe(0);
  expect(handLanternStrength(120)).toBe(0);
  expect(handLanternStrength(148)).toBeGreaterThan(0);
  expect(handLanternStrength(148)).toBeLessThan(1);
  expect(handLanternStrength(180)).toBe(1);
  expect(handLanternStrength(286)).toBe(0);
});

it("follows the resident’s direction at a fixed hand position with reduced motion", () => {
  const w = createWorld(123456);
  const v = w.villagers[0];
  v.route = [[v.x + 1, v.y]];
  expect(handLanternPose(v, w, 0)?.x).toBeGreaterThan(0);
  expect(handLanternPose(v, w, 0)).not.toEqual(handLanternPose(v, w, 0.18));
  w.settings.reducedMotion = true;
  expect(handLanternPose(v, w, 0)).toEqual({ x: 12, y: -39 });
  v.route = [[v.x - 1, v.y]];
  expect(handLanternPose(v, w, 20)).toEqual({ x: -12, y: -39 });
});

it("does not give a lamp to stationary residents, sleepers, infants or fighters", () => {
  const w = createWorld(123456);
  const v = w.villagers[0];
  v.route = [];
  expect(handLanternPose(v, w, 2)).toBeNull();
  v.route = [[v.x + 1, v.y]];
  v.visit = { building: v.home, phase: "inside", since: 0, until: 20 };
  expect(handLanternPose(v, w, 2)).toBeNull();
  v.visit = undefined;
  w.disasters = [{ kind: "fight", x: v.x, y: v.y, life: 3, people: [v.id] }];
  expect(handLanternPose(v, w, 2)).toBeNull();
  w.disasters = [];
  v.bornAt = 0;
  v.age = 1;
  expect(handLanternPose(v, w, 2)).toBeNull();
  v.age = 22;
  v.dead = true;
  expect(handLanternPose(v, w, 2)).toBeNull();
});
