/**
 * Round 17 (AF): Ekman's equation, every expectation derived by hand from the slides' formulas.
 *
 * At 30° N, f = 2Ω sin 30° = Ω = 7.2921159e-5 /s. With A = 0.1 m²/s:
 *   d = √(2A/f) = √(0.2 / 7.2921159e-5) = √2742.6992 = 52.3708 m          (slide 8: "about 52 m")
 *   |W(0)| = τ/(ρ√(fA)) = 0.1 / (1025 · √7.2921159e-6) = 0.1 / (1025 · 2.700392e-3) = 0.036128 m/s
 *   M = τ/(ρ f) = 0.1 / (1025 · 7.2921159e-5) = 0.1 / 0.074744188 = 1.337897 m²/s, due east
 * Corollary 2: |W(z)| = |W(0)| e^{z/d}, direction 45° + |z|/d rad to the right of the wind.
 */
import { describe, expect, it } from "vitest";
import {
  angleRightOfWind,
  bearingRightOfNorth,
  coriolisSI,
  ekmanDepth,
  ekmanRoot,
  layerPeak,
  layerSeries,
  layerSteadyAt,
  seriesAt,
  MODE_TERMS,
  modeAmplitude,
  modeCoefficient,
  modeEigen,
  modeK,
  modeMu,
  PROFILES,
  profileAt,
  RHO,
  slopeCurrentAt,
  slopePeak,
  solveProfile,
  spiralAt,
  surfaceSpeed,
  transport,
  windShare,
  windStopAt,
  windStress,
  type LayerParams,
} from "./ekman";
import { cAbs, cAdd, cDiv, cMul, cScale, cSub, type C } from "./physics";

const F30 = 7.2921159e-5;
const P = { A: 0.1, f: F30, tau: 0.1 };
const D = Math.sqrt(0.2 / F30);
const close = (a: C, b: C, tol: number) => {
  expect(Math.abs(a.re - b.re)).toBeLessThan(tol);
  expect(Math.abs(a.im - b.im)).toBeLessThan(tol);
};

describe("Theorem 1 and its corollaries (constant A)", () => {
  it("has f = Ω at 30° N, 0 on the equator, and d ≈ 52 m", () => {
    expect(coriolisSI(30)).toBeCloseTo(F30, 18);
    expect(coriolisSI(0)).toBe(0);
    expect(coriolisSI(-30)).toBeCloseTo(-F30, 18);
    expect(ekmanDepth(0.1, F30)).toBeCloseTo(52.3708, 3);
    expect(ekmanDepth(0.1, -F30)).toBeCloseTo(52.3708, 3);
    // m = (1 + i)/d in the north, (1 − i)/d in the south: m² = i f / A either way.
    const mN = ekmanRoot(0.1, F30);
    const mS = ekmanRoot(0.1, -F30);
    close(cMul(mN, mN), { re: 0, im: F30 / 0.1 }, 1e-15);
    close(cMul(mS, mS), { re: 0, im: -F30 / 0.1 }, 1e-15);
  });

  it("solves the boundary value problem: A W″ = i f W, ρ A W′(0) = τ, W → 0", () => {
    const h = 1e-3;
    for (const z of [-3, -40, -120]) {
      const W = spiralAt(z, P);
      const W2 = cScale(cAdd(cSub(spiralAt(z + h, P), cScale(W, 2)), spiralAt(z - h, P)), 1 / (h * h));
      close(cScale(W2, P.A), cMul({ re: 0, im: P.f }, W), 1e-10);
    }
    const W1 = cScale(cSub(spiralAt(0, P), spiralAt(-h, P)), 1 / h);
    // A one-sided difference: W′(0) to O(h); ρ A W′(0) = τ = 0.1 i.
    close(cScale(W1, RHO * P.A), windStress(0.1), 1e-4);
    expect(cAbs(spiralAt(-2000, P))).toBeLessThan(1e-17);
  });

  it("turns the surface current 45° to the right of the wind (Corollary 1)", () => {
    const W0 = spiralAt(0, P);
    expect(cAbs(W0)).toBeCloseTo(0.036128, 6);
    expect(surfaceSpeed(P)).toBeCloseTo(0.036128, 6);
    expect(bearingRightOfNorth(W0)).toBeCloseTo(45, 10);
    expect(angleRightOfWind(0, P)).toBe(45);
  });

  it("fades by e and turns one radian per Ekman depth (Corollary 2, the slide-8 table)", () => {
    // 0 m: 3.6 cm/s, 45°; d: 1.3, 102°; 2d: 0.5, 160°; πd: 0.16, 225°.
    const rows = [0, D, 2 * D, Math.PI * D].map((depth) => ({ speed: cAbs(spiralAt(-depth, P)) * 100, angle: angleRightOfWind(-depth, P) }));
    expect(rows.map((r) => Number(r.speed.toFixed(2)))).toEqual([3.61, 1.33, 0.49, 0.16]);
    expect(rows.map((r) => Math.round(r.angle))).toEqual([45, 102, 160, 225]);
    expect(rows[1].angle).toBeCloseTo(45 + 180 / Math.PI, 10);
    // At πd the water runs against the surface current: 225° right of the wind = 135° left of it.
    expect(bearingRightOfNorth(spiralAt(-Math.PI * D, P))).toBeCloseTo(-135, 8);
  });

  it("turns to the left in the south (replace i by −i and f by |f|)", () => {
    const S = { ...P, f: -F30 };
    expect(bearingRightOfNorth(spiralAt(0, S))).toBeCloseTo(-45, 10);
    expect(angleRightOfWind(-D, S)).toBeCloseTo(-(45 + 180 / Math.PI), 10);
    expect(cAbs(spiralAt(-D, S))).toBeCloseTo(0.036128 / Math.E, 6);
  });
});

