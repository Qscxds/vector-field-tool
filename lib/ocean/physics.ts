/**
 * Round 14 (AC), trimmed in round 16 (AE) to the motion after the wind stops: the slab ocean
 *
 *   u' =  f v - k u
 *   v' = -f u - k v
 *
 * u (east) and v (north) are the upper ocean's velocity in m/s, t is in HOURS, so f, k are in 1/h.
 * Positions are in km (1 m/s = 3.6 km/h).
 *
 * With w = u + i v the system is ONE complex equation, w' = -(k + i f) w, which is what every
 * function here uses: the eigenvalues of A = [[-k, f], [-f, -k]] are -k + i f (eigenvector (1, i))
 * and -k - i f (eigenvector (1, -i)), and the solution is w0 e^{-(k + i f) t}. Everything here is
 * closed form; nothing depends on a tolerance.
 */

/** The Earth's sidereal rotation rate, rad/s. */
export const OMEGA_PER_SECOND = 7.2921159e-5;
/** The same in rad/h, the time unit of the simulator. */
export const OMEGA = OMEGA_PER_SECOND * 3600;
/** 1 m/s is 3.6 km/h: velocities are m/s, positions km, time hours. */
export const KMH_PER_MS = 3.6;

export type C = { re: number; im: number };
export type FlowParams = { k: number; f: number };

export const ZERO: C = { re: 0, im: 0 };

export function cAdd(a: C, b: C): C {
  return { re: a.re + b.re, im: a.im + b.im };
}
export function cSub(a: C, b: C): C {
  return { re: a.re - b.re, im: a.im - b.im };
}
export function cMul(a: C, b: C): C {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}
export function cScale(a: C, s: number): C {
  return { re: a.re * s, im: a.im * s };
}
export function cDiv(a: C, b: C): C {
  const d = b.re * b.re + b.im * b.im;
  return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
}
export function cAbs(a: C): number {
  return Math.hypot(a.re, a.im);
}
/** e^{-z}. */
export function cExpNeg(z: C): C {
  const m = Math.exp(-z.re);
  return { re: m * Math.cos(z.im), im: -m * Math.sin(z.im) };
}

/** f = 2 Ω sin φ in 1/h; exactly 0 on the equator (sin of a rounded π/180 · 0 is 0 anyway). */
export function coriolis(latDeg: number): number {
  if (latDeg === 0) return 0;
  return 2 * OMEGA * Math.sin((latDeg * Math.PI) / 180);
}

/** The inertial period 2π / |f| in hours; null on the equator (no inertial rotation). */
export function inertialPeriod(f: number): number | null {
  return f === 0 ? null : (2 * Math.PI) / Math.abs(f);
}

/** The eigenvalues of A = [[-k, f], [-f, -k]]: first -k + i f (eigenvector (1, i)), then -k - i f (eigenvector (1, -i)). */
export function eigenvalues(p: FlowParams): [C, C] {
  return [
    { re: -p.k, im: p.f },
    { re: -p.k, im: -p.f },
  ];
}

export type FlowKind = "spiralSink" | "spiralSource" | "center" | "starSink" | "starSource" | "frozen";
export type Rotation = "clockwise" | "counterclockwise" | "none";

export type FlowClass = {
  kind: FlowKind;
  /** The sense in which the velocity (and an inertial circle) turns: e^{-i f t} turns clockwise for f > 0. */
  rotation: Rotation;
  /** 2π / |f| hours, null when f = 0. */
  period: number | null;
  /** ln 2 / k: the speed halves every this many hours (k > 0 only). */
  halfLife: number | null;
};

/**
 * The phase portrait of a LINEAR system with exactly known entries: no linearization and no
 * tolerance is involved, so k = 0 with f != 0 IS a center (closed circles), unlike a numerically
 * classified Jacobian of a nonlinear system.
 */
export function classifyFlow(p: FlowParams): FlowClass {
  const kind: FlowKind =
    p.f !== 0
      ? p.k > 0
        ? "spiralSink"
        : p.k < 0
          ? "spiralSource"
          : "center"
      : p.k > 0
        ? "starSink"
        : p.k < 0
          ? "starSource"
          : "frozen";
  const rotation: Rotation = p.f > 0 ? "clockwise" : p.f < 0 ? "counterclockwise" : "none";
  return { kind, rotation, period: inertialPeriod(p.f), halfLife: p.k > 0 ? Math.LN2 / p.k : null };
}

/** e^{-(k + i f) t}: the factor every homogeneous solution is multiplied by in time t. */
export function decayFactor(p: FlowParams, t: number): C {
  const m = Math.exp(-p.k * t);
  return { re: m * Math.cos(p.f * t), im: -m * Math.sin(p.f * t) };
}

const SERIES_RADIUS = 0.1;
const SERIES_TERMS = 14;

/** φ1(z) = (1 - e^{-z}) / z, by its series near 0 (no cancellation), = Σ (-z)^n / (n + 1)!. */
export function phi1(z: C): C {
  if (Math.hypot(z.re, z.im) < SERIES_RADIUS) {
    let term: C = { re: 1, im: 0 };
    let sum: C = { re: 1, im: 0 };
    for (let n = 1; n < SERIES_TERMS; n++) {
      term = cScale(cMul(term, z), -1 / (n + 1));
      sum = cAdd(sum, term);
    }
    return sum;
  }
  return cDiv(cSub({ re: 1, im: 0 }, cExpNeg(z)), z);
}

/** The velocity w0 e^{-(k + i f) t}. */
export function freeVelocity(w0: C, p: FlowParams, t: number): C {
  return cMul(w0, decayFactor(p, t));
}

/** The displacement in km after time t of the motion from w0: 3.6 ∫0^t w0 e^{-λ s} ds = 3.6 t w0 φ1(λ t). */
export function freeDisplacement(w0: C, p: FlowParams, t: number): C {
  return cScale(cMul(w0, phi1({ re: p.k * t, im: p.f * t })), KMH_PER_MS * t);
}

/** How many inertial turns the velocity has made after t hours: |f| t / 2π. */
export function turnsAfter(f: number, t: number): number {
  return (Math.abs(f) * t) / (2 * Math.PI);
}
