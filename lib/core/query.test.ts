import { describe, expect, it } from "vitest";
import { compileSystem } from "./parse";
import { querySolution, timeUncertainty, TOLERANCE_SAFETY, type QueryHit } from "./query";
import type { Box } from "./types";

/** The shells' stop box for a [-3, 3]² problem: 20 times the entered range (lib/interactive fixedStopBox). */
const STOP: Box = { x: { min: -60, max: 60 }, y: { min: -60, max: 60 } };
const exponential = compileSystem({ f: "1", g: "y", variables: "ty" });
const harmonic = compileSystem({ f: "y", g: "-x" });

describe("querySolution: a time-dependent system starting at rest", () => {
  it("x' = 0, y' = t from (0, 0) reaches y = 1/2 at t = 1 and t = -1", () => {
    // y(t) = integral_0^t s ds = t^2 / 2, even though the initial velocity is zero.
    const sys = compileSystem({ f: "0", g: "t" });
    for (const value of [1, -1]) {
      const r = querySolution(sys, { x: 0, y: 0 }, { kind: "time", value }, { tSpan: 1, stopBox: STOP });
      expect(r.note).toBe("ok");
      expect(r.reached).toBe(true);
      expect(r.forward.status).toBe("completed");
      expect(r.backward.status).toBe("completed");
      expect(r.hits).toHaveLength(1);
      expect(r.hits[0].t).toBe(value);
      expect(r.hits[0].x).toBe(0);
      expect(r.hits[0].y).toBeCloseTo(0.5, 12);
    }
  });
});

describe("querySolution: coordinate targets (kind x / y) of first-order equations", () => {
  it("dy/dt = y from (0, 1): t = 2 gives y = e^2, y = 2 gives t = ln 2", () => {
    // The reduced system is t' = 1, y' = y, so the horizontal coordinate x IS the student's t and
    // the solution is y = e^t. Forward it leaves the stop box at y = 60 (t = ln 60 = 4.09 < 10):
    // left_box; backward y -> 0 while the speed stays >= 1 (t' = 1): completed at t = -10.
    const r = querySolution(exponential, { x: 0, y: 1 }, { kind: "x", value: 2 }, { tSpan: 10, stopBox: STOP });
    expect(r.note).toBe("ok");
    expect(r.reached).toBe(true);
    expect(r.hits).toHaveLength(1);
    const [h] = r.hits;
    expect(h.t).toBeCloseTo(2, 9);
    expect(h.x).toBeCloseTo(2, 9);
    expect(Math.abs(h.y - Math.E ** 2) / Math.E ** 2).toBeLessThan(1e-5);
    // The estimate is honest for this smooth, mildly expanding problem: the true error is inside it.
    expect(Math.abs(h.y - 7.38905609893065)).toBeLessThanOrEqual(h.error.position);
    expect(h.error.position).toBeGreaterThanOrEqual(TOLERANCE_SAFETY * 1e-6 * 7.389);
    expect(r.forward.status).toBe("left_box");
    // The exit is where the solution meets y = 60, at speed 60: 10 (1e-9 + 1e-6 * 60.2) / 60 = 1.01e-5 in time.
    expect(Math.abs(r.forward.tEnd - Math.log(60))).toBeLessThan(1.01e-5);
    expect(r.backward.status).toBe("completed");
    expect(r.backward.tEnd).toBe(-10);

    const s = querySolution(exponential, { x: 0, y: 1 }, { kind: "y", value: 2 }, { tSpan: 10, stopBox: STOP });
    expect(s.note).toBe("ok");
    expect(s.hits).toHaveLength(1);
    // y = e^t = 2 at t = ln 2 = 0.6931471805599453; the horizontal coordinate is t.
    expect(Math.abs(s.hits[0].x - 0.6931471805599453)).toBeLessThan(1e-6);
    expect(s.hits[0].y).toBeCloseTo(2, 6);
    expect(s.hits[0].error.t).toBeLessThanOrEqual(1e-11);
  });

  it("logistic dy/dt = y(1 - y) from (0, 0.1) reaches y = 0.5 at t = ln 9", () => {
    // y(t) = 1 / (1 + 9 e^-t): y = 1/2 when 9 e^-t = 1, t = ln 9 = 2.1972245773362196. Backward
    // y decreases toward 0 and never reaches 1/2; forward completes the span (t' = 1 keeps the
    // speed at least 1, so no equilibrium stop).
    const logistic = compileSystem({ f: "1", g: "y*(1 - y)", variables: "ty" });
    const r = querySolution(logistic, { x: 0, y: 0.1 }, { kind: "y", value: 0.5 }, { tSpan: 10, stopBox: STOP });
    expect(r.note).toBe("ok");
    expect(r.hits).toHaveLength(1);
    expect(Math.abs(r.hits[0].x - 2.1972245773362196)).toBeLessThan(1e-6);
    expect(r.forward.status).toBe("completed");
    expect(r.backward.status).toBe("completed");
  });

  it("dy/dt = y^2 from (0, 1): t = 2 is never reached; the solution 1/(1 - t) stops just below t = 1", () => {
    // Case A, the shells' box: y = 1/(1 - t) reaches the stop box's y = 60 at t = 59/60 = 0.98333,
    // status left_box; the exit is cut inside the last accepted step, which the stability cap keeps
    // below (1 - t)/2 < 0.01.
    const y2 = compileSystem({ f: "1", g: "y^2", variables: "ty" });
    const a = querySolution(y2, { x: 0, y: 1 }, { kind: "x", value: 2 }, { tSpan: 2, stopBox: STOP });
    expect(a.note).toBe("not_reached_in_span");
    expect(a.reached).toBe(false);
    expect(a.hits).toEqual([]);
    expect(a.forward.status).toBe("left_box");
    expect(a.forward.tEnd).toBeLessThan(1);
    expect(Math.abs(a.forward.tEnd - 59 / 60)).toBeLessThan(0.01);
    // Case B, the blow-up seen by the integrator itself. With any box the exit comes first (the
    // position bound is 1e6 x the box extent), so the box is made huge and the span long: on
    // [-1e9, 1e9]² with tSpan 1000 the reference speed is max(sqrt 2, 2e9 / 1000) = 2e6 (the start
    // speed sqrt 2 is above the equilibrium threshold 1e-8 x 2e6, so the run starts), the smallest
    // step is hMin = 1000 x 1e-12 = 1e-9, and the controller's step near the pole is a fraction
    // kappa ~ 0.1 of (1 - t) (self-similar error control), so the step collapses below hMin at
    // 1 - t ~ 1e-8, i.e. y ~ 1e8, before y reaches the box edge 1e9. integrate.ts then classifies
    // the stall: the field y² ~ 1e16 exceeds 1e3 x the reference speed 2e6, so the status is
    // 'singular' (not blew_up, which needs the POSITION to pass 1e15; not max_steps, reserved for
    // a finite field). tEnd is within 1e-8 x a few of 1: asserted within 0.01 as the brief asks.
    const big: Box = { x: { min: -1e9, max: 1e9 }, y: { min: -1e9, max: 1e9 } };
    const b = querySolution(y2, { x: 0, y: 1 }, { kind: "x", value: 2 }, { tSpan: 1000, stopBox: big });
    expect(b.note).toBe("not_reached_in_span");
    expect(b.forward.status).toBe("singular");
    expect(Math.abs(b.forward.tEnd - 1)).toBeLessThan(0.01);
  });

  it("dy/dt = -y from (0, 1) never reaches y = -1: not_reached_in_span, forward completed, backward left the box", () => {
    // y = e^-t > 0 for every t. Forward the speed hypot(1, e^-t) stays >= 1 (t' = 1), so the
    // equilibrium test never fires: completed at t = 20. Backward y = e^-t grows and leaves the
    // box at y = 60, t = -ln 60 = -4.094.
    const decay = compileSystem({ f: "1", g: "-y", variables: "ty" });
    const r = querySolution(decay, { x: 0, y: 1 }, { kind: "y", value: -1 }, { tSpan: 20, stopBox: STOP });
    expect(r.note).toBe("not_reached_in_span");
    expect(r.hits).toEqual([]);
    expect(r.forward.status).toBe("completed");
    expect(r.forward.tEnd).toBe(20);
    expect(r.backward.status).toBe("left_box");
    // Linear cut of the last segment: within h²/8 of the true exit time, h ~ 0.3 (see the first test).
    expect(Math.abs(r.backward.tEnd + Math.log(60))).toBeLessThan(0.02);
  });
});

