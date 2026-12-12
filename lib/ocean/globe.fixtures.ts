/** Points on the visible side of the globe for the projection round-trip test. */
import type { GlobeView } from "./globe";

export const globeTestCases: { view: GlobeView; lat: number; lon: number }[] = [
  { view: { lon: 0, tilt: 10 }, lat: 30, lon: 0 },
  { view: { lon: 40, tilt: 10 }, lat: -30, lon: 50 },
  { view: { lon: -20, tilt: -20 }, lat: -60, lon: -10 },
  { view: { lon: 100, tilt: 30 }, lat: 75, lon: 140 },
];
