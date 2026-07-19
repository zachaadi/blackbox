# Blackbox — Flight Stats App — Design

**Date:** 2026-07-18
**Status:** Approved (pending final spec review)

## Summary

Blackbox is a cross-platform (iOS + Android + web) app that lets a user import their
flight data as JSON, then computes and displays travel statistics. Data is imported
per session only — nothing is persisted between sessions. The first version is a
simple stats dashboard (numbers and lists), with no map.

## Goals

- One codebase running on iOS, Android, and web via Expo.
- Import flight data by dragging a `.json` file or pasting JSON text.
- Compute and display headline stats plus selected breakdowns.
- Organize/filter stats by passenger.

## Non-Goals (v1)

- No persistence/storage between sessions (one-time import each session).
- No route map or geographic visualization.
- No aircraft/tail-number stats (source data lacks aircraft info).
- No accounts, auth, or backend server.
- No unique-airport count or top/most-visited-airport breakdowns.

## Tech Stack

- **Expo (managed workflow)** with React Native + `react-native-web`.
- **Expo Router** for navigation (single screen in v1).
- **TypeScript** throughout.
- **Jest + jest-expo** for unit testing.
- Runs on web (browser), iOS, and Android (Expo Go). No native-only modules in v1,
  so all three platforms are supported from the same code.

## Source Data Format

The import is a JSON array of flight records. Each record contains many fields;
only a subset is required for stats. Example record:

```json
{
  "employeeNumber": "00895252",
  "firstName": "ZACHARIA",
  "lastName": "SHOAIB",
  "relationshipCode": "EMP",
  "flightNumber": "0940",
  "origin": "AUS",
  "destination": "DFW",
  "cabin": "COACH",
  "flightDate": "05/19/2024",
  "...": "additional fields ignored"
}
```

### Fields used

| Field | Use |
|-------|-----|
| `origin`, `destination` | IATA airport codes -> miles, states, countries |
| `flightDate` (`MM/DD/YYYY`) | flights-by-year, parsing |
| `cabin` | flights-by-cabin breakdown |
| `firstName`, `lastName` | passenger identity (display) |
| `employeeNumber`, `relationshipCode` | passenger identity tiebreakers |

The parser is tolerant: unknown fields are ignored; only
`origin`, `destination`, `flightDate`, and `cabin` are needed to compute stats.

## Airport Reference Data

A static airport lookup is bundled with the app (derived from the public-domain
OurAirports dataset), keyed by IATA code. Each entry provides:

- `city`
- `country` (name)
- `region` (e.g. `US-TX` -> used as "state"/region visited)
- `latitude`, `longitude`

This powers miles (great-circle), states, and countries — fully offline.
Airports in the import that are not found in the lookup are counted and surfaced
as a small "N airports not recognized" note rather than causing a failure.

## Stats Computed

Headline:

- **Total flights** — count of records.
- **Total miles** — sum of great-circle (haversine) statute miles origin->destination.
- **States visited** — distinct regions among all visited airports, with the list.
- **Countries visited** — distinct countries, with the list.

Breakdowns:

- **Flights by cabin class**.
- **Flights by year** (from `flightDate`).
- **Longest single flight** — route + miles.
- **Lists** of states visited and countries visited.

### Definitions / decisions

- "States visited" = distinct **regions** of all visited airports (international
  regions included), not US-states-only.
- Miles are **statute miles**.
- "Visited airports" = the set of all origins and destinations.

## Passenger Organization

The export may contain multiple passengers (e.g., employee + dependents,
distinguished by `relationshipCode`).

- Passenger identity is derived from `firstName + lastName`, with
  `employeeNumber` / `relationshipCode` as tiebreakers.
- The dashboard has a **passenger selector**: "All passengers" (default, combined
  stats) plus one entry per person found in the import.
- All stats recompute for the selected passenger.
- A small **per-passenger summary** lists each passenger with their flight count
  and total miles for at-a-glance comparison.

## Architecture / Modules

Each module has one clear purpose and is independently testable.

- `lib/parseFlights.ts` — validate & normalize raw JSON into `Flight[]`; tolerant
  of unknown/missing non-essential fields.
- `data/airports.json` + `lib/airports.ts` — IATA lookup and accessor.
- `lib/distance.ts` — haversine great-circle distance in statute miles.
- `lib/passengers.ts` — derive & normalize passenger identity; group flights.
- `lib/computeStats.ts` — pure function `(Flight[], passengerFilter) -> Stats`;
  the core logic, fully unit-tested.
- `components/ImportPanel.tsx` — file drop zone + paste textarea (+ native file pick).
- `components/StatCard.tsx` — single stat display.
- `components/StatsDashboard.tsx` — passenger selector + stat cards + lists.
- `app/index.tsx` — screen wiring import -> stats.

## Import UX

- **Web:** drag-and-drop `.json` file zone **and** a paste textarea.
- **iOS / Android:** "Pick file" (Expo document picker) **and** a paste textarea.
- Both paths feed the same `parseFlights` logic.
- Platform differences are isolated behind the `ImportPanel` component.
- Invalid JSON shows a clear inline error; unrecognized airports show a small note.

## Data Flow

```
User import (drop file / paste text)
  -> parseFlights()  -> Flight[]
  -> passengers.group() + airports lookup + distance()
  -> computeStats(Flight[], selectedPassenger)  -> Stats
  -> StatsDashboard renders cards + lists
```

State is held in memory in the screen component; changing the passenger selector
re-runs `computeStats` on the already-parsed `Flight[]`.

## Error Handling

- Invalid JSON -> inline error message, no crash.
- Empty array -> "no flights found" empty state.
- Records missing origin/destination/date -> skipped and counted.
- Airport codes not in lookup -> excluded from miles/geo, counted in a note.

## Testing Strategy (TDD)

Unit tests (Jest + jest-expo) on the pure logic:

- `distance.ts` — known airport-pair distances within tolerance.
- `parseFlights.ts` — valid, invalid, partial, and empty inputs.
- `passengers.ts` — grouping and identity normalization.
- `computeStats.ts` — headline stats, breakdowns, and per-passenger filtering.

Component wiring tested lightly; core value is in the tested pure functions.
