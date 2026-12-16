/**
 * Solution queries: "what is the solution at time t*?" and "when does the solution reach x = c
 * (or y = c)?", answered from the NUMERICAL solution through a start point, never from a closed
 * form. Pure: no clock (budgets through `checkpoint`), no randomness, no presentation.
 *
 * Both directions are integrated from the start with integrateAdaptive under the caller's stop box
 * and time span (`forward` / `backward` report where each direction ended and why). A direction that
 * leaves the box ends where the SOLUTION meets the border: the integrator cuts that step where its
 * CHORD meets it, near the solution but not on it (e^(t/20) at t = 60 read 20.2144 for 20.0855), so
 * the exit is solved here as a crossing (below) between the last state inside and the accepted state
 * outside. Every later re-integration runs without stop rules: how far the solution goes is decided
 * once, by its direction. Then:
 *
 * - kind "time": the target time t* is ABSOLUTE (the start is at t0, default 0; for an autonomous
 *   system only t* - t0 matters, so the caller may pass t0 = 0 and a relative t*). t* is reachable
 *   when it lies inside [t0 - backwardReach, t0 + forwardReach], the reach being the time a
 *   direction ACTUALLY integrated (tSpan when it completed, the stop time otherwise). If so the
 *   solution is RE-INTEGRATED from the start to exactly t* (tSpan = |t* - t0|, one direction) and
 *   the end point is the hit; the time error is 0 (the integrator lands on its final time exactly).
 *   Otherwise the note is "stopped_before_target" and the direction's status and tEnd say why
 *   (a "completed" status there means the span ended before t*: ask for a larger tSpan). The end
 *   of the span and the exit from the box are reachable themselves, up to the time resolution
 *   below: 0.3 + 0.6 and 0.9 are different doubles.
 * - kind "x" / "y": along each direction's polyline every sign change of (coordinate - value) is
 *   a bracket [t_i, t_(i+1)] (a stored point exactly equal to the value is a hit by itself, with
 *   zero time error). The crossing time is found by Brent's method IN TIME, where every trial
 *   time is evaluated by re-integrating from the stored bracket-left state (t_i, p_i), a state the
 *   integrator accepted, to the trial time; the polyline is never interpolated linearly between
 *   stored points (the true curve between two accepted points is not a segment). The search
 *   stops when the time bracket is below the time resolution max(1e-12 |t|, 1e-14 tSpan) or after
 *   MAX_BRACKET_ITERATIONS evaluations; the hit's time error is the final bracket width, and that
 *   resolution when a trial lands exactly on the value. Integrating the step again may end a hair
 *   away from its stored end: for a value between the two the stored time is the crossing, and its
 *   error the time the coordinate takes from the one to the other. The hit's POSITION is then one
 *   re-integration from the start to the converged time (round R: the bracket decides when, the run
 *   from the start decides where, as for a time target). Both directions are searched and the hits
 *   are sorted by t.
 *   A target exactly at the end of the span, or on the border, is no sign change. The end of a
 *   direction is a hit when the coordinate is on the value within the same time resolution (then
 *   the hit's time error), the gap being measured in TIME by the coordinate's own rate: a solution
 *   that only approaches the value stays far from it in time, however small the gap. The student's
 *   t on a first-order picture is the coordinate x with x' = 1, stored as a sum over the steps:
 *   it may end at 19.999999999999996 for 20, so it is read off the elapsed time as well.
 *
 *   The coordinate can also pass the value and come back WITHIN one step: a ball thrown up is a
 *   polynomial in t, followed in steps of a quarter of the span, and from the stored points alone it
 *   never was at half its height. So the turning points of the coordinate inside a step
 *   (lib/core/turning-points: where its rate changes sign) are states like the stored ones, integrated
 *   from the step's start, and a turning point beyond the value makes two brackets out of none. At a
 *   turning point the solution may just touch the value, and then the numerical one passes it twice or
 *   not at all, whichever its error decides. That error is MEASURED there, by a run from the start with
 *   tolerances REFINEMENT times smaller: the coordinate turns ON the value when the finer run is within
 *   the gap between the two runs (plus TOLERANCE_SAFETY times the finer tolerance) of it. That is one
 *   hit, in place of the crossings next to it, if the solution is off the value on the same side before
 *   and after. Its time error is how long the coordinate stays within that distance, sqrt(2 distance /
 *   |acceleration|), plus the gap between the turning times of the two runs; a crossing that has a
 *   turning point at one end of its bracket gets the same.
 *
 *   A solution that APPROACHES the value does not reach it, but the numerical one ends up on both sides of
 *   it and exactly on it, by rounding. Two solutions never meet (uniqueness), so where coordinate = value
 *   is itself a solution, a solution from elsewhere stays on its side for good, unless the field is not
 *   Lipschitz there (lib/core/uniqueness): then it can arrive in finite time, which is one hit, and what
 *   the numerical solution does on the value afterwards is none. Under a force that dies out the limit is
 *   no solution (x'' + 3x' + 2x = 2 + 2e^(-3t) runs to x = 1). There a solution that comes within the
 *   integrator's own noise of the value and stays there until the direction ends has not been
 *   shown to pass it, and nothing is reported; one that leaves again on the other side has passed it once.
 *
 * Error estimates (estimates, not bounds: a global error of an adaptive integrator cannot be
 * bounded from local tolerances alone). The integrator accepts a step when its embedded error
 * estimate is at most sc = atol + rtol |p| per component (RMS), so one accepted step is off by
 * about sc; over N steps errors add with random signs (sqrt(N) growth) and can be amplified by an
 * unstable flow. TOLERANCE_SAFETY = 10 covers sqrt(N) up to N = 100 steps with no amplification;
 * a query through a strongly expanding region can exceed it, which is why the number is called
 * an estimate everywhere it is shown. (Where it decides something, at a turning point, the error is
 * measured instead: a swing loses about 4e-7 of its amplitude per half turn, always in the same direction.)
 * A coordinate hit adds |dp/dt| x (time error): the position moves that far while the crossing time is
 * uncertain.
 *
 * The note is ALWAYS set (a key, not a sentence; the shells word it):
 * - "ok": at least one hit and nothing else to say;
 * - "target_is_start": the only hit is the start point itself (t* = t0, or the start already has
 *   the coordinate value);
 * - "not_reached_in_span": kind "x" / "y" with no crossing in either direction; `forward` and
 *   `backward` say how far each direction got and why it stopped;
 * - "stopped_before_target": kind "time" with t* outside the integrated reach (see above);
 * - "possibly_more_beyond_span": a direction that COMPLETED its span produced 3 or more crossings
 *   (periodic-looking): later crossings may exist beyond the span.
 */
