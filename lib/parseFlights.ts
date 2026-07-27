import { normalizeCabin } from "./cabins";
import { derivePassenger } from "./passengers";
import type { Flight, ParseResult } from "./types";

/** Thrown when the import payload cannot be interpreted as a flight array. */
export class ParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ParseError";
  }
}

const asString = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/**
 * Parse a `MM/DD/YYYY` date string into a year.
 *
 * @returns The 4-digit year, or `null` when it cannot be parsed.
 */
function parseYear(flightDate: string): number | null {
  const match = /^\s*\d{1,2}\/\d{1,2}\/(\d{4})\s*$/.exec(flightDate);
  if (!match) {
    return null;
  }
  return Number(match[1]);
}

/** Convert a single raw record into a {@link Flight}, or `null` if invalid. */
function toFlight(raw: Record<string, unknown>): Flight | null {
  const origin = asString(raw.origin).toUpperCase();
  const destination = asString(raw.destination).toUpperCase();
  const flightDate = asString(raw.flightDate);

  if (!origin || !destination || !flightDate) {
    return null;
  }

  return {
    origin,
    destination,
    flightDate,
    year: parseYear(flightDate),
    cabin: normalizeCabin(asString(raw.cabin)),
    passenger: derivePassenger({
      firstName: asString(raw.firstName),
      lastName: asString(raw.lastName),
      employeeNumber: asString(raw.employeeNumber),
      relationshipCode: asString(raw.relationshipCode),
    }),
  };
}

/**
 * Extract consecutive top-level JSON values from a string.
 *
 * Supports several JSON blobs pasted side by side (e.g. one array per year),
 * separated by whitespace/newlines, by scanning for balanced `{}`/`[]` groups
 * while respecting string literals and escapes.
 *
 * @throws {SyntaxError} when a detected value is not valid JSON.
 */
function extractJsonValues(text: string): unknown[] {
  const values: unknown[] = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }

    if (ch === "{" || ch === "[") {
      if (depth === 0) {
        start = i;
      }
      depth += 1;
    } else if (ch === "}" || ch === "]") {
      depth -= 1;
      if (depth === 0 && start !== -1) {
        values.push(JSON.parse(text.slice(start, i + 1)));
        start = -1;
      }
    }
  }

  return values;
}

/**
 * Validate and normalize a raw JSON import into a {@link ParseResult}.
 *
 * Accepts either a JSON string or an already-parsed array. The string form may
 * contain multiple JSON arrays concatenated side by side (one blob per year);
 * their records are combined in order. Tolerant of unknown fields; records
 * missing origin/destination/date are skipped and counted.
 *
 * @throws {ParseError} when the input is not valid JSON or not an array.
 */
export function parseFlights(input: string | unknown[]): ParseResult {
  const records: unknown[] = [];

  if (typeof input === "string") {
    let values: unknown[];
    try {
      values = extractJsonValues(input);
    } catch {
      throw new ParseError("The imported text is not valid JSON.");
    }

    if (values.length === 0) {
      throw new ParseError("The imported text is not valid JSON.");
    }

    for (const value of values) {
      if (!Array.isArray(value)) {
        throw new ParseError("Expected a JSON array of flight records.");
      }
      records.push(...value);
    }
  } else if (Array.isArray(input)) {
    records.push(...input);
  } else {
    throw new ParseError("Expected a JSON array of flight records.");
  }

  const flights: Flight[] = [];
  let skipped = 0;

  for (const item of records) {
    if (item && typeof item === "object") {
      const flight = toFlight(item as Record<string, unknown>);
      if (flight) {
        flights.push(flight);
        continue;
      }
    }
    skipped += 1;
  }

  return { flights, skipped };
}
