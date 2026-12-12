/**
 * Round 14 (AC): the simulator's runs.
 *
 * - The FIELD: one copy of the buoy's equation at every node of a grid over the map (the slab
 *   model: each point of the sea obeys u' = f v - k u + Fx(x, y, t), v' = -f u - k v + Fy(x, y, t)
 *   with its own push). This is what makes the hurricane's wake vary in space; the particles are
 *   carried by it. The push is tabulated once per storm (it does not depend on k or f), so a new k
 *   or latitude only re-runs the cheap exact steps.
 * - The BUOY: the same equation at the observation point (the origin) with a finer step, then the
 *   closed form after the storm. Its position is the integral of its velocity.
 * - A FREE run: no storm; the water starts from the wake the storm left (the field at t = 0 of the
 *   default run) and the buoy from u = 1, v = 0. Everything is closed form: w(t) = w0 e^{-(k + i f) t}.
 */
import {
  cAdd,
  decayFactor,
  forcedStep,
  freeDisplacement,
  freeVelocity,
  KMH_PER_MS,
  stepCoefficients,
  type C,
  type FlowParams,
} from "./physics";
import { buoyForcing, forcingAt, type BuoyForcing, type Storm } from "./storm";

/** A grid of nodes (x0 + i d, y0 + j d), i < nx, j < ny, in km; node (i, j) is entry j * nx + i. */
export type Grid = { nx: number; ny: number; x0: number; y0: number; d: number };

/** The map: 800 km × 625 km centred on the buoy, a node every 12.5 km (the buoy is node (32, 25)). */
export const GRID: Grid = { nx: 65, ny: 51, x0: -400, y0: -312.5, d: 12.5 };

export function cellCount(g: Grid): number {
  return g.nx * g.ny;
}

export function gridExtent(g: Grid): { xMin: number; xMax: number; yMin: number; yMax: number } {
  return { xMin: g.x0, xMax: g.x0 + (g.nx - 1) * g.d, yMin: g.y0, yMax: g.y0 + (g.ny - 1) * g.d };
}

/** Step of the field's integration, hours. */
export const FIELD_DT = 0.2;

/**
 * When the storm can push anywhere on the map: while its center is inside the map's box widened by
 * r2 (a superset of the true interval; outside it the push is exactly zero everywhere).
 */
export function influenceWindow(s: Storm, g: Grid): { start: number; end: number } | null {
  const e = gridExtent(g);
  const vx = s.speed * Math.cos(s.heading);
  const vy = s.speed * Math.sin(s.heading);
  let lo = -Infinity;
  let hi = Infinity;
  const slab = (p0: number, v: number, min: number, max: number): boolean => {
    if (Math.abs(v) < 1e-12) return p0 >= min && p0 <= max;
    let a = (min - p0) / v;
    let b = (max - p0) / v;
    if (a > b) [a, b] = [b, a];
    lo = Math.max(lo, a);
    hi = Math.min(hi, b);
    return true;
  };
  // Center(t) = ca + v (t - tca): solve in τ = t - tca.
  if (!slab(s.ca.x, vx, e.xMin - s.r2, e.xMax + s.r2)) return null;
  if (!slab(s.ca.y, vy, e.yMin - s.r2, e.yMax + s.r2)) return null;
  if (!(lo < hi)) return null;
  return { start: s.tca + lo, end: s.tca + hi };
}

export type ForcingTable = {
  grid: Grid;
  t0: number;
  dt: number;
  steps: number;
  /** Interleaved (fx, fy) per node, (steps + 1) blocks of 2 × cells. */
  f: Float32Array;
};

/** The push at every node at t0 + n dt, n = 0..steps (the window split into equal steps of at most FIELD_DT). */
export function forcingTable(s: Storm, g: Grid = GRID, maxDt: number = FIELD_DT): ForcingTable {
  const win = influenceWindow(s, g);
  const cells = cellCount(g);
  if (!win) return { grid: g, t0: 0, dt: maxDt, steps: 0, f: new Float32Array(2 * cells) };
  const steps = Math.max(1, Math.ceil((win.end - win.start) / maxDt));
  const dt = (win.end - win.start) / steps;
  const f = new Float32Array((steps + 1) * 2 * cells);
  const out = new Float64Array(2);
  for (let n = 0; n <= steps; n++) {
    const t = n === steps ? win.end : win.start + n * dt;
    const base = n * 2 * cells;
    for (let j = 0; j < g.ny; j++) {
      const y = g.y0 + j * g.d;
      for (let i = 0; i < g.nx; i++) {
        forcingAt(s, g.x0 + i * g.d, y, t, out);
        const c = base + 2 * (j * g.nx + i);
        f[c] = out[0];
        f[c + 1] = out[1];
      }
    }
  }
  return { grid: g, t0: win.start, dt, steps, f };
}