import { ROUNDING_FLOOR_FACTOR } from "./equilibria";
import { integrateAdaptive, type IntegrationStatus, type Trajectory } from "./integrate";
import { mentionsSymbol, MODE_VARIABLES, type CompiledSystem } from "./parse";
import { dwellTime, largestMove, rateOverStep, turningShift, turningTimes, type StepRate } from "./turning-points";
import type { Box, Vec2 } from "./types";
import { LIPSCHITZ_FIRST_FRACTION, lipschitzProbe } from "./uniqueness";

export type QueryKind = "time" | "x" | "y";
export type QueryTarget = { kind: QueryKind; value: number };

export type QueryHit = {
  /** Absolute time of the hit. */
  t: number;
  x: number;
  y: number;
  /** Estimates (see the header): the final time bracket, and the position uncertainty at the hit. */
  error: { t: number; position: number };
  /**
   * |F| at the hit: the speed of the reduced system (for a first-order equation |(1, g)|). The
   * shells divide the position uncertainty by it to get the time uncertainty a student can trust
   * (see timeUncertainty): the Brent bracket `error.t` alone (~1e-11) would print a crossing time to
   * 12 decimals while the position is only known to ~1e-5.
   */
  speed: number;
};

/**
 * The time uncertainty to DISPLAY for a hit: a prescribed time (error.t === 0, a time target or
 * a stored point exactly on the target) has none; a solved crossing time is uncertain by at least
 * the position uncertainty divided by the speed (a point known to ±δ along a curve traversed at
 * speed v fixes its time only to ±δ / v), so max(error.t, error.position / speed). A hit whose
 * speed is 0 or not finite keeps error.t (the quotient says nothing there).
 */
export function timeUncertainty(hit: Pick<QueryHit, "error" | "speed">): number {
  if (hit.error.t === 0) return 0;
  const speed = hit.speed;
  if (!(speed > 0) || !Number.isFinite(speed)) return hit.error.t;
  return Math.max(hit.error.t, hit.error.position / speed);
}

export type QueryNote = "ok" | "not_reached_in_span" | "stopped_before_target" | "possibly_more_beyond_span" | "target_is_start";

/** Where one direction of the base integration ended, plus its polyline for drawing. */
export type QueryLeg = {
  status: IntegrationStatus;
  /** Absolute time reached. */
  tEnd: number;
  end: Vec2;
  steps: number;
  points: Vec2[];
  times: number[];
};

