import { normalizeCabin } from "./cabins";
import { derivePassenger } from "./passengers";
import type { Flight, ParseResult } from "./types";

/** Thrown when the payload cannot be interpreted as a myIDTravel (ZED) response. */
export class ZedParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ZedParseError";
  }
}

/** Result of parsing a myIDTravel response. */
export interface ZedParseResult extends ParseResult {
  /** Traveller-segments dropped because the PNR/segment/ticket was cancelled or refunded. */
  excluded: number;
}

const asString = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

const FULLY_REFUNDED = "FULLY_REFUNDED";

/** Convert a ZED `YYYY-MM-DD` date into the app's `MM/DD/YYYY` form + year. */
function convertZedDate(raw: string): { flightDate: string; year: number | null } {
  const match = /^\s*(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  if (!match) {
    return { flightDate: raw, year: null };
  }
  const [, year, month, day] = match;
  return { flightDate: `${month}/${day}/${year}`, year: Number(year) };
}

/** Airport code from a `{ code }` endpoint object, uppercased. */
function endpointCode(endpoint: unknown): string {
  if (endpoint && typeof endpoint === "object") {
    return asString((endpoint as Record<string, unknown>).code).toUpperCase();
  }
  return "";
}

/** Build a {@link Flight} from a segment/ticket pair, or `null` if invalid. */
function toFlight(segment: Record<string, unknown>, ticket: Record<string, unknown>): Flight | null {
  const origin = endpointCode(segment.from);
  const destination = endpointCode(segment.to);
  const { flightDate, year } = convertZedDate(asString(segment.date));

  if (!origin || !destination || !flightDate) {
    return null;
  }

  return {
    origin,
    destination,
    flightDate,
    year,
    cabin: normalizeCabin(asString(segment.compartment)),
    passenger: derivePassenger({
      firstName: asString(ticket.travellerFirstName),
      lastName: asString(ticket.travellerLastName),
      employeeNumber: "",
      relationshipCode: "",
    }),
  };
}

/** Coerce the raw input into a parsed object, or throw {@link ZedParseError}. */
function toObject(input: string | Record<string, unknown>): Record<string, unknown> {
  if (typeof input === "string") {
    let parsed: unknown;
    try {
      parsed = JSON.parse(input);
    } catch {
      throw new ZedParseError("The myIDTravel data is not valid JSON.");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new ZedParseError("Expected a myIDTravel JSON response with a journeys list.");
    }
    return parsed as Record<string, unknown>;
  }
  return input;
}

/**
 * Parse a myIDTravel (ZED) API response into normalized {@link Flight} records.
 *
 * Flattens `journeys -> pnrs -> segments x tickets`: every non-refunded
 * traveller on a PNR gets a flight for each of its non-cancelled segments.
 * Cancelled PNRs, cancelled segments, and fully-refunded tickets are excluded
 * and counted separately from records skipped for missing essential fields.
 * Standby segments are kept.
 *
 * @throws {ZedParseError} when the payload is not a ZED response.
 */
export function parseZedFlights(input: string | Record<string, unknown>): ZedParseResult {
  const root = toObject(input);
  const journeys = root.journeys;

  if (!Array.isArray(journeys)) {
    throw new ZedParseError("Expected a myIDTravel JSON response with a journeys list.");
  }

  const flights: Flight[] = [];
  let skipped = 0;
  let excluded = 0;

  for (const journey of journeys) {
    const pnrs = (journey as Record<string, unknown>)?.pnrs;
    if (!Array.isArray(pnrs)) {
      continue;
    }

    for (const rawPnr of pnrs) {
      if (!rawPnr || typeof rawPnr !== "object") {
        continue;
      }
      const pnr = rawPnr as Record<string, unknown>;
      const segments = Array.isArray(pnr.segments) ? pnr.segments : [];
      const tickets = Array.isArray(pnr.tickets) ? pnr.tickets : [];
      const pnrCancelled = pnr.pnrIsCancelled === true;

      for (const rawSegment of segments) {
        if (!rawSegment || typeof rawSegment !== "object") {
          continue;
        }
        const segment = rawSegment as Record<string, unknown>;
        const segmentCancelled = segment.cancelled === true;

        for (const rawTicket of tickets) {
          if (!rawTicket || typeof rawTicket !== "object") {
            continue;
          }
          const ticket = rawTicket as Record<string, unknown>;
          const refunded = asString(ticket.ticketStatus).toUpperCase() === FULLY_REFUNDED;

          if (pnrCancelled || segmentCancelled || refunded) {
            excluded += 1;
            continue;
          }

          const flight = toFlight(segment, ticket);
          if (flight) {
            flights.push(flight);
          } else {
            skipped += 1;
          }
        }
      }
    }
  }

  return { flights, skipped, excluded };
}
