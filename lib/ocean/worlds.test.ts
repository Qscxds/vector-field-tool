/**
 * Round 18 (AG): the worlds. Ω = 2π / (hours · 3600): Mars 2π / 88642.44 = 7.088236e-5 rad/s, the Moon
 * 2π / 2360592 = 2.661699e-6 rad/s; the Earth keeps the simulator's 7.2921159e-5, one turn in 23.93447 h.
 */
import { describe, expect, it } from "vitest";
import { OMEGA_PER_SECOND } from "./physics";
import { windForSamePull, WORLD_ORDER, WORLDS } from "./worlds";

describe("the worlds", () => {
  it("turn at the fact sheets' rates, the Earth exactly as in the simulator", () => {
    expect(WORLD_ORDER).toEqual(["earth", "mars", "moon"]);
    expect(WORLDS.earth.omega).toBe(OMEGA_PER_SECOND);
    expect(WORLDS.earth.dayHours).toBeCloseTo(23.93447, 5);
    expect(WORLDS.mars.omega).toBeCloseTo(7.088236e-5, 11);
    expect(WORLDS.moon.omega).toBeCloseTo(2.661699e-6, 12);
    for (const id of WORLD_ORDER) expect(WORLDS[id].omega * WORLDS[id].dayHours * 3600).toBeCloseTo(2 * Math.PI, 12);
  });

  it("need a faster wind for the same pull in thinner air, and none will do without air", () => {
    // ρ U² is the same: U = 8 √(1.2 / 0.016) = 8 √75 = 69.282 m/s.
    expect(windForSamePull(8, WORLDS.mars)).toBeCloseTo(69.28203, 5);
    expect(windForSamePull(8, WORLDS.earth)).toBe(8);
    expect(windForSamePull(8, WORLDS.moon)).toBeNull();
  });
});