describe("querySolution: a planar system", () => {
  it("harmonic x' = y, y' = -x from (1, 0): x = 0 at t = pi/2 + k pi, three hits each way, possibly more beyond the span", () => {
    // x = cos t, y = -sin t. Forward within tSpan 10: pi/2, 3pi/2, 5pi/2 (7pi/2 = 11 > 10);
    // backward -pi/2, -3pi/2, -5pi/2. Both directions complete the span (the speed is 1 on the
    // circle), and three crossings in a completed direction mean more may lie beyond it.
    const r = querySolution(harmonic, { x: 1, y: 0 }, { kind: "x", value: 0 }, { tSpan: 10, stopBox: STOP });
    expect(r.note).toBe("possibly_more_beyond_span");
    expect(r.forward.status).toBe("completed");
    expect(r.backward.status).toBe("completed");
    expect(r.hits).toHaveLength(6);
    const expected = [-5, -3, -1, 1, 3, 5].map((k) => (k * Math.PI) / 2);
    r.hits.forEach((h, i) => {
      expect(Math.abs(h.t - expected[i]), `hit ${i}`).toBeLessThan(1e-6);
      expect(Math.abs(h.x), `hit ${i} x`).toBeLessThan(1e-6);
      // y = -sin t = -(-1)^k at t = (2k + 1) pi / 2 (k from the index): +1, -1, +1, -1, +1, -1 here.
      expect(h.y, `hit ${i} y`).toBeCloseTo(i % 2 === 0 ? 1 : -1, 5);
      expect(h.error.t).toBeLessThanOrEqual(1e-11);
      expect(h.error.position).toBeGreaterThan(0);
      // The speed on the unit circle is |(y, -x)| = 1 (Phase O.0c: `speed` is |F| at the hit).
      expect(h.speed, `hit ${i} speed`).toBeCloseTo(1, 5);
      // So the time is displayed to the position uncertainty (~1e-5), not the Brent bracket.
      expect(timeUncertainty(h)).toBeGreaterThanOrEqual(h.error.position / h.speed);
      expect(timeUncertainty(h)).toBeGreaterThan(1e-7);
    });
    for (let i = 1; i < 3; i++) expect(Math.abs(r.hits[3 + i].t - r.hits[3 + i - 1].t - Math.PI)).toBeLessThan(1e-6);
  });

  it("a stored point exactly on the target counts as a hit: from (0, 1) the start itself has x = 0", () => {
    // x = sin t: crossings at k pi; the start (t = 0) is a stored point with x exactly 0 and is
    // listed once (from the forward direction) with zero errors, so seven hits in all.
    const r = querySolution(harmonic, { x: 0, y: 1 }, { kind: "x", value: 0 }, { tSpan: 10, stopBox: STOP });
    expect(r.hits).toHaveLength(7);
    expect(r.hits[3]).toMatchObject({ t: 0, x: 0, y: 1, error: { t: 0 } });
    expect(r.note).toBe("possibly_more_beyond_span");
    expect(Math.abs(r.hits[4].t - Math.PI)).toBeLessThan(1e-6);
    // Only the start: from (0, 0) with x' = 0, y' = 1 the solution leaves y = 0 at once and stays on x = 0,
    // which it does not reach again.
    const up = compileSystem({ f: "0", g: "1" });
    for (const kind of ["x", "y"] as const) {
      const only = querySolution(up, { x: 0, y: 0 }, { kind, value: 0 }, { tSpan: 1, stopBox: STOP });
      expect(only.hits, kind).toHaveLength(1);
      expect(only.note, kind).toBe("target_is_start");
    }
  });

  it("kind time: pi maps (1, 0) to (-1, 0); beyond the reach it is stopped_before_target with the stop time", () => {
    const r = querySolution(harmonic, { x: 1, y: 0 }, { kind: "time", value: Math.PI }, { tSpan: 10, stopBox: STOP });
    expect(r.note).toBe("ok");
    expect(r.hits).toHaveLength(1);
    expect(r.hits[0].t).toBe(Math.PI);
    expect(Math.abs(r.hits[0].x + 1)).toBeLessThan(1e-6);
    expect(Math.abs(r.hits[0].y)).toBeLessThan(1e-6);
    expect(r.hits[0].error.t).toBe(0);
    expect(r.hits[0].error.position).toBeCloseTo(TOLERANCE_SAFETY * (1e-9 + 1e-6 * Math.hypot(r.hits[0].x, r.hits[0].y)), 12);
    // A prescribed time carries no time uncertainty at all, whatever the speed (1 at (-1, 0)).
    expect(r.hits[0].speed).toBeCloseTo(1, 5);
    expect(timeUncertainty(r.hits[0])).toBe(0);
    // t* = 15 with tSpan 10: the forward run completed at exactly t = 10 and never got there.
    const far = querySolution(harmonic, { x: 1, y: 0 }, { kind: "time", value: 15 }, { tSpan: 10, stopBox: STOP });
    expect(far.note).toBe("stopped_before_target");
    expect(far.hits).toEqual([]);
    expect(far.reached).toBe(false);
    expect(far.forward.status).toBe("completed");
    expect(far.forward.tEnd).toBe(10);
    // A genuine stop: dy/dt = y² leaves the box at t = 59/60 (see above), so t = 1.5 is unreachable.
    const y2 = compileSystem({ f: "1", g: "y^2", variables: "ty" });
    const stopped = querySolution(y2, { x: 0, y: 1 }, { kind: "time", value: 1.5 }, { tSpan: 2, stopBox: STOP });
    expect(stopped.note).toBe("stopped_before_target");
    expect(stopped.forward.status).toBe("left_box");
    expect(Math.abs(stopped.forward.tEnd - 59 / 60)).toBeLessThan(0.01);
    // Backward with t0: from t0 = 2, t* = 2 - pi/2 maps (1, 0) to (cos(-pi/2), -sin(-pi/2)) = (0, 1).
    const back = querySolution(harmonic, { x: 1, y: 0 }, { kind: "time", value: 2 - Math.PI / 2 }, { tSpan: 10, stopBox: STOP, t0: 2 });
    expect(back.note).toBe("ok");
    expect(Math.abs(back.hits[0].x)).toBeLessThan(1e-6);
    expect(Math.abs(back.hits[0].y - 1)).toBeLessThan(1e-6);
    // t* = t0: the start itself.
    const same = querySolution(harmonic, { x: 1, y: 0 }, { kind: "time", value: 2 }, { tSpan: 10, stopBox: STOP, t0: 2 });
    expect(same.note).toBe("target_is_start");
    expect(same.hits[0]).toMatchObject({ t: 2, x: 1, y: 0 });
  });

  it("rejects a non-finite target value and a bad span", () => {
    expect(() => querySolution(harmonic, { x: 1, y: 0 }, { kind: "x", value: NaN }, { tSpan: 1, stopBox: STOP })).toThrow(RangeError);
    expect(() => querySolution(harmonic, { x: 1, y: 0 }, { kind: "x", value: 0 }, { tSpan: 0, stopBox: STOP })).toThrow(RangeError);
  });
});

