/**
 * Round 16 (AE): the ocean-current lab. Derived expectations (rule 7), with Ω = 7.2921159e-5 rad/s ·
 * 3600 = 0.26251617 rad/h and every current starting from (u, v) = (1, 0) m/s, so that
 * u = e^{−kt} cos(f t), v = −e^{−kt} sin(f t) and x + i y = 3.6 (1 − e^{−λt}) / λ km with λ = k + i f:
 *
 * - drag (30° N, k = 0 and 0.03): f = 2Ω sin 30° = Ω, T = 2π/Ω = 23.934 h for both; R(24) = 1 and
 *   e^{−0.72} = 0.48675.
 * - latitude (15°, 30°, 60° N, k = 0.01): f = 0.135888, 0.262516, 0.454691; T = 46.238, 23.934,
 *   13.819 h; R(24) = e^{−0.24} = 0.78663 for all three.
 * - hemisphere (±30°, k = 0.03): λ = −0.03 ± Ω i for both; v′(0) = −f = ∓Ω; at t = 6: 6Ω = 1.575097
 *   rad, sin = 0.9999908, cos = −0.0043007, e^{−0.18} = 0.835270, so v = ∓0.835262, u = −0.003592;
 *   e^{−6λ} = (−0.0035922, −0.8352623), 1 − e^{−6λ} = (1.0035922, 0.8352623), |λ|² = 0.069815, so
 *   x = 3.6 (0.0301078 + 0.219269) / 0.069815 = 12.859 km and y = 3.6 (0.025058 − 0.263459) / 0.069815
 *   = −12.293 km in the north; the south is the mirror y -> −y.
 * - The complex plane's height: 1.3 · 0.2625 = 0.341 -> 0.4; 1.3 · 0.4547 = 0.591 -> 0.6.
 *
 * The state machine and the key map are checked as interaction sequences, step by step.
 */
import { describe, expect, it } from "vitest";
import { fixed } from "./format";
import { OMEGA } from "./physics";
import {
  advanceClock,
  complexBox,
  currentAt,
  currentFacts,
  DEFAULT_CONTROLS,
  EXPERIMENT_ORDER,
  EXPERIMENTS,
  experimentAnswer,
  experimentCurrents,
  initialOceanState,
  oceanEntry,
  oceanKeyCommand,
  oceanQuery,
  oceanReducer,
  positionBox,
  sampleTimes,
  snapK,
  snapLat,
  type KeyInput,
  type OceanAction,
  type OceanState,
} from "./experiments";

const OMEGA_H = 7.2921159e-5 * 3600;
const run = (s: OceanState, ...actions: OceanAction[]) => actions.reduce(oceanReducer, s);
const key = (k: string, extra: Partial<KeyInput> = {}): KeyInput => ({ key: k, ctrl: false, meta: false, alt: false, repeat: false, target: "none", ...extra });

describe("the experiments of the slides' live experiment", () => {
  it("come in the slides' order with keys 1-4, the old keys 9, 7, 6, marks 24 / 24 / 6 h", () => {
    expect(EXPERIMENT_ORDER).toEqual(["drag", "latitude", "hemisphere", "explore"]);
    expect(EXPERIMENT_ORDER.map((id) => EXPERIMENTS[id].key)).toEqual(["1", "2", "3", "4"]);
    expect(EXPERIMENT_ORDER.map((id) => EXPERIMENTS[id].legacyKey)).toEqual(["9", "7", "6", null]);
    expect(EXPERIMENT_ORDER.map((id) => [EXPERIMENTS[id].pauseAt, EXPERIMENTS[id].end])).toEqual([
      [24, 48],
      [24, 48],
      [6, 24],
      [null, 72],
    ]);
    // The slides' notes: 24 h in about 20 s, 24 h in about 16 s, 6 h in about 5 s.
    expect(24 / EXPERIMENTS.drag.rate).toBe(20);
    expect(24 / EXPERIMENTS.latitude.rate).toBe(16);
    expect(6 / EXPERIMENTS.hemisphere.rate).toBe(5);
    expect(EXPERIMENT_ORDER.map((id) => EXPERIMENTS[id].chart)).toEqual(["eigen", "time", "position", "eigen"]);
  });

  it("compare one factor at a time, in the slides' colours", () => {
    expect(experimentCurrents("drag")).toEqual([
      // The final deck's notes: "The orange one has k equal to zero. The blue one has k equal to 0.03."
      { k: 0, lat: 30, tone: "rust" },
      { k: 0.03, lat: 30, tone: "blue" },
    ]);
    expect(experimentCurrents("latitude").map((c) => [c.k, c.lat, c.tone])).toEqual([
      [0.01, 15, "navy"],
      [0.01, 30, "teal"],
      [0.01, 60, "rust"],
    ]);
    expect(experimentCurrents("hemisphere").map((c) => [c.k, c.lat])).toEqual([
      [0.03, 30],
      [0.03, -30],
    ]);
    expect(experimentCurrents("explore", { k: 0.05, lat: -45 })).toEqual([{ k: 0.05, lat: -45, tone: "teal" }]);
    expect(experimentCurrents("explore")).toEqual([{ ...DEFAULT_CONTROLS, tone: "teal" }]);
  });
});

