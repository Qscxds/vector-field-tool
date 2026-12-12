/**
 * Round 14 (AC): the floating particles of the ocean picture. Each particle is carried by the field
 * (bilinear on the grid), lives a few seconds of real time and is reborn at a random place in view.
 * Random numbers come from a seeded generator (mulberry32): lib/ocean is pure and repeatable.
 *
 * A particle moves by 3.6 · boost · u · Δt km, Δt the simulated hours of the frame: with boost 1 it
 * drifts exactly like the water (the close-up view, where it keeps pace with the buoy); the overview
 * passes a boost > 1 so the motion stays visible at 800 km across, and says so in its legend.
 */
import { KMH_PER_MS } from "./physics";
import type { Grid } from "./run";

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Bounds = { xMin: number; xMax: number; yMin: number; yMax: number };

export type Particles = {
  n: number;
  x: Float32Array;
  y: Float32Array;
  /** Position at the start of the last step (the trail segment is from p to the current position). */
  px: Float32Array;
  py: Float32Array;
  /** Real seconds lived and allotted. */
  age: Float32Array;
  life: Float32Array;
  /** |velocity| at the particle, m/s (its colour). */
  speed: Float32Array;
  /** 1 when the particle was just reborn (no trail segment this frame). */
  fresh: Uint8Array;
  rand: () => number;
};

export const LIFE_MIN = 1.6;
export const LIFE_MAX = 4.2;

export function createParticles(n: number, seed: number): Particles {
  return {
    n,
    x: new Float32Array(n),
    y: new Float32Array(n),
    px: new Float32Array(n),
    py: new Float32Array(n),
    age: new Float32Array(n),
    life: new Float32Array(n),
    speed: new Float32Array(n),
    fresh: new Uint8Array(n),
    rand: mulberry32(seed),
  };
}

function rebirth(p: Particles, i: number, b: Bounds, randomAge: boolean): void {
  const r = p.rand;
  p.x[i] = p.px[i] = b.xMin + r() * (b.xMax - b.xMin);
  p.y[i] = p.py[i] = b.yMin + r() * (b.yMax - b.yMin);
  p.life[i] = LIFE_MIN + r() * (LIFE_MAX - LIFE_MIN);
  p.age[i] = randomAge ? r() * p.life[i] : 0;
  p.fresh[i] = 1;
}

/** Scatters every particle over the bounds with staggered ages (no wave of rebirths). */
export function scatterParticles(p: Particles, b: Bounds): void {
  for (let i = 0; i < p.n; i++) rebirth(p, i, b, true);
}

/**
 * Moves every particle through the field for dtHours of simulated time (× boost), ages it by
 * dtReal seconds and rebirths it when its life is over or it left the bounds (by a margin).
 */
export function advectParticles(
  p: Particles,
  field: Float32Array,
  g: Grid,
  dtHours: number,
  boost: number,
  dtReal: number,
  b: Bounds,
): void {
  const k = KMH_PER_MS * dtHours * boost;
  const mx = 0.05 * (b.xMax - b.xMin);
  const my = 0.05 * (b.yMax - b.yMin);
  const nx = g.nx;
  const maxI = g.nx - 1;
  const maxJ = g.ny - 1;
  for (let i = 0; i < p.n; i++) {
    p.age[i] += dtReal;
    let x = p.x[i];
    let y = p.y[i];
    if (p.age[i] > p.life[i] || x < b.xMin - mx || x > b.xMax + mx || y < b.yMin - my || y > b.yMax + my) {
      rebirth(p, i, b, false);
      x = p.x[i];
      y = p.y[i];
    } else {
      p.fresh[i] = 0;
    }
    p.px[i] = x;
    p.py[i] = y;
    // Bilinear sample (inline: this runs for thousands of particles every frame).
    const fx = (x - g.x0) / g.d;
    const fy = (y - g.y0) / g.d;
    let u = 0;
    let v = 0;
    if (fx >= 0 && fy >= 0 && fx <= maxI && fy <= maxJ) {
      const ii = fx >= maxI ? maxI - 1 : fx | 0;
      const jj = fy >= maxJ ? maxJ - 1 : fy | 0;
      const a = fx - ii;
      const c = fy - jj;
      const q00 = 2 * (jj * nx + ii);
      const q01 = q00 + 2 * nx;
      const w00 = (1 - a) * (1 - c);
      const w10 = a * (1 - c);
      const w01 = (1 - a) * c;
      const w11 = a * c;
      u = w00 * field[q00] + w10 * field[q00 + 2] + w01 * field[q01] + w11 * field[q01 + 2];
      v = w00 * field[q00 + 1] + w10 * field[q00 + 3] + w01 * field[q01 + 1] + w11 * field[q01 + 3];
    }
    p.speed[i] = Math.sqrt(u * u + v * v);
    p.x[i] = x + k * u;
    p.y[i] = y + k * v;
  }
}

/** Speed (m/s) at the top of the colour ramp. */
export const SPEED_RAMP_MAX = 1.6;
export const COLOR_BUCKETS = 12;

/** The colour bucket of a speed: 0 .. COLOR_BUCKETS - 1, linear up to SPEED_RAMP_MAX. */
export function speedBucket(speed: number): number {
  const b = Math.floor((speed / SPEED_RAMP_MAX) * COLOR_BUCKETS);
  return b < 0 ? 0 : b >= COLOR_BUCKETS ? COLOR_BUCKETS - 1 : b;
}

/** Deep blue (calm) -> teal -> cyan -> white (fast), one colour per bucket. */
export function bucketColor(bucket: number): string {
  const stops: [number, [number, number, number]][] = [
    [0, [38, 84, 124]],
    [0.25, [32, 140, 178]],
    [0.5, [48, 200, 228]],
    [0.75, [150, 236, 246]],
    [1, [250, 253, 255]],
  ];
  const s = (bucket + 0.5) / COLOR_BUCKETS;
  for (let i = 1; i < stops.length; i++) {
    if (s <= stops[i][0]) {
      const [s0, c0] = stops[i - 1];
      const [s1, c1] = stops[i];
      const a = (s - s0) / (s1 - s0);
      const ch = (j: number) => Math.round(c0[j] + a * (c1[j] - c0[j]));
      return `rgb(${ch(0)}, ${ch(1)}, ${ch(2)})`;
    }
  }
  return "rgb(250, 253, 255)";
}