describe("timeUncertainty (Phase O.0c: the time a student may trust)", () => {
  const hit = (t: number, position: number, speed: number) => ({ error: { t, position }, speed });

  it("a solved crossing: max(bracket, position error / speed); the bracket alone would overstate the digits", () => {
    // Position ±1e-5 along a curve traversed at speed 1 fixes the time to ±1e-5, not to the 1e-11 bracket.
    expect(timeUncertainty(hit(1e-11, 1e-5, 1))).toBe(1e-5);
    // At speed 2 the same position error is ±5e-6 in time.
    expect(timeUncertainty(hit(1e-11, 1e-5, 2))).toBe(5e-6);
    // A bracket wider than the quotient (speed 1e6: 1e-11 in time) stays the bracket.
    expect(timeUncertainty(hit(1e-9, 1e-5, 1e6))).toBe(1e-9);
  });

  it("a prescribed time (error.t 0) has none; a zero or non-finite speed keeps the bracket", () => {
    expect(timeUncertainty(hit(0, 1e-5, 1))).toBe(0);
    expect(timeUncertainty(hit(1e-11, 1e-5, 0))).toBe(1e-11);
    expect(timeUncertainty(hit(1e-11, 1e-5, Number.NaN))).toBe(1e-11);
    expect(timeUncertainty(hit(1e-11, 1e-5, Number.POSITIVE_INFINITY))).toBe(1e-11);
  });
});

/** The largest position error a hit at p may claim: the tolerance part of the header's estimate, plus 1% for the time part. */
const tightError = (p: { x: number; y: number }) => 1.01 * TOLERANCE_SAFETY * (1e-9 + 1e-6 * Math.hypot(p.x, p.y));

const cooling = compileSystem({ f: "1", g: "-0.1*(y - 20)", variables: "ty" });
/** y(t) = 20 + 70 e^(-t/10) from y(0) = 90. */
const cooled = (t: number) => 20 + 70 * Math.exp(-t / 10);
/** Wide enough for both directions: the largest value is y(-50) = 20 + 70 e^5 = 10409. */
const WIDE: Box = { x: { min: -1000, max: 1000 }, y: { min: -2e4, max: 2e4 } };

describe("querySolution: the target is exactly where the span ends ([core-fix] 1)", () => {
  // The kernel's x of a first-order equation is the student's t. It is accumulated step by step, so
  // after 20 units it may read 19.999999999999996: no sign change, and y(20) was "not reached".
  const whole = Array.from({ length: 50 }, (_, i) => i + 1);

  it("dy/dt = -0.1(y - 20), y(0) = 90: y(T) with tSpan = T, for T = 1..50 and T = -1..-50", () => {
    for (const span of whole) {
      for (const t of [span, -span]) {
        const r = querySolution(cooling, { x: 0, y: 90 }, { kind: "x", value: t }, { tSpan: span, stopBox: WIDE });
        expect(r.note, `t = ${t}`).toBe("ok");
        expect(r.hits, `t = ${t}`).toHaveLength(1);
        const [h] = r.hits;
        expect(Math.abs(h.t - t), `t = ${t}`).toBeLessThan(1e-12);
        expect(Math.abs(h.x - t), `t = ${t}`).toBeLessThan(1e-12);
        expect(Math.abs(h.y - cooled(t)), `t = ${t}: y = ${h.y}`).toBeLessThanOrEqual(h.error.position);
        expect(h.error.position, `t = ${t}`).toBeLessThanOrEqual(tightError(h));
      }
    }
  });

  it("the reported case: y(20) = 20 + 70 e^-2 = 29.47347 with the default span 20", () => {
    const r = querySolution(cooling, { x: 0, y: 90 }, { kind: "x", value: 20 }, { tSpan: 20, stopBox: WIDE });
    expect(r.reached).toBe(true);
    expect(Math.abs(r.hits[0].y - 29.47346982656289)).toBeLessThan(1e-4);
  });

  it("a t axis that starts far from the clock: y(2050.1) from y(2000.1) = 90 with tSpan 50 and the clock at 0", () => {
    // The web shell starts the kernel's clock at its snapshot time, whatever the initial t is.
    const r = querySolution(cooling, { x: 2000.1, y: 90 }, { kind: "x", value: 2050.1 }, { tSpan: 50, stopBox: { x: { min: -1e4, max: 1e4 }, y: WIDE.y } });
    expect(r.note).toBe("ok");
    expect(Math.abs(r.hits[0].y - cooled(50))).toBeLessThanOrEqual(r.hits[0].error.position);
  });

  it("a long stiff run: dy/dt = -60(y - 20) needs over 10000 steps from t = 2000 to 2200, and every one rounds t", () => {
    // y = 20 + 70 e^(-60(t - 2000)) is 20 to the last digit at t = 2200. The start may carry the clock (the
    // tool) or not (the web shell).
    const stiff = compileSystem({ f: "1", g: "-60*(y - 20)", variables: "ty" });
    for (const t0 of [2000, 0]) {
      const r = querySolution(stiff, { x: 2000, y: 90 }, { kind: "x", value: 2200 }, { tSpan: 200, stopBox: { x: { min: -1e5, max: 1e5 }, y: WIDE.y }, t0 });
      expect(r.forward.steps).toBeGreaterThan(1e4);
      expect(r.note, `clock from ${t0}`).toBe("ok");
      expect(Math.abs(r.hits[0].y - 20), `clock from ${t0}`).toBeLessThanOrEqual(r.hits[0].error.position);
    }
  });

  it("the differential form: 0.2(y - 20) dt + 2 dy = 0 moves t by 2 per unit of its parameter, so a span of T ends at t = ±2T", () => {
    // dt = N ds = 2 ds and dy/dt = -M/N = -0.1(y - 20): the same solution as above. With N = -2 the
    // parameter runs against t.
    for (const [N, M] of [["2", "0.2*(y - 20)"], ["-2", "-0.2*(y - 20)"]]) {
      const sys = compileSystem({ f: N, g: `-(${M})`, variables: "ty" });
      for (const span of [3, 6, 7, 10, 11, 25]) {
        for (const t of [2 * span, -2 * span]) {
          const r = querySolution(sys, { x: 0, y: 90 }, { kind: "x", value: t }, { tSpan: span, stopBox: WIDE });
          expect(r.hits, `N = ${N}, t = ${t}`).toHaveLength(1);
          expect(Math.abs(r.hits[0].y - cooled(t)), `N = ${N}, t = ${t}`).toBeLessThanOrEqual(r.hits[0].error.position);
        }
      }
    }
  });

  it("a planar system started at t0: 0.3 + 0.6 and 0.9 are the same time, though not the same double", () => {
    // x' = y, y' = -x from (1, 0): after 0.6 units (x, y) = (cos 0.6, -sin 0.6); before them, (cos 0.6, sin 0.6).
    expect(0.3 + 0.6).toBeLessThan(0.9);
    expect(0.9 - 0.6).toBeGreaterThan(0.3);
    for (const [t0, t, sign] of [[0.3, 0.9, -1], [0.9, 0.3, 1]]) {
      const r = querySolution(harmonic, { x: 1, y: 0 }, { kind: "time", value: t }, { tSpan: 0.6, stopBox: STOP, t0 });
      expect(r.note, `${t0} -> ${t}`).toBe("ok");
      expect(r.hits[0].t).toBe(t);
      expect(Math.abs(r.hits[0].x - Math.cos(0.6))).toBeLessThan(1e-6);
      expect(Math.abs(r.hits[0].y - sign * Math.sin(0.6))).toBeLessThan(1e-6);
    }
  });

  it("a coordinate reached at the last moment: x'' = 0 gives x = t, and y' = 2t gives y = t²", () => {
    const uniform = compileSystem({ f: "y", g: "0" });
    const accelerated = compileSystem({ f: "0", g: "2*t" });
    for (const span of whole) {
      for (const t of [span, -span]) {
        const x = querySolution(uniform, { x: 0, y: 1 }, { kind: "x", value: t }, { tSpan: span, stopBox: WIDE });
        expect(x.hits, `x = ${t}`).toHaveLength(1);
        expect(Math.abs(x.hits[0].t - t), `x = ${t}`).toBeLessThanOrEqual(timeUncertainty(x.hits[0]));
      }
      // y = t² is reached at both ends of the span.
      const y = querySolution(accelerated, { x: 0, y: 0 }, { kind: "y", value: span ** 2 }, { tSpan: span, stopBox: WIDE });
      expect(y.hits.map((h) => Math.round(h.t)), `y = ${span}²`).toEqual([-span, span]);
      for (const h of y.hits) expect(Math.abs(Math.abs(h.t) - span), `y = ${span}²`).toBeLessThan(1e-9);
    }
  });

  it("a target beyond the span, or never reached, is still not reached", () => {
    const ask = (kind: "x" | "y", value: number, tSpan: number) => querySolution(cooling, { x: 0, y: 90 }, { kind, value }, { tSpan, stopBox: WIDE });
    for (const t of [20.001, -20.001, 20 + 1e-9, 21]) expect(ask("x", t, 20), `t = ${t}`).toMatchObject({ note: "not_reached_in_span", reached: false, hits: [] });
    // y -> 20 from above and never gets there, however close it comes (70 e^-50 = 1.4e-20 at t = 500).
    for (const span of [20, 100, 500, 1000]) expect(ask("y", 20, span).note, `tSpan ${span}`).toBe("not_reached_in_span");
    const late = querySolution(harmonic, { x: 1, y: 0 }, { kind: "time", value: 10 + 1e-9 }, { tSpan: 10, stopBox: STOP });
    expect(late.note).toBe("stopped_before_target");
  });
});

