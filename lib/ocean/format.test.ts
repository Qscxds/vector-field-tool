import { describe, expect, it } from "vitest";
import { directionKey, eigenText, fixed, headingName, latitudeParts } from "./format";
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
