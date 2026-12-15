/**
 * Round 15 (AD): the lecture mode. Derived expectations (rule 7), with Ω = 7.2921159e-5 rad/s · 3600
 * = 0.26251617 rad/h and every lecture run starting from (u, v) = (U, 0), U = 1 m/s, so that the free
 * solution is u = e^{−kt} cos(f t), v = −e^{−kt} sin(f t):
 *
 * - 9 (30° N, k = 0 and 0.03): f = 2Ω sin 30° = Ω, T = 2π/Ω = 23.934 h for both; R(24) = 1 and
 *   e^{−0.72} = 0.48675.
 * - 7 (15°, 30°, 60° N, k = 0.01): f = 2Ω sin φ = 0.135888, 0.262516, 0.454691; T = 46.238, 23.934,
 *   13.819 h; R(24) = e^{−0.24} = 0.78663 for all three.
 * - 6 (±30°, k = 0.03): λ = −0.03 ± Ω i for both; v′(0) = −f U = ∓Ω; at t = 6: 6Ω = 1.575097 rad,
 *   sin = 0.9999908, cos = −0.0043007, e^{−0.18} = 0.835270, so v = ∓0.835262, u = −0.003592.
 * - f = 0: v = −e^{−kt} sin 0 = 0 for every t (no rotation); k = f = 0: (u, v) = (1, 0) for ever.
 *
 * The state machine and the key map are checked as interaction sequences: what a presenter's
 * remote or keyboard does, step by step.
 */
import { describe, expect, it } from "vitest";
import { classifyFlow, OMEGA } from "./physics";
import { eigenPairText, fixed, signedFixed } from "./format";
import {
  advanceLectureClock,
  DEFAULT_LECTURE_KEY,
  hurricaneEntry,
  initialLectureState,
  LECTURE_ORDER,
  LECTURE_SCENES,
  lectureAnswer,
  lectureKeyCommand,
  lectureQuery,
  lectureReducer,
  lectureRuns,
  runFacts,
  speedAt,
  turnsAt,
  type KeyInput,
  type LectureAction,
  type LectureState,
} from "./lecture";
import { freeBuoyState } from "./run";
import { SCENES, sceneById } from "./scenes";

const OMEGA_H = 7.2921159e-5 * 3600;

function run(s: LectureState, ...actions: LectureAction[]): LectureState {
  return actions.reduce(lectureReducer, s);
}

describe("the link", () => {
  it("opens the lecture with mode=lecture and a whitelisted scene, 9 by default", () => {
    expect(hurricaneEntry({ loc: "en", mode: "lecture", scene: "9" })).toEqual({ lecture: true, scene: "9" });
    expect(hurricaneEntry({ mode: "lecture", scene: "7" })).toEqual({ lecture: true, scene: "7" });
    expect(hurricaneEntry({ mode: "lecture", scene: "6" })).toEqual({ lecture: true, scene: "6" });
    expect(hurricaneEntry({ mode: "lecture" })).toEqual({ lecture: true, scene: "9" });
    // Near misses of every key, the non-default ones included (a numeric reading would accept them).
    for (const bad of ["1", "5", "8", "10", "09", "", "nine", " 9", "07", " 7", "6 ", "6.0", "+6", "0x6"]) {
      expect(hurricaneEntry({ mode: "lecture", scene: bad })).toEqual({ lecture: true, scene: DEFAULT_LECTURE_KEY });
    }
    expect(hurricaneEntry({ mode: ["lecture", "x"], scene: ["7", "6"] })).toEqual({ lecture: true, scene: "7" });
  });

  it("leaves the full simulator alone without mode=lecture (scene is then ignored)", () => {
    expect(hurricaneEntry({})).toEqual({ lecture: false });
    expect(hurricaneEntry({ loc: "zh", scene: "7" })).toEqual({ lecture: false });
    expect(hurricaneEntry({ mode: "Lecture", scene: "7" })).toEqual({ lecture: false });
    expect(hurricaneEntry({ mode: "full" })).toEqual({ lecture: false });
  });

  it("writes the course's link in its own order", () => {
    expect(lectureQuery("en", "9")).toBe("?loc=en&mode=lecture&scene=9");
    expect(lectureQuery("zh", "6")).toBe("?loc=zh&mode=lecture&scene=6");
  });
});

