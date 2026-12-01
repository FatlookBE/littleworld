import { expect, it, vi } from "vitest";
import { createWorld } from "./core/engine";
import { bridgeRows, riverCenter } from "./core/navigation";
import { drawStoryCue, drawStoryTrace, storyCue, storyLandmarks, storyTraces } from "./story-scene";

it("shows no clue before an arc or after it has finished", () => {
  const w = createWorld(0);
  expect(storyCue(w)).toBeNull();
  w.stories = { finished: ["lanterns"], nextAt: 1000 };
  expect(storyCue(w)).toBeNull();
});

it("locates the clues in the world, not at a moving character", () => {
  const w = createWorld(0);
  w.stories = {
    nextAt: 0,
    finished: [],
    active: { id: "cistern", phase: 1, due: 300, person: 0 },
  };
  const y = bridgeRows[1] + 0.5;
  expect(storyCue(w)).toEqual({
    id: "cistern",
    phase: 1,
    x: riverCenter(y),
    y,
    label: "Au pont",
  });
  w.stories.active!.id = "seed-cache";
  const hall = w.buildings.find((b) => b.type === "market")!;
  expect(storyCue(w)).toMatchObject({
    x: hall.x + 1,
    y: hall.y + 2.1,
    label: "À la Halle",
  });
});

it("draws a second lantern only when the next clue is revealed and restores canvas state", () => {
  const w = createWorld(0);
  w.stories = {
    nextAt: 0,
    finished: [],
    active: { id: "lanterns", phase: 0, due: 300, person: 0 },
  };
  const c = {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
  };
  const ctx = c as unknown as CanvasRenderingContext2D;
  drawStoryCue(ctx, storyCue(w)!, [30, 40], 1);
  expect(c.strokeRect).toHaveBeenCalledTimes(1);
  c.strokeRect.mockClear();
  w.stories.active!.phase = 1;
  drawStoryCue(ctx, storyCue(w)!, [30, 40], 1);
  expect(c.strokeRect).toHaveBeenCalledTimes(2);
  expect(c.save).toHaveBeenCalledTimes(2);
  expect(c.restore).toHaveBeenCalledTimes(2);
});

it("locates the starter at the bakery and only draws the dough after the clue", () => {
  const w = createWorld(0);
  const bakery = w.buildings.find((building) => building.type === "bakery")!;
  w.stories = {
    nextAt: 0, finished: [],
    active: { id: "lost-starter", phase: 0, due: 300, person: 0 },
  };
  expect(storyCue(w)).toMatchObject({
    label: "À la boulangerie", x: bakery.x + 0.65, y: bakery.y + 2.1,
  });
  const c = {
    save: vi.fn(), restore: vi.fn(), translate: vi.fn(), scale: vi.fn(),
    fillRect: vi.fn(), strokeRect: vi.fn(), beginPath: vi.fn(),
    ellipse: vi.fn(), fill: vi.fn(), stroke: vi.fn(),
  };
  const ctx = c as unknown as CanvasRenderingContext2D;
  drawStoryCue(ctx, storyCue(w)!, [30, 40], 1);
  expect(c.ellipse).not.toHaveBeenCalled();
  w.stories.active!.phase = 1;
  drawStoryCue(ctx, storyCue(w)!, [30, 40], 1);
  expect(c.ellipse).toHaveBeenCalledTimes(2);
});

it("leaves independent bridge traces without making a completed story active", () => {
  const w = createWorld(0);
  expect(storyTraces(w)).toEqual([]);
  w.stories = {
    nextAt: 90,
    finished: ["cistern", "lanterns"],
    traces: ["cistern", "lanterns"],
  };
  const [cistern, lanterns] = storyTraces(w);
  expect(cistern.id).toBe("cistern");
  expect(lanterns.id).toBe("lanterns");
  expect(cistern.x - lanterns.x).toBeCloseTo(4.6);
  for (const trace of [cistern, lanterns]) {
    expect(Math.abs(trace.x - riverCenter(trace.y))).toBeGreaterThan(1.6);
  }
  expect(storyCue(w)).toBeNull();
});

