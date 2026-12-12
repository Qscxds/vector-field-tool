/**
 * Round 14 (AC): the map camera. A camera is a centre (km) and the half-width of the view (km);
 * north is up and both axes share one scale (a map is never stretched). Transitions between the
 * overview of the storm and the close-up of the buoy interpolate the scale geometrically, so a zoom
 * feels even.
 */
import type { Bounds } from "./particles";

export type Camera = { cx: number; cy: number; halfWidth: number };

/** The overview: the whole map, 800 km across. */
export const STORM_CAMERA: Camera = { cx: 0, cy: 0, halfWidth: 400 };
/** The close-up: 110 km across, enough for an inertial circle at 15° (radius 26 km) with room. */
export const BUOY_HALF_WIDTH = 55;

export function buoyCamera(cx: number, cy: number, halfWidth = BUOY_HALF_WIDTH): Camera {
  return { cx, cy, halfWidth };
}

/** Pixels per km for a view of the given width in pixels. */
export function pixelsPerKm(cam: Camera, widthPx: number): number {
  return widthPx / (2 * cam.halfWidth);
}

export function viewBounds(cam: Camera, widthPx: number, heightPx: number): Bounds {
  const halfHeight = (cam.halfWidth * heightPx) / widthPx;
  return { xMin: cam.cx - cam.halfWidth, xMax: cam.cx + cam.halfWidth, yMin: cam.cy - halfHeight, yMax: cam.cy + halfHeight };
}

/** Screen position (px, y down) of a map point (km, y north). */
export function toScreen(cam: Camera, widthPx: number, heightPx: number, x: number, y: number): [number, number] {
  const s = pixelsPerKm(cam, widthPx);
  return [widthPx / 2 + (x - cam.cx) * s, heightPx / 2 - (y - cam.cy) * s];
}

export function fromScreen(cam: Camera, widthPx: number, heightPx: number, sx: number, sy: number): [number, number] {
  const s = pixelsPerKm(cam, widthPx);
  return [cam.cx + (sx - widthPx / 2) / s, cam.cy - (sy - heightPx / 2) / s];
}

export function easeInOut(s: number): number {
  const c = s < 0 ? 0 : s > 1 ? 1 : s;
  return c * c * (3 - 2 * c);
}

/** Interpolates two cameras at s in [0, 1]: the centre linearly, the half-width geometrically. */
export function blendCamera(a: Camera, b: Camera, s: number): Camera {
  const e = easeInOut(s);
  return {
    cx: a.cx + (b.cx - a.cx) * e,
    cy: a.cy + (b.cy - a.cy) * e,
    halfWidth: Math.exp(Math.log(a.halfWidth) + (Math.log(b.halfWidth) - Math.log(a.halfWidth)) * e),
  };
}

/**
 * How much faster than the water the particles move in a view: 1 in the close-up and wider views
 * scaled up so a given current looks as fast on screen as in the close-up.
 */
export function particleBoost(cam: Camera): number {
  return Math.max(1, cam.halfWidth / BUOY_HALF_WIDTH);
}

/** A "nice" length (1, 2 or 5 × 10^n km) for a scale bar at most maxKm long. */
export function niceLength(maxKm: number): number {
  if (!(maxKm > 0)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(maxKm)));
  for (const m of [5, 2, 1]) if (m * p <= maxKm) return m * p;
  return p;
}
