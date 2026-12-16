/**
 * Round 17 (AF): the mathematics of the course's final slides, "Ekman's equation: how wind moves the
 * ocean". With W = u + i v (east real, north imaginary), z the height (0 at the surface, negative
 * below) and A how strongly the layers rub,
 *
 *   W_t = −i f W + (A W_z)_z                         Ekman's equation with time in it
 *   A W″ = i f W,  ρ A W′(0) = τ,  W → 0 deep         the steady wind (Theorem 1, constant A)
 *   W(z) = τ d / (ρ A (1 + i)) · e^{(1+i) z / d},  d = √(2A/f)
 *   M = ∫ W dz = τ / (i ρ f)                          Theorem 2, for ANY friction profile A(z)
 *   W_t = −i f W + A W_zz,  W_z(0) = 0,  W(−H) = 0    the wind has stopped (a layer of depth H)
 *   λ_n = −(2n + 1)² k − i f,  k = A π² / (4 H²),  φ_n = cos(μ_n z),  μ_n = (2n + 1) π / (2H)
 *
 * Round 18 (AG) adds three things to that layer, all closed forms of the same modes: f on another world
 * (its Ω), a wind that blew for a finite time T over water at rest (mode n reaches c_n (1 − e^{λ_n T})),
 * and a sea tilted down to the north, where gravity pushes with g s (W_t = … + i g s: the modes and
 * their λ_n stay, they fade to `slopeCurrentAt` instead of 0).
 *
 * SI units throughout (s, m, m/s, m²/s, N/m²); the wind blows NORTH, τ = i τ₀, as on the slides.
 * For f < 0 (southern hemisphere) the slides' rule "replace i by −i and f by |f|" is what the formulas
 * below do with the signed f: m = √(i f / A) is taken with a positive real part.
 *
 * Pure: closed forms, one fixed-step RK4 for the friction profiles that have no formula, and a
 * cosine series (with its remainder written in closed form) for the wind-stop modes.
 */
import { cAbs, cAdd, cDiv, cMul, cScale, OMEGA_PER_SECOND, type C } from "./physics";

/** Density of seawater, kg/m³. */
export const RHO = 1025;

/** f = 2Ω sin φ in 1/s (the Earth's Ω unless another one is given); exactly 0 on the equator and without rotation. */
export function coriolisSI(latDeg: number, omega: number = OMEGA_PER_SECOND): number {
  if (latDeg === 0 || omega === 0) return 0;
  return 2 * omega * Math.sin((latDeg * Math.PI) / 180);
}

const cExp = (z: C): C => {
  const r = Math.exp(z.re);
  return { re: r * Math.cos(z.im), im: r * Math.sin(z.im) };
};
const cCosh = (z: C): C => cScale(cAdd(cExp(z), cExp({ re: -z.re, im: -z.im })), 0.5);
const cSinh = (z: C): C => cScale(cAdd(cExp(z), cScale(cExp({ re: -z.re, im: -z.im }), -1)), 0.5);

/** The wind stress as a complex number: τ₀ N/m² toward the north. */
export function windStress(tau: number): C {
  return { re: 0, im: tau };
}

/** The Ekman depth d = √(2A/|f|), m (Infinity on the equator). */
export function ekmanDepth(A: number, f: number): number {
  return Math.sqrt((2 * A) / Math.abs(f));
}

/** m = √(i f / A) with a positive real part: (1 + i)/d in the north, (1 − i)/d in the south, 0 on the equator. */
export function ekmanRoot(A: number, f: number): C {
  if (f === 0) return { re: 0, im: 0 };
  const d = ekmanDepth(A, f);
  return { re: 1 / d, im: Math.sign(f) / d };
}

export type SteadyParams = { A: number; f: number; tau: number };

/** Theorem 1: the one solution W(z) for constant A, m/s (z ≤ 0). */
export function spiralAt(z: number, p: SteadyParams): C {
  const m = ekmanRoot(p.A, p.f);
  const w0 = cDiv(windStress(p.tau), cScale(m, RHO * p.A));
  return cMul(w0, cExp(cScale(m, z)));
}

/** |W(0)| = τ / (ρ √(|f| A)), m/s (Corollary 1). */
export function surfaceSpeed(p: SteadyParams): number {
  return p.tau / (RHO * Math.sqrt(Math.abs(p.f) * p.A));
}

/**
 * The direction of the current at height z, in degrees to the RIGHT of the wind, unwrapped (45° at
 * the surface, then 57.3° more per Ekman depth: 102°, 160°, 225° at d, 2d, πd). Negative in the south
 * (to the left).
 */
