/**
 * Round 17 (AF), round 18 (AG), round 19 (AH): the Ekman views' state, every number derived by hand. The camera and
 * the column's scale are in column.test.ts.
 *
 * The slides' case (30° N, A = 0.1 m²/s, a wind of 8 m/s): τ = 1.2 · 0.0013 · 8² = 0.09984 N/m²,
 * |W(0)| = 0.09984 / (1025 · √(7.2921159e-6)) = 0.09984 / 2.767902 = 0.0360707 m/s (slide 8: 3.6),
 * then 1.3270, 0.48816, 0.155876 cm/s at d, 2d, πd with d = 52.3708 m: depths 52, 105, 165 m.
 * The wind stops in a layer of H = 100 m: k = 0.1 π² / 40000 = 2.4674011e-5 /s = 0.0888264 per hour,
 * fading times 1/k = 11.258 h, 1/(9k) = 1.2509 h, 1/(25k) = 0.450317 h; f = 0.262516 per hour.
 */
import { describe, expect, it } from "vitest";
import { CAMERA_3D, CAMERA_ABOVE } from "./column";
import { coriolisSI, layerSeries, layerSteadyAt, MODE_TERMS, seriesAt } from "./ekman";
import {
  BLOW_SLIDER,
  blowFromSlider,
  blowToSlider,
  clockStart,
  coriolisOf,
  EKMAN_DEFAULTS,
  ekmanReducer,
  exploreFromStops,
  glideStep,
  glidingOf,
  initialEkmanState,
  isReference,
  labEntry,
  labKeyCommand,
  labQuery,
  modesFrame,
  modesImHalf,
  modesReach,
  MODES_IM_HALF,
  presetOf,
  RANGES,
  snapControls,
  snapTo,
  spiralModel,
  STOPS_END,
  stopsModel,
  VIEW_ORDER,
  windStressFromSpeed,
  type EkmanControls,
} from "./ekman-lab";
import type { KeyInput } from "./experiments";
import { cAbs, cSub } from "./physics";
import { WORLDS, type WorldId } from "./worlds";

const key = (k: string, target: KeyInput["target"] = "none"): KeyInput => ({ key: k, ctrl: false, meta: false, alt: false, repeat: false, target });
/** The slides' case with another world's rotation and gravity, as its button sets them. */
const on = (world: WorldId): EkmanControls => snapControls(EKMAN_DEFAULTS, { world });

describe("the views and the link", () => {
  it("opens the simulator's drag experiment by default and keeps the old lecture links", () => {
    expect(VIEW_ORDER).toEqual(["spiral", "stops", "drag", "latitude", "hemisphere", "explore"]);
    expect(labEntry({})).toBe("drag");
    expect(labEntry({ view: "spiral" })).toBe("spiral");
    expect(labEntry({ view: ["stops", "drag"] })).toBe("stops");
    expect(labEntry({ view: "hemisphere" })).toBe("hemisphere");
    expect(labEntry({ mode: "lecture", scene: "7" })).toBe("latitude");
    expect(labEntry({ view: "storm" })).toBe("drag");
    expect(labQuery("zh", "spiral")).toBe("?loc=zh&view=spiral");
  });
});

