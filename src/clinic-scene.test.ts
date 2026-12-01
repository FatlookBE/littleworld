import { expect, it } from "vitest";
import { clinicLamp } from "./clinic-scene";
import { deliverClinicCare } from "./core/clinic";
import { createWorld } from "./core/engine";

function appointment() {
  const w = createWorld(0);
  w.tick = 72;
  w.water = 55;
  const site = w.buildings[12];
  const nurse = w.villagers[4];
  const patient = w.villagers[5];
  patient.health = 53;
  for (const [v, x, action] of [
    [patient, site.x - 0.5, "Attend des soins devant la clinique"],
    [nurse, site.x + 1.5, "Soigne ses voisins"],
  ] as const) {
    Object.assign(v, {
      x,
      y: site.y + 2.5,
      target: [x, site.y + 2.5],
      route: [],
      action,
      actionAt: 56,
    });
  }
  return { w, site, nurse, patient };
}

it("shows the doorstep sprite only once the patient and nurse are both present", () => {
  const { w, nurse, site } = appointment();
  nurse.route = [[nurse.x, nurse.y]];
  expect(clinicLamp(w)).toBeNull();
  nurse.route = [];
  expect(clinicLamp(w)).toEqual([site.x + 2.65, site.y + 2.55]);
});

it("keeps the lamp visible with reduced motion and removes it when care ends", () => {
  const { w, patient } = appointment();
  w.settings.reducedMotion = true;
  expect(clinicLamp(w)).not.toBeNull();
  expect(deliverClinicCare(w)?.patient).toBe(patient);
  expect(clinicLamp(w)).toBeNull();
});

it("removes the lamp when nearby danger interrupts a consultation", () => {
  const { w, site } = appointment();
  w.disasters = [{ kind: "fire", x: site.x, y: site.y, life: 15, people: [] }];
  expect(clinicLamp(w)).toBeNull();
});
