import { describe, expect, it } from "vitest";
import { directionKey, eigenPairText, eigenText, fixed, headingName, latitudeParts, signedFixed, trimFixed } from "./format";
import { globeTestCases } from "./globe.fixtures";
import { latitudeAt, projectGlobe } from "./globe";

describe("readout formatting", () => {
  it("uses a true minus and never prints a negative zero", () => {
    expect(fixed(-0.0036, 3)).toBe("−0.004");
    expect(fixed(-0.0003, 3)).toBe("0.000");
    expect(fixed(12.859, 2)).toBe("12.86");
    expect(fixed(-12.293, 2)).toBe("−12.29");
    expect(fixed(NaN, 2)).toBe("—");
  });

  it("names latitudes and headings", () => {
    expect(latitudeParts(30)).toEqual({ kind: "north", value: "30" });
    expect(latitudeParts(-60)).toEqual({ kind: "south", value: "60" });
    expect(latitudeParts(0)).toEqual({ kind: "equator", value: "0" });
    const names = "N|NNE|NE|ENE|E|ESE|SE|SSE|S|SSW|SW|WSW|W|WNW|NW|NNW";
    expect(headingName(-0.0036, -0.8353, names)).toEqual({ name: "S", degrees: 180 });
    expect(headingName(1, 0, names)).toEqual({ name: "E", degrees: 90 });
    expect(headingName(0, 0, names)).toBeNull();
    expect(directionKey(Math.PI / 2)).toBe("dirN");
    expect(directionKey((125 * Math.PI) / 180)).toBe("dirNW");
    expect(directionKey(-Math.PI / 2)).toBe("dirS");
  });

  it("writes the eigenvalues −k ± f i", () => {
    expect(eigenText(0.03, 0.2625)).toBe("−0.030 ± 0.263i");
    expect(eigenText(0, 0.2625)).toBe("±0.263i");
    expect(eigenText(0.05, 0)).toBe("−0.050, −0.050");
    expect(eigenText(0.03, -0.2625)).toBe("−0.030 ± 0.263i");
  });
});

describe("the globe", () => {
  it("returns the latitude of a projected point (orthographic projection and its inverse)", () => {
    for (const { view, lat, lon } of globeTestCases) {
      const p = projectGlobe(view, lat, lon);
      expect(p.z).toBeGreaterThanOrEqual(0);
      expect(latitudeAt(view, p.x, p.y)).toBeCloseTo(lat, 9);
    }
    expect(latitudeAt({ lon: 0, tilt: 0 }, 2, 0)).toBeNull();
    // Facing the equator head-on, the top of the disc is the north pole.
    expect(latitudeAt({ lon: 0, tilt: 0 }, 0, 1)).toBeCloseTo(90, 9);
  });
});

describe("round 15: the lecture's numbers", () => {
  // f(30°) = 2Ω sin 30° = Ω = 7.2921159e-5 · 3600 = 0.26251617 1/h.
  const OMEGA_H = 7.2921159e-5 * 3600;

  it("trims trailing zeros only after a decimal point", () => {
    expect(trimFixed(0.03, 3)).toBe("0.03");
    expect(trimFixed(-0.03, 3)).toBe("−0.03");
    expect(trimFixed(0.01, 3)).toBe("0.01");
    expect(trimFixed(0, 3)).toBe("0");
    expect(trimFixed(0.5, 3)).toBe("0.5");
    expect(trimFixed(10, 0)).toBe("10");
    expect(trimFixed(100, 2)).toBe("100");
  });

  it("signs a value explicitly and prints a value that rounds to zero as 0", () => {
    expect(signedFixed(OMEGA_H, 4)).toBe("+0.2625");
    expect(signedFixed(-OMEGA_H, 4)).toBe("−0.2625");
    expect(signedFixed(0, 4)).toBe("0");
    expect(signedFixed(-0, 4)).toBe("0");
    expect(signedFixed(0.00004, 4)).toBe("0");
    expect(signedFixed(-0.00004, 4)).toBe("0");
  });

  it("writes λ = −k ± |f| i", () => {
    expect(eigenPairText(-0.03, OMEGA_H)).toBe("−0.03 ± 0.2625i");
    expect(eigenPairText(-0, OMEGA_H)).toBe("0 ± 0.2625i");
    expect(eigenPairText(-0.01, 2 * OMEGA_H * Math.sin(Math.PI / 12))).toBe("−0.01 ± 0.1359i");
    expect(eigenPairText(-0.01, 2 * OMEGA_H * Math.sin(Math.PI / 3))).toBe("−0.01 ± 0.4547i");
  });
});
