/**
 * Round 16 (AE): the ocean-current lab at /hurricane, rebuilt from the course's slides "Complex
 * eigenvalues and stability: modeling ocean currents after a hurricane". After the wind stops the
 * upper ocean obeys
 *
 *   u′ = f v − k u,   v′ = −f u − k v        (t in hours, u east and v north in m/s)
 *
 * with eigenvalues λ = −k ± i f. Every current starts at 1 m/s due east, (u, v) = (1, 0), at t = 0,
 * so everything shown is the closed form w = u + i v = e^{−(k + i f) t} and its integral; nothing is
 * integrated numerically. The slides' live experiment, in their order:
 *
 *   drag        k = 0 against k = 0.03 per hour at 30° N    Re λ = −k sets the speed R = e^{−kt}
 *   latitude    15°, 30°, 60° N with k = 0.01 per hour       |Im λ| = |f| sets one turn T = 2π/|f|
 *   hemisphere  30° N against 30° S with k = 0.03 per hour   the same λ, opposite turns: v′(0) = −f
 *   explore     one current; k and the latitude on sliders
 *
 * Pure: the experiments, the link, the presenter's state machine and keyboard, the numbers and the
 * sampled curves. components/ocean/OceanLab.tsx only applies these functions and draws.
 */
import { classifyFlow, coriolis, freeDisplacement, freeVelocity, type FlowKind, type Rotation } from "./physics";

export type ExperimentId = "drag" | "latitude" | "hemisphere" | "explore";
export const EXPERIMENT_ORDER: readonly ExperimentId[] = ["drag", "latitude", "hemisphere", "explore"];
export const DEFAULT_EXPERIMENT: ExperimentId = "drag";

/** The second picture beside the velocity plane. */
export type ChartId = "eigen" | "time" | "position";
export const CHART_ORDER: readonly ChartId[] = ["eigen", "time", "position"];

/**
 * The slides' colours; within an experiment each current has its own marker shape as well, so it is
 * told apart without colour. Round 17 (AF): drag is orange (rust) for k = 0 and blue for k = 0.03,
 * the colours the final deck's notes for the "Simulation" slide name.
 */
export type Tone = "teal" | "rust" | "navy" | "blue";

/** One current: drag k (per hour) and latitude (degrees, north positive). */
export type Current = { k: number; lat: number; tone: Tone };
/** The sliders of the explore experiment. */
export type Controls = { k: number; lat: number };

export type Experiment = {
  id: ExperimentId;
  /** The number key; also its place in the order. */
  key: "1" | "2" | "3" | "4";
  /** The key the slides' notes use for this experiment (the earlier simulator's 9, 7, 6). */
  legacyKey: "9" | "7" | "6" | null;
  /** The clock stops here by itself, exactly, once (hours); null: never. */
  pauseAt: number | null;
  /** The end of the timeline (hours); the clock starts at 0. */
  end: number;
  /** Simulated hours per real second when the experiment starts (the slides' notes: 24 h in 20 s, 24 h in 16 s, 6 h in 5 s). */
  rate: number;
  /** The picture beside the velocity plane when the experiment starts. */
  chart: ChartId;
  /** Whether Q reveals an answer (explore asks no question). */
  hasAnswer: boolean;
};

export const EXPERIMENTS: Readonly<Record<ExperimentId, Experiment>> = {
  drag: { id: "drag", key: "1", legacyKey: "9", pauseAt: 24, end: 48, rate: 1.2, chart: "eigen", hasAnswer: true },
  latitude: { id: "latitude", key: "2", legacyKey: "7", pauseAt: 24, end: 48, rate: 1.5, chart: "time", hasAnswer: true },
  hemisphere: { id: "hemisphere", key: "3", legacyKey: "6", pauseAt: 6, end: 24, rate: 1.2, chart: "position", hasAnswer: true },
  explore: { id: "explore", key: "4", legacyKey: null, pauseAt: null, end: 72, rate: 2, chart: "eigen", hasAnswer: false },
};

export const DEFAULT_CONTROLS: Controls = { k: 0.03, lat: 30 };
export const K_MIN = 0;
export const K_MAX = 0.1;
export const K_STEP = 0.001;
export const LAT_MIN = -90;
export const LAT_MAX = 90;

/** A drag value on the slider's grid without binary noise (0.03, never 0.030000000000000002). */
export function snapK(k: number): number {
  if (!Number.isFinite(k)) return DEFAULT_CONTROLS.k;
  const c = Math.min(K_MAX, Math.max(K_MIN, k));
  return Math.round(c / K_STEP) / Math.round(1 / K_STEP);
}

