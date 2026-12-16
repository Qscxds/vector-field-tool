/**
 * Round 17 (AF), round 18 (AG): the Ekman views' formatters. Expectations derived by hand from the final slides'
 * numbers (slide 8 at 30° N, A = 0.1 m²/s, an 8 m/s wind: τ = 1.2 · 0.0013 · 64 = 0.09984 N/m²,
 * d = √(2A/f) = √(0.2 / 7.2921e-5) = 52.37 m) and slide 11 (k = Aπ²/(4H²) per second; per hour at
 * H = 100: 0.1 · 9.8696 / 40000 · 3600 = 0.0888).
 */
import { describe, expect, it } from "vitest";
import { labels } from "./labels";
import {
  blowNoteText,
  blowText,
  cmText,
  hoursText,
  lambdaHourText,
  lambdaName,
  metresText,
  oneLayerText,
  probeText,
  rowAngleText,
  rowDepthText,
  sigText,
  spiralAnswers,
  stressText,
  surfaceCardText,
  tiltNoteText,
  tiltText,
  totalCardText,
  worldFactsText,
  worldName,
} from "./labels-ekman";
import { EKMAN_DEFAULTS, spiralModel, stopsModel } from "./ocean/ekman-lab";

const en = labels("en");
const zh = labels("zh");

describe("cmText: cm/s to two significant digits", () => {
  it("prints slide 8's column", () => {
    // |W| = 3.607, 1.327, 0.4882, 0.1559 cm/s at 0, d, 2d, πd.
    expect([0.0360707, 0.0132697, 0.00488162, 0.00155876].map(cmText)).toEqual(["3.6", "1.3", "0.49", "0.16"]);
  });
  it("keeps a trailing zero, rounds from 10 up to whole numbers", () => {
    expect(cmText(0.04)).toBe("4.0");
    expect(cmText(0.13)).toBe("13");
    expect(cmText(1.2)).toBe("120");
  });
  it("writes tiny speeds as powers of ten, never 1.2e-5", () => {
    expect(cmText(1.2e-7)).toBe("1.2 × 10⁻⁵");
    expect(cmText(5.3e-11)).toBe("5.3 × 10⁻⁹");
  });
  it("zero and non-numbers", () => {
    expect(cmText(0)).toBe("0");
    expect(cmText(Number.NaN)).toBe("—");
  });
});

describe("depths and angles of the table", () => {
  it("whole metres, no negative zero", () => {
    expect(metresText(52.37)).toBe("52");
    expect(metresText(-0.3)).toBe("0");
  });
  it("tags d, 2d, πd", () => {
    expect(rowDepthText(en, { depth: 0, tag: "surface", speed: 0, angle: 45 })).toBe("0 m");
    expect(rowDepthText(en, { depth: 52.37, tag: "d", speed: 0, angle: 102 })).toBe("52 m (d)");
    expect(rowDepthText(en, { depth: 164.5, tag: "pid", speed: 0, angle: 225 })).toBe("165 m (πd)");
    expect(rowDepthText(zh, { depth: 104.74, tag: "2d", speed: 0, angle: 160 })).toBe("105 m（2d）");
  });
  it("absolute whole degrees; opposite at πd", () => {
    expect(rowAngleText(en, { depth: 52.37, tag: "d", speed: 0, angle: -102.3 })).toBe("102°");
    expect(rowAngleText(en, { depth: 164.5, tag: "pid", speed: 0, angle: 225 })).toBe("225° (opposite)");
  });
});

