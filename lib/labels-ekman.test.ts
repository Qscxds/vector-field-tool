/**
 * Round 17 (AF) to 19 (AH): the Ekman views' formatters. Expectations derived by hand from the final slides'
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
  spinNoteText,
  spinText,
  spiralAnswers,
  stopsSubText,
  stressText,
  surfaceCardText,
  tiltNoteText,
  tiltText,
  timesText,
  totalCardText,
  worldName,
} from "./labels-ekman";
import { EKMAN_DEFAULTS, snapControls, spiralModel, stopsModel, type EkmanControls } from "./ocean/ekman-lab";
import type { WorldId } from "./ocean/worlds";

const en = labels("en");
const zh = labels("zh");
/** The defaults on another world, as its button sets them. */
const on = (world: WorldId, patch: Partial<EkmanControls> = {}): EkmanControls => ({ ...snapControls(EKMAN_DEFAULTS, { world }), ...patch });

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
  it("a direction, not the turns behind it", () => {
    // 408.6° is once round and 49° more; 359.6° rounds to a full turn, which is the wind's own direction.
    expect(rowAngleText(en, { depth: 160, tag: null, speed: 0, angle: 408.6 })).toBe("49°");
    expect(rowAngleText(en, { depth: 160, tag: null, speed: 0, angle: -359.6 })).toBe("0°");
    // The pole, A = 0.01: d = √(0.02 / 1.45842e-4) = 11.7104 m, so 200 m are 17.0789 rad = 978.55°, and
    // 45° + 978.55° = 1023.55° = 2 · 360° + 303.55°.
    const m = spiralModel({ ...EKMAN_DEFAULTS, lat: 90, A: 0.01 });
    if (!m) throw new Error("the spiral at the pole exists");
    expect(probeText(en, m, 200)).toContain("cm/s, 304° to the right of the wind.");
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
    // The total flow on the Moon: M = 0.09984 / (1025 · 2 · 2.661699e-6 sin 1°) = 1048.4 m²/s; written out.
    const moon = spiralModel(on("moon", { lat: 1 }));
    if (!moon) throw new Error("the Moon's spiral exists");
    expect(totalCardText(en, moon)).toBe("1050 m²/s, 90.0° to the right of the wind");
    expect([sigText(10237), sigText(-1234.5), sigText(999.4), sigText(999.6)]).toEqual(["10200", "−1230", "999", "1000"]);
    expect(stressText(en, 8)).toBe("|τ| = 0.0998 N/m²");
    expect(stressText(zh, 1)).toBe("|τ| = 0.00156 N/m²");
  });
});

describe("the rotation and its presets (round 19)", () => {
  it("is said as a multiple of the Earth's", () => {
    // The Moon's 0.0365011 lies between the slider's 0.03 and 0.04; Mars's 0.972041 lies between 0.97 and 0.98: three digits.
    expect([1, 0.5, 0.97204, 0.04, 0.0365011, 2].map((v) => spinText(en, v))).toEqual(["1.00", "0.50", "0.972", "0.04", "0.0365", "2.00"].map((v) => `${v} × Earth`));
    expect([spinText(zh, 0.0365011), spinText(zh, 0), spinText(en, 0)]).toEqual(["0.0365 × 地球", "不自转", "none"]);
    expect([worldName(en, "earth"), worldName(en, "mars"), worldName(zh, "moon")]).toEqual(["Earth", "Mars", "月球"]);
  });

  it("says how long one turn takes and the f it makes here, in the page's own unit of time", () => {
    // 23.93447 h; f = 2Ω sin 30° = 7.2921159e-5 /s = 0.262516 per hour.
    expect(spinNoteText(en, EKMAN_DEFAULTS, "second")).toBe("One rotation in 23.9 h; at this latitude f = 7.29 × 10⁻⁵ /s.");
    expect(spinNoteText(zh, EKMAN_DEFAULTS, "hour")).toBe("自转一圈 23.9 h，这个纬度上 f = 0.263（每小时）。");
    // Half the rotation: 47.86894 h. South of the equator f is negative; on it, 0.
    expect(spinNoteText(en, { ...EKMAN_DEFAULTS, spin: 0.5, lat: -30 }, "second")).toBe("One rotation in 47.9 h; at this latitude f = −3.65 × 10⁻⁵ /s.");
    expect(spinNoteText(en, { ...EKMAN_DEFAULTS, lat: 0 }, "second")).toBe("One rotation in 23.9 h; at this latitude f = 0 /s.");
    expect(spinNoteText(zh, { ...EKMAN_DEFAULTS, spin: 0 }, "hour")).toBe("不自转时 f = 0。");
  });

  it("calls Mars's and the Moon's ocean and air supposed, only on their presets", () => {
    // 655.72 h / 24 = 27.32 days; f = 2π / 655.72 = 0.00958212 per hour.
    expect(spinNoteText(en, on("moon"), "hour")).toBe("One rotation in 655.7 h (27.3 days); at this latitude f = 0.00958 per hour. Suppose the Moon had an ocean, and air like the Earth's.");
    expect(spinNoteText(zh, on("moon"), "second")).toBe("自转一圈 655.7 h（27.3 天），这个纬度上 f = 2.66 × 10⁻⁶ /s。假设月球也有海洋，空气和地球一样。");
    expect(spinNoteText(en, on("mars"), "second")).toContain("One rotation in 24.6 h; at this latitude f = 7.09 × 10⁻⁵ /s. Suppose Mars had an ocean");
    expect(spinNoteText(en, snapControls(on("moon"), { spin: 0.05 }), "second")).not.toContain("Suppose");
  });
});