export type QueryOptions = {
  /** Time span integrated in EACH direction from the start. */
  tSpan: number;
  /** The integration stops when the solution leaves this box (status left_box). */
  stopBox: Box;
  /** Start time. Default 0. */
  t0?: number;
  checkpoint?: () => void;
  /** Integrator tolerances (defaults of integrateAdaptive: 1e-6 and 1e-9). */
  rtol?: number;
  atol?: number;
};

export type QueryResult = {
  hits: QueryHit[];
  forward: QueryLeg;
  backward: QueryLeg;
  reached: boolean;
  note: QueryNote;
};

/** Factor on the integrator's tolerance scale atol + rtol |p| in the position error estimate (header). */
export const TOLERANCE_SAFETY = 10;
/** Most re-integrations per bracket. */
export const MAX_BRACKET_ITERATIONS = 60;
/** Crossings in one completed direction from which later crossings beyond the span are expected. */
export const PERIODIC_HITS = 3;
/** The finer run that measures the error at a turning point has tolerances this many times smaller. */
export const REFINEMENT = 100;
/** The two runs must agree on the coordinate to this fraction of its size for a turning point to count as being on the value. */
const WELL_KNOWN = 1e-3;
/** A solution within the tolerance of the value for more stored points than this, on one side, rests there: a step never exceeds the local time constant. */
export const TURN_STEPS = 4;
/** A distance of at most this fraction of the size of what it is the difference of is noise: 1e-4 of the integrator's relative tolerance. */
const STANDSTILL = 1e-10;
/** A solution rests on the value only if it has been at least this many times as far from it as it is now. */
const APPROACH = 1000;
/** Initial step of the adaptive integrator (the shells' value). */
const INITIAL_STEP = 0.05;
const EPS = Number.EPSILON;

type Resolved = { tSpan: number; stopBox: Box; t0: number; checkpoint?: () => void; rtol: number; atol: number };

function resolve(opts: QueryOptions): Resolved {
  if (!(Number.isFinite(opts.tSpan) && opts.tSpan > 0)) throw new RangeError("tSpan must be a positive finite number.");
  const t0 = opts.t0 ?? 0;
  if (!Number.isFinite(t0)) throw new RangeError("t0 must be a finite number.");
  return { tSpan: opts.tSpan, stopBox: opts.stopBox, t0, checkpoint: opts.checkpoint, rtol: opts.rtol ?? 1e-6, atol: opts.atol ?? 1e-9 };
}

function legOf(tr: Trajectory): QueryLeg {
  const n = tr.points.length;
  return { status: tr.status, tEnd: tr.times[n - 1], end: tr.points[n - 1], steps: tr.steps, points: tr.points, times: tr.times };
}

/** A state of the numerical solution and its time. */
type State = { t: number; p: Vec2 };
const stateOf = (tr: Trajectory, i: number): State => ({ t: tr.times[i], p: tr.points[i] });

/** One direction of the solution, for the whole span, under the query's stop rules. */
function follow(sys: CompiledSystem, start: Vec2, direction: 1 | -1, o: Resolved): Trajectory {
  return integrateAdaptive(sys, start, o.tSpan, { direction, box: o.stopBox, t0: o.t0, h: INITIAL_STEP, rtol: o.rtol, atol: o.atol, checkpoint: o.checkpoint });
}

/**
 * The solution at time `t`, integrated again from a state it passed through; null when that fails. No
 * stop rule applies here: how far the solution goes was decided by `follow`, and the equilibrium rule
 * measures a standstill against the run's own span, so that over a fraction of a step a solution still
 * on its way counted as having arrived (x'' + 0.3x' + x = 0 "stood still" 0.4 before a zero of x).
 */
function revisit(sys: CompiledSystem, from: State, t: number, direction: 1 | -1, o: Resolved): Vec2 | null {
  const span = Math.abs(t - from.t);
  if (span === 0) return from.p;
  const tr = integrateAdaptive(sys, from.p, span, {
    direction,
    equilibriumTol: 0,
    maxPosition: Number.MAX_VALUE,
    t0: from.t,
    h: INITIAL_STEP,
    rtol: o.rtol,
    atol: o.atol,
    checkpoint: o.checkpoint,
  });
  return tr.status === "completed" ? tr.points[tr.points.length - 1] : null;
}

/** How finely a time near the given ones is resolved: where the bracket search stops, and how well the end of a direction is known. */
function timeResolution(o: Resolved, ...times: number[]): number {
  return Math.max(1e-12 * Math.max(...times.map(Math.abs)), 1e-14 * o.tSpan);
}

