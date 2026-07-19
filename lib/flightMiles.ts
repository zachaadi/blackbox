import { getAirport } from "./airports";
import { haversineMiles } from "./distance";
import type { Flight } from "./types";

/**
 * Great-circle miles for a single flight.
 *
 * @returns Statute miles, or `0` when either endpoint airport is unrecognized.
 */
export function flightMiles(flight: Flight): number {
  const from = getAirport(flight.origin);
  const to = getAirport(flight.destination);
  if (!from || !to) {
    return 0;
  }
  return haversineMiles(from.latitude, from.longitude, to.latitude, to.longitude);
}
