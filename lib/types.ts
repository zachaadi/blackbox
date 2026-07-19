/**
 * Core domain types shared across the flight-stats logic modules.
 */

/** A normalized flight record produced by {@link parseFlights}. */
export interface Flight {
  /** IATA origin airport code, uppercased. */
  origin: string;
  /** IATA destination airport code, uppercased. */
  destination: string;
  /** Original `MM/DD/YYYY` date string. */
  flightDate: string;
  /** Parsed year (e.g. 2024), or null when the date could not be parsed. */
  year: number | null;
  /** Cabin/class of service, uppercased (e.g. "COACH"). */
  cabin: string;
  /** Passenger this flight belongs to. */
  passenger: Passenger;
}

/** A distinct traveler found in the import. */
export interface Passenger {
  /** Stable identity key used for grouping/selection. */
  id: string;
  /** Display name (e.g. "ZACHARIA SHOAIB"). */
  name: string;
  firstName: string;
  lastName: string;
  employeeNumber: string;
  relationshipCode: string;
}

/** A single airport entry in the bundled reference data. */
export interface Airport {
  iata: string;
  city: string;
  /** Country name. */
  country: string;
  /** ISO region code, e.g. "US-TX". */
  region: string;
  latitude: number;
  longitude: number;
}

/** Result of parsing a raw JSON import. */
export interface ParseResult {
  flights: Flight[];
  /** Number of records skipped due to missing essential fields. */
  skipped: number;
}

/** A named count used for breakdowns (cabin, year, etc.). */
export interface Breakdown {
  label: string;
  count: number;
}

/** The longest single flight in the selected set. */
export interface LongestFlight {
  origin: string;
  destination: string;
  miles: number;
}

/** A per-passenger at-a-glance summary row. */
export interface PassengerSummary {
  passenger: Passenger;
  flights: number;
  miles: number;
  /** Estimated time in air, in minutes. */
  airTimeMinutes: number;
}

/** Fully computed statistics for a selected passenger scope. */
export interface Stats {
  totalFlights: number;
  totalMiles: number;
  /** Estimated total time in air for the scoped flights, in minutes. */
  totalAirTimeMinutes: number;
  statesVisited: string[];
  countriesVisited: string[];
  flightsByCabin: Breakdown[];
  flightsByYear: Breakdown[];
  longestFlight: LongestFlight | null;
  /** Count of airport codes not found in the reference data. */
  unrecognizedAirports: number;
  perPassenger: PassengerSummary[];
}

/** Sentinel passenger id meaning "combine all passengers". */
export const ALL_PASSENGERS = "__all__";
