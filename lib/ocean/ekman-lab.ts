/**
 * Round 17 (AF): /hurricane serves the final slides "Ekman's equation: how wind moves the ocean".
 * Two views follow the deck's mathematics and the four experiments of round 16 stay as the
 * simulator of the deck's "Simulation" slide:
 *
 *   spiral      steady wind (slides 2-10): the Ekman spiral in 3D with depth, the surface current
 *               45° and the total flow 90° to the right; latitude, friction A, wind, a friction
 *               profile A(z) and a depth to look at are the variables
 *   stops       the wind stops (slide 11): a layer of depth H, the modes cos(μ_n z) e^{λ_n t}
 *   drag … explore   the one-layer simulator (slide 14: Space, 7, 6)
 *
 * Round 18 (AG): both views can stand on another world (its spin changes f), and the wind-stop layer
 * gets a wind that blew for a chosen time and a tilted sea, where gravity acts.
 *
 * Round 19 (AH): the rotation is a variable of its own, 0 to 2 times the Earth's, and the three worlds are
 * its presets; each model says how fast its fastest current is, which sets the scale of the sea
 * (lib/ocean/column `rimSpeed`); a preset moves the picture there instead of jumping (`glideStep`).
 *
 * Pure: the views and the link, the controls and their snapping, the numbers the pages print
 * (lib/ocean/ekman's closed forms and the profile solver), the clock and the keyboard. The 3D column's
 * scale and camera are lib/ocean/column. components/ocean only draws.
 */
import { CAMERA_3D, orbitBy, zoomBy, type Camera } from "./column";
import {
  angleRightOfWind,
  bearingRightOfNorth,
  coriolisSI,
  ekmanDepth,
  layerPeak,
  layerSeries,
  layerSteadyAt,
  MODE_TERMS,
  modeAmplitude,
  modeEigen,
  modeK,
  PROFILE_ORDER,
  PROFILES,
  profileAt,
  solveProfile,
  spiralAt,
  seriesAt,
  slopeCurrentAt,
  slopePeak,
  transport,
  windShare,
  type LayerParams,
  type ProfileId,
} from "./ekman";
import {
  advanceClock,
  EXPERIMENT_ORDER,
  isExperimentId,
  K_MAX,
  oceanEntry,
  oceanKeyCommand,
  RATE_MAX,
  RATE_MIN,
  snapK,
  type Controls,
  type ExperimentId,
  type KeyInput,
  type OceanAction,
} from "./experiments";
import { cAbs, cAdd, OMEGA_PER_SECOND, ZERO, type C } from "./physics";
import { AIR_DENSITY, WORLD_ORDER, WORLDS, type WorldId } from "./worlds";

// ---------------------------------------------------------------------------------------------
// The views and the link: /hurricane?loc=en&view=spiral

export type EkmanViewId = "spiral" | "stops";
export type ViewId = EkmanViewId | ExperimentId;
export const VIEW_ORDER: readonly ViewId[] = ["spiral", "stops", ...EXPERIMENT_ORDER];

export function isEkmanView(v: unknown): v is EkmanViewId {
  return v === "spiral" || v === "stops";
}
export function isViewId(v: unknown): v is ViewId {
  return isEkmanView(v) || isExperimentId(v);
}

type Params = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);

/**
 * The view a link opens: ?view=spiral|stops or an experiment; otherwise the round-16 rule (the old
 * lecture links' scenes 9 / 7 / 6, else drag). A bare /hurricane opens the simulator's first
 * experiment, which is what the deck's "Simulation" slide opens.
 */
export function labEntry(params: Params): ViewId {
  const view = first(params.view);
  return isEkmanView(view) ? view : oceanEntry(params);
}

export function labQuery(locale: "en" | "zh", view: ViewId): string {
  return `?loc=${locale}&view=${view}`;
}

// ---------------------------------------------------------------------------------------------
// The controls.

