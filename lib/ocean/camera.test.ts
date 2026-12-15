import { describe, expect, it } from "vitest";
import { approachCamera, BUOY_HALF_WIDTH, CLOSE_UP_MARGIN, closeUpCamera, unionCamera, viewBounds, type Camera } from "./camera";
import { coriolis, freeDisplacement } from "./physics";

// Expectations derived by hand: without friction the buoy released with w0 = u + i v moves on the
// circle of radius R = 3.6 |w0| / |f| km about release + 3.6 w0 / (i f) = release + (3.6 v / f, -3.6 u / f),
// clockwise for f > 0 (angle th(t) = th0 - f t); with f = 0 it moves on the line release + 3.6 w0 t.

describe("approachCamera", () => {
  const a: Camera = { cx: 0, cy: 0, halfWidth: 400 };
  const b: Camera = { cx: 30, cy: -20, halfWidth: 25 };

  it("is a at s = 0, b at s = 1, the midpoint and the geometric mean of the widths at s = 1/2", () => {
    const zero = approachCamera(a, b, 0);
    expect(zero.cx).toBe(0);
    expect(zero.cy).toBe(0);
    expect(zero.halfWidth).toBeCloseTo(400, 12); // through exp(log 400): equal up to rounding
    const one = approachCamera(a, b, 1);
    expect(one.cx).toBe(30);
    expect(one.cy).toBe(-20);
    expect(one.halfWidth).toBeCloseTo(25, 12);
    const half = approachCamera(a, b, 0.5);
    expect(half.cx).toBe(15);
    expect(half.cy).toBe(-10);
    expect(half.halfWidth).toBeCloseTo(Math.sqrt(400 * 25), 10); // 100
  });

  it("does not depend on the frame rate: two steps of dt are one step of 2 dt", () => {
    // With s = 1 - e^(-dt/tau) the remaining gap is multiplied by e^(-dt/tau) per step, in log width too.
    const tau = 0.42;
    const step = (c: Camera, dt: number) => approachCamera(c, b, 1 - Math.exp(-dt / tau));
    const twice = step(step(a, 1 / 120), 1 / 120);
    const once = step(a, 2 / 120);
    expect(twice.cx).toBeCloseTo(once.cx, 10);
    expect(twice.cy).toBeCloseTo(once.cy, 10);
    expect(twice.halfWidth).toBeCloseTo(once.halfWidth, 9);
  });

  it("closes the gap with time constant tau: after 1 s of 60 Hz frames the log-width gap is e^(-1/0.42) of the start", () => {
    let c = a;
    for (let i = 0; i < 60; i++) c = approachCamera(c, b, 1 - Math.exp(-1 / 60 / 0.42));
    const gap0 = Math.log(400 / 25);
    expect(Math.log(c.halfWidth / 25)).toBeCloseTo(gap0 * Math.exp(-1 / 0.42), 9);
  });
});