/** TOLERANCE_SAFETY x the integrator's tolerance scale at a point (header). */
function positionTolerance(p: Vec2, o: Resolved): number {
  return TOLERANCE_SAFETY * (o.atol + o.rtol * Math.hypot(p.x, p.y));
}

/** |F| at (p, t); 0 where the field is not finite. */
function speedAt(sys: CompiledSystem, t: number, p: Vec2): number {
  const v = sys.eval(p, t);
  return Number.isFinite(v.x) && Number.isFinite(v.y) ? Math.hypot(v.x, v.y) : 0;
}

function hitAt(sys: CompiledSystem, t: number, p: Vec2, tError: number, o: Resolved): QueryHit {
  const speed = speedAt(sys, t, p);
  return { t, x: p.x, y: p.y, error: { t: tError, position: positionTolerance(p, o) + speed * tError }, speed };
}

/**
 * Where a coordinate passes `value` between the accepted state `left` and a later one (header: Brent in
 * time, every evaluation a re-integration from `left`), with the width of the final bracket and whether
 * the search ran at all.
 */
function crossing(sys: CompiledSystem, left: State, right: State, direction: 1 | -1, coord: (p: Vec2) => number, value: number, o: Resolved): State & { bracket: number; searched: boolean } {
  const { t: tLeft, p: pLeft } = left;
  const tRight = right.t;
  const tol = timeResolution(o, tLeft, tRight);
  // phi(tau): the coordinate difference of the re-integrated solution at tau, with the point; null
  // when the re-integration did not reach tau (it should: the base run passed through here).
  const phi = (tau: number): { f: number; p: Vec2 } | null => {
    const p = revisit(sys, left, tau, direction, o);
    return p && { f: coord(p) - value, p };
  };
  let a = tLeft, fa = coord(pLeft) - value, pa = pLeft;
  const end = phi(tRight);
  if (end === null || (end.f < 0) === (fa < 0) || end.f === 0) {
    // Re-integrating to the stored right time did not bracket the crossing (or landed on it): the
    // stored right point is the crossing within one step's discrepancy. The time error is the time the
    // coordinate takes, at its own rate, over the gap between the two states; at most the whole step.
    const gap = end ? Math.abs(coord(right.p) - coord(end.p)) / Math.abs(coord(sys.eval(right.p, tRight))) : Infinity;
    const step = Math.abs(tRight - tLeft);
    return { t: tRight, p: end?.p ?? right.p, bracket: gap < step ? Math.max(gap, Math.min(step, tol)) : step, searched: false };
  }
  let b = tRight, fb = end.f, pb = end.p;
  let c = a, fc = fa, pc = pa;
  let d = b - a, e = d;
  for (let iter = 0; iter < MAX_BRACKET_ITERATIONS; iter++) {
    if ((fb > 0 && fc > 0) || (fb < 0 && fc < 0)) {
      c = a; fc = fa; pc = pa; e = d = b - a;
    }
    if (Math.abs(fc) < Math.abs(fb)) {
      a = b; b = c; c = a; fa = fb; fb = fc; fc = fa; pa = pb; pb = pc; pc = pa;
    }
    const tol1 = 2 * EPS * Math.abs(b) + 0.5 * tol;
    const xm = 0.5 * (c - b);
    if (Math.abs(xm) <= tol1 || fb === 0) break;
    if (Math.abs(e) >= tol1 && Math.abs(fa) > Math.abs(fb)) {
      const s = fb / fa;
      let p: number, q: number;
      if (a === c) {
        p = 2 * xm * s;
        q = 1 - s;
      } else {
        const qq = fa / fc, r = fb / fc;
        p = s * (2 * xm * qq * (qq - r) - (b - a) * (r - 1));
        q = (qq - 1) * (r - 1) * (s - 1);
      }
      if (p > 0) q = -q;
      p = Math.abs(p);
      const min1 = 3 * xm * q - Math.abs(tol1 * q);
      const min2 = Math.abs(e * q);
      if (2 * p < Math.min(min1, min2)) {
        e = d; d = p / q;
      } else {
        d = xm; e = d;
      }
    } else {
      d = xm; e = d;
    }
    a = b; fa = fb; pa = pb;
    b += Math.abs(d) > tol1 ? d : xm >= 0 ? tol1 : -tol1;
    const next = phi(b);
    if (next === null) {
      // The re-integration failed at this trial time: keep the best point so far, its bracket as the error.
      b = a; fb = fa; pb = pa;
      break;
    }
    fb = next.f; pb = next.p;
  }
  // A trial exactly on the value ends the search at once, with whatever bracket is left (up to the whole
  // step): the crossing is known to the search's own resolution then, not to that bracket.
  return { t: b, p: pb, bracket: fb === 0 ? Math.min(Math.abs(c - b), tol) : Math.abs(c - b), searched: true };
}

