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

/**
 * Round 15 (AD): the smallest camera of the given aspect (width / height) that shows every given
 * camera's whole view: the lecture's sea windows share it, so that a comparison is drawn at ONE
 * scale (a 60° N circle really looks smaller than a 15° N one).
 */
export function unionCamera(cams: readonly Camera[], aspect: number): Camera {
  if (cams.length === 0) return { ...STORM_CAMERA };
  let xMin = Infinity;
  let xMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const c of cams) {
    const hh = c.halfWidth / aspect;
    xMin = Math.min(xMin, c.cx - c.halfWidth);
    xMax = Math.max(xMax, c.cx + c.halfWidth);
    yMin = Math.min(yMin, c.cy - hh);
    yMax = Math.max(yMax, c.cy + hh);
  }
  return { cx: (xMin + xMax) / 2, cy: (yMin + yMax) / 2, halfWidth: Math.max((xMax - xMin) / 2, ((yMax - yMin) / 2) * aspect) };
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
 * Moves camera a toward camera b by the fraction s in [0, 1] WITHOUT easing: the centre linearly, the
 * half-width geometrically. Applied once per frame with s = 1 - e^(-dt/tau) it is an exponential
 * approach with time constant tau at any frame rate (two frames of dt are one frame of 2 dt).
 * blendCamera eases its s and is meant for a progress from 0 to 1, not for a per-frame step.
 */
export function approachCamera(a: Camera, b: Camera, s: number): Camera {
  const c = s < 0 ? 0 : s > 1 ? 1 : s;
  return {
    cx: a.cx + (b.cx - a.cx) * c,
    cy: a.cy + (b.cy - a.cy) * c,
    halfWidth: Math.exp(Math.log(a.halfWidth) + (Math.log(b.halfWidth) - Math.log(a.halfWidth)) * c),
  };
}

/** Room around the buoy's track in the close-up (a factor on the track's half extents). */
export const CLOSE_UP_MARGIN = 1.2;

/**
 * The close-up of a buoy released at (x, y) km with velocity (u, v) m/s on an f-plane (f in 1/h):
 * the bounding box of its FRICTIONLESS track over the first `horizon` hours, with CLOSE_UP_MARGIN
 * around it and never narrower than minHalfWidth (BUOY_HALF_WIDTH unless given; round 15's lecture
 * sea windows are small and pass less). aspect = width / height of the window.
 *
 * Without friction the track is the inertial circle of radius 3.6 |w0| / |f| km about the point
 * 3.6 w0 / (i f) from the release (w0 = u + i v), travelled clockwise for f > 0; with f = 0 it is the
 * straight line 3.6 w0 t. The frame does not depend on k, so dragging k never moves it; a whole
 * circle (|f| horizon >= 2 pi) is centred exactly; at low latitudes, where the circle is hundreds of
 * km across, the frame widens to the arc the buoy actually travels instead of losing it.
 */
export function closeUpCamera(x: number, y: number, u: number, v: number, f: number, horizon: number, aspect: number, minHalfWidth = BUOY_HALF_WIDTH): Camera {
  let xMin = x;
  let xMax = x;
  let yMin = y;
  let yMax = y;
  const add = (px: number, py: number) => {
    if (px < xMin) xMin = px;
    if (px > xMax) xMax = px;
    if (py < yMin) yMin = py;
    if (py > yMax) yMax = py;
  };
  const T = Math.max(0, horizon);
  if (f === 0) {
    add(x + 3.6 * u * T, y + 3.6 * v * T);
  } else {
    // Centre x + 3.6 w0 / (i f) = x + (3.6 v / f, -3.6 u / f); the release sits at angle th0 from it.
    const ox = x + (3.6 * v) / f;
    const oy = y - (3.6 * u) / f;
    const R = Math.hypot(x - ox, y - oy);
    const sweep = Math.abs(f) * T;
    if (sweep >= 2 * Math.PI) {
      add(ox - R, oy - R);
      add(ox + R, oy + R);
    } else if (R > 0) {
      // The angle about the centre decreases at the rate f (clockwise for f > 0).
      const th0 = Math.atan2(y - oy, x - ox);
      const th1 = th0 - f * T;
      add(ox + R * Math.cos(th1), oy + R * Math.sin(th1));
      const lo = Math.min(th0, th1);
      const hi = Math.max(th0, th1);
      for (let q = 0; q < 4; q++) {
        const phi = (q * Math.PI) / 2;
        const n = Math.ceil((lo - phi) / (2 * Math.PI));
        if (phi + 2 * Math.PI * n <= hi) add(ox + R * Math.cos(phi), oy + R * Math.sin(phi));
      }
    }
  }
  const halfW = (xMax - xMin) / 2;
  const halfH = (yMax - yMin) / 2;
  return {
    cx: (xMin + xMax) / 2,
    cy: (yMin + yMax) / 2,
    halfWidth: Math.max(minHalfWidth, CLOSE_UP_MARGIN * Math.max(halfW, halfH * aspect)),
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
