/**
 * Round 14 (AC): the hurricane, a moving vortex whose wind pushes the ocean's mixed layer.
 *
 * Wind: a modified Rankine vortex (solid-body inside the radius of maximum wind, V ~ r^-α
 * outside) turned inward by the inflow angle, plus half of the storm's own motion, all multiplied
 * by a smooth taper that is EXACTLY zero beyond r2. Push on the water: the wind stress
 * ρ_air C_d |W| W spread over a mixed layer of depth H, in (m/s) per hour. Because the taper ends at
 * r2, the forcing at a point is exactly zero once the storm is farther than r2: from then on the
 * equation there IS the homogeneous one.
 *
 * The buoy is the observation point at the origin (km). Its velocity is the water's velocity there,
 * its position the running integral of that velocity (what oceanographers call a progressive vector
 * diagram): the buoy obeys exactly u' = f v - k u + Fx(t), v' = -f u - k v + Fy(t) with F(t) the push
 * at the origin. Time 0 is the instant the storm's edge (r2) leaves the buoy.
 */
import {
  cAbs,
  cDiv,
  coriolis,
  forcedStep,
  stepCoefficients,
  type C,
  type FlowParams,
} from "./physics";

export type Storm = {
  /** Maximum sustained wind, m/s. */
  vmax: number;
  /** Radius of maximum wind, km. */
  rmax: number;
  /** Exponent α of the outer profile V = vmax (rmax / r)^α. */
  decay: number;
  /** The taper starts at r1 and reaches exactly zero at r2 (km). */
  r1: number;
  r2: number;
  /** Inflow angle, radians: the surface wind spirals inward by this much. */
  inflow: number;
  /** Translation speed, km/h. */
  speed: number;
  /** Direction of motion, radians counterclockwise from east. */
  heading: number;
  /** +1: counterclockwise (Northern Hemisphere cyclone); -1: clockwise (Southern Hemisphere). */
  sense: 1 | -1;
  /** Where the center is at its closest approach to the buoy (km) and when (h). */
  ca: { x: number; y: number };
  tca: number;
  /** Multiplier of the stress constant (see STRESS_PER_WIND2), fixed by the calibration. */
  strength: number;
};

/** Air density (kg/m³), drag coefficient, water density (kg/m³), mixed-layer depth (m). */
export const AIR_DENSITY = 1.2;
export const DRAG_COEFFICIENT = 1.8e-3;
export const WATER_DENSITY = 1025;
export const MIXED_LAYER_DEPTH = 50;
/** ρ_air C_d / (ρ_water H) converted to (m/s per hour) per (m/s)²: the push of a wind W is this × |W| W. */
export const STRESS_PER_WIND2 = (3600 * AIR_DENSITY * DRAG_COEFFICIENT) / (WATER_DENSITY * MIXED_LAYER_DEPTH);

/** Default observation latitude and friction of the presentation (the user's own numbers). */
export const DEFAULT_LAT = 30;
export const DEFAULT_K = 0.03;

/** Distance (km) of the buoy to the right of the track before calibration rotates the geometry. */
const BASE_OFFSET = 80;

/** The storm before calibration: heading north, the buoy BASE_OFFSET km to the right of its track. */
export function baseStorm(): Storm {
  const r2 = 300;
  const speed = 30;
  const heading = Math.PI / 2;
  // Right of a storm heading θ is the direction θ - 90°; the center passes the buoy on its left.
  const right = { x: Math.sin(heading), y: -Math.cos(heading) };
  const ca = { x: -BASE_OFFSET * right.x, y: -BASE_OFFSET * right.y };
  const halfChord = Math.sqrt(r2 * r2 - BASE_OFFSET * BASE_OFFSET) / speed;
  return {
    vmax: 50,
    rmax: 40,
    decay: 0.6,
    r1: 170,
    r2,
    inflow: (20 * Math.PI) / 180,
    speed,
    heading,
    sense: 1,
    ca,
    // The edge leaves the buoy halfChord after the closest approach: that instant is t = 0.
    tca: -halfChord,
    strength: 1,
  };
}

export function stormCenter(s: Storm, t: number): { x: number; y: number } {
  const d = s.speed * (t - s.tca);
  return { x: s.ca.x + d * Math.cos(s.heading), y: s.ca.y + d * Math.sin(s.heading) };
}

/** Closest distance from the buoy (origin) to the track, km. */
export function closestApproach(s: Storm): number {
  return Math.hypot(s.ca.x, s.ca.y);
}

/** The interval during which the push at the buoy is not zero: [start, 0] by construction (±rounding). */
export function forcingWindowAtBuoy(s: Storm): { start: number; end: number } {
  const d = closestApproach(s);
  const half = Math.sqrt(Math.max(0, s.r2 * s.r2 - d * d)) / s.speed;
  return { start: s.tca - half, end: s.tca + half };
}

/** Speed of the vortex at radius r (km), before the taper. */
export function vortexSpeed(s: Storm, r: number): number {
  if (r <= s.rmax) return (s.vmax * r) / s.rmax;
  return s.vmax * Math.pow(s.rmax / r, s.decay);
}

/** The taper: 1 inside r1, a cosine shoulder to exactly 0 at r2, 0 beyond. */
export function taper(s: Storm, r: number): number {
  if (r <= s.r1) return 1;
  if (r >= s.r2) return 0;
  return 0.5 * (1 + Math.cos((Math.PI * (r - s.r1)) / (s.r2 - s.r1)));
}

