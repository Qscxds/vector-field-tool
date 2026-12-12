/**
 * Derived expectations (rule 7):
 * - The Rankine profile reaches vmax at rmax; the cosine taper is 1 at r1, 1/2 halfway, 0 at r2.
 * - East of a Northern Hemisphere cyclone the tangential wind blows north (counterclockwise) and the
 *   inflow turns it toward the center (west): u < 0, v > 0. The mirrored storm blows south there.
 * - Rotating the whole geometry about the buoy rotates the push at the buoy by the same angle; the
 *   calibration divides by the base velocity, so the buoy leaves at exactly 1 + 0i (up to rounding).
 */
import { describe, expect, it } from "vitest";
import { coriolis } from "./physics";
import {
  baseStorm,
  buoyForcing,
  calibrateStorm,
  DEFAULT_K,
  DEFAULT_LAT,
  forcingAt,
  forcingWindowAtBuoy,
  mirrorStorm,
  rotateStorm,
  stormCenter,
  taper,
  velocityAfterStorm,
  vortexSpeed,
  windAt,
} from "./storm";

describe("the hurricane's wind", () => {
  const s = baseStorm();

  it("peaks at the radius of maximum wind and tapers to exactly zero", () => {
    expect(vortexSpeed(s, s.rmax)).toBe(s.vmax);
    expect(vortexSpeed(s, s.rmax / 2)).toBe(s.vmax / 2);
    expect(taper(s, s.r1)).toBe(1);
    expect(taper(s, s.r2)).toBe(0);
    expect(taper(s, (s.r1 + s.r2) / 2)).toBeCloseTo(0.5, 14);
    const out = [1, 1];
    const c = stormCenter(s, 3);
    windAt(s, c.x + s.r2 + 1e-9, c.y, 3, out);
    expect(out).toEqual([0, 0]);
    windAt(s, c.x, c.y, 3, out);
    expect(out).toEqual([0, 0]);
  });

  it("turns counterclockwise in the north and clockwise in the south", () => {
    const c = stormCenter(s, 0);
    const out = [0, 0];
    windAt(s, c.x + 60, c.y, 0, out);
    expect(out[0]).toBeLessThan(0);
    expect(out[1]).toBeGreaterThan(0);
    const m = mirrorStorm(s);
    const cm = stormCenter(m, 0);
    windAt(m, cm.x + 60, cm.y, 0, out);
    expect(out[1]).toBeLessThan(0);
  });

  it("mirrors exactly: W_south(x, -y) = (W_x, -W_y)", () => {
    const m = mirrorStorm(s);
    const a = [0, 0];
    const b = [0, 0];
    for (const [x, y, t] of [
      [10, 20, -5],
      [-80, 5, -12],
      [33, -70, 2],
    ]) {
      windAt(s, x, y, t, a);
      windAt(m, x, -y, t, b);
      expect(b[0]).toBeCloseTo(a[0], 12);
      expect(b[1]).toBeCloseTo(-a[1], 12);
    }
  });

  it("turns the push at the buoy with the geometry", () => {
    const theta = 0.7;
    const r = rotateStorm(s, theta);
    const a = [0, 0];
    const b = [0, 0];
    forcingAt(s, 0, 0, -8, a);
    forcingAt(r, 0, 0, -8, b);
    expect(b[0]).toBeCloseTo(Math.cos(theta) * a[0] - Math.sin(theta) * a[1], 12);
    expect(b[1]).toBeCloseTo(Math.sin(theta) * a[0] + Math.cos(theta) * a[1], 12);
  });
});

describe("the presentation's calibrated storm", () => {
  const cal = calibrateStorm();

  it("pushes the buoy only before t = 0, and leaves it moving east at 1 m/s", () => {
    const win = forcingWindowAtBuoy(cal.storm);
    expect(Math.abs(win.end)).toBeLessThan(1e-9);
    expect(win.start).toBeLessThan(0);
    const out = [1, 1];
    forcingAt(cal.storm, 0, 0, 1e-6, out);
    expect(out).toEqual([0, 0]);
    forcingAt(cal.storm, 0, 0, win.start - 1e-6, out);
    expect(out).toEqual([0, 0]);
    const w = velocityAfterStorm(buoyForcing(cal.storm), { k: DEFAULT_K, f: coriolis(DEFAULT_LAT) });
    expect(w.re).toBeCloseTo(1, 12);
    expect(w.im).toBeCloseTo(0, 12);
    expect(cal.strength).toBeGreaterThan(0);
  });

  it("does not change the timing when it turns the track", () => {
    const base = forcingWindowAtBuoy(baseStorm());
    const turned = forcingWindowAtBuoy(cal.storm);
    expect(turned.start).toBeCloseTo(base.start, 9);
  });
});
