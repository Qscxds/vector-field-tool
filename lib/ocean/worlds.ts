/**
 * Round 18 (AG), round 19 (AH): the worlds whose rotation and gravity an ocean can be given. Ekman's
 * equation knows a world through its rotation rate Ω only (f = 2Ω sin φ): on a flat sea gravity pushes
 * nothing sideways and drops out (the slides' assumption). Gravity enters when the sea is tilted
 * (lib/ocean/ekman `slopeCurrentAt`).
 *
 * The ocean, the air and the wind are the Earth's everywhere (round 19, the site owner's "suppose the Moon
 * had air"): so a world differs by its spin alone, and the pictures compare.
 *
 * Numbers: NASA's planetary fact sheets (NSSDCA, read 2026-12-15): sidereal rotation 24.6229 h (Mars) and
 * 655.720 h (Moon), mean surface gravity 9.82, 3.73 and 1.62 m/s². The Earth keeps the simulator's Ω.
 */
import { OMEGA_PER_SECOND } from "./physics";

export type WorldId = "earth" | "mars" | "moon";
export const WORLD_ORDER: readonly WorldId[] = ["earth", "mars", "moon"];

export type World = {
  id: WorldId;
  /** One turn about its axis (against the stars), hours. */
  dayHours: number;
  /** Ω as a multiple of the Earth's: 1, 0.972, 0.0365. */
  spin: number;
  /** Gravity at the surface, m/s². */
  g: number;
};

/** Air density at the surface, kg/m³: the Earth's, on every world. */
export const AIR_DENSITY = 1.2;

/** One turn of the Earth, hours. */
export const EARTH_DAY_HOURS = (2 * Math.PI) / (OMEGA_PER_SECOND * 3600);

const turning = (dayHours: number) => ({ dayHours, spin: EARTH_DAY_HOURS / dayHours });

export const WORLDS: Readonly<Record<WorldId, World>> = {
  earth: { id: "earth", dayHours: EARTH_DAY_HOURS, spin: 1, g: 9.82 },
  mars: { id: "mars", ...turning(24.6229), g: 3.73 },
  moon: { id: "moon", ...turning(655.72), g: 1.62 },
};
