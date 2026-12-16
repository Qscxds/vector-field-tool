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
 * Pure: the views and the link, the controls and their snapping, the numbers the pages print
 * (lib/ocean/ekman's closed forms and the profile solver), the scales of the 3D picture, its camera
 * and the keyboard. components/ocean only draws.
 */
import {
  angleRightOfWind,
  bearingRightOfNorth,
  coriolisSI,
  ekmanDepth,
  layerSeries,
  layerSteadyAt,
  modeAmplitude,
  modeEigen,
  modeK,
  PROFILE_ORDER,
  PROFILES,
  profileAt,
  solveProfile,
  spiralAt,
  seriesAt,
  transport,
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
import { cAbs, type C } from "./physics";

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
};

/** The slides' case: 30° N, A = 0.1 m²/s, a wind of about 8 m/s; H is the page's choice. */
export const EKMAN_DEFAULTS: EkmanControls = { lat: 30, A: 0.1, wind: 8, profile: "constant", probe: 0, H: 100 };

export type Range = { min: number; max: number; step: number };
export const RANGES: Readonly<Record<"lat" | "A" | "wind" | "probe" | "H", Range>> = {
  lat: { min: -90, max: 90, step: 1 },
  A: { min: 0.01, max: 0.3, step: 0.01 },
  wind: { min: 1, max: 25, step: 1 },
  probe: { min: 0, max: 5000, step: 1 },
  H: { min: 20, max: 200, step: 5 },
};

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
  // Own names only: "constructor" or "toString" is found on Object.prototype by `in`.
  if (patch.profile !== undefined && PROFILE_ORDER.includes(patch.profile)) next.profile = patch.profile;
  return next;
}

// ---------------------------------------------------------------------------------------------
// The wind stress.

/** Air density, kg/m³, and the drag coefficient of the sea surface (dimensionless). */
export const AIR_DENSITY = 1.2;
export const DRAG_COEFFICIENT = 1.3e-3;

/** τ = ρ_air C_D U², N/m² (8 m/s gives 0.0998, the slides' surface current 3.6 cm/s at 30° N). */
export function windStressFromSpeed(U: number): number {
  return AIR_DENSITY * DRAG_COEFFICIENT * U * U;
}

// ---------------------------------------------------------------------------------------------
// The scales of the pictures.

/**
 * Both 3D columns show the top 200 m of the ocean, whatever the sliders say (slide 8's deepest row,
 * πd = 165 m, fits). A column fitted to the current would hide what the sliders do: the spiral's
 * shape depends on z/d only, so a column of a few d looks the same for every A and latitude.
 */
export const COLUMN_DEPTH = 200;

/** The ring of the sea surface, m/s: 1, 2 or 5 times a power of ten, at least the largest speed. */
export function ringFor(speed: number): number {
  if (!(speed > 0) || !Number.isFinite(speed)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(speed)));
  for (const m of [1, 2, 5, 10]) if (m * p >= speed * (1 - 1e-12)) return m * p;
  return 10 * p;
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
  /** The 3D column's depth, m, and the surface ring, m/s. */
  axisDepth: number;
  ring: number;
  rows: DepthRow[];
};

/** Depths of the table when A changes with depth (the profiles change over 40 m). */
export const PROFILE_ROWS: readonly number[] = [0, 40, 80, 160];

/** The slides' case (slide 8): drawn dashed beside any other one, at the same scale. */
export const REFERENCE: EkmanControls = EKMAN_DEFAULTS;

export function isReference(c: EkmanControls): boolean {
  return c.lat === REFERENCE.lat && c.A === REFERENCE.A && c.wind === REFERENCE.wind && c.profile === REFERENCE.profile;
}

/** The slides' surface speed, m/s (3.607 cm/s): the surface ring never shrinks below what holds it. */
const REFERENCE_SPEED = cAbs(spiralAt(0, { A: REFERENCE.A, f: coriolisSI(REFERENCE.lat), tau: windStressFromSpeed(REFERENCE.wind) }));

