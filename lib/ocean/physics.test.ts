/**
 * Expectations are derived by hand (rule 7):
 * - Ω = 7.2921159e-5 rad/s = 0.262516172 rad/h; f = 2Ω sin φ; the inertial period 2π/|f| = π/(Ω |sin φ|)
 *   is 11.967 h at 90°, 13.819 h at 60°, 23.935 h at 30° (the presentation's table: 11.97, 13.82, 23.93).
 * - The presentation's hour 6 (30° N, k = 0.03 /h, u(0) = 1 m/s, v(0) = 0): w(6) = e^{-0.18} e^{-6 i f},
 *   6 f = 1.5751 rad, so u = 0.8353 cos(1.5751) = -0.0036, v = -0.8353 sin(1.5751) = -0.8353;
 *   z(6) = 3.6 (1 - e^{-6λ})/λ with λ = 0.03 + 0.26252 i gives 12.86 km east, -12.29 km north
 *   (the table: -0.004, -0.835, 0.835 m/s, 12.86 km, -12.29 km).
 * - For F(s) = F0 + G s from rest: w(t) = F0 (1 - e^{-λt})/λ + G (t/λ - (1 - e^{-λt})/λ²)
 *   (integration by parts), which the exact step must reproduce for linear forcing.
 */
import { describe, expect, it } from "vitest";
import {
  bearing,
  cAbs,
  cDiv,
  cExpNeg,
  cMul,
  cSub,
  classifyFlow,
  compassIndex,
  coriolis,
  decayFactor,
  eigenvalues,
  forcedStep,
  freeDisplacement,
  freeVelocity,
  inertialPeriod,
  OMEGA,
  phi1,
  psi,
  stepCoefficients,
  turnsAfter,
  type C,
} from "./physics";

describe("Coriolis parameter and inertial period", () => {
  it("is 2Ω sin φ, zero on the equator, odd in the latitude", () => {
    expect(OMEGA).toBeCloseTo(0.262516172, 9);
    expect(coriolis(90)).toBeCloseTo(2 * OMEGA, 15);
    expect(coriolis(30)).toBeCloseTo(OMEGA, 14);
    expect(coriolis(0)).toBe(0);
    expect(Object.is(coriolis(-0), 0)).toBe(true);
    expect(coriolis(-30)).toBe(-coriolis(30));
  });

  it("reproduces the presentation's period table", () => {
    const period = (lat: number) => inertialPeriod(coriolis(lat))!;
    expect(period(90).toFixed(2)).toBe("11.97");
    expect(period(60).toFixed(2)).toBe("13.82");
    expect(period(30).toFixed(2)).toBe("23.93");
    expect(period(-30).toFixed(2)).toBe("23.93");
    expect(period(-60).toFixed(2)).toBe("13.82");
    expect(inertialPeriod(coriolis(0))).toBeNull();
    // π / (Ω sin φ), the closed form.
    expect(period(30)).toBeCloseTo(Math.PI / (OMEGA * 0.5), 9);
  });
});

describe("eigenvalues and the exact classification of the linear system", () => {
  it("are -k ± i f with eigenvectors (1, i) and (1, -i)", () => {
    const k = 0.03;
    const f = coriolis(30);
    const [l1, l2] = eigenvalues({ k, f });
    expect(l1).toEqual({ re: -k, im: f });
    expect(l2).toEqual({ re: -k, im: -f });
    // A (1, i) = (-k + i f, -f - i k) = λ1 (1, i): second component λ1 · i = -f - i k.
    const second = cMul(l1, { re: 0, im: 1 });
    expect(second.re).toBeCloseTo(-f, 15);
    expect(second.im).toBeCloseTo(-k, 15);
  });

  it("keeps the same SET of eigenvalues when the hemisphere flips", () => {
    const north = eigenvalues({ k: 0.03, f: coriolis(30) });
    const south = eigenvalues({ k: 0.03, f: coriolis(-30) });
    expect(south[0]).toEqual(north[1]);
    expect(south[1]).toEqual(north[0]);
  });

  it("names the four cases of the presentation", () => {
    const f = coriolis(30);
    expect(classifyFlow({ k: 0, f })).toMatchObject({ kind: "center", rotation: "clockwise", halfLife: null });
    expect(classifyFlow({ k: 0.03, f })).toMatchObject({ kind: "spiralSink", rotation: "clockwise" });
    expect(classifyFlow({ k: 0.03, f: -f })).toMatchObject({ kind: "spiralSink", rotation: "counterclockwise" });
    expect(classifyFlow({ k: 0.05, f: 0 })).toMatchObject({ kind: "starSink", rotation: "none", period: null });
    expect(classifyFlow({ k: 0, f: 0 })).toMatchObject({ kind: "frozen", rotation: "none" });
    expect(classifyFlow({ k: 0.03, f }).halfLife).toBeCloseTo(Math.LN2 / 0.03, 12);
  });
});

