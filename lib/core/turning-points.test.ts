import { describe, expect, it } from "vitest";
import { compileSystem } from "./parse";
import { dwellTime, largestMove, rateOverStep, turningShift, turningTimes, type StepRate } from "./turning-points";

/** The rate of y over the step from t = a to t = b for dy/dt = g(t): five exact values of a polynomial of degree 4 or less. */
function rateOf(g: string, a: number, b: number): StepRate {
  const rate = rateOverStep(compileSystem({ f: "1", g, variables: "ty" }), { t: a, p: { x: a, y: 0 } }, { t: b, p: { x: b, y: 0 } }, "y");
  expect(rate, g).not.toBeNull();
  return rate as StepRate;
}

function expectClose(found: readonly number[], expected: readonly number[], digits = 12) {
  expect(found, `found ${found.join(", ")}`).toHaveLength(expected.length);
  found.forEach((v, i) => expect(v, `value ${i}`).toBeCloseTo(expected[i], digits));
}

describe("rateOverStep", () => {
  it("is exact for a rate of degree 4 in t: t = middle + half z", () => {
    // Over [-1, 1] z is t itself. Over [0, 4] t = 2 + 2z: t² = 4 + 8z + 4z².
    const rate = rateOf("5 - 4*t + 3*t^2 - 2*t^3 + t^4", -1, 1);
    expect([rate.middle, rate.half]).toEqual([0, 1]);
    expectClose(rate.c, [5, -4, 3, -2, 1]);
    expectClose(rateOf("t^2", 0, 4).c, [4, 8, 4, 0, 0]);
    // A backward step runs from z = -1 at t = 4 to z = 1 at t = 0: t = 2 - 2z.
    const back = rateOf("t^2", 4, 0);
    expect([back.middle, back.half]).toEqual([2, -2]);
    expectClose(back.c, [4, -8, 4, 0, 0]);
  });

  it("reads the state between the ends off the cubic with the field's own slopes: x'' = -2 from (0, 1) is x = t - t², x' = 1 - 2t", () => {
    const ball = compileSystem({ f: "y", g: "-2" });
    const rate = rateOverStep(ball, { t: 0, p: { x: 0, y: 1 } }, { t: 2, p: { x: -2, y: -3 } }, "x") as StepRate;
    // t = 1 + z: 1 - 2t = -1 - 2z.
    expectClose(rate.c, [-1, -2, 0, 0, 0]);
    expectClose(turningTimes(rate), [0.5]);
  });

  it("is null where the field is not defined at one of the five places", () => {
    const root = compileSystem({ f: "1", g: "sqrt(t)", variables: "ty" });
    expect(rateOverStep(root, { t: -1, p: { x: -1, y: 0 } }, { t: 1, p: { x: 1, y: 0 } }, "y")).toBeNull();
    expect(rateOverStep(root, { t: 0, p: { x: 0, y: 0 } }, { t: 1, p: { x: 1, y: 0 } }, "y")).not.toBeNull();
  });
});

describe("turningTimes", () => {
  it("finds every sign change of the rate, also two that leave the same sign at both ends", () => {
    expectClose(turningTimes(rateOf("(t - 2)*(t - 3)", 1.5, 6.5)), [2, 3]);
    expectClose(turningTimes(rateOf("(t - 1)*(t - 2)*(t - 3)*(t - 4)", 0, 5)), [1, 2, 3, 4], 9);
    // In the step's own direction.
    expectClose(turningTimes(rateOf("(t - 2)*(t - 3)", 6.5, 1.5)), [3, 2]);
  });

  it("a rate that touches 0, or is 0 throughout, turns nothing around", () => {
    expect(turningTimes(rateOf("t^2 + 1", -1, 2))).toEqual([]);
    expect(turningTimes(rateOf("(t - 1)^2", 0, 4))).toEqual([]);
    expect(turningTimes(rateOf("0", 0, 1))).toEqual([]);
  });

  it("a turning point beyond the end by no more than the resolution is at the end", () => {
    const rate = rateOf("1 - t", 0, 1 - 1e-12);
    expect(turningTimes(rate)).toEqual([]);
    expect(turningTimes(rate, 1e-11)).toEqual([1 - 1e-12]);
    expect(turningTimes(rateOf("1 - t", 0, 0.9), 1e-11)).toEqual([]);
  });
});

describe("largestMove", () => {
  it("bounds how far the coordinate gets within the step", () => {
    // y = t³/3 - 5t²/2 + 6t between t = 0 and 5 moves from 0 to 14/3, 9/2 and 55/6: at most 55/6.
    expect(largestMove(rateOf("t^2 - 5*t + 6", 0, 5))).toBeGreaterThanOrEqual(55 / 6);
    expect(largestMove(rateOf("3", 0, 5))).toBeCloseTo(15, 9); // 5 units of time at rate 3
    expect(largestMove(rateOf("0", 0, 5))).toBe(0);
  });
});

describe("dwellTime and turningShift", () => {
  it("passing at a rate: distance / rate", () => {
    // y = t² at t = 1: rate 2. (The second derivative alone would need sqrt(1e-6) = 1e-3.)
    expect(dwellTime(rateOf("2*t", 0, 4), 1, 1e-6)).toBeCloseTo(5e-7, 15);
  });

  it("turning: sqrt(2 distance / |second derivative|), and the cube root where the second derivative is 0 too", () => {
    expect(dwellTime(rateOf("2*t", -1, 3), 0, 1e-6)).toBeCloseTo(1e-3, 12); // y = t²
    expect(dwellTime(rateOf("-9.8*t", -1, 3), 0, 4.9e-4)).toBeCloseTo(1e-2, 12); // y = -4.9 t²
    expect(dwellTime(rateOf("3*t^2", -1, 3), 0, 1e-6)).toBeCloseTo(1e-2, 10); // y = t³
    expect(dwellTime(rateOf("2*t", 3, -1), 0, 1e-6)).toBeCloseTo(1e-3, 12); // and in a backward step
  });

  it("a coordinate that does not move stays for the whole step", () => {
    expect(dwellTime(rateOf("0", 2, 7), 3, 1e-6)).toBe(5);
  });

  it("a turning point moves by rate / |second derivative| when the rate there is not 0", () => {
    // y' = 2t is 0.01 at t = 0.005.
    expect(turningShift(rateOf("2*t", -1, 3), 0, 0.01)).toBeCloseTo(0.005, 12);
    expect(turningShift(rateOf("2*t", -1, 3), 0, -0.01)).toBeCloseTo(0.005, 12);
    // y' = 3t² is 3e-4 at t = ±0.01.
    expect(turningShift(rateOf("3*t^2", -1, 3), 0, 3e-4)).toBeCloseTo(0.01, 10);
    expect(turningShift(rateOf("2*t", -1, 3), 0, 0)).toBe(0);
  });
});
