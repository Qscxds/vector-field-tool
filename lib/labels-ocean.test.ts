/**
 * Round 16 (AE): the lab's sentences. The numbers are the slides' (derived in
 * lib/ocean/experiments.test.ts): drag 1.000 / 0.487 m/s at 24 h and 23.93 h per turn; latitude
 * 46.24 / 23.93 / 13.82 h and 0.787 m/s; hemisphere λ = −0.03 ± 0.2625i, v = −0.835 / 0.835 m/s at
 * 6 h, the northern buoy 12.86 km east and 12.29 km south.
 */
import { describe, expect, it } from "vitest";
import { LABELS } from "./labels";
import { answerText, classText, currentName, lambdaText, latitudeText, periodText } from "./labels-ocean";
import { currentFacts, experimentCurrents } from "./ocean/experiments";

const en = LABELS.en;
const zh = LABELS.zh;

describe("the lab's names and numbers", () => {
  it("names latitudes and the currents of each experiment", () => {
    expect([latitudeText(en, 30), latitudeText(en, -30), latitudeText(en, 0), latitudeText(en, -0.4)]).toEqual(["30° N", "30° S", "Equator", "Equator"]);
    expect([latitudeText(zh, 30), latitudeText(zh, -60)]).toEqual(["北纬 30°", "南纬 60°"]);
    expect(experimentCurrents("drag").map((c) => currentName(en, "drag", c))).toEqual(["k = 0", "k = 0.03"]);
    expect(experimentCurrents("latitude").map((c) => currentName(en, "latitude", c))).toEqual(["15° N", "30° N", "60° N"]);
    expect(currentName(en, "explore", { k: 0.045, lat: -12, tone: "teal" })).toBe("k = 0.045, 12° S");
  });

  it("writes λ = −k ± |f| i as the slides do", () => {
    const [still, slowed] = experimentCurrents("drag").map(currentFacts);
    expect(lambdaText(en, still)).toBe("±0.2625i");
    expect(lambdaText(en, slowed)).toBe("−0.03 ± 0.2625i");
    expect(lambdaText(en, currentFacts({ k: 0.03, lat: 0, tone: "teal" }))).toBe("−0.03 (twice)");
    expect(lambdaText(en, currentFacts({ k: 0, lat: 0, tone: "teal" }))).toBe("0 (twice)");
    expect(periodText(en, slowed)).toBe("23.93");
    expect(periodText(en, currentFacts({ k: 0.03, lat: 0, tone: "teal" }))).toBe("none");
  });

  it("classifies from the exact signs", () => {
    expect(classText(en, currentFacts({ k: 0.03, lat: 30, tone: "teal" }))).toBe("Spiral sink: asymptotically stable, turns clockwise.");
    expect(classText(en, currentFacts({ k: 0, lat: -30, tone: "teal" }))).toBe("Center: stable, no decay, turns counterclockwise.");
    expect(classText(en, currentFacts({ k: 0.03, lat: 0, tone: "teal" }))).toBe("Sink without turning: asymptotically stable, does not turn.");
    expect(classText(zh, currentFacts({ k: 0.03, lat: 30, tone: "teal" }))).toBe("螺旋汇：渐近稳定，顺时针转。");
  });
});

describe("the answers", () => {
  it("drag: 0.487 against 1.000 m/s at 24 h, 23.93 h per turn", () => {
    const [p] = answerText(en, "drag")!;
    expect(p).toContain("at 24 h it is 0.487 m/s");
    expect(p).toContain("keeps 1.000 m/s");
    expect(p).toContain("23.93 h per turn");
    expect(answerText(zh, "drag")![0]).toContain("24 h 时它是 0.487 m/s");
  });

  it("latitude: 60° N; 46.24, 23.93, 13.82 h; 0.787 m/s", () => {
    const [p] = answerText(en, "latitude")!;
    expect(p.startsWith("The current at 60° N.")).toBe(true);
    expect(p).toContain("46.24 h at 15° N, 23.93 h at 30° N, 13.82 h at 60° N");
    expect(p).toContain("0.787 m/s at 24 h");
    expect(answerText(zh, "latitude")![0]).toContain("北纬 15° 46.24 h，北纬 30° 23.93 h，北纬 60° 13.82 h");
  });

  it("hemisphere: the same λ, v = −0.835 and 0.835 m/s at 6 h, the buoy 12.86 km east, 12.29 km south", () => {
    const [p, q] = answerText(en, "hemisphere")!;
    expect(p).toContain("λ ≈ −0.03 ± 0.2625i per hour");
    expect(p).toContain("At 6 h, v = −0.835 and 0.835 m/s, at the same speed 0.835 m/s.");
    expect(q).toBe("The buoy at 30° N is then 12.86 km east and 12.29 km south of where it started.");
    expect(answerText(en, "explore")).toBeNull();
  });

  it("leaves no placeholder unfilled", () => {
    for (const L of [en, zh]) {
      for (const id of ["drag", "latitude", "hemisphere"] as const) {
        for (const p of answerText(L, id)!) expect(p, p).not.toMatch(/\{\w+\}/);
      }
    }
  });
});