describe("closeUpCamera", () => {
  const aspect = 768 / 600;

  it("at 30N centres the whole inertial circle (radius 13.7 km) and keeps the close-up width", () => {
    const f = coriolis(30);
    const R = 3.6 / f; // w0 = 1: 13.71 km
    const cam = closeUpCamera(0, 0, 1, 0, f, 72, aspect); // 72 h > the 23.93 h period
    expect(cam.cx).toBeCloseTo(0, 9);
    expect(cam.cy).toBeCloseTo(-R, 9);
    expect(cam.halfWidth).toBe(BUOY_HALF_WIDTH);
    // A release elsewhere moves the frame with it.
    const moved = closeUpCamera(10, -5, 1, 0, f, 36, aspect);
    expect(moved.cx).toBeCloseTo(10, 9);
    expect(moved.cy).toBeCloseTo(-5 - R, 9);
  });

  it("in the south (f < 0) the circle is on the other side: centre 3.6 w0 / (i f) = (0, +R) for w0 = 1", () => {
    const f = coriolis(-30);
    const cam = closeUpCamera(0, 0, 1, 0, f, 72, aspect);
    expect(cam.cx).toBeCloseTo(0, 9);
    expect(cam.cy).toBeCloseTo(3.6 / -f, 9);
  });

  it("at 4N frames the 151-degree arc travelled in 72 h instead of the 98 km circle's centre", () => {
    const f = coriolis(4); // 0.0366 / h, period 171 h
    const R = 3.6 / f; // 98.3 km
    // Centre (0, -R); the release is at angle pi/2 and the buoy turns clockwise to th1 = pi/2 - 72 f.
    const th1 = Math.PI / 2 - 72 * f; // -1.066 rad: the arc passes east (angle 0), not south (-pi/2)
    expect(th1).toBeGreaterThan(-Math.PI / 2);
    expect(th1).toBeLessThan(0);
    const xMin = 0; // the release (cos th1 > 0, so the end is east of it)
    const xMax = R; // the eastmost point of the circle, at angle 0
    const yMax = 0; // the release, the top of the circle
    const yMin = -R + R * Math.sin(th1);
    const cam = closeUpCamera(0, 0, 1, 0, f, 72, aspect);
    expect(cam.cx).toBeCloseTo((xMin + xMax) / 2, 9);
    expect(cam.cy).toBeCloseTo((yMin + yMax) / 2, 9);
    const halfW = (xMax - xMin) / 2;
    const halfH = (yMax - yMin) / 2;
    expect(cam.halfWidth).toBeCloseTo(CLOSE_UP_MARGIN * Math.max(halfW, halfH * aspect), 9);
    expect(cam.halfWidth).toBeGreaterThan(BUOY_HALF_WIDTH);
  });

  it("on the equator (f = 0) frames the straight 259 km path", () => {
    const cam = closeUpCamera(0, 0, 1, 0, 0, 72, aspect); // 3.6 km/h for 72 h
    expect(cam.cx).toBeCloseTo(129.6, 9);
    expect(cam.cy).toBe(0);
    expect(cam.halfWidth).toBeCloseTo(CLOSE_UP_MARGIN * 129.6, 9);
  });

  it("a buoy at rest is framed at its place with the close-up width", () => {
    expect(closeUpCamera(3, 4, 0, 0, coriolis(20), 72, aspect)).toEqual({ cx: 3, cy: 4, halfWidth: BUOY_HALF_WIDTH });
    expect(closeUpCamera(3, 4, 0, 0, coriolis(1), 72, aspect)).toEqual({ cx: 3, cy: 4, halfWidth: BUOY_HALF_WIDTH });
  });

  it("does not depend on k, and keeps the buoy in view for 72 h at every latitude and friction", () => {
    const w = 768;
    const h = 600;
    for (const [u, v] of [
      [1, 0],
      [-0.3, 0.8],
    ]) {
      for (const lat of [-60, -30, -4, 0, 1, 2, 4, 6, 8, 10, 15, 30, 60, 90]) {
        const f = coriolis(lat);
        const cam = closeUpCamera(0, 0, u, v, f, 72, w / h);
        const b = viewBounds(cam, w, h);
        for (const k of [0, 0.01, 0.03, 0.05, 0.15]) {
          for (let t = 0; t <= 72; t += 0.25) {
            const d = freeDisplacement({ re: u, im: v }, { k, f }, t);
            expect(d.re).toBeGreaterThanOrEqual(b.xMin);
            expect(d.re).toBeLessThanOrEqual(b.xMax);
            expect(d.im).toBeGreaterThanOrEqual(b.yMin);
            expect(d.im).toBeLessThanOrEqual(b.yMax);
          }
        }
      }
    }
  });
});

describe("round 15: the lecture's sea windows", () => {
  it("unionCamera is the smallest camera of the aspect that shows every view", () => {
    // Aspect 2: views [-10, 10] x [-5, 5] and [20, 40] x [-5, 5] -> x in [-10, 40], half-width 25.
    expect(unionCamera([{ cx: 0, cy: 0, halfWidth: 10 }, { cx: 30, cy: 0, halfWidth: 10 }], 2)).toEqual({ cx: 15, cy: 0, halfWidth: 25 });
    // Stacked views: y in [-5, 45], a half-height of 25 needs a half-width of 50 at aspect 2.
    expect(unionCamera([{ cx: 0, cy: 0, halfWidth: 10 }, { cx: 0, cy: 40, halfWidth: 10 }], 2)).toEqual({ cx: 0, cy: 20, halfWidth: 50 });
    expect(unionCamera([{ cx: 3, cy: -4, halfWidth: 7 }], 1.6)).toEqual({ cx: 3, cy: -4, halfWidth: 7 });
  });

  it("closeUpCamera takes a smaller floor for small windows and is unchanged without one", () => {
    // 60° N: |f| = 2Ω sin 60° = 0.4546913 1/h, inertial radius 3.6 / |f| = 7.9175 km; 48 h is several
    // whole turns, so the frame is the circle's box with the margin: 1.2 · 7.9175 = 9.501 km at aspect 1.
    const f60 = 2 * 7.2921159e-5 * 3600 * Math.sin(Math.PI / 3);
    const R = 3.6 / f60;
    expect(closeUpCamera(0, 0, 1, 0, f60, 48, 1).halfWidth).toBe(BUOY_HALF_WIDTH);
    expect(closeUpCamera(0, 0, 1, 0, f60, 48, 1, 12).halfWidth).toBe(12);
    expect(closeUpCamera(0, 0, 1, 0, f60, 48, 1, 0).halfWidth).toBeCloseTo(CLOSE_UP_MARGIN * R, 12);
    expect(CLOSE_UP_MARGIN * R).toBeCloseTo(9.501, 3);
  });
});