export type EkmanControls = {
  /** Latitude, whole degrees, north positive. */
  lat: number;
  /** How strongly the layers rub, m²/s (constant profile and the wind-stop layer). */
  A: number;
  /** Wind speed 10 m above the sea, m/s. */
  wind: number;
  profile: ProfileId;
  /** The depth looked at in the spiral view, m (≥ 0; z = −depth). */
  probe: number;
  /** The layer's depth when the wind stops, m. */
  H: number;
  /** The rotation Ω as a multiple of the Earth's: 1 is the Earth, 0 no rotation. */
  spin: number;
  /**
   * The world last chosen, or the Earth again once the slider has reached or passed 1: whose gravity pulls on
   * a tilted sea. Its preset is on while `spin` is its own.
   */
  world: WorldId;
  /** How long the wind blew before it stopped, hours; Infinity: until the current was steady. */
  blow: number;
  /** How far the sea surface falls toward the north, cm per 100 km; 0 is the slides' flat sea. */
  tilt: number;
};

/**
 * The slides' case: 30° N, A = 0.1 m²/s, a wind of about 8 m/s, a flat sea on the Earth; H and the
 * endless wind before the stop are the page's choice.
 */
export const EKMAN_DEFAULTS: EkmanControls = { lat: 30, A: 0.1, wind: 8, profile: "constant", probe: 0, H: 100, spin: 1, world: "earth", blow: Infinity, tilt: 0 };

export type Range = { min: number; max: number; step: number };
export const RANGES: Readonly<Record<"lat" | "spin" | "A" | "wind" | "probe" | "H" | "blow" | "tilt", Range>> = {
  lat: { min: -90, max: 90, step: 1 },
  spin: { min: 0, max: 2, step: 0.01 },
  A: { min: 0.01, max: 0.3, step: 0.01 },
  wind: { min: 1, max: 25, step: 1 },
  probe: { min: 0, max: 5000, step: 1 },
  H: { min: 20, max: 200, step: 5 },
  blow: { min: 1, max: 72, step: 1 },
  tilt: { min: 0, max: 5, step: 0.5 },
};

/** The duration slider has one step more than its hours: the endless wind, at its right end. */
export const BLOW_SLIDER: Range = { ...RANGES.blow, max: RANGES.blow.max + RANGES.blow.step };
export function blowToSlider(blow: number): number {
  return Number.isFinite(blow) ? blow : BLOW_SLIDER.max;
}
export function blowFromSlider(v: number): number {
  return v > RANGES.blow.max ? Infinity : v;
}

/** A value on a range's grid, inside the range, without binary noise (0.07, never 0.07000000000000001). */
export function snapTo(v: number, r: Range, fallback: number): number {
  if (!Number.isFinite(v)) return fallback;
  const c = Math.min(r.max, Math.max(r.min, v));
  const n = Math.round((c - r.min) / r.step);
  const decimals = Math.max(0, -Math.floor(Math.log10(r.step) + 1e-9));
  const out = Number((r.min + n * r.step).toFixed(decimals));
  return Math.min(r.max, out) || 0;
}

export function snapControls(c: EkmanControls, patch: Partial<EkmanControls>): EkmanControls {
  const next: EkmanControls = { ...c };
  if (patch.lat !== undefined) next.lat = snapTo(patch.lat, RANGES.lat, c.lat);
  if (patch.A !== undefined) next.A = snapTo(patch.A, RANGES.A, c.A);
  if (patch.wind !== undefined) next.wind = snapTo(patch.wind, RANGES.wind, c.wind);
  if (patch.probe !== undefined) next.probe = snapTo(patch.probe, RANGES.probe, c.probe);
  if (patch.H !== undefined) next.H = snapTo(patch.H, RANGES.H, c.H);
  if (patch.blow !== undefined) next.blow = patch.blow === Infinity ? Infinity : snapTo(patch.blow, RANGES.blow, c.blow);
  if (patch.tilt !== undefined) next.tilt = snapTo(patch.tilt, RANGES.tilt, c.tilt);
  // Own names only: "constructor" or "toString" is found on Object.prototype by `in`.
  if (patch.profile !== undefined && PROFILE_ORDER.includes(patch.profile)) next.profile = patch.profile;
  if (patch.spin !== undefined) {
    next.spin = snapTo(patch.spin, RANGES.spin, c.spin);
    // Reaching the Earth's own rotation, or passing it, makes it the Earth again, gravity included: where the
    // events of a fast drag happen to land must not decide whose gravity pulls.
    if ((c.spin - WORLDS.earth.spin) * (next.spin - WORLDS.earth.spin) <= 0) next.world = "earth";
  }
  // A preset's own rotation lies between the slider's steps (0.972, 0.0365).
  if (patch.world !== undefined && WORLD_ORDER.includes(patch.world)) {
    next.world = patch.world;
    next.spin = WORLDS[patch.world].spin;
  }
  return next;
}