describe("the controls", () => {
  it("snap to their grids without binary noise", () => {
    expect(snapTo(0.123, RANGES.A, 0.1)).toBe(0.12);
    expect(snapTo(0.07000000000000001, RANGES.A, 0.1)).toBe(0.07);
    expect(snapTo(0, RANGES.A, 0.1)).toBe(0.01);
    expect(snapTo(103, RANGES.H, 100)).toBe(105);
    expect(snapTo(400, RANGES.H, 100)).toBe(200);
    expect(snapTo(30.6, RANGES.lat, 30)).toBe(31);
    expect(snapTo(-0.4, RANGES.lat, 30)).toBe(0);
    expect(Object.is(snapTo(-0.4, RANGES.lat, 30), 0)).toBe(true);
    expect(snapTo(Number.NaN, RANGES.wind, 8)).toBe(8);
  });

  it("turn a wind of 8 m/s into the slides' stress of about 0.1 N/m²", () => {
    expect(windStressFromSpeed(8)).toBeCloseTo(0.09984, 12);
    expect(windStressFromSpeed(16)).toBeCloseTo(4 * 0.09984, 12);
  });

  it("snap the round-18 controls: the world, the hours of wind, the tilt", () => {
    const snap = (patch: Partial<EkmanControls>) => snapControls(EKMAN_DEFAULTS, patch);
    expect(EKMAN_DEFAULTS).toMatchObject({ world: "earth", blow: Infinity, tilt: 0 });
    expect(snap({ world: "mars" }).world).toBe("mars");
    for (const bad of ["pluto", "constructor", "__proto__"]) expect(snap({ world: bad as never }).world).toBe("earth");
    expect([snap({ blow: 12.4 }).blow, snap({ blow: 0 }).blow, snap({ blow: 500 }).blow, snap({ blow: Infinity }).blow]).toEqual([12, 1, 72, Infinity]);
    expect(snap({ blow: Number.NaN }).blow).toBe(Infinity);
    expect([snap({ tilt: 1.3 }).tilt, snap({ tilt: -2 }).tilt, snap({ tilt: 9 }).tilt]).toEqual([1.5, 0, 5]);
    // The slider's last step, beyond 72 h, is the endless wind.
    expect([BLOW_SLIDER.min, BLOW_SLIDER.max]).toEqual([1, 73]);
    for (const hours of [1, 12, 72, Infinity]) expect(blowFromSlider(blowToSlider(hours))).toBe(hours);
    expect([blowToSlider(Infinity), blowFromSlider(73)]).toEqual([73, Infinity]);
  });

  it("take f from the rotation and the latitude", () => {
    // f = 2Ω sin 30° = Ω: 7.2921159e-5, 2π/88642.44 = 7.088236e-5, 2π/2360592 = 2.661699e-6 rad/s.
    expect(coriolisOf(on("earth"))).toBeCloseTo(7.2921159e-5, 15);
    expect(coriolisOf(on("mars"))).toBeCloseTo(7.088236e-5, 11);
    expect(coriolisOf({ ...on("moon"), lat: -30 })).toBeCloseTo(-2.661699e-6, 12);
    expect(coriolisOf({ lat: 30, spin: 0.5 })).toBeCloseTo(3.64605795e-5, 15);
    // Exactly 0 on the equator and without rotation, never −0 in the south.
    expect([coriolisOf({ lat: 0, spin: 2 }), coriolisOf({ lat: 90, spin: 0 }), coriolisOf({ lat: -90, spin: 0 })].map((f) => Object.is(f, 0))).toEqual([true, true, true]);
  });

  it("turn the world faster or slower, with three presets (round 19)", () => {
    const snap = (c: EkmanControls, patch: Partial<EkmanControls>) => snapControls(c, patch);
    expect([EKMAN_DEFAULTS.spin, presetOf(EKMAN_DEFAULTS)]).toEqual([1, "earth"]);
    expect([0.123, -1, 3, Number.NaN].map((spin) => snap(EKMAN_DEFAULTS, { spin }).spin)).toEqual([0.12, 0, 2, 1]);
    // A preset has its own rotation, between the slider's steps.
    const moon = on("moon");
    expect([moon.spin, moon.world, presetOf(moon)]).toEqual([WORLDS.moon.spin, "moon", "moon"]);
    expect(presetOf(on("mars"))).toBe("mars");
    // Dragged on from there no preset is on, and the sea keeps the Moon's gravity…
    const between = snap(moon, { spin: 0.04 });
    expect([between.spin, between.world, presetOf(between)]).toEqual([0.04, "moon", null]);
    // …until the slider stands on the Earth's own rotation, or a fast drag passes it without stopping there.
    expect(snap(between, { spin: 1 })).toEqual(EKMAN_DEFAULTS);
    expect(snap(between, { spin: 1.5 })).toEqual({ ...EKMAN_DEFAULTS, spin: 1.5 });
    expect(snap(snap(on("mars"), { spin: 0.5 }), { spin: 1.03 }).world).toBe("earth");
    // From the Earth downwards it stays the Earth, and below 1 a preset's gravity is not lost by moving on.
    expect(snap(EKMAN_DEFAULTS, { spin: 0.5 }).world).toBe("earth");
    expect(snap(between, { spin: 0.99 }).world).toBe("moon");
  });
});

