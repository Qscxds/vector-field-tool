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

// ---------------------------------------------------------------------------------------------
// Round 15 (AD): the lecture mode's pictures. One phase portrait for every run of a comparison
// (one clock, one fixed scale, one start (1, 0)), the eigenvalues on a complex plane whose real
// axis is stretched so that −k = −0.01 or −0.03 is visibly off the imaginary axis. Runs differ by
// colour AND line style AND marker shape AND a text label, never by hue alone (projectors wash
// colours out).

/** Line styles of the runs: solid, dashed, dotted. */
export const LINE_DASHES: readonly (readonly number[])[] = [[], [13, 8], [2.5, 6.5]];
export type MarkerShape = "disc" | "ring" | "square";
/** Marker shapes of the runs. */
export const MARKERS: readonly MarkerShape[] = ["disc", "ring", "square"];

function drawMarker(ctx: CanvasRenderingContext2D, shape: MarkerShape, x: number, y: number, r: number, color: string): void {
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.fillStyle = color;
  ctx.beginPath();
  if (shape === "square") ctx.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
  else ctx.arc(x, y, r, 0, Math.PI * 2);
  if (shape === "ring") {
    ctx.fillStyle = "#061a2e";
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = color;
    ctx.stroke();
    return;
  }
  ctx.fill();
  ctx.stroke();
}

/** How far a marker of size r reaches from its centre, its outline included (a square's edge midpoint). */
function markerOuter(shape: MarkerShape, r: number): number {
  return shape === "square" ? 0.9 * r + 1 : shape === "ring" ? r + 1.6 : r + 1;
}

/** How far a marker of size r reaches in any direction (a square's corner). */
function markerReach(shape: MarkerShape, r: number): number {
  return shape === "square" ? 0.9 * Math.SQRT2 * r + 1 : markerOuter(shape, r);
}

/** The common marker size of the lecture's pictures, in units of the font size. */
const LECTURE_MARKER = 0.62;

/**
 * Sizes for markers drawn at ONE point (all lecture runs start at (1, 0); scene 6's eigenvalues
 * coincide), drawn largest first: each marker's colour shows outside the previous one's outline,
 * computed from the shapes' real extents (drawMarker: a disc's 2 px white edge, a ring's 3.2 px band
 * around a dark fill, a square of half-side 0.9 r with a 1 px white edge).
 */
function nestedMarkerSizes(shapes: readonly MarkerShape[], fs: number): number[] {
  const sizes: number[] = [];
  const band = Math.max(3, fs * 0.25);
  let outer = 0;
  shapes.forEach((shape, i) => {
    let r = fs * LECTURE_MARKER;
    if (i > 0) {
      // The ring's colour is its band (r - 1.6 .. r + 1.6): it starts a small dark gap outside.
      r = shape === "square" ? (outer + 1 + band) / 0.9 : shape === "ring" ? outer + 1.6 + 1.5 : outer + 1 + band;
    }
    sizes.push(r);
    outer = markerOuter(shape, r);
  });
  return sizes;
}

/** Text with a dark halo, readable over curves and grid. */
function haloText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string): void {
  ctx.lineJoin = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(2, 10, 20, 0.92)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function arrowHead(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, size: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - size * Math.cos(angle - 0.45), y - size * Math.sin(angle - 0.45));
  ctx.lineTo(x - size * Math.cos(angle + 0.45), y - size * Math.sin(angle + 0.45));
  ctx.closePath();
  ctx.fill();
}

export type LecturePhaseRun = {
  color: string;
  dash: readonly number[];
  marker: MarkerShape;
  label: string;
  history: Series;
  now: { u: number; v: number };
  /** Decay focus: the circle |w| = R(t) through the run's point, with its label. */
  ring: { r: number; label: string } | null;
  /** Direction focus: the initial tangent (u′(0), v′(0)) drawn at the start, with its label. */
  tangent: { du: number; dv: number; label: string } | null;
};

export type LecturePhaseInput = {
  runs: LecturePhaseRun[];
  /** Half the range of both axes, m/s: fixed, one scale for every run and every frame. */
  range: number;
  start: { u: number; v: number; label: string };
  axisU: string;
  axisV: string;
  /** "t = 12.00 h", drawn large in the corner. */
  clock: string;
  fontPx: number;
};

/** Hours of the initial rate drawn as the tangent arrow's length: |v′(0)| · 2 h in m/s. */
const TANGENT_HOURS = 2;