/** The preset the rotation stands on, or null between them. */
export function presetOf(c: Pick<EkmanControls, "spin" | "world">): WorldId | null {
  return c.spin === WORLDS[c.world].spin ? c.world : null;
}

/** f = 2Ω sin φ for the latitude and the rotation, 1/s; exactly 0 on the equator and without rotation. */
export function coriolisOf(c: Pick<EkmanControls, "lat" | "spin">): number {
  return coriolisSI(c.lat, c.spin * OMEGA_PER_SECOND);
}

// ---------------------------------------------------------------------------------------------
// The wind stress.

/** The drag coefficient of the sea surface (dimensionless). */
export const DRAG_COEFFICIENT = 1.3e-3;

/**
 * τ = ρ_air C_D U², N/m² (8 m/s gives 0.0998, the slides' surface current 3.6 cm/s at 30° N). The air is the
 * Earth's on every world.
 */
export function windStressFromSpeed(U: number): number {
  return AIR_DENSITY * DRAG_COEFFICIENT * U * U;
}

// ---------------------------------------------------------------------------------------------
// The steady wind (slides 5-10).

export type RowTag = "surface" | "d" | "2d" | "pid";
export type DepthRow = { depth: number; tag: RowTag | null; speed: number; angle: number };

export type SpiralModel = {
  profile: ProfileId;
  /** f, 1/s. */
  f: number;
  /** τ, N/m² (toward the north). */
  tau: number;
  /** The Ekman depth √(2A/|f|), m; null when A changes with depth. */
  d: number | null;
  /** W at a depth (m, ≥ 0), m/s. */
  at: (depth: number) => C;
  /** The direction at a depth in degrees to the right of the wind (negative: to the left), unwrapped. */
  angleAt: (depth: number) => number;
  surfaceSpeed: number;
  surfaceAngle: number;
  /** M, m²/s: Theorem 2 for constant A, the numerical integral for a profile. */
  M: C;
  transportAngle: number;
  rows: DepthRow[];
};

/** The controls the steady wind knows. */
export type SpiralControls = Pick<EkmanControls, "lat" | "A" | "wind" | "profile" | "spin">;

/** Depths of the table when A changes with depth (the profiles change over 40 m). */
export const PROFILE_ROWS: readonly number[] = [0, 40, 80, 160];

/** The slides' case (slide 8): drawn dashed beside any other one, at the same scale. */
export const REFERENCE: EkmanControls = EKMAN_DEFAULTS;
/** Its current (at 30° N there is one). */
export const REFERENCE_MODEL: SpiralModel = spiralModel(REFERENCE)!;

export function isReference(c: SpiralControls): boolean {
  return c.lat === REFERENCE.lat && c.A === REFERENCE.A && c.wind === REFERENCE.wind && c.profile === REFERENCE.profile && c.spin === REFERENCE.spin;
}

/**
 * The steady current for the controls, or null where f = 0 (on the equator, or without rotation): there
 * problem (1)-(3) has no solution (A W″ = 0 makes W a straight line, which cannot vanish deep down and
 * feel the wind). `surfaceSpeed` is its fastest current for every friction profile: |W| only falls
 * with depth, because (A |W|²′)′ = 2A |W′|² ≥ 0 and it vanishes deep down.
 */