describe("the steady wind", () => {
  it("prints the slide-8 table at the defaults", () => {
    const m = spiralModel(EKMAN_DEFAULTS)!;
    expect(m.d).toBeCloseTo(52.3708, 3);
    expect(m.tau).toBeCloseTo(0.09984, 12);
    expect(m.rows.map((r) => r.tag)).toEqual(["surface", "d", "2d", "pid"]);
    expect(m.rows.map((r) => Math.round(r.depth))).toEqual([0, 52, 105, 165]);
    expect(m.rows.map((r) => r.speed * 100)).toEqual([
      expect.closeTo(3.60707, 4),
      expect.closeTo(1.32697, 4),
      expect.closeTo(0.488162, 5),
      expect.closeTo(0.155876, 5),
    ]);
    expect(m.rows.map((r) => Math.round(r.angle))).toEqual([45, 102, 160, 225]);
    expect(m.surfaceAngle).toBe(45);
    expect(m.transportAngle).toBe(90);
    // M = τ/(ρ f) = 0.09984 / 0.074744188 = 1.335756 m²/s.
    expect(cAbs(m.M)).toBeCloseTo(1.335756, 5);
  });

  it("goes deeper and faster where the world turns slowly, at the same angles", () => {
    // The Moon at 30°: d = √(0.2 / 2.661699e-6) = 274.117 m, |W(0)| = 0.09984 / (1025 √2.661699e-7) =
    // 0.188800 m/s, then e^{−1}, e^{−2}, e^{−π} of it. M = 0.09984 / (1025 · 2.661699e-6) = 36.595 m²/s.
    const moon = spiralModel(on("moon"))!;
    expect(moon.rows.map((r) => Math.round(r.depth))).toEqual([0, 274, 548, 861]);
    expect(moon.rows.map((r) => r.speed * 100)).toEqual([expect.closeTo(18.87997, 4), expect.closeTo(6.94555, 4), expect.closeTo(2.55513, 4), expect.closeTo(0.815877, 5)]);
    expect(moon.rows.map((r) => Math.round(r.angle))).toEqual([45, 102, 160, 225]);
    expect(cAbs(moon.M)).toBeCloseTo(36.595, 3);
    expect(moon.transportAngle).toBe(90);
    // Mars turns almost like the Earth: 2π/88642.44 gives M = 1.374177 instead of 1.335756 m²/s.
    expect(cAbs(spiralModel(on("mars"))!.M)).toBeCloseTo(1.374177, 5);
  });

  it("solves the friction profiles with the world's own spin", () => {
    // (A W′)′ = i f W with A = 0.02 + 0.18 e^(z/40) at 30°, by finite differences on two grids outside this
    // repository: the Earth 3.0881 cm/s at 52.71°, Mars 3.1397 at 52.78°, the Moon 24.9483 at 57.90°.
    const at = (world: "earth" | "mars" | "moon") => spiralModel({ ...on(world), profile: "weaker" })!;
    expect((["earth", "mars", "moon"] as const).map((w) => at(w).surfaceSpeed * 100)).toEqual([expect.closeTo(3.0881, 3), expect.closeTo(3.1397, 3), expect.closeTo(24.9483, 3)]);
    expect((["earth", "mars", "moon"] as const).map((w) => at(w).surfaceAngle)).toEqual([expect.closeTo(52.7146, 2), expect.closeTo(52.7829, 2), expect.closeTo(57.9026, 2)]);
    // Theorem 2 holds there as well: 36.595 m²/s, 90° to the right.
    expect(cAbs(at("moon").M)).toBeCloseTo(36.595, 2);
    expect(at("moon").transportAngle).toBeCloseTo(90, 3);
  });

  it("has no steady current without rotation, and a shallower, slower one when it doubles", () => {
    expect(spiralModel({ ...EKMAN_DEFAULTS, spin: 0 })).toBeNull();
    // d and |W(0)| go like 1/√f: 52.3708 / √2 = 37.0318 m and 3.60707 / √2 = 2.55058 cm/s.
    const twice = spiralModel({ ...EKMAN_DEFAULTS, spin: 2 })!;
    expect(twice.d).toBeCloseTo(37.0318, 3);
    expect(twice.surfaceSpeed * 100).toBeCloseTo(2.55058, 4);
  });

  it("is fastest at the surface for every friction profile", () => {
    for (const profile of ["constant", "weaker", "stronger"] as const) {
      for (const spin of [0.04, 1, 2]) {
        const m = spiralModel({ ...EKMAN_DEFAULTS, profile, spin })!;
        for (let depth = 1; depth <= 200; depth += 7) expect(cAbs(m.at(depth))).toBeLessThan(m.surfaceSpeed);
      }
    }
  });

  it("knows the slides' case, whatever the depth looked at", () => {
    expect(isReference(EKMAN_DEFAULTS)).toBe(true);
    const elsewhere: EkmanControls = { ...EKMAN_DEFAULTS, probe: 80, H: 150, blow: 12, tilt: 2 };
    expect(isReference(elsewhere)).toBe(true);
    expect(isReference(on("mars"))).toBe(false);
    expect(isReference({ ...EKMAN_DEFAULTS, A: 0.11 })).toBe(false);
    expect(isReference({ ...EKMAN_DEFAULTS, lat: -30 })).toBe(false);
    expect(isReference({ ...EKMAN_DEFAULTS, profile: "weaker" })).toBe(false);
  });

  it("has no steady current on the equator and turns left in the south", () => {
    expect(spiralModel({ ...EKMAN_DEFAULTS, lat: 0 })).toBeNull();
    const s = spiralModel({ ...EKMAN_DEFAULTS, lat: -30 })!;
    expect(s.surfaceAngle).toBe(-45);
    expect(s.transportAngle).toBe(-90);
    expect(s.rows[3].angle).toBeCloseTo(-225, 10);
  });

  it("reads the friction profiles of slide 10 with unwrapped angles", () => {
    const weaker = spiralModel({ ...EKMAN_DEFAULTS, profile: "weaker" })!;
    const stronger = spiralModel({ ...EKMAN_DEFAULTS, profile: "stronger" })!;
    expect(weaker.d).toBeNull();
    // Slide 10 with the slides' τ = 0.1; the angles do not depend on τ (the problem is linear in it).
    expect(Number(weaker.surfaceAngle.toFixed(1))).toBe(52.7);
    expect(Number(stronger.surfaceAngle.toFixed(1))).toBe(35.8);
    expect(weaker.transportAngle).toBeCloseTo(90, 4);
    expect(stronger.transportAngle).toBeCloseTo(90, 4);
    expect(weaker.rows.map((r) => r.depth)).toEqual([0, 40, 80, 160]);
    // Deeper water keeps turning right: the angles only grow, past 180° within the column.
    const angles = [0, 20, 40, 80, 160, 240].map((z) => weaker.angleAt(z));
    for (let i = 1; i < angles.length; i++) expect(angles[i]).toBeGreaterThan(angles[i - 1]);
    expect(angles[5]).toBeGreaterThan(180);
    // Below the samples (800 m) the exact deep exponential continues the angle without a jump
    // (the true change over 0.2 mm is 2.4°/m · 2e-4 m = 5e-4°)…
    expect(Math.abs(weaker.angleAt(800.0001) - weaker.angleAt(799.9999))).toBeLessThan(0.01);
    // …and keeps turning at 1/d_deep radians per metre, d_deep = √(2 · 0.02 / 7.2921159e-5) = 23.4209 m
    // (A → 0.02 deep down): 100 m more is 4.26969 rad = 244.635°, to the right in the north.
    expect(weaker.angleAt(900) - weaker.angleAt(800)).toBeCloseTo(244.635, 2);
    const weakerSouth = spiralModel({ ...EKMAN_DEFAULTS, lat: -30, profile: "weaker" })!;
    expect(weakerSouth.angleAt(900) - weakerSouth.angleAt(800)).toBeCloseTo(-244.635, 2);
    expect(Math.abs(weakerSouth.angleAt(800.0001) - weakerSouth.angleAt(799.9999))).toBeLessThan(0.01);
  });
});