/**
 * A direction that left the stop box, ending where the SOLUTION meets the border (header): the step that
 * went out runs from the last state inside to the integrator's accepted state outside, and the exit is
 * the first crossing of a border it passed, solved like every other crossing. When the step cannot be
 * followed up to the border, the direction ends at its last state inside.
 */
function withSolvedExit(sys: CompiledSystem, tr: Trajectory, direction: 1 | -1, o: Resolved): Trajectory {
  const { outside, ...rest } = tr;
  if (!outside) return tr;
  const endingInside = { ...rest, points: tr.points.slice(0, -1), times: tr.times.slice(0, -1) };
  const inside = stateOf(endingInside, endingInside.times.length - 1);
  let exit: State | undefined;
  for (const axis of ["x", "y"] as const) {
    const { min, max } = o.stopBox[axis];
    if (outside.point[axis] >= min && outside.point[axis] <= max) continue;
    const border = outside.point[axis] < min ? min : max;
    const { t, p } = crossing(sys, inside, { t: outside.time, p: outside.point }, direction, (q) => q[axis], border, o);
    const { error } = hitAt(sys, t, p, timeResolution(o, inside.t, t), o);
    if (t === inside.t || Math.abs(p[axis] - border) > error.position) return endingInside;
    if (!exit || direction * (t - exit.t) < 0) exit = { t, p: { ...p, [axis]: border } };
  }
  return exit ? { ...tr, points: [...endingInside.points, exit.p], times: [...endingInside.times, exit.t] } : endingInside;
}

/**
 * The end of the span and the exit from the box are times the query knows, to its resolution; where the
 * field, the solution or the step budget gave out is not one.
 */
const hasKnownEnd = (tr: Trajectory): boolean => tr.status === "completed" || tr.status === "left_box";

/** Whether the equation of one coordinate mentions one of these variables. */
function mentions({ spec: { f, g, params, variables = "xy" } }: CompiledSystem, kind: "x" | "y", names: readonly string[]): boolean {
  return names.some((name) => mentionsSymbol(kind === "x" ? f : g, name, params, { variables }));
}

/** Whether the coordinate runs at a constant rate: its equation mentions no variable (the t axis of dy/dt = g(t, y) is the kernel's x, with x' = 1). */
const isClock = (sys: CompiledSystem, kind: "x" | "y"): boolean => !mentions(sys, kind, MODE_VARIABLES[sys.spec.variables ?? "xy"]);

/**
 * The time resolution within which a direction ENDS on coordinate = value (header), or null when it does
 * not. The gap is measured in time, by the coordinate's own rate. A clock is also read off the elapsed
 * time, free of the rounding that every step adds to the stored value.
 */
function endsOnTarget(sys: CompiledSystem, tr: Trajectory, kind: "x" | "y", value: number, o: Resolved): number | null {
  const last = tr.times.length - 1;
  if (last === 0 || !hasKnownEnd(tr)) return null;
  const tStart = tr.times[0], tEnd = tr.times[last];
  const rate = sys.eval(tr.points[last], tEnd)[kind];
  if (!Number.isFinite(rate)) return null;
  const from = tr.points[0][kind];
  let gap = Math.abs(tr.points[last][kind] - value);
  let resolution = timeResolution(o, tStart, tEnd);
  if (rate !== 0 && isClock(sys, kind)) {
    gap = Math.min(gap, Math.abs(from + rate * (tEnd - tStart) - value));
    resolution = timeResolution(o, tStart, tEnd, from / rate, value / rate);
  }
  return Number.isFinite(resolution) && gap < Math.abs(rate) * resolution ? resolution : null;
}