export function spiralModel(c: SpiralControls): SpiralModel | null {
  const f = coriolisOf(c);
  if (f === 0) return null;
  const tau = windStressFromSpeed(c.wind);
  if (c.profile === "constant") {
    const p = { A: c.A, f, tau };
    const d = ekmanDepth(c.A, f);
    const at = (depth: number) => spiralAt(-depth, p);
    const angleAt = (depth: number) => angleRightOfWind(-depth, p);
    const surfaceSpeed = cAbs(at(0));
    const rowDepths: [number, RowTag][] = [[0, "surface"], [d, "d"], [2 * d, "2d"], [Math.PI * d, "pid"]];
    const M = transport(tau, f);
    return {
      profile: "constant",
      f,
      tau,
      d,
      at,
      angleAt,
      surfaceSpeed,
      surfaceAngle: angleAt(0),
      M,
      transportAngle: bearingRightOfNorth(M),
      rows: rowDepths.map(([depth, tag]) => ({ depth, tag, speed: cAbs(at(depth)), angle: angleAt(depth) })),
    };
  }
  const sol = solveProfile(PROFILES[c.profile], f, tau);
  // Unwrapped directions along the samples, from the surface down.
  const n = sol.z.length;
  const angles = new Array<number>(n);
  angles[n - 1] = bearingRightOfNorth(sol.W[n - 1]);
  for (let j = n - 2; j >= 0; j--) {
    // The turn from the sample above, wrapped to [−180°, 180°): the samples are 0.25 m apart.
    const step = ((((bearingRightOfNorth(sol.W[j]) - angles[j + 1] + 180) % 360) + 360) % 360) - 180;
    angles[j] = angles[j + 1] + step;
  }
  const h = sol.z[1] - sol.z[0];
  const deepD = 1 / sol.deepRoot.re;
  const angleAt = (depth: number): number => {
    const z = -depth;
    if (z <= sol.z[0]) return angles[0] + Math.sign(f) * ((sol.z[0] - z) / deepD) * (180 / Math.PI);
    const j = Math.min(n - 2, Math.floor((z - sol.z[0]) / h));
    const s = (z - sol.z[j]) / (sol.z[j + 1] - sol.z[j]);
    return angles[j] * (1 - s) + angles[j + 1] * s;
  };
  const at = (depth: number) => profileAt(sol, -depth);
  const surfaceSpeed = cAbs(sol.W[n - 1]);
  return {
    profile: c.profile,
    f,
    tau,
    d: null,
    at,
    angleAt,
    surfaceSpeed,
    surfaceAngle: angles[n - 1],
    M: sol.M,
    transportAngle: bearingRightOfNorth(sol.M),
    rows: PROFILE_ROWS.map((depth, i) => ({ depth, tag: i === 0 ? "surface" : null, speed: cAbs(at(depth)), angle: angleAt(depth) })),
  };
}

// ---------------------------------------------------------------------------------------------
// The wind stops (slide 11). Times in hours, as in the simulator.

export const STOPS_END = 48;
export const STOPS_RATE = 2;
/** The modes listed and drawn on the eigenvalue picture. */
export const SHOWN_MODES = 3;

export type ModeRow = {
  n: number;
  /** λ_n per hour. */
  lambda: C;
  /** The time in hours over which mode n fades by a factor e. */
  efold: number;
};

/** A tilt of 1 cm per 100 km, as a slope. */
export const TILT_UNIT = 1e-7;

/** The controls the wind-stop layer knows. */
export type StopsControls = Pick<EkmanControls, "lat" | "A" | "wind" | "H" | "spin" | "world" | "blow" | "tilt">;

export type StopsModel = {
  params: LayerParams;
  /** f per hour and k per hour. */
  fh: number;
  kh: number;
  /** One turn 2π/|f| in hours; null where f = 0. */
  period: number | null;
  /** The clock's first time, hours: when the wind began (−T), or 0 after an endless wind. */
  start: number;
  /** The current at a depth (m) and a time (hours after the stop, negative while the wind blows), m/s. */
  at: (depth: number, hours: number) => C;
  /** Mode n's size at a time, m/s. */
  amplitude: (n: number, hours: number) => number;
  /** |1 − e^{λ_0 T}|: how much of its steady size the slowest mode has when the wind stops; null after an endless wind. */
  share: number | null;
  modes: ModeRow[];
  /** The tilted sea: gravity's push g s (m/s²) and the current it keeps going; null on a flat sea. */
  slope: SlopeModel | null;
  /**
   * No current on this clock is faster than this, m/s, at any depth and time: the wind's fastest (the steady
   * current the clock starts with after an endless wind, else the largest while the wind blows; lib/ocean/
   * ekman `layerPeak`) and, with a tilted sea, the tilt's fastest added to it: a bound, which the current
   * comes near only while the wind's part is fresh. The picture's scale follows the settings, never the clock.
   */
  strongest: number;
};