describe("the link", () => {
  it("opens ?view=…, the old lecture links' scene 9 / 7 / 6, and drag otherwise", () => {
    expect(oceanEntry({ view: "latitude" })).toBe("latitude");
    expect(oceanEntry({ view: ["explore", "drag"] })).toBe("explore");
    expect(oceanEntry({ mode: "lecture", scene: "9" })).toBe("drag");
    expect(oceanEntry({ mode: "lecture", scene: "7" })).toBe("latitude");
    expect(oceanEntry({ scene: "6" })).toBe("hemisphere");
    expect(oceanEntry({ view: "storm", scene: "6" })).toBe("hemisphere");
    expect(oceanEntry({ scene: "8" })).toBe("drag");
    expect(oceanEntry({})).toBe("drag");
    expect(oceanEntry({ view: "constructor" })).toBe("drag");
  });

  it("writes ?loc=…&view=…", () => {
    expect(oceanQuery("en", "hemisphere")).toBe("?loc=en&view=hemisphere");
    expect(oceanQuery("zh", "drag")).toBe("?loc=zh&view=drag");
  });
});

describe("the clock", () => {
  it("stops exactly at the mark when a frame reaches or steps over it, and goes on from there", () => {
    expect(advanceClock(23.9, 0.15, 24, 48)).toEqual({ t: 24, stop: "pause" });
    expect(advanceClock(0, 1000, 24, 48)).toEqual({ t: 24, stop: "pause" });
    expect(advanceClock(24, 0.25, 24, 48)).toEqual({ t: 24.25, stop: null });
    expect(advanceClock(47.75, 0.5, 24, 48)).toEqual({ t: 48, stop: "end" });
    expect(advanceClock(10, 0.5, null, 72)).toEqual({ t: 10.5, stop: null });
    expect(advanceClock(71.5, 1, null, 72)).toEqual({ t: 72, stop: "end" });
  });

  it("plays drag to 24 h, continues to the end, and Play at the end starts from 0", () => {
    let s = initialOceanState("drag");
    expect(s).toMatchObject({ id: "drag", t: 0, playing: false, answer: false, rate: 1.2, chart: "eigen" });
    s = run(s, { type: "togglePlay" });
    for (let i = 0; i < 100; i++) s = run(s, { type: "tick", dt: 0.25 });
    expect(s).toMatchObject({ t: 24, playing: false });
    s = run(s, { type: "togglePlay" }, { type: "tick", dt: 0.25 });
    expect(s.t).toBeCloseTo(24.3, 12);
    for (let i = 0; i < 200; i++) s = run(s, { type: "tick", dt: 0.25 });
    expect(s).toMatchObject({ t: 48, playing: false });
    expect(run(s, { type: "togglePlay" })).toMatchObject({ t: 0, playing: true });
  });

  it("stops hemisphere at 6 h and latitude at 24 h; explore only at its end", () => {
    for (const [id, mark] of [["hemisphere", 6], ["latitude", 24], ["explore", 72]] as const) {
      const s = run(initialOceanState(id), { type: "togglePlay" }, { type: "tick", dt: 1000 });
      expect(s).toMatchObject({ t: mark, playing: false });
    }
  });

  it("ignores a tick while paused or of no time; seeks within the timeline; changes speed by 1.5", () => {
    const s = initialOceanState("drag");
    expect(run(s, { type: "tick", dt: 1 })).toBe(s);
    const p = run(s, { type: "togglePlay" });
    expect(run(p, { type: "tick", dt: 0 })).toBe(p);
    expect(run(p, { type: "tick", dt: Number.NaN })).toBe(p);
    expect(run(p, { type: "seek", t: 100 })).toMatchObject({ t: 48, playing: true });
    expect(run(p, { type: "seek", t: -5 })).toBe(p);
    expect(run(p, { type: "seek", t: Number.NaN })).toBe(p);
    expect(run(p, { type: "rate", faster: true }).rate).toBe(1.8);
    expect(run(p, { type: "rate", faster: false }).rate).toBe(0.8);
    let r = p;
    for (let i = 0; i < 20; i++) r = run(r, { type: "rate", faster: true });
    expect(r.rate).toBe(12);
    for (let i = 0; i < 20; i++) r = run(r, { type: "rate", faster: false });
    expect(r.rate).toBe(0.25);
  });
});

