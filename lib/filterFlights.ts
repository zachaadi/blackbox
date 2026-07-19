import { ALL_PASSENGERS } from "./types";
import type { Flight } from "./types";

/**
 * Filter flights to a passenger scope and/or a single year.
 *
 * @param passengerId A passenger id, or {@link ALL_PASSENGERS} to include all.
 * @param year Restrict to a single year, or `null`/omitted for all years.
 */
export function filterFlights(flights: Flight[], passengerId: string, year: number | null = null): Flight[] {
  return flights.filter(
    (f) => (passengerId === ALL_PASSENGERS || f.passenger.id === passengerId) && (year === null || f.year === year),
  );
}