export type SlopeModel = {
  push: number;
  at: (depth: number) => C;
  surfaceSpeed: number;
  /** Degrees to the right of downhill (north) at the surface; negative: to the left. */
  surfaceAngle: number;
};

/** `g`: the gravity that pulls on a tilted sea, m/s²: the world's own, or one on its way there (`glideStep`). */
export function stopsModel(c: StopsControls, g: number = WORLDS[c.world].g): StopsModel {
  const f = coriolisOf(c);
  const params: LayerParams = { A: c.A, H: c.H, f, tau: windStressFromSpeed(c.wind) };
  const k = modeK(c.A, c.H);
  const blow = c.blow * 3600;
  const series = layerSeries(params, MODE_TERMS, blow);
  const modes: ModeRow[] = [];
  for (let n = 0; n < SHOWN_MODES; n++) {
    const l = modeEigen(n, params);
    modes.push({ n, lambda: { re: l.re * 3600, im: l.im * 3600 }, efold: 1 / ((2 * n + 1) * (2 * n + 1) * k * 3600) });
  }
  const push = g * c.tilt * TILT_UNIT;
  const slopeAt = (depth: number) => slopeCurrentAt(-depth, params, push);
  const slope: SlopeModel | null =
    push > 0 ? { push, at: slopeAt, surfaceSpeed: cAbs(slopeAt(0)), surfaceAngle: bearingRightOfNorth(slopeAt(0)) } : null;
  // After an endless wind the stop is the steady current exactly (the series' remainder is W_s minus the
  // partial sum), so it is read from the closed form. The current at the stop is the dashed curve of every
  // frame, at the same depths each time: computed once per depth.
  const atStop = new Map<number, C>();
  const windAt = (depth: number, hours: number): C => {
    if (hours !== 0) return seriesAt(series, -depth, hours * 3600);
    let W = atStop.get(depth);
    if (W === undefined) {
      W = blow === Infinity ? layerSteadyAt(-depth, params) : seriesAt(series, -depth, 0);
      atStop.set(depth, W);
    }
    return W;
  };
  return {
    params,
    fh: f * 3600,
    kh: k * 3600,
    period: f === 0 ? null : (2 * Math.PI) / Math.abs(f * 3600),
    start: clockStart(c),
    at: (depth, hours) => {
      // Below the layer the water is still, or there is none: a tilted sea stands on the floor at H.
      if (depth > c.H) return ZERO;
      const W = windAt(depth, hours);
      return slope ? cAdd(W, slope.at(depth)) : W;
    },
    amplitude: (n, hours) => modeAmplitude(n, hours * 3600, params, blow),
    share: blow === Infinity ? null : cAbs(windShare(0, blow, params)),
    modes,
    slope,
    strongest: layerPeak(params, blow) + (slope ? slopePeak(params, push) : 0),
  };
}

/** The wind-stop clock's first time, hours: −T while there is a wind to watch, 0 after an endless one. */
export function clockStart(c: Pick<EkmanControls, "blow">): number {
  return Number.isFinite(c.blow) ? -c.blow : 0;
}

/**
 * Half the height of the eigenvalue picture, per hour: it holds −f at every latitude of the Earth
 * (|f| ≤ 2Ω = 0.525, three quarters of it) with room for a point's name beyond it.
 */
export const MODES_IM_HALF = 0.7;

/** The same for a faster rotation: the line Im λ = −f keeps moving outward, to 0.81 of it at twice the Earth's. */
export function modesImHalf(fh: number): number {
  const f = Math.abs(fh);
  const earth = 0.75 * MODES_IM_HALF;
  return f <= earth ? MODES_IM_HALF : f / (0.95 - 0.2 * Math.sqrt(earth / f));
}

/** The real parts the eigenvalue picture can hold, per hour: 1-2-2.5-5 steps (its left edge). */
export function modesReach(far: number): number {
  const need = Math.abs(far) * 1.1;
  if (!(need > 0) || !Number.isFinite(need)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(need)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= need * (1 - 1e-12)) return m * p;
  return 10 * p;
}

/**
 * The frame of the eigenvalue picture, per hour: the real axis from −reach (holding −25k) to a
 * little right of 0, the imaginary axis at ±0.7 for every f of the Earth, so latitude and rotation move the
 * line Im λ = −f and A, H move the points along it (until −25k needs the next step).
 */
