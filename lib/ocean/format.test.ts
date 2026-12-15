import { describe, expect, it } from "vitest";
import { fixed, trimFixed } from "./format";

describe("readout formatting", () => {
  it("uses a true minus and never prints a negative zero", () => {
    expect(fixed(-0.0036, 3)).toBe("−0.004");
    expect(fixed(-0.0003, 3)).toBe("0.000");
    expect(fixed(12.859, 2)).toBe("12.86");
    expect(fixed(-12.293, 2)).toBe("−12.29");
    expect(fixed(NaN, 2)).toBe("—");
  });

  it("trims trailing zeros only after a decimal point", () => {
    expect(trimFixed(0.03, 3)).toBe("0.03");
    expect(trimFixed(-0.03, 3)).toBe("−0.03");
    expect(trimFixed(0.01, 3)).toBe("0.01");
    expect(trimFixed(0, 3)).toBe("0");
    expect(trimFixed(-0, 3)).toBe("0");
    expect(trimFixed(0.5, 3)).toBe("0.5");
    expect(trimFixed(10, 0)).toBe("10");
    expect(trimFixed(100, 2)).toBe("100");
  });
});