export function drawLecturePhase(ctx: CanvasRenderingContext2D, w: number, h: number, input: LecturePhaseInput): void {
  ctx.clearRect(0, 0, w, h);
  const fs = input.fontPx;
  const pad = { l: fs * 3.4, r: fs * 0.8, t: fs * 0.5, b: fs * 3.0 };
  const size = Math.max(10, Math.min(w - pad.l - pad.r, h - pad.t - pad.b));
  const x0 = pad.l + (w - pad.l - pad.r - size) / 2;
  const y0 = pad.t + (h - pad.t - pad.b - size) / 2;
  const R = input.range;
  const S = size / (2 * R);
  const X = (u: number) => x0 + size / 2 + u * S;
  const Y = (v: number) => y0 + size / 2 - v * S;

  ctx.fillStyle = "rgba(4, 18, 34, 0.6)";
  ctx.fillRect(x0, y0, size, size);
  ctx.lineWidth = 1;
  ctx.font = font(fs * 0.9, 600);
  ctx.fillStyle = "#cfe2f2";
  const minor = 0.25;
  for (let i = -Math.round(R / minor); i <= Math.round(R / minor); i++) {
    const g = i * minor;
    const axis = i === 0;
    ctx.strokeStyle = axis ? "rgba(225, 240, 252, 0.7)" : i % 2 === 0 ? "rgba(120, 170, 215, 0.2)" : "rgba(120, 170, 215, 0.09)";
    ctx.lineWidth = axis ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(X(g), y0);
    ctx.lineTo(X(g), y0 + size);
    ctx.moveTo(x0, Y(g));
    ctx.lineTo(x0 + size, Y(g));
    ctx.stroke();
    if (i % 2 === 0) {
      const label = (Math.round(g * 100) / 100).toString().replace("-", "−");
      ctx.textAlign = "center";
      ctx.fillText(label, X(g), y0 + size + fs * 1.15);
      ctx.textAlign = "right";
      ctx.fillText(label, x0 - fs * 0.35, Y(g) + fs * 0.32);
    }
  }
  ctx.fillStyle = "#f1f6fb";
  ctx.font = font(fs * 0.95, 700);
  ctx.textAlign = "center";
  ctx.fillText(input.axisU, x0 + size / 2, y0 + size + fs * 2.45);
  ctx.save();
  ctx.translate(x0 - fs * 2.75, y0 + size / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(input.axisV, 0, 0);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, size, size);
  ctx.clip();

  // Decay focus: the circles |w| = R(t), one per run, through the run's current point.
  input.runs.forEach((r) => {
    if (!r.ring) return;
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    ctx.arc(X(0), Y(0), r.ring.r * S, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  });

  // The trajectories so far.
  for (const r of input.runs) {
    const s = r.history;
    if (s.n < 2) continue;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3.2;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.setLineDash(r.dash as number[]);
    ctx.beginPath();
    ctx.moveTo(X(s.u[0]), Y(s.v[0]));
    for (let i = 1; i < s.n; i++) ctx.lineTo(X(s.u[i]), Y(s.v[i]));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Direction focus: the initial tangents at the start.
  ctx.font = font(fs * 0.95, 700);
  input.runs.forEach((r) => {
    if (!r.tangent) return;
    const { du, dv } = r.tangent;
    const ax = X(input.start.u);
    const ay = Y(input.start.v);
    const bx = X(input.start.u + du * TANGENT_HOURS);
    const by = Y(input.start.v + dv * TANGENT_HOURS);
    ctx.strokeStyle = r.color;
    ctx.fillStyle = r.color;
    ctx.lineWidth = 3.4;
    ctx.setLineDash(r.dash as number[]);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.setLineDash([]);
    arrowHead(ctx, bx, by, Math.atan2(by - ay, bx - ax), fs * 1.1);
    ctx.textAlign = "right";
    haloText(ctx, r.tangent.label, bx - fs * 0.7, by + (by > ay ? fs * 1.3 : -fs * 0.45), r.color);
  });

  // Where each run is now. Every run starts at (1, 0): where markers coincide, a later run's marker
  // grows to show around the earlier ones (nestedMarkerSizes) and shrinks back to the common size as
  // the runs separate; drawn last index first, so an earlier run is always on top.
  const pts = input.runs.map((r) => ({ x: X(r.now.u), y: Y(r.now.v) }));
  const nested = nestedMarkerSizes(input.runs.map((r) => r.marker), fs);
  const sizes = input.runs.map((r, i) => {
    let d = Infinity;
    for (let j = 0; j < i; j++) d = Math.min(d, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y));
    const w = Math.max(0, Math.min(1, 1 - d / markerReach(r.marker, nested[i])));
    return fs * LECTURE_MARKER + (nested[i] - fs * LECTURE_MARKER) * w;
  });
  for (let i = input.runs.length - 1; i >= 0; i--) drawMarker(ctx, input.runs[i].marker, pts[i].x, pts[i].y, sizes[i], input.runs[i].color);
  // The start (1, 0): a white outline around the markers that are still at it (all of them at t = 0),
  // shrinking to a small circle as they leave.
  const startX = X(input.start.u);
  const startY = Y(input.start.v);
  let startR = fs * 0.6;
  input.runs.forEach((r, i) => {
    const d = Math.hypot(pts[i].x - startX, pts[i].y - startY);
    startR = Math.max(startR, markerReach(r.marker, sizes[i]) + 1.2 + fs * 0.2 - d);
  });
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(startX, startY, startR, 0, Math.PI * 2);
  ctx.stroke();

  // Ring labels, after the curves so that they stay readable.
  ctx.font = font(fs * 0.92, 700);
  ctx.textAlign = "left";
  input.runs.forEach((r, i) => {
    if (!r.ring) return;
    const a = Math.PI / 4;
    const rx = X(r.ring.r * Math.cos(a)) + fs * 0.4;
    const ry = Y(r.ring.r * Math.sin(a)) - fs * 0.2 + i * fs * 1.25;
    haloText(ctx, r.ring.label, rx, ry, r.color);
  });
  ctx.restore();

  // Legend (top left, outside the unit circle) and the clock (top right).
  const lineH = fs * 1.45;
  const rows = input.runs.length + 1;
  ctx.font = font(fs * 0.95, 700);
  let legendW = 0;
  for (const r of input.runs) legendW = Math.max(legendW, ctx.measureText(r.label).width);
  legendW = Math.max(legendW, ctx.measureText(input.start.label).width) + fs * 3.6;
  const lx = x0 + fs * 0.5;
  const ly = y0 + fs * 0.5;
  ctx.fillStyle = "rgba(3, 14, 26, 0.86)";
  ctx.strokeStyle = "rgba(120, 170, 215, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.rect(lx, ly, legendW, rows * lineH + fs * 0.4);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "left";
  input.runs.forEach((r, i) => {
    const y = ly + fs * 0.2 + (i + 0.5) * lineH;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.setLineDash(r.dash as number[]);
    ctx.beginPath();
    ctx.moveTo(lx + fs * 0.5, y);
    ctx.lineTo(lx + fs * 2.5, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = r.color;
    ctx.fillText(r.label, lx + fs * 3.0, y + fs * 0.34);
  });
  const sy = ly + fs * 0.2 + (input.runs.length + 0.5) * lineH;
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(lx + fs * 1.5, sy, fs * 0.45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#f1f6fb";
  ctx.fillText(input.start.label, lx + fs * 3.0, sy + fs * 0.34);

  ctx.font = font(fs * 1.5, 800);
  ctx.textAlign = "right";
  haloText(ctx, input.clock, x0 + size - fs * 0.5, y0 + fs * 1.7, "#ffffff");
}

export type LectureComplexRun = {
  color: string;
  marker: MarkerShape;
  /** λ = re ± im i (im = |f| >= 0). */
  re: number;
  im: number;
  /** The run's label beside its upper eigenvalue (null: not labelled, e.g. a coincident pair). */
  label: string | null;
};

export type LectureComplexInput = {
  runs: LectureComplexRun[];
  focus: "decay" | "period" | "direction";
  axisRe: string;
  axisIm: string;
  stable: string;
  unstable: string;
  /** One label for eigenvalues every run shares (direction focus), else null. */
  shared: string | null;
  fontPx: number;
};

/** The lecture's complex plane: Re λ from −0.05 to 0.02 (stretched: k is small), Im λ within ±0.55, 1/h. */
export const LECTURE_RE_MIN = -0.05;
export const LECTURE_RE_MAX = 0.02;
export const LECTURE_IM_MAX = 0.55;

export function drawLectureComplex(ctx: CanvasRenderingContext2D, w: number, h: number, input: LectureComplexInput): void {
  ctx.clearRect(0, 0, w, h);
  const fs = input.fontPx;
  const pad = { l: fs * 3.4, r: fs * 0.8, t: fs * 0.5, b: fs * 3.0 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;
  if (pw < 10 || ph < 10) return;
  const X = (re: number) => pad.l + ((re - LECTURE_RE_MIN) / (LECTURE_RE_MAX - LECTURE_RE_MIN)) * pw;
  const Y = (im: number) => pad.t + ph / 2 - (im / LECTURE_IM_MAX) * (ph / 2);

  ctx.fillStyle = "rgba(70, 200, 140, 0.12)";
  ctx.fillRect(pad.l, pad.t, X(0) - pad.l, ph);
  ctx.fillStyle = "rgba(255, 93, 115, 0.12)";
  ctx.fillRect(X(0), pad.t, pad.l + pw - X(0), ph);
  // The halves are named at the bottom: the eigenvalues' labels live in the upper half.
  ctx.font = font(fs * 0.85, 700);
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(140, 230, 185, 0.95)";
  ctx.fillText(input.stable, pad.l + fs * 0.4, pad.t + ph - fs * 0.45);
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(255, 160, 172, 0.95)";
  ctx.fillText(input.unstable, pad.l + pw - fs * 0.3, pad.t + ph - fs * 0.45);

  ctx.font = font(fs * 0.85, 600);
  ctx.fillStyle = "#cfe2f2";
  for (let i = Math.round(LECTURE_RE_MIN * 100); i <= Math.round(LECTURE_RE_MAX * 100); i++) {
    const re = i / 100;
    ctx.strokeStyle = i === 0 ? "rgba(240, 248, 255, 0.9)" : "rgba(120, 170, 215, 0.16)";
    ctx.lineWidth = i === 0 ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(X(re), pad.t);
    ctx.lineTo(X(re), pad.t + ph);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillText(re.toFixed(2).replace("-", "−"), X(re), pad.t + ph + fs * 1.15);
  }
  for (let i = -5; i <= 5; i++) {
    const im = i / 10;
    ctx.strokeStyle = i === 0 ? "rgba(225, 240, 252, 0.6)" : "rgba(120, 170, 215, 0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.l, Y(im));
    ctx.lineTo(pad.l + pw, Y(im));
    ctx.stroke();
    if (i % 2 === 0 || i === 5 || i === -5) {
      ctx.textAlign = "right";
      ctx.fillText(im.toFixed(1).replace("-", "−"), pad.l - fs * 0.35, Y(im) + fs * 0.32);
    }
  }
  ctx.fillStyle = "#f1f6fb";
  ctx.font = font(fs * 0.95, 700);
  ctx.textAlign = "center";
  ctx.fillText(input.axisRe, pad.l + pw / 2, pad.t + ph + fs * 2.45);
  ctx.save();
  ctx.translate(pad.l - fs * 2.75, pad.t + ph / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(input.axisIm, 0, 0);
  ctx.restore();

  const clampRe = (re: number) => Math.max(LECTURE_RE_MIN, Math.min(LECTURE_RE_MAX, re));
  const n = input.runs.length;

  // The emphasis: horizontal arrows from the imaginary axis to Re λ = −k (decay), vertical bars from
  // the real axis to |Im λ| = |f| side by side (period).
  input.runs.forEach((r, i) => {
    ctx.strokeStyle = r.color;
    ctx.fillStyle = r.color;
    ctx.lineWidth = 2.6;
    ctx.setLineDash(LINE_DASHES[i % LINE_DASHES.length] as number[]);
    if (input.focus === "decay" && r.re < 0) {
      for (const sgn of [1, -1]) {
        const y = Y(sgn * r.im);
        ctx.beginPath();
        ctx.moveTo(X(0), y);
        ctx.lineTo(X(clampRe(r.re)) + fs * 0.75, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      for (const sgn of [1, -1]) arrowHead(ctx, X(clampRe(r.re)) + fs * 0.7, Y(sgn * r.im), Math.PI, fs * 0.8);
    } else if (input.focus === "period") {
      const x = X(clampRe(r.re)) + (i - (n - 1) / 2) * fs * 0.75;
      ctx.beginPath();
      ctx.moveTo(x, Y(0));
      ctx.lineTo(x, Y(r.im) + fs * 0.7);
      ctx.stroke();
      ctx.setLineDash([]);
      arrowHead(ctx, x, Y(r.im) + fs * 0.65, -Math.PI / 2, fs * 0.75);
    }
    ctx.setLineDash([]);
  });

  // The eigenvalues, the conjugate pair of each run. A coincident pair (direction focus): the later
  // run's marker is larger and drawn first, so that every marker stays visible inside the next one.
  const order = input.runs.map((_, i) => i);
  if (input.focus === "direction") order.reverse();
  const nested = nestedMarkerSizes(input.runs.map((r) => r.marker), fs);
  for (const i of order) {
    const r = input.runs[i];
    const size = input.focus === "direction" ? nested[i] : fs * LECTURE_MARKER;
    for (const sgn of [1, -1]) drawMarker(ctx, r.marker, X(clampRe(r.re)), Y(sgn * r.im), size, r.color);
  }

  ctx.font = font(fs * 0.95, 700);
  if (input.shared && n > 0) {
    const r = input.runs[0];
    ctx.textAlign = "center";
    haloText(ctx, input.shared, X(clampRe(r.re)), Y(r.im) - fs * 1.5, "#ffffff");
    return;
  }
  input.runs.forEach((r, i) => {
    if (!r.label) return;
    const x = X(clampRe(r.re));
    if (input.focus === "decay" && r.re < 0) {
      ctx.textAlign = "center";
      haloText(ctx, r.label, (x + X(0)) / 2, Y(r.im) - fs * (0.9 + 1.3 * i), r.color);
    } else {
      ctx.textAlign = "left";
      haloText(ctx, r.label, x + fs * (1.0 + 0.4 * n), Y(r.im) + fs * 0.35 - (input.focus === "decay" ? fs * 1.3 * i : 0), r.color);
    }
  });
}