describe("the spiral's cards, probe and answers at slide 8's numbers", () => {
  const m = spiralModel(EKMAN_DEFAULTS);
  if (!m) throw new Error("the default spiral exists");
  it("cards", () => {
    expect(surfaceCardText(en, m)).toBe("3.6 cm/s, 45.0° to the right of the wind");
    // |M| = τ/(ρ f) = 0.09984 / (1025 · 7.2921e-5) = 1.336 m²/s.
    expect(totalCardText(en, m)).toBe("1.34 m²/s, 90.0° to the right of the wind");
  });
  it("probe at 52 m: e^(−52/52.37) = 0.3705 of 3.607; 45° + 0.9929 rad = 101.9°", () => {
    expect(probeText(en, m, 52)).toBe("At 52 m: 1.3 cm/s, 102° to the right of the wind.");
  });
  it("answers name 1 + i in the north, 1 − i and the left in the south", () => {
    const [a1, a2] = spiralAnswers(en, m);
    expect(a1).toBe(
      "Answer 1: the surface water goes 45° to the right of the wind. At the surface the solution is W(0) = τd/(ρA(1 + i)), " +
        "and dividing by 1 + i turns the wind's direction by 45°. Nansen, in the Arctic, saw 20° to 40° to the right.",
    );
    // τ = i|τ| (north): M = τ/(iρf) = |τ|/(ρf) = 0.09984 / (1025 · 7.2921e-5) = +1.336, due east.
    expect(a2).toBe(
      "Answer 2: the total goes exactly 90° to the right, for any friction: M = τ/(iρf) = |τ|/(ρf) = 1.34 m²/s, due east. " +
        "Integrating (A W′)′ = i f W from the deep to the surface gives i f M = τ/ρ, and A is gone.",
    );
    const south = spiralModel({ ...EKMAN_DEFAULTS, lat: -30 });
    if (!south) throw new Error("the southern spiral exists");
    expect(surfaceCardText(en, south)).toBe("3.6 cm/s, 45.0° to the left of the wind");
    const [s1, s2] = spiralAnswers(en, south);
    expect(s1).toContain("45° to the left of the wind");
    expect(s1).toContain("W(0) = τd/(ρA(1 − i)), and dividing by 1 − i");
    // Nansen's ice drifted to the right in the Arctic, whatever the latitude on screen.
    expect(s1).toContain("Nansen, in the Arctic, saw 20° to 40° to the right.");
    // f = −7.2921e-5: M = |τ|/(ρf) = −1.336, due west, 90° to the left of a north wind.
    expect(s2).toContain("90° to the left, for any friction: M = τ/(iρf) = |τ|/(ρf) = −1.34 m²/s, due west.");
    expect(spiralAnswers(zh, south)[1]).toContain("M = τ/(iρf) = |τ|/(ρf) = −1.34 m²/s，即正西。");
    // The profiles obey Theorem 2 as well: the same signed value.
    const weakerSouth = spiralModel({ ...EKMAN_DEFAULTS, lat: -30, profile: "weaker" });
    if (!weakerSouth) throw new Error("the southern profile exists");
    expect(spiralAnswers(en, weakerSouth)[1]).toContain("= −1.34 m²/s, due west.");
  });
});

describe("three significant digits for the stress and the total flow", () => {
  it("covers the sliders' decades", () => {
    // τ(8) = 0.09984, τ(1) = 1.2 · 0.0013 = 0.00156, τ(25) = 0.00156 · 625 = 0.975.
    expect(sigText(0.09984)).toBe("0.0998");
    expect(sigText(0.00156)).toBe("0.00156");
    expect(sigText(0.975)).toBe("0.975");
    expect(sigText(-1.335759)).toBe("−1.34");
    expect(sigText(373.8)).toBe("374");
    expect(sigText(0)).toBe("0");
    expect(stressText(en, 8)).toBe("|τ| = 0.0998 N/m²");
    expect(stressText(zh, 1)).toBe("|τ| = 0.00156 N/m²");
  });
});