export function angleRightOfWind(z: number, p: Pick<SteadyParams, "A" | "f">): number {
  const d = ekmanDepth(p.A, p.f);
  return Math.sign(p.f) * (45 - (z / d) * (180 / Math.PI));
}

/** Theorem 2: M = τ / (i ρ f), m²/s (east for a north wind in the north, west in the south). */
export function transport(tau: number, f: number): C {
  return cDiv(windStress(tau), { re: 0, im: RHO * f });
}

/** Degrees to the right of the north wind of a horizontal vector (clockwise from north), in (−180, 180]. */
export function bearingRightOfNorth(w: C): number {
  const deg = 90 - (Math.atan2(w.im, w.re) * 180) / Math.PI;
  const r = ((deg + 180) % 360 + 360) % 360 - 180;
  return r === -180 ? 180 : r;
}

// ---------------------------------------------------------------------------------------------
// Friction that changes with depth (slide 10): no formula, solved numerically.

export type ProfileId = "constant" | "weaker" | "stronger";
export const PROFILE_ORDER: readonly ProfileId[] = ["constant", "weaker", "stronger"];

export type Profile = {
  id: ProfileId;
  /** A(z), m²/s. */
  A: (z: number) => number;
  /** A far below (the limit the deep solution starts from). */
  deep: number;
};

/** The slides' three profiles (the notes of slide 10): 0.1; 0.02 + 0.18 e^{z/40}; 0.02 + 0.10 (1 − e^{z/40}). */
export const PROFILES: Readonly<Record<ProfileId, Profile>> = {
  constant: { id: "constant", A: () => 0.1, deep: 0.1 },
  weaker: { id: "weaker", A: (z) => 0.02 + 0.18 * Math.exp(z / 40), deep: 0.02 },
  stronger: { id: "stronger", A: (z) => 0.02 + 0.1 * (1 - Math.exp(z / 40)), deep: 0.12 },
};

export type ProfileSolution = {
  /** Heights from the deepest sample up to 0, m (step `step`). */
  z: number[];
  /** W at those heights, m/s. */
  W: C[];
  /** The root of the deep water: below the deepest sample W = W(z₀) e^{m (z − z₀)} exactly. */
  deepRoot: C;
  /**
   * ∫ W dz: Simpson's rule over the samples plus the exact tail W(z₀)/m below them, m²/s. Theorem 2
   * makes it τ/(iρf) exactly for any A(z), so the error is measurable: at the default step 3e-11
   * (constant), 8e-12 (weaker) and 4.3e-9 (stronger, where A′/A = −1/8 per m at the top) of M,
   * falling like h⁴.
   */
  M: C;
};

/** How deep the profile solution starts, m (e^{z/40} is e^{−20} there). */
export const PROFILE_DEPTH = 800;
export const PROFILE_STEP = 0.25;

/**
 * (A W′)′ = i f W with ρ A W′(0) = τ and W → 0 deep, for a profile A(z): the decaying solution of the
 * deep water, e^{m z} with m = √(i f / A_deep), is carried UP to the surface by RK4 on (W, P = A W′)
 * (the wanted solution grows upward, so errors shrink relative to it), then scaled so P(0) = τ/ρ.
 */
export function solveProfile(profile: Profile, f: number, tau: number, depth = PROFILE_DEPTH, step = PROFILE_STEP): ProfileSolution {
  // An even number of steps, for Simpson's rule.
  const n = 2 * Math.max(1, Math.round(depth / (2 * step)));
  const h = depth / n;
  const m = ekmanRoot(profile.deep, f);
  const z0 = -depth;
  let W = cExp(cScale(m, z0));
  let P = cScale(cMul(m, W), profile.A(z0));
  const iF: C = { re: 0, im: f };
  const rhs = (z: number, w: C, p: C): [C, C] => [cScale(p, 1 / profile.A(z)), cMul(iF, w)];
  const zs: number[] = [z0];
  const Ws: C[] = [W];
  for (let j = 0; j < n; j++) {
    const z = z0 + j * h;
    const [a1, b1] = rhs(z, W, P);
    const [a2, b2] = rhs(z + h / 2, cAdd(W, cScale(a1, h / 2)), cAdd(P, cScale(b1, h / 2)));
    const [a3, b3] = rhs(z + h / 2, cAdd(W, cScale(a2, h / 2)), cAdd(P, cScale(b2, h / 2)));
    const [a4, b4] = rhs(z + h, cAdd(W, cScale(a3, h)), cAdd(P, cScale(b3, h)));
    W = cAdd(W, cScale(cAdd(cAdd(a1, cScale(a2, 2)), cAdd(cScale(a3, 2), a4)), h / 6));
    P = cAdd(P, cScale(cAdd(cAdd(b1, cScale(b2, 2)), cAdd(cScale(b3, 2), b4)), h / 6));
    zs.push(j + 1 === n ? 0 : z0 + (j + 1) * h);
    Ws.push(W);
  }
  const scale = cDiv(cScale(windStress(tau), 1 / RHO), P);
  const out = Ws.map((w) => cMul(w, scale));
  let M: C = cAdd(out[0], out[n]);
  for (let j = 1; j < n; j++) M = cAdd(M, cScale(out[j], j % 2 === 1 ? 4 : 2));
  M = cAdd(cScale(M, h / 3), cDiv(out[0], m));
  return { z: zs, W: out, deepRoot: m, M };
}

