/**
 * Round 14 (AC): the presentation's scenes, one key each. A scene fixes the kind of run (with or
 * without the storm), the starting values of the two controls (friction k and latitude), where the
 * clock starts, how fast it runs, where it pauses by itself, the camera and, for the comparisons,
 * how the windows' runs follow the shared controls. All text is looked up by key in lib/labels.
 */
import type { RunKind, RunSpec } from "./simulation";

export type SceneId =
  | "before"
  | "during"
  | "after"
  | "noFriction"
  | "friction"
  | "hemispheres"
  | "latitudes"
  | "eigen"
  | "frictionCompare";

export type CameraMode = "storm" | "buoy" | "stormThenBuoy";
export type QuestionId = "velocityPosition" | "sameEigenvalues" | "loops";

/** Times the scenes refer to: when the wind reaches the buoy (negative) and when it stops (0). */
export type TimeMarks = { forcingStart: number };

export type Controls = { k: number; lat: number };

export type SceneDef = {
  id: SceneId;
  /** The keyboard key. */
  key: string;
  layout: "single" | "compare";
  kind: RunKind;
  /** The controls when the scene starts. */
  controls: Controls;
  /** Which controls the presenter can change in this scene. */
  adjustable: { k: boolean; lat: boolean };
  start(m: TimeMarks): number;
  /** The clock stops here by itself (once), or never. */
  autoPause(m: TimeMarks): number | null;
  /** Simulated hours per real second. */
  rate: number;
  timeline(m: TimeMarks): { from: number; to: number };
  camera: CameraMode;
  question: QuestionId | null;
  /** The eigenvalue scene puts the complex plane first. */
  focusEigen: boolean;
  runs(c: Controls): RunSpec[];
};

const STORM_TIMELINE = (m: TimeMarks) => ({ from: Math.floor(m.forcingStart) - 14, to: 36 });
const FREE_TIMELINE = () => ({ from: 0, to: 72 });

function single(kind: RunKind) {
  return (c: Controls): RunSpec[] => [{ kind, k: c.k, lat: c.lat }];
}

export const SCENES: readonly SceneDef[] = [
  {
    id: "before",
    key: "1",
    layout: "single",
    kind: "storm",
    controls: { k: 0.03, lat: 30 },
    adjustable: { k: true, lat: true },
    start: (m) => Math.floor(m.forcingStart) - 10,
    autoPause: (m) => m.forcingStart,
    rate: 1,
    timeline: STORM_TIMELINE,
    camera: "storm",
    question: null,
    focusEigen: false,
    runs: single("storm"),
  },
  {
    id: "during",
    key: "2",
    layout: "single",
    kind: "storm",
    controls: { k: 0.03, lat: 30 },
    adjustable: { k: true, lat: true },
    start: (m) => m.forcingStart,
    autoPause: () => 0,
    rate: 0.6,
    timeline: STORM_TIMELINE,
    camera: "storm",
    question: null,
    focusEigen: false,
    runs: single("storm"),
  },
  {
    id: "after",
    key: "3",
    layout: "single",
    kind: "storm",
    controls: { k: 0.03, lat: 30 },
    adjustable: { k: true, lat: true },
    start: () => 0,
    autoPause: () => 6,
    rate: 0.5,
    timeline: STORM_TIMELINE,
    camera: "stormThenBuoy",
    question: "velocityPosition",
    focusEigen: false,
    runs: single("storm"),
  },
  {
    id: "noFriction",
    key: "4",
    layout: "single",
    kind: "free",
    controls: { k: 0, lat: 30 },
    adjustable: { k: true, lat: true },
    start: () => 0,
    autoPause: () => null,
    rate: 1.2,
    timeline: FREE_TIMELINE,
    camera: "buoy",
    question: null,
    focusEigen: false,
    runs: single("free"),
  },
  {
    id: "friction",
    key: "5",
    layout: "single",
    kind: "free",
    controls: { k: 0.03, lat: 30 },
    adjustable: { k: true, lat: true },
    start: () => 0,
    autoPause: () => null,
    rate: 1.2,
    timeline: FREE_TIMELINE,
    camera: "buoy",
    question: null,
    focusEigen: false,
    runs: single("free"),
  },
  {
    id: "hemispheres",
    key: "6",
    layout: "compare",
    kind: "free",
    controls: { k: 0.03, lat: 30 },
    adjustable: { k: true, lat: true },
    start: () => 0,
    autoPause: () => null,
    rate: 1.2,
    timeline: FREE_TIMELINE,
    camera: "buoy",
    question: "sameEigenvalues",
    focusEigen: false,
    runs: (c) => {
      const lat = Math.abs(c.lat);
      return [
        { kind: "free", k: c.k, lat },
        { kind: "free", k: c.k, lat: -lat },
      ];
    },
  },
  {
    id: "latitudes",
    key: "7",
    layout: "compare",
    kind: "free",
    controls: { k: 0.01, lat: 30 },
    adjustable: { k: true, lat: false },
    start: () => 0,
    autoPause: () => null,
    rate: 1.5,
    timeline: FREE_TIMELINE,
    camera: "buoy",
    question: "loops",
    focusEigen: false,
    runs: (c) => [15, 30, 60].map((lat) => ({ kind: "free" as const, k: c.k, lat })),
  },
  {
    id: "eigen",
    key: "8",
    layout: "single",
    kind: "free",
    controls: { k: 0, lat: 30 },
    adjustable: { k: true, lat: true },
    start: () => 0,
    autoPause: () => 36,
    rate: 1.5,
    timeline: FREE_TIMELINE,
    camera: "buoy",
    question: null,
    focusEigen: true,
    runs: single("free"),
  },
  {
    id: "frictionCompare",
    key: "9",
    layout: "compare",
    kind: "free",
    controls: { k: 0.03, lat: 30 },
    adjustable: { k: true, lat: true },
    start: () => 0,
    autoPause: () => null,
    rate: 1.2,
    timeline: FREE_TIMELINE,
    camera: "buoy",
    question: null,
    focusEigen: false,
    runs: (c) => [
      { kind: "free", k: 0, lat: c.lat },
      { kind: "free", k: c.k, lat: c.lat },
    ],
  },
];

export function sceneById(id: SceneId): SceneDef {
  const s = SCENES.find((x) => x.id === id);
  if (!s) throw new Error(`unknown scene ${id}`);
  return s;
}

export function sceneByKey(key: string): SceneDef | null {
  return SCENES.find((x) => x.key === key) ?? null;
}

/** Friction slider range (1/h) and latitude presets of the controls. */
export const K_MAX = 0.2;
export const K_STEP = 0.001;
export const LAT_PRESETS = [90, 60, 30, 0, -30, -60] as const;

/** Snaps a slider value to its step without binary noise (0.03, never 0.030000000000000002). */
export function snapK(k: number): number {
  const c = Math.min(K_MAX, Math.max(0, k));
  return Math.round(c / K_STEP) / Math.round(1 / K_STEP);
}

export function snapLat(lat: number): number {
  return Math.round(Math.min(90, Math.max(-90, lat)));
}

/** Colours of the runs in a comparison (the first is the buoy's orange). */
export const RUN_COLORS = ["#ff9f1c", "#3fd0e8", "#c58bff"] as const;