describe("the wind stops", () => {
  it("lists λ_n per hour and how fast each mode fades", () => {
    const m = stopsModel(EKMAN_DEFAULTS);
    expect(m.kh).toBeCloseTo(0.0888264, 6);
    expect(m.fh).toBeCloseTo(0.262516, 6);
    expect(m.period).toBeCloseTo(23.934, 3);
    expect(m.modes.map((r) => r.lambda.re)).toEqual([expect.closeTo(-0.0888264, 6), expect.closeTo(-0.799438, 5), expect.closeTo(-2.22066, 4)]);
    expect(m.modes.every((r) => r.lambda.im === -m.fh)).toBe(true);
    expect(m.modes.map((r) => r.efold)).toEqual([expect.closeTo(11.2579, 3), expect.closeTo(1.25088, 4), expect.closeTo(0.450316, 5)]);
    // After an endless wind the clock begins at the stop; the sea is flat.
    expect([m.start, m.share, m.slope]).toEqual([0, null, null]);
    expect(stopsModel({ ...EKMAN_DEFAULTS, lat: 0 }).period).toBeNull();
  });

  it("starts from the steady layer current and reads every later time from the series", () => {
    // At the stop the series with its closed-form remainder is W_s itself, so the start curve is read
    // from W_s; later times go through seriesAt, whatever time was asked before (cached factors).
    const m = stopsModel(EKMAN_DEFAULTS);
    const params = { A: 0.1, f: coriolisSI(30), tau: windStressFromSpeed(8), H: 100 };
    const series = layerSeries(params);
    for (const depth of [0, 30, 100]) {
      const start = m.at(depth, 0);
      expect(start).toEqual(layerSteadyAt(-depth, params));
      const viaSeries = seriesAt(series, -depth, 0);
      expect(cAbs(cSub(start, viaSeries))).toBeLessThan(1e-15);
    }
    const later = m.at(30, 2);
    m.at(70, 5);
    m.at(10, 0);
    expect(m.at(30, 2)).toEqual(later);
    expect(seriesAt(layerSeries(params), -30, 7200)).toEqual(later);
  });

  it("runs from the first hour of a finite wind and keeps its modes' sizes", () => {
    // 12 h of wind: |1 − e^{λ_0 T}| = 1.344402 (30° N turns by 3.1502 rad in 12 h), |c_0| = 2 · 0.09984 /
    // (1025 · 100 · 7.69825e-5) = 0.0253057 m/s.
    const m = stopsModel({ ...EKMAN_DEFAULTS, blow: 12 });
    expect(m.start).toBe(-12);
    expect(m.share).toBeCloseTo(1.344402, 6);
    expect(m.amplitude(0, -12)).toBe(0);
    expect(m.amplitude(0, 0)).toBeCloseTo(0.0340211, 7);
    // After 12 h more: e^{−0.0888264 · 12} = 0.344412 of it.
    expect(m.amplitude(0, 12)).toBeCloseTo(0.0117173, 7);
    // Half-way through the wind 1.161662 of the steady size: the table counts up while it blows.
    expect(m.amplitude(0, -6)).toBeCloseTo(0.0293967, 7);
    expect(m.at(40, -12)).toEqual({ re: 0, im: 0 });
    // The dashed curve of every frame is the current at the stop, cached per depth.
    const params = { A: 0.1, f: coriolisSI(30), tau: windStressFromSpeed(8), H: 100 };
    const series = layerSeries(params, MODE_TERMS, 12 * 3600);
    for (const depth of [0, 35, 35.25, 100]) {
      expect(m.at(depth, 0)).toEqual(seriesAt(series, -depth, 0));
      expect(m.at(depth, 0)).toBe(m.at(depth, 0));
      expect(m.at(depth, -5)).toEqual(seriesAt(series, -depth, -5 * 3600));
    }
  });

  it("adds gravity only on a tilted sea, and that current stays", () => {
    // 3 cm per 100 km: g s = 9.82 · 3e-7. W(0) = (g s/f)(1 − 1/cosh(mH)), mH = 1.909466 (1 + i):
    // 4.604707 cm/s at 75.629° to the right of downhill; Mars (3.73) 1.796259 at 75.031°; the Moon
    // (1.62) 2.415896 at 6.3305°: it turns too slowly to turn the water aside.
    const at = (world: "earth" | "mars" | "moon") => stopsModel({ ...on(world), tilt: 3 }).slope!;
    expect(at("earth").push).toBeCloseTo(2.946e-6, 15);
    expect([at("earth").surfaceSpeed, at("mars").surfaceSpeed, at("moon").surfaceSpeed].map((v) => v * 100)).toEqual([
      expect.closeTo(4.604707, 5),
      expect.closeTo(1.796259, 5),
      expect.closeTo(2.415896, 5),
    ]);
    expect([at("earth").surfaceAngle, at("mars").surfaceAngle, at("moon").surfaceAngle]).toEqual([
      expect.closeTo(75.629, 3),
      expect.closeTo(75.0308, 3),
      expect.closeTo(6.3305, 3),
    ]);
    // 48 h after the stop the wind's part is |c_0| e^{−4.263667} = 3.5607e-4 m/s: what is left is the tilt's.
    const m = stopsModel({ ...EKMAN_DEFAULTS, tilt: 3 });
    expect(cAbs(cSub(m.at(0, 48), m.slope!.at(0)))).toBeCloseTo(3.5607e-4, 8);
    // The modes and their λ_n do not know about it, and the water below the layer stays still.
    expect(m.modes).toEqual(stopsModel(EKMAN_DEFAULTS).modes);
    expect(m.at(101, 0)).toEqual({ re: 0, im: 0 });
  });

  it("turns by the world's f, fades by A and H alone", () => {
    const [earth, mars, moon] = (["earth", "mars", "moon"] as const).map((world) => stopsModel(on(world)));
    expect([mars.kh, moon.kh]).toEqual([earth.kh, earth.kh]);
    // One turn at 30° is the world's own rotation period: 2π/(2Ω sin 30°) = 2π/Ω.
    expect(mars.period).toBeCloseTo(24.6229, 10);
    expect(moon.period).toBeCloseTo(655.72, 9);
    expect(moon.modes.map((r) => r.efold)).toEqual(earth.modes.map((r) => r.efold));
  });

  it("draws the eigenvalues in a frame that lets the sliders move them", () => {
    // −25k = −2.2207 per hour; 1.1 × 2.2207 = 2.443 fits the step 2.5.
    const frame = modesFrame(stopsModel(EKMAN_DEFAULTS).modes);
    expect([frame.xMin, frame.yMin, frame.yMax]).toEqual([-2.5, -0.7, 0.7]);
    // 0.28 × 2.5 = 0.7 (in binary one ulp above).
    expect(frame.xMax).toBeCloseTo(0.7, 15);
    // A = 0.05 halves k: 1.1 × 1.1103 = 1.221 fits 2, the same frame as A = 0.06 (1.465).
    expect(modesReach(-1.11033)).toBe(2);
    expect(modesReach(-1.33240)).toBe(2);
    // H = 20, A = 0.3: k = 0.3 π² / 1600 · 3600 = 6.662, −25k = −166.6: the step 200.
    expect(modesReach(-166.55)).toBe(200);
    // |f| ≤ 2Ω = 0.525 per hour at the poles: the line Im λ = −f stays inside ±0.7, at three quarters.
    expect((2 * 0.262516) / MODES_IM_HALF).toBeCloseTo(0.75, 4);
  });

  it("makes room for a faster rotation without letting the line stand still (round 19)", () => {
    expect([modesImHalf(0), modesImHalf(0.262516), modesImHalf(-0.52)]).toEqual([0.7, 0.7, 0.7]);
    // Where the Earth's range ends, 0.525, the two rules meet: 0.525 / (0.95 − 0.2) = 0.7.
    expect(modesImHalf(-0.525001)).toBeCloseTo(0.7, 5);
    // Twice the Earth's rotation at the pole, f = 1.05 per hour: 0.95 − 0.2 √(1/2) = 0.808579 of the height.
    expect(1.05 / modesImHalf(1.05)).toBeCloseTo(0.808579, 6);
    expect(1.05 / modesImHalf(-1.05)).toBeCloseTo(0.808579, 6);
    let share = 0;
    for (let f = 0.02; f <= 1.06; f += 0.02) {
      expect(f / modesImHalf(f)).toBeGreaterThan(share);
      share = f / modesImHalf(f);
    }
    const fast = modesFrame(stopsModel({ ...EKMAN_DEFAULTS, lat: 90, spin: 2 }).modes);
    expect(fast.yMax).toBeCloseTo(modesImHalf(4 * 0.262516), 5);
    expect(fast.yMin).toBe(-fast.yMax);
  });

  it("knows the fastest current of its clock, which the scale follows (round 19)", () => {
    // ekman.test.ts: after an endless wind the clock starts with the steady 3.73259 cm/s; a wind of 1 h
    // reaches 2.07901, of 3 h 3.51338, and from 8.697 h on the overshoot of 4.82104 is on the clock.
    const cm = (patch: Partial<EkmanControls>) => stopsModel({ ...EKMAN_DEFAULTS, ...patch }).strongest * 100;
    expect([1, 3, 12, 72, Infinity].map((blow) => cm({ blow }))).toEqual([2.07901, 3.51338, 4.82104, 4.82104, 3.73259].map((v) => expect.closeTo(v, 3)));
    // A tilt of 3 cm per 100 km adds its own fastest, 4.604707: 8.337295.
    expect(cm({ tilt: 3 })).toBeCloseTo(8.337295, 3);
    expect(cm({ spin: 0 })).toBeCloseTo(9.740488, 5);
    // The Moon's rotation after 12 h of wind: 7.01727 (the Earth's 4.82104): the faster one has the wider scale.
    expect(cm({ blow: 12, spin: 0.036501 })).toBeCloseTo(7.01727, 3);
    // Gravity on its way from one world to another (a glide): the tilt's part goes with g, 4.604707 · 5/9.82.
    expect(stopsModel({ ...EKMAN_DEFAULTS, tilt: 3 }, 5).strongest * 100).toBeCloseTo(3.732588 + 2.344555, 3);
    // Nothing the clock shows is faster, at any depth: 12 h of wind, a tilted sea, 48 h after it.
    const m = stopsModel({ ...EKMAN_DEFAULTS, blow: 12, tilt: 1.5, lat: 60 });
    for (let t = -12; t <= 48; t += 0.5) for (let depth = 0; depth < 100; depth += 10) expect(cAbs(m.at(depth, t))).toBeLessThan(m.strongest);
    // After an endless wind the fastest is the stop itself (its arrow starts on the rim when it is over 5 cm/s).
    const steady = stopsModel(EKMAN_DEFAULTS);
    expect(cAbs(steady.at(0, 0))).toBeCloseTo(steady.strongest, 12);
  });

  it("hands its slowest mode to the simulator when the explore slider reaches it", () => {
    expect(exploreFromStops(EKMAN_DEFAULTS)).toEqual({ k: 0.089, lat: 30 });
    // H = 20 m: k = 0.1 π² / 1600 · 3600 = 2.22 per hour, beyond the slider's 0.1.
    expect(exploreFromStops({ ...EKMAN_DEFAULTS, H: 20 })).toBeNull();
    // The simulator's f is the Earth's.
    expect(exploreFromStops(on("mars"))).toBeNull();
    expect(exploreFromStops({ ...EKMAN_DEFAULTS, spin: 0.99 })).toBeNull();
  });
});

