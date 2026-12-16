/**
 * Round 17 (AF), redrawn in round 18 (AG): the Ekman views' pictures on a canvas, in the style of the
 * final slides (slide 7's column, slide 11's eigenvalues): white ground, the sea surface as a light teal
 * disc, the wind navy, the currents teal, the total flow rust. Browser only; every number comes from
 * lib/ocean/ekman-lab, the body's scale and place from lib/ocean/column.
 *
 * The column is a rigid body: its rim is always 5 cm/s and its depth always 200 m, whatever the sliders
 * and the camera do. What turns or zooms moves without a jump: the names go round with their arrows,
 * the axis fades as it is looked at end-on.
 */
import {
  COLUMN_DEPTH,
  COLUMN_HEIGHT,
  columnFrame,
  depthStep,
  DISC_FLOW,
  DISC_SPEED,
  DISC_WIND,
  place,
  scaleMarks,
  sharedLine,
  tipName,
  type Camera,
  type Point,
} from "@/lib/ocean/column";
import { modesFrame, type ModeRow } from "@/lib/ocean/ekman-lab";
import { chooseTicks } from "@/lib/render/ticks";
import type { C } from "@/lib/ocean/physics";
import { INK, TONE_COLOR } from "./charts";

const FONT = 'Arial, "Helvetica Neue", Helvetica, "PingFang SC", "Microsoft YaHei", sans-serif';
const TEAL = TONE_COLOR.teal;
const RUST = TONE_COLOR.rust;
const NAVY = INK.navy;
/** Arrows drawn down the column. */
const ARROWS = 14;
/** How far the tilted sea's rim drops, disc radii per cm per 100 km: far too steep, to be seen at all. */
const TILT_DROP = 0.06;

export type ColumnLabels = {
  wind: string;
  surface: string;
  total: string;
  north: string;
  east: string;
  /** A mark of the scale line: "5 cm/s" at the rim. */
  scale: (cmPerSecond: number) => string;
  /** Written below the wind-stop layer (still water, or the sea floor); null where there is no layer. */
  below: string | null;
  depthTick: (metres: number) => string;
  /** "d = 52 m" beside the column, or null. */
  d: string | null;
  /** Centred in the picture when there is no current to draw (the equator). */
  empty: string | null;
};

export type ColumnOptions = {
  camera: Camera;
  /** The current at a depth (m, ≥ 0), m/s; null draws the empty column. */
  at: ((depth: number) => C) | null;
  /** The current is drawn down to here (m): the wind-stop layer's bottom H, where it vanishes. */
  bottom: number;
  /** What is below the layer is solid ground, not still water: a tilted sea would push water there too. */
  floor?: boolean;
  /** A dashed curve and surface arrow at the same scale: the slides' case, or the current at the stop. */
  dashed?: ((depth: number) => C) | null;
  /** A dotted curve and surface arrow: the current that gravity keeps going on a tilted sea. */
  dotted?: ((depth: number) => C) | null;
  /** The sea's fall toward the north, cm per 100 km. */
  tilt?: number;
  /** A depth to highlight, m. */
  probe?: number | null;
  /** The Ekman depth for a mark, m. */
  d?: number | null;
  /** The wind's speed, m/s, and whether it still blows (a stopped wind is dashed). */
  wind: { speed: number; blows: boolean };
  /** The total flow, m²/s, or null. */
  total?: C | null;
  /** 1 where the currents turn right of the wind (the north), −1 where they turn left. */
  turn: 1 | -1;
  labels: ColumnLabels;
};

function arrow(ctx: CanvasRenderingContext2D, a: Point, b: Point, head: number, color: string, width: number, dash: number[] = []): void {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  if (len < 1.5) return;
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  const hd = Math.min(head, len * 0.45);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x - ux * hd * 0.7, b.y - uy * hd * 0.7);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x - ux * hd - uy * hd * 0.42, b.y - uy * hd + ux * hd * 0.42);
  ctx.lineTo(b.x - ux * hd + uy * hd * 0.42, b.y - uy * hd - ux * hd * 0.42);
  ctx.closePath();
  ctx.fill();
}