describe("Theorem 2: the total flow M = τ/(iρf)", () => {
  it("is 1.3379 m²/s due east at 30° N, due west at 30° S", () => {
    const M = transport(0.1, F30);
    expect(M.re).toBeCloseTo(1.337897, 6);
    expect(Math.abs(M.im)).toBeLessThan(1e-15);
    expect(bearingRightOfNorth(M)).toBe(90);
    expect(bearingRightOfNorth(transport(0.1, -F30))).toBe(-90);
  });

  it("equals the integral of the spiral: ∫ W dz = W(0)/m", () => {
    // Trapezoid rule on [−1500, 0] with 0.05 m steps; error (h²/12)|m|² relative ≈ 1.5e-7.
    let M: C = { re: 0, im: 0 };
    const h = 0.05;
    for (let j = 0; j < 30000; j++) {
      const z = -1500 + j * h;
      M = cAdd(M, cScale(cAdd(spiralAt(z, P), spiralAt(z + h, P)), h / 2));
    }
    expect(cAbs(cSub(M, transport(0.1, F30))) / 1.337897).toBeLessThan(1e-6);
  });

  it("is 90° for the slides' three friction profiles, whose surface angles are 45.0°, 52.7° and 35.8°", () => {
    // Slide 10 (the deck's own numerical solutions at 30° N): 45.0, 52.7, 35.8; total 90.0 in all three.
    const expected = { constant: 45.0, weaker: 52.7, stronger: 35.8 } as const;
    for (const id of ["constant", "weaker", "stronger"] as const) {
      const sol = solveProfile(PROFILES[id], F30, 0.1);
      const W0 = sol.W[sol.W.length - 1];
      expect(Number(bearingRightOfNorth(W0).toFixed(1))).toBe(expected[id]);
      expect(bearingRightOfNorth(sol.M)).toBeCloseTo(90, 4);
      expect(cAbs(sol.M)).toBeCloseTo(1.337897, 5);
      // The surface condition. P = ρ A W′ is τ at 0 and P′ = ρ i f W, so at the middle of the last step
      // P(−h/2) = τ − (h/2) ρ i f W(−h/2) + O(h²); the centred difference for W′ is O(h²) as well, with
      // a constant (h²/24)(2(A′/A)² + |A″/A| + 2f/A) that is largest for "stronger" (A′/A = −1/8 per m
      // at the top): 1.2e-4 of τ at h = 0.25 m. So the residual is below 1e-3 and quarters with h/2.
      const residual = (step: number) => {
        const s2 = solveProfile(PROFILES[id], F30, 0.1, 800, step);
        const n = s2.W.length;
        const h = s2.z[n - 1] - s2.z[n - 2];
        const mid = cScale(cAdd(s2.W[n - 1], s2.W[n - 2]), 0.5);
        const P = cScale(cSub(s2.W[n - 1], s2.W[n - 2]), (RHO * PROFILES[id].A(-h / 2)) / h);
        const expectedP = cSub(windStress(0.1), cMul({ re: 0, im: (h / 2) * RHO * F30 }, mid));
        return cAbs(cSub(P, expectedP)) / 0.1;
      };
      const r1 = residual(0.25);
      expect(r1).toBeLessThan(1e-3);
      expect(residual(0.125) / r1).toBeGreaterThan(0.225);
      expect(residual(0.125) / r1).toBeLessThan(0.275);
    }
  });

  it("reproduces Theorem 1 when A is constant, below the samples as well", () => {
    const sol = solveProfile(PROFILES.constant, F30, 0.1);
    for (const z of [0, -20, -52, -300]) close(profileAt(sol, z), spiralAt(z, P), 2e-9);
    // Below the deepest sample (800 m) W is tiny (1.8e-10 m/s at 1000 m): compare relative to it.
    const rel = (a: C, b: C) => cAbs(cSub(a, b)) / cAbs(b);
    for (const z of [-900, -1000, -1500]) expect(rel(profileAt(sol, z), spiralAt(z, P))).toBeLessThan(1e-6);
    const PS = { ...P, f: -F30 };
    const south = solveProfile(PROFILES.constant, -F30, 0.1);
    for (const z of [-52, -1000]) expect(rel(profileAt(south, z), spiralAt(z, PS))).toBeLessThan(1e-6);
  });

  it("continues a profile below 800 m with the deep water's root, turning right in the north", () => {
    // Deep down A → 0.02 (weaker): W = C e^{m z}, m = (1 ± i)/d, d = √(2 · 0.02 / 7.2921159e-5) = 23.4209 m.
    // From 800 m to 1000 m W is multiplied by e^{−200 m}: size e^{−8.5394}, turned 8.5394 rad clockwise
    // (to the right) in the north and counterclockwise in the south.
    const d = Math.sqrt((2 * 0.02) / F30);
    for (const sign of [1, -1]) {
      const sol = solveProfile(PROFILES.weaker, sign * F30, 0.1);
      const ratio = cDiv(profileAt(sol, -1000), profileAt(sol, -800));
      const expected = { re: Math.exp(-200 / d) * Math.cos(200 / d), im: -sign * Math.exp(-200 / d) * Math.sin(200 / d) };
      expect(cAbs(cSub(ratio, expected)) / cAbs(expected)).toBeLessThan(1e-6);
    }
  });

  it("meets Theorem 2 exactly up to the solver's fourth-order error, for every profile", () => {
    // M = τ/(iρf) holds for any A(z), so the numerical M is checked against it; RK4 and Simpson are
    // fourth order, so the error falls by 16 when the step halves.
    const M = transport(0.1, F30);
    const error = (id: "constant" | "weaker" | "stronger", step: number) => cAbs(cSub(solveProfile(PROFILES[id], F30, 0.1, 800, step).M, M)) / cAbs(M);
    for (const id of ["constant", "weaker", "stronger"] as const) expect(error(id, 0.25)).toBeLessThan(1e-8);
    const ratio = error("stronger", 0.125) / error("stronger", 0.25);
    expect(ratio).toBeGreaterThan(0.9 / 16);
    expect(ratio).toBeLessThan(1.1 / 16);
  });
});

