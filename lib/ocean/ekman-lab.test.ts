/**
 * Round 17 (AF): the Ekman views' state, every number derived by hand.
 *
 * The slides' case (30° N, A = 0.1 m²/s, a wind of 8 m/s): τ = 1.2 · 0.0013 · 8² = 0.09984 N/m²,
 * |W(0)| = 0.09984 / (1025 · √(7.2921159e-6)) = 0.09984 / 2.767902 = 0.0360707 m/s (slide 8: 3.6),
 * then 1.3270, 0.48816, 0.155876 cm/s at d, 2d, πd with d = 52.3708 m: depths 52, 105, 165 m.
 * The wind stops in a layer of H = 100 m: k = 0.1 π² / 40000 = 2.4674011e-5 /s = 0.0888264 per hour,
 * fading times 1/k = 11.258 h, 1/(9k) = 1.2509 h, 1/(25k) = 0.450317 h; f = 0.262516 per hour.
 */
import { describe, expect, it } from "vitest";
import {
  COLUMN_DEPTH,
  isReference,
  modesFrame,
  modesReach,
  MODES_IM_HALF,
  spiralRing,
  CAMERA_3D,
  CAMERA_ABOVE,
  EKMAN_DEFAULTS,
  ekmanReducer,
  exploreFromStops,
  initialEkmanState,
  labEntry,
  labKeyCommand,
  labQuery,
  orbit,
  project,
  RANGES,
  ringFor,
  snapTo,
  spiralModel,
  STOPS_END,
  stopsModel,
  VIEW_ORDER,
  windStressFromSpeed,
} from "./ekman-lab";
import { coriolisSI, layerSeries, layerSteadyAt, seriesAt } from "./ekman";
import type { KeyInput } from "./experiments";
import { cAbs, cSub } from "./physics";

const key = (k: string, target: KeyInput["target"] = "none"): KeyInput => ({ key: k, ctrl: false, meta: false, alt: false, repeat: false, target });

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

  it("choose the surface ring: 1, 2 or 5 times a power of ten", () => {
    expect(ringFor(0.0360707)).toBe(0.05);
    expect(ringFor(0.02)).toBeCloseTo(0.02, 15);
    expect(ringFor(0.00023)).toBeCloseTo(0.0005, 15);
    expect(ringFor(0.6)).toBeCloseTo(1, 15);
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
    // M = τ/(ρ f) = 0.09984 / 0.074744188 = 1.335759 m²/s.
    expect(cAbs(m.M)).toBeCloseTo(1.335759, 5);
    expect(m.axisDepth).toBe(200);
    expect(m.ring).toBe(0.05);
  });

  it("keeps one frame, so the sliders show: 200 m deep, a ring that holds the slides' spiral", () => {
    expect(COLUMN_DEPTH).toBe(200);
    // A = 0.3: d = √(0.6 / 7.2921e-5) = 90.71 m, πd = 285 m, deeper than the column; A = 0.01: πd = 52 m.
    expect(spiralModel({ ...EKMAN_DEFAULTS, A: 0.3 })!.axisDepth).toBe(200);
    expect(spiralModel({ ...EKMAN_DEFAULTS, A: 0.01 })!.axisDepth).toBe(200);
    expect(spiralModel({ ...EKMAN_DEFAULTS, profile: "stronger" })!.axisDepth).toBe(200);
    // 4 m/s: τ = 0.02496, a quarter of the slides' 3.607 cm/s = 0.902 cm/s, drawn on the slides' 5 cm/s ring.
    expect(spiralRing(0.009018)).toBe(0.05);
    expect(spiralModel({ ...EKMAN_DEFAULTS, wind: 4 })!.ring).toBe(0.05);
    // 12 m/s: 2.25 × 3.607 = 8.116 cm/s needs the 10 cm/s ring.
    expect(spiralModel({ ...EKMAN_DEFAULTS, wind: 12 })!.ring).toBeCloseTo(0.1, 15);
  });

  it("knows the slides' case, whatever the depth looked at", () => {
    expect(isReference(EKMAN_DEFAULTS)).toBe(true);
    expect(isReference({ ...EKMAN_DEFAULTS, probe: 80, H: 150 })).toBe(true);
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
    // The start is the steady layer current (|W(0)| ≈ 3.6 cm/s): the ring is 5 cm/s.
    expect(m.ring).toBe(0.05);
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
    // |f| ≤ 2Ω = 0.525 per hour at the poles: the line Im λ = −f stays inside ±0.7.
    expect(MODES_IM_HALF).toBeGreaterThan(2 * 0.262516);
  });

  it("hands its slowest mode to the simulator when the explore slider reaches it", () => {
    expect(exploreFromStops(EKMAN_DEFAULTS)).toEqual({ k: 0.089, lat: 30 });
    // H = 20 m: k = 0.1 π² / 1600 · 3600 = 2.22 per hour, beyond the slider's 0.1.
    expect(exploreFromStops({ ...EKMAN_DEFAULTS, H: 20 })).toBeNull();
  });
});