describe("the presenter's controls", () => {
  it("go drag -> latitude -> hemisphere -> explore and back, each entered at t = 0, paused, its own picture", () => {
    let s = run(initialOceanState("drag"), { type: "togglePlay" }, { type: "tick", dt: 3 }, { type: "chart", chart: "time" });
    s = run(s, { type: "next" });
    expect(s).toMatchObject({ id: "latitude", t: 0, playing: false, answer: false, rate: 1.5, chart: "time" });
    s = run(s, { type: "next" });
    expect(s).toMatchObject({ id: "hemisphere", chart: "position", rate: 1.2 });
    s = run(s, { type: "next" });
    expect(s.id).toBe("explore");
    expect(run(s, { type: "next" })).toBe(s);
    s = run(s, { type: "goto", id: "drag" });
    expect(run(s, { type: "back" })).toBe(s);
  });

  it("shows the answer (and pauses), hides it; explore has none; restart keeps the experiment", () => {
    let s = run(initialOceanState("latitude"), { type: "togglePlay" });
    s = run(s, { type: "toggleAnswer" });
    expect(s).toMatchObject({ answer: true, playing: false });
    s = run(s, { type: "togglePlay" });
    expect(s).toMatchObject({ answer: true, playing: true });
    expect(run(s, { type: "toggleAnswer" }).answer).toBe(false);
    expect(run(s, { type: "closeAnswer" }).answer).toBe(false);
    const e = initialOceanState("explore");
    expect(run(e, { type: "toggleAnswer" })).toBe(e);
    s = run(s, { type: "tick", dt: 2 }, { type: "restart" });
    expect(s).toMatchObject({ id: "latitude", t: 0, playing: false });
  });

  it("keeps the sliders' values across experiments and snaps them to their grid", () => {
    let s = run(initialOceanState("explore"), { type: "controls", k: 0.0504999 }, { type: "controls", lat: -44.6 });
    expect(s.controls).toEqual({ k: 0.05, lat: -45 });
    s = run(s, { type: "goto", id: "drag" }, { type: "goto", id: "explore" });
    expect(s.controls).toEqual({ k: 0.05, lat: -45 });
    expect(run(s, { type: "controls", k: 0.05 })).toBe(s);
    expect(snapK(0.0300000001)).toBe(0.03);
    expect(snapK(0.1 + 0.2)).toBe(0.1);
    expect(snapK(-1)).toBe(0);
    expect(snapK(Number.NaN)).toBe(DEFAULT_CONTROLS.k);
    expect(snapLat(91)).toBe(90);
    expect(Object.is(snapLat(-0.3), 0)).toBe(true);
  });
});