describe("the wind stops in a layer of depth H (slide 11)", () => {
  const L: LayerParams = { A: 0.1, H: 100, f: F30, tau: 0.1 };
  const k = (0.1 * Math.PI * Math.PI) / (4 * 100 * 100); // 2.4674011e-5 /s

  it("has μ_n = (2n+1)π/(2H) and λ_n = −(2n+1)² k − i f", () => {
    expect(modeK(0.1, 100)).toBeCloseTo(2.4674011e-5, 12);
    expect(modeMu(0, 100)).toBeCloseTo(Math.PI / 200, 15);
    expect(modeMu(2, 100)).toBeCloseTo((5 * Math.PI) / 200, 15);
    expect(modeEigen(0, L)).toEqual({ re: -k, im: -F30 });
    expect(modeEigen(1, L).re).toBeCloseTo(-9 * k, 18);
    expect(modeEigen(2, L).re).toBeCloseTo(-25 * k, 18);
    // Every mode turns at the same rate: one horizontal line Im λ = −f.
    expect(modeEigen(7, L).im).toBe(-F30);
  });

  it("starts from the layer's steady current: A W″ = i f W, ρ A W′(0) = τ, W(−H) = 0", () => {
    expect(cAbs(layerSteadyAt(-100, L))).toBeLessThan(1e-18);
    const h = 1e-3;
    const W = layerSteadyAt(-30, L);
    const W2 = cScale(cAdd(cSub(layerSteadyAt(-30 + h, L), cScale(W, 2)), layerSteadyAt(-30 - h, L)), 1 / (h * h));
    close(cScale(W2, L.A), cMul({ re: 0, im: L.f }, W), 1e-10);
    const W1 = cScale(cSub(layerSteadyAt(0, L), layerSteadyAt(-h, L)), 1 / h);
    close(cScale(W1, RHO * L.A), windStress(0.1), 1e-4);
    // On the equator the straight line τ (z + H)/(ρ A): 0.1 · 50 / 102.5 at mid-depth.
    close(layerSteadyAt(-50, { ...L, f: 0 }), { re: 0, im: (0.1 * 50) / 102.5 }, 1e-15);
  });

  it("has cosine coefficients c_n = −2τ/(ρ H λ_n) whose series is that steady current", () => {
    // |c_0| = 2 · 0.1 / (1025 · 100 · |λ_0|), |λ_0| = √(k² + f²) = 7.69825e-5 /s.
    expect(cAbs(modeCoefficient(0, L))).toBeCloseTo(0.2 / (102500 * Math.hypot(k, F30)), 12);
    for (const z of [-10, -50, -90]) {
      let s: C = { re: 0, im: 0 };
      for (let n = 0; n < 2000; n++) s = cAdd(s, cScale(modeCoefficient(n, L), Math.cos(modeMu(n, 100) * z)));
      // c_n falls like 1/n², so 2000 terms leave a few 1e-6 of the surface speed.
      expect(cAbs(cSub(s, layerSteadyAt(z, L)))).toBeLessThan(1e-6);
    }
  });

  it("is the steady current at t = 0 and obeys W_t = −i f W + A W_zz afterwards", () => {
    for (const z of [0, -25, -70]) close(windStopAt(z, 0, L), layerSteadyAt(z, L), 1e-15);
    const t = 3 * 3600;
    const z = -40;
    const ht = 1;
    const hz = 0.05;
    const Wt = cScale(cSub(windStopAt(z, t + ht, L), windStopAt(z, t - ht, L)), 1 / (2 * ht));
    const W = windStopAt(z, t, L);
    const Wzz = cScale(cAdd(cSub(windStopAt(z + hz, t, L), cScale(W, 2)), windStopAt(z - hz, t, L)), 1 / (hz * hz));
    const rhs = cAdd(cMul({ re: 0, im: -F30 }, W), cScale(Wzz, L.A));
    expect(cAbs(cSub(Wt, rhs)) / (F30 * cAbs(W))).toBeLessThan(1e-4);
    // The ends: still water at −H, no stress at the top.
    expect(cAbs(windStopAt(-100, t, L))).toBeLessThan(1e-15);
    expect(cAbs(cSub(windStopAt(0, t, L), windStopAt(-1e-3, t, L))) / 1e-3).toBeLessThan(1e-7);
  });

  it("keeps only the slowest mode after a day: c_0 cos(μ_0 z) e^{λ_0 t}", () => {
    const t = 24 * 3600; // e^{−9 k t} = e^{−19.2}: mode 1 is 4.6e-9 of its start.
    for (const z of [0, -50]) {
      const lam = modeEigen(0, L);
      const decay = Math.exp(lam.re * t);
      const turn = { re: Math.cos(lam.im * t), im: Math.sin(lam.im * t) };
      const expected = cScale(cMul(modeCoefficient(0, L), turn), decay * Math.cos(modeMu(0, 100) * z));
      close(windStopAt(z, t, L), expected, 1e-9);
    }
    expect(modeAmplitude(1, t, L) / modeAmplitude(1, 0, L)).toBeCloseTo(Math.exp(-9 * k * t), 15);
  });

  it("approximates only in the first seconds: the remainder is small and fades within 10.1 s", () => {
    // The sliders' worst corner: the pole at twice the Earth's rotation (|f| = 4Ω = 2.91685e-4 /s),
    // A = 0.01, H = 200 m.
    const P: LayerParams = { A: 0.01, H: 200, f: 2 * coriolisSI(90), tau: 0.1 };
    const s = layerSeries(P);
    const steady = layerSteadyAt(0, P);
    let partial: C = { re: 0, im: 0 };
    for (const c of s.c) partial = cAdd(partial, c);
    // Remainder Σ_{n≥200} c_n ≈ 2τ/(ρ H k) Σ 1/(2n+1)² = 2τ/(ρ H k) / 800, k = 0.01 π² / 160000;
    // |W_s(0)| = τ d / (ρ A √2), d = √(0.02 / 2.91685e-4) = 8.2805 m: the ratio 20.264 / 585.5 = 0.0346.
    const ratio = cAbs(cSub(steady, partial)) / cAbs(steady);
    expect(ratio).toBeGreaterThan(0.034);
    expect(ratio).toBeLessThan(0.035);
    // The remainder is damped like mode 200: (401)² k = 160801 · 6.16850e-7 = 0.099191 /s, e within 10.08 s.
    const q = 2 * MODE_TERMS + 1;
    const kq = q * q * modeK(0.01, 200);
    expect(1 / kq).toBeCloseTo(10.0816, 3);
    // Each mode n ≥ 200 has decayed at least as fast as the remainder's factor, so the sum errs by at most
    // |remainder at t = 0| · e^{−(401)² k t}. Checked against 40000 modes (mode 40000 has decayed by
    // e^{−(80001)² k t}: nothing left at t ≥ 1 s).
    const tail0 = cAbs(cSub(steady, partial));
    for (const t of [1, 15, 60]) {
      let full: C = { re: 0, im: 0 };
      for (let n = 0; n < 40000; n++) full = cAdd(full, cScale(modeCoefficient(n, P), Math.exp(modeEigen(n, P).re * t)));
      full = cMul(full, { re: Math.cos(-P.f * t), im: Math.sin(-P.f * t) });
      expect(cAbs(cSub(seriesAt(s, 0, t), full))).toBeLessThan(tail0 * Math.exp(-kq * t));
    }
  });
});

