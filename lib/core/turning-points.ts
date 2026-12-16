/**
 * Where a coordinate of the solution turns around INSIDE one accepted step of integrateAdaptive.
 *
 * The stored points say nothing about what happens between them, and a step can be long: where the
 * solution is close to a polynomial the controller takes steps of a quarter of the span. A ball that
 * rises past a height and falls back below it within one step looks, from the stored points, as if it
 * had never been there.
 *
 * An accepted Dormand-Prince step follows the solution to the step's tolerance because over that step
 * the solution is a polynomial of degree 5 to about that tolerance. The coordinate's RATE is then one of
 * degree 4, and five values fix it: at both ends of the step, its middle and its quarter points, where
 * the state is read off the cubic through both ends with the field's own slopes there. For an
 * equation whose right-hand side depends on t alone the five rates are exact. The turning points are
 * the places where that polynomial changes sign: none is missed by looking only at the two ends, where
 * the rate has the same sign when the coordinate turns twice ((t - 2)(t - 3) over [1.5, 6.5]).
 *
 * The polynomial only says WHERE to look and how long the coordinate lingers there. Every state a caller
 * decides on or reports is integrated (lib/core/query.ts).
 */
import type { CompiledSystem } from "./parse";
import type { Vec2 } from "./types";

type State = { t: number; p: Vec2 };

/** The rate of one coordinate over a step: sum of c[k] z^k at t = middle + half z, from z = -1 (where the step starts) to z = 1. */
export type StepRate = { middle: number; half: number; c: readonly number[] };

const evaluate = (c: readonly number[], z: number): number => c.reduceRight((sum, a) => sum * z + a, 0);
const derivative = (c: readonly number[]): number[] => c.slice(1).map((a, k) => a * (k + 1));

/** The coordinate's rate over the step between two states; null where the field is not defined at one of the five places. */
export function rateOverStep(sys: CompiledSystem, from: State, to: State, kind: "x" | "y"): StepRate | null {
  const dt = to.t - from.t;
  const f0 = sys.eval(from.p, from.t), f1 = sys.eval(to.p, to.t);
  const inside = (u: number): number => {
    const on = (axis: "x" | "y") =>
      (1 + 2 * u) * (1 - u) ** 2 * from.p[axis] + u ** 2 * (3 - 2 * u) * to.p[axis] + dt * (u * (1 - u) ** 2 * f0[axis] - u ** 2 * (1 - u) * f1[axis]);
    return sys.eval({ x: on("x"), y: on("y") }, from.t + u * dt)[kind];
  };
  const first = f0[kind], last = f1[kind], middle = inside(0.5), early = inside(0.25), late = inside(0.75);
  if (![first, early, middle, late, last].every(Number.isFinite)) return null;
  // The even and the odd part of the quartic through z = -1, -1/2, 0, 1/2, 1.
  const even = [(early + late) / 2 - middle, (first + last) / 2 - middle];
  const odd = [(late - early) / 2, (last - first) / 2];
  return {
    middle: (from.t + to.t) / 2,
    half: dt / 2,
    c: [middle, (8 * odd[0] - odd[1]) / 3, (16 * even[0] - even[1]) / 3, (4 * odd[1] - 8 * odd[0]) / 3, (4 * even[1] - 16 * even[0]) / 3],
  };
}

/** The coordinate moves at most this far within the step (and within any part of it). */
export const largestMove = ({ half, c }: StepRate): number => 2 * Math.abs(half) * c.reduce((sum, a) => sum + Math.abs(a), 0);

/** Where a polynomial changes sign between lo and hi, in order: it is monotone between the sign changes of its derivative. */
function signChanges(c: readonly number[], lo: number, hi: number): number[] {
  if (c.length < 2) return [];
  const cuts = [lo, ...signChanges(derivative(c), lo, hi), hi];
  const found: number[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    let left = cuts[i], right = cuts[i + 1];
    const negative = evaluate(c, left) < 0;
    if (evaluate(c, right) < 0 === negative) continue;
    for (let middle = (left + right) / 2; middle > left && middle < right; middle = (left + right) / 2) {
      if (evaluate(c, middle) < 0 === negative) left = middle;
      else right = middle;
    }
    found.push(right);
  }
  return found;
}

/**
 * The times inside the step at which the coordinate turns around, in the step's own direction. One that
 * lies beyond the step's end by no more than `resolution` (a time) counts as being at the end.
 */
export function turningTimes({ middle, half, c }: StepRate, resolution = 0): number[] {
  return signChanges(c, -1, 1 + resolution / Math.abs(half)).map((z) => middle + half * Math.min(z, 1));
}

/** The shortest time in which ONE term of the Taylor series at t whose derivatives (in z) are d, d', d'', ... moves by `distance` > 0; the step's length when none of them moves. */
function timeToMove({ middle, half }: StepRate, t: number, d: readonly number[], distance: number): number {
  const z = (t - middle) / half;
  let shortest = Infinity;
  let factorial = 1;
  for (let order = 1; d.length > 0; order++, d = derivative(d)) {
    factorial *= order;
    shortest = Math.min(shortest, Math.abs(half) * ((factorial * distance) / Math.abs(evaluate(d, z))) ** (1 / order));
  }
  return Number.isFinite(shortest) ? shortest : 2 * Math.abs(half);
}

/**
 * How long the coordinate stays within `distance` of where it is at time t (a time of the step):
 * distance / rate where it passes, sqrt(2 distance / |second derivative|) where it turns, and more
 * where it lingers.
 */
export const dwellTime = (rate: StepRate, t: number, distance: number): number =>
  timeToMove(rate, t, rate.c.map((a) => a * rate.half), distance);

/** How far the turning point at time t moves when the coordinate's rate there is `off` instead of 0: |off| / |second derivative|, and more where it lingers. */
export const turningShift = (rate: StepRate, t: number, off: number): number => (off === 0 ? 0 : timeToMove(rate, t, derivative(rate.c), Math.abs(off)));