describe("the keyboard", () => {
  it("maps 1-4 and the slides' 9, 7, 6 to the experiments, a remote's keys to next / back", () => {
    expect(oceanKeyCommand(key("1"))).toEqual({ type: "goto", id: "drag" });
    expect(oceanKeyCommand(key("4"))).toEqual({ type: "goto", id: "explore" });
    expect(oceanKeyCommand(key("9"))).toEqual({ type: "goto", id: "drag" });
    expect(oceanKeyCommand(key("7"))).toEqual({ type: "goto", id: "latitude" });
    expect(oceanKeyCommand(key("6"))).toEqual({ type: "goto", id: "hemisphere" });
    expect(oceanKeyCommand(key("8"))).toBeNull();
    expect(oceanKeyCommand(key("PageDown"))).toEqual({ type: "next" });
    expect(oceanKeyCommand(key("ArrowLeft"))).toEqual({ type: "back" });
    expect(oceanKeyCommand(key(" "))).toEqual({ type: "togglePlay" });
    expect(oceanKeyCommand(key("q"))).toEqual({ type: "toggleAnswer" });
    expect(oceanKeyCommand(key("Escape"))).toEqual({ type: "closeAnswer" });
    expect(oceanKeyCommand(key("F"))).toEqual({ type: "fullscreen" });
    expect(oceanKeyCommand(key("t"))).toEqual({ type: "chart", chart: "time" });
    expect(oceanKeyCommand(key("]"))).toEqual({ type: "rate", faster: true });
  });

  it("leaves modified, repeated and typed keys, a button's Space and a slider's arrows to the browser", () => {
    expect(oceanKeyCommand(key("r", { ctrl: true }))).toBeNull();
    expect(oceanKeyCommand(key("ArrowRight", { repeat: true }))).toBeNull();
    expect(oceanKeyCommand(key("1", { target: "text" }))).toBeNull();
    expect(oceanKeyCommand(key(" ", { target: "control" }))).toBeNull();
    expect(oceanKeyCommand(key("q", { target: "control" }))).toEqual({ type: "toggleAnswer" });
    expect(oceanKeyCommand(key("ArrowRight", { target: "slider" }))).toBeNull();
    expect(oceanKeyCommand(key("Home", { target: "slider" }))).toBeNull();
    // A presentation remote's next / back still change the experiment while a slider has the focus.
    expect(oceanKeyCommand(key("PageDown", { target: "slider" }))).toEqual({ type: "next" });
    expect(oceanKeyCommand(key("PageUp", { target: "slider" }))).toEqual({ type: "back" });
    expect(oceanKeyCommand(key(" ", { target: "slider" }))).toEqual({ type: "togglePlay" });
  });
});