describe("querySolution: the target is on the edge of the stop box ([core-fix] 2)", () => {
  // The integrator ends a direction that leaves the box where the CHORD of its last step meets the
  // edge. That point is not on the solution, and it used to be reported as an exact hit.
  const growth = compileSystem({ f: "1", g: "0.05*y", variables: "ty" });
  const TALL: Box = { x: { min: -100, max: 100 }, y: { min: -60, max: 60 } };
  /** y = e^(t/20) reaches 60 at t = 20 ln 60 = 81.88689124444201. */
  const exit = 20 * Math.log(60);

  it("the reported case: dy/dt = 0.05y, y(0) = 1: y(60) = e^3 = 20.085537 and y(-60) = e^-3, on the edges t = ±60", () => {
    for (const t of [60, -60]) {
      const r = querySolution(growth, { x: 0, y: 1 }, { kind: "x", value: t }, { tSpan: 100, stopBox: STOP });
      expect(r.note).toBe("ok");
      expect(r.hits).toHaveLength(1);
      const [h] = r.hits;
      expect(Math.abs(h.x - t)).toBeLessThan(1e-9);
      expect(Math.abs(h.y - Math.exp(t / 20)), `y(${t}) = ${h.y}`).toBeLessThanOrEqual(h.error.position);
      expect(h.error.position).toBeLessThanOrEqual(tightError(h));
      // The end of the direction is the same point of the same solution, not the chord's (60, 20.2144).
      const leg = t > 0 ? r.forward : r.backward;
      expect(leg.status).toBe("left_box");
      expect(leg.end.x).toBe(t);
      expect(Math.abs(leg.end.y - Math.exp(t / 20)), `end y = ${leg.end.y}`).toBeLessThanOrEqual(h.error.position);
    }
  });

  it("y = 60 on the top edge is reached at t = 20 ln 60 = 81.886891, not where the chord gets there (81.75)", () => {
    const r = querySolution(growth, { x: 0, y: 1 }, { kind: "y", value: 60 }, { tSpan: 100, stopBox: TALL });
    expect(r.note).toBe("ok");
    expect(r.hits).toHaveLength(1);
    const [h] = r.hits;
    expect(Math.abs(h.x - exit), `t = ${h.x}`).toBeLessThanOrEqual(timeUncertainty(h));
    expect(h.y).toBeCloseTo(60, 6);
    expect(h.error.position).toBeLessThanOrEqual(tightError(h));
    // A solved crossing: its time is not exact, and says so.
    expect(timeUncertainty(h)).toBeGreaterThan(0);
    expect(r.forward.status).toBe("left_box");
    expect(r.forward.end.y).toBe(60);
    expect(Math.abs(r.forward.tEnd - exit)).toBeLessThanOrEqual(timeUncertainty(h));
    expect(r.forward.tEnd).toBe(r.forward.times[r.forward.times.length - 1]);
    expect(r.forward.end).toBe(r.forward.points[r.forward.points.length - 1]);
  });

  it("a target just inside the edge is found between the chord's exit and the solution's: y = 59.9 at t = 20 ln 59.9", () => {
    for (const value of [59.5, 59.9, 59.99, 59.999999]) {
      const r = querySolution(growth, { x: 0, y: 1 }, { kind: "y", value }, { tSpan: 100, stopBox: TALL });
      expect(r.hits, `y = ${value}`).toHaveLength(1);
      const [h] = r.hits;
      expect(Math.abs(h.x - 20 * Math.log(value)), `y = ${value}: t = ${h.x}`).toBeLessThan(1e-3);
      expect(Math.abs(h.y - value), `y = ${value}`).toBeLessThanOrEqual(h.error.position);
    }
    // The same for a value of t: y(81.8) = e^4.09 = 59.74 is still inside, y(81.9) = e^4.095 = 60.04 is not.
    const inside = querySolution(growth, { x: 0, y: 1 }, { kind: "x", value: 81.8 }, { tSpan: 100, stopBox: TALL });
    expect(inside.hits).toHaveLength(1);
    expect(Math.abs(inside.hits[0].y - Math.exp(4.09))).toBeLessThanOrEqual(inside.hits[0].error.position);
    expect(querySolution(growth, { x: 0, y: 1 }, { kind: "x", value: 81.9 }, { tSpan: 100, stopBox: TALL }).note).toBe("not_reached_in_span");
  });

  it("a planar system: x' = x/20, y' = -y/20 from (1, 1) leaves through x = 60 forward and through y = 60 backward", () => {
    // x = e^(t/20), y = e^(-t/20): x = 60 at t = 20 ln 60 with y = 1/60, and y = 60 at t = -20 ln 60 with x = 1/60.
    const saddle = compileSystem({ f: "0.05*x", g: "-0.05*y" });
    const ask = (kind: "time" | "x" | "y", value: number) => querySolution(saddle, { x: 1, y: 1 }, { kind, value }, { tSpan: 100, stopBox: STOP });
    for (const [kind, t] of [["x", exit], ["y", -exit]] as const) {
      const r = ask(kind, 60);
      expect(r.note, kind).toBe("ok");
      expect(r.hits, kind).toHaveLength(1);
      const [h] = r.hits;
      expect(Math.abs(h.t - t), `${kind}: t = ${h.t}`).toBeLessThanOrEqual(timeUncertainty(h));
      expect(Math.abs(h.x - Math.exp(t / 20)), kind).toBeLessThanOrEqual(h.error.position);
      expect(Math.abs(h.y - Math.exp(-t / 20)), kind).toBeLessThanOrEqual(h.error.position);
      expect(h.error.position, kind).toBeLessThanOrEqual(tightError(h));
    }
    // A time between the chord's exit (81.778) and the solution's (81.887) is reached; a later one is not.
    const before = ask("time", 81.8);
    expect(before.note).toBe("ok");
    expect(Math.abs(before.hits[0].x - Math.exp(4.09))).toBeLessThanOrEqual(before.hits[0].error.position);
    expect(ask("time", 81.9).note).toBe("stopped_before_target");
  });

  it("a curve that bends the other way: x = 2 sqrt(t + 1) - 2 leaves x = 18 at t = 99, before its chord does", () => {
    // x' = 2/(x + 2) from x = 0: (x + 2)² = 4(t + 1), so x = 18 at t = 99 and x = 17.9 at t = 98.0025.
    const root = compileSystem({ f: "2/(x + 2)", g: "0" });
    const box: Box = { x: { min: -1, max: 18 }, y: { min: -1, max: 1 } };
    for (const [value, t] of [[18, 99], [17.9, 98.0025]]) {
      const r = querySolution(root, { x: 0, y: 0 }, { kind: "x", value }, { tSpan: 400, stopBox: box });
      expect(r.hits, `x = ${value}`).toHaveLength(1);
      expect(Math.abs(r.hits[0].t - t), `x = ${value}: t = ${r.hits[0].t}`).toBeLessThanOrEqual(timeUncertainty(r.hits[0]));
    }
    expect(querySolution(root, { x: 0, y: 0 }, { kind: "time", value: 99.01 }, { tSpan: 400, stopBox: box }).note).toBe("stopped_before_target");
  });

  it("a target beyond the edge, or behind another edge the solution leaves through first, is still not reached", () => {
    const ask = (sys: typeof growth, kind: "x" | "y", value: number, box: Box) => querySolution(sys, { x: 0, y: 1 }, { kind, value }, { tSpan: 100, stopBox: box }).note;
    for (const t of [60 + 1e-6, 60.001, 61, -60.001]) expect(ask(growth, "x", t, STOP), `t = ${t}`).toBe("not_reached_in_span");
    for (const y of [60 + 1e-6, 60.001, 61]) expect(ask(growth, "y", y, TALL), `y = ${y}`).toBe("not_reached_in_span");
    // dy/dt = 2, y(0) = 1: the solution leaves through y = 60 at t = 29.5, long before t = 60.
    const line = compileSystem({ f: "1", g: "2", variables: "ty" });
    expect(ask(line, "x", 60, STOP)).toBe("not_reached_in_span");
    expect(ask(line, "x", 29.501, STOP)).toBe("not_reached_in_span");
    expect(ask(line, "x", 29.5, STOP)).toBe("ok");
    // dy/dt = y², y(0) = 1: y = 1/(1 - t) leaves at t = 59/60 and never sees t = 1.
    const pole = compileSystem({ f: "1", g: "y^2", variables: "ty" });
    expect(ask(pole, "x", 1, STOP)).toBe("not_reached_in_span");
  });

  it("the corner: dy/dt = 1, y(0) = 0 leaves the box through (60, 60), which is y(60) = 60 and t = 60 for y = 60", () => {
    const diagonal = compileSystem({ f: "1", g: "1", variables: "ty" });
    for (const kind of ["x", "y"] as const) {
      for (const value of [60, -60]) {
        const r = querySolution(diagonal, { x: 0, y: 0 }, { kind, value }, { tSpan: 100, stopBox: STOP });
        expect(r.hits, `${kind} = ${value}`).toHaveLength(1);
        expect(r.hits[0].x).toBeCloseTo(value, 9);
        expect(r.hits[0].y).toBeCloseTo(value, 9);
      }
    }
  });

  it("a start on the edge, moving out: the start is the only hit there", () => {
    // dy/dt = y/20 from (60, 1): forward leaves at once, backward goes inside.
    const r = querySolution(growth, { x: 60, y: 1 }, { kind: "x", value: 60 }, { tSpan: 100, stopBox: STOP });
    expect(r.note).toBe("target_is_start");
    expect(r.hits).toHaveLength(1);
    expect(r.forward.status).toBe("left_box");
    expect(r.forward.tEnd).toBe(0);
    const saddle = compileSystem({ f: "0.05*x", g: "-0.05*y" });
    const s = querySolution(saddle, { x: 60, y: 1 }, { kind: "x", value: 60 }, { tSpan: 100, stopBox: STOP });
    expect(s.note).toBe("target_is_start");
    expect(s.hits).toHaveLength(1);
  });
});