describe("a picture on its way to new settings (round 19)", () => {
  const earth = { spin: 1, wind: 8, g: WORLDS.earth.g };
  const moon = { spin: WORLDS.moon.spin, wind: 8, g: WORLDS.moon.g };

  it("covers a preset's way at a steady pace and a slider's step at once", () => {
    // ln 0.0365011 = −3.3104: at 6 per second, 0.1 s give e^{−0.6} = 0.548812. Gravity's way counts 1.8
    // times (1.8 ln(1.62/9.82) = −3.2436): 9.82 e^{−0.6/1.8} = 7.03634 m/s².
    expect(glideStep(earth, moon, 0.1)).toEqual({ spin: expect.closeTo(0.548812, 6), wind: 8, g: expect.closeTo(7.03634, 5) });
    // One step of the slider: ln 1.01 · (1 − e^{−(1/60)/0.09}) = 0.00995033 · 0.169050 = 0.00168210.
    expect(glideStep(earth, { ...earth, spin: 1.01 }, 1 / 60).spin).toBeCloseTo(1.0016835, 7);
    // The wind's pull goes like U²: 2 ln(25/8) is 2.28, so 0.1 s give 8 e^{0.3} = 10.79887 m/s.
    expect(glideStep(earth, { ...earth, wind: 25 }, 0.1)).toEqual({ ...earth, wind: expect.closeTo(10.79887, 5) });
    expect(glidingOf(on("moon"))).toEqual(moon);
    expect(glidingOf(snapControls(on("moon"), { spin: 0.5 }))).toEqual({ spin: 0.5, wind: 8, g: WORLDS.moon.g });
  });

  it("arrives exactly, from the Earth to the Moon in 0.9 s, without passing it", () => {
    let s = earth;
    let frames = 0;
    let gravity = 0;
    while (s.spin !== moon.spin || s.g !== moon.g) {
      const next = glideStep(s, moon, 1 / 60);
      if (s.spin !== moon.spin) expect(next.spin).toBeLessThan(s.spin);
      expect(next.spin).toBeGreaterThanOrEqual(moon.spin);
      if (s.g !== moon.g) expect(next.g).toBeLessThan(s.g);
      expect(next.g).toBeGreaterThanOrEqual(moon.g);
      s = next;
      frames++;
      if (s.g !== moon.g) gravity = frames;
    }
    // (3.3104 − 0.54) / 6 = 0.462 s at the steady pace, then 0.09 ln(0.54 / 0.004) = 0.441 s.
    expect(frames / 60).toBeGreaterThan(0.85);
    expect(frames / 60).toBeLessThan(0.97);
    // Gravity: (3.2436 − 0.54) / 6 + 0.441 = 0.89 s, with the rotation.
    expect(gravity / 60).toBeGreaterThan(0.83);
    expect(gravity / 60).toBeLessThan(0.95);
    expect(s).toEqual(moon);
  });

  it("goes to no rotation and back through the slider's smallest step", () => {
    expect(glideStep({ ...earth, spin: 0.01 }, { ...earth, spin: 0 }, 1 / 60).spin).toBe(0);
    // 0.01 e^{0.6} = 0.018221.
    expect(glideStep({ ...earth, spin: 0 }, earth, 0.1).spin).toBeCloseTo(0.018221, 6);
    let s = earth;
    for (let i = 0; i < 100; i++) s = glideStep(s, { ...earth, spin: 0 }, 1 / 60);
    expect(s).toEqual({ ...earth, spin: 0 });
    expect(glideStep(earth, earth, 1 / 60)).toEqual(earth);
  });
});

