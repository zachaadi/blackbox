import type { Flight } from "./types";

/** Parse a `MM/DD/YYYY` date to a sortable timestamp; NaN when unparseable. */
function toTimestamp(flightDate: string): number {
  const match = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(flightDate);
  if (!match) {
    return Number.NaN;
  }
  const [, month, day, year] = match;
  return new Date(Number(year), Number(month) - 1, Number(day)).getTime();
}

/**
 * Return a new array of flights ordered most-recent first.
 *
 * Flights with unparseable dates sort to the end. Does not mutate the input.
 */
export function sortFlightsByDateDesc(flights: Flight[]): Flight[] {
  return [...flights].sort((a, b) => {
    const ta = toTimestamp(a.flightDate);
    const tb = toTimestamp(b.flightDate);
    const aValid = !Number.isNaN(ta);
    const bValid = !Number.isNaN(tb);
    if (aValid && bValid) {
      return tb - ta;
    }
    if (aValid) {
      return -1;
    }
    if (bValid) {
      return 1;
    }
    return 0;
  });
}