/** Mirror image of a field in the east-west line through the buoy (y -> -y, v -> -v); the grid is symmetric. */
export function mirrorField(src: Float32Array | Float64Array, g: Grid, blocks = 1): Float32Array {
  const cells = cellCount(g);
  const out = new Float32Array(src.length);
  for (let b = 0; b < blocks; b++) {
    const base = b * 2 * cells;
    for (let j = 0; j < g.ny; j++) {
      const jm = g.ny - 1 - j;
      for (let i = 0; i < g.nx; i++) {
        const s = base + 2 * (j * g.nx + i);
        const d = base + 2 * (jm * g.nx + i);
        out[d] = src[s];
        out[d + 1] = -src[s + 1];
      }
    }
  }
  return out;
}

export function mirrorTable(t: ForcingTable): ForcingTable {
  return { ...t, f: mirrorField(t.f, t.grid, t.steps + 1) };
}

export type FieldRun = {
  grid: Grid;
  params: FlowParams;
  t0: number;
  dt: number;
  steps: number;
  /** The field (u, v interleaved) at t0 + n dt. */
  frames: Float32Array;
  /** The field at the end of the window, in double precision (the closed form continues from it). */
  last: Float64Array;
};

/** Integrates every node from rest through the table with the exact step. */
export function integrateField(table: ForcingTable, params: FlowParams): FieldRun {
  const cells = cellCount(table.grid);
  const frames = new Float32Array((table.steps + 1) * 2 * cells);
  const w = new Float64Array(2 * cells);
  const c = stepCoefficients(params, table.dt);
  const h = table.dt;
  const er = c.e.re, ei = c.e.im, ar = c.a.re * h, ai = c.a.im * h, br = c.b.re * h, bi = c.b.im * h;
  const f = table.f;
  for (let n = 1; n <= table.steps; n++) {
    const p0 = (n - 1) * 2 * cells;
    const p1 = n * 2 * cells;
    for (let q = 0; q < 2 * cells; q += 2) {
      const ur = w[q], ui = w[q + 1];
      const f0r = f[p0 + q], f0i = f[p0 + q + 1];
      const f1r = f[p1 + q], f1i = f[p1 + q + 1];
      const nr = er * ur - ei * ui + ar * f0r - ai * f0i + br * f1r - bi * f1i;
      const ni = er * ui + ei * ur + ar * f0i + ai * f0r + br * f1i + bi * f1r;
      w[q] = nr;
      w[q + 1] = ni;
      frames[p1 + q] = nr;
      frames[p1 + q + 1] = ni;
    }
  }
  return { grid: table.grid, params, t0: table.t0, dt: table.dt, steps: table.steps, frames, last: w };
}

/** Writes the field at time t into out (u, v interleaved): rest before the storm, the stored frames, then the closed form. */
export function sampleField(run: FieldRun, t: number, out: Float32Array): void {
  const cells2 = 2 * cellCount(run.grid);
  if (run.steps === 0 || t <= run.t0) {
    out.fill(0);
    return;
  }
  const tEnd = run.t0 + run.steps * run.dt;
  if (t >= tEnd) {
    const m = decayFactor(run.params, t - tEnd);
    for (let q = 0; q < cells2; q += 2) {
      const ur = run.last[q], ui = run.last[q + 1];
      out[q] = ur * m.re - ui * m.im;
      out[q + 1] = ur * m.im + ui * m.re;
    }
    return;
  }
  const s = (t - run.t0) / run.dt;
  const n = Math.min(run.steps - 1, Math.floor(s));
  const a = s - n;
  const p0 = n * cells2;
  const p1 = p0 + cells2;
  const fr = run.frames;
  for (let q = 0; q < cells2; q++) out[q] = fr[p0 + q] + a * (fr[p1 + q] - fr[p0 + q]);
}

/** The free field w0(x, y) e^{-(k + i f) t}. */
export function sampleFreeField(w0: Float32Array, params: FlowParams, t: number, out: Float32Array): void {
  const m = decayFactor(params, t);
  for (let q = 0; q < w0.length; q += 2) {
    const ur = w0[q], ui = w0[q + 1];
    out[q] = ur * m.re - ui * m.im;
    out[q + 1] = ur * m.im + ui * m.re;
  }
}

