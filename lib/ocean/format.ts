/**
 * Round 14 (AC), trimmed in round 16 (AE): fixed decimals with a true minus sign, never "−0.000"
 * (a value that rounds to zero prints unsigned), and the same without trailing zeros.
 */

/** Fixed decimals with the Unicode minus; a value that rounds to zero prints unsigned. */
export function fixed(v: number, digits: number): string {
  if (!Number.isFinite(v)) return "—";
  const s = v.toFixed(digits);
  if (/^-0\.?0*$/.test(s)) return s.slice(1);
  return s.replace("-", "−");
}

/** Fixed decimals without trailing zeros: −0.030 -> "−0.03", 0.000 -> "0", 1.500 -> "1.5". */
export function trimFixed(v: number, maxDigits: number): string {
  const s = fixed(v, maxDigits);
  return s.includes(".") ? s.replace(/0+$/, "").replace(/\.$/, "") : s;
}