describe("the numbers", () => {
  it("drag: the same turn of 23.93 h; at 24 h the speeds are 1.000 and 0.487 m/s", () => {
    expect(OMEGA).toBeCloseTo(OMEGA_H, 15);
    const a = experimentAnswer("drag")!;
    expect(a.t).toBe(24);
    for (const r of a.rows) {
      expect(r.facts.im).toBeCloseTo(OMEGA_H, 12);
      expect(r.facts.period).toBeCloseTo((2 * Math.PI) / OMEGA_H, 9);
      expect(fixed(r.facts.period!, 2)).toBe("23.93");
    }
    expect(a.rows.map((r) => r.facts.re)).toEqual([-0, -0.03]);
    expect(a.rows[1].at.speed).toBeCloseTo(Math.exp(-0.72), 14);
    expect(a.rows.map((r) => fixed(r.at.speed, 3))).toEqual(["1.000", "0.487"]);
    expect(a.rows.map((r) => r.facts.kind)).toEqual(["center", "spiralSink"]);
  });

  it("latitude: one turn takes 46.24 / 23.93 / 13.82 h; at 24 h all speeds are 0.787 m/s", () => {
    const a = experimentAnswer("latitude")!;
    expect(a.rows[0].facts.f).toBeCloseTo(0.135888, 6);
    expect(a.rows[2].facts.f).toBeCloseTo(0.454691, 6);
    expect(a.rows.map((r) => fixed(r.facts.period!, 2))).toEqual(["46.24", "23.93", "13.82"]);
    for (const r of a.rows) {
      expect(r.facts.re).toBe(-0.01);
      expect(r.at.speed).toBeCloseTo(Math.exp(-0.24), 14);
      expect(Math.hypot(r.at.u, r.at.v)).toBeCloseTo(Math.exp(-0.24), 14);
    }
    expect(a.rows.map((r) => fixed(r.at.speed, 3))).toEqual(["0.787", "0.787", "0.787"]);
  });

  it("hemisphere: the same λ, v′(0) = ∓Ω; at 6 h v = ∓0.835, u = −0.004; the buoy 12.86 km east, 12.29 km south / north", () => {
    const a = experimentAnswer("hemisphere")!;
    const [n, s] = a.rows;
    expect(a.t).toBe(6);
    expect([n.facts.re, n.facts.im]).toEqual([s.facts.re, s.facts.im]);
    expect(n.facts.dv0).toBeCloseTo(-OMEGA_H, 12);
    expect(s.facts.dv0).toBeCloseTo(OMEGA_H, 12);
    expect([n.facts.rotation, s.facts.rotation]).toEqual(["clockwise", "counterclockwise"]);
    expect(n.at.v).toBeCloseTo(-0.835262, 6);
    expect(n.at.u).toBeCloseTo(-0.003592, 6);
    expect(s.at.v).toBeCloseTo(-n.at.v, 14);
    expect([fixed(n.at.v, 3), fixed(s.at.v, 3), fixed(n.at.u, 3)]).toEqual(["−0.835", "0.835", "−0.004"]);
    expect(n.at.x).toBeCloseTo(12.859, 2);
    expect(n.at.y).toBeCloseTo(-12.293, 2);
    expect([fixed(n.at.x, 2), fixed(n.at.y, 2), fixed(s.at.y, 2)]).toEqual(["12.86", "−12.29", "12.29"]);
  });

  it("on the equator nothing turns; with k = 0 there too the velocity stays (1, 0)", () => {
    const eq = currentFacts({ k: 0.03, lat: 0, tone: "teal" });
    expect([eq.f, eq.period, eq.rotation, eq.kind]).toEqual([0, null, "none", "starSink"]);
    expect(currentAt({ k: 0.03, lat: 0, tone: "teal" }, 10).v === 0).toBe(true);
    const still = currentAt({ k: 0, lat: 0, tone: "teal" }, 10);
    expect([still.u, still.v === 0, still.speed, still.y === 0]).toEqual([1, true, 1, true]);
    expect(still.x).toBeCloseTo(36, 12);
    expect(currentFacts({ k: 0, lat: 0, tone: "teal" }).kind).toBe("frozen");
  });

  it("explore and the experiments without a mark have no answer", () => {
    expect(experimentAnswer("explore")).toBeNull();
  });
});

describe("the curves and the pictures' boxes", () => {
  it("samples 0, 0.1, … and ends exactly at t", () => {
    expect(sampleTimes(0)).toEqual([0]);
    expect(sampleTimes(0.25)).toEqual([0, 0.1, 0.2, 0.25]);
    expect(sampleTimes(0.3)).toEqual([0, 0.1, 0.2, 0.3]);
    const ts = sampleTimes(24);
    expect(ts.length).toBe(241);
    expect(ts[ts.length - 1]).toBe(24);
    expect(ts[ts.length - 2]).toBeCloseTo(23.9, 12);
  });

  it("gives each experiment's complex plane a fixed box: ±0.4 at 30°, ±0.6 with 60° N", () => {
    expect(complexBox("drag")).toEqual({ xMin: -0.05, xMax: 0.02, yMin: -0.4, yMax: 0.4 });
    expect(complexBox("hemisphere").yMax).toBe(0.4);
    expect(complexBox("latitude").yMax).toBe(0.6);
    const ex = complexBox("explore");
    expect(ex.xMin).toBeLessThan(-0.1);
    expect(ex.yMax).toBeGreaterThan(2 * OMEGA_H);
  });

  it("puts the start and the whole timeline's positions inside the position box", () => {
    const cs = experimentCurrents("hemisphere");
    const b = positionBox(cs, 24);
    expect(b.xMin < 0 && b.xMax > 0 && b.yMin < 0 && b.yMax > 0).toBe(true);
    for (const c of cs) {
      for (const t of [0, 3, 6, 12.3, 24]) {
        const p = currentAt(c, t);
        expect(p.x).toBeGreaterThan(b.xMin);
        expect(p.x).toBeLessThan(b.xMax);
        expect(p.y).toBeGreaterThan(b.yMin);
        expect(p.y).toBeLessThan(b.yMax);
      }
    }
    // The hemispheres are mirror images: the box is symmetric in y.
    expect(b.yMax).toBeCloseTo(-b.yMin, 9);
  });
});