/** A latitude in whole degrees within [−90, 90]. */
export function snapLat(lat: number): number {
  if (!Number.isFinite(lat)) return DEFAULT_CONTROLS.lat;
  return Math.round(Math.min(LAT_MAX, Math.max(LAT_MIN, lat))) || 0;
}

/** The currents an experiment compares, in the slides' colours (explore: the sliders' one current). */
export function experimentCurrents(id: ExperimentId, controls: Controls = DEFAULT_CONTROLS): Current[] {
  switch (id) {
    case "drag":
      return [
        { k: 0, lat: 30, tone: "rust" },
        { k: 0.03, lat: 30, tone: "blue" },
      ];
    case "latitude":
      return [
        { k: 0.01, lat: 15, tone: "navy" },
        { k: 0.01, lat: 30, tone: "teal" },
        { k: 0.01, lat: 60, tone: "rust" },
      ];
    case "hemisphere":
      return [
        { k: 0.03, lat: 30, tone: "teal" },
        { k: 0.03, lat: -30, tone: "rust" },
      ];
    case "explore":
      return [{ k: snapK(controls.k), lat: snapLat(controls.lat), tone: "teal" }];
  }
}

export function isExperimentId(s: unknown): s is ExperimentId {
  return s === "drag" || s === "latitude" || s === "hemisphere" || s === "explore";
}

// ---------------------------------------------------------------------------------------------
// The link: /hurricane?loc=en&view=latitude

type Params = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);

/**
 * The experiment a link opens: ?view=drag|latitude|hemisphere|explore; the earlier lecture links
 * (?mode=lecture&scene=9|7|6, still in the slides' notes) open drag, latitude, hemisphere; anything
 * else opens drag.
 */
export function oceanEntry(params: Params): ExperimentId {
  const view = first(params.view);
  if (isExperimentId(view)) return view;
  const scene = first(params.scene);
  const legacy = EXPERIMENT_ORDER.find((id) => EXPERIMENTS[id].legacyKey === scene);
  return legacy ?? DEFAULT_EXPERIMENT;
}

/** The query string of an experiment: ?loc=en&view=latitude. */
export function oceanQuery(locale: "en" | "zh", id: ExperimentId): string {
  return `?loc=${locale}&view=${id}`;
}

// ---------------------------------------------------------------------------------------------
// The presenter's state: experiment, clock, answer, picture, sliders.

export type OceanState = {
  id: ExperimentId;
  /** Hours since the wind stopped. */
  t: number;
  playing: boolean;
  answer: boolean;
  rate: number;
  chart: ChartId;
  controls: Controls;
};

export type OceanAction =
  | { type: "goto"; id: ExperimentId }
  | { type: "next" }
  | { type: "back" }
  | { type: "restart" }
  | { type: "togglePlay" }
  | { type: "toggleAnswer" }
  | { type: "closeAnswer" }
  /** dt real seconds of animation. */
  | { type: "tick"; dt: number }
  | { type: "seek"; t: number }
  | { type: "rate"; faster: boolean }
  | { type: "chart"; chart: ChartId }
  | { type: "controls"; k?: number; lat?: number };

export const RATE_MIN = 0.25;
export const RATE_MAX = 12;

/** An experiment entered afresh: t = 0, paused, no answer, its own picture and rate (the sliders are kept). */
export function initialOceanState(id: ExperimentId, controls: Controls = DEFAULT_CONTROLS): OceanState {
  const e = EXPERIMENTS[id];
  return { id, t: 0, playing: false, answer: false, rate: e.rate, chart: e.chart, controls };
}

export type ClockStop = "pause" | "end" | null;

/**
 * One frame of the clock: from prev forward by `hours`. A frame that reaches or steps over the mark
 * from below stops EXACTLY at the mark; the next frame starts there and goes on. The end of the
 * timeline stops the clock as well.
 */
export function advanceClock(prev: number, hours: number, pauseAt: number | null, end: number): { t: number; stop: ClockStop } {
  const t = prev + hours;
  if (pauseAt !== null && prev < pauseAt && t >= pauseAt) return { t: pauseAt, stop: "pause" };
  if (t >= end) return { t: end, stop: "end" };
  return { t, stop: null };
}