it("stages the carpenter clues by the workshop and keeps only a small trestle after repair", () => {
  const w = createWorld(0);
  const site = w.buildings.find((b) => b.type === "workshop")!;
  w.stories = {
    nextAt: 0,
    finished: [],
    active: { id: "carpenter-marks", phase: 0, due: 300, person: 0 },
  };
  const cue = storyCue(w)!;
  expect(cue).toMatchObject({ label: "À l’atelier", x: site.x + 2.1, y: site.y + 1 });
  const c = {
    save: vi.fn(), restore: vi.fn(), translate: vi.fn(), scale: vi.fn(),
    fillRect: vi.fn(), strokeRect: vi.fn(),
  };
  const ctx = c as unknown as CanvasRenderingContext2D;
  drawStoryCue(ctx, cue, [30, 40], 1);
  expect(c.strokeRect).toHaveBeenCalledTimes(1);
  c.strokeRect.mockClear();
  drawStoryCue(ctx, { ...cue, phase: 1 }, [30, 40], 1);
  expect(c.strokeRect).toHaveBeenCalledTimes(2);
  c.strokeRect.mockClear();
  w.stories = { nextAt: 400, finished: [cue.id], traces: [cue.id] };
  expect(storyCue(w)).toBeNull();
  const [trace] = storyTraces(w);
  const atlas = { draw: vi.fn() };
  drawStoryTrace(ctx, trace, [30, 40], 1, atlas);
  expect(atlas.draw).not.toHaveBeenCalled();
  expect(c.strokeRect).not.toHaveBeenCalled();
  expect(trace).toMatchObject({ id: cue.id, x: cue.x });
  expect(trace.y).toBeCloseTo(site.y + 2.8);
});

it("indexes only physical traces, most recent first, at their rendered positions", () => {
  const w = createWorld(0);
  w.stories = {
    nextAt: 90,
    finished: ["cistern", "seed-cache", "lanterns"],
    traces: ["cistern", "lanterns"],
    active: { id: "lost-starter", phase: 1, due: 300, person: 0 },
  };
  const [cistern, lanterns] = storyTraces(w);
  expect(storyLandmarks(w)).toMatchObject([
    { ...lanterns, name: "Le panneau des lanternes" },
    { ...cistern, name: "La plaque de la citerne" },
  ]);
  expect(w.stories.traces).toEqual(["cistern", "lanterns"]);
});

it("pairs each discovered trace with a distinct inscription, without spoiling active or failed stories", () => {
  const w = createWorld(0);
  const traces = ["cistern", "lanterns", "seed-cache", "lost-starter", "carpenter-marks"] as const;
  w.stories = { nextAt: 90, finished: [...traces], traces: [...traces] };
  const landmarks = storyLandmarks(w);
  expect(landmarks.map(({ id }) => id)).toEqual([...traces].reverse());
  expect(new Set(landmarks.map(({ inscription }) => inscription)).size).toBe(traces.length);
  expect(landmarks.every(({ inscription }) => inscription.length > 30)).toBe(true);
  w.stories = {
    nextAt: 90,
    finished: ["cistern"],
    active: { id: "lanterns", phase: 1, due: 300, person: 0 },
  };
  expect(storyLandmarks(w)).toEqual([]);
});

it("does not turn old saves with only completed story IDs into landmarks", () => {
  const w = createWorld(0);
  w.stories = { nextAt: 90, finished: ["cistern", "lanterns"] };
  expect(storyLandmarks(w)).toEqual([]);
});

it("draws each keepsake from its own atlas cell at the existing world anchor", () => {
  const w = createWorld(0);
  const ids = ["cistern", "lanterns", "seed-cache", "lost-starter"] as const;
  w.stories = { nextAt: 90, finished: [...ids], traces: [...ids] };
  const atlas = { draw: vi.fn() };
  const ctx = {} as CanvasRenderingContext2D;
  for (const [index, trace] of storyTraces(w).entries()) {
    drawStoryTrace(ctx, trace, [trace.x, trace.y], 2, atlas);
    expect(atlas.draw).toHaveBeenNthCalledWith(
      index + 1, ctx, index, trace.x, trace.y, 48,
    );
  }
});
