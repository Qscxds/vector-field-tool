/**
 * Round 15 (AD): the simulator's LECTURE MODE, /hurricane?mode=lecture&scene=9. A three-minute live
 * check inside a 20-minute talk on complex eigenvalues and stability: three of the presentation's
 * comparison scenes in a fixed order, 9 -> 7 -> 6, each a free run from (u, v) = (1, 0) m/s at t = 0:
 *
 *   9  k = 0 against k = 0.03 at 30° N       Re λ = −k sets the speed R(t) = U e^{−kt}
 *   7  15° N, 30° N, 60° N with k = 0.01     |Im λ| = |f| sets the period T = 2π/|f|
 *   6  30° N against 30° S with k = 0.03     the same eigenvalues, opposite turning: v′(0) = −f U
 *
 * Everything here is pure: the scene list (reusing lib/ocean/scenes' runs and presets), the link's
 * parameters, the state machine of the presenter's controls (scene, clock, question), the keyboard
 * mapping and the numbers the panels and the answers print. The clock stops by itself EXACTLY at the
 * scene's mark (24 / 24 / 6 h): a frame that would step over it is cut there. The component
 * (components/ocean/LectureSimulator.tsx) only applies these functions and draws.
 */
import { classifyFlow, turnsAfter, type FlowParams, type Rotation } from "./physics";
import { freeBuoyState, freeSpeed, FREE_START } from "./run";
import { sceneById, type SceneDef, type SceneId } from "./scenes";
import { paramsOf, type RunSpec } from "./simulation";

export type LectureKey = "9" | "7" | "6";
/** The order of the talk: Next goes 9 -> 7 -> 6, Back the other way. */
export const LECTURE_ORDER: readonly LectureKey[] = ["9", "7", "6"];
export const DEFAULT_LECTURE_KEY: LectureKey = "9";

/** What each scene puts first: the real part (decay), the imaginary part (period), the sign of f (direction). */
export type LectureFocus = "decay" | "period" | "direction";
export type LectureQuestionId = "slowsDown" | "turnsFastest" | "sameDirection";

export type LectureScene = {
  key: LectureKey;
  /** The presentation's scene whose runs and presets (k, latitude) this step reuses unchanged. */
  sceneId: SceneId;
  focus: LectureFocus;
  question: LectureQuestionId;
  /** The clock stops here by itself, exactly (hours). */
  pauseAt: number;
  /** The end of the timeline (hours); the clock starts at 0. */
  end: number;
  /** Simulated hours per real second when the scene starts. */
  rate: number;
};

export const LECTURE_SCENES: Readonly<Record<LectureKey, LectureScene>> = {
  "9": { key: "9", sceneId: "frictionCompare", focus: "decay", question: "slowsDown", pauseAt: 24, end: 48, rate: 1.5 },
  "7": { key: "7", sceneId: "latitudes", focus: "period", question: "turnsFastest", pauseAt: 24, end: 48, rate: 1.5 },
  "6": { key: "6", sceneId: "hemispheres", focus: "direction", question: "sameDirection", pauseAt: 6, end: 24, rate: 0.6 },
};

export function isLectureKey(s: unknown): s is LectureKey {
  return s === "9" || s === "7" || s === "6";
}

export function lectureScene(key: LectureKey): LectureScene {
  return LECTURE_SCENES[key];
}

/** The presentation scene a lecture step reuses. */
export function baseScene(key: LectureKey): SceneDef {
  return sceneById(LECTURE_SCENES[key].sceneId);
}

/** The runs of a lecture step: the base scene's runs at its own preset controls (k = 0.01 in 7). */
export function lectureRuns(key: LectureKey): RunSpec[] {
  const s = baseScene(key);
  return s.runs(s.controls);
}

export function lectureIndex(key: LectureKey): number {
  return LECTURE_ORDER.indexOf(key);
}

// ---------------------------------------------------------------------------------------------
// The link: /hurricane?loc=en&mode=lecture&scene=9

type Params = Record<string, string | string[] | undefined>;

export type HurricaneEntry = { lecture: false } | { lecture: true; scene: LectureKey };

const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);

/**
 * mode=lecture opens the lecture; scene is whitelisted (9, 7, 6) and defaults to 9. Without
 * mode=lecture the page is the full simulator, which ignores scene (it always opens on scene 1).
 */
export function hurricaneEntry(params: Params): HurricaneEntry {
  if (first(params.mode) !== "lecture") return { lecture: false };
  const s = first(params.scene);
  return { lecture: true, scene: isLectureKey(s) ? s : DEFAULT_LECTURE_KEY };
}