/** W at height z of a profile solution: linear between samples, the exact deep exponential below them. */
export function profileAt(sol: ProfileSolution, z: number): C {
  const z0 = sol.z[0];
  if (z <= z0) return cMul(sol.W[0], cExp(cScale(sol.deepRoot, z - z0)));
  if (z >= 0) return sol.W[sol.W.length - 1];
  const h = sol.z[1] - z0;
  const j = Math.min(sol.z.length - 2, Math.floor((z - z0) / h));
  const s = (z - sol.z[j]) / (sol.z[j + 1] - sol.z[j]);
  return cAdd(cScale(sol.W[j], 1 - s), cScale(sol.W[j + 1], s));
}

// ---------------------------------------------------------------------------------------------
// The wind stops (slide 11): a layer of depth H, W(−H) = 0 at its bottom: still water below or, when the
// sea is tilted, the sea floor (gravity would push free water below H as well).

export type LayerParams = { A: number; H: number; f: number; tau: number };

/** k = A π² / (4H²), 1/s. */
export function modeK(A: number, H: number): number {
  return (A * Math.PI * Math.PI) / (4 * H * H);
}

/** μ_n = (2n + 1) π / (2H), 1/m. */
export function modeMu(n: number, H: number): number {
  return ((2 * n + 1) * Math.PI) / (2 * H);
}

/** λ_n = −(2n + 1)² k − i f, 1/s. */
export function modeEigen(n: number, p: Pick<LayerParams, "A" | "H" | "f">): C {
  return { re: -(2 * n + 1) * (2 * n + 1) * modeK(p.A, p.H), im: -p.f };
}

/**
 * The state when the wind stops: the steady current of the same layer under the wind,
 * A W″ = i f W, ρ A W′(0) = τ, W(−H) = 0:  W_s(z) = τ sinh(m (z + H)) / (ρ A m cosh(m H)).
 * (m H is at most a few hundred within the sliders' ranges, so cosh stays far inside the double range.)
 */
export function layerSteadyAt(z: number, p: LayerParams): C {
  // On the equator A W″ = 0: the straight line τ (z + H)/(ρ A), the limit of the formula as m → 0.
  if (p.f === 0) return cScale(windStress(p.tau), (z + p.H) / (RHO * p.A));
  const m = ekmanRoot(p.A, p.f);
  const num = cSinh(cScale(m, z + p.H));
  const den = cMul(cScale(m, RHO * p.A), cCosh(cScale(m, p.H)));
  return cMul(windStress(p.tau), cDiv(num, den));
}

/**
 * The cosine coefficient of W_s: c_n = 2τ / (ρ H (i f + A μ_n²)) = −2τ / (ρ H λ_n), m/s
 * (∫ sinh(m s) sin(μ s) ds over [0, H] = m cosh(mH) / (m² + μ²) with m² = i f / A).
 */
export function modeCoefficient(n: number, p: LayerParams): C {
  return cDiv(cScale(windStress(p.tau), -2 / (RHO * p.H)), modeEigen(n, p));
}

/**
 * The current a tilted sea keeps going for good. The surface falls toward the north by s per metre, so
 * gravity pushes every layer north with `push` = g s (m/s²):
 *   0 = −i f W + A W″ + i g s,  W′(0) = 0,  W(−H) = 0:   W = (g s / f) (1 − cosh(m z) / cosh(m H)).
 * High above the bottom it runs 90° to the right of downhill in the north (to the left in the south); on
 * the equator it runs straight downhill, W = i g s (H² − z²) / (2A).
 */
