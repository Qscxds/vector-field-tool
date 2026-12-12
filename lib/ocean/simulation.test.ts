/**
 * Derived expectations (rule 7):
 * - After the storm the buoy obeys the homogeneous equation from u = 1, v = 0 (the calibration), so
 *   six hours later its velocity and its displacement SINCE t = 0 are the presentation's table.
 * - The south is the mirror image: u(t) is the same, v(t) and y(t) change sign.
 * - A free run's field is w0(x, y) e^{-(k + i f) t} node by node.
 * - Bilinear sampling returns a node's own value at the node and zero off the map.
 */
import { describe, expect, it } from "vitest";
import { coriolis, decayFactor } from "./physics";
import { cellCount, GRID, influenceWindow, velocityAt } from "./run";
import { hemisphereData, prepareRun, wakeField } from "./simulation";
import { forcingAt } from "./storm";

describe("a storm run", () => {
  const run = prepareRun({ kind: "storm", k: 0.03, lat: 30 });

  it("is at rest before the wind arrives", () => {
    const b = run.buoyAt(run.forcingStart - 1);
    expect(b).toMatchObject({ u: 0, v: 0, x: 0, y: 0, fx: 0, fy: 0 });
    expect(run.phaseAt(run.forcingStart - 1)).toBe("before");
    // Scene 1 pauses exactly at forcingStart, where the push is still zero: the sea is at rest there.
    expect(run.phaseAt(run.forcingStart)).toBe("before");
    const atStart = run.buoyAt(run.forcingStart);
    expect([atStart.u, atStart.v, atStart.fx, atStart.fy]).toEqual([0, 0, 0, 0]);
    expect(run.phaseAt(run.forcingStart + 1)).toBe("during");
    expect(run.phaseAt(0)).toBe("after");
  });

  it("feels the push only during the storm", () => {
    const mid = run.buoyAt(run.forcingStart / 2);
    expect(Math.hypot(mid.fx, mid.fy)).toBeGreaterThan(0);
    const after = run.buoyAt(0.5);
    expect([after.fx, after.fy]).toEqual([0, 0]);
  });

  it("reproduces the hour 6 table after the wind stops", () => {
    const at0 = run.buoyAt(0);
    const at6 = run.buoyAt(6);
    expect(at0.u).toBeCloseTo(1, 12);
    expect(at0.v).toBeCloseTo(0, 12);
    expect(at6.u.toFixed(3)).toBe("-0.004");
    expect(at6.v.toFixed(3)).toBe("-0.835");
    expect((at6.x - at0.x).toFixed(2)).toBe("12.86");
    expect((at6.y - at0.y).toFixed(2)).toBe("-12.29");
  });

  it("is mirrored in the Southern Hemisphere", () => {
    const south = prepareRun({ kind: "storm", k: 0.03, lat: -30 });
    expect(south.forcingStart).toBeCloseTo(run.forcingStart, 12);
    for (const t of [-15, -7.5, -1, 0, 4, 20]) {
      const n = run.buoyAt(t);
      const s = south.buoyAt(t);
      expect(s.u).toBeCloseTo(n.u, 12);
      expect(s.v).toBeCloseTo(-n.v, 12);
      expect(s.x).toBeCloseTo(n.x, 10);
      expect(s.y).toBeCloseTo(-n.y, 10);
    }
  });

  it("leaves the map at rest outside the storm's window", () => {
    const d = hemisphereData("north");
    const win = influenceWindow(d.storm, GRID)!;
    const out = [1, 1];
    for (let j = 0; j < GRID.ny; j += 5) {
      for (let i = 0; i < GRID.nx; i += 4) {
        forcingAt(d.storm, GRID.x0 + i * GRID.d, GRID.y0 + j * GRID.d, win.start - 0.01, out);
        expect(out).toEqual([0, 0]);
      }
    }
    const field = new Float32Array(2 * cellCount(GRID));
    run.fieldAt(win.start - 0.01, field);
    expect(field.every((v) => v === 0)).toBe(true);
  });

  it("moves the water at the buoy's node like the buoy (a coarser step of the same equation)", () => {
    const field = new Float32Array(2 * cellCount(GRID));
    const out = [0, 0];
    for (const t of [-12, -4, 0, 6, 30]) {
      run.fieldAt(t, field);
      velocityAt(field, GRID, 0, 0, out);
      const b = run.buoyAt(t);
      // Steps of 0.2 h against 0.01 h, both exact for linear forcing: they differ by the curvature of
      // the push over a step, a few thousandths of a m/s at most.
      expect(Math.abs(out[0] - b.u)).toBeLessThan(5e-3);
      expect(Math.abs(out[1] - b.v)).toBeLessThan(5e-3);
    }
  });
});

describe("a free run", () => {
  it("starts from u = 1, v = 0 and decays as e^{-(k + i f) t} everywhere", () => {
    const p = { k: 0.05, lat: 30 };
    const run = prepareRun({ kind: "free", ...p });
    expect(run.buoyAt(0)).toMatchObject({ u: 1, v: 0, x: 0, y: 0 });
    const w0 = wakeField("north");
    const field = new Float32Array(w0.length);
    run.fieldAt(9, field);
    const m = decayFactor({ k: 0.05, f: coriolis(30) }, 9);
    for (const q of [0, 2 * 1700, 2 * 3000]) {
      expect(field[q]).toBeCloseTo(w0[q] * m.re - w0[q + 1] * m.im, 6);
      expect(field[q + 1]).toBeCloseTo(w0[q] * m.im + w0[q + 1] * m.re, 6);
    }
  });

  it("uses the mirrored wake in the south", () => {
    const n = wakeField("north");
    const s = wakeField("south");
    const node = (i: number, j: number) => 2 * (j * GRID.nx + i);
    expect(s[node(10, 3)]).toBe(n[node(10, GRID.ny - 1 - 3)]);
    expect(s[node(10, 3) + 1]).toBe(-n[node(10, GRID.ny - 1 - 3) + 1]);
  });
});

describe("bilinear sampling", () => {
  it("returns the node value at a node and zero off the map", () => {
    const w0 = wakeField("north");
    const out = [0, 0];
    const i = 20;
    const j = 30;
    velocityAt(w0, GRID, GRID.x0 + i * GRID.d, GRID.y0 + j * GRID.d, out);
    expect(out[0]).toBe(w0[2 * (j * GRID.nx + i)]);
    velocityAt(w0, GRID, 10000, 0, out);
    expect(out).toEqual([0, 0]);
  });
});