/** A first-order equation dy/dt = g(t, y), asked from (t, y) = (0, y0). */
const firstOrder = (g: string, y0: number, value: number, tSpan = 20) =>
  querySolution(compileSystem({ f: "1", g, variables: "ty" }), { x: 0, y: y0 }, { kind: "y", value }, { tSpan, stopBox: WIDE });

/** One hit per expected time, within 0.001 and within its own ± of it, and that ± says something (first order: the point's ±). */
function expectTimes(hits: QueryHit[], times: number[], widest: number, first = false) {
  const found = hits.map((h) => (first ? h.x : h.t));
  expect(found, `found at ${found.join(", ")}`).toHaveLength(times.length);
  hits.forEach((h, i) => {
    const uncertainty = first ? h.error.position : timeUncertainty(h);
    expect(Math.abs(found[i] - times[i]), `hit ${i} at ${found[i]}, expected ${times[i]} ± ${uncertainty}`).toBeLessThanOrEqual(Math.min(uncertainty, 1e-3));
    expect(uncertainty, `the ± of hit ${i}`).toBeLessThan(widest);
  });
}

describe("querySolution: the search lands exactly on the target ([core-fix] 3)", () => {
  // Brent's search stops at once when a trial is exactly on the target. The bracket left over then, up
  // to the whole step, was reported as the time error: y(2) = 77.311153 ± 12.7.
  it("dy/dt = -0.1(y - 20), y(0) = 90: y(t) for every quarter of a unit, with the ± of the integration and no more", () => {
    for (let k = -79; k <= 79; k++) {
      if (k === 0) continue;
      const t = k / 4;
      const r = querySolution(cooling, { x: 0, y: 90 }, { kind: "x", value: t }, { tSpan: 20, stopBox: WIDE });
      expect(r.hits, `t = ${t}`).toHaveLength(1);
      const [h] = r.hits;
      expect(Math.abs(h.y - cooled(t)), `t = ${t}: y = ${h.y}`).toBeLessThanOrEqual(h.error.position);
      expect(h.error.position, `t = ${t}`).toBeLessThanOrEqual(tightError(h));
    }
  });

  it("x'' = 0 from x = 0 at speed 1: x = c at t = c, a solved time that still carries its ±", () => {
    const uniform = compileSystem({ f: "y", g: "0" });
    for (const c of [0.5, 1, 2, 3, 7.25, 12, -4]) {
      const r = querySolution(uniform, { x: 0, y: 1 }, { kind: "x", value: c }, { tSpan: 20, stopBox: STOP });
      expect(r.hits, `x = ${c}`).toHaveLength(1);
      const [h] = r.hits;
      expect(Math.abs(h.t - c), `x = ${c}`).toBeLessThanOrEqual(timeUncertainty(h));
      expect(timeUncertainty(h), `x = ${c}`).toBeGreaterThan(0);
      expect(timeUncertainty(h), `x = ${c}`).toBeLessThanOrEqual(tightError(h));
    }
  });
});

