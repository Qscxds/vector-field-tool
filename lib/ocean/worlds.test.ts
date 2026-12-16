/**
 * Round 18 (AG), round 19 (AH): the worlds. The Earth turns once in 2π / (7.2921159e-5 · 3600) = 23.93447 h;
 * Mars in 24.6229 h, 23.93447 / 24.6229 = 0.972041 as fast, the Moon in 655.72 h, 0.0365011 as fast.
 */
import { describe, expect, it } from "vitest";
import { EARTH_DAY_HOURS, WORLD_ORDER, WORLDS } from "./worlds";

describe("the worlds", () => {
  it("turn at the fact sheets' rates, the Earth at exactly 1", () => {
    expect(WORLD_ORDER).toEqual(["earth", "mars", "moon"]);
    expect(EARTH_DAY_HOURS).toBeCloseTo(23.93447, 5);
    expect(WORLDS.earth).toMatchObject({ spin: 1, dayHours: EARTH_DAY_HOURS });
    expect(WORLDS.mars.spin).toBeCloseTo(0.972041, 6);
    expect(WORLDS.moon.spin).toBeCloseTo(0.0365011, 7);
    expect([WORLDS.mars.dayHours, WORLDS.moon.dayHours]).toEqual([24.6229, 655.72]);
  });

  it("pull with their own gravity", () => {
    expect(WORLD_ORDER.map((id) => WORLDS[id].g)).toEqual([9.82, 3.73, 1.62]);
  });
});