export function oceanReducer(s: OceanState, a: OceanAction): OceanState {
  const e = EXPERIMENTS[s.id];
  switch (a.type) {
    case "goto":
      return initialOceanState(a.id, s.controls);
    case "next":
    case "back": {
      const i = EXPERIMENT_ORDER.indexOf(s.id) + (a.type === "next" ? 1 : -1);
      return i < 0 || i >= EXPERIMENT_ORDER.length ? s : initialOceanState(EXPERIMENT_ORDER[i], s.controls);
    }
    case "restart":
      return { ...s, t: 0, playing: false };
    case "togglePlay":
      if (s.playing) return { ...s, playing: false };
      // At the end of the timeline Play starts again from t = 0.
      if (s.t >= e.end) return { ...s, t: 0, playing: true };
      return { ...s, playing: true };
    case "toggleAnswer":
      if (!e.hasAnswer) return s;
      return s.answer ? { ...s, answer: false } : { ...s, answer: true, playing: false };
    case "closeAnswer":
      return s.answer ? { ...s, answer: false } : s;
    case "tick": {
      if (!s.playing || !(a.dt > 0)) return s;
      const r = advanceClock(s.t, s.rate * a.dt, e.pauseAt, e.end);
      return { ...s, t: r.t, playing: r.stop === null };
    }
    case "seek": {
      if (!Number.isFinite(a.t)) return s;
      const t = Math.min(e.end, Math.max(0, a.t));
      return t === s.t ? s : { ...s, t };
    }
    case "rate": {
      const r = a.faster ? s.rate * 1.5 : s.rate / 1.5;
      return { ...s, rate: Math.min(RATE_MAX, Math.max(RATE_MIN, Math.round(r * 100) / 100)) };
    }
    case "chart":
      return s.chart === a.chart ? s : { ...s, chart: a.chart };
    case "controls": {
      const controls = {
        k: a.k === undefined ? s.controls.k : snapK(a.k),
        lat: a.lat === undefined ? s.controls.lat : snapLat(a.lat),
      };
      return controls.k === s.controls.k && controls.lat === s.controls.lat ? s : { ...s, controls };
    }
  }
}

// ---------------------------------------------------------------------------------------------
// The keyboard: a presentation remote sends PageDown / PageUp or the arrow keys.

export type KeyTarget =
  /** An editable field (input, textarea, select, contenteditable): every key belongs to it. */
  | "text"
  /** A slider: its arrows and Home / End move it. */
  | "slider"
  /** A focused button or link: Space and Enter activate it, as the browser does. */
  | "control"
  | "none";

export type KeyInput = { key: string; ctrl: boolean; meta: boolean; alt: boolean; repeat: boolean; target: KeyTarget };

export type OceanCommand = OceanAction | { type: "fullscreen" };

/**
 * The command of a key, or null when the key is left to the browser. Held keys do not repeat (a held
 * arrow must not race through the experiments); Ctrl / Cmd / Alt combinations stay the browser's.
 */
