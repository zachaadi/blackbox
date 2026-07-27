import { getAirport } from "./airports";
import type { Flight } from "./types";

/** Visit history for a single region (state or country). */
export interface VisitedRegion {
  /** Distinct visit dates (original `MM/DD/YYYY` strings), most recent first. */
  visits: string[];
}

/** Regions visited, keyed by code. */
export interface VisitedRegions {
  /** US states, keyed by ISO 3166-2 code (e.g. "US-TX"). */
  states: Map<string, VisitedRegion>;
  /** Countries, keyed by ISO alpha-2 code (e.g. "US"). */
  countries: Map<string, VisitedRegion>;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Parse an `MM/DD/YYYY` string into epoch ms, or `null` when malformed. */
function parseDate(dateStr: string): number | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dateStr.trim());
  if (!match) {
    return null;
  }
  const [, mm, dd, yyyy] = match;
  const month = Number(mm);
  const day = Number(dd);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  return new Date(Number(yyyy), month - 1, day).getTime();
}

/** ISO alpha-2 country code from an ISO 3166-2 region (prefix before "-"). */
function countryOf(region: string): string {
  const dash = region.indexOf("-");
  return dash === -1 ? region : region.slice(0, dash);
}

/** Record a visit date against a code in the given collection map. */
function addVisit(map: Map<string, Set<string>>, code: string, date: string): void {
  const set = map.get(code) ?? new Set<string>();
  set.add(date);
  map.set(code, set);
}

/** Sort distinct dates most-recent-first; unparseable dates sort last. */
function sortDates(dates: Iterable<string>): string[] {
  return [...dates].sort((a, b) => {
    const ta = parseDate(a);
    const tb = parseDate(b);
    if (ta === null && tb === null) {
      return a.localeCompare(b);
    }
    if (ta === null) {
      return 1;
    }
    if (tb === null) {
      return -1;
    }
    return tb - ta;
  });
}

/** Compute the set of states and countries visited across the given flights. */
export function computeVisitedRegions(flights: Flight[]): VisitedRegions {
  const stateDates = new Map<string, Set<string>>();
  const countryDates = new Map<string, Set<string>>();

  for (const flight of flights) {
    for (const code of [flight.origin, flight.destination]) {
      const airport = getAirport(code);
      if (!airport?.region) {
        continue;
      }
      const region = airport.region;
      if (region.startsWith("US-")) {
        addVisit(stateDates, region, flight.flightDate);
      }
      addVisit(countryDates, countryOf(region), flight.flightDate);
    }
  }

  const toVisited = (source: Map<string, Set<string>>): Map<string, VisitedRegion> => {
    const result = new Map<string, VisitedRegion>();
    for (const [code, dates] of source) {
      result.set(code, { visits: sortDates(dates) });
    }
    return result;
  };

  return { states: toVisited(stateDates), countries: toVisited(countryDates) };
}

/** Format an `MM/DD/YYYY` string as "May 19, 2024"; returns input if unparseable. */
export function formatVisitDate(dateStr: string): string {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dateStr.trim());
  if (!match) {
    return dateStr;
  }
  const [, mm, dd, yyyy] = match;
  const month = Number(mm);
  const day = Number(dd);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return dateStr;
  }
  return `${MONTHS[month - 1]} ${day}, ${yyyy}`;
}
