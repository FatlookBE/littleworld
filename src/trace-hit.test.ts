import { describe, expect, it } from "vitest";
import { traceScreenBounds } from "./story-scene";
import { WorldRenderer } from "./world";

function scene(person = false) {
  const renderer = Object.create(WorldRenderer.prototype) as WorldRenderer;
  renderer.scale = 1;
  renderer.hits = [
    {
      kind: "trace",
      id: "cistern",
      x: 120,
      y: 80,
      bounds: traceScreenBounds([120, 80], 1),
    },
    { kind: "building", id: 2, x: 135, y: 70 },
  ];
  if (person) renderer.hits.push({ kind: "person", id: 1, x: 120, y: 65 });
  return renderer;
}

describe("clicking village keepsakes", () => {
  it("finds the visible trace instead of a nearby building without stealing other clicks", () => {
    const renderer = scene();
    expect(renderer.hit(120, 70)).toMatchObject({
      kind: "trace",
      id: "cistern",
    });
    expect(renderer.hit(137, 70)).toMatchObject({ kind: "building", id: 2 });
    expect(renderer.hit(300, 280)).toBeUndefined();
  });

  it("still lets the player select a person standing over the trace", () => {
    expect(scene(true).hit(120, 70)).toMatchObject({ kind: "person", id: 1 });
  });

  it("keeps a small tap area around traces when zoomed out", () => {
    expect(traceScreenBounds([100, 100], 0.3)).toEqual({
      left: 90,
      right: 110,
      top: 87,
      bottom: 107,
    });
  });
});