/** The query string of a lecture step, in the order of the course's link: ?loc=en&mode=lecture&scene=9. */
export function lectureQuery(locale: "en" | "zh", key: LectureKey): string {
  return `?loc=${locale}&mode=lecture&scene=${key}`;
}

// ---------------------------------------------------------------------------------------------
// The presenter's state: scene, clock, question.

export type QaStage = "hidden" | "question" | "answer";

export type LectureState = {
  key: LectureKey;
  /** Simulated hours since the release (u, v) = (1, 0). */
  t: number;
  playing: boolean;
  qa: QaStage;
  /** Changes whenever the pictures start afresh (scene change, reset, replay): old trails are cleared. */
  epoch: number;
  rate: number;
};

export type LectureAction =
  | { type: "goto"; key: LectureKey }
  | { type: "next" }
  | { type: "back" }
  | { type: "reset" }
  | { type: "togglePlay" }
  /** Q: hidden -> question (the clock pauses) -> answer -> hidden. */
  | { type: "question" }
  | { type: "reveal" }
  | { type: "closeQuestion" }
  /** dt real seconds of animation. */
  | { type: "tick"; dt: number }
  | { type: "seek"; t: number }
  | { type: "rate"; faster: boolean };

export const RATE_MIN = 0.1;
export const RATE_MAX = 8;

/** A scene entered afresh: t = 0, paused, no question, the scene's own rate. */
export function initialLectureState(key: LectureKey, epoch = 0): LectureState {
  return { key, t: 0, playing: false, qa: "hidden", epoch, rate: LECTURE_SCENES[key].rate };
}

export type ClockStop = "pause" | "end" | null;

/**
 * One frame of the clock: from prev forward by `hours`. A frame that reaches or steps over the
 * scene's mark from below stops EXACTLY at the mark; the next frame starts there and goes on (the
 * mark is not crossed from below again until the clock is set back before it). The end of the
 * timeline stops the clock as well.
 */
export function advanceLectureClock(prev: number, hours: number, pauseAt: number, end: number): { t: number; stop: ClockStop } {
  const t = prev + hours;
  if (prev < pauseAt && t >= pauseAt) return { t: pauseAt, stop: "pause" };
  if (t >= end) return { t: end, stop: "end" };
  return { t, stop: null };
}

export function lectureReducer(s: LectureState, a: LectureAction): LectureState {
  const scene = LECTURE_SCENES[s.key];
  switch (a.type) {
    case "goto":
      return initialLectureState(a.key, s.epoch + 1);
    case "next":
    case "back": {
      const i = lectureIndex(s.key) + (a.type === "next" ? 1 : -1);
      return i < 0 || i >= LECTURE_ORDER.length ? s : initialLectureState(LECTURE_ORDER[i], s.epoch + 1);
    }
    case "reset":
      return initialLectureState(s.key, s.epoch + 1);
    case "togglePlay":
      if (s.playing) return { ...s, playing: false };
      // At the end of the timeline Space replays from t = 0 (fresh trails; the question is left alone).
      if (s.t >= scene.end) return { ...s, t: 0, playing: true, epoch: s.epoch + 1 };
      return { ...s, playing: true };
    case "question":
      if (s.qa === "hidden") return { ...s, qa: "question", playing: false };
      if (s.qa === "question") return { ...s, qa: "answer" };
      return { ...s, qa: "hidden" };
    case "reveal":
      return s.qa === "question" ? { ...s, qa: "answer" } : s;
    case "closeQuestion":
      return s.qa === "hidden" ? s : { ...s, qa: "hidden" };
    case "tick": {
      if (!s.playing || !(a.dt > 0)) return s;
      const r = advanceLectureClock(s.t, s.rate * a.dt, scene.pauseAt, scene.end);
      return { ...s, t: r.t, playing: r.stop === null };
    }
    case "seek": {
      const t = Math.min(scene.end, Math.max(0, a.t));
      return t === s.t ? s : { ...s, t };
    }
    case "rate": {
      const r = a.faster ? s.rate * 1.5 : s.rate / 1.5;
      return { ...s, rate: Math.min(RATE_MAX, Math.max(RATE_MIN, Math.round(r * 100) / 100)) };
    }
  }
}

// ---------------------------------------------------------------------------------------------
// The keyboard: a presentation remote sends PageDown / PageUp or the arrow keys.