describe("the Ekman views' state", () => {
  it("runs the wind-stop clock and stops at its end", () => {
    let s = initialEkmanState();
    s = ekmanReducer(s, { type: "togglePlay" });
    s = ekmanReducer(s, { type: "tick", dt: 1.5 });
    expect(s.t).toBeCloseTo(3, 12);
    s = ekmanReducer(s, { type: "tick", dt: 100 });
    expect(s).toMatchObject({ t: STOPS_END, playing: false });
    s = ekmanReducer(s, { type: "togglePlay" });
    expect(s).toMatchObject({ t: 0, playing: true });
    s = ekmanReducer(s, { type: "enter" });
    expect(s).toMatchObject({ t: 0, playing: false, answer: false });
  });

  it("starts the clock when the wind begins and holds it between there and the end", () => {
    let s = ekmanReducer(initialEkmanState(), { type: "seek", t: 20 });
    // A new duration shows its own current at the stop: t = 0, paused.
    s = ekmanReducer(ekmanReducer(s, { type: "togglePlay" }), { type: "controls", patch: { blow: 12 } });
    expect(s).toMatchObject({ t: 0, playing: false });
    expect(clockStart(s.controls)).toBe(-12);
    s = ekmanReducer(s, { type: "restart" });
    expect(s).toMatchObject({ t: -12, playing: false });
    s = ekmanReducer(ekmanReducer(s, { type: "togglePlay" }), { type: "tick", dt: 3 });
    expect(s.t).toBeCloseTo(-6, 12);
    expect(ekmanReducer(s, { type: "seek", t: -40 }).t).toBe(-12);
    expect(ekmanReducer(s, { type: "seek", t: 400 }).t).toBe(STOPS_END);
    expect(ekmanReducer(s, { type: "seek", t: Number.NaN })).toBe(s);
    // Another slider leaves the clock running.
    expect(ekmanReducer(s, { type: "controls", patch: { world: "moon" } })).toMatchObject({ t: s.t, playing: true });
    // At the end Play begins with the wind again; a shorter wind puts the clock back to its stop.
    const end = ekmanReducer(s, { type: "tick", dt: 1000 });
    expect(ekmanReducer(end, { type: "togglePlay" })).toMatchObject({ t: -12, playing: true });
    expect(ekmanReducer({ ...s, t: -10 }, { type: "controls", patch: { blow: 2 } }).t).toBe(0);
    // A view entered again opens at the stop, paused, with its wind kept: not where the clock was left,
    // nor at the wind's first hour.
    expect(s).toMatchObject({ t: -6, playing: true });
    expect(ekmanReducer(s, { type: "enter" })).toMatchObject({ t: 0, playing: false, controls: { blow: 12 } });
    expect(clockStart({ blow: Infinity })).toBe(0);
  });

  it("turns and zooms the picture, and leaves the state alone at the zoom's end", () => {
    const s = initialEkmanState();
    expect(ekmanReducer(s, { type: "orbit", dx: 10, dy: 5 }).camera).toEqual({ yaw: -28, pitch: 24, zoom: 1 });
    const out = ekmanReducer(s, { type: "zoom", factor: 0.5 });
    expect(out.camera).toEqual({ ...CAMERA_3D, zoom: 0.5 });
    expect(ekmanReducer(out, { type: "camera", camera: { ...CAMERA_ABOVE, zoom: 0.5 } }).camera).toEqual({ yaw: 0, pitch: 90, zoom: 0.5 });
    expect(ekmanReducer(s, { type: "zoom", factor: 1 })).toBe(s);
    // Entering a view keeps the controls and the camera.
    expect(ekmanReducer(out, { type: "enter" }).camera).toBe(out.camera);
  });

  it("snaps controls and leaves the state alone when nothing changes", () => {
    const s = initialEkmanState();
    expect(ekmanReducer(s, { type: "controls", patch: { A: 0.1 } })).toBe(s);
    // Only the three profiles: a name found on Object.prototype is not one.
    for (const bad of ["constructor", "toString", "__proto__", "linear"]) {
      expect(ekmanReducer(s, { type: "controls", patch: { profile: bad as never } }).controls.profile).toBe("constant");
    }
    expect(ekmanReducer(s, { type: "controls", patch: { A: 0.234, profile: "weaker" } }).controls).toMatchObject({ A: 0.23, profile: "weaker" });
  });

  it("has nothing to answer where f = 0, so Q does nothing there", () => {
    for (const still of [{ lat: 0 }, { spin: 0 }]) {
      const s = initialEkmanState({ ...EKMAN_DEFAULTS, ...still });
      expect(ekmanReducer(s, { type: "toggleAnswer" })).toBe(s);
    }
    // One degree north f ≠ 0: the answers open as usual.
    expect(ekmanReducer(initialEkmanState({ ...EKMAN_DEFAULTS, lat: 1 }), { type: "toggleAnswer" }).answer).toBe(true);
  });
});