function label(ctx: CanvasRenderingContext2D, text: string, p: Point, fs: number, color: string, align: CanvasTextAlign, baseline: CanvasTextBaseline, weight = 700): void {
  ctx.font = `${weight} ${0.85 * fs}px ${FONT}`;
  // Kept inside the canvas: a label near the edge slides in rather than being cut off.
  const width = ctx.measureText(text).width;
  const canvasW = ctx.canvas.width / (ctx.getTransform().a || 1);
  const x0 = align === "center" ? p.x - width / 2 : align === "right" || align === "end" ? p.x - width : p.x;
  const shift = Math.max(0, 3 - x0) - Math.max(0, x0 + width - (canvasW - 3));
  p = { x: p.x + shift, y: p.y };
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.lineWidth = Math.max(2, fs * 0.28);
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineJoin = "round";
  ctx.strokeText(text, p.x, p.y);
  ctx.fillStyle = color;
  ctx.fillText(text, p.x, p.y);
}

/** The water column: surface disc, depth ruler, an arrow per depth, the spiral of their tips. */
export function drawColumn(ctx: CanvasRenderingContext2D, w: number, h: number, fs: number, o: ColumnOptions): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  const cam = o.camera;
  const frame = columnFrame(w, h, cam, { x: fs * 1.2, top: fs * 1.5, bottom: fs * 0.6 });
  const at3 = (east: number, north: number, up: number): Point => place(frame, cam, east, north, up);
  const zOf = (depth: number) => -(depth / COLUMN_DEPTH) * COLUMN_HEIGHT;
  const cosPitch = Math.cos((cam.pitch * Math.PI) / 180);
  // The ruler and the axis shrink to a point seen from above: they fade out on the way there.
  const upright = Math.min(1, Math.max(0, (cosPitch - 0.08) / 0.25));
  const tipAt = (W: C, depth: number): Point => at3(W.re / DISC_SPEED, W.im / DISC_SPEED, zOf(depth));
  const ring = (up: number, r: number, drop = 0): Point[] => {
    const pts: Point[] = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * 2 * Math.PI;
      pts.push(at3(r * Math.cos(a), r * Math.sin(a), up - drop * r * Math.sin(a)));
    }
    return pts;
  };
  const path = (pts: readonly Point[]) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  };
  const line = (a: Point, b: Point) => {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };
  const layer = o.labels.below !== null;
  const shown = Math.min(o.bottom, COLUMN_DEPTH);
  const restBelow = layer && shown < COLUMN_DEPTH;
  // The body's outline: the sides stand one radius left and right of the axis for every camera.
  const xL = frame.cx - frame.scale;
  const xR = frame.cx + frame.scale;
  const yAt = (up: number) => frame.cy - up * cosPitch * frame.scale;
  const zEnd = zOf(COLUMN_DEPTH);
  const water = (from: number, to: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(xL, yAt(from), xR - xL, yAt(to) - yAt(from));
    path(ring(to, 1));
    ctx.fill();
  };

  // The water: a light body from the surface to 200 m (dashed below: the ocean goes on).
  water(0, zEnd, "#F3F8F8");
  if (restBelow) water(zOf(shown), zEnd, o.floor ? "#EBE6DC" : "#E4ECEE");
  ctx.strokeStyle = "#C9DEE1";
  ctx.lineWidth = 1;
  ctx.setLineDash(layer && !restBelow ? [] : [4, 4]);
  path(ring(zEnd, 1));
  ctx.stroke();
  ctx.setLineDash([]);
  line({ x: xL, y: yAt(0) }, { x: xL, y: yAt(zEnd) });
  line({ x: xR, y: yAt(0) }, { x: xR, y: yAt(zEnd) });
  if (layer) {
    // The layer's bottom, where the current vanishes.
    ctx.strokeStyle = "#93AAB3";
    ctx.lineWidth = 1.2;
    path(ring(zOf(shown), 1));
    ctx.stroke();
  }

  // The sea surface: the level disc that carries the scale, and the sea itself when it is tilted.
  const tilt = o.tilt ?? 0;
  const level = ring(0, 1);
  ctx.fillStyle = "#E3F0F0";
  ctx.strokeStyle = "#9CC3C6";
  ctx.lineWidth = 1.2;
  path(level);
  ctx.fill();
  ctx.stroke();
  if (tilt > 0) {
    path(ring(0, 1, tilt * TILT_DROP));
    ctx.fillStyle = "rgba(0,121,118,0.16)";
    ctx.fill();
    ctx.strokeStyle = TEAL;
    ctx.stroke();
  }
  const origin = at3(0, 0, 0);
  const tips = (f: (depth: number) => C, n: number): Point[] => {
    const pts: Point[] = [];
    for (let i = 0; i <= n; i++) {
      const depth = (i / n) * shown;
      pts.push(tipAt(f(depth), depth));
    }
    return pts;
  };
  const compare = (f: (depth: number) => C, dash: number[], color: string, width: number) => {
    const pts = tips(f, 160);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    path(pts);
    ctx.stroke();
    line(origin, pts[0]);
    ctx.setLineDash([]);
  };
  const at = o.at;
  // The case to compare with, behind everything that is written on the picture.
  if (at && o.dashed) compare(o.dashed, [5, 4], INK.muted, 1.2);

  const names = fs * 0.92;
  // The scale, on the surface itself: from the centre to the rim is 5 cm/s. It lies on the side away from
  // the total flow, left in the north and right in the south; zoomed in, a nearer mark takes over.
  const out = -o.turn;
  for (const m of scaleMarks(frame.scale, out < 0 ? origin.x : w - origin.x, fs)) {
    ctx.globalAlpha = m.alpha;
    ctx.strokeStyle = INK.muted;
    ctx.lineWidth = 1;
    const x = origin.x + out * m.x;
    line(origin, { x, y: origin.y });
    line({ x, y: origin.y - fs * 0.28 }, { x, y: origin.y + fs * 0.28 });
    // On the outer half of that line; zoomed out, where the line is shorter than its label, clear of the
    // arrows.
    const text = o.labels.scale(m.speed);
    ctx.font = `400 ${0.85 * names}px ${FONT}`;
    const away = Math.max(m.x * 0.7, fs * 0.4 + ctx.measureText(text).width / 2);
    label(ctx, text, { x: origin.x + out * away, y: origin.y - fs * 0.25 }, names, INK.muted, "center", "bottom", 400);
  }

  // The surface arrows and where their names go. Seen from the side the arrows lie on one line: the wind's
  // name rises above it and the total flow's sinks below it. A current that runs along the wind shares its
  // line whatever the camera does: then the two names stand beside their arrows, one on each side.
  const W0 = at ? at(0) : null;
  const surfaceTip = W0 ? tipAt(W0, 0) : origin;
  const windTip = at3(0, o.wind.speed / DISC_WIND, 0);
  const totalTip = at && o.total ? at3(o.total.re / DISC_FLOW, o.total.im / DISC_FLOW, 0) : null;
  const sinPitch = Math.sin((cam.pitch * Math.PI) / 180);
  const edgeOn = Math.max(0, 1 - sinPitch / 0.3) * fs * 1.15;
  // A name fades with its arrow: it would cover the centre when the arrow is shorter than itself.
  const visible = (tip: Point) => Math.min(1, Math.max(0, Math.hypot(tip.x - origin.x, tip.y - origin.y) / fs - 0.6));
  const shared = W0 && !o.total ? sharedLine((Math.atan2(W0.re, W0.im) * 180) / Math.PI) * visible(surfaceTip) : 0;
  const nameOf = (text: string, tip: Point, side: 1 | -1, beside: number, dy: number) => {
    ctx.font = `700 ${0.85 * fs}px ${FONT}`;
    const box = { w: ctx.measureText(text).width + 6, h: fs * 1.05 };
    const p = tipName(origin, tip, { w, h }, box, fs * 0.35, side, beside);
    return { text, x: p.x, y: p.y + dy, box, alpha: visible(tip) };
  };
  const inward: 1 | -1 = o.turn === 1 ? -1 : 1;
  const windName = nameOf(o.labels.wind, windTip, inward, shared, -edgeOn * (1 - shared));

  // North and east, inside the rim and off their axes, where the wind and the total flow run. A disc too
  // small for them, or so nearly edge-on that the arrows would strike them through, goes without, and one
  // under the wind's name gives way to it.
  const open = Math.min(1, Math.max(0, (frame.scale * sinPitch) / fs - 1.2));
  const mark = (text: string, p: Point) => {
    const dx = Math.max(0, Math.abs(p.x - windName.x) - windName.box.w / 2);
    const dy = Math.max(0, Math.abs(p.y - windName.y) - windName.box.h / 2);
    const clear = at ? Math.min(1, Math.max(0, (Math.hypot(dx, dy) / fs - 0.3) / 0.4)) : 1;
    ctx.globalAlpha = clear * open * Math.min(1, Math.max(0, frame.scale / fs - 4));
    label(ctx, text, p, names, INK.muted, "center", "middle", 400);
    ctx.globalAlpha = 1;
  };
  ctx.globalAlpha = 1;
  mark(o.labels.north, at3(-0.27, 0.85, 0));
  mark(o.labels.east, at3(0.85, -0.27, 0));

  // The axis, and the depths along the column's left side (inside the picture when zoomed in).
  const xRuler = Math.max(xL, fs * 4);
  ctx.globalAlpha = upright;
  if (upright > 0) {
    ctx.strokeStyle = INK.axis;
    ctx.lineWidth = 1.2;
    line(origin, at3(0, 0, zEnd));
    const step = depthStep((COLUMN_HEIGHT / COLUMN_DEPTH) * frame.scale, fs * 1.9);
    const dY = o.d != null && o.labels.d && o.d <= COLUMN_DEPTH ? yAt(zOf(o.d)) : null;
    for (let m = step; m <= COLUMN_DEPTH; m += step) {
      const y = yAt(zOf(m));
      // Set for every mark: the number's white halo leaves its own stroke behind.
      ctx.strokeStyle = INK.muted;
      ctx.lineWidth = 1;
      line({ x: xRuler - fs * 0.35, y }, { x: xRuler, y });
      // A depth's number gives way to the Ekman depth's when the two would touch.
      if (dY !== null && Math.abs(y - dY) < fs * 1.05) continue;
      label(ctx, o.labels.depthTick(-m), { x: xRuler - fs * 0.55, y }, names, INK.muted, "right", "middle", 400);
    }
    if (dY !== null && o.labels.d) {
      ctx.strokeStyle = NAVY;
      ctx.lineWidth = 1.2;
      line({ x: xRuler - fs * 0.45, y: dY }, { x: xRuler + fs * 0.45, y: dY });
      ctx.setLineDash([2, 5]);
      line({ x: xRuler + fs * 0.45, y: dY }, { x: frame.cx, y: dY });
      ctx.setLineDash([]);
      label(ctx, o.labels.d, { x: xRuler - fs * 0.55, y: dY }, names, NAVY, "right", "middle", 400);
    }
    if (restBelow && o.labels.below) {
      // On the near side of the column, halfway between the layer's bottom and 200 m: half a radius to
      // the right the near edge of a ring is √(1 − 1/4) of a radius in front of the axis.
      const front = Math.sqrt(0.75) * sinPitch * frame.scale;
      label(ctx, o.labels.below, { x: frame.cx + frame.scale / 2, y: yAt((zOf(shown) + zEnd) / 2) + front }, fs, INK.muted, "center", "middle", 400);
    }
  }
  ctx.globalAlpha = 1;

  if (!at) {
    // In the middle of the column; from above, where that is the surface centre, below the scale's label.
    if (o.labels.empty) label(ctx, o.labels.empty, { x: w / 2, y: yAt(zEnd / 2) + fs * 1.5 * (1 - upright) }, fs, INK.muted, "center", "middle");
    return;
  }

  // One arrow per depth, deepest first, fading with depth.
  for (let j = ARROWS; j >= 1; j--) {
    const depth = (j / ARROWS) * shown;
    ctx.globalAlpha = 0.3 + 0.7 * (1 - j / ARROWS);
    arrow(ctx, at3(0, 0, zOf(depth)), tipAt(at(depth), depth), fs * 0.5, TEAL, 1.6);
  }
  ctx.globalAlpha = 1;

  // The tips: the Ekman spiral.
  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 1.5;
  path(tips(at, 240));
  ctx.stroke();
  if (o.dotted) {
    ctx.lineCap = "round";
    compare(o.dotted, [0.1, 5], RUST, 2.4);
    ctx.lineCap = "butt";
  }

  // The depth looked at.
  if (o.probe != null && o.probe > 0 && o.probe <= COLUMN_DEPTH) {
    const z = zOf(o.probe);
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    path(ring(z, 0.35));
    ctx.stroke();
    ctx.setLineDash([]);
    arrow(ctx, at3(0, 0, z), tipAt(at(o.probe), o.probe), fs * 0.6, NAVY, 2.4);
  }

  // The surface: wind, surface current, total flow, each with its number.
  if (totalTip) arrow(ctx, origin, totalTip, fs * 0.75, RUST, 3);
  const pair = [
    { tip: windTip, draw: () => arrow(ctx, origin, windTip, fs * 0.8, NAVY, 3, o.wind.blows ? [] : [6, 4]) },
    { tip: surfaceTip, draw: () => arrow(ctx, origin, surfaceTip, fs * 0.75, TEAL, 3) },
  ].sort((p, q) => Math.hypot(q.tip.x - origin.x, q.tip.y - origin.y) - Math.hypot(p.tip.x - origin.x, p.tip.y - origin.y));
  // The longer one first: where both run along one line the shorter one stays in sight.
  for (const p of pair) p.draw();
  const write = (n: ReturnType<typeof nameOf>, color: string) => {
    ctx.globalAlpha = n.alpha;
    label(ctx, n.text, { x: n.x, y: n.y }, fs, color, "center", "middle");
    ctx.globalAlpha = 1;
  };
  write(windName, NAVY);
  if (totalTip) write(nameOf(o.labels.total, totalTip, o.turn, 0, edgeOn), RUST);
  write(nameOf(o.labels.surface, surfaceTip, o.turn, shared, 0), TEAL);
}

