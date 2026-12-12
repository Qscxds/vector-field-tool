/**
 * Round 14 (AC): the orthographic globe used to choose the observation latitude. A view is the
 * longitude facing the viewer and the tilt (the latitude at the centre of the disc). Pure geometry,
 * so the click-to-latitude rule is tested.
 */
export type GlobeView = { lon: number; tilt: number };

const RAD = Math.PI / 180;

/** Unit-disc coordinates (x right, y up) and depth z (> 0 faces the viewer) of a point (degrees). */
export function projectGlobe(view: GlobeView, latDeg: number, lonDeg: number): { x: number; y: number; z: number } {
  const p = latDeg * RAD;
  const dl = (lonDeg - view.lon) * RAD;
  const t = view.tilt * RAD;
  const cp = Math.cos(p);
  return {
    x: cp * Math.sin(dl),
    y: Math.cos(t) * Math.sin(p) - Math.sin(t) * cp * Math.cos(dl),
    z: Math.sin(t) * Math.sin(p) + Math.cos(t) * cp * Math.cos(dl),
  };
}

/** The latitude (degrees) under a point of the unit disc, or null outside the globe. */
export function latitudeAt(view: GlobeView, x: number, y: number): number | null {
  const r2 = x * x + y * y;
  if (r2 > 1) return null;
  const z = Math.sqrt(1 - r2);
  const t = view.tilt * RAD;
  const s = y * Math.cos(t) + z * Math.sin(t);
  return Math.asin(Math.max(-1, Math.min(1, s))) / RAD;
}

/** The tilt that keeps the observation latitude in view: a third of the way toward it. */
export function tiltFor(latDeg: number): number {
  return latDeg / 3;
}