describe("the three scenes", () => {
  it("are 9 -> 7 -> 6, each the presentation scene of the same key with its own presets", () => {
    expect(LECTURE_ORDER).toEqual(["9", "7", "6"]);
    for (const key of LECTURE_ORDER) expect(sceneById(LECTURE_SCENES[key].sceneId).key).toBe(key);
    expect(lectureRuns("9")).toEqual([
      { kind: "free", k: 0, lat: 30 },
      { kind: "free", k: 0.03, lat: 30 },
    ]);
    expect(lectureRuns("7")).toEqual([15, 30, 60].map((lat) => ({ kind: "free", k: 0.01, lat })));
    expect(lectureRuns("6")).toEqual([
      { kind: "free", k: 0.03, lat: 30 },
      { kind: "free", k: 0.03, lat: -30 },
    ]);
    expect([LECTURE_SCENES["9"].pauseAt, LECTURE_SCENES["7"].pauseAt, LECTURE_SCENES["6"].pauseAt]).toEqual([24, 24, 6]);
    for (const key of LECTURE_ORDER) expect(LECTURE_SCENES[key].end).toBeGreaterThan(LECTURE_SCENES[key].pauseAt);
  });

  it("leave the full simulator's scenes 1-9 as they were", () => {
    expect(SCENES.map((s) => s.key)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9"]);
    expect(sceneById("frictionCompare").controls).toEqual({ k: 0.03, lat: 30 });
    expect(sceneById("latitudes").controls).toEqual({ k: 0.01, lat: 30 });
    expect(sceneById("hemispheres").controls).toEqual({ k: 0.03, lat: 30 });
    expect(sceneById("frictionCompare").start({ forcingStart: -19 })).toBe(0);
    // The exact stops at 24 / 24 / 6 h belong to the lecture only: the full simulator's scenes 6, 7, 9
    // keep running (round 14: no auto-pause, rates 1.2 / 1.5 / 1.2 h per second, a 72 h timeline).
    const marks = { forcingStart: -19 };
    for (const [id, rate] of [["hemispheres", 1.2], ["latitudes", 1.5], ["frictionCompare", 1.2]] as const) {
      const s = sceneById(id);
      expect(s.autoPause(marks)).toBeNull();
      expect(s.rate).toBe(rate);
      expect(s.timeline(marks)).toEqual({ from: 0, to: 72 });
    }
    // Scene 3's hour-6 question stays in the full simulator.
    expect(sceneById("after").autoPause(marks)).toBe(6);
  });
});

describe("the numbers on the screen", () => {
  it("9: the same period 23.93 h; R(24) = 1.000 without and 0.487 with friction", () => {
    expect(OMEGA).toBeCloseTo(OMEGA_H, 15);
    const a = lectureAnswer("9");
    expect(a.t).toBe(24);
    for (const r of a.rows) {
      expect(r.period).toBeCloseTo((2 * Math.PI) / OMEGA_H, 9);
      expect(fixed(r.period!, 2)).toBe("23.93");
      expect(r.re).toBe(-r.params.k);
      expect(r.im).toBeCloseTo(OMEGA_H, 12);
    }
    expect(a.rows[0].speed).toBe(1);
    expect(a.rows[1].speed).toBeCloseTo(Math.exp(-0.72), 14);
    expect(a.rows.map((r) => fixed(r.speed, 3))).toEqual(["1.000", "0.487"]);
    expect(a.rows[1].kt).toBeCloseTo(0.72, 14);
    expect(a.named).toEqual([1]);
  });

  it("7: T = 46.24 / 23.93 / 13.82 h at 15, 30, 60° N; R(24) = 0.787 for all; 60° N turns fastest", () => {
    const a = lectureAnswer("7");
    const f = [15, 30, 60].map((lat) => 2 * OMEGA_H * Math.sin((lat * Math.PI) / 180));
    expect(f[0]).toBeCloseTo(0.1358884, 6);
    expect(f[2]).toBeCloseTo(0.4546913, 6);
    a.rows.forEach((r, i) => {
      expect(r.im).toBeCloseTo(f[i], 12);
      expect(r.period).toBeCloseTo((2 * Math.PI) / f[i], 9);
      expect(r.speed).toBeCloseTo(Math.exp(-0.24), 14);
    });
    expect(a.rows.map((r) => fixed(r.period!, 2))).toEqual(["46.24", "23.93", "13.82"]);
    expect(a.rows.map((r) => fixed(r.speed, 3))).toEqual(["0.787", "0.787", "0.787"]);
    expect(a.named).toEqual([2]);
  });

  it("6: λ = −0.03 ± 0.2625i in both hemispheres; v′(0) = −f U opposite; v(6) = −0.835 north, +0.835 south", () => {
    const a = lectureAnswer("6");
    expect(a.t).toBe(6);
    const [n, s] = a.rows;
    expect(n.re).toBe(-0.03);
    expect(s.re).toBe(-0.03);
    expect(n.im).toBe(s.im);
    expect(eigenPairText(n.re, n.im)).toBe("−0.03 ± 0.2625i");
    expect(n.dv0).toBeCloseTo(-OMEGA_H, 12);
    expect(s.dv0).toBeCloseTo(OMEGA_H, 12);
    expect(n.du0).toBe(-0.03);
    expect(signedFixed(n.dv0, 4)).toBe("−0.2625");
    expect(signedFixed(s.dv0, 4)).toBe("+0.2625");
    const v6 = -Math.exp(-0.18) * Math.sin(6 * OMEGA_H);
    expect(v6).toBeCloseTo(-0.835262, 6);
    expect(n.v).toBeCloseTo(v6, 12);
    expect(s.v).toBeCloseTo(-v6, 12);
    expect(n.u).toBeCloseTo(s.u, 15);
    expect([fixed(n.v, 3), fixed(s.v, 3), fixed(n.u, 3)]).toEqual(["−0.835", "0.835", "−0.004"]);
    expect([n.rotation, s.rotation]).toEqual(["clockwise", "counterclockwise"]);
    expect(a.named).toEqual([]);
  });

  it("f = 0 turns nothing; k = f = 0 keeps the velocity vector for ever", () => {
    const eq = runFacts({ kind: "free", k: 0.03, lat: 0 });
    expect(eq.params.f).toBe(0);
    // v′(0) = −f U = −0 · 1 is a (negative) zero in IEEE arithmetic: compare it as a number, and as shown.
    expect([eq.rotation, eq.period, eq.im]).toEqual(["none", null, 0]);
    expect(eq.dv0 === 0).toBe(true);
    expect(signedFixed(eq.dv0, 4)).toBe("0");
    for (const t of [0, 1, 6, 24, 48]) {
      const b = freeBuoyState(eq.params, t);
      expect(b.v === 0).toBe(true);
      expect(b.u).toBeCloseTo(Math.exp(-0.03 * t), 14);
    }
    const still = runFacts({ kind: "free", k: 0, lat: 0 });
    expect(classifyFlow(still.params).kind).toBe("frozen");
    for (const t of [0, 6, 24, 48, 1000]) {
      const b = freeBuoyState(still.params, t);
      expect([b.u, b.v === 0 ? 0 : b.v, speedAt(still.params, t)]).toEqual([1, 0, 1]);
    }
  });

  it("counts turns as |f| t / 2π", () => {
    expect(turnsAt({ k: 0, f: OMEGA_H }, (2 * Math.PI) / OMEGA_H)).toBeCloseTo(1, 14);
    expect(turnsAt({ k: 0.01, f: -OMEGA_H }, 24)).toBeCloseTo((OMEGA_H * 24) / (2 * Math.PI), 14);
  });
});

describe("the clock", () => {
  it("stops exactly at the mark when a frame reaches or steps over it, and goes on from there", () => {
    expect(advanceLectureClock(23.9, 0.15, 24, 48)).toEqual({ t: 24, stop: "pause" });
    expect(advanceLectureClock(22.5, 1.5, 24, 48)).toEqual({ t: 24, stop: "pause" });
    expect(advanceLectureClock(0, 1000, 24, 48)).toEqual({ t: 24, stop: "pause" });
    expect(advanceLectureClock(24, 0.15, 24, 48)).toEqual({ t: 24.15, stop: null });
    expect(advanceLectureClock(47.9, 0.15, 24, 48)).toEqual({ t: 48, stop: "end" });
    expect(advanceLectureClock(10, 0.15, 24, 48)).toEqual({ t: 10.15, stop: null });
  });

  it("plays a scene to its mark, continues past it, stops at the end and replays from 0", () => {
    let s = initialLectureState("9");
    expect(s).toMatchObject({ key: "9", t: 0, playing: false, qa: "hidden", rate: 1.5 });
    s = run(s, { type: "togglePlay" });
    expect(s.playing).toBe(true);
    // 16 s of frames at 1.5 h per second reach 24 h; one more 0.1 s frame is cut at the mark.
    for (let i = 0; i < 159; i++) s = lectureReducer(s, { type: "tick", dt: 0.1 });
    expect(s.playing).toBe(true);
    expect(s.t).toBeLessThan(24);
    s = run(s, { type: "tick", dt: 0.1 }, { type: "tick", dt: 0.1 });
    expect(s).toMatchObject({ t: 24, playing: false });
    expect(run(s, { type: "tick", dt: 0.1 })).toBe(s);
    s = run(s, { type: "togglePlay" }, { type: "tick", dt: 0.1 });
    expect(s.playing).toBe(true);
    expect(s.t).toBeCloseTo(24.15, 12);
    s = run(s, { type: "tick", dt: 1000 });
    expect(s).toMatchObject({ t: 48, playing: false });
    const epoch = s.epoch;
    s = run(s, { type: "togglePlay" });
    expect(s).toMatchObject({ t: 0, playing: true, epoch: epoch + 1 });
    s = run(s, { type: "tick", dt: 1000 });
    expect(s).toMatchObject({ t: 24, playing: false });
  });

  it("stops scene 6 at 6 h and scene 7 at 24 h", () => {
    for (const [key, mark] of [["6", 6], ["7", 24]] as const) {
      const s = run(initialLectureState(key), { type: "togglePlay" }, { type: "tick", dt: 1e6 });
      expect(s).toMatchObject({ t: mark, playing: false });
    }
  });

  it("seeks within the timeline without touching play or pause, and changes speed by steps of 1.5", () => {
    const s = run(initialLectureState("6"), { type: "togglePlay" });
    expect(run(s, { type: "seek", t: 100 })).toMatchObject({ t: 24, playing: true });
    expect(run(s, { type: "seek", t: -5 })).toBe(s);
    expect(run(s, { type: "seek", t: 3 })).toMatchObject({ t: 3, playing: true });
    expect(run(s, { type: "rate", faster: true }).rate).toBe(0.9);
    expect(run(s, { type: "rate", faster: false }).rate).toBe(0.4);
    let r = s;
    for (let i = 0; i < 20; i++) r = run(r, { type: "rate", faster: true });
    expect(r.rate).toBe(8);
    for (let i = 0; i < 40; i++) r = run(r, { type: "rate", faster: false });
    expect(r.rate).toBe(0.1);
  });

  it("does nothing while paused or for a frame of no time", () => {
    const s = initialLectureState("7");
    expect(run(s, { type: "tick", dt: 0.1 })).toBe(s);
    const p = run(s, { type: "togglePlay" });
    expect(run(p, { type: "tick", dt: 0 })).toBe(p);
    expect(run(p, { type: "tick", dt: Number.NaN })).toBe(p);
  });
});

describe("scenes, reset and the question (the presenter's sequence)", () => {
  it("goes 9 -> 7 -> 6 and back, each entered at t = 0, paused, with fresh trails", () => {
    let s = run(initialLectureState("9"), { type: "togglePlay" }, { type: "tick", dt: 3 });
    const e = s.epoch;
    s = run(s, { type: "next" });
    expect(s).toMatchObject({ key: "7", t: 0, playing: false, qa: "hidden", epoch: e + 1, rate: 1.5 });
    s = run(s, { type: "next" });
    expect(s).toMatchObject({ key: "6", t: 0, playing: false, rate: 0.6 });
    expect(run(s, { type: "next" })).toBe(s);
    s = run(s, { type: "back" }, { type: "back" });
    expect(s.key).toBe("9");
    expect(run(s, { type: "back" })).toBe(s);
    s = run(s, { type: "goto", key: "6" });
    expect(s).toMatchObject({ key: "6", t: 0, playing: false });
  });

  it("asks (and pauses), reveals, hides; play and answer are independent; a scene change or R clears it", () => {
    let s = run(initialLectureState("9"), { type: "togglePlay" }, { type: "tick", dt: 2 });
    s = run(s, { type: "question" });
    expect(s).toMatchObject({ qa: "question", playing: false });
    s = run(s, { type: "togglePlay" });
    expect(s).toMatchObject({ qa: "question", playing: true });
    s = run(s, { type: "question" });
    expect(s).toMatchObject({ qa: "answer", playing: true });
    s = run(s, { type: "togglePlay" });
    expect(s).toMatchObject({ qa: "answer", playing: false });
    expect(run(s, { type: "reveal" })).toBe(s);
    s = run(s, { type: "question" });
    expect(s.qa).toBe("hidden");
    expect(run(s, { type: "closeQuestion" })).toBe(s);
    s = run(s, { type: "question" }, { type: "reveal" });
    expect(s.qa).toBe("answer");
    expect(run(s, { type: "closeQuestion" }).qa).toBe("hidden");
    expect(run(s, { type: "next" }).qa).toBe("hidden");
    const r = run(s, { type: "rate", faster: true }, { type: "reset" });
    expect(r).toMatchObject({ key: "9", t: 0, playing: false, qa: "hidden", rate: 1.5, epoch: s.epoch + 1 });
    expect(run(s, { type: "goto", key: "9" })).toMatchObject({ t: 0, qa: "hidden", epoch: s.epoch + 1 });
  });
});

describe("the keyboard", () => {
  const key = (k: string, extra: Partial<KeyInput> = {}): KeyInput => ({ key: k, ctrl: false, meta: false, alt: false, repeat: false, target: "none", ...extra });

  it("maps a remote's and a laptop's keys", () => {
    expect(lectureKeyCommand(key("9"))).toEqual({ type: "goto", key: "9" });
    expect(lectureKeyCommand(key("7"))).toEqual({ type: "goto", key: "7" });
    expect(lectureKeyCommand(key("6"))).toEqual({ type: "goto", key: "6" });
    for (const k of ["1", "2", "3", "4", "5", "8", "0"]) expect(lectureKeyCommand(key(k))).toBeNull();
    expect(lectureKeyCommand(key("ArrowRight"))).toEqual({ type: "next" });
    expect(lectureKeyCommand(key("PageDown"))).toEqual({ type: "next" });
    expect(lectureKeyCommand(key("ArrowLeft"))).toEqual({ type: "back" });
    expect(lectureKeyCommand(key("PageUp"))).toEqual({ type: "back" });
    expect(lectureKeyCommand(key(" "))).toEqual({ type: "togglePlay" });
    for (const k of ["r", "R"]) expect(lectureKeyCommand(key(k))).toEqual({ type: "reset" });
    for (const k of ["q", "Q"]) expect(lectureKeyCommand(key(k))).toEqual({ type: "question" });
    for (const k of ["f", "F"]) expect(lectureKeyCommand(key(k))).toEqual({ type: "fullscreen" });
    for (const k of ["s", "S"]) expect(lectureKeyCommand(key(k))).toEqual({ type: "toggleSea" });
    expect(lectureKeyCommand(key("Escape"))).toEqual({ type: "closeQuestion" });
    expect(lectureKeyCommand(key("["))).toEqual({ type: "rate", faster: false });
    expect(lectureKeyCommand(key("]"))).toEqual({ type: "rate", faster: true });
    expect(lectureKeyCommand(key("ArrowUp"))).toBeNull();
    expect(lectureKeyCommand(key("Enter"))).toBeNull();
  });

  it("leaves the browser's shortcuts, held keys and typing alone", () => {
    expect(lectureKeyCommand(key("r", { ctrl: true }))).toBeNull();
    expect(lectureKeyCommand(key("f", { meta: true }))).toBeNull();
    expect(lectureKeyCommand(key("ArrowLeft", { alt: true }))).toBeNull();
    expect(lectureKeyCommand(key("ArrowRight", { repeat: true }))).toBeNull();
    expect(lectureKeyCommand(key(" ", { repeat: true }))).toBeNull();
    for (const k of [" ", "q", "r", "9", "ArrowRight", "Escape"]) expect(lectureKeyCommand(key(k, { target: "text" }))).toBeNull();
    expect(lectureKeyCommand(key(" ", { target: "control" }))).toBeNull();
    expect(lectureKeyCommand(key("Enter", { target: "control" }))).toBeNull();
    expect(lectureKeyCommand(key("q", { target: "control" }))).toEqual({ type: "question" });
    expect(lectureKeyCommand(key("Escape", { target: "control" }))).toEqual({ type: "closeQuestion" });
  });

  it("drives a whole three-minute run from the keyboard", () => {
    const press = (s: LectureState, k: string): LectureState => {
      const c = lectureKeyCommand(key(k));
      return c && c.type !== "fullscreen" && c.type !== "toggleSea" ? lectureReducer(s, c) : s;
    };
    let s = initialLectureState("9");
    s = press(s, " ");
    s = lectureReducer(s, { type: "tick", dt: 30 });
    expect(s).toMatchObject({ key: "9", t: 24, playing: false });
    s = press(press(s, "q"), "q");
    expect(s.qa).toBe("answer");
    s = press(s, "PageDown");
    expect(s).toMatchObject({ key: "7", t: 0, playing: false, qa: "hidden" });
    s = lectureReducer(press(s, " "), { type: "tick", dt: 30 });
    expect(s).toMatchObject({ t: 24, playing: false });
    s = press(press(s, "ArrowRight"), " ");
    s = lectureReducer(s, { type: "tick", dt: 30 });
    expect(s).toMatchObject({ key: "6", t: 6, playing: false });
    s = press(s, "q");
    expect(s.qa).toBe("question");
    s = press(s, "R");
    expect(s).toMatchObject({ key: "6", t: 0, qa: "hidden" });
  });
});