export type KeyTarget =
  /** An editable field (input, textarea, select, contenteditable): every key belongs to it. */
  | "text"
  /** A focused button or link: Space and Enter activate it, as the browser does. */
  | "control"
  | "none";

export type KeyInput = { key: string; ctrl: boolean; meta: boolean; alt: boolean; repeat: boolean; target: KeyTarget };

export type LectureCommand = LectureAction | { type: "fullscreen" } | { type: "toggleSea" };

/**
 * The command of a key, or null when the key is not the lecture's (left to the browser). Keys held
 * down do not repeat (a held arrow must not race through the scenes); Ctrl / Cmd / Alt combinations
 * stay the browser's (Ctrl+R still reloads, Ctrl+F still finds).
 */
export function lectureKeyCommand(k: KeyInput): LectureCommand | null {
  if (k.ctrl || k.meta || k.alt || k.repeat || k.target === "text") return null;
  if (k.target === "control" && (k.key === " " || k.key === "Enter")) return null;
  switch (k.key) {
    case "9":
    case "7":
    case "6":
      return { type: "goto", key: k.key };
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
      return { type: "reset" };
    case "q":
    case "Q":
      return { type: "question" };
    case "Escape":
      return { type: "closeQuestion" };
    case "f":
    case "F":
      return { type: "fullscreen" };
    case "s":
    case "S":
      return { type: "toggleSea" };
    case "[":
      return { type: "rate", faster: false };
    case "]":
      return { type: "rate", faster: true };
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------------------------
// The numbers the panels and the answers print (closed forms of lib/ocean, U = 1 m/s).

/** The common starting speed |w(0)| = U of every lecture run, m/s. */
export const START_SPEED = Math.hypot(FREE_START.re, FREE_START.im);

export type RunFacts = {
  spec: RunSpec;
  params: FlowParams;
  /** λ = −k ± |f| i: the real part −k and the size |f| of the imaginary part, 1/h. */
  re: number;
  im: number;
  /** T = 2π/|f| in hours, null when f = 0. */
  period: number | null;
  rotation: Rotation;
  /** u′(0) = −k U and v′(0) = −f U from (u, v) = (U, 0), (m/s)/h: the initial tangent. */
  du0: number;
  dv0: number;
};

export function runFacts(spec: RunSpec): RunFacts {
  const params = paramsOf(spec);
  const c = classifyFlow(params);
  return {
    spec,
    params,
    re: -params.k,
    im: Math.abs(params.f),
    period: c.period,
    rotation: c.rotation,
    du0: -params.k * FREE_START.re + params.f * FREE_START.im,
    dv0: -params.f * FREE_START.re - params.k * FREE_START.im,
  };
}

/** R(t) = U e^{−kt}: the speed of a free run, m/s. */
export function speedAt(params: FlowParams, t: number): number {
  return freeSpeed(FREE_START, params, t);
}

/** How many turns the velocity has made by time t: |f| t / 2π. */
export function turnsAt(params: FlowParams, t: number): number {
  return turnsAfter(params.f, t);
}

export type AnswerRow = RunFacts & {
  /** At the scene's mark: R, u, v in m/s and k t (the exponent of e^{−kt}). */
  speed: number;
  u: number;
  v: number;
  kt: number;
};

export type LectureAnswer = {
  key: LectureKey;
  question: LectureQuestionId;
  /** The time the answer's numbers are taken at: the scene's mark. */
  t: number;
  rows: AnswerRow[];
  /** The runs the answer names: those that slow down (9), the fastest turner (7), none (6: the answer is "no"). */
  named: number[];
};

/** The answer to a scene's question, every number from the closed form at the scene's mark. */
export function lectureAnswer(key: LectureKey): LectureAnswer {
  const scene = LECTURE_SCENES[key];
  const t = scene.pauseAt;
  const rows: AnswerRow[] = lectureRuns(key).map((spec) => {
    const f = runFacts(spec);
    const b = freeBuoyState(f.params, t);
    return { ...f, speed: speedAt(f.params, t), u: b.u, v: b.v, kt: f.params.k * t };
  });
  let named: number[] = [];
  if (scene.question === "slowsDown") {
    named = rows.flatMap((r, i) => (r.speed < START_SPEED ? [i] : []));
  } else if (scene.question === "turnsFastest") {
    const most = Math.max(...rows.map((r) => r.im));
    named = rows.flatMap((r, i) => (r.im === most ? [i] : []));
  }
  return { key, question: scene.question, t, rows, named };
}