export function modesFrame(modes: readonly ModeRow[]): { xMin: number; xMax: number; yMin: number; yMax: number } {
  const last = modes[modes.length - 1].lambda;
  const reach = modesReach(last.re);
  const half = modesImHalf(last.im);
  return { xMin: -reach, xMax: 0.28 * reach, yMin: -half, yMax: half };
}

/**
 * The slowest mode is the simulator's one-layer model w′ = (−k − if) w: its k and latitude for the
 * explore experiment, or null when that k is beyond the explore slider or the rotation is not the Earth's
 * (the simulator's f is).
 */
export function exploreFromStops(c: Pick<EkmanControls, "lat" | "A" | "H" | "spin">): Controls | null {
  const kh = modeK(c.A, c.H) * 3600;
  return c.spin === WORLDS.earth.spin && kh <= K_MAX ? { k: snapK(kh), lat: c.lat } : null;
}

// ---------------------------------------------------------------------------------------------
// A picture on its way to new settings.

/**
 * What glides: a preset's rotation and gravity, and the wind (τ ∝ U²), whose steps are coarse around the
 * defaults. Latitude and friction follow the hand (a glide through the equator would pass f = 0).
 */
export type Gliding = Pick<EkmanControls, "spin" | "wind"> & { g: number };

export function glidingOf(c: Pick<EkmanControls, "spin" | "wind" | "world">): Gliding {
  return { spin: c.spin, wind: c.wind, g: WORLDS[c.world].g };
}

/** Seconds in which a small step shrinks by e. */
const GLIDE_TIME = 0.09;
/** A long way is covered at this speed, in factors of e per second of the rotation and of the stress. */
const GLIDE_SPEED = 6;
/** The rotation glides between 0.01 and 2; to and from 0 it passes through 0.01. */
const SPIN_FLOOR = RANGES.spin.step;
/** Gravity's way counts 1.8 times: the Moon's (a factor 6.06) then arrives with its rotation (a factor 27.4). */
const GRAVITY_WEIGHT = 1.8;

/**
 * `dt` seconds further on the way from `shown` to `target`. The SETTINGS move, not the scale: every frame
 * is the true picture of some rotation, gravity and wind, and the rings can be seen sliding in. From the
 * Earth to the Moon (a factor 27) it takes 0.9 s, a step of the rotation slider near 1 a tenth of a second,
 * a step of the wind 0.3 to 0.6 s. Returns `target`'s own values once the rest is under 0.4%.
 */
export function glideStep(shown: Gliding, target: Gliding, dt: number): Gliding {
  const move = (from: number, to: number, weight: number) => {
    const rest = weight * Math.log(to / from);
    const most = GLIDE_SPEED * dt;
    const step = Math.min(most, Math.max(-most, rest * (1 - Math.exp(-dt / GLIDE_TIME))));
    return Math.abs(rest - step) < 0.004 ? to : from * Math.exp(step / weight);
  };
  const spin = shown.spin === target.spin ? target.spin : move(Math.max(shown.spin, SPIN_FLOOR), Math.max(target.spin, SPIN_FLOOR), 1);
  return {
    spin: spin === SPIN_FLOOR && target.spin < SPIN_FLOOR ? target.spin : spin,
    wind: shown.wind === target.wind ? target.wind : move(shown.wind, target.wind, 2),
    g: shown.g === target.g ? target.g : move(shown.g, target.g, GRAVITY_WEIGHT),
  };
}

// ---------------------------------------------------------------------------------------------
// The Ekman views' state.

export type EkmanState = {
  controls: EkmanControls;
  camera: Camera;
  /** The spiral view's two answers (Q). */
  answer: boolean;
  /** The wind-stop clock, hours after the stop (negative while the wind still blows). */
  t: number;
  playing: boolean;
  rate: number;
};

export function initialEkmanState(controls: EkmanControls = EKMAN_DEFAULTS): EkmanState {
  return { controls, camera: CAMERA_3D, answer: false, t: 0, playing: false, rate: STOPS_RATE };
}

