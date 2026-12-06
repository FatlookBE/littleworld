import { expect, it } from "vitest";
import { createWorld } from "./core/engine";
import type { NeighbourTalk } from "./core/neighbour-talk";
import { neighbourLean } from "./neighbour-gesture";

function pair() {
  const [first, second] = createWorld(0).villagers;
  first.x = second.x = 13;
  first.y = 16;
  second.y = 14.5;
  const talk: NeighbourTalk = { first: first.id, second: second.id, since: 48, subject: "memories" };
  return { talk, first, second };
}

it("alternates the lean towards the listener in screen space", () => {
  const { talk, first, second } = pair();
  expect(neighbourLean(talk, first, second, 51, false)).toBeCloseTo(Math.PI / 20);
  expect(neighbourLean(talk, second, first, 51, false)).toBe(0);
  expect(neighbourLean(talk, first, second, 57, false)).toBe(0);
  expect(neighbourLean(talk, second, first, 57, false)).toBeCloseTo(-Math.PI / 20);
});

it("returns to the original pose at turn boundaries and with reduced motion", () => {
  const { talk, first, second } = pair();
  for (const tick of [46, 48, 54, 60]) {
    expect(neighbourLean(talk, first, second, tick, false)).toBeCloseTo(0);
    expect(neighbourLean(talk, second, first, tick, false)).toBeCloseTo(0);
  }
  expect(neighbourLean(talk, first, second, 51, true)).toBe(0);
  expect(neighbourLean(talk, second, first, 57, true)).toBe(0);
});