/** Whether coordinate = value is a constant solution over one step: its rate on that line is 0 at both ends and between them, to the rounding of the expression and of the value itself. */
function isConstant(sys: CompiledSystem, from: State, to: State, kind: "x" | "y", value: number): boolean {
  const between: State = { t: (from.t + to.t) / 2, p: { x: (from.p.x + to.p.x) / 2, y: (from.p.y + to.p.y) / 2 } };
  return [from, between, to].every(({ t, p }) => {
    const rate = (at: number) => sys.eval({ ...p, [kind]: at }, t)[kind];
    const ofExpression = sys.roundingBound?.({ ...p, [kind]: value }, t)[kind === "x" ? 0 : 1].error ?? 0;
    // The neighbouring doubles of the value, where the field is defined (sqrt(1 - y^2) ends at y = 1).
    const ofValue = Math.max(0, ...[1 + EPS, 1 - EPS].map((f) => Math.abs(rate(value * f) - rate(value))).filter(Number.isFinite));
    return Math.abs(rate(value)) <= ROUNDING_FLOOR_FACTOR * (ofExpression + ofValue);
  });
}

/**
 * Whether a solution on one side of the constant solution coordinate = value can reach it: two solutions
 * meet only where uniqueness fails (lib/core/uniqueness). The probe starts as far from the value as the
 * solution has been (`far`), so that it meets no other constant solution on the way.
 */
function canReach(sys: CompiledSystem, { t, p }: State, kind: "x" | "y", value: number, side: number, far: number, o: Resolved): boolean {
  const rate = (at: number) => sys.eval({ ...p, [kind]: at }, t)[kind];
  const own = rate(value);
  const { above, below } = lipschitzProbe((d) => rate(value + d) - own, far / LIPSCHITZ_FIRST_FRACTION, {
    center: value,
    magnitude: (d) => Math.abs(rate(value + d)) + Math.abs(own),
    checkpoint: o.checkpoint,
  }).sides;
  const { verdict } = side > 0 ? above : below;
  return verdict === "unbounded" || verdict === "borderline";
}

/** The sides of the value the stored points of a direction are on, and where the solution rests on it (`sidesOf`). */
type Sides = { side: number[]; rests: (i: number) => boolean };

/**
 * The side of the value each stored point is on: the sign of coordinate - value, except where that sign is
 * noise (header). There it stays the side the solution came from until the solution is clear of the value
 * again. NaN: on the value since an earlier point, so that nothing new is reached.
 *
 * `rests`: on the value as far as the integrator can tell. The solution has come within the absolute
 * tolerance of it (times TOLERANCE_SAFETY) from at least APPROACH times as far, or within STANDSTILL of the
 * size of the coordinate and of what the terms of the rates add up to over a step. Only where the
 * equations mention t: without it a solution rests on constant solutions alone, and `isConstant` finds those.
 */
function sidesOf(sys: CompiledSystem, tr: Trajectory, kind: "x" | "y", value: number, o: Resolved): Sides {
  const { points, times } = tr;
  const last = points.length - 1;
  const distance = points.map((p) => Math.abs(p[kind] - value));
  const far: number[] = [];
  distance.forEach((d, i) => far.push(Math.max(d, far[i - 1] ?? 0)));
  const forced = mentions(sys, "x", ["t"]) || mentions(sys, "y", ["t"]);
  const rests = (i: number): boolean => {
    if (!forced) return false;
    const step = Math.max(Math.abs(times[i] - times[Math.max(i - 1, 0)]), Math.abs(times[i] - times[Math.min(i + 1, last)]));
    const [f, g] = sys.roundingBound?.(points[i], times[i]) ?? [];
    const terms = ((f?.error ?? 0) + (g?.error ?? 0)) / EPS;
    return distance[i] <= Math.min(TOLERANCE_SAFETY * o.atol, far[i] / APPROACH) + STANDSTILL * (Math.abs(points[i][kind]) + step * terms);
  };

  const side = points.map((p) => Math.sign(p[kind] - value));
  let stays = false;
  for (let i = 0; i < last; i++) {
    const from = side[i];
    if (side[i + 1] === from && from !== 0 && !stays) continue;
    if (isConstant(sys, stateOf(tr, i), stateOf(tr, i + 1), kind, value)) {
      if (from === 0 || stays) side[i + 1] = NaN;
      else if (!canReach(sys, stateOf(tr, i), kind, value, from, far[i], o)) side[i + 1] = from;
      stays = side[i + 1] !== from;
      continue;
    }
    stays = false;
    let end = i;
    while (end < last && rests(end + 1) && (end > i || rests(i))) end++;
    if (end === i) continue;
    // At rest from i to `end`. A solution that leaves on the other side has passed the value once: where
    // the sign changed for the last time.
    const passes = end < last && from * side[end + 1] < 0;
    let until = end;
    while (passes && side[until] === side[end + 1]) until--;
    side.fill(from === 0 ? NaN : from, i + 1, passes ? until : end + 1);
    i = end - 1;
  }
  return { side, rests };
}