export function slopeCurrentAt(z: number, p: Pick<LayerParams, "A" | "H" | "f">, push: number): C {
  if (p.f === 0) return { re: 0, im: (push * (p.H * p.H - z * z)) / (2 * p.A) };
  const m = ekmanRoot(p.A, p.f);
  const ratio = cDiv(cCosh(cScale(m, z)), cCosh(cScale(m, p.H)));
  return cScale({ re: 1 - ratio.re, im: -ratio.im }, push / p.f);
}

/** Terms summed before the remainder takes over. */
export const MODE_TERMS = 200;

/**
 * The wind-stop series, computed once per layer and wind. The wind blew for `blow` seconds over water
 * at rest and stopped at t = 0 (Infinity: it had blown until nothing changed any more).
 */
export type LayerSeries = {
  p: LayerParams;
  k: number;
  blow: number;
  /** The steady current's coefficients c_n. */
  c: C[];
  /** The coefficients when the wind stops, c_n (1 − e^{λ_n T}); c itself after an endless wind. */
  a: C[];
  /** The same factor for the remainder, 1 − e^{λ_N T}. */
  rest: C;
  mu: number[];
};

/** 1 − e^{λ_n s}: the part of its steady size that mode n has reached after s seconds of wind (1 for ever). */
export function windShare(n: number, sec: number, p: Pick<LayerParams, "A" | "H" | "f">): C {
  if (sec === Infinity) return { re: 1, im: 0 };
  const l = modeEigen(n, p);
  const e = cExp(cScale(l, sec));
  return { re: 1 - e.re, im: -e.im };
}

export function layerSeries(p: LayerParams, terms = MODE_TERMS, blow = Infinity): LayerSeries {
  const c: C[] = [];
  const a: C[] = [];
  const mu: number[] = [];
  for (let n = 0; n < terms; n++) {
    const cn = modeCoefficient(n, p);
    c.push(cn);
    a.push(blow === Infinity ? cn : cMul(cn, windShare(n, blow, p)));
    mu.push(modeMu(n, p.H));
  }
  return { p, k: modeK(p.A, p.H), blow, c, a, rest: windShare(terms, blow, p), mu };
}

/**
 * W(z, t) for a wind that stopped t seconds ago. After an endless wind: Σ c_n cos(μ_n z) e^{λ_n t}. Every
 * mode shares e^{−i f t}; the modes from `terms` on are the closed-form remainder
 * W_s − Σ_{n<N} c_n cos(μ_n z), damped like mode N, the slowest of them. So t = 0 gives W_s exactly, and
 * later the sum errs by at most the remainder's size (under 2.5% of the steady surface current for
 * every slider setting) times e^{−(2N+1)² k t}, which falls by e within 10.1 s (A = 0.01, H = 200 m):
 * exact to many digits from a minute after the stop. Dragging the clock moves it by 360 s, playing by
 * 120 s a frame (60 frames a second at 2 h per second) and by 15 s at the slowest rate.
 *
 * After a wind of T = `blow` seconds the same sum runs with c_n (1 − e^{λ_n T}). While it still blows
 * (−T ≤ t < 0) the current is the steady one minus what it still lacks,
 * W_s − Σ c_n cos(μ_n z) e^{λ_n (t + T)}, and before that the water is at rest.
 */
export function seriesAt(s: LayerSeries, z: number, tSec: number): C {
  const blowing = tSec < 0;
  if (blowing && s.blow === Infinity) return layerSteadyAt(z, s.p);
  if (blowing && tSec <= -s.blow) return { re: 0, im: 0 };
  const time = timeFactors(s, blowing ? tSec + s.blow : tSec);
  const coef = blowing ? s.c : s.a;
  let re = 0;
  let im = 0;
  let re0 = 0;
  let im0 = 0;
  const N = s.c.length;
  for (let n = 0; n < N; n++) {
    const cz = Math.cos(s.mu[n] * z);
    re0 += s.c[n].re * cz;
    im0 += s.c[n].im * cz;
    re += coef[n].re * cz * time.decay[n];
    im += coef[n].im * cz * time.decay[n];
  }
  const steady = layerSteadyAt(z, s.p);
  const left = { re: steady.re - re0, im: steady.im - im0 };
  const remainder = blowing || s.blow === Infinity ? left : cMul(left, s.rest);
  const W = cMul({ re: re + remainder.re * time.tail, im: im + remainder.im * time.tail }, time.turn);
  return blowing ? { re: steady.re - W.re, im: steady.im - W.im } : W;
}