describe("a wind that blew for a finite time (round 18)", () => {
  const L: LayerParams = { A: 0.1, H: 100, f: F30, tau: 0.1 };
  const T = 12 * 3600;
  const s = layerSeries(L, MODE_TERMS, T);
  const at = (z: number, t: number) => seriesAt(s, z, t);

  it("finds the water at rest and gives mode n the part 1 − e^{λ_n T}", () => {
    for (const z of [0, -40, -100]) {
      expect(at(z, -T)).toEqual({ re: 0, im: 0 });
      expect(at(z, -T - 3600)).toEqual({ re: 0, im: 0 });
    }
    // λ_0 T = −(2.4674011e-5 + 7.2921159e-5 i) · 43200 = −1.065917 − 3.150194 i: just over half a turn, so
    // 1 − e^{λ_0 T} = 1 + 0.344412 · (cos, −sin)(0.008601) and the mode is LARGER than its steady size.
    expect(cAbs(windShare(0, T, L))).toBeCloseTo(1.3444023, 7);
    expect(windShare(3, Infinity, L)).toEqual({ re: 1, im: 0 });
    expect(modeAmplitude(0, -T, L, T)).toBe(0);
    expect(modeAmplitude(0, 0, L, T)).toBeCloseTo(1.3444023 * cAbs(modeCoefficient(0, L)), 8);
    // 12 h later it has faded by e^{−1.065917} = 0.344412.
    expect(modeAmplitude(0, T, L, T) / modeAmplitude(0, 0, L, T)).toBeCloseTo(0.344412, 6);
    // After 6 h of wind λ_0 t = −0.532959 − 1.575097 i, a quarter turn: 1 − e^{λ_0 t} = 1.002524 +
    // 0.586859 i, so the mode is 1.161662 of its steady size, on its way to 1.344402.
    expect(modeAmplitude(0, -T / 2, L, T) / cAbs(modeCoefficient(0, L))).toBeCloseTo(1.161662, 5);
  });

  it("grows from rest without a jump, the modes beyond the sum included", () => {
    // No start is faster than the exact one, 2 (τ/ρ) √(t / (π A)) = 1.951220e-4 · √(0.001 / 0.0314159) =
    // 3.4812e-5 m/s after a millisecond at the worst corner (the pole, A = 0.01, H = 200 m). Without the
    // remainder 2.45% of the steady 0.0802 m/s, 1.97e-3 m/s, would be there at once.
    const P: LayerParams = { A: 0.01, H: 200, f: coriolisSI(90), tau: 0.1 };
    const corner = layerSeries(P, MODE_TERMS, T);
    expect(cAbs(seriesAt(corner, 0, -T + 1e-3))).toBeLessThan(3.4812e-5);
    // A minute after the wind began: (i τ/ρ) / √(π A) · ∫₀⁶⁰ e^{−i f s} s^{−1/2} ds = 0.852714 cm/s (the same
    // integral for 0.09984 N/m² by quadrature: 0.851350).
    expect(cAbs(seriesAt(corner, 0, -T + 60)) * 100).toBeCloseTo(0.8527, 3);
  });

  it("starts like water without a bottom: W(0, t) = (i τ/ρ) / √(π A) · ∫₀ᵗ e^{−i f s} s^{−1/2} ds", () => {
    // The heat equation with a flux at the surface of a half-space (Ekman 1905); the bottom at 100 m is
    // not felt after an hour: its part is of the size e^{−H²/(A t)} = e^{−27.8}. ∫ as a power series:
    // Σ_j (−i f)^j t^{j + 1/2} / (j! (j + 1/2)), f t = 0.2625.
    const t = 3600;
    const halfSpace = (f: number): C => {
      let sum: C = { re: 0, im: 0 };
      let power: C = { re: Math.sqrt(t), im: 0 };
      for (let j = 0; j < 20; j++) {
        sum = cAdd(sum, cScale(power, 1 / (j + 0.5)));
        power = cScale(cMul(power, { re: 0, im: -f }), t / (j + 1));
      }
      return cMul(cScale(windStress(0.1), 1 / (RHO * Math.sqrt(Math.PI * 0.1))), sum);
    };
    // On the equator 2 (τ/ρ) √(t / (π A)) = 1.951220e-4 · 107.0475 = 0.0208873 m/s, straight downwind.
    close(halfSpace(0), { re: 0, im: 0.0208873 }, 1e-7);
    close(seriesAt(layerSeries({ ...L, f: 0 }, MODE_TERMS, T), 0, -T + t), halfSpace(0), 1e-12);
    // At 30° N the first hour turns it by only 5° to the right.
    close(at(0, -T + t), halfSpace(F30), 1e-12);
    expect(bearingRightOfNorth(at(0, -T + t))).toBeCloseTo(5.0108, 3);
  });

  it("obeys W_t = −i f W + A W_zz with the stress at the top while it blows, and none after the stop", () => {
    for (const t of [-8 * 3600, -3600, 2 * 3600]) {
      const z = -40;
      const ht = 1;
      const hz = 0.05;
      const Wt = cScale(cSub(at(z, t + ht), at(z, t - ht)), 1 / (2 * ht));
      const W = at(z, t);
      const Wzz = cScale(cAdd(cSub(at(z + hz, t), cScale(W, 2)), at(z - hz, t)), 1 / (hz * hz));
      const rhs = cAdd(cMul({ re: 0, im: -F30 }, W), cScale(Wzz, L.A));
      expect(cAbs(cSub(Wt, rhs)) / (F30 * cAbs(W))).toBeLessThan(1e-4);
      // ρ A W_z(0) = τ while the wind blows, 0 afterwards (one-sided difference over 1 mm).
      const stress = cScale(cSub(at(0, t), at(-1e-3, t)), (RHO * L.A) / 1e-3);
      close(stress, t < 0 ? windStress(0.1) : { re: 0, im: 0 }, 1e-4);
      expect(cAbs(at(-100, t))).toBeLessThan(1e-15);
    }
  });

  it("passes the stop without a jump", () => {
    // At 30 m the changed stress is not felt for e^{−30²/(4 A t)}: nothing within a second.
    close(at(-30, -0.5), at(-30, 0.5), 3e-6);
    // At the surface the missing stress shows as 2 (τ/ρ) √(t / (π A)): 3.5e-9 m/s after 1e-10 s.
    close(at(0, -1e-10), at(0, 0), 1e-8);
  });

  it("is the endless wind's layer after long enough: the rest is e^{−kT} of it", () => {
    // T = 72 h: e^{−k T} = e^{−6.395504} = 1.6690e-3, and only mode 0 is left of the difference.
    const long = layerSeries(L, MODE_TERMS, 72 * 3600);
    const c0 = cAbs(modeCoefficient(0, L));
    for (const z of [0, -50]) {
      const missing = cAbs(cSub(seriesAt(long, z, 0), layerSteadyAt(z, L)));
      expect(missing).toBeCloseTo(c0 * Math.exp(-6.395504) * Math.cos((Math.PI * -z) / 200), 8);
    }
  });
});