/** A state whose side of the value is known (`sidesOf`): a stored point, or a turning point of the coordinate inside a step. */
type Node = State & { side: number; turn?: Turn };
/**
 * At a turning point: the coordinate's rate over the step, how well the coordinate and the time are known
 * there (measured with the finer run; the usual estimate when that run gave out), and the state when it
 * turns ON the value.
 */
type Turn = { rate: StepRate; tolerance: number; shift: number; on?: Vec2 };
/** The time error of a hit at or beside a turning point: how far in time the turn itself may be off, and how long the coordinate takes over `distance` there. */
const timeErrorAt = ({ rate, shift }: Turn, t: number, distance: number): number => shift + dwellTime(rate, t, distance);

/**
 * The stored points of a direction with the turning points that matter between them (header): those on the
 * value, and those on the other side of it than the stored points around them.
 */
function nodesOf(sys: CompiledSystem, tr: Trajectory, { side, rests }: Sides, direction: 1 | -1, kind: "x" | "y", value: number, o: Resolved): Node[] {
  const last = side.length - 1;
  const nodes = tr.points.map((p, i): Node => ({ t: tr.times[i], p, side: side[i] }));
  if (isClock(sys, kind)) return nodes;
  const finer: Resolved = { ...o, rtol: o.rtol / REFINEMENT, atol: o.atol / REFINEMENT };
  let fine: State | null = stateOf(tr, 0);
  let size = 0;
  return nodes.flatMap((from, i) => {
    size = Math.max(size, Math.abs(from.p[kind]));
    if (i === last || Number.isNaN(from.side)) return [from];
    const to = nodes[i + 1];
    const rate = rateOverStep(sys, from, to, kind);
    const move = rate ? largestMove(rate) : 0;
    const nearest = Math.min(Math.abs(from.p[kind] - value), Math.abs(to.p[kind] - value));
    if (!rate || move <= STANDSTILL * size || nearest > move + 2 * WELL_KNOWN * size) return [from];
    if (rests(i) && rests(i + 1)) return [from];
    const turns: Node[] = [];
    for (const t of turningTimes(rate, i + 1 === last && hasKnownEnd(tr) ? timeResolution(o, from.t, to.t) : 0)) {
      o.checkpoint?.();
      const p = revisit(sys, from, t, direction, o);
      if (!p) continue;
      const q = fine && revisit(sys, fine, t, direction, finer);
      fine = q && { t, p: q };
      const best = q ?? p;
      const largest = Math.max(size, Math.abs(p[kind]));
      const tolerance = q ? Math.abs(p[kind] - q[kind]) + TOLERANCE_SAFETY * (finer.atol + finer.rtol * largest) : positionTolerance(p, o);
      const on = tolerance <= WELL_KNOWN * largest && Math.abs(best[kind] - value) <= tolerance ? best : undefined;
      turns.push({ t, p, side: Math.sign(p[kind] - value), turn: { rate, tolerance, shift: turningShift(rate, t, sys.eval(best, t)[kind]), on } });
    }
    while (turns.length > 0 && !turns[0].turn?.on && turns[0].side === from.side) turns.shift();
    while (turns.length > 0 && !turns[turns.length - 1].turn?.on && turns[turns.length - 1].side === to.side) turns.pop();
    return [from, ...turns];
  });
}

