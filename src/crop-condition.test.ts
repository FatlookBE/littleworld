import { expect, it } from "vitest";
import { cropConditionFilter } from "./crop-condition";
import { createWorld } from "./core/engine";
import { ensureLocalEnvironment, localPlot } from "./core/local-environment";

it("keeps the normal crop sprites in moist ground and gradually yellows them in drought", () => {
  const w = createWorld(123456);
  expect(cropConditionFilter(w, 8, 24)).toBeUndefined();
  w.moisture = 45;
  expect(cropConditionFilter(w, 8, 24)).toBeUndefined();
  w.moisture = 27.5;
  expect(cropConditionFilter(w, 8, 24)).toBe(
    "sepia(0.5) saturate(0.90) brightness(0.94)",
  );
  w.moisture = 2;
  expect(cropConditionFilter(w, 8, 24)).toBe(
    "sepia(1) saturate(0.80) brightness(0.88)",
  );
  w.moisture = 55;
  expect(cropConditionFilter(w, 8, 24)).toBeUndefined();
});

it("blackens only the burnt part of the field and retains a trace after the fire", () => {
  const w = createWorld(123456);
  ensureLocalEnvironment(w);
  const burnt = localPlot(w, 8, 24)!;
  burnt.scorch = 75;
  expect(cropConditionFilter(w, 8, 24)).toBe("grayscale(1) brightness(0.42)");
  expect(cropConditionFilter(w, 11, 24)).toBeUndefined();
  burnt.scorch = 40;
  expect(cropConditionFilter(w, 8, 24)).toBe("grayscale(0.5) brightness(0.71)");
  burnt.scorch = 5;
  expect(cropConditionFilter(w, 8, 24)).toBeUndefined();
});