describe("querySolution: a target next to a stored point ([core-fix] 3)", () => {
  it("dy/dt = 0.3y, y(0) = 1 at values 1e-9 to 1e-6 away from the stored ones: t = ln(y)/0.3, without the whole step as its ±", () => {
    // The stored value and the one found by integrating that step again differ by about 1e-7. A target
    // between the two is at the stored time to that gap over the rate, not to the length of the step.
    const growth = compileSystem({ f: "1", g: "0.3*y", variables: "ty" });
    const ask = (kind: "x" | "y", value: number) => querySolution(growth, { x: 0, y: 1 }, { kind, value }, { tSpan: 12, stopBox: WIDE });
    for (const { y } of ask("x", 11).forward.points.slice(1, -1)) {
      for (const e of [1e-9, 1e-8, 3e-8, 1e-7, 3e-7, 1e-6, -1e-9, -1e-8, -3e-8, -1e-7, -3e-7, -1e-6]) {
        const value = y * (1 + e);
        const { hits } = ask("y", value);
        expect(hits, `y = ${value}`).toHaveLength(1);
        expect(Math.abs(hits[0].x - Math.log(value) / 0.3), `y = ${value}`).toBeLessThanOrEqual(hits[0].error.position);
        expect(hits[0].error.position, `y = ${value}`).toBeLessThanOrEqual(1.1 * tightError(hits[0]));
      }
    }
  });
});

describe("querySolution: a short re-integration is not an arrival at an equilibrium ([core-fix] 4)", () => {
  // The equilibrium rule compares the speed with the problem's size PER UNIT OF THE RUN'S OWN SPAN. A
  // re-integration over a fraction of a step has a tiny span, so a solution that was still moving
  // "stood still" there, and the search went on from the wrong point.
  const damped = compileSystem({ f: "y", g: "-0.3*y - x" });
  const w = Math.sqrt(1 - 0.15 ** 2);

  it("x'' + 0.3x' + x = 0, x(0) = 1, x'(0) = 0: every zero up to t = 100", () => {
    // x = e^(-0.15t) (cos wt + (0.15/w) sin wt), zero where tan wt = -w/0.15: wt = pi/2 + atan(0.15/w) + k pi.
    const zeros = Array.from({ length: 31 }, (_, k) => (Math.PI / 2 + Math.atan(0.15 / w) + k * Math.PI) / w);
    expect(zeros[30]).toBeLessThan(100);
    const r = querySolution(damped, { x: 1, y: 0 }, { kind: "x", value: 0 }, { tSpan: 100, stopBox: STOP });
    const hits = r.hits.filter((h) => h.t > 0);
    expect(hits).toHaveLength(31);
    hits.forEach((h, k) => {
      expect(Math.abs(h.t - zeros[k]), `zero ${k} at ${h.t}, expected ${zeros[k]} ± ${timeUncertainty(h)}`).toBeLessThanOrEqual(timeUncertainty(h));
      expect(Math.abs(h.t - zeros[k]), `zero ${k} at ${h.t}, expected ${zeros[k]}`).toBeLessThan(0.01);
    });
  });

  it("a time the solution was followed to is reached: x(116) of the same solution", () => {
    // With a box 400 wide the direction itself (span 200) stops at speed 1e-8 x 400/200 = 2e-8, after
    // t = 116, where the amplitude is e^-17.4 = 2.8e-8. The run to t = 116 used 1e-8 x 400/116 = 3.4e-8.
    const box: Box = { x: { min: -200, max: 200 }, y: { min: -200, max: 200 } };
    const r = querySolution(damped, { x: 1, y: 0 }, { kind: "time", value: 116 }, { tSpan: 200, stopBox: box });
    expect(r.forward.status).toBe("reached_equilibrium");
    expect(r.forward.tEnd).toBeGreaterThan(116);
    expect(r.note).toBe("ok");
    const x = Math.exp(-0.15 * 116) * (Math.cos(w * 116) + (0.15 / w) * Math.sin(w * 116));
    expect(Math.abs(r.hits[0].x - x)).toBeLessThanOrEqual(r.hits[0].error.position);
  });
});

