/**
 * Round 14 (AC): number formatting of the simulator's readouts: fixed decimals with a true minus
 * sign, never "−0.000" (a value that rounds to zero prints as 0), latitudes as N / S.
 */
import { compassIndex, bearing } from "./physics";

/** Fixed decimals with the Unicode minus; a value that rounds to zero prints unsigned. */
export function fixed(v: number, digits: number): string {
  if (!Number.isFinite(v)) return "—";
  const s = v.toFixed(digits);
  if (/^-0\.?0*$/.test(s)) return s.slice(1);
  return s.replace("-", "−");
}

/** A latitude as the label template wants it: N / S / equator, absolute value in whole degrees. */
export function latitudeParts(lat: number): { kind: "north" | "south" | "equator"; value: string } {
  if (lat === 0) return { kind: "equator", value: "0" };
  return { kind: lat > 0 ? "north" : "south", value: String(Math.round(Math.abs(lat))) };
}

/** The 16-point compass name of a velocity from a "|"-separated list, or null when at rest. */
export function headingName(u: number, v: number, names: string): { name: string; degrees: number } | null {
  if (Math.hypot(u, v) < 5e-4) return null;
  const deg = bearing(u, v);
  const list = names.split("|");
  return { name: list[compassIndex(deg)] ?? "", degrees: Math.round(deg) % 360 };
}

/** The 8-point direction key of a heading given in radians counterclockwise from east. */
export function directionKey(headingRad: number): "dirE" | "dirNE" | "dirN" | "dirNW" | "dirW" | "dirSW" | "dirS" | "dirSE" {
  const keys = ["dirE", "dirNE", "dirN", "dirNW", "dirW", "dirSW", "dirS", "dirSE"] as const;
  const a = ((headingRad % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return keys[Math.round(a / (Math.PI / 4)) % 8];
}

/** λ = −k ± f i as text: "−0.030 ± 0.263i", "±0.263i" when k = 0, "−0.030 (twice)" when f = 0. */
export function eigenText(k: number, f: number, digits = 3): string {
  const re = fixed(-k, digits);
  if (f === 0) return `${re}, ${re}`;
  const im = fixed(Math.abs(f), digits);
  if (k === 0) return `±${im}i`;
  return `${re} ± ${im}i`;
}

/** Round 15 (AD): fixed decimals without trailing zeros: −0.030 -> "−0.03", 0.000 -> "0", 1.500 -> "1.5". */
export function trimFixed(v: number, maxDigits: number): string {
  const s = fixed(v, maxDigits);
  return s.includes(".") ? s.replace(/0+$/, "").replace(/\.$/, "") : s;
}

/** Fixed decimals with an explicit sign: "+0.2625", "−0.2625", and "0" for a value that rounds to zero. */
export function signedFixed(v: number, digits: number): string {
  const s = fixed(v, digits);
  return /^[0.]+$/.test(s) ? "0" : s.startsWith("−") ? s : `+${s}`;
}

/** The lecture's λ = re ± im i: the real part as short as exact (−0.03, 0), the imaginary part to 4 decimals. */
export function eigenPairText(re: number, im: number): string {
  return `${trimFixed(re, 3)} ± ${fixed(im, 4)}i`;
}
