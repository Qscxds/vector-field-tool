/**
 * Round 14 (AC): drawing the real-world picture (browser canvas only; the numbers come from
 * lib/ocean). Two layers: the particle trails (faded a little every frame) and the top layer
 * redrawn every frame (km grid, hurricane cloud, buoy track, buoy, arrows, scale bar).
 */
import { niceLength, pixelsPerKm, toScreen, viewBounds, type Camera } from "@/lib/ocean/camera";
import { bucketColor, COLOR_BUCKETS, speedBucket, type Particles } from "@/lib/ocean/particles";
import { stormCenter, type Storm } from "@/lib/ocean/storm";
import { cloudSprite } from "./cloud";

export const COLORS = {
  ink: "#f1f6fb",
  muted: "#8fb3d1",
  cyan: "#3fd0e8",
  orange: "#ff9f1c",
  force: "#ff5d73",
  grid: "rgba(120, 170, 215, 0.10)",
  gridStrong: "rgba(120, 170, 215, 0.22)",
};

const BUCKET_COLORS = Array.from({ length: COLOR_BUCKETS }, (_, i) => bucketColor(i));

/** Prepares a canvas for drawing in CSS pixels; returns its size or null when it is not laid out. */
export function fitCanvas(canvas: HTMLCanvasElement): { ctx: CanvasRenderingContext2D; w: number; h: number; resized: boolean } | null {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w < 2 || h < 2) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const bw = Math.round(w * dpr);
  const bh = Math.round(h * dpr);
  let resized = false;
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
    resized = true;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h, resized };
}

/**
 * Fades the trail layer by `fade` (1 = keep, 0 = clear) and draws each particle's last segment in the
 * colour of its speed. Called only while something moves (a paused, unchanged picture stays as is).
 */