describe("querySolution: a solution never reaches a constant solution it approaches ([core-fix] 5)", () => {
  // Two solutions never meet (uniqueness). Near a constant solution the numerical one ends up within a
  // few roundings of it, on either side or exactly on it, and those roundings were listed as crossings.
  it("cooling to 20, growth to 10, a mixture filling to 1: the limit is not reached, for any span", () => {
    for (const tSpan of [20, 50, 100, 400]) {
      // y = 20 + 70 e^(-2t), y = 10/(1 + 9 e^(-2t)), y = 1 - e^(-5t), 0.98 from v = 0.98 (1 - e^(-10t)).
      expect(firstOrder("-2*(y - 20)", 90, 20, tSpan).note, `cooling, span ${tSpan}`).toBe("not_reached_in_span");
      expect(firstOrder("2*y*(1 - y/10)", 1, 10, tSpan).note, `logistic, span ${tSpan}`).toBe("not_reached_in_span");
      expect(firstOrder("-5*(y - 1)", 0, 1, tSpan).note, `mixture, span ${tSpan}`).toBe("not_reached_in_span");
      expect(firstOrder("9.8 - 10*y", 0, 0.98, tSpan).note, `falling with drag, span ${tSpan}`).toBe("not_reached_in_span");
    }
  });

  it("a limit that is no round number (pi for dy/dt = sin y, sqrt 2 for 2 - y²), a limit of 0, and a decay that underflows", () => {
    expect(firstOrder("sin(y)", 1, Math.PI, 100).note).toBe("not_reached_in_span");
    expect(firstOrder("2 - y^2", 0, Math.SQRT2, 100).note).toBe("not_reached_in_span");
    // dy/dt = 1 - e^y from 1: e^(-y) = 1 - (1 - 1/e) e^(-t), so y > 0 for every t.
    expect(firstOrder("1 - exp(y)", 1, 0, 100).note).toBe("not_reached_in_span");
    // 5 e^(-2t) is below the smallest double from t = 373 on, and still not 0.
    expect(firstOrder("-2*y", 5, 0, 400).note).toBe("not_reached_in_span");
  });

  it("a limit far inside a wide box: logistic growth to 10 with y = 0, another constant solution, on the way out", () => {
    const wide: Box = { x: { min: -2000, max: 2000 }, y: { min: -2000, max: 2000 } };
    for (const tSpan of [20, 100, 1000]) {
      const r = querySolution(compileSystem({ f: "1", g: "2*y*(1 - y/10)", variables: "ty" }), { x: 0, y: 1 }, { kind: "y", value: 10 }, { tSpan, stopBox: wide });
      expect(r.note, `span ${tSpan}`).toBe("not_reached_in_span");
    }
  });

  it("a limit under a force that dies out: (1 - e^-t)(1 - e^-2t) is below 1 and still rising at every t > 0", () => {
    // x'' + 3x' + 2x = 2 + 2e^(-3t) from rest. With a = e^-t: x = (1 - a)(1 - a²) and x' = a(1 - a)(1 + 3a), so
    // x' = 0 at the start alone, and x = 1 where a² - a - 1 = 0: a = (1 + sqrt 5)/2, before the start.
    const forced = compileSystem({ f: "y", g: "2 + 2*exp(-3*t) - 3*y - 2*x" });
    for (const tSpan of [5, 20, 50, 100, 300, 1000]) {
      const ask = (kind: "x" | "y", value: number) => querySolution(forced, { x: 0, y: 0 }, { kind, value }, { tSpan, stopBox: STOP });
      expectTimes(ask("x", 1).hits, [-Math.log((1 + Math.sqrt(5)) / 2)], 1e-3);
      expect(ask("y", 0).note, `x' = 0, span ${tSpan}`).toBe("target_is_start");
    }
  });

  it("the same with one order less: dy/dt = 1 - y + e^-t from 2 is 1 + (1 + t)e^-t, which passes 1 at t = -1 only", () => {
    for (const tSpan of [20, 50, 100, 300, 1000]) expectTimes(firstOrder("1 - y + exp(-t)", 2, 1, tSpan).hits, [-1], 1e-3, true);
  });

  it("a constant push switched on at t = 1: x'' + 7x' + 12x = 12 from rest is 1 - 4e^(-3(t-1)) + 3e^(-4(t-1)), below 1", () => {
    const on = compileSystem({ f: "y", g: "(t < 1 ? 0 : 12) - 7*y - 12*x" });
    for (const tSpan of [20, 50, 100, 500]) {
      const r = querySolution(on, { x: 0, y: 0 }, { kind: "x", value: 1 }, { tSpan, stopBox: STOP });
      expect(r.note, `span ${tSpan}`).toBe("not_reached_in_span");
    }
    // Switched off at t = 1 instead, x decays to 0 from above, down to where doubles end (t = 250).
    const off = compileSystem({ f: "y", g: "(t < 1 ? 12 : 0) - 7*y - 12*x" });
    const r = querySolution(off, { x: 0, y: 0 }, { kind: "x", value: 0 }, { tSpan: 500, stopBox: STOP });
    expect(r.note).toBe("target_is_start");
  });

  it("a small but lasting swing around the value is no rest: x'' + x = 1e-9 sin 2t crosses 0 at every multiple of pi", () => {
    // From x = 0, x' = 1e-9: x = 1e-9 (5 sin t - sin 2t)/3 = 1e-9 sin t (5 - 2 cos t)/3.
    const small = compileSystem({ f: "y", g: "1e-9*sin(2*t) - x" });
    const r = querySolution(small, { x: 0, y: 1e-9 }, { kind: "x", value: 0 }, { tSpan: 10, stopBox: STOP });
    expect(r.hits).toHaveLength(7);
    r.hits.forEach((h, k) => expect(Math.abs(h.t - (k - 3) * Math.PI), `zero ${k}`).toBeLessThanOrEqual(timeUncertainty(h)));
  });

  it("a planar system: x' = 1 - x with a clock in y' runs to x = 1 and never gets there", () => {
    const r = querySolution(compileSystem({ f: "1 - x", g: "cos(t)" }), { x: 0, y: 0 }, { kind: "x", value: 1 }, { tSpan: 100, stopBox: STOP });
    expect(r.note).toBe("not_reached_in_span");
  });

  it("starting on the constant solution: the start is the whole answer", () => {
    for (const [g, c] of [["-2*(y - 20)", 20], ["sin(y)", 0], ["2*y*(1 - y/10)", 10]] as const) {
      const r = firstOrder(g, c, c, 50);
      expect(r.note, g).toBe("target_is_start");
      expect(r.hits, g).toHaveLength(1);
    }
  });

  it("values next to the limit are reached when the formula says so: y = 20 + d at t = ln(70/d)/2", () => {
    for (const d of [1, 1e-2, 1e-3, 1e-4]) {
      const r = firstOrder("-2*(y - 20)", 90, 20 + d);
      expect(r.hits, `d = ${d}`).toHaveLength(1);
      expect(Math.abs(r.hits[0].x - Math.log(70 / d) / 2), `d = ${d}`).toBeLessThan(0.01);
      expect(firstOrder("-2*(y - 20)", 90, 20 - d).note, `d = -${d}`).toBe("not_reached_in_span");
    }
  });

  it("what does reach the value is still reported: a pass at rate 0, an arrival in finite time, a limit that is switched off", () => {
    // dy/dt = 3t², y(0) = -1: y = t³ - 1 passes 0 at t = 1; from y(0) = 0 at t = 0 it is y = t³, at rate 0.
    expect(firstOrder("3*t^2", -1, 0).hits).toHaveLength(1);
    const cube = querySolution(compileSystem({ f: "1", g: "3*t^2", variables: "ty" }), { x: -1, y: -1 }, { kind: "y", value: 0 }, { tSpan: 20, stopBox: WIDE });
    expect(cube.hits).toHaveLength(1);
    expect(Math.abs(cube.hits[0].x)).toBeLessThan(1e-3);
    // dy/dt = -2 sqrt(|y|), y(0) = 1: y = (1 - t)² is 0 at t = 1. y = 0 is a constant solution, but the
    // field is not Lipschitz there, and the solution does arrive.
    const tank = firstOrder("-2*sqrt(abs(y))", 1, 0);
    expect(tank.hits).toHaveLength(1);
    expect(Math.abs(tank.hits[0].x - 1)).toBeLessThan(1e-3);
    // Arrivals after which the solution stays there are listed once: y^(2/3) = 1 - 2t is 0 at t = 1/2, and
    // sin t is 1 at pi/2, where sqrt(1 - y²) stops being defined.
    for (const tSpan of [5, 20, 100]) {
      expectTimes(firstOrder("-3*sign(y)*abs(y)^(1/3)", 1, 0, tSpan).hits, [0.5], 1e-3, true);
      expectTimes(firstOrder("sqrt(1 - y^2)", 0, 1, tSpan).hits, [Math.PI / 2], 1e-3, true);
    }
    // The surroundings drop from 20 to 5 at t = 30: y = 20 + 70 e^(-2t) is above 20 until then and passes
    // it right after (within 70 e^-60 / 30 of 30).
    const switched = firstOrder("t < 30 ? -2*(y - 20) : -2*(y - 5)", 90, 20, 50);
    expect(switched.hits).toHaveLength(1);
    expect(Math.abs(switched.hits[0].x - 30)).toBeLessThanOrEqual(switched.hits[0].error.position);
    expect(Math.abs(switched.hits[0].x - 30)).toBeLessThan(0.01);
  });
});