/** Every place where one direction has coordinate = value; the start point only when `includeStart`. */
function coordinateHits(sys: CompiledSystem, tr: Trajectory, direction: 1 | -1, kind: "x" | "y", value: number, o: Resolved, includeStart: boolean): QueryHit[] {
  const start = stateOf(tr, 0);
  const sides = sidesOf(sys, tr, kind, value, o);
  const { side } = sides;
  const last = side.length - 1;
  // A direction that rests on the value at its end (a side that is not the sign) does not arrive there.
  const resting = tr.points[last][kind] === value && side[last] !== 0;
  const atEnd = resting ? null : endsOnTarget(sys, tr, kind, value, o);
  if (atEnd !== null) side[last] = 0;
  const nodes = nodesOf(sys, tr, sides, direction, kind, value, o);
  const end = nodes[nodes.length - 1];
  const hits: QueryHit[] = [];

  // The nearest node beside node k that is off the value by more than the tolerance; -1: there is none
  // within TURN_STEPS stored points (the solution does not turn around here, it rests), or none at all.
  const beside = (k: number, step: 1 | -1, tolerance: number): number => {
    let stored = 0;
    for (let j = k + step; j >= 0 && j < nodes.length && stored <= TURN_STEPS; j += step) {
      if (!nodes[j].turn?.on && Math.abs(nodes[j].p[kind] - value) > tolerance) return j;
      if (!nodes[j].turn) stored++;
    }
    return -1;
  };

  // Turning points on the value: one hit each, in place of whatever the rounding made of the points
  // between the two sides; `kept` is what is left to look for crossings in.
  const kept: Node[] = [];
  for (let k = 0; k < nodes.length; k++) {
    const { t, turn } = nodes[k];
    if (!turn?.on) {
      kept.push(nodes[k]);
      continue;
    }
    const before = beside(k, -1, turn.tolerance), after = beside(k, 1, turn.tolerance);
    const atKnownEnd = after < 0 && t === end.t && hasKnownEnd(tr);
    const left = before < 0 ? -1 : kept.lastIndexOf(nodes[before]);
    if (left < 0 || !(atKnownEnd || (after >= 0 && nodes[after].side === nodes[before].side))) continue;
    kept.length = left + 1;
    hits.push(hitAt(sys, t, turn.on, timeErrorAt(turn, t, turn.tolerance), o));
    k = (atKnownEnd ? nodes.length : after) - 1;
  }

  kept.forEach((node, k) => {
    if (node.side === 0 && (node.t !== start.t || includeStart)) hits.push(hitAt(sys, node.t, node.p, node === end ? atEnd ?? 0 : 0, o));
    const next = kept[k + 1];
    if (!next || !(node.side * next.side < 0)) return;
    o.checkpoint?.();
    const { t, p, bracket, searched } = crossing(sys, node, next, direction, (q) => q[kind], value, o);
    // Round R: the REPORTED position is one re-integration from the trajectory's own start to the
    // converged time (the same run a time target gets), not the state reached from the bracket's left
    // point: the bracket search only decides WHEN.
    const at = (searched && revisit(sys, start, t, direction, o)) || p;
    const turn = node.turn ?? next.turn;
    hits.push(hitAt(sys, t, at, turn ? bracket + timeErrorAt(turn, t, turn.tolerance + positionTolerance(at, o)) : bracket, o));
  });
  return hits;
}

/** See the header. */
export function querySolution(sys: CompiledSystem, start: Vec2, target: QueryTarget, opts: QueryOptions): QueryResult {
  if (!Number.isFinite(target.value)) throw new RangeError("target.value must be a finite number.");
  if (target.kind !== "time" && target.kind !== "x" && target.kind !== "y") throw new RangeError("target.kind must be time, x or y.");
  const o = resolve(opts);
  const fwd = withSolvedExit(sys, follow(sys, start, 1, o), 1, o);
  const bwd = withSolvedExit(sys, follow(sys, start, -1, o), -1, o);
  const forward = legOf(fwd), backward = legOf(bwd);
  const result = (hits: QueryHit[], note: QueryNote): QueryResult => ({ hits, forward, backward, reached: hits.length > 0, note });

  if (target.kind === "time") {
    const tStar = target.value;
    if (tStar === o.t0) return result([hitAt(sys, o.t0, start, 0, o)], "target_is_start");
    const direction: 1 | -1 = tStar > o.t0 ? 1 : -1;
    const tr = direction === 1 ? fwd : bwd;
    const tEnd = tr.times[tr.times.length - 1];
    if (direction * (tStar - tEnd) > (hasKnownEnd(tr) ? timeResolution(o, o.t0, tEnd) : 0)) return result([], "stopped_before_target");
    const end = revisit(sys, stateOf(tr, 0), tStar, direction, o);
    if (end === null) return result([], "stopped_before_target");
    return result([{ t: tStar, x: end.x, y: end.y, error: { t: 0, position: positionTolerance(end, o) }, speed: speedAt(sys, tStar, end) }], "ok");
  }

  const fHits = coordinateHits(sys, fwd, 1, target.kind, target.value, o, true);
  const bHits = coordinateHits(sys, bwd, -1, target.kind, target.value, o, false);
  const hits = [...fHits, ...bHits].sort((u, v) => u.t - v.t);
  if (hits.length === 0) return result(hits, "not_reached_in_span");
  if (hits.length === 1 && hits[0].t === o.t0 && hits[0].error.t === 0 && hits[0].x === start.x && hits[0].y === start.y) return result(hits, "target_is_start");
  const periodic = (leg: QueryLeg, n: number) => leg.status === "completed" && n >= PERIODIC_HITS;
  if (periodic(forward, fHits.length) || periodic(backward, bHits.length)) return result(hits, "possibly_more_beyond_span");
  return result(hits, "ok");
}