/** Writes the wind (m/s, east and north) at (x, y) km and time t into out[0], out[1]. */
export function windAt(s: Storm, x: number, y: number, t: number, out: Float64Array | number[]): void {
  const d = s.speed * (t - s.tca);
  const ch = Math.cos(s.heading);
  const sh = Math.sin(s.heading);
  const rx = x - (s.ca.x + d * ch);
  const ry = y - (s.ca.y + d * sh);
  const r2 = rx * rx + ry * ry;
  if (r2 >= s.r2 * s.r2 || r2 === 0) {
    out[0] = 0;
    out[1] = 0;
    return;
  }
  const r = Math.sqrt(r2);
  const T = taper(s, r);
  const V = vortexSpeed(s, r);
  // Tangential (sense) and inward radial unit vectors.
  const tx = (-s.sense * ry) / r;
  const ty = (s.sense * rx) / r;
  const ci = Math.cos(s.inflow);
  const si = Math.sin(s.inflow);
  const dirx = ci * tx - (si * rx) / r;
  const diry = ci * ty - (si * ry) / r;
  const move = (0.5 * (s.speed / 3.6) * V) / s.vmax;
  out[0] = T * (V * dirx + move * ch);
  out[1] = T * (V * diry + move * sh);
}

/** Writes the push F (m/s per hour) at (x, y), t: strength × STRESS_PER_WIND2 × |W| W. */
export function forcingAt(s: Storm, x: number, y: number, t: number, out: Float64Array | number[]): void {
  windAt(s, x, y, t, out);
  const m = s.strength * STRESS_PER_WIND2 * Math.hypot(out[0], out[1]);
  out[0] *= m;
  out[1] *= m;
}

/** Rotates the whole geometry about the buoy by θ (radians, counterclockwise). */
export function rotateStorm(s: Storm, theta: number): Storm {
  const c = Math.cos(theta);
  const sn = Math.sin(theta);
  return {
    ...s,
    heading: s.heading + theta,
    ca: { x: c * s.ca.x - sn * s.ca.y, y: sn * s.ca.x + c * s.ca.y },
  };
}

/** The Southern Hemisphere twin: the mirror image in the east-west line through the buoy. */
export function mirrorStorm(s: Storm): Storm {
  return { ...s, heading: -s.heading, sense: s.sense === 1 ? -1 : 1, ca: { x: s.ca.x, y: -s.ca.y } };
}

/** Step of the buoy's integration (h): the forcing window is split into equal steps of at most this. */
export const BUOY_DT = 0.01;

export type BuoyForcing = {
  /** Time of sample 0 (the start of the forcing window) and the step. */
  t0: number;
  dt: number;
  /** F at t0 + n dt, n = 0..count-1, the last sample at t = window end. */
  fx: Float64Array;
  fy: Float64Array;
};

/** The push at the buoy sampled over its whole window, in equal steps ending exactly at the window's end. */
export function buoyForcing(s: Storm): BuoyForcing {
  const { start, end } = forcingWindowAtBuoy(s);
  const steps = Math.max(1, Math.ceil((end - start) / BUOY_DT));
  const dt = (end - start) / steps;
  const fx = new Float64Array(steps + 1);
  const fy = new Float64Array(steps + 1);
  const out = new Float64Array(2);
  for (let n = 0; n <= steps; n++) {
    forcingAt(s, 0, 0, n === steps ? end : start + n * dt, out);
    fx[n] = out[0];
    fy[n] = out[1];
  }
  return { t0: start, dt, fx, fy };
}

/** The buoy's velocity at the end of the forcing window, starting from rest. */
export function velocityAfterStorm(forcing: BuoyForcing, p: FlowParams): C {
  const c = stepCoefficients(p, forcing.dt);
  let w: C = { re: 0, im: 0 };
  for (let n = 1; n < forcing.fx.length; n++) {
    w = forcedStep(c, w, { re: forcing.fx[n - 1], im: forcing.fy[n - 1] }, { re: forcing.fx[n], im: forcing.fy[n] });
  }
  return w;
}

export type Calibration = {
  storm: Storm;
  /** The rotation applied to the base geometry (rad) and the strength found. */
  rotation: number;
  strength: number;
};

/**
 * Chooses the storm's heading and strength so that, at the default latitude and friction, the buoy's
 * water leaves the storm moving due east at exactly 1 m/s: the presentation's starting point
 * u(0) = 1, v(0) = 0. The buoy feels the push at a FIXED point, so its velocity is linear in the
 * strength and turns with the geometry: one complex division decides both.
 */
export function calibrateStorm(latDeg = DEFAULT_LAT, k = DEFAULT_K): Calibration {
  const base = baseStorm();
  const p = { k, f: coriolis(latDeg) };
  const w = velocityAfterStorm(buoyForcing(base), p);
  const c = cDiv({ re: 1, im: 0 }, w);
  const rotation = Math.atan2(c.im, c.re);
  const strength = cAbs(c);
  const storm = { ...rotateStorm(base, rotation), strength };
  return { storm, rotation, strength };
}

let cached: Calibration | null = null;
/** The calibrated Northern Hemisphere storm of the presentation (computed once). */
export function presentationStorm(): Calibration {
  if (!cached) cached = calibrateStorm();
  return cached;
}