describe("querySolution: the coordinate turns around inside one step ([core-fix] 6)", () => {
  // A step ends on both sides of the value's two crossings: no sign change between the stored points.
  // Where the solution is nearly a polynomial a step is up to a quarter of the span.
  const ball = compileSystem({ f: "y", g: "-9.8" });
  const SKY: Box = { x: { min: -200, max: 200 }, y: { min: -200, max: 200 } };
  const thrown = (v0: number, height: number, tSpan = 20) => querySolution(ball, { x: 0, y: v0 }, { kind: "x", value: height }, { tSpan, stopBox: SKY });

  it("a ball thrown up at 10 m/s passes every height up to 100/19.6 = 5.102 m twice, at t = (10 ± sqrt(100 - 19.6h))/9.8", () => {
    for (let k = 1; k <= 102; k++) {
      const height = k / 20;
      const s = Math.sqrt(100 - 19.6 * height);
      const r = thrown(10, height);
      expect(r.note, `h = ${height}`).toBe("ok");
      expectTimes(r.hits, [(10 - s) / 9.8, (10 + s) / 9.8], 0.01);
      r.hits.forEach((h, i) => expect(Math.abs(h.y - (i === 0 ? s : -s)), `h = ${height}: speed ${h.y}`).toBeLessThanOrEqual(h.error.position));
    }
  });

  it("the top itself is reached once: 4.9 m at t = 1 for 9.8 m/s; a height above it never", () => {
    // Any span that contains the top (and the steps it leads to) gives the same answer, also one that ends there.
    for (const tSpan of [1, 1.01, 1.5, 2, 5, 7, 20, 50, 100]) {
      const r = thrown(9.8, 4.9, tSpan);
      expect(r.note, `span ${tSpan}`).toBe("ok");
      expectTimes(r.hits, [1], 0.01);
      expect(Math.abs(r.hits[0].x - 4.9)).toBeLessThanOrEqual(r.hits[0].error.position);
      expect(Math.abs(r.hits[0].y)).toBeLessThanOrEqual(r.hits[0].error.position);
      for (const above of [4.901, 4.95, 5]) expect(thrown(9.8, above, tSpan).note, `${above} m, span ${tSpan}`).toBe("not_reached_in_span");
    }
  });

  it("back at the start within the first step: 0.1 m/s up, down again at t = 0.2/9.8, the top v0²/19.6 at t = v0/9.8 once", () => {
    const r = thrown(0.1, 0);
    expectTimes(r.hits, [0, 0.2 / 9.8], 0.01);
    for (const v0 of [0.01, 0.1, 0.2]) expectTimes(thrown(v0, (v0 * v0) / 19.6).hits, [v0 / 9.8], 0.01);
  });

  it("x'' = -k x from rest at 1 is back at 1 after every turn and at -1 half a turn later, as long as it is followed", () => {
    for (const [k, tSpan] of [[1, 20], [1, 100], [4, 50], [25, 20]]) {
      const turn = (2 * Math.PI) / Math.sqrt(k);
      const spring = compileSystem({ f: "y", g: `-${k}*x` });
      const ask = (value: number) => querySolution(spring, { x: 1, y: 0 }, { kind: "x", value }, { tSpan, stopBox: STOP });
      const times = (shift: number) => Array.from({ length: 2001 }, (_, i) => (i - 1000 + shift) * turn).filter((t) => Math.abs(t) <= tSpan);
      expectTimes(ask(1).hits, times(0), 0.05);
      expectTimes(ask(-1).hits, times(0.5), 0.05);
      expect(ask(1).note).toBe("possibly_more_beyond_span");
      for (const value of [1.0005, -1.0005, 1.1]) expect(ask(value).note, `k = ${k}, x = ${value}`).toBe("not_reached_in_span");
    }
  });

  it("a push from rest: x'' = 1 - x from (0, 0) is x = 1 - cos t, back at 0 after every turn, at 2 halfway", () => {
    const pushed = compileSystem({ f: "y", g: "1 - x" });
    const ask = (value: number) => querySolution(pushed, { x: 0, y: 0 }, { kind: "x", value }, { tSpan: 20, stopBox: STOP });
    expectTimes(ask(0).hits, [-3, -2, -1, 0, 1, 2, 3].map((n) => 2 * Math.PI * n), 0.05);
    expectTimes(ask(2).hits, [-5, -3, -1, 1, 3, 5].map((n) => Math.PI * n), 0.05);
    expect(ask(-0.001).note).toBe("not_reached_in_span");
    expect(ask(2.001).note).toBe("not_reached_in_span");
  });

  it("dy/dt = cos t from 0 is sin t: 1 at pi/2 + 2 pi n; dy/dt = sin t from 0 is 1 - cos t: 0 at 2 pi n", () => {
    expectTimes(firstOrder("cos(t)", 0, 1).hits, [-3, -2, -1, 0, 1, 2].map((n) => Math.PI / 2 + 2 * Math.PI * n), 0.05, true);
    expectTimes(firstOrder("sin(t)", 0, 0).hits, [-3, -2, -1, 0, 1, 2, 3].map((n) => 2 * Math.PI * n), 0.05, true);
    expect(firstOrder("cos(t)", 0, 1.001).note).toBe("not_reached_in_span");
  });

  it("two turning points in one step: dy/dt = t² - 5t + 6 from 0 is 4.6 three times", () => {
    // t³/3 - 5t²/2 + 6t = 4.6; with t = 5/2 + u: 4u³ - 3u = 1/5, so u = cos((acos(1/5) + 2 pi n)/3).
    const times = [0, 1, 2].map((n) => 2.5 + Math.cos((Math.acos(0.2) + 2 * Math.PI * n) / 3)).sort((a, b) => a - b);
    for (const tSpan of [20, 10, 50]) expectTimes(firstOrder("t^2 - 5*t + 6", 0, 4.6, tSpan).hits, times, 0.01, true);
  });

  it("three turning points: dy/dt = (t - 1)(t - 2)(t - 3) from 9/4 is ((t - 1)(t - 3))²/4", () => {
    const ask = (value: number) => firstOrder("(t - 1)*(t - 2)*(t - 3)", 9 / 4, value);
    // ((t - 2)² - 1)² = 4c: (t - 2)² = 1 ± 2 sqrt(c).
    const four = [1, -1].flatMap((s) => [1, -1].map((u) => 2 + s * Math.sqrt(1 + u * 2 * Math.sqrt(0.1)))).sort((a, b) => a - b);
    expectTimes(ask(0.1).hits, four, 0.01, true);
    // It touches 0 at t = 1 and t = 3, and 1/4 at t = 2 between two crossings.
    expectTimes(ask(0).hits, [1, 3], 0.05, true);
    expectTimes(ask(0.25).hits, [2 - Math.SQRT2, 2, 2 + Math.SQRT2], 0.05, true);
    expect(ask(-0.001).note).toBe("not_reached_in_span");
  });

  it("steps far shorter than the turn: x = sin t next to a component that decays 300 times faster", () => {
    const r = querySolution(compileSystem({ f: "cos(t)", g: "-300*(y - x)" }), { x: 0, y: 0 }, { kind: "x", value: 1 }, { tSpan: 10, stopBox: STOP });
    expectTimes(r.hits.filter((h) => h.t > 0), [Math.PI / 2, (5 * Math.PI) / 2], 0.05);
  });

  it("t itself can turn on a differential form: t dt + y dy = 0 from (0, 1) is the unit circle, t = 1 only at (1, 0)", () => {
    const circle = compileSystem({ f: "y", g: "-(t)", variables: "ty" });
    const r = querySolution(circle, { x: 0, y: 1 }, { kind: "x", value: 1 }, { tSpan: 3, stopBox: STOP });
    expect(r.hits).toHaveLength(1);
    expect(Math.abs(r.hits[0].x - 1)).toBeLessThanOrEqual(r.hits[0].error.position);
    expect(Math.abs(r.hits[0].y)).toBeLessThanOrEqual(r.hits[0].error.position);
    expect(r.hits[0].error.position).toBeLessThan(0.05);
  });
});