/**
 * The surface ring for a current whose largest speed is `speed`: the 1-2-5 step that holds both it and
 * the slides' case, so a weaker current is drawn shorter than slide 8's spiral, never blown up to it.
 */
export function spiralRing(speed: number): number {
  return ringFor(Math.max(speed, REFERENCE_SPEED));
}

/**
 * The steady current for the controls, or null on the equator, where problem (1)-(3) has no
 * solution (A W″ = 0 makes W a straight line, which cannot vanish deep down and feel the wind).
 */
export function spiralModel(c: EkmanControls): SpiralModel | null {
  const f = coriolisSI(c.lat);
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
      axisDepth: COLUMN_DEPTH,
      ring: spiralRing(surfaceSpeed),
      rows: rowDepths.map(([depth, tag]) => ({ depth, tag, speed: cAbs(at(depth)), angle: angleAt(depth) })),
    };
  }
  const sol = solveProfile(PROFILES[c.profile], f, tau);
  // Unwrapped directions along the samples, from the surface down.
  const n = sol.z.length;
  const angles = new Array<number>(n);
  angles[n - 1] = bearingRightOfNorth(sol.W[n - 1]);
  let maxSpeed = cAbs(sol.W[n - 1]);
  for (let j = n - 2; j >= 0; j--) {
    // The turn from the sample above, wrapped to [−180°, 180°): the samples are 0.25 m apart.
    const step = ((((bearingRightOfNorth(sol.W[j]) - angles[j + 1] + 180) % 360) + 360) % 360) - 180;
    angles[j] = angles[j + 1] + step;
    maxSpeed = Math.max(maxSpeed, cAbs(sol.W[j]));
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
    axisDepth: COLUMN_DEPTH,
    ring: spiralRing(maxSpeed),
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

export type StopsModel = {
  params: LayerParams;
  /** f per hour and k per hour. */
  fh: number;
  kh: number;
  /** One turn 2π/|f| in hours; null on the equator. */
  period: number | null;
  at: (depth: number, hours: number) => C;
  /** Mode n's size at a time, m/s. */
  amplitude: (n: number, hours: number) => number;
  modes: ModeRow[];
  ring: number;
};

export function stopsModel(c: EkmanControls): StopsModel {
  const f = coriolisSI(c.lat);
  const params: LayerParams = { A: c.A, H: c.H, f, tau: windStressFromSpeed(c.wind) };
  const k = modeK(c.A, c.H);
  const series = layerSeries(params);
  let maxSpeed = 0;
  for (let i = 0; i <= 50; i++) maxSpeed = Math.max(maxSpeed, cAbs(layerSteadyAt((-i / 50) * c.H, params)));
  const modes: ModeRow[] = [];
  for (let n = 0; n < SHOWN_MODES; n++) {
    const l = modeEigen(n, params);
    modes.push({ n, lambda: { re: l.re * 3600, im: l.im * 3600 }, efold: 1 / ((2 * n + 1) * (2 * n + 1) * k * 3600) });
  }
  return {
    params,
    fh: f * 3600,
    kh: k * 3600,
    period: f === 0 ? null : (2 * Math.PI) / Math.abs(f * 3600),
    // At the stop the series is the steady current exactly (its remainder is W_s minus the partial
    // sum), so the layer's start is read from the closed form: the dashed start curve of every frame.
    at: (depth, hours) => (hours === 0 && depth >= 0 && depth <= c.H ? layerSteadyAt(-depth, params) : seriesAt(series, -depth, hours * 3600)),
    amplitude: (n, hours) => modeAmplitude(n, hours * 3600, params),
    modes,
    ring: spiralRing(maxSpeed),
  };
}

/**
 * Half the height of the eigenvalue picture, per hour: it holds −f at every latitude (|f| ≤ 2Ω = 0.525)
 * with room for a point's name beyond it.
 */
export const MODES_IM_HALF = 0.7;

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
 * little right of 0, the imaginary axis fixed at ±0.7, so the latitude moves the line Im λ = −f and
 * A, H move the points along it (until −25k needs the next step).
 */
export function modesFrame(modes: readonly ModeRow[]): { xMin: number; xMax: number; yMin: number; yMax: number } {
  const reach = modesReach(modes[modes.length - 1].lambda.re);
  return { xMin: -reach, xMax: 0.28 * reach, yMin: -MODES_IM_HALF, yMax: MODES_IM_HALF };
}

/**
 * The slowest mode is the simulator's one-layer model w′ = (−k − if) w: its k and latitude for the
 * explore experiment, or null when that k is beyond the explore slider.
 */
export function exploreFromStops(c: EkmanControls): Controls | null {
  const kh = modeK(c.A, c.H) * 3600;
  return kh <= K_MAX ? { k: snapK(kh), lat: c.lat } : null;
}

// ---------------------------------------------------------------------------------------------
// The 3D camera: degrees; yaw turns the column about the vertical, pitch is the height of the eye.

export type Camera = { yaw: number; pitch: number };
export const CAMERA_3D: Camera = { yaw: -32, pitch: 22 };
export const CAMERA_ABOVE: Camera = { yaw: 0, pitch: 90 };

export function orbit(cam: Camera, dYaw: number, dPitch: number): Camera {
  const yaw = ((((cam.yaw + dYaw + 180) % 360) + 360) % 360) - 180;
  const pitch = Math.min(90, Math.max(0, cam.pitch + dPitch));
  return { yaw, pitch };
}

/**
 * A point (east, north, up) seen by the camera: x to the right, y up on the screen, `depth` away from
 * the eye (for drawing far things first). From above (pitch 90°, yaw 0°) north is up and east right;
 * from the side (pitch 0°) up is up. Orthographic, and never a mirror image.
 */
export function project(cam: Camera, east: number, north: number, up: number): { x: number; y: number; depth: number } {
  const psi = (cam.yaw * Math.PI) / 180;
  const theta = (cam.pitch * Math.PI) / 180;
  const u = east * Math.cos(psi) - north * Math.sin(psi);
  const w = east * Math.sin(psi) + north * Math.cos(psi);
  return { x: u, y: up * Math.cos(theta) + w * Math.sin(theta), depth: w * Math.cos(theta) - up * Math.sin(theta) };
}

// ---------------------------------------------------------------------------------------------
// The Ekman views' state.

export type EkmanState = {
  controls: EkmanControls;
  camera: Camera;
  /** The spiral view's two answers (Q). */
  answer: boolean;
  /** The wind-stop clock, hours. */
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
  | { type: "orbit"; dYaw: number; dPitch: number }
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
      return same ? s : { ...s, controls };
    }
    case "orbit":
      return { ...s, camera: orbit(s.camera, a.dYaw, a.dPitch) };
    case "camera":
      return { ...s, camera: a.camera };
    case "toggleAnswer":
      // On the equator there is no steady current and nothing to answer (the button is disabled too).
      if (coriolisSI(s.controls.lat) === 0) return s;
      return { ...s, answer: !s.answer };
    case "closeAnswer":
      return s.answer ? { ...s, answer: false } : s;
    case "togglePlay":
      if (s.playing) return { ...s, playing: false };
      return s.t >= STOPS_END ? { ...s, t: 0, playing: true } : { ...s, playing: true };
    case "tick": {
      if (!s.playing || !(a.dt > 0)) return s;
      const r = advanceClock(s.t, s.rate * a.dt, null, STOPS_END);
      return { ...s, t: r.t, playing: r.stop === null };
    }
    case "seek": {
      if (!Number.isFinite(a.t)) return s;
      const t = Math.min(STOPS_END, Math.max(0, a.t));
      return t === s.t ? s : { ...s, t };
    }
    case "rate": {
      const r = a.faster ? s.rate * 1.5 : s.rate / 1.5;
      return { ...s, rate: Math.min(RATE_MAX, Math.max(RATE_MIN, Math.round(r * 100) / 100)) };
    }
    case "restart":
      return { ...s, t: 0, playing: false };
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