describe("the camera", () => {
  it("looks from above with north up and east to the right", () => {
    expect(project(CAMERA_ABOVE, 1, 0, 0)).toEqual({ x: 1, y: expect.closeTo(0, 15), depth: expect.closeTo(0, 15) });
    expect(project(CAMERA_ABOVE, 0, 1, 0)).toEqual({ x: 0, y: 1, depth: expect.closeTo(0, 15) });
    // Higher points are nearer the eye from above.
    expect(project(CAMERA_ABOVE, 0, 0, 1).depth).toBeCloseTo(-1, 15);
  });

  it("keeps horizontal lengths from the side and never mirrors", () => {
    const side = { yaw: 40, pitch: 0 };
    const e = project(side, 1, 0, 0);
    expect(Math.hypot(e.x, e.depth)).toBeCloseTo(1, 15);
    expect(project(side, 0, 0, 1)).toEqual({ x: 0, y: 1, depth: expect.closeTo(0, 15) });
    // In screen terms (x right, y up, toward the eye = −depth) east, north, up stay a right-handed
    // frame: det[E; N; U] = +1 for every camera (a mirror image would give −1).
    const det = (cam: { yaw: number; pitch: number }) => {
      const [a, b, c] = [project(cam, 1, 0, 0), project(cam, 0, 1, 0), project(cam, 0, 0, 1)].map((p) => [p.x, p.y, -p.depth]);
      return a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    };
    for (const cam of [side, CAMERA_3D, CAMERA_ABOVE, { yaw: 135, pitch: 60 }]) expect(det(cam)).toBeCloseTo(1, 12);
  });

  it("orbits within 0° to 90° of pitch and wraps the yaw", () => {
    expect(orbit(CAMERA_3D, 0, 100)).toEqual({ yaw: -32, pitch: 90 });
    expect(orbit(CAMERA_3D, 0, -100)).toEqual({ yaw: -32, pitch: 0 });
    expect(orbit({ yaw: 170, pitch: 10 }, 20, 0)).toEqual({ yaw: -170, pitch: 10 });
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

  it("snaps controls and leaves the state alone when nothing changes", () => {
    const s = initialEkmanState();
    expect(ekmanReducer(s, { type: "controls", patch: { A: 0.1 } })).toBe(s);
    // Only the three profiles: a name found on Object.prototype is not one.
    for (const bad of ["constructor", "toString", "__proto__", "linear"]) {
      expect(ekmanReducer(s, { type: "controls", patch: { profile: bad as never } }).controls.profile).toBe("constant");
    }
    expect(ekmanReducer(s, { type: "controls", patch: { A: 0.234, profile: "weaker" } }).controls).toMatchObject({ A: 0.23, profile: "weaker" });
  });

  it("has nothing to answer on the equator, so Q does nothing there", () => {
    const equator = initialEkmanState({ ...EKMAN_DEFAULTS, lat: 0 });
    expect(ekmanReducer(equator, { type: "toggleAnswer" })).toBe(equator);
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