describe("the keyboard", () => {
  it("opens the simulator's experiments from any view with the slides' keys", () => {
    expect(labKeyCommand("spiral", key("7"))).toEqual({ type: "view", view: "latitude" });
    expect(labKeyCommand("stops", key("6"))).toEqual({ type: "view", view: "hemisphere" });
    expect(labKeyCommand("drag", key("9"))).toEqual({ type: "view", view: "drag" });
  });

  it("steps through the six views with the arrows and a remote", () => {
    expect(labKeyCommand("drag", key("ArrowLeft"))).toEqual({ type: "view", view: "stops" });
    expect(labKeyCommand("spiral", key("PageDown"))).toEqual({ type: "view", view: "stops" });
    expect(labKeyCommand("spiral", key("PageUp"))).toBeNull();
    expect(labKeyCommand("explore", key("ArrowRight"))).toBeNull();
    // A focused slider keeps its arrows.
    expect(labKeyCommand("spiral", key("ArrowRight", "slider"))).toBeNull();
  });

  it("gives Space to the view that has a clock and Q to the views with answers", () => {
    expect(labKeyCommand("drag", key(" "))).toEqual({ type: "sim", action: { type: "togglePlay" } });
    expect(labKeyCommand("stops", key(" "))).toEqual({ type: "ekman", action: { type: "togglePlay" } });
    expect(labKeyCommand("spiral", key(" "))).toBeNull();
    expect(labKeyCommand("spiral", key("q"))).toEqual({ type: "ekman", action: { type: "toggleAnswer" } });
    expect(labKeyCommand("stops", key("q"))).toBeNull();
    expect(labKeyCommand("spiral", key("e"))).toBeNull();
    expect(labKeyCommand("latitude", key("e"))).toEqual({ type: "sim", action: { type: "chart", chart: "eigen" } });
    expect(labKeyCommand("spiral", key("f"))).toEqual({ type: "fullscreen" });
  });
});