describe("the current a tilted sea keeps going (round 18)", () => {
  const L = { A: 0.1, H: 100, f: F30 };
  // 1 cm per 100 km on the Earth: g s = 9.82 · 1e-7 m/s².
  const push = 9.82e-7;

  it("solves 0 = −i f W + A W″ + i g s with no stress at the top and still water at −H", () => {
    const h = 1e-2;
    for (const z of [-10, -60]) {
      const W = slopeCurrentAt(z, L, push);
      const W2 = cScale(cAdd(cSub(slopeCurrentAt(z + h, L, push), cScale(W, 2)), slopeCurrentAt(z - h, L, push)), 1 / (h * h));
      const left = cAdd(cAdd(cMul({ re: 0, im: -F30 }, W), cScale(W2, L.A)), { re: 0, im: push });
      expect(cAbs(left) / push).toBeLessThan(1e-5);
    }
    expect(cAbs(slopeCurrentAt(-100, L, push))).toBeLessThan(1e-17);
    expect(cAbs(cSub(slopeCurrentAt(0, L, push), slopeCurrentAt(-1e-3, L, push))) / 1e-3).toBeLessThan(1e-7);
  });

  it("runs straight downhill on the equator: g s (H² − z²) / (2A)", () => {
    // 9.82e-7 · 10⁴ / 0.2 = 0.0491 m/s at the surface, 9.82e-7 · 6400 / 0.2 = 0.031424 m/s at 60 m.
    const E = { ...L, f: 0 };
    close(slopeCurrentAt(0, E, push), { re: 0, im: 0.0491 }, 1e-15);
    close(slopeCurrentAt(-60, E, push), { re: 0, im: 0.031424 }, 1e-15);
    // …and that is the limit of the formula as f → 0 (its first correction is of the size f H²/A = 1e-4).
    const near = slopeCurrentAt(0, { ...L, f: 1e-9 }, push);
    expect(cAbs(cSub(near, { re: 0, im: 0.0491 })) / 0.0491).toBeLessThan(1e-4);
  });

  it("runs 90° to the right of downhill far above the bottom, to the left in the south: g s / f", () => {
    // 9.82e-7 / 7.2921159e-5 = 0.0134666 m/s; the bottom 2000 m below is not felt (e^{−2000/52.4}).
    const deep = { ...L, H: 2000 };
    close(slopeCurrentAt(0, deep, push), { re: 0.0134666, im: 0 }, 1e-7);
    expect(bearingRightOfNorth(slopeCurrentAt(0, deep, push))).toBeCloseTo(90, 8);
    expect(bearingRightOfNorth(slopeCurrentAt(0, { ...deep, f: -F30 }, push))).toBeCloseTo(-90, 8);
    // In a layer of 100 m the south is the mirror image: east ↔ west.
    const north = slopeCurrentAt(-20, L, push);
    const south = slopeCurrentAt(-20, { ...L, f: -F30 }, push);
    close(south, { re: -north.re, im: north.im }, 1e-17);
  });
});