describe("the free motion (the homogeneous equation)", () => {
  const p = { k: 0.03, f: coriolis(30) };
  const w0: C = { re: 1, im: 0 };

  it("matches the presentation's hour 6 table", () => {
    const w = freeVelocity(w0, p, 6);
    const z = freeDisplacement(w0, p, 6);
    expect(w.re.toFixed(3)).toBe("-0.004");
    expect(w.im.toFixed(3)).toBe("-0.835");
    expect(cAbs(w).toFixed(3)).toBe("0.835");
    expect(z.re.toFixed(2)).toBe("12.86");
    expect(z.im.toFixed(2)).toBe("-12.29");
  });

  it("is the closed form e^{-kt}(cos ft, -sin ft) and 3.6 (1 - e^{-λt}) / λ", () => {
    const t = 6;
    expect(freeVelocity(w0, p, t).re).toBeCloseTo(Math.exp(-0.18) * Math.cos(p.f * t), 14);
    expect(freeVelocity(w0, p, t).im).toBeCloseTo(-Math.exp(-0.18) * Math.sin(p.f * t), 14);
    const lam = { re: p.k, im: p.f };
    const z = cMul({ re: 3.6, im: 0 }, cDiv(cSub({ re: 1, im: 0 }, cExpNeg({ re: lam.re * t, im: lam.im * t })), lam));
    const got = freeDisplacement(w0, p, t);
    expect(got.re).toBeCloseTo(z.re, 12);
    expect(got.im).toBeCloseTo(z.im, 12);
  });

  it("keeps the speed for k = 0 and closes the circle after one period", () => {
    const q = { k: 0, f: coriolis(30) };
    const T = inertialPeriod(q.f)!;
    expect(cAbs(freeVelocity(w0, q, 7.3))).toBeCloseTo(1, 14);
    const z = freeDisplacement(w0, q, T);
    expect(Math.hypot(z.re, z.im)).toBeLessThan(1e-12);
  });

  it("moves in a straight line on the equator with k = 0", () => {
    const z = freeDisplacement(w0, { k: 0, f: 0 }, 10);
    expect(z.re).toBeCloseTo(36, 12);
    expect(z.im).toBe(0);
  });

  it("decays by e^{-kt}", () => {
    const m = decayFactor(p, 10);
    expect(cAbs(m)).toBeCloseTo(Math.exp(-0.3), 14);
  });
});

describe("the exact step", () => {
  it("has continuous φ1 and ψ across the series boundary", () => {
    const inside = { re: 0.0999999, im: 0 };
    const outside = { re: 0.1000001, im: 0 };
    expect(phi1(inside).re).toBeCloseTo(phi1(outside).re, 6);
    expect(psi(inside).re).toBeCloseTo(psi(outside).re, 6);
    // ψ(0) = 1/2, φ1(0) = 1: the trapezoid rule.
    expect(psi({ re: 0, im: 0 }).re).toBe(0.5);
    expect(phi1({ re: 0, im: 0 }).re).toBe(1);
    // Inside the series radius the series must equal the closed forms (1 - e^{-z})/z and
    // (1 - e^{-z}(1 + z))/z², whose cancellation error there is about eps/|z|² ~ 3e-14.
    const z = { re: 0.06, im: 0.07 };
    const e = cExpNeg(z);
    const closedPhi = cDiv(cSub({ re: 1, im: 0 }, e), z);
    const closedPsi = cDiv(cSub({ re: 1, im: 0 }, cMul(e, { re: 1 + z.re, im: z.im })), cMul(z, z));
    expect(phi1(z).re).toBeCloseTo(closedPhi.re, 12);
    expect(phi1(z).im).toBeCloseTo(closedPhi.im, 12);
    expect(psi(z).re).toBeCloseTo(closedPsi.re, 11);
    expect(psi(z).im).toBeCloseTo(closedPsi.im, 11);
  });

  it("is exact for linear forcing (any step size)", () => {
    const p = { k: 0.03, f: coriolis(30) };
    const lam = { re: p.k, im: p.f };
    const F0: C = { re: 0.12, im: -0.05 };
    const G: C = { re: -0.01, im: 0.02 };
    for (const h of [0.01, 0.2, 1.5]) {
      const c = stepCoefficients(p, h);
      let w: C = { re: 0, im: 0 };
      const n = Math.round(12 / h);
      for (let s = 1; s <= n; s++) {
        const f0 = { re: F0.re + G.re * (s - 1) * h, im: F0.im + G.im * (s - 1) * h };
        const f1 = { re: F0.re + G.re * s * h, im: F0.im + G.im * s * h };
        w = forcedStep(c, w, f0, f1);
      }
      const t = n * h;
      const e = cExpNeg({ re: lam.re * t, im: lam.im * t });
      const oneMinus = cSub({ re: 1, im: 0 }, e);
      const a = cMul(F0, cDiv(oneMinus, lam));
      const b = cMul(G, cSub(cDiv({ re: t, im: 0 }, lam), cDiv(oneMinus, cMul(lam, lam))));
      const exact = { re: a.re + b.re, im: a.im + b.im };
      expect(w.re).toBeCloseTo(exact.re, 11);
      expect(w.im).toBeCloseTo(exact.im, 11);
    }
  });
});

describe("compass and turns", () => {
  it("reads velocity as a bearing clockwise from north", () => {
    expect(bearing(1, 0)).toBe(90);
    expect(bearing(0, 1)).toBe(0);
    expect(bearing(0, -1)).toBe(180);
    expect(bearing(-1, 0)).toBe(270);
    expect(compassIndex(bearing(-0.0036, -0.8353))).toBe(8); // S
    expect(compassIndex(359)).toBe(0);
  });

  it("counts inertial turns", () => {
    const f = coriolis(30);
    expect(turnsAfter(f, inertialPeriod(f)!)).toBeCloseTo(1, 14);
    expect(turnsAfter(-f, 2 * inertialPeriod(f)!)).toBeCloseTo(2, 14);
  });
});
