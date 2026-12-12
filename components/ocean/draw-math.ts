/**
 * Round 14 (AC): drawing the mathematical pictures (browser canvas only): the velocity phase
 * portrait (u, v) with its vector field and solution curves, the eigenvalues in the complex plane and
 * the velocity-time chart. Every number comes from lib/ocean.
 */
import { classifyFlow, decayFactor, inertialPeriod, type FlowParams } from "@/lib/ocean/physics";
import { COLORS } from "./draw-ocean";

const font = (px: number, weight = 500) => `${weight} ${px.toFixed(1)}px system-ui, -apple-system, "Segoe UI", sans-serif`;

export type Series = { t: Float64Array; u: Float64Array; v: Float64Array; n: number };

export type PhaseRun = {
  params: FlowParams;
  color: string;
  history: Series;
  now: { u: number; v: number; fx: number; fy: number };
  /** The velocity when the wind stopped (storm runs) or at the start (free runs). */
  release: { u: number; v: number } | null;
};

export type PhaseInput = {
  runs: PhaseRun[];
  /** Draw the vector field and solution curves of the first run (single view). */
  showField: boolean;
  axisU: string;
  axisV: string;
  fontPx: number;
};

function niceStep(range: number): number {
  const raw = range / 3;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p;
  return 10 * p;
}