interface TimeFactors {
  t: number;
  /** e^{−(2n+1)² k t} per mode. */
  decay: Float64Array;
  /** The remainder's factor, e^{−(2N+1)² k t}. */
  tail: number;
  /** e^{−i f t}, shared by every mode. */
  turn: C;
}

/**
 * The factors of seriesAt that depend on the time only, kept for the last time asked: a frame
 * evaluates a few hundred depths at one time, so they are computed once per frame instead of once
 * per depth. The values are the same expressions, so the results do not change.
 */
const timeCache = new WeakMap<LayerSeries, TimeFactors>();

function timeFactors(s: LayerSeries, tSec: number): TimeFactors {
  const hit = timeCache.get(s);
  if (hit && hit.t === tSec) return hit;
  const N = s.c.length;
  const decay = new Float64Array(N);
  for (let n = 0; n < N; n++) {
    const q = 2 * n + 1;
    decay[n] = Math.exp(-q * q * s.k * tSec);
  }
  const q = 2 * N + 1;
  const made = { t: tSec, decay, tail: Math.exp(-q * q * s.k * tSec), turn: cExp({ re: 0, im: -s.p.f * tSec }) };
  timeCache.set(s, made);
  return made;
}

export function windStopAt(z: number, tSec: number, p: LayerParams, terms = MODE_TERMS, blow = Infinity): C {
  return seriesAt(layerSeries(p, terms, blow), z, tSec);
}

/** The largest value of f on [0, end], found on `n` steps and refined by the parabola through the best three. */
function peak(f: (x: number) => number, end: number, n: number): number {
  const at = Array.from({ length: n + 1 }, (_, i) => f((i / n) * end));
  let best = 0;
  for (let i = 1; i <= n; i++) if (at[i] > at[best]) best = i;
  if (best === 0 || best === n) return at[best];
  const [a, b, c] = [at[best - 1], at[best], at[best + 1]];
  const bend = 2 * b - a - c;
  return bend > 0 ? b + ((c - a) * (c - a)) / (8 * bend) : b;
}

/**
 * The fastest current the wind makes in the layer on the wind-stop clock, m/s. After an endless wind
 * (`sec` = Infinity) the clock starts at the stop, with the steady current. Otherwise it starts with the
 * wind, over water at rest, and the fastest is the largest of the `sec` seconds the wind blows: the growing
 * current overshoots while it turns (4.82 cm/s after 8.7 h against 3.73 steady at the defaults; a wind of
 * 3 h only reaches 3.51).
 *
 * It is always at the surface: V = W e^{i f t} obeys V_t = A V_zz, so |V| takes its maximum over depth and
 * time where the water is driven, at z = 0; and once the wind has stopped nothing drives it any more and
 * the maximum only falls. In time it comes within the first turn: the growing current is
 * W_s − e^{−i f t} D(t), and every mode's part of D lies in one quadrant, so |D| only falls and D by itself
 * turns less than a quarter: the two terms point the same way before three quarters of a turn, and the sum
 * is never again as large as then. Without rotation the current only grows: the largest is the last.
 */
export function layerPeak(p: LayerParams, sec: number, terms = MODE_TERMS): number {
  if (sec === Infinity) return cAbs(layerSteadyAt(0, p));
  const series = layerSeries(p, terms, sec);
  const end = p.f === 0 ? sec : Math.min(sec, (2 * Math.PI) / Math.abs(p.f));
  return peak((t) => cAbs(seriesAt(series, 0, t - sec)), end, 64);
}

/** The fastest current a tilted sea keeps going, m/s: the largest |slopeCurrentAt| over the depth. */
export function slopePeak(p: Pick<LayerParams, "A" | "H" | "f">, push: number): number {
  return peak((depth) => cAbs(slopeCurrentAt(-depth, p, push)), p.H, 96);
}

/**
 * The size of mode n at time t, m/s: |c_n| |1 − e^{λ_n T}| e^{−(2n+1)² k t} once the wind has stopped
 * (T = `blow`), |c_n| |1 − e^{λ_n (t + T)}| while it blows, 0 before.
 */
export function modeAmplitude(n: number, tSec: number, p: LayerParams, blow = Infinity): number {
  const size = cAbs(modeCoefficient(n, p));
  if (tSec < 0) return tSec <= -blow ? 0 : size * cAbs(windShare(n, tSec + blow, p));
  return size * cAbs(windShare(n, blow, p)) * Math.exp(-(2 * n + 1) * (2 * n + 1) * modeK(p.A, p.H) * tSec);
}