export function drawParticles(ctx: CanvasRenderingContext2D, w: number, h: number, p: Particles, cam: Camera, fade: number): void {
  if (fade <= 0) {
    ctx.clearRect(0, 0, w, h);
  } else if (fade < 1) {
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = `rgba(0, 0, 0, ${fade})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
  }
  const s = pixelsPerKm(cam, w);
  const ox = w / 2 - cam.cx * s;
  const oy = h / 2 + cam.cy * s;
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(1.3, w / 720);
  const paths: Path2D[] = BUCKET_COLORS.map(() => new Path2D());
  for (let i = 0; i < p.n; i++) {
    if (p.fresh[i]) continue;
    const b = speedBucket(p.speed[i]);
    const path = paths[b];
    path.moveTo(ox + p.px[i] * s, oy - p.py[i] * s);
    path.lineTo(ox + p.x[i] * s, oy - p.y[i] * s);
  }
  for (let b = 0; b < paths.length; b++) {
    ctx.strokeStyle = BUCKET_COLORS[b];
    ctx.globalAlpha = b === 0 ? 0.6 : 0.95;
    ctx.stroke(paths[b]);
  }
  ctx.globalAlpha = 1;
}

export type TrackPoint = { x: number; y: number; after: boolean };

export type OceanOverlay = {
  t: number;
  camera: Camera;
  storm: Storm | null;
  buoy: { x: number; y: number; u: number; v: number; fx: number; fy: number };
  buoyColor: string;
  track: TrackPoint[];
  /** Where the free motion started (t = 0), drawn with a dashed displacement line to the buoy. */
  release: { x: number; y: number } | null;
  releaseLabel: string;
  stormLabel: string;
  stormDistanceLabel: (km: number) => string;
  velocityLabel: string;
  forceLabel: string;
  /** Screen length of a 1 m/s velocity arrow and of a 0.1 (m/s)/h push, px. */
  arrowPerMs: number;
  arrowPerForce: number;
  showScale: boolean;
  /** The north arrow's letter (lib/labels ocean.northArrow). */
  northLabel: string;
  fontPx: number;
  /** Whether the release point and displacement line are shown. */
  showDisplacement: boolean;
};

export function drawOceanTop(ctx: CanvasRenderingContext2D, w: number, h: number, o: OceanOverlay): void {
  ctx.clearRect(0, 0, w, h);
  const cam = o.camera;
  const s = pixelsPerKm(cam, w);
  const P = (x: number, y: number) => toScreen(cam, w, h, x, y);
  const font = (px: number, weight = 500) => `${weight} ${px.toFixed(1)}px system-ui, -apple-system, "Segoe UI", sans-serif`;

  // km grid.
  const b = viewBounds(cam, w, h);
  const step = niceLength(cam.halfWidth / 2.5);
  ctx.lineWidth = 1;
  for (let x = Math.ceil(b.xMin / step) * step; x <= b.xMax; x += step) {
    const [sx] = P(x, 0);
    ctx.strokeStyle = Math.abs(x) < 1e-9 ? COLORS.gridStrong : COLORS.grid;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, h);
    ctx.stroke();
  }
  for (let y = Math.ceil(b.yMin / step) * step; y <= b.yMax; y += step) {
    const [, sy] = P(0, y);
    ctx.strokeStyle = Math.abs(y) < 1e-9 ? COLORS.gridStrong : COLORS.grid;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(w, sy);
    ctx.stroke();
  }

  // The hurricane.
  if (o.storm) {
    const c = stormCenter(o.storm, o.t);
    const [cx, cy] = P(c.x, c.y);
    const r = o.storm.r2 * s;
    const visible = cx + r > 0 && cx - r < w && cy + r > 0 && cy - r < h;
    if (visible) {
      const img = cloudSprite();
      ctx.save();
      ctx.translate(cx, cy);
      if (o.storm.sense === -1) ctx.scale(1, -1);
      // Counterclockwise on the map is counterclockwise on screen: a negative canvas angle.
      ctx.rotate(-0.9 * o.t);
      ctx.globalAlpha = 0.72;
      ctx.drawImage(img, -r, -r, 2 * r, 2 * r);
      ctx.restore();
      ctx.globalAlpha = 1;
      if (cx > 0 && cx < w && cy > 0 && cy < h && r > 40) {
        ctx.font = font(o.fontPx * 0.95, 600);
        ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
        ctx.textAlign = "center";
        ctx.fillText(o.stormLabel, cx, cy + Math.max(26, 0.2 * r));
      }
    }
    if (!(cx > 0 && cx < w && cy > 0 && cy < h)) {
      // An arrow at the edge pointing at the storm, with its distance from the buoy.
      let ex = Math.min(w - 24, Math.max(24, cx));
      let ey = Math.min(h - 24, Math.max(24, cy));
      // Keep clear of the HTML boxes in the top corners (the phase tag on the left, the globe on
      // the right): slide along the edge, still pointing at the storm.
      const em = o.fontPx;
      if (ex < 17 * em && ey < 10.5 * em) ex = 17 * em;
      if (ex > w - 13 * em && ey < 14 * em) ey = 14 * em;
      const ang = Math.atan2(cy - ey, cx - ex);
      const dist = Math.hypot(c.x - o.buoy.x, c.y - o.buoy.y);
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(ang);
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-8, -8);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.font = font(o.fontPx * 0.85, 600);
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.textAlign = ex < w / 2 ? "left" : "right";
      const lx = ex < w / 2 ? ex + 16 : ex - 16;
      const ly = ey < h / 2 ? ey + 22 : ey - 14;
      ctx.fillText(o.stormDistanceLabel(dist), lx, ly);
    }
  }

  // The buoy's track (cyan), brighter after the wind stopped.
  if (o.track.length > 1) {
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const firstAfter = o.track.findIndex((p) => p.after);
    const during = firstAfter < 0 ? o.track : o.track.slice(0, firstAfter + 1);
    const after = firstAfter < 0 ? [] : o.track.slice(firstAfter);
    const line = (pts: TrackPoint[], color: string, width: number) => {
      if (pts.length < 2) return;
      ctx.beginPath();
      pts.forEach((p, i) => {
        const [sx, sy] = P(p.x, p.y);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    line(during, "rgba(63, 208, 232, 0.55)", 2);
    line(after, COLORS.cyan, 2.6);
  }

  // Release point and displacement.
  const [bx, by] = P(o.buoy.x, o.buoy.y);
  if (o.release && o.showDisplacement) {
    const [rx, ry] = P(o.release.x, o.release.y);
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#061a2e";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(rx, ry, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = font(o.fontPx * 0.85, 600);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "right";
    ctx.fillText(o.releaseLabel, rx - 9, ry - 9);
  }

  // Arrows: the push (coral, thinner) and the velocity (orange).
  const arrow = (dx: number, dy: number, color: string, width: number, label: string) => {
    const len = Math.hypot(dx, dy);
    if (len < 3) return;
    const ex = bx + dx;
    const ey = by + dy;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(ex - (dx / len) * 6, ey - (dy / len) * 6);
    ctx.stroke();
    const a = Math.atan2(dy, dx);
    const head = 7 + width * 1.6;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - head * Math.cos(a - 0.42), ey - head * Math.sin(a - 0.42));
    ctx.lineTo(ex - head * Math.cos(a + 0.42), ey - head * Math.sin(a + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.font = font(o.fontPx * 0.85, 700);
    ctx.textAlign = "left";
    ctx.fillText(label, ex + 6 * Math.cos(a) + 4, ey + 6 * Math.sin(a) + 4);
  };
  const fLen = Math.hypot(o.buoy.fx, o.buoy.fy);
  if (fLen > 0) arrow(o.buoy.fx * o.arrowPerForce * 10, -o.buoy.fy * o.arrowPerForce * 10, COLORS.force, 2.2, o.forceLabel);
  arrow(o.buoy.u * o.arrowPerMs, -o.buoy.v * o.arrowPerMs, COLORS.orange, 3.4, o.velocityLabel);

  // The buoy.
  ctx.fillStyle = o.buoyColor;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(bx, by, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = o.buoyColor;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(bx, by, 12 + 3 * Math.sin(o.t * 2.5), 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  if (o.showScale) drawScaleBar(ctx, w, h, s, o.fontPx, o.northLabel);
}

/** A scale bar and a north arrow in the lower middle of the view. */
function drawScaleBar(ctx: CanvasRenderingContext2D, w: number, h: number, pxPerKm: number, fontPx: number, north: string): void {
  const km = niceLength((w * 0.16) / pxPerKm);
  const len = km * pxPerKm;
  const x0 = w / 2 - len / 2;
  const y0 = h - 22;
  ctx.strokeStyle = "rgba(241, 246, 251, 0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0 - 5);
  ctx.lineTo(x0, y0);
  ctx.lineTo(x0 + len, y0);
  ctx.lineTo(x0 + len, y0 - 5);
  ctx.stroke();
  ctx.font = `600 ${(fontPx * 0.85).toFixed(1)}px system-ui, sans-serif`;
  ctx.fillStyle = "rgba(241, 246, 251, 0.9)";
  ctx.textAlign = "center";
  ctx.fillText(`${km} km`, w / 2, y0 - 8);
  // North arrow.
  const nx = x0 + len + 34;
  ctx.beginPath();
  ctx.moveTo(nx, y0 - 26);
  ctx.lineTo(nx - 6, y0 - 8);
  ctx.lineTo(nx, y0 - 12);
  ctx.lineTo(nx + 6, y0 - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillText(north, nx, y0 + 4);
}
