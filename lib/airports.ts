import airportsData from "../data/airports.json";
import type { Airport } from "./types";

type RawAirport = Omit<Airport, "iata">;

const AIRPORTS = airportsData as Record<string, RawAirport>;

/** Normalize a raw code into a lookup key (uppercased, trimmed). */
const normalizeCode = (code: string | null | undefined): string => (code ?? "").trim().toUpperCase();

/**
 * Look up an airport by IATA code.
 *
 * @returns The {@link Airport} (including its `iata` code) or `null` if unknown.
 */
export function getAirport(code: string | null | undefined): Airport | null {
  const key = normalizeCode(code);
  if (!key) {
    return null;
  }
  const entry = AIRPORTS[key];
  return entry ? { iata: key, ...entry } : null;
}

/** Whether the given code exists in the reference data. */
export function isKnownAirport(code: string | null | undefined): boolean {
  return getAirport(code) !== null;
}
