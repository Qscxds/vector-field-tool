/**
 * Round 18 (AG): the worlds an imagined ocean can be put on. Ekman's equation knows a world through its
 * rotation rate Ω only (f = 2Ω sin φ): on a flat sea gravity pushes nothing sideways and drops out
 * (the slides' assumption), and the air matters only through the wind stress τ, which the page keeps
 * the same everywhere so that the pictures compare. Gravity enters when the sea is tilted
 * (lib/ocean/ekman `slopeCurrentAt`).
 *
 * Numbers: NASA's planetary fact sheets (NSSDCA, read 2026-12-15): sidereal rotation 24.6229 h (Mars) and
 * 655.720 h (Moon), mean surface gravity 9.82, 3.73 and 1.62 m/s², air at the surface about
 * 0.016 ± 0.006 kg/m³ on Mars and practically none on the Moon. The Earth keeps the simulator's Ω and
 * the page's air density 1.2 kg/m³.
 */
import { OMEGA_PER_SECOND } from "./physics";

export type WorldId = "earth" | "mars" | "moon";
export const WORLD_ORDER: readonly WorldId[] = ["earth", "mars", "moon"];

export type World = {
  id: WorldId;
  /** One turn about its axis (against the stars), hours. */
  dayHours: number;
  /** Ω, rad/s. */
  omega: number;
  /** Gravity at the surface, m/s². */
  g: number;
  /** Air density at the surface, kg/m³; null: no air. */
  air: number | null;
};

/** Air density on the Earth, kg/m³. */
export const AIR_DENSITY = 1.2;

const turning = (dayHours: number) => ({ dayHours, omega: (2 * Math.PI) / (dayHours * 3600) });

export const WORLDS: Readonly<Record<WorldId, World>> = {
  earth: { id: "earth", dayHours: (2 * Math.PI) / (OMEGA_PER_SECOND * 3600), omega: OMEGA_PER_SECOND, g: 9.82, air: AIR_DENSITY },
  mars: { id: "mars", ...turning(24.6229), g: 3.73, air: 0.016 },
  moon: { id: "moon", ...turning(655.72), g: 1.62, air: null },
};

/**
 * The wind that pulls on the water there as a wind of U m/s does on the Earth: τ = ρ_air C_D U², so
 * thinner air needs U √(ρ_Earth / ρ_air). Null without air.
 */
export function windForSamePull(U: number, world: World): number | null {
  return world.air === null ? null : U * Math.sqrt(AIR_DENSITY / world.air);
}