describe("another world's spin (round 18)", () => {
  it("changes f and nothing else: f = 2Ω sin φ with that world's Ω", () => {
    // Mars: 2π / (24.6229 · 3600) = 7.088236e-5, the Moon: 2π / (655.72 · 3600) = 2.661699e-6 rad/s.
    expect(coriolisSI(30, 7.088236e-5)).toBeCloseTo(7.088236e-5, 18);
    expect(coriolisSI(-90, 2.661699e-6)).toBeCloseTo(-5.323398e-6, 18);
    expect(coriolisSI(0, 2.661699e-6)).toBe(0);
    // d grows like 1/√Ω and so does the surface speed: at 30° on the Moon √(0.2 / 2.661699e-6) = 274.12 m.
    expect(ekmanDepth(0.1, 2.661699e-6)).toBeCloseTo(274.1167, 3);
  });
});

describe("the fastest current of a layer (round 19)", () => {
  // Expected values from two methods outside this repository that agree to nine digits. The current that
  // grows from rest is, at the surface, the cosine series W_s + Σ (2iτ/(ρHλ_n)) e^{λ_n s}, and by the method
  // of images (τ/ρ) i ∫₀ˢ K(x) e^{−ifx} dx with K = (πAx)^{−1/2} (1 + 2 Σ (−1)^m e^{−m²H²/(Ax)}).
  const tau = 0.09984;
  const peakCm = (p: Partial<LayerParams>, hours = 72) => layerPeak({ A: 0.1, H: 100, f: F30, tau, ...p }, hours * 3600) * 100;
  const MOON = F30 * 0.036501;

  it("is the overshoot of a wind over water at rest where the layer turns fast", () => {
    // 30° N: 4.82104 cm/s after 8.697 h (the steady current is 3.73259); the pole 3.42307 after 4.375 h;
    // a layer of 200 m 4.84129.
    expect(peakCm({})).toBeCloseTo(4.82104, 3);
    expect(peakCm({ f: 2 * F30 })).toBeCloseTo(3.42307, 3);
    expect(peakCm({ H: 200 })).toBeCloseTo(4.84129, 3);
    // To the left in the south, as fast.
    expect(peakCm({ f: -F30 })).toBeCloseTo(4.82104, 3);
  });

  it("is the last moment of a wind that stops before the overshoot, or never turns past it", () => {
    // 30° N: 2.07901 cm/s after 1 h, 3.51338 after 3 h, 4.80514 after 8 h; from 8.697 h on the overshoot.
    expect([1, 3, 8, 12].map((h) => peakCm({}, h))).toEqual([2.07901, 3.51338, 4.80514, 4.82104].map((v) => expect.closeTo(v, 3)));
    // The Moon's f: 7.01727 after 12 h and 9.67735 after 72 h, still under the steady 9.68729.
    expect(peakCm({ f: MOON }, 12)).toBeCloseTo(7.01727, 3);
    expect(peakCm({ f: MOON })).toBeCloseTo(9.67735, 3);
    // Without rotation it only grows: 9.72731 after 72 h, under τH/(ρA) = 9.74049.
    expect(peakCm({ f: 0 })).toBeCloseTo(9.72731, 3);
  });

  it("is the steady current after an endless wind, which the clock starts with", () => {
    expect(peakCm({}, Infinity)).toBeCloseTo(3.732588, 5);
    expect(peakCm({ f: MOON }, Infinity)).toBeCloseTo(9.687287, 5);
    expect(peakCm({ f: 0 }, Infinity)).toBeCloseTo(9.740488, 5);
  });

  it("is passed at no depth and no time of its own clock", () => {
    for (const [A, H, f] of [[0.1, 100, F30], [0.02, 60, -2 * F30], [0.3, 200, 0.3 * F30], [0.1, 100, MOON], [0.05, 150, 0]] as const) {
      const p: LayerParams = { A, H, f, tau };
      for (const blow of [1, 3, 5, 9, 12, 30, 72, Infinity]) {
        const most = layerPeak(p, blow * 3600) * (1 + 2e-5);
        const s = layerSeries(p, MODE_TERMS, blow * 3600);
        for (let h = Number.isFinite(blow) ? -blow : 0; h <= 48; h += 0.25) {
          for (const z of [0, -0.03, -0.1, -0.3, -0.6]) expect(cAbs(seriesAt(s, z * H, h * 3600))).toBeLessThanOrEqual(most);
        }
        // The first seconds after the stop, where the series' tail is only approximate.
        for (const sec of [1, 5, 20, 60, 300]) expect(cAbs(seriesAt(s, 0, sec))).toBeLessThanOrEqual(most);
      }
    }
  });

  it("finds a tilted sea's fastest current below the surface when the layer is deep", () => {
    // |1 − cosh(mz)/cosh(mH)| g s/f on a grid of 1 cm, outside this repository: H = 100 m at the surface,
    // 4.604707 cm/s; H = 200 m at 79.9 m, 4.307862 cm/s (the surface has 4.179705).
    const push = 9.82 * 3e-7;
    expect(slopePeak({ A: 0.1, H: 100, f: F30 }, push) * 100).toBeCloseTo(4.604707, 5);
    expect(slopePeak({ A: 0.1, H: 200, f: F30 }, push) * 100).toBeCloseTo(4.307862, 4);
    // Without rotation it runs downhill, fastest at the surface: g s H²/(2A) = 2.946e-6 · 1e4 / 0.2 = 0.1473 m/s.
    expect(slopePeak({ A: 0.1, H: 100, f: 0 }, push)).toBeCloseTo(0.1473, 12);
  });
});