export function oceanKeyCommand(k: KeyInput): OceanCommand | null {
  if (k.ctrl || k.meta || k.alt || k.repeat || k.target === "text") return null;
  if (k.target === "control" && (k.key === " " || k.key === "Enter")) return null;
  // A slider keeps its arrows and Home / End; PageUp / PageDown stay the remote's next / back.
  if (k.target === "slider" && /^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End)$/.test(k.key)) return null;
  const byKey = EXPERIMENT_ORDER.find((id) => EXPERIMENTS[id].key === k.key || EXPERIMENTS[id].legacyKey === k.key);
  if (byKey) return { type: "goto", id: byKey };
  switch (k.key) {
    case "ArrowRight":
    case "PageDown":
      return { type: "next" };
    case "ArrowLeft":
    case "PageUp":
      return { type: "back" };
    case " ":
      return { type: "togglePlay" };
    case "r":
    case "R":
      return { type: "restart" };
    case "q":
    case "Q":
      return { type: "toggleAnswer" };
    case "Escape":
      return { type: "closeAnswer" };
    case "f":
    case "F":
      return { type: "fullscreen" };
    case "e":
    case "E":
      return { type: "chart", chart: "eigen" };
    case "t":
    case "T":
      return { type: "chart", chart: "time" };
    case "p":
    case "P":
      return { type: "chart", chart: "position" };
    case "[":
      return { type: "rate", faster: false };
    case "]":
      return { type: "rate", faster: true };
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------------------------
// The numbers (closed forms, U = 1 m/s from (u, v) = (1, 0)).

export type CurrentFacts = {
  /** f = 2Ω sin φ, per hour. */
  f: number;
  k: number;
  /** λ = −k ± |f| i: the real part −k and the size |f| of the imaginary part, per hour. */
  re: number;
  im: number;
  /** One turn T = 2π/|f| in hours; null on the equator. */
  period: number | null;
  kind: FlowKind;
  rotation: Rotation;
  /** The initial tangent from (1, 0): u′(0) = −k and v′(0) = −f, (m/s) per hour. */
  du0: number;
  dv0: number;
};

export function currentFacts(c: Current): CurrentFacts {
  const f = coriolis(c.lat);
  const cls = classifyFlow({ k: c.k, f });
  return { f, k: c.k, re: -c.k, im: Math.abs(f), period: cls.period, kind: cls.kind, rotation: cls.rotation, du0: -c.k, dv0: -f };
}

export type Snapshot = {
  /** Velocity, m/s. */
  u: number;
  v: number;
  /** Speed R = e^{−kt}, m/s. */
  speed: number;
  /** Displacement from the start, km (x east, y north). */
  x: number;
  y: number;
};

const START = { re: 1, im: 0 };

export function currentAt(c: Current, t: number): Snapshot {
  const p = { k: c.k, f: coriolis(c.lat) };
  const w = freeVelocity(START, p, t);
  const d = freeDisplacement(START, p, t);
  return { u: w.re, v: w.im, speed: Math.exp(-c.k * t), x: d.re, y: d.im };
}

/** The time step of the drawn curves, hours (60° N turns 0.045 rad in it). */
export const PATH_STEP = 0.1;

/** 0, step, 2·step, … below t, and t itself last (exactly): the times a curve up to t is drawn at. */
export function sampleTimes(t: number, step = PATH_STEP): number[] {
  if (!(t > 0)) return [0];
  const n = Math.ceil(t / step - 1e-9);
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(i * step);
  out.push(t);
  return out;
}

export type Box = { xMin: number; xMax: number; yMin: number; yMax: number };

/** The velocity plane: every speed is at most 1 m/s (k ≥ 0). */
export const VELOCITY_BOX: Box = { xMin: -1.2, xMax: 1.2, yMin: -1.2, yMax: 1.2 };
/** u(t) over the timeline. */
export function timeBox(end: number): Box {
  return { xMin: 0, xMax: end, yMin: -1.1, yMax: 1.1 };
}

/**
 * The complex plane of an experiment's eigenvalues: fixed for each experiment so nothing moves but
 * the points; explore's box holds every slider position (k ≤ 0.1, |f| ≤ 2Ω ≈ 0.525).
 */
export function complexBox(id: ExperimentId): Box {
  if (id === "explore") return { xMin: -0.12, xMax: 0.03, yMin: -0.6, yMax: 0.6 };
  const fMax = Math.max(...experimentCurrents(id).map((c) => Math.abs(coriolis(c.lat))));
  const im = Math.ceil(fMax * 1.3 * 10) / 10;
  return { xMin: -0.05, xMax: 0.02, yMin: -im, yMax: im };
}

/** The positions' box over the WHOLE timeline (so it never rescales while the clock runs), with the start, padded. */
export function positionBox(currents: readonly Current[], end: number): Box {
  let xMin = 0, xMax = 0, yMin = 0, yMax = 0;
  for (const c of currents) {
    for (const t of sampleTimes(end, 0.25)) {
      const s = currentAt(c, t);
      xMin = Math.min(xMin, s.x);
      xMax = Math.max(xMax, s.x);
      yMin = Math.min(yMin, s.y);
      yMax = Math.max(yMax, s.y);
    }
  }
  const pad = Math.max(2, 0.12 * Math.max(xMax - xMin, yMax - yMin));
  return { xMin: xMin - pad, xMax: xMax + pad, yMin: yMin - pad, yMax: yMax + pad };
}

// ---------------------------------------------------------------------------------------------
// The answers, every number from the closed form at the experiment's mark.

export type AnswerRow = { current: Current; facts: CurrentFacts; at: Snapshot };
export type OceanAnswer = { id: ExperimentId; t: number; rows: AnswerRow[] };

export function experimentAnswer(id: ExperimentId): OceanAnswer | null {
  const e = EXPERIMENTS[id];
  if (!e.hasAnswer || e.pauseAt === null) return null;
  const t = e.pauseAt;
  const rows = experimentCurrents(id).map((current) => ({ current, facts: currentFacts(current), at: currentAt(current, t) }));
  return { id, t, rows };
}