/** A tick number with a true minus and no binary noise (−0.5, −2, −2.5). */
function fmtTick(v: number): string {
  return String(Number(v.toPrecision(6))).replace("-", "−");
}

export type ModesLabels = {
  stable: string;
  grows: string;
  re: string;
  im: string;
  minusF: string;
  lambda: (n: number) => string;
  tick: (m: number) => string;
};

/**
 * Slide 11's picture: the eigenvalues λ_n per hour on the line Im λ = −f, the stable half-plane teal,
 * the growing one rust, −k, −9k, −25k over the points and numbers per hour under the axis. The frame
 * is lib/ocean/ekman-lab `modesFrame` (Im fixed at ±0.7, Re in steps), so the sliders move the points.
 * λ₀ (the simulator's mode) is rust as on the slide.
 */
export function drawModes(ctx: CanvasRenderingContext2D, w: number, h: number, fs: number, o: { modes: readonly ModeRow[]; fh: number; labels: ModesLabels }): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  const { xMin, xMax, yMin, yMax } = modesFrame(o.modes);
  const left = fs * 1;
  const right = fs * 4.6;
  const top = fs * 1.6;
  const bottom = fs * 1.2;
  const pw = w - left - right;
  const ph = h - top - bottom;
  const X = (x: number) => left + ((x - xMin) / (xMax - xMin)) * pw;
  const Y = (y: number) => top + ((yMax - y) / (yMax - yMin)) * ph;
  const x0 = X(0);
  const y0 = Y(0);

  // The points lie on Im λ = −f: below the real axis in the north, above it in the south. Every
  // annotation goes where the points are not, as on slide 11 (which shows the north).
  const south = o.fh < 0;
  const away = south ? 1 : -1; // screen direction from the axis away from the points
  ctx.fillStyle = "#E8F3F3";
  ctx.fillRect(left, top, x0 - left, ph);
  ctx.fillStyle = "#F9EEEB";
  ctx.fillRect(x0, top, left + pw - x0, ph);
  const yNames = south ? top + ph - fs * 0.5 : top + fs * 0.5;
  label(ctx, o.labels.stable, { x: left + fs * 0.6, y: yNames }, fs, TEAL, "left", south ? "bottom" : "top", 400);
  label(ctx, o.labels.grows, { x: x0 + fs * 0.4, y: yNames }, fs, RUST, "left", south ? "bottom" : "top", 400);

  // Axes.
  ctx.strokeStyle = INK.muted;
  ctx.fillStyle = INK.muted;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(left, y0);
  ctx.lineTo(left + pw + fs * 0.8, y0);
  ctx.moveTo(x0, top + ph);
  ctx.lineTo(x0, top - fs * 0.6);
  ctx.stroke();
  for (const [ax, ay, dx, dy] of [
    [left + pw + fs * 0.8, y0, 1, 0],
    [x0, top - fs * 0.6, 0, -1],
  ] as const) {
    const s = fs * 0.5;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax - dx * s - dy * s * 0.45, ay - dy * s + dx * s * 0.45);
    ctx.lineTo(ax - dx * s + dy * s * 0.45, ay - dy * s - dx * s * 0.45);
    ctx.closePath();
    ctx.fill();
  }
  label(ctx, o.labels.re, { x: left + pw + fs * 0.9, y: y0 + away * fs * 0.45 }, fs, INK.muted, "left", south ? "top" : "bottom", 400);
  label(ctx, o.labels.im, { x: x0 + fs * 0.45, y: top - fs * 0.6 }, fs, INK.muted, "left", "middle", 400);

  // Numbers per hour on the points' side of the real axis, −k, −9k, −25k on the other.
  ctx.font = `${0.72 * fs}px ${FONT}`;
  ctx.fillStyle = INK.muted;
  ctx.textAlign = "center";
  ctx.textBaseline = south ? "bottom" : "top";
  ctx.lineWidth = 1;
  ctx.strokeStyle = INK.muted;
  for (const v of chooseTicks({ min: xMin, max: 0 }, Math.max(2, Math.round(pw / (fs * 7))))) {
    if (v === 0) continue;
    const x = X(v);
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y0 - away * fs * 0.25);
    ctx.stroke();
    ctx.fillText(fmtTick(v), x, y0 - away * fs * 0.35);
  }
  for (const m of o.modes) {
    const x = X(m.lambda.re);
    ctx.beginPath();
    ctx.moveTo(x, y0 - fs * 0.3);
    ctx.lineTo(x, y0 + fs * 0.3);
    ctx.stroke();
    const mult = (2 * m.n + 1) * (2 * m.n + 1);
    label(ctx, o.labels.tick(mult), { x, y: y0 + away * fs * 0.45 }, fs, INK.muted, "center", south ? "top" : "bottom", 400);
  }

  // The line Im λ = −f (on the real axis at the equator), named at its right end: between the line
  // and the axis when there is room, else beyond the line.
  const yf = Y(-o.fh);
  if (o.fh !== 0) {
    ctx.strokeStyle = INK.muted;
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(left, yf);
    ctx.lineTo(left + pw, yf);
    ctx.stroke();
    ctx.setLineDash([]);
    const between = Math.abs(yf - y0) > fs * 1.6;
    const up = between ? !south : south; // the label above the line?
    label(ctx, o.labels.minusF, { x: left + pw - fs * 0.3, y: yf + (up ? -fs * 0.3 : fs * 0.3) }, fs, INK.muted, "right", up ? "bottom" : "top", 400);
  }

  // The eigenvalues, each named beyond its point, clear of the axis's numbers.
  for (const m of o.modes) {
    const x = X(m.lambda.re);
    const y = Y(m.lambda.im);
    const color = m.n === 0 ? RUST : TEAL;
    ctx.beginPath();
    ctx.arc(x, y, fs * (m.n === 0 ? 0.55 : 0.45), 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    const yl = south ? Math.min(y - fs * 0.75, y0 - fs * 1.5) : Math.max(y + fs * 0.75, y0 + fs * 1.5);
    label(ctx, o.labels.lambda(m.n), { x, y: yl }, fs * 1.1, color, "center", south ? "bottom" : "top", 400);
  }
}
