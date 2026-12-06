import { describe, expect, it } from "vitest";
import { createWorld } from "./core/engine";
import { starterScreenBounds, storyCue } from "./story-scene";
import { WorldRenderer } from "./world";

function activeCue(phase: 0 | 1) {
  const w = createWorld(0);
  w.stories = {
    nextAt: 0, finished: [],
    active: { id: "lost-starter", phase, due: 300, person: 0 },
  };
  return storyCue(w)!;
}

describe("the active bakery jar", () => {
  it("follows the jar's position in both phases and leaves the bread outside at close zoom", () => {
    const center: [number, number] = [120, 80];
    expect(starterScreenBounds(activeCue(0), center, 2)).toMatchObject({
      left: 102, right: 138, top: 36, bottom: 84,
    });
    expect(starterScreenBounds(activeCue(1), center, 2)).toMatchObject({
      left: 90, right: 126, top: 36, bottom: 84,
    });
    expect(starterScreenBounds(activeCue(0), center, 0.3)).toEqual({
      left: 110, right: 130, top: 67, bottom: 87,
    });
    expect(starterScreenBounds({ ...activeCue(0), id: "seed-cache" }, center, 2))
      .toBeUndefined();
  });

  it("ranks the jar ahead of the bakery, but behind a resident", () => {
    const r = Object.create(WorldRenderer.prototype) as WorldRenderer;
    r.scale = 1;
    r.hits = [
      { kind: "building", id: 2, x: 120, y: 80 },
      { kind: "starter", x: 120, y: 80, bounds: starterScreenBounds(activeCue(1), [120, 80], 1) },
    ];
    expect(r.hit(114, 70)?.kind).toBe("starter");
    expect(r.hit(132, 70)?.kind).toBe("building");
    r.hits.push({ kind: "person", id: 1, x: 114, y: 70 });
    expect(r.hit(114, 70)?.kind).toBe("person");
  });
});