export type EkmanAction =
  /** Entering a view: the answer hidden, the clock at 0 and paused; controls and camera stay. */
  | { type: "enter" }
  | { type: "controls"; patch: Partial<EkmanControls> }
  /** The picture dragged by (dx, dy) pixels. */
  | { type: "orbit"; dx: number; dy: number }
  | { type: "zoom"; factor: number }
  | { type: "camera"; camera: Camera }
  | { type: "toggleAnswer" }
  | { type: "closeAnswer" }
  | { type: "togglePlay" }
  | { type: "tick"; dt: number }
  | { type: "seek"; t: number }
  | { type: "rate"; faster: boolean }
  | { type: "restart" };

export function ekmanReducer(s: EkmanState, a: EkmanAction): EkmanState {
  switch (a.type) {
    case "enter":
      return { ...s, answer: false, t: 0, playing: false };
    case "controls": {
      const controls = snapControls(s.controls, a.patch);
      const same = (Object.keys(controls) as (keyof EkmanControls)[]).every((key) => controls[key] === s.controls[key]);
      if (same) return s;
      // Another duration is another current at the stop: the clock goes there, so the slider shows it.
      return controls.blow === s.controls.blow ? { ...s, controls } : { ...s, controls, t: 0, playing: false };
    }
    case "orbit":
      return { ...s, camera: orbitBy(s.camera, a.dx, a.dy) };
    case "zoom": {
      const camera = zoomBy(s.camera, a.factor);
      return camera === s.camera ? s : { ...s, camera };
    }
    case "camera":
      return { ...s, camera: a.camera };
    case "toggleAnswer":
      // Where f = 0 there is no steady current and nothing to answer (the button is disabled too).
      if (coriolisOf(s.controls) === 0) return s;
      return { ...s, answer: !s.answer };
    case "closeAnswer":
      return s.answer ? { ...s, answer: false } : s;
    case "togglePlay":
      if (s.playing) return { ...s, playing: false };
      // At the end Play starts again from the beginning: when the wind began, or at the stop.
      return s.t >= STOPS_END ? { ...s, t: clockStart(s.controls), playing: true } : { ...s, playing: true };
    case "tick": {
      if (!s.playing || !(a.dt > 0)) return s;
      const r = advanceClock(s.t, s.rate * a.dt, null, STOPS_END);
      return { ...s, t: r.t, playing: r.stop === null };
    }
    case "seek": {
      if (!Number.isFinite(a.t)) return s;
      const t = Math.min(STOPS_END, Math.max(clockStart(s.controls), a.t));
      return t === s.t ? s : { ...s, t };
    }
    case "rate": {
      const r = a.faster ? s.rate * 1.5 : s.rate / 1.5;
      return { ...s, rate: Math.min(RATE_MAX, Math.max(RATE_MIN, Math.round(r * 100) / 100)) };
    }
    case "restart":
      return { ...s, t: clockStart(s.controls), playing: false };
  }
}

// ---------------------------------------------------------------------------------------------
// The keyboard of the whole page.

export type LabCommand =
  | { type: "view"; view: ViewId }
  | { type: "fullscreen" }
  | { type: "sim"; action: OceanAction }
  | { type: "ekman"; action: EkmanAction };

/**
 * A key on any view. The simulator's keys stay as they were (1-4 and the slides' 9, 7, 6 open an
 * experiment from ANY view, so "press 7" works wherever the presenter is); the arrows and a remote's
 * PageUp / PageDown step through all six views; on the Ekman views Space, R and [ ] drive the
 * wind-stop clock and Q / Esc the spiral's answers; the simulator's picture keys do nothing there.
 */
export function labKeyCommand(view: ViewId, k: KeyInput): LabCommand | null {
  const c = oceanKeyCommand(k);
  if (!c) return null;
  if (c.type === "fullscreen") return c;
  if (c.type === "goto") return { type: "view", view: c.id };
  if (c.type === "next" || c.type === "back") {
    const i = VIEW_ORDER.indexOf(view) + (c.type === "next" ? 1 : -1);
    return i < 0 || i >= VIEW_ORDER.length ? null : { type: "view", view: VIEW_ORDER[i] };
  }
  if (isExperimentId(view)) return { type: "sim", action: c };
  switch (c.type) {
    case "togglePlay":
    case "restart":
    case "rate":
      return view === "stops" ? { type: "ekman", action: c } : null;
    case "toggleAnswer":
    case "closeAnswer":
      return view === "spiral" ? { type: "ekman", action: c } : null;
    default:
      return null;
  }
}