describe("the rings and the Ekman depth in words (round 19)", () => {
  it("compares the surface current with the dashed one", () => {
    const times = (c: EkmanControls) => timesText(en, c, spiralModel(c)!);
    expect(times(EKMAN_DEFAULTS)).toBe("the slides' case");
    // 1/√0.0365011 = 5.2342; with 25 m/s of wind 5.2342 · (25/8)² = 51.115; 1 m/s is 1/64 = 0.015625.
    expect(times(on("moon"))).toBe("5.2 × the dashed one");
    expect(times(on("moon", { wind: 25 }))).toBe("51 × the dashed one");
    expect(times({ ...EKMAN_DEFAULTS, wind: 1 })).toBe("0.016 × the dashed one");
    // As fast in the south, to the other side: not the slides' case.
    expect(timesText(zh, { ...EKMAN_DEFAULTS, lat: -30 }, spiralModel({ ...EKMAN_DEFAULTS, lat: -30 })!)).toBe("虚线的 1.0 倍");
  });

  it("says in both languages what the rings mean and what moves d", () => {
    for (const L of [en, zh]) {
      for (const note of [L.ekman.note3d, L.ekman.noteStops3d]) {
        // lib/ocean/column: the dark disc is 5 cm/s.
        expect(note).toContain("5 cm/s");
        expect(note).not.toMatch(/[{}]/);
      }
      // e^{−1} = 0.3679 and 1 rad = 57.296°.
      expect(L.ekman.depthLine).toMatch(/37%.*57°/);
      expect(L.ekman.canvasDLeft).toContain("37%");
    }
    // The wind-stop page does not mark d (it belongs to the steady spiral), so its symbols do not name it.
    expect(en.ekman.stopsSymbols + zh.ekman.stopsSymbols).not.toMatch(/Ekman/);
  });
});

