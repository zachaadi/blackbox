import type { Flight, Passenger } from "./types";

/** Raw passenger-identifying fields extracted from an import record. */
export interface RawPassengerFields {
  firstName?: string | null;
  lastName?: string | null;
  employeeNumber?: string | null;
  relationshipCode?: string | null;
}

/** A passenger together with the flights that belong to them. */
export interface PassengerGroup {
  passenger: Passenger;
  flights: Flight[];
}

const clean = (value: string | null | undefined): string => (value ?? "").trim();

/**
 * Derive a stable {@link Passenger} identity from raw record fields.
 *
 * Identity is keyed on the normalized full name alone so that the same person
 * merges across data sources (AA carries an employee number; myIDTravel/ZED
 * only has names). Distinct people sharing a name are treated as one passenger.
 */
export function derivePassenger(raw: RawPassengerFields): Passenger {
  const firstName = clean(raw.firstName).toUpperCase();
  const lastName = clean(raw.lastName).toUpperCase();
  const employeeNumber = clean(raw.employeeNumber);
  const relationshipCode = clean(raw.relationshipCode).toUpperCase();

  const fullName = [firstName, lastName].filter(Boolean).join(" ");
  const name = fullName || "Unknown";
  const id = name;

  return { id, name, firstName, lastName, employeeNumber, relationshipCode };
}

/**
 * Group flights by passenger identity, preserving first-seen order.
 */
export function groupByPassenger(flights: Flight[]): PassengerGroup[] {
  const groups = new Map<string, PassengerGroup>();

  for (const flight of flights) {
    const { id } = flight.passenger;
    const existing = groups.get(id);
    if (existing) {
      existing.flights.push(flight);
    } else {
      groups.set(id, { passenger: flight.passenger, flights: [flight] });
    }
  }

  return Array.from(groups.values());
}