export function drawPhasePortrait(ctx: CanvasRenderingContext2D, w: number, h: number, input: PhaseInput): void {
  ctx.clearRect(0, 0, w, h);
  const fs = input.fontPx;
  const pad = { l: fs * 2.6, r: fs * 0.8, t: fs * 0.6, b: fs * 2.4 };
  const size = Math.min(w - pad.l - pad.r, h - pad.t - pad.b);
  const x0 = pad.l + (w - pad.l - pad.r - size) / 2;
  const y0 = pad.t + (h - pad.t - pad.b - size) / 2;
  let maxSpeed = 1;
  for (const r of input.runs) {
    for (let i = 0; i < r.history.n; i++) maxSpeed = Math.max(maxSpeed, Math.hypot(r.history.u[i], r.history.v[i]));
  }
  const R = Math.ceil((maxSpeed * 1.15) / 0.25) * 0.25;
  const S = size / (2 * R);
  const X = (u: number) => x0 + size / 2 + u * S;
  const Y = (v: number) => y0 + size / 2 - v * S;

  // Frame, grid, axes.
  ctx.fillStyle = "rgba(4, 18, 34, 0.55)";
  ctx.fillRect(x0, y0, size, size);
  const step = niceStep(R);
  ctx.lineWidth = 1;
  ctx.font = font(fs * 0.78);
  ctx.fillStyle = COLORS.muted;
  for (let g = -Math.floor(R / step) * step; g <= R + 1e-9; g += step) {
    const isAxis = Math.abs(g) < 1e-9;
    ctx.strokeStyle = isAxis ? "rgba(200, 225, 245, 0.45)" : "rgba(120, 170, 215, 0.12)";
    ctx.beginPath();
    ctx.moveTo(X(g), y0);
    ctx.lineTo(X(g), y0 + size);
    ctx.moveTo(x0, Y(g));
    ctx.lineTo(x0 + size, Y(g));
    ctx.stroke();
    const label = (Math.round(g * 100) / 100).toString().replace("-", "−");
    ctx.textAlign = "center";
    ctx.fillText(label, X(g), y0 + size + fs * 0.95);
    ctx.textAlign = "right";
    ctx.fillText(label, x0 - fs * 0.3, Y(g) + fs * 0.3);
  }
  ctx.fillStyle = COLORS.ink;
  ctx.font = font(fs * 0.82, 600);
  ctx.textAlign = "center";
  ctx.fillText(input.axisU, x0 + size / 2, y0 + size + fs * 2.05);
  ctx.save();
  ctx.translate(x0 - fs * 2.1, y0 + size / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(input.axisV, 0, 0);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, size, size);
  ctx.clip();

  const first = input.runs[0];
  if (input.showField && first) {
    const { k, f } = first.params;
    const Fx = first.now.fx;
    const Fy = first.now.fy;
    // Vector field of u' = f v - k u + Fx, v' = -f u - k v + Fy at this instant.
    const n = 13;
    const cell = size / n;
    const typical = Math.max(1e-9, Math.hypot(k, f) * R * 0.6 + Math.hypot(Fx, Fy));
    ctx.strokeStyle = "rgba(150, 190, 225, 0.42)";
    ctx.fillStyle = "rgba(150, 190, 225, 0.42)";
    ctx.lineWidth = 1.1;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const sx = x0 + (i + 0.5) * cell;
        const sy = y0 + (j + 0.5) * cell;
        const u = (sx - x0 - size / 2) / S;
        const v = -(sy - y0 - size / 2) / S;
        const du = f * v - k * u + Fx;
        const dv = -f * u - k * v + Fy;
        const m = Math.hypot(du, dv);
        if (m < 1e-12) continue;
        const len = Math.min(1, m / typical) * cell * 0.72;
        const ax = (du / m) * len;
        const ay = -(dv / m) * len;
        ctx.beginPath();
        ctx.moveTo(sx - ax / 2, sy - ay / 2);
        ctx.lineTo(sx + ax / 2, sy + ay / 2);
        ctx.stroke();
        const a = Math.atan2(ay, ax);
        const hx = sx + ax / 2;
        const hy = sy + ay / 2;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(hx - 4 * Math.cos(a - 0.5), hy - 4 * Math.sin(a - 0.5));
        ctx.lineTo(hx - 4 * Math.cos(a + 0.5), hy - 4 * Math.sin(a + 0.5));
        ctx.closePath();
        ctx.fill();
      }
    }
    // Solution curves of the homogeneous equation (cyan).
    drawSolutionCurves(ctx, first.params, R, X, Y);
  }

  // Each run's own velocity history and where it is now.
  for (const r of input.runs) {
    const hst = r.history;
    if (hst.n > 1) {
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(X(hst.u[0]), Y(hst.v[0]));
      for (let i = 1; i < hst.n; i++) ctx.lineTo(X(hst.u[i]), Y(hst.v[i]));
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (r.release) {
      ctx.strokeStyle = "#ffffff";
      ctx.fillStyle = "#061a2e";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(X(r.release.u), Y(r.release.v), 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    const px = X(r.now.u);
    const py = Y(r.now.v);
    const glow = ctx.createRadialGradient(px, py, 0, px, py, 16);
    glow.addColorStop(0, r.color);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(px, py, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = r.color;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Circles (k = 0), spirals (k > 0) or rays (f = 0) of the homogeneous equation, with direction marks. */
function drawSolutionCurves(ctx: CanvasRenderingContext2D, p: FlowParams, R: number, X: (u: number) => number, Y: (v: number) => number): void {
  const cls = classifyFlow(p);
  ctx.strokeStyle = "rgba(63, 208, 232, 0.55)";
  ctx.fillStyle = "rgba(63, 208, 232, 0.75)";
  ctx.lineWidth = 1.4;
  const mark = (u: number, v: number, du: number, dv: number) => {
    const a = Math.atan2(-dv, du);
    const x = X(u);
    const y = Y(v);
    ctx.beginPath();
    ctx.moveTo(x + 5 * Math.cos(a), y + 5 * Math.sin(a));
    ctx.lineTo(x - 4 * Math.cos(a - 0.6), y - 4 * Math.sin(a - 0.6));
    ctx.lineTo(x - 4 * Math.cos(a + 0.6), y - 4 * Math.sin(a + 0.6));
    ctx.closePath();
    ctx.fill();
  };
  const vel = (u: number, v: number) => ({ du: p.f * v - p.k * u, dv: -p.f * u - p.k * v });
  if (cls.kind === "frozen") return;
  if (cls.rotation === "none") {
    for (let a = 0; a < 8; a++) {
      const th = (a / 8) * Math.PI * 2 + Math.PI / 8;
      const u = R * 0.95 * Math.cos(th);
      const v = R * 0.95 * Math.sin(th);
      ctx.beginPath();
      ctx.moveTo(X(u), Y(v));
      ctx.lineTo(X(0), Y(0));
      ctx.stroke();
      const d = vel(u * 0.5, v * 0.5);
      mark(u * 0.5, v * 0.5, d.du, d.dv);
    }
    return;
  }
  if (p.k === 0) {
    for (const rad of [0.33, 0.66, 0.99].map((x) => x * R)) {
      ctx.beginPath();
      ctx.arc(X(0), Y(0), rad * (X(1) - X(0)), 0, Math.PI * 2);
      ctx.stroke();
      for (const th of [Math.PI / 4, (5 * Math.PI) / 4]) {
        const u = rad * Math.cos(th);
        const v = rad * Math.sin(th);
        const d = vel(u, v);
        mark(u, v, d.du, d.dv);
      }
    }
    return;
  }
  // Spirals: w(t) = w0 e^{-(k + i f) t} from three starting points on the rim.
  const T = inertialPeriod(p.f)!;
  const tMax = Math.min(8 * T, Math.log(R / 0.02) / Math.max(p.k, 1e-9));
  const steps = 360;
  for (let a = 0; a < 3; a++) {
    const th = (a / 3) * Math.PI * 2 + 0.3;
    const w0 = { re: R * 0.97 * Math.cos(th), im: R * 0.97 * Math.sin(th) };
    ctx.beginPath();
    for (let s = 0; s <= steps; s++) {
      const t = (s / steps) * tMax;
      const m = decayFactor(p, t);
      const u = w0.re * m.re - w0.im * m.im;
      const v = w0.re * m.im + w0.im * m.re;
      if (s === 0) ctx.moveTo(X(u), Y(v));
      else ctx.lineTo(X(u), Y(v));
    }
    ctx.stroke();
    for (const frac of [0.04, 0.16]) {
      const t = frac * tMax;
      const m = decayFactor(p, t);
      const u = w0.re * m.re - w0.im * m.im;
      const v = w0.re * m.im + w0.im * m.re;
      const d = vel(u, v);
      mark(u, v, d.du, d.dv);
    }
  }
}

export type ComplexRun = {
  params: FlowParams;
  color: string;
  /** Recent eigenvalue positions (k, f) while a control moves, oldest first. */
  ghosts: { k: number; f: number }[];
};

export type ComplexInput = {
  runs: ComplexRun[];
  stable: string;
  unstable: string;
  axisRe: string;
  axisIm: string;
  /** Label each eigenvalue with its eigenvector (single view). */
  vectors: boolean;
  valueText: (run: ComplexRun) => string;
  fontPx: number;
};

export const RE_MIN = -0.2;
export const RE_MAX = 0.05;
export const IM_MAX = 0.6;

export function drawComplexPlane(ctx: CanvasRenderingContext2D, w: number, h: number, input: ComplexInput): void {
  ctx.clearRect(0, 0, w, h);
  const fs = input.fontPx;
  const pad = { l: fs * 2.8, r: fs * 0.8, t: fs * 0.6, b: fs * 2.4 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;
  const X = (re: number) => pad.l + ((re - RE_MIN) / (RE_MAX - RE_MIN)) * pw;
  const Y = (im: number) => pad.t + ph / 2 - (im / IM_MAX) * (ph / 2);
  // Stable and unstable halves.
  ctx.fillStyle = "rgba(70, 200, 140, 0.10)";
  ctx.fillRect(pad.l, pad.t, X(0) - pad.l, ph);
  ctx.fillStyle = "rgba(255, 93, 115, 0.10)";
  ctx.fillRect(X(0), pad.t, pad.l + pw - X(0), ph);
  ctx.font = font(fs * 0.74, 600);
  ctx.fillStyle = "rgba(120, 220, 170, 0.8)";
  ctx.textAlign = "left";
  ctx.fillText(input.stable, pad.l + 6, pad.t + fs * 0.95);
  ctx.fillStyle = "rgba(255, 140, 155, 0.85)";
  ctx.textAlign = "right";
  ctx.fillText(input.unstable, pad.l + pw - 4, pad.t + fs * 0.95);
  // Grid and ticks.
  ctx.lineWidth = 1;
  ctx.font = font(fs * 0.74);
  ctx.fillStyle = COLORS.muted;
  for (const re of [-0.2, -0.15, -0.1, -0.05, 0, 0.05]) {
    ctx.strokeStyle = re === 0 ? "rgba(240, 248, 255, 0.85)" : "rgba(120, 170, 215, 0.13)";
    ctx.lineWidth = re === 0 ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(X(re), pad.t);
    ctx.lineTo(X(re), pad.t + ph);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillText(re.toString().replace("-", "−"), X(re), pad.t + ph + fs * 0.95);
  }
  for (const im of [-0.5, -0.25, 0, 0.25, 0.5]) {
    ctx.strokeStyle = im === 0 ? "rgba(200, 225, 245, 0.45)" : "rgba(120, 170, 215, 0.13)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.l, Y(im));
    ctx.lineTo(pad.l + pw, Y(im));
    ctx.stroke();
    ctx.textAlign = "right";
    ctx.fillText(im.toString().replace("-", "−"), pad.l - fs * 0.3, Y(im) + fs * 0.3);
  }
  ctx.fillStyle = COLORS.ink;
  ctx.font = font(fs * 0.82, 600);
  ctx.textAlign = "center";
  ctx.fillText(input.axisRe, pad.l + pw / 2, pad.t + ph + fs * 2.05);
  ctx.save();
  ctx.translate(pad.l - fs * 2.3, pad.t + ph / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(input.axisIm, 0, 0);
  ctx.restore();

  const clampRe = (re: number) => Math.max(RE_MIN, Math.min(RE_MAX, re));
  input.runs.forEach((run, idx) => {
    // Ghost trail of earlier positions.
    run.ghosts.forEach((g, i) => {
      const a = ((i + 1) / (run.ghosts.length + 1)) * 0.45;
      ctx.fillStyle = run.color;
      ctx.globalAlpha = a;
      for (const sgn of [1, -1]) {
        ctx.beginPath();
        ctx.arc(X(clampRe(-g.k)), Y(sgn * g.f), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
    const { k, f } = run.params;
    const xr = X(clampRe(-k));
    // Dashed guides from the imaginary axis: the distance is k.
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = run.color;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.2;
    for (const sgn of [1, -1]) {
      ctx.beginPath();
      ctx.moveTo(X(0), Y(sgn * f));
      ctx.lineTo(xr, Y(sgn * f));
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    for (const sgn of [1, -1]) {
      const y = Y(sgn * f);
      const glow = ctx.createRadialGradient(xr, y, 0, xr, y, 15);
      glow.addColorStop(0, run.color);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(xr, y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = run.color;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(xr, y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.font = font(fs * 0.8, 700);
    ctx.fillStyle = run.color;
    const labelLeft = xr > pad.l + pw * 0.55;
    ctx.textAlign = labelLeft ? "right" : "left";
    const lx = labelLeft ? xr - 12 : xr + 12;
    if (input.vectors) {
      // λ = -k + f i belongs to (1, i), λ = -k - f i to (1, -i): the labels swap with the hemisphere.
      // Several runs share a point in a comparison: stack their labels.
      const dy = 8 + idx * fs * 1.0;
      ctx.fillText("(1, i)", lx, Y(f) - dy);
      ctx.fillText("(1, −i)", lx, Y(-f) - dy);
    }
    const value = input.valueText(run);
    ctx.font = font(fs * 0.78, 600);
    ctx.fillText(value, lx, Y(Math.abs(f)) + (idx + 1) * fs * 1.05 + 6);
  });
}

export type ChartRun = { color: string; history: Series; label: string };

export type ChartInput = {
  from: number;
  to: number;
  t: number;
  /** Components: u, v and speed of one run, or u (solid) and speed (dashed) of every run in a comparison. */
  single: boolean;
  runs: ChartRun[];
  /** Shaded interval of the storm at the buoy, if any. */
  storm: { from: number; to: number } | null;
  labels: { u: string; v: string; speed: string; axisT: string };
  fontPx: number;
};

export function drawChart(ctx: CanvasRenderingContext2D, w: number, h: number, input: ChartInput): void {
  ctx.clearRect(0, 0, w, h);
  const fs = input.fontPx;
  const pad = { l: fs * 2.6, r: fs * 0.8, t: fs * 1.6, b: fs * 2.1 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;
  let ymax = 1.2;
  for (const r of input.runs) for (let i = 0; i < r.history.n; i++) ymax = Math.max(ymax, Math.hypot(r.history.u[i], r.history.v[i]) * 1.1);
  ymax = Math.ceil(ymax / 0.4) * 0.4;
  const ymin = -ymax;
  const X = (t: number) => pad.l + ((t - input.from) / (input.to - input.from)) * pw;
  const Y = (v: number) => pad.t + ((ymax - v) / (ymax - ymin)) * ph;
  if (input.storm) {
    ctx.fillStyle = "rgba(255, 93, 115, 0.10)";
    const a = X(Math.max(input.from, input.storm.from));
    const b = X(Math.min(input.to, input.storm.to));
    if (b > a) ctx.fillRect(a, pad.t, b - a, ph);
  }
  ctx.lineWidth = 1;
  ctx.font = font(fs * 0.74);
  ctx.fillStyle = COLORS.muted;
  const tStep = (input.to - input.from) > 60 ? 12 : 6;
  for (let t = Math.ceil(input.from / tStep) * tStep; t <= input.to; t += tStep) {
    ctx.strokeStyle = t === 0 ? "rgba(240, 248, 255, 0.5)" : "rgba(120, 170, 215, 0.12)";
    ctx.beginPath();
    ctx.moveTo(X(t), pad.t);
    ctx.lineTo(X(t), pad.t + ph);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillText(t.toString().replace("-", "−"), X(t), pad.t + ph + fs * 0.95);
  }
  const yStep = ymax > 2 ? 1 : 0.4;
  for (let v = ymin; v <= ymax + 1e-9; v += yStep) {
    const vv = Math.round(v * 10) / 10;
    ctx.strokeStyle = vv === 0 ? "rgba(200, 225, 245, 0.45)" : "rgba(120, 170, 215, 0.12)";
    ctx.beginPath();
    ctx.moveTo(pad.l, Y(vv));
    ctx.lineTo(pad.l + pw, Y(vv));
    ctx.stroke();
    ctx.textAlign = "right";
    ctx.fillText(vv.toString().replace("-", "−"), pad.l - fs * 0.3, Y(vv) + fs * 0.3);
  }
  ctx.fillStyle = COLORS.ink;
  ctx.font = font(fs * 0.8, 600);
  ctx.textAlign = "right";
  ctx.fillText(input.labels.axisT, pad.l + pw, pad.t + ph + fs * 1.95);

  const line = (s: Series, pick: (i: number) => number, color: string, width: number, dash: number[] = []) => {
    if (s.n < 2) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(X(s.t[0]), Y(pick(0)));
    for (let i = 1; i < s.n; i++) ctx.lineTo(X(s.t[i]), Y(pick(i)));
    ctx.stroke();
    ctx.setLineDash([]);
  };
  const legend: [string, string][] = [];
  if (input.single && input.runs[0]) {
    const s = input.runs[0].history;
    line(s, (i) => s.u[i], COLORS.cyan, 1.8);
    line(s, (i) => s.v[i], "#c58bff", 1.8);
    line(s, (i) => Math.hypot(s.u[i], s.v[i]), COLORS.orange, 2.4);
    legend.push([input.labels.u, COLORS.cyan], [input.labels.v, "#c58bff"], [input.labels.speed, COLORS.orange]);
  } else {
    for (const r of input.runs) {
      const s = r.history;
      line(s, (i) => Math.hypot(s.u[i], s.v[i]), r.color, 1.4, [5, 4]);
      line(s, (i) => s.u[i], r.color, 2);
      legend.push([r.label, r.color]);
    }
  }
  // Cursor.
  ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(X(input.t), pad.t);
  ctx.lineTo(X(input.t), pad.t + ph);
  ctx.stroke();
  // Legend across the top.
  ctx.font = font(fs * 0.78, 600);
  ctx.textAlign = "left";
  let lx = pad.l;
  for (const [text, color] of legend) {
    ctx.fillStyle = color;
    ctx.fillRect(lx, pad.t - fs * 0.85, fs * 1.1, 3);
    ctx.fillText(text, lx + fs * 1.4, pad.t - fs * 0.55);
    lx += fs * 1.4 + ctx.measureText(text).width + fs * 1.2;
  }
  if (!input.single) {
    // Line styles of a comparison: solid = u, dashed = speed.
    ctx.fillStyle = COLORS.muted;
    ctx.strokeStyle = COLORS.muted;
    ctx.font = font(fs * 0.74);
    for (const [text, dash] of [[input.labels.u, []], [input.labels.speed, [4, 3]]] as [string, number[]][]) {
      ctx.lineWidth = 1.6;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(lx, pad.t - fs * 0.75);
      ctx.lineTo(lx + fs * 1.4, pad.t - fs * 0.75);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillText(text, lx + fs * 1.7, pad.t - fs * 0.55);
      lx += fs * 1.7 + ctx.measureText(text).width + fs * 1.0;
    }
  }
}
