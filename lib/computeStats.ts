import { getAirport } from "./airports";
import { filterFlights } from "./filterFlights";
import { flightMiles } from "./flightMiles";
import { estimateMinutes } from "./flightTime";
import { groupByPassenger } from "./passengers";
import {
  type Breakdown,
  type Flight,
  type LongestFlight,
  type PassengerSummary,
  type Stats,
} from "./types";

/** Round to whole miles for display-friendly totals. */
const roundMiles = (miles: number): number => Math.round(miles);

/** Build a descending-count breakdown from a label->count map. */
function toBreakdownByCount(counts: Map<string, number>): Breakdown[] {
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

/**
 * Compute travel statistics for the given flights, scoped to a passenger.
 *
 * @param flights All parsed flights.
 * @param passengerId A passenger id, or {@link ALL_PASSENGERS} to combine all.
 * @param year Restrict to a single year, or `null`/omitted for all years.
 */
export function computeStats(flights: Flight[], passengerId: string, year: number | null = null): Stats {
  const perPassenger = buildPerPassengerSummary(flights);

  const scoped = filterFlights(flights, passengerId, year);

  const states = new Set<string>();
  const countries = new Set<string>();
  const cabinCounts = new Map<string, number>();
  const yearCounts = new Map<string, number>();
  let totalMiles = 0;
  let totalAirTimeMinutes = 0;
  const unrecognized = new Set<string>();
  let longestFlight: LongestFlight | null = null;

  for (const flight of scoped) {
    collectGeo(flight, states, countries, unrecognized);

    cabinCounts.set(flight.cabin, (cabinCounts.get(flight.cabin) ?? 0) + 1);
    if (flight.year !== null) {
      const key = String(flight.year);
      yearCounts.set(key, (yearCounts.get(key) ?? 0) + 1);
    }

    const miles = flightMiles(flight);
    totalMiles += miles;
    totalAirTimeMinutes += estimateMinutes(miles);
    if (miles > 0 && (!longestFlight || miles > longestFlight.miles)) {
      longestFlight = {
        origin: flight.origin,
        destination: flight.destination,
        miles: roundMiles(miles),
      };
    }
  }

  return {
    totalFlights: scoped.length,
    totalMiles: roundMiles(totalMiles),
    totalAirTimeMinutes: Math.round(totalAirTimeMinutes),
    statesVisited: Array.from(states).sort(),
    countriesVisited: Array.from(countries).sort(),
    flightsByCabin: toBreakdownByCount(cabinCounts),
    flightsByYear: toBreakdownByYear(yearCounts),
    longestFlight,
    unrecognizedAirports: unrecognized.size,
    perPassenger,
  };
}

/** Record region/country for both endpoints; track unrecognized codes. */
function collectGeo(flight: Flight, states: Set<string>, countries: Set<string>, unrecognized: Set<string>): void {
  for (const code of [flight.origin, flight.destination]) {
    const airport = getAirport(code);
    if (airport) {
      if (airport.region) {
        states.add(airport.region);
      }
      if (airport.country) {
        countries.add(airport.country);
      }
    } else {
      unrecognized.add(code);
    }
  }
}

/** Breakdown of flights by year, ascending by year. */
function toBreakdownByYear(counts: Map<string, number>): Breakdown[] {
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

/** Per-passenger flight count + miles across all passengers, most flights first. */
function buildPerPassengerSummary(flights: Flight[]): PassengerSummary[] {
  return groupByPassenger(flights)
    .map(({ passenger, flights: pFlights }) => ({
      passenger,
      flights: pFlights.length,
      miles: roundMiles(pFlights.reduce((sum, flight) => sum + flightMiles(flight), 0)),
      airTimeMinutes: Math.round(pFlights.reduce((sum, flight) => sum + estimateMinutes(flightMiles(flight)), 0)),
    }))
    .sort((a, b) => b.flights - a.flights || b.miles - a.miles);
}