/** Bilinear velocity at (x, y) km from a field on the grid; zero outside the map. */
export function velocityAt(field: Float32Array, g: Grid, x: number, y: number, out: number[] | Float64Array): void {
  const fx = (x - g.x0) / g.d;
  const fy = (y - g.y0) / g.d;
  if (!(fx >= 0 && fy >= 0 && fx <= g.nx - 1 && fy <= g.ny - 1)) {
    out[0] = 0;
    out[1] = 0;
    return;
  }
  const i = Math.min(g.nx - 2, Math.floor(fx));
  const j = Math.min(g.ny - 2, Math.floor(fy));
  const a = fx - i;
  const b = fy - j;
  const q00 = 2 * (j * g.nx + i);
  const q10 = q00 + 2;
  const q01 = q00 + 2 * g.nx;
  const q11 = q01 + 2;
  const w00 = (1 - a) * (1 - b), w10 = a * (1 - b), w01 = (1 - a) * b, w11 = a * b;
  out[0] = w00 * field[q00] + w10 * field[q10] + w01 * field[q01] + w11 * field[q11];
  out[1] = w00 * field[q00 + 1] + w10 * field[q10 + 1] + w01 * field[q01 + 1] + w11 * field[q11 + 1];
}

export type BuoyState = {
  t: number;
  /** Velocity, m/s. */
  u: number;
  v: number;
  /** Position relative to the observation point, km. */
  x: number;
  y: number;
  /** The push F at the buoy, (m/s) per hour. */
  fx: number;
  fy: number;
};

export type BuoyRun = {
  params: FlowParams;
  forcing: BuoyForcing;
  u: Float64Array;
  v: Float64Array;
  x: Float64Array;
  y: Float64Array;
  /** Velocity and position when the push ends (t = forcing end, which is 0). */
  endW: C;
  endZ: C;
  endT: number;
};

/** The buoy from rest through the storm (exact steps, trapezoid positions), then the closed form. */
export function runBuoy(forcing: BuoyForcing, params: FlowParams): BuoyRun {
  const n = forcing.fx.length;
  const u = new Float64Array(n);
  const v = new Float64Array(n);
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  const c = stepCoefficients(params, forcing.dt);
  let w: C = { re: 0, im: 0 };
  for (let s = 1; s < n; s++) {
    const next = forcedStep(c, w, { re: forcing.fx[s - 1], im: forcing.fy[s - 1] }, { re: forcing.fx[s], im: forcing.fy[s] });
    x[s] = x[s - 1] + 0.5 * KMH_PER_MS * forcing.dt * (w.re + next.re);
    y[s] = y[s - 1] + 0.5 * KMH_PER_MS * forcing.dt * (w.im + next.im);
    w = next;
    u[s] = w.re;
    v[s] = w.im;
  }
  return {
    params,
    forcing,
    u,
    v,
    x,
    y,
    endW: w,
    endZ: { re: x[n - 1], im: y[n - 1] },
    endT: forcing.t0 + (n - 1) * forcing.dt,
  };
}

export function stormBuoyRun(s: Storm, params: FlowParams): BuoyRun {
  return runBuoy(buoyForcing(s), params);
}

/** The buoy at time t: at rest at the origin before the push, the stored steps during it, the closed form after. */
export function buoyStateAt(run: BuoyRun, t: number): BuoyState {
  const fr = run.forcing;
  if (t <= fr.t0) return { t, u: 0, v: 0, x: 0, y: 0, fx: 0, fy: 0 };
  if (t >= run.endT) {
    const dt = t - run.endT;
    const w = freeVelocity(run.endW, run.params, dt);
    const z = cAdd(run.endZ, freeDisplacement(run.endW, run.params, dt));
    return { t, u: w.re, v: w.im, x: z.re, y: z.im, fx: 0, fy: 0 };
  }
  const s = (t - fr.t0) / fr.dt;
  const n = Math.min(fr.fx.length - 2, Math.floor(s));
  const a = s - n;
  const lerp = (arr: Float64Array) => arr[n] + a * (arr[n + 1] - arr[n]);
  return { t, u: lerp(run.u), v: lerp(run.v), x: lerp(run.x), y: lerp(run.y), fx: lerp(fr.fx), fy: lerp(fr.fy) };
}

/** The buoy of a free run: u = 1, v = 0 at t = 0 at the origin (the presentation's starting point). */
export const FREE_START: C = { re: 1, im: 0 };

export function freeBuoyState(params: FlowParams, t: number, w0: C = FREE_START): BuoyState {
  const w = freeVelocity(w0, params, t);
  const z = freeDisplacement(w0, params, t);
  return { t, u: w.re, v: w.im, x: z.re, y: z.im, fx: 0, fy: 0 };
}

/** The speed |w| = |w0| e^{-k t} of a free run: the envelope of the velocity-time chart. */
export function freeSpeed(w0: C, params: FlowParams, t: number): number {
  return Math.hypot(w0.re, w0.im) * Math.exp(-params.k * t);
}