describe("the words of round 18: the hours of wind, the tilted sea", () => {
  it("says how long the wind blew and what it made of the slowest mode", () => {
    expect([blowText(en, 12), blowText(zh, 12), blowText(en, Infinity), blowText(zh, Infinity)]).toEqual(["for 12 h", "12 h", "until steady", "直到定常"]);
    // |1 − e^{λ₀ · 12 h}| = 1.3444 of the steady size: past it, and the note says why.
    expect(blowNoteText(en, stopsModel({ ...EKMAN_DEFAULTS, blow: 12 }))).toBe(
      "When the wind stops, mode n = 0 has 134% of its steady size: it turns while it grows, and overshoots. Restart, then Play to watch.",
    );
    // 3 h: λ₀t = −0.266479 − 0.787549 i, 1 − 0.766072 (cos, −sin)(0.787549) = 0.459472 + 0.542859 i: 71%.
    expect(blowNoteText(en, stopsModel({ ...EKMAN_DEFAULTS, blow: 3 }))).toBe("When the wind stops, mode n = 0 has 71% of its steady size. Restart, then Play to watch.");
    // The equator, A = 0.01, H = 200: k = 6.168503e-7 /s, 1 − e^{−k · 3600} = 0.0022182: 0.22%, not 0%.
    expect(blowNoteText(en, stopsModel({ ...EKMAN_DEFAULTS, lat: 0, A: 0.01, H: 200, blow: 1 }))).toContain("has 0.22% of");
    expect(blowNoteText(en, stopsModel(EKMAN_DEFAULTS))).toBe("The wind blew until the current no longer changed.");
  });

  it("says what is at the depth H and what came before the clock", () => {
    expect(stopsSubText(en, false, false)).toBe("Still water at depth H. At t = 0 the wind stops, and the layer still carries the current the wind made.");
    expect(stopsSubText(en, true, false)).toContain("The wind blows over water at rest and stops at t = 0");
    // A tilt pushes the water below H as well, so the layer stands on the sea floor, and it does not begin at rest.
    expect(stopsSubText(en, true, true)).toBe("The sea floor is at depth H. The wind blows, then stops at t = 0; the layer still carries the current the wind made.");
    expect(stopsSubText(zh, false, true)).toBe("深度 H 处是海底。t = 0 时风停了，这层水还带着风吹出的海流。");
  });

  it("says where the tilt drives the water, and why a flat sea has no g", () => {
    expect([tiltText(en, 0), tiltText(en, 2.5), tiltText(en, 3)]).toEqual(["flat", "2.5 cm per 100 km", "3 cm per 100 km"]);
    const note = (patch: Partial<EkmanControls>) => tiltNoteText(en, stopsModel({ ...EKMAN_DEFAULTS, ...patch }), "earth");
    expect(note({})).toContain("g is not in the equation");
    // 75.63° at 30° N (ekman-lab.test.ts), to the left in the south, straight downhill on the equator.
    expect(note({ tilt: 3 })).toContain("at the surface 76° to the right of downhill");
    expect(note({ tilt: 3, lat: -30 })).toContain("at the surface 76° to the left of downhill");
    expect(note({ tilt: 3, lat: 0 })).toContain("gravity (Earth: g = 9.82 m/s²) keeps a current going straight downhill");
    expect(note({ tilt: 3, spin: 0 })).toContain("straight downhill");
    // Whose gravity it is: the world's last chosen.
    expect(tiltNoteText(zh, stopsModel(on("moon", { tilt: 3 })), "moon")).toContain("重力（月球 g = 1.62 m/s²）");
  });
});

describe("the wind-stop words", () => {
  it("λ per hour with −f as the imaginary part", () => {
    expect(lambdaHourText(en, { re: -0.0888264, im: -0.262516 })).toBe("−0.0888 − 0.263i");
    expect(lambdaHourText(en, { re: -0.0888264, im: 0.262516 })).toBe("−0.0888 + 0.263i");
    // The equator: f = 0, λ_0 = −k is real.
    expect(lambdaHourText(en, { re: -0.0888264, im: -0 })).toBe("−0.0888");
    // The Moon at 1° N: f = 0.0191642 sin 1° = 3.34462e-4 per hour is small, not 0.
    expect(lambdaHourText(en, stopsModel(on("moon", { lat: 1 })).modes[0].lambda)).toBe("−0.0888 − 0.000334i");
  });
  it("hours to three significant digits", () => {
    expect([11.2579, 1.25088, 0.450316, 123.4].map((h) => hoursText(en, h))).toEqual(["11.3 h", "1.25 h", "0.450 h", "123 h"]);
  });
  it("subscript mode numbers", () => {
    expect(lambdaName(en, 0)).toBe("λ₀");
    expect(lambdaName(en, 12)).toBe("λ₁₂");
  });
  it("the slowest mode has the form of the simulator's model (slide 11); f keeps its sign", () => {
    // k = 0.0888 per hour, f = Ω = 0.2625 per hour, one turn 2π/f = 23.93 h.
    expect(oneLayerText(en, stopsModel(EKMAN_DEFAULTS))).toBe(
      "The slowest mode, n = 0, has the form of the simulator's one-layer model: w′ = (−k − i f) w (w = u + iv: its velocity), " +
        "with k = 0.0888 and f = 0.263 per hour, one turn every 23.93 h.",
    );
    expect(oneLayerText(en, stopsModel({ ...EKMAN_DEFAULTS, lat: -30 }))).toContain("f = −0.263 per hour");
    expect(oneLayerText(en, stopsModel({ ...EKMAN_DEFAULTS, lat: 0 }))).toBe(
      "f = 0 (on the equator, or without rotation): the modes fade without turning; the slowest has k = 0.0888 per hour.",
    );
    expect(oneLayerText(en, stopsModel({ ...EKMAN_DEFAULTS, spin: 0 }))).toContain("without turning");
    // The Moon at 30° N: f = 2π / 655.72 = 0.00958212 per hour. At 1° N one turn takes 655.72 / (2 sin 1°) =
    // 18785.95 h.
    expect(oneLayerText(en, stopsModel(on("moon")))).toContain("f = 0.00958 per hour, one turn every 656 h.");
    expect(oneLayerText(en, stopsModel(on("moon", { lat: 1 })))).toContain("f = 0.000334 per hour, one turn every 18786 h.");
  });
});
