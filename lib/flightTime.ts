/**
 * Estimated block time for a flight, derived from great-circle distance.
 *
 * The source data has no departure/arrival times, so air time is approximated
 * from distance using a typical jet cruise speed plus a fixed allowance for
 * taxi, climb, and descent.
 */

/** Typical commercial cruise ground speed, statute miles per hour. */
export const CRUISE_SPEED_MPH = 500;

/** Fixed taxi + climb + descent allowance added to every flight, in minutes. */
export const FIXED_OVERHEAD_MINUTES = 30;

/**
 * Estimate block time in minutes for a flight of the given distance.
 *
 * @param miles Great-circle distance in statute miles.
 * @returns Estimated minutes (0 when distance is 0 or negative).
 */
export function estimateMinutes(miles: number): number {
  if (miles <= 0) {
    return 0;
  }
  return (miles / CRUISE_SPEED_MPH) * 60 + FIXED_OVERHEAD_MINUTES;
}

/**
 * Format a minute duration as a compact `Xh Ym` string.
 *
 * @param minutes Total minutes (rounded to the nearest minute).
 * @returns e.g. `"2h 15m"`, `"45m"`, or `"0m"`.
 */
export function formatDuration(minutes: number): string {
  const total = Math.round(minutes);
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (hours === 0) {
    return `${mins}m`;
  }
  return `${hours}h ${mins}m`;
}