describe("the words of round 18: worlds, the hours of wind, the tilted sea", () => {
  it("names each world with its turn and its gravity, an imagined ocean as imagined", () => {
    expect([worldName(en, "earth"), worldName(en, "mars"), worldName(zh, "moon")]).toEqual(["Earth", "Mars", "月球"]);
    expect(worldFactsText(en, "earth", 8)).toBe("One turn in 23.9 h, gravity 9.8 m/s².");
    // The same pull in Martian air: 8 √(1.2 / 0.016) = 69.28, said as about 69 m/s; 25 m/s gives 216.5 → 220.
    expect(worldFactsText(en, "mars", 8)).toContain("If Mars had an ocean: one turn in 24.6 h, gravity 3.7 m/s²");
    expect(worldFactsText(en, "mars", 8)).toContain("about 69 m/s");
    expect(worldFactsText(en, "mars", 25)).toContain("about 220 m/s");
    // 655.72 h / 24 = 27.32 days.
    expect(worldFactsText(en, "moon", 8)).toContain("If the Moon had an ocean: one turn in 655.7 h (27.3 days), gravity 1.6 m/s²");
    expect(worldFactsText(zh, "moon", 8)).toContain("655.7 h（27.3 天）");
  });

  it("says how long the wind blew and what it made of the slowest mode", () => {
    expect([blowText(en, 12), blowText(en, Infinity), blowText(zh, Infinity)]).toEqual(["12 h", "until steady", "直到定常"]);
    // |1 − e^{λ₀ · 12 h}| = 1.3444 of the steady size.
    expect(blowNoteText(en, stopsModel({ ...EKMAN_DEFAULTS, blow: 12 }))).toContain("134%");
    expect(blowNoteText(en, stopsModel(EKMAN_DEFAULTS))).toBe("By the stop the current has settled and no longer changes.");
  });

  it("says where the tilt drives the water, and why a flat sea has no g", () => {
    expect([tiltText(en, 0), tiltText(en, 2.5), tiltText(en, 3)]).toEqual(["flat", "2.5 cm per 100 km", "3 cm per 100 km"]);
    const note = (patch: Partial<typeof EKMAN_DEFAULTS>) => tiltNoteText(en, stopsModel({ ...EKMAN_DEFAULTS, ...patch }));
    expect(note({})).toContain("g is not in the equation");
    // 75.63° at 30° N (ekman-lab.test.ts), to the left in the south, straight downhill on the equator.
    expect(note({ tilt: 3 })).toContain("76° to the right of downhill");
    expect(note({ tilt: 3, lat: -30 })).toContain("76° to the left of downhill");
    expect(note({ tilt: 3, lat: 0 })).toContain("straight downhill");
  });
});

describe("the wind-stop words", () => {
  it("λ per hour with −f as the imaginary part", () => {
    expect(lambdaHourText(en, { re: -0.0888264, im: -0.262516 })).toBe("−0.089 − 0.263i");
    expect(lambdaHourText(en, { re: -0.0888264, im: 0.262516 })).toBe("−0.089 + 0.263i");
    // The equator: f = 0, λ_0 = −k is real.
    expect(lambdaHourText(en, { re: -0.0888264, im: -0 })).toBe("−0.089");
    expect(lambdaHourText(en, { re: -0.0888264, im: 0.0002 })).toBe("−0.089");
  });
  it("hours to three significant digits", () => {
    expect([11.2579, 1.25088, 0.450316, 123.4].map((h) => hoursText(en, h))).toEqual(["11.3 h", "1.25 h", "0.450 h", "123 h"]);
  });
  it("subscript mode numbers", () => {
    expect(lambdaName(en, 0)).toBe("λ₀");
    expect(lambdaName(en, 12)).toBe("λ₁₂");
  });
  it("the slowest mode is the simulator's model; f keeps its sign", () => {
    // k = 0.0888 per hour, f = Ω = 0.2625 per hour, one turn 2π/f = 23.93 h.
    expect(oneLayerText(en, stopsModel(EKMAN_DEFAULTS))).toBe(
      "The slowest mode, n = 0, is the simulator's one-layer model: w′ = (−k − i f) w for its velocity w = u + iv, " +
        "with k = 0.089 and f = 0.263 per hour, one turn every 23.93 h.",
    );
    expect(oneLayerText(en, stopsModel({ ...EKMAN_DEFAULTS, lat: -30 }))).toContain("f = −0.263 per hour");
    expect(oneLayerText(en, stopsModel({ ...EKMAN_DEFAULTS, lat: 0 }))).toBe(
      "On the equator f = 0: the modes fade without turning; the slowest has k = 0.089 per hour.",
    );
  });
});
